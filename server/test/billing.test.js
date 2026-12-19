// Pro payments through a fake Cashfree: order → verify → Pro, webhook signatures, AI paywall.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { loadConfig } = require('../lib/config');
const { openDb } = require('../lib/db');
const { createApp } = require('../app');

const SECRET = 'cf-test-secret';
let server, base, db, fakeCF, fakeAI, orders = new Map(), cfCalls = [];

function startFakeCashfree() {
  return new Promise(resolve => {
    fakeCF = http.createServer((req, res) => {
      let body = ''; req.on('data', c => body += c); req.on('end', () => {
        cfCalls.push({ method: req.method, url: req.url, headers: req.headers, body: body && JSON.parse(body) });
        res.setHeader('content-type', 'application/json');
        if (req.headers['x-client-secret'] !== SECRET) { res.writeHead(401); return res.end('{"message":"auth"}'); }
        if (req.method === 'POST' && req.url === '/pg/orders') {
          const b = JSON.parse(body);
          orders.set(b.order_id, { order_id: b.order_id, order_amount: b.order_amount, order_status: 'ACTIVE' });
          return res.end(JSON.stringify({ order_id: b.order_id, payment_session_id: 'session_' + b.order_id, order_status: 'ACTIVE' }));
        }
        const m = /^\/pg\/orders\/(.+)$/.exec(req.url);
        if (req.method === 'GET' && m && orders.has(decodeURIComponent(m[1]))) return res.end(JSON.stringify(orders.get(decodeURIComponent(m[1]))));
        res.writeHead(404); res.end('{"message":"not found"}');
      });
    }).listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${fakeCF.address().port}/pg`));
  });
}
function startFakeAI() {
  return new Promise(resolve => {
    fakeAI = http.createServer((req, res) => { req.resume(); req.on('end', () => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ content: [{ type: 'text', text: 'ok' }] })); }); })
      .listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${fakeAI.address().port}/v1/messages`));
  });
}

