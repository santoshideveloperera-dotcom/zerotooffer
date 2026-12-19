// Builds the request handler. Kept separate from index.js so tests can run it on a random port.
const { createRouter, send, HttpError, clientIp } = require('./lib/http');
const { securityHeaders, checkSameSite, createLimiter } = require('./lib/security');
const { createStatic } = require('./lib/static');
const { createAuth } = require('./lib/auth');
const { createMailer } = require('./lib/mail');
const { createAI } = require('./lib/ai');
const { createCashfree } = require('./lib/cashfree');

const sitemap = base => '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  ['/', '/privacy.html', '/terms.html'].map(p => `  <url><loc>${base}${p}</loc></url>`).join('\n') + '\n</urlset>\n';

function createApp({ cfg, db, fetchImpl }) {
  const router = createRouter();
  const ctx = { db, cfg, auth: createAuth(db, cfg), limit: createLimiter(), mail: createMailer(cfg, fetchImpl), ai: createAI(cfg, fetchImpl), cashfree: createCashfree(cfg, fetchImpl || fetch), ip: req => clientIp(req, cfg.trustProxy) };
  require('./routes/auth')(router, ctx);
  require('./routes/data')(router, ctx);
  require('./routes/billing')(router, ctx);
  const serveStatic = createStatic(cfg.publicDir, { appUrl: cfg.appUrl });

  // Clear out expired sessions once an hour.
  const sweep = setInterval(() => { try { db.s.purgeSessions.run(Date.now()); } catch (e) {} }, 3600000); sweep.unref();

  return async function handle(req, res) {
    securityHeaders(res, { secure: cfg.secureCookies });
    let pathname;
    try { pathname = new URL(req.url, 'http://local').pathname; } catch (e) { return send(res, 400, { error: 'Bad URL.' }); }
    try {
      if (pathname.startsWith('/api/')) {
        if (pathname !== '/api/billing/webhook') checkSameSite(req, cfg.appUrl); // Cashfree's server calls the webhook; it is checked by signature instead
        const m = router.match(req.method, pathname);
        if (!m) throw new HttpError(404, 'No such API endpoint.', 'not_found');
        if (m.methodNotAllowed) throw new HttpError(405, 'That method isn’t allowed here.', 'method');
        req.params = m.params;
        for (const h of m.handlers) { await h(req, res); if (res.writableEnded) return; }
        return;
      }
      if (pathname === '/robots.txt') return send(res, 200, `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${cfg.appUrl}/sitemap.xml\n`, { 'Cache-Control': 'public, max-age=86400' });
      if (pathname === '/sitemap.xml') return send(res, 200, sitemap(cfg.appUrl), { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
      if (serveStatic(req, res, pathname)) return;
      // Every page lives on index.html (the site uses #hash routes), so unknown paths get a plain 404.
      send(res, 404, 'Not found');
    } catch (e) {
      if (e instanceof HttpError) {
        const headers = e.retryAfter ? { 'Retry-After': String(e.retryAfter) } : {};
        return send(res, e.status, { error: e.message, code: e.code }, headers);
      }
      console.error('[error]', req.method, pathname, e);
      send(res, 500, { error: 'Something went wrong on the server.', code: 'server_error' });
    }
  };
}

module.exports = { createApp };
