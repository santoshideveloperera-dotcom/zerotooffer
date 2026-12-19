// Security headers, a cross-site request check for writes, and simple in-memory rate limits.
const { HttpError } = require('./http');

const CSP = [
  "default-src 'self'",
  // index.html has inline scripts and styles; everything else must come from this site.
  "script-src 'self' 'unsafe-inline' https://sdk.cashfree.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://*.cashfree.com",
  "worker-src 'self' blob:",
  "frame-src 'self' blob: data: https://*.cashfree.com",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.cashfree.com",
  "frame-ancestors 'none'"
].join('; ');

function securityHeaders(res, { secure }) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

// Writes must come from our own pages: a custom header (which other sites can't send without
// a CORS preflight we never approve) plus, when the browser sends one, a matching Origin.
function checkSameSite(req, appUrl) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  if (req.headers['x-zto'] !== '1') throw new HttpError(403, 'This request didn’t come from the site.', 'csrf');
  const origin = req.headers.origin;
  if (origin && origin !== appUrl && origin !== 'null') {
    const host = req.headers.host;
    let ok = false; try { ok = new URL(origin).host === host; } catch (e) {}
    if (!ok) throw new HttpError(403, 'This request came from another site.', 'csrf');
  }
}

// Fixed-window counters kept in memory. Good for one server; move to Redis when you run several.
function createLimiter() {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, 60000).unref();
  return function limit(key, max, windowMs) {
    const now = Date.now(); let e = hits.get(key);
    if (!e || e.reset < now) { e = { n: 0, reset: now + windowMs }; hits.set(key, e); }
    e.n++;
    if (e.n > max) {
      const err = new HttpError(429, 'Too many requests. Wait a minute and try again.', 'rate_limited');
      err.retryAfter = Math.ceil((e.reset - now) / 1000);
      throw err;
    }
  };
}

module.exports = { securityHeaders, checkSameSite, createLimiter, CSP };
