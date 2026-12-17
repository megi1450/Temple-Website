(() => {
  const message = 'Currently, contributions or payments through this website are temporarily out of service. We apologise for the inconvenience. This service will resume soon. Until then, please make payments using the QR code scanner available at the temple premises.';
  function showPaymentOutageNotice() {
    let overlay = document.getElementById('paymentOutageOverlay');
    if (!overlay) {
      overlay = document.createElement('div'); overlay.id = 'paymentOutageOverlay'; overlay.className = 'payment-outage-overlay';
      overlay.innerHTML = '<section class="payment-outage-dialog" role="alertdialog" aria-modal="true" aria-labelledby="paymentOutageTitle" aria-describedby="paymentOutageMessage"><div class="payment-outage-icon" aria-hidden="true">!</div><h2 id="paymentOutageTitle">Online Payment Temporarily Unavailable</h2><p id="paymentOutageMessage"></p><button type="button" id="paymentOutageClose">OK</button></section>';
      document.body.appendChild(overlay);
      overlay.querySelector('#paymentOutageMessage').textContent = message;
      overlay.querySelector('#paymentOutageClose').addEventListener('click', () => { overlay.hidden = true; });
      overlay.addEventListener('click', e => { if (e.target === overlay) overlay.hidden = true; });
    }
    overlay.hidden = false;
    overlay.querySelector('#paymentOutageClose').focus();
  }
  window.showPaymentOutageNotice = showPaymentOutageNotice;
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const trigger = target.closest('a[href^="upi:"], #openUpiButton, #payNow, #copyUpi, .donate-button, [data-online-payment]');
    if (trigger) { event.preventDefault(); event.stopImmediatePropagation(); showPaymentOutageNotice(); }
  }, true);
  document.addEventListener('submit', event => {
    const form = event.target;
    if (form instanceof HTMLFormElement && ['donationForm','paymentForm'].includes(form.id)) {
      event.preventDefault(); event.stopImmediatePropagation(); showPaymentOutageNotice();
    }
  }, true);
  if (document.body?.hasAttribute('data-payment-outage-auto')) showPaymentOutageNotice();
})();
