(function () {
  const banner = document.getElementById('nirantaraAnnouncement');
  if (!banner) return;
  const dateNode = document.getElementById('nirantaraPujaDate');
  const amountNode = document.getElementById('nirantaraAmount');
  const registerLink = document.getElementById('nirantaraRegisterLink');
  const configUrl = 'nirantara-reminder.json';

  function todayInIndia() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const values = {}; parts.forEach(part => { values[part.type] = part.value; });
    return `${values.year}-${values.month}-${values.day}`;
  }
  function displayDate(value) {
    const parts = value.split('-').map(Number);
    if (parts.length !== 3 || !parts.every(Number.isFinite)) return '';
    return new Intl.DateTimeFormat(document.documentElement.lang === 'kn' ? 'kn-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(parts[0], parts[1] - 1, parts[2], 12));
  }
  function updateDateLanguage() {
    const raw = banner.dataset.eventDate;
    if (raw) dateNode.textContent = displayDate(raw);
  }
  fetch(configUrl, { cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error('Reminder configuration unavailable'); return response.json(); })
    .then(config => {
      const date = typeof config.date === 'string' ? config.date : '';
      if (config.published !== true || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayInIndia()) return;
      banner.dataset.eventDate = date;
      dateNode.textContent = displayDate(date);
      const amount = Number(config.amount);
      if (Number.isFinite(amount) && amount > 0) amountNode.textContent = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
      if (config.registrationOpen === false) {
        registerLink.textContent = document.documentElement.lang === 'kn' ? 'ನೋಂದಣಿ ಮುಚ್ಚಲಾಗಿದೆ' : 'Registration Closed';
        registerLink.setAttribute('aria-disabled', 'true');
        registerLink.removeAttribute('href');
      }
      banner.classList.add('is-visible');
      window.addEventListener('templelanguagechange', updateDateLanguage);
    })
    .catch(error => console.info('Nirantara reminder is not published:', error.message));
})();