before(async () => {
  const cfUrl = await startFakeCashfree(), aiUrl = await startFakeAI();
  const cfg = loadConfig({ PORT: '0', NODE_ENV: 'test', ANTHROPIC_API_KEY: 'k', ANTHROPIC_API_URL: aiUrl, AI_DAILY_LIMIT: '5', AI_FREE_DAILY: '1',
    CASHFREE_APP_ID: 'app', CASHFREE_SECRET_KEY: SECRET, CASHFREE_API_URL: cfUrl });
  db = openDb(':memory:');
  await new Promise(r => { server = http.createServer(createApp({ cfg, db })).listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fakeCF.close(); fakeAI.close(); db.close(); });

function client() {
  let jar = '';
  return async (method, path, body, extra = {}) => {
    const headers = Object.assign({ 'x-zto': '1' }, body !== undefined ? { 'content-type': 'application/json' } : {}, jar ? { cookie: jar } : {}, extra);
    const r = await fetch(base + path, { method, headers, body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) jar = sc.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  };
}
async function signUp(email) { const c = client(); assert.equal((await c('POST', '/api/auth/signup', { name: 'P', email, password: 'longpassword1' })).status, 201); return c; }
const sign = (ts, raw) => crypto.createHmac('sha256', SECRET).update(ts + raw).digest('base64');

test('plans are listed and the CSP allows the Cashfree SDK', async () => {
  const r = await fetch(base + '/api/billing/plans'); const b = await r.json();
  assert.equal(b.enabled, true);
  assert.deepEqual(b.plans.map(p => [p.id, p.amount, p.days]), [['month', 299, 30], ['year', 1999, 365]]);
  assert.match(r.headers.get('content-security-policy'), /sdk\.cashfree\.com/);
});

test('free users hit the paywall after their free AI request', async () => {
  const c = await signUp('free@example.com');
  assert.equal((await c('POST', '/api/ai', { input: 'hi' })).status, 200);
  const r = await c('POST', '/api/ai', { input: 'again' });
  assert.equal(r.status, 402); assert.equal(r.body.code, 'pro_required');
});

test('order needs sign-in, a valid plan and a phone number', async () => {
  assert.equal((await client()('POST', '/api/billing/order', { plan: 'month', phone: '9876543210' })).status, 401);
  const c = await signUp('val@example.com');
  assert.equal((await c('POST', '/api/billing/order', { plan: 'lifetime', phone: '9876543210' })).body.code, 'bad_plan');
  assert.equal((await c('POST', '/api/billing/order', { plan: 'month', phone: '12345' })).body.code, 'bad_phone');
});

test('pay → verify grants Pro once, and Pro lifts the AI limit', async () => {
  const c = await signUp('buyer@example.com');
  const o = await c('POST', '/api/billing/order', { plan: 'month', phone: '+91 98765 43210' });
  assert.equal(o.status, 201); assert.match(o.body.paymentSessionId, /^session_zto_/);
  const sent = cfCalls.find(x => x.method === 'POST' && x.body.order_id === o.body.orderId);
  assert.equal(sent.body.order_amount, 299); assert.equal(sent.body.customer_details.customer_phone, '9876543210');
  assert.equal(sent.headers['x-api-version'], '2025-01-01');
  assert.ok(!sent.body.order_meta.notify_url, 'no webhook URL on http');

  let v = await c('POST', '/api/billing/verify', { orderId: o.body.orderId });
  assert.equal(v.body.status, 'pending'); assert.equal(v.body.proUntil, null);

  orders.get(o.body.orderId).order_status = 'PAID';
  v = await c('POST', '/api/billing/verify', { orderId: o.body.orderId });
  assert.equal(v.body.status, 'paid'); assert.equal(v.body.user.plan, 'pro');
  const until = v.body.proUntil; const days = (until - Date.now()) / 86400000;
  assert.ok(days > 29.9 && days <= 30);
  v = await c('POST', '/api/billing/verify', { orderId: o.body.orderId });
  assert.equal(v.body.proUntil, until, 'verifying again must not add days');

  for (let i = 0; i < 5; i++) assert.equal((await c('POST', '/api/ai', { input: 'q' + i })).status, 200);
  assert.equal((await c('POST', '/api/ai', { input: 'over' })).body.code, 'quota');

  // A second purchase stacks on top of the remaining time.
  const o2 = await c('POST', '/api/billing/order', { plan: 'year', phone: '9876543210' });
  orders.get(o2.body.orderId).order_status = 'PAID';
  v = await c('POST', '/api/billing/verify', { orderId: o2.body.orderId });
  assert.ok(Math.abs(v.body.proUntil - (until + 365 * 86400000)) < 1000);
});

test('an underpaid order is not granted', async () => {
  const c = await signUp('cheat@example.com');
  const o = await c('POST', '/api/billing/order', { plan: 'year', phone: '9876543210' });
  Object.assign(orders.get(o.body.orderId), { order_status: 'PAID', order_amount: 1 });
  const v = await c('POST', '/api/billing/verify', { orderId: o.body.orderId });
  assert.equal(v.body.status, 'pending'); assert.equal(v.body.proUntil, null);
});

test('you can’t verify someone else’s order', async () => {
  const a = await signUp('a@example.com'), b = await signUp('b@example.com');
  const o = await a('POST', '/api/billing/order', { plan: 'month', phone: '9876543210' });
  assert.equal((await b('POST', '/api/billing/verify', { orderId: o.body.orderId })).status, 404);
});

test('webhook: signed events grant Pro, unsigned ones are refused', async () => {
  const c = await signUp('hook@example.com');
  const o = await c('POST', '/api/billing/order', { plan: 'month', phone: '9876543210' });
  orders.get(o.body.orderId).order_status = 'PAID';
  const raw = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: o.body.orderId, order_amount: 299 } } });
  const ts = String(Math.floor(Date.now() / 1000));
  const post = headers => fetch(base + '/api/billing/webhook', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers), body: raw });
  assert.equal((await post({})).status, 401);
  assert.equal((await post({ 'x-webhook-timestamp': ts, 'x-webhook-signature': sign(ts, raw + ' ') })).status, 401);
  assert.equal((await c('GET', '/api/me')).body.user.plan, 'free');
  assert.equal((await post({ 'x-webhook-timestamp': ts, 'x-webhook-signature': sign(ts, raw) })).status, 200);
  assert.equal((await c('GET', '/api/me')).body.user.plan, 'pro');
});
