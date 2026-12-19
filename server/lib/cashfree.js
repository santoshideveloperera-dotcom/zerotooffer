// Cashfree Payment Gateway: create an order, read an order's status, and check webhook signatures.
// Docs: https://www.cashfree.com/docs/api-reference/payments/latest/orders/create
const crypto = require('node:crypto');

function createCashfree(cfg, fetchImpl = fetch) {
  const enabled = () => !!(cfg.cashfreeAppId && cfg.cashfreeSecret);
  const headers = () => ({
    'content-type': 'application/json',
    'x-client-id': cfg.cashfreeAppId,
    'x-client-secret': cfg.cashfreeSecret,
    'x-api-version': cfg.cashfreeApiVersion
  });
  async function call(method, path, body) {
    const r = await fetchImpl(cfg.cashfreeBase + path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined });
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error((data && data.message) || `Cashfree answered ${r.status}`); err.status = r.status; err.cf = data; throw err; }
    return data;
  }
  return {
    enabled,
    mode: () => (cfg.cashfreeEnv === 'production' ? 'production' : 'sandbox'),
    createOrder: o => call('POST', '/orders', o),
    getOrder: id => call('GET', '/orders/' + encodeURIComponent(id)),
    // signature = base64( HMAC-SHA256( timestamp + rawBody, secret ) )
    verifySignature(rawBody, timestamp, signature) {
      if (!timestamp || !signature) return false;
      const want = crypto.createHmac('sha256', cfg.cashfreeSecret).update(String(timestamp) + rawBody).digest('base64');
      const a = Buffer.from(want), b = Buffer.from(String(signature));
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
  };
}

module.exports = { createCashfree };
