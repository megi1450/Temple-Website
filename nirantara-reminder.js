(function () {
  const heroDatesNode = document.getElementById('nirantaraUpcomingDates');
  if (!heroDatesNode) return;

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
    return date;
  }

  function nextAnnualOccurrence(sourceDate, today) {
    const month = sourceDate.getMonth();
    const day = sourceDate.getDate();
    let year = today.getFullYear();
    let candidate = new Date(year, month, day, 12);
    // Avoid rolling invalid month-end dates into the following month.
    if (candidate.getMonth() !== month) candidate = new Date(year, month + 1, 0, 12);
    if (candidate < today) {
      year += 1;
      candidate = new Date(year, month, day, 12);
      if (candidate.getMonth() !== month) candidate = new Date(year, month + 1, 0, 12);
    }
    return candidate;
  }

  function formatSevaDate(date) {
    return new Intl.DateTimeFormat(document.documentElement.lang === 'kn' ? 'kn-IN' : 'en-IN', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'
    }).format(date);
  }

  function renderNextDate(date) {
    heroDatesNode.replaceChildren();
    const label = document.createElement('span');
    label.className = 'hero-footnote__label';
    label.textContent = document.documentElement.lang === 'kn' ? 'ಮುಂದಿನ ನಿರಂತರ ಅಭಿಷೇಕ' : 'Next Nirantara Abhisheka';
    const value = document.createElement('strong');
    value.textContent = formatSevaDate(date);
    heroDatesNode.append(label, value);
  }

  async function loadNextNirantaraDate() {
    try {
      const [{ initializeApp, getApps }, { getFirestore, collection, getDocs }] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/9.12.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/9.12.0/firebase-firestore.js')
      ]);
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, 'submissions'));
      const sourceDates = [];
      snapshot.forEach((documentSnapshot) => {
        const data = documentSnapshot.data();
        const sourceDate = parseSevaDate(data.date);
        if (String(data.event || '').trim().toUpperCase() === 'NIRANTARA ABHISHEKA' && sourceDate) sourceDates.push(sourceDate);
      });
      if (!sourceDates.length) {
        heroDatesNode.textContent = 'No Nirantara Abhisheka dates are available yet.';
        return;
      }
      const today = new Date();
      const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0);
      const upcoming = sourceDates.map((date) => nextAnnualOccurrence(date, todayLocal)).sort((a, b) => a - b);
      renderNextDate(upcoming[0]);
      window.addEventListener('templelanguagechange', () => renderNextDate(upcoming[0]));
    } catch (error) {
      console.error('Unable to load next Nirantara Abhisheka date:', error);
      heroDatesNode.textContent = 'Nirantara date is temporarily unavailable.';
    }
  }

  loadNextNirantaraDate();
})();
