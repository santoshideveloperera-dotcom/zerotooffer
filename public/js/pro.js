/* Zero to Offer Pro: buy a 30-day or 365-day pass through Cashfree.
   Shown only when the site runs on our server and the server has Cashfree keys.
   Pro is granted by the server after it checks the payment with Cashfree, never by this page. */
(function () {
  const box = document.getElementById('proBox');
  if (!box || !window.ZTO) return;
  const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
  const date = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let info = null, choice = 'year', busy = false, phoneVal = '';
  try { phoneVal = localStorage.getItem('zto-phone') || ''; } catch (e) {}

  function loadSdk() {
    if (window.Cashfree) return Promise.resolve(window.Cashfree);
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      s.onload = () => res(window.Cashfree); s.onerror = () => rej(new Error('sdk')); document.head.appendChild(s);
    });
  }

  function render(msg, kind) {
    if (!info || !info.enabled) { box.hidden = true; return; }
    box.hidden = false;
    const head = document.querySelector('#pricing h2'), lead = document.querySelector('#pricing .lead');
    const later = document.getElementById('eaLater'); if (later) later.hidden = true;
    if (head) head.textContent = 'Free to learn. Pro for AI practice.';
    if (lead) lead.textContent = `Every lesson, pattern, problem and design stays free. Pro gives you ${info.proAiPerDay} AI requests a day for mock interviews and plan reviews (free accounts get ${info.freeAiPerDay}).`;
    const u = ZTO.user, until = u && u.proUntil;
    const m = info.plans.find(p => p.id === 'month'), y = info.plans.find(p => p.id === 'year');
    const save = m && y ? Math.round((1 - y.amount / (m.amount * 12)) * 100) : 0;
    box.innerHTML = `
      ${until ? `<p class="pro-on">You have Pro until <b>${date(until)}</b>. Buying again adds the days on top.</p>` : ''}
      <div class="pro-plans" role="radiogroup" aria-label="Choose a plan">
        ${info.plans.map(p => `<button type="button" role="radio" class="pro-plan${p.id === choice ? ' on' : ''}" aria-checked="${p.id === choice}" data-plan="${p.id}">
          <span class="pp-n">${p.id === 'year' ? '1 year' : '1 month'}</span>
          <span class="pp-a">${rupees(p.amount)}</span>
          <span class="pp-s">${p.id === 'year' ? `${rupees(Math.round(p.amount / 12))} a month · save ${save}%` : '30 days of Pro'}</span>
        </button>`).join('')}
      </div>
      <p class="meta">One payment, no auto-renew. Pay by UPI, card, net banking or wallet through Cashfree.</p>
      ${u ? `<label class="pro-ph">Mobile number <span class="meta">(Cashfree needs it for the receipt)</span>
          <input id="proPhone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" placeholder="98765 43210"></label>
        <button class="btn pri big" id="proBuy"${busy ? ' disabled' : ''}>${busy ? 'Opening Cashfree…' : `Pay ${rupees((choice === 'year' ? y : m).amount)}`}</button>`
      : `<button class="btn pri big" id="proSignin">Sign in to buy Pro</button>`}
      ${info.mode === 'sandbox' ? '<p class="meta">Test mode: no real money is taken.</p>' : ''}
      <p class="pro-msg ${kind || ''}" role="status">${msg ? esc(msg) : ''}</p>`;
    box.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { choice = b.dataset.plan; render(); });
    const si = box.querySelector('#proSignin'); if (si) si.onclick = () => window.ZAccount && ZAccount.open('signin', 'pro');
    const buy = box.querySelector('#proBuy'); if (buy) buy.onclick = pay;
    const ph = box.querySelector('#proPhone'); if (ph) { ph.value = phoneVal; ph.oninput = () => { phoneVal = ph.value; }; }
  }

  async function pay() {
    const phone = phoneVal;
    busy = true; render();
    try {
      const o = await ZTO.request('POST', '/api/billing/order', { plan: choice, phone });
      try { localStorage.setItem('zto-phone', phone); } catch (e) {}
      const cf = (await loadSdk())({ mode: o.mode });
      await cf.checkout({ paymentSessionId: o.paymentSessionId, redirectTarget: '_self' });
    } catch (e) {
      busy = false;
      render(e && e.message === 'sdk' ? 'Couldn’t load Cashfree. Check your connection and try again.' : (e && e.message) || 'The payment didn’t start. Try again.', 'bad');
    }
  }

  // Back from Cashfree: ?paid=<order id>
  async function checkReturn() {
    const id = new URLSearchParams(location.search).get('paid');
    if (!id) return;
    history.replaceState(null, '', location.pathname + '#pricing');
    render('Checking your payment with Cashfree…');
    for (let i = 0; i < 6; i++) {
      try {
        const v = await ZTO.request('POST', '/api/billing/verify', { orderId: id });
        if (v.status === 'paid') { ZTO.setUser(v.user); render(`Payment received. You have Pro until ${date(v.proUntil)}.`, 'ok'); return; }
        if (v.status === 'failed') { render('That payment didn’t go through, and no money was taken for Pro. You can try again.', 'bad'); return; }
      } catch (e) { render(e.message || 'Couldn’t check the payment.', 'bad'); return; }
      await new Promise(r => setTimeout(r, 2500));
    }
    render('Cashfree hasn’t confirmed the payment yet. If money left your account, Pro is added automatically within a few minutes. Refresh this page to check.');
  }

  ZTO.ready().then(async mode => {
    if (mode !== 'server') return;
    try { info = await (await fetch('/api/billing/plans', { credentials: 'same-origin' })).json(); } catch (e) { return; }
    render();
    ZTO.onAccount(() => render());
    // Wait for the session check before verifying a returning payment.
    (ZTO.started || Promise.resolve()).then(checkReturn);
  });
})();
