(function () {
  const hero = document.getElementById('nirantaraUpcomingDates');
  if (!hero) return;
  const preview = document.getElementById('nirantaraHomePreview');
  const firebaseConfig = { apiKey: 'AIzaSyBKtqm0KzMmX4cCqT3PhGI2aFcF3LSXnEk', authDomain: 'ao-temple.firebaseapp.com', projectId: 'ao-temple', storageBucket: 'ao-temple.appspot.com', messagingSenderId: '426167530682', appId: '1:426167530682:web:848a4cb0ceee2ce05cfe83' };
  function parseDate(value) {
    if (!value) return null;
    if (value && typeof value.toDate === 'function') value = value.toDate();
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value === 'string') {
      const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]), 12);
    }
    const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d;
  }
  function formatDate(date) { return new Intl.DateTimeFormat(document.documentElement.lang === 'kn' ? 'kn-IN' : 'en-IN', { day:'numeric', month:'long', timeZone:'Asia/Kolkata' }).format(date); }
  function render(records) {
    if (!preview) return; preview.replaceChildren();
    if (!records.length) { preview.textContent = 'No December Nirantara Abhisheka registrations found.'; return; }
    records.slice(0, 4).forEach((r) => {
      const item = document.createElement('div'); item.className = 'nirantara-home-row';
      const name = document.createElement('strong'); name.textContent = r.name;
      const date = document.createElement('span'); date.textContent = formatDate(r.date);
      item.append(name, date); preview.append(item);
    });
    if (records.length > 4) { const more = document.createElement('small'); more.textContent = `+ ${records.length - 4} more devotees`; preview.append(more); }
  }
  async function load() {
    try {
      const [{initializeApp,getApps},{getFirestore,collection,getDocs}] = await Promise.all([import('https://www.gstatic.com/firebasejs/9.12.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/9.12.0/firebase-firestore.js')]);
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const snap = await getDocs(collection(getFirestore(app),'submissions')); const records=[];
      snap.forEach((doc) => { const d=doc.data(); const date=parseDate(d.date); if (String(d.event||'').trim().toUpperCase()==='NIRANTARA ABHISHEKA' && date && date.getMonth()===11 && String(d.name||'').trim()) records.push({name:String(d.name).trim(),date}); });
      records.sort((a,b)=>a.date-b.date || a.name.localeCompare(b.name)); render(records);
      window.addEventListener('templelanguagechange',()=>render(records));
    } catch(e) { console.error('December Nirantara list failed:',e); if(preview) preview.textContent='December seva list is temporarily unavailable.'; }
  }
  load();
})();
