// Serves files from public/ with ETags, gzip and sensible caching.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2'
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.xml', '.webmanifest']);

function createStatic(root, { appUrl = '' } = {}) {
  const cache = new Map(); // path -> { mtime, size, body, gz, etag }
  const rootResolved = path.resolve(root);
  function load(file) {
    let st; try { st = fs.statSync(file); } catch (e) { return null; }
    if (!st.isFile()) return null;
    const hit = cache.get(file);
    if (hit && hit.mtime === st.mtimeMs && hit.size === st.size) return hit;
    const ext = path.extname(file).toLowerCase();
    let body = fs.readFileSync(file);
    // Pages carry %APP_URL% where an absolute link is needed (canonical URL, social previews).
    if (ext === '.html' && appUrl) body = Buffer.from(body.toString('utf8').split('%APP_URL%').join(appUrl));
    const entry = { mtime: st.mtimeMs, size: st.size, body, ext, etag: `W/"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`,
      gz: COMPRESSIBLE.has(ext) && body.length > 1024 ? zlib.gzipSync(body, { level: 9 }) : null };
    cache.set(file, entry); return entry;
  }
  return function serve(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    let rel; try { rel = decodeURIComponent(pathname); } catch (e) { return false; }
    if (rel.includes('\0')) return false;
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(rootResolved, '.' + rel);
    if (!file.startsWith(rootResolved + path.sep)) return false;
    if (path.basename(file).startsWith('.')) return false;
    const e = load(file); if (!e) return false;
    const headers = { 'Content-Type': TYPES[e.ext] || 'application/octet-stream', ETag: e.etag, Vary: 'Accept-Encoding',
      'Cache-Control': e.ext === '.html' ? 'no-cache' : 'public, max-age=3600, must-revalidate' };
    if (req.headers['if-none-match'] === e.etag) { res.writeHead(304, headers); res.end(); return true; }
    const useGz = e.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (useGz) headers['Content-Encoding'] = 'gzip';
    const body = useGz ? e.gz : e.body;
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
    return true;
  };
}

module.exports = { createStatic };
