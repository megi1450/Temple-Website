(function () {
  const banner = document.getElementById('nirantaraAnnouncement');
  const listNode = document.getElementById('nirantaraRegistrationList');
  const heroDatesNode = document.getElementById('nirantaraUpcomingDates');
  if (!banner || !listNode) return;

  const firebaseConfig = {
    apiKey: 'AIzaSyBKtqm0KzMmX4cCqT3PhGI2aFcF3LSXnEk',
    authDomain: 'ao-temple.firebaseapp.com',
    projectId: 'ao-temple',
    storageBucket: 'ao-temple.appspot.com',
    messagingSenderId: '426167530682',
    appId: '1:426167530682:web:848a4cb0ceee2ce05cfe83'
  };

  function parseSevaDate(value) {
    if (!value) return null;
    let date = null;
    if (value && typeof value.toDate === 'function') date = value.toDate();
    else if (value instanceof Date) date = value;
    else if (typeof value === 'string' || typeof value === 'number') date = new Date(value);
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  }

  function formatSevaDate(date) {
    return new Intl.DateTimeFormat(document.documentElement.lang === 'kn' ? 'kn-IN' : 'en-IN', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'
    }).format(date);
  }

  function renderUpcomingDates(rows) {
    if (!heroDatesNode) return;
    heroDatesNode.replaceChildren();
    const label = document.createElement('span');
    label.className = 'hero-footnote__label';
    label.textContent = document.documentElement.lang === 'kn' ? 'ಮುಂಬರುವ ನಿರಂತರ ಅಭಿಷೇಕ' : 'Upcoming Nirantara Abhisheka';
    heroDatesNode.appendChild(label);
    const uniqueDates = [...new Map(rows.map((record) => [record.date.getFullYear() + '-' + (record.date.getMonth()+1) + '-' + record.date.getDate(), record.date])).values()];
    uniqueDates.forEach((date) => {
      const item = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = formatSevaDate(date);
      item.appendChild(strong);
      heroDatesNode.appendChild(item);
    });
  }

  function renderRows(rows) {
    listNode.replaceChildren();
    rows.forEach((record) => {
      const item = document.createElement('span');
      item.className = 'nirantara-announcement__registration';
      const name = document.createElement('strong');
      name.textContent = record.name;
      const date = document.createElement('span');
      date.textContent = formatSevaDate(record.date);
      item.append(name, date);
      listNode.appendChild(item);
    });
  }

  async function loadDecemberRegistrations() {
    try {
      const [{ initializeApp, getApps }, { getFirestore, collection, getDocs }] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/9.12.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/9.12.0/firebase-firestore.js')
      ]);
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, 'submissions'));
      const records = [];
      snapshot.forEach((documentSnapshot) => {
        const data = documentSnapshot.data();
        const date = parseSevaDate(data.date);
        if (String(data.event || '').trim().toUpperCase() === 'NIRANTARA ABHISHEKA' && date && String(data.name || '').trim()) {
          records.push({ name: String(data.name).trim(), date });
        }
      });
      records.sort((a, b) => a.date - b.date || a.name.localeCompare(b.name));
      const decemberRecords = records.filter((record) => record.date.getMonth() === 11);
      if (decemberRecords.length) renderRows(decemberRecords);
      else listNode.textContent = 'No December Nirantara Abhisheka registrations found.';
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const upcoming = records.filter((record) => record.date >= today);
      if (upcoming.length) renderUpcomingDates(upcoming);
      else if (heroDatesNode) heroDatesNode.textContent = records.length ? 'No upcoming Nirantara Abhisheka dates are currently recorded.' : 'No Nirantara Abhisheka dates are available yet.';
      banner.classList.add('is-visible');
      window.addEventListener('templelanguagechange', () => { if (decemberRecords.length) renderRows(decemberRecords); renderUpcomingDates(upcoming); });
    } catch (error) {
      console.error('Unable to load Nirantara Abhisheka registrations:', error);
      listNode.textContent = 'Registration details are temporarily unavailable.';
      if (heroDatesNode) heroDatesNode.textContent = 'Nirantara dates could not be loaded. Please try again shortly.';
    }
  }

  loadDecemberRegistrations();
})();
