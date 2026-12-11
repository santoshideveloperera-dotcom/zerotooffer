// Sign up, sign in, sign out, password reset and account settings.
const { HttpError, readJson, send } = require('../lib/http');
const { hashPassword, verifyPassword, DUMMY, sha, token } = require('../lib/auth');

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const cleanEmail = e => String(e || '').trim().toLowerCase();
const cleanName = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 60);
function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 8) throw new HttpError(400, 'Use a password of at least 8 characters.', 'weak_password');
  if (p.length > 200) throw new HttpError(400, 'That password is too long.', 'weak_password');
}

module.exports = function authRoutes(r, { db, cfg, auth, limit, mail, ip }) {
  r.get('/api/me', (req, res) => {
    const u = auth.currentUser(req);
    send(res, 200, { user: u ? auth.publicUser(u) : null });
  });

  r.post('/api/auth/signup', async (req, res) => {
    limit('signup:' + ip(req), 30, 60 * 60000); // generous: many students share one college IP
    const b = await readJson(req);
    const email = cleanEmail(b.email), name = cleanName(b.name);
    if (!EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email address.', 'bad_email');
    if (!name) throw new HttpError(400, 'Enter your name.', 'bad_name');
    checkPassword(b.password);
    if (db.s.getUserByEmail.get(email)) throw new HttpError(409, 'An account with this email already exists. Sign in instead.', 'exists');
    const now = Date.now();
    const role = cfg.adminEmails.includes(email) ? 'admin' : 'user';
    const { lastInsertRowid } = db.s.insertUser.run(email, name, hashPassword(b.password), role, now, now);
    auth.startSession(res, Number(lastInsertRowid));
    send(res, 201, { user: auth.publicUser(db.s.getUser.get(lastInsertRowid)) });
  });

  r.post('/api/auth/login', async (req, res) => {
    limit('login:' + ip(req), 50, 15 * 60000);
    const b = await readJson(req);
    const email = cleanEmail(b.email);
    limit('login-email:' + email, 10, 15 * 60000);
    const u = email ? db.s.getUserByEmail.get(email) : null;
    const ok = verifyPassword(String(b.password || ''), u ? u.pass_hash : DUMMY);
    if (!u || !ok) throw new HttpError(401, 'That email and password don’t match an account.', 'bad_login');
    auth.startSession(res, u.id);
    send(res, 200, { user: auth.publicUser(u) });
  });

  r.post('/api/auth/logout', (req, res) => { auth.endSession(req, res); send(res, 200, { ok: true }); });

  r.post('/api/auth/forgot', async (req, res) => {
    limit('forgot:' + ip(req), 20, 15 * 60000);
    const b = await readJson(req);
    const email = cleanEmail(b.email);
    const u = EMAIL.test(email) && db.s.getUserByEmail.get(email);
    if (u) {
      limit('forgot-email:' + email, 3, 60 * 60000);
      const t = token();
      db.s.deleteResets.run(u.id);
      db.s.insertReset.run(sha(t), u.id, Date.now() + 60 * 60000);
      const link = `${cfg.appUrl}/#reset-${t}`;
      await mail({ to: u.email, subject: 'Reset your Zero to Offer password',
        text: `Hi ${u.name},\n\nUse this link to choose a new password. It works for one hour:\n${link}\n\nIf you didn’t ask for this, you can ignore this email.` });
    }
    // Same answer either way, so this can't be used to find out who has an account.
    send(res, 200, { ok: true });
  });

  r.post('/api/auth/reset', async (req, res) => {
    limit('reset:' + ip(req), 10, 15 * 60000);
    const b = await readJson(req);
    checkPassword(b.password);
    const row = b.token ? db.s.getReset.get(sha(String(b.token))) : null;
    if (!row || row.expires_at < Date.now()) throw new HttpError(400, 'This reset link has expired or was already used. Ask for a new one.', 'bad_token');
    db.tx(() => { db.s.setPass.run(hashPassword(b.password), row.user_id); db.s.deleteResets.run(row.user_id); db.s.deleteUserSessions.run(row.user_id); });
    auth.startSession(res, row.user_id);
    send(res, 200, { user: auth.publicUser(db.s.getUser.get(row.user_id)) });
  });

  r.patch('/api/me', async (req, res) => {
    const u = auth.requireUser(req);
    const b = await readJson(req);
    const name = cleanName(b.name);
    if (!name) throw new HttpError(400, 'Enter your name.', 'bad_name');
    db.s.setName.run(name, u.id);
    send(res, 200, { user: auth.publicUser(db.s.getUser.get(u.id)) });
  });

  r.post('/api/me/password', async (req, res) => {
    const u = auth.requireUser(req);
    limit('chpass:' + u.id, 5, 15 * 60000);
    const b = await readJson(req);
    if (!verifyPassword(String(b.current || ''), u.pass_hash)) throw new HttpError(400, 'Your current password isn’t right.', 'bad_password');
    checkPassword(b.password);
    db.tx(() => { db.s.setPass.run(hashPassword(b.password), u.id); db.s.deleteUserSessions.run(u.id); });
    auth.startSession(res, u.id);
    send(res, 200, { ok: true });
  });

  r.delete('/api/me', async (req, res) => {
    const u = auth.requireUser(req);
    limit('delete:' + u.id, 5, 15 * 60000);
    const b = await readJson(req);
    if (!verifyPassword(String(b.password || ''), u.pass_hash)) throw new HttpError(400, 'Your password isn’t right.', 'bad_password');
    db.s.deleteUser.run(u.id); // progress, posts, sessions and usage go with it (ON DELETE CASCADE)
    auth.endSession(req, res);
    send(res, 200, { ok: true });
  });

  // Everything we hold about the signed-in user, as one JSON download.
  r.get('/api/me/export', (req, res) => {
    const u = auth.requireUser(req);
    const progress = db.s.getProgress.all(u.id);
    const posts = db.raw.prepare('SELECT thread, text, created_at FROM posts WHERE user_id = ? AND deleted = 0').all(u.id);
    send(res, 200, { user: auth.publicUser(u), progress, posts }, { 'Content-Disposition': 'attachment; filename="zero-to-offer-data.json"' });
  });
};
