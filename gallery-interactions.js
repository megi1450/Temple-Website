import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/9.12.0/firebase-app.js';
import { getFirestore, doc, collection, onSnapshot, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.12.0/firebase-firestore.js';

// Gallery interactions use the existing resident session and existing ao-temple Firestore project.
// The current login is a client-side resident-record check, not cryptographic authentication.
const config = window.TEMPLE_FIREBASE_CONFIG;
const flat = (localStorage.getItem('flatNumber') || '').trim().toUpperCase();
const email = (localStorage.getItem('email') || '').trim().toLowerCase();
const loggedIn = localStorage.getItem('input') === 'true' && flat && email;
const app = config ? (getApps().length ? getApp() : initializeApp(config)) : null;
const db = app ? getFirestore(app) : null;

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
function stableMediaId(sectionId, type, source) {
  // FNV-1a gives a deterministic document ID from the existing media URL.
  const value = `${sectionId}|${type}|${source}`;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return `m_${(hash >>> 0).toString(16)}`;
}
function makeButton(label, active) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = `gallery-filter-button${active ? ' is-active' : ''}`;
  button.textContent = label; return button;
}

async function initialiseGallery() {
  const residentKey = loggedIn ? await sha256(`${flat}|${email}`) : null;
  document.querySelectorAll('#occasion-1, #occasion-2, #occasion-3, #occasion-4').forEach(section => {
    const grid = section.querySelector('.gallery-grid');
    if (!grid) return;
    const photos = Array.from(grid.querySelectorAll('.gallery-card, .gallery-cardB')).filter(card => card.querySelector('img[src]'));
    const videos = Array.from(grid.querySelectorAll('.video-card')).filter(card => card.querySelector('video source[src]'));
    const toolbar = document.createElement('div'); toolbar.className = 'gallery-media-toolbar';
    const photoButton = makeButton(`Photos (${photos.length})`, true);
    const videoButton = makeButton(`Videos (${videos.length})`, false);
    toolbar.append(photoButton, videoButton);
    const title = section.querySelector('.occasion-title');
    if (title) title.insertAdjacentElement('afterend', toolbar); else grid.insertAdjacentElement('beforebegin', toolbar);
    const setFilter = type => {
      photos.forEach(card => { card.hidden = type !== 'photos'; });
      videos.forEach(card => { card.hidden = type !== 'videos'; });
      photoButton.classList.toggle('is-active', type === 'photos');
      videoButton.classList.toggle('is-active', type === 'videos');
    };
    photoButton.addEventListener('click', () => setFilter('photos'));
    videoButton.addEventListener('click', () => setFilter('videos'));
    setFilter('photos');

    [...photos.map(card => ({card, type:'photo', source:card.querySelector('img')?.getAttribute('src')})),
     ...videos.map(card => ({card, type:'video', source:card.querySelector('video source')?.getAttribute('src')}))]
      .filter(item => item.source)
      .forEach(({card, type, source}) => {
        const mediaId = stableMediaId(section.id, type, source);
        const mediaRef = doc(db, 'galleryMedia', mediaId);
        const likeRow = document.createElement('div'); likeRow.className = 'gallery-like-row';
        const likeButton = document.createElement('button'); likeButton.type = 'button'; likeButton.className = 'gallery-like-button';
        likeButton.disabled = !loggedIn; likeButton.setAttribute('aria-label', loggedIn ? 'Like this media' : 'Sign in to like');
        likeButton.innerHTML = '<span aria-hidden="true">♡</span> <span>Like</span>';
        const count = document.createElement('span'); count.className = 'gallery-like-count'; count.textContent = '0 likes';
        const status = document.createElement('span'); status.className = 'gallery-like-status'; status.setAttribute('role','status');
        likeRow.append(likeButton, count, status);
        const anchorOrVideo = card.querySelector('a, video');
        if (anchorOrVideo) anchorOrVideo.insertAdjacentElement('afterend', likeRow); else card.append(likeRow);

        let currentCount = 0, currentlyLiked = false, busy = false;
        const likeRef = residentKey ? doc(collection(mediaRef, 'likes'), residentKey) : null;
        onSnapshot(mediaRef, snap => {
          currentCount = snap.exists() ? Math.max(0, Number(snap.data().count) || 0) : 0;
          count.textContent = `${currentCount} ${currentCount === 1 ? 'like' : 'likes'}`;
        }, err => { status.textContent = 'Likes unavailable'; console.warn('Gallery count read:', err); });
        if (likeRef) onSnapshot(likeRef, snap => {
          currentlyLiked = snap.exists();
          likeButton.classList.toggle('is-liked', currentlyLiked);
          likeButton.innerHTML = currentlyLiked ? '<span aria-hidden="true">♥</span> <span>Liked</span>' : '<span aria-hidden="true">♡</span> <span>Like</span>';
          likeButton.setAttribute('aria-label', currentlyLiked ? 'Unlike this media' : 'Like this media');
        }, err => { status.textContent = 'Like status unavailable'; console.warn('Gallery like read:', err); });

        likeButton.addEventListener('click', async () => {
          if (!loggedIn || !likeRef || busy) return;
          busy = true; likeButton.disabled = true; status.textContent = 'Updating…';
          try {
            await runTransaction(db, async tx => {
              const [mediaSnap, likeSnap] = await Promise.all([tx.get(mediaRef), tx.get(likeRef)]);
              const oldCount = mediaSnap.exists() ? Math.max(0, Number(mediaSnap.data().count) || 0) : 0;
              if (likeSnap.exists()) {
                tx.delete(likeRef);
                tx.set(mediaRef, {count: Math.max(0, oldCount - 1), eventId: section.id, mediaType: type, source, updatedAt: serverTimestamp()}, {merge:true});
              } else {
                tx.set(likeRef, {createdAt: serverTimestamp()});
                tx.set(mediaRef, {count: oldCount + 1, eventId: section.id, mediaType: type, source, updatedAt: serverTimestamp()}, {merge:true});
              }
            });
            status.textContent = '';
          } catch (error) {
            console.error('Gallery like update failed:', error);
            status.textContent = error?.code === 'permission-denied' ? 'Likes are not enabled in Firestore rules yet.' : 'Could not update. Please try again.';
          } finally { busy = false; likeButton.disabled = !loggedIn; }
        });
      });
  });
  if (!loggedIn) document.querySelectorAll('.gallery-like-status').forEach(el => { el.textContent = 'Sign in to like'; });
}

if (db) initialiseGallery().catch(error => console.error('Gallery setup failed:', error));
