// Password hashing (scrypt), sessions in httpOnly cookies, and helpers to require a signed-in user.
const crypto = require('node:crypto');
const { HttpError, parseCookies, cookie } = require('./http');

const COOKIE = 'zto_sid';
const N = 16384, R = 8, P = 1, KEYLEN = 64;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
function verifyPassword(pw, stored) {
  const [alg, n, r, p, salt, hash] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const got = crypto.scryptSync(pw, Buffer.from(salt, 'base64'), expected.length, { N: +n, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
  return got.length === expected.length && crypto.timingSafeEqual(got, expected);
}
// Spend the same time on unknown emails as on wrong passwords.
const DUMMY = hashPassword(crypto.randomBytes(12).toString('hex'));

const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const token = () => crypto.randomBytes(32).toString('base64url');

function createAuth(db, cfg) {
  const maxAge = cfg.sessionDays * 86400;
  function startSession(res, userId) {
    const t = token(), now = Date.now();
    db.s.insertSession.run(sha(t), userId, now, now + maxAge * 1000);
    res.setHeader('Set-Cookie', cookie(COOKIE, t, { maxAge, secure: cfg.secureCookies }));
  }
  function endSession(req, res) {
    const t = parseCookies(req.headers.cookie)[COOKIE];
    if (t) db.s.deleteSession.run(sha(t));
    res.setHeader('Set-Cookie', cookie(COOKIE, '', { maxAge: 0, secure: cfg.secureCookies }));
  }
  function currentUser(req) {
    if (req._user !== undefined) return req._user;
    const t = parseCookies(req.headers.cookie)[COOKIE];
    let u = null;
    if (t) {
      const row = db.s.getSession.get(sha(t));
      if (row && row.expires_at > Date.now()) {
        u = row;
        if (!row.last_seen || Date.now() - row.last_seen > 5 * 60000) db.s.touchUser.run(Date.now(), row.id);
      } else if (row) db.s.deleteSession.run(sha(t));
    }
    req._user = u; return u;
  }
  const isAdmin = u => !!u && (u.role === 'admin' || cfg.adminEmails.includes(u.email));
  function requireUser(req) { const u = currentUser(req); if (!u) throw new HttpError(401, 'Sign in to do this.', 'signed_out'); return u; }
  function requireAdmin(req) { const u = requireUser(req); if (!isAdmin(u)) throw new HttpError(403, 'Only admins can do this.', 'forbidden'); return u; }
  const isPro = u => !!u && (u.pro_until || 0) > Date.now();
  const publicUser = u => ({ id: u.id, email: u.email, name: u.name, plan: isPro(u) ? 'pro' : 'free', proUntil: isPro(u) ? u.pro_until : null, admin: isAdmin(u), createdAt: u.created_at });
  return { startSession, endSession, currentUser, requireUser, requireAdmin, isAdmin, isPro, publicUser };
}

module.exports = { hashPassword, verifyPassword, DUMMY, sha, token, createAuth, COOKIE };
