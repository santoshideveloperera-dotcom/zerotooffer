// Zero to Offer Pro through Cashfree. Two one-time passes (no auto-renew): 30 days or 365 days.
// Pro is granted only after Cashfree itself says the order is PAID: either our server asks Cashfree
// (when the buyer comes back to the site) or Cashfree's signed webhook tells us. Granting is idempotent.
const crypto = require('node:crypto');
const { HttpError, readJson, send } = require('../lib/http');

const DAY = 86400000;
const PHONE = /^(?:\+?91)?([6-9]\d{9})$/;

function readRaw(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'Too large.', 'too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

module.exports = function billingRoutes(r, { db, cfg, auth, limit, cashfree }) {
  const PLANS = {
    month: { id: 'month', name: 'Pro · 1 month', amount: cfg.priceMonth, days: 30 },
    year: { id: 'year', name: 'Pro · 1 year', amount: cfg.priceYear, days: 365 }
  };
  const on = () => cashfree.enabled();

  function grant(orderId) {
    return db.tx(() => {
      const p = db.s.getPayment.get(orderId);
      if (!p || p.status === 'paid') return false;
      const u = db.s.getUser.get(p.user_id); if (!u) return false;
      const now = Date.now();
      const until = Math.max(now, u.pro_until || 0) + p.days * DAY;
      db.s.markPaid.run(now, orderId);
      db.s.setPro.run(until, u.id);
      return true;
    });
  }
  // Ask Cashfree whether the order is paid, check the amount, then grant.
  async function confirm(p) {
    if (p.status === 'paid') return 'paid';
    const o = await cashfree.getOrder(p.order_id);
    if (o.order_status === 'PAID' && Math.round(Number(o.order_amount) * 100) === p.amount * 100) { grant(p.order_id); return 'paid'; }
    if (o.order_status === 'EXPIRED' || o.order_status === 'TERMINATED') { db.s.setPaymentStatus.run('failed', p.order_id); return 'failed'; }
    return 'pending';
  }

  r.get('/api/billing/plans', (req, res) => {
    const u = auth.currentUser(req);
    send(res, 200, { enabled: on(), mode: cashfree.mode(), currency: 'INR', plans: Object.values(PLANS),
      freeAiPerDay: cfg.aiFreeDaily, proAiPerDay: cfg.aiDailyLimit, proUntil: u && u.pro_until > Date.now() ? u.pro_until : null });
  });

  r.post('/api/billing/order', async (req, res) => {
    if (!on()) throw new HttpError(503, 'Payments aren’t set up on this server yet.', 'unavailable');
    const u = auth.requireUser(req);
    limit('order:' + u.id, 10, 60 * 60000);
    const b = await readJson(req, 4096);
    const plan = PLANS[b.plan];
    if (!plan) throw new HttpError(400, 'Choose the monthly or the yearly plan.', 'bad_plan');
    const m = PHONE.exec(String(b.phone || '').replace(/[\s-]/g, ''));
    if (!m) throw new HttpError(400, 'Enter a 10-digit Indian mobile number. Cashfree needs it for the payment.', 'bad_phone');
    const orderId = `zto_${u.id}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const body = {
      order_id: orderId, order_amount: plan.amount, order_currency: 'INR',
      customer_details: { customer_id: 'u' + u.id, customer_phone: m[1], customer_email: u.email, customer_name: u.name },
      order_meta: { return_url: `${cfg.appUrl}/?paid=${orderId}#pricing` },
      order_note: plan.name
    };
    if (cfg.appUrl.startsWith('https://')) body.order_meta.notify_url = `${cfg.appUrl}/api/billing/webhook`;
    let o;
    try { o = await cashfree.createOrder(body); }
    catch (e) { console.error('[cashfree] create order', e.status, e.message); throw new HttpError(502, 'Cashfree didn’t accept the order. Try again in a minute.', 'gateway'); }
    if (!o || !o.payment_session_id) throw new HttpError(502, 'Cashfree didn’t start the payment. Try again.', 'gateway');
    db.s.insertPayment.run(orderId, u.id, plan.id, plan.amount, plan.days, 'created', Date.now());
    send(res, 201, { orderId, paymentSessionId: o.payment_session_id, mode: cashfree.mode() });
  });

  // The buyer is back on the site: ask Cashfree how the order went.
  r.post('/api/billing/verify', async (req, res) => {
    const u = auth.requireUser(req);
    limit('verify:' + u.id, 30, 60000);
    const b = await readJson(req, 1024);
    const p = db.s.getPayment.get(String(b.orderId || ''));
    if (!p || p.user_id !== u.id) throw new HttpError(404, 'That payment isn’t on your account.', 'not_found');
    let status;
    try { status = await confirm(p); }
    catch (e) { console.error('[cashfree] get order', e.status, e.message); throw new HttpError(502, 'Couldn’t check the payment with Cashfree. Refresh in a minute.', 'gateway'); }
    const me = db.s.getUser.get(u.id);
    send(res, 200, { status, proUntil: me.pro_until > Date.now() ? me.pro_until : null, user: auth.publicUser(me) });
  });

  // Cashfree's server tells us about a payment. Signed with our secret; never trust it unsigned.
  r.post('/api/billing/webhook', async (req, res) => {
    if (!on()) throw new HttpError(503, 'Payments aren’t set up.', 'unavailable');
    const raw = await readRaw(req);
    if (!cashfree.verifySignature(raw, req.headers['x-webhook-timestamp'], req.headers['x-webhook-signature']))
      throw new HttpError(401, 'Bad signature.', 'bad_signature');
    let ev; try { ev = JSON.parse(raw); } catch (e) { throw new HttpError(400, 'Bad JSON.', 'bad_json'); }
    const orderId = ev && ev.data && ev.data.order && ev.data.order.order_id;
    const p = orderId && db.s.getPayment.get(orderId);
    if (p && ev.type === 'PAYMENT_SUCCESS_WEBHOOK') {
      try { await confirm(p); } catch (e) { console.error('[cashfree] webhook confirm', e.message); throw new HttpError(502, 'Retry later.', 'gateway'); }
    }
    send(res, 200, { ok: true });
  });
};
