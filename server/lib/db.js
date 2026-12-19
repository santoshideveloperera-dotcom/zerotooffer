// SQLite storage using Node's built-in node:sqlite. Every query the app runs lives in this file,
// so moving to Postgres or MongoDB later means rewriting only this module.
const fs = require('node:fs');
const path = require('node:path');
process.removeAllListeners('warning'); // hide the one-time "SQLite is experimental" notice
const { DatabaseSync } = require('node:sqlite');

const MIGRATIONS = [
  `CREATE TABLE users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     pass_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'user',
     plan TEXT NOT NULL DEFAULT 'free',
     created_at INTEGER NOT NULL,
     last_seen INTEGER
   );
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL
   );
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE progress (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     key TEXT NOT NULL,
     value TEXT NOT NULL,
     at INTEGER NOT NULL,
     PRIMARY KEY (user_id, key)
   );
   CREATE TABLE posts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     thread TEXT NOT NULL,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     text TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     deleted INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX posts_thread ON posts(thread, created_at);
   CREATE TABLE password_resets (
     token_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL
   );
   CREATE TABLE ai_usage (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     day TEXT NOT NULL,
     count INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, day)
   );`,
  `ALTER TABLE users ADD COLUMN pro_until INTEGER;
   CREATE TABLE payments (
     order_id TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     plan TEXT NOT NULL,
     amount INTEGER NOT NULL,
     days INTEGER NOT NULL,
     status TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     paid_at INTEGER
   );
   CREATE INDEX payments_user ON payments(user_id, created_at);`
];

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const version = db.prepare('PRAGMA user_version').get().user_version;
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN');
    try { db.exec(MIGRATIONS[v]); db.exec(`PRAGMA user_version = ${v + 1}`); db.exec('COMMIT'); }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  return repo(db);
}

function repo(db) {
  const q = sql => db.prepare(sql);
  const s = {
    getUserByEmail: q('SELECT * FROM users WHERE email = ?'),
    getUser: q('SELECT * FROM users WHERE id = ?'),
    insertUser: q('INSERT INTO users (email, name, pass_hash, role, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?)'),
    setName: q('UPDATE users SET name = ? WHERE id = ?'),
    setPass: q('UPDATE users SET pass_hash = ? WHERE id = ?'),
    setRole: q('UPDATE users SET role = ? WHERE id = ?'),
    touchUser: q('UPDATE users SET last_seen = ? WHERE id = ?'),
    deleteUser: q('DELETE FROM users WHERE id = ?'),
    insertSession: q('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    getSession: q('SELECT s.user_id, s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'),
    deleteSession: q('DELETE FROM sessions WHERE token_hash = ?'),
    deleteUserSessions: q('DELETE FROM sessions WHERE user_id = ?'),
    purgeSessions: q('DELETE FROM sessions WHERE expires_at < ?'),
    getProgress: q('SELECT key, value, at FROM progress WHERE user_id = ?'),
    getProgressKey: q('SELECT at FROM progress WHERE user_id = ? AND key = ?'),
    progressSize: q('SELECT COALESCE(SUM(LENGTH(value)), 0) AS n FROM progress WHERE user_id = ? AND key <> ?'),
    upsertProgress: q(`INSERT INTO progress (user_id, key, value, at) VALUES (?, ?, ?, ?)
                       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, at = excluded.at`),
    threadPosts: q(`SELECT p.id, p.thread, p.text, p.created_at, p.user_id, u.name FROM posts p JOIN users u ON u.id = p.user_id
                    WHERE p.thread = ? AND p.deleted = 0 ORDER BY p.created_at ASC LIMIT 500`),
    recentPosts: q(`SELECT p.id, p.thread, p.text, p.created_at, p.user_id, u.name, u.email FROM posts p JOIN users u ON u.id = p.user_id
                    WHERE p.deleted = 0 ORDER BY p.created_at DESC LIMIT ?`),
    insertPost: q('INSERT INTO posts (thread, user_id, text, created_at) VALUES (?, ?, ?, ?)'),
    getPost: q('SELECT * FROM posts WHERE id = ? AND deleted = 0'),
    deletePost: q('UPDATE posts SET deleted = 1 WHERE id = ?'),
    insertReset: q('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    getReset: q('SELECT * FROM password_resets WHERE token_hash = ?'),
    deleteResets: q('DELETE FROM password_resets WHERE user_id = ?'),
    getUsage: q('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?'),
    bumpUsage: q(`INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, 1)
                  ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1`),
    insertPayment: q('INSERT INTO payments (order_id, user_id, plan, amount, days, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    getPayment: q('SELECT * FROM payments WHERE order_id = ?'),
    markPaid: q("UPDATE payments SET status = 'paid', paid_at = ? WHERE order_id = ?"),
    setPaymentStatus: q('UPDATE payments SET status = ? WHERE order_id = ?'),
    setPro: q("UPDATE users SET pro_until = ?, plan = 'pro' WHERE id = ?"),
    stat: {
      users: q('SELECT COUNT(*) AS n FROM users'),
      signups: q('SELECT COUNT(*) AS n FROM users WHERE created_at >= ?'),
      active: q('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?'),
      posts: q('SELECT COUNT(*) AS n FROM posts WHERE deleted = 0'),
      aiToday: q('SELECT COALESCE(SUM(count), 0) AS n FROM ai_usage WHERE day = ?'),
      recentUsers: q('SELECT id, name, email, created_at, last_seen FROM users ORDER BY created_at DESC LIMIT 20'),
      topThreads: q('SELECT thread, COUNT(*) AS n FROM posts WHERE deleted = 0 GROUP BY thread ORDER BY n DESC LIMIT 10'),
      pro: q('SELECT COUNT(*) AS n FROM users WHERE pro_until > ?'),
      revenue: q("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'paid' AND paid_at >= ?"),
      recentPayments: q("SELECT p.order_id, p.plan, p.amount, p.status, p.created_at, p.paid_at, u.email FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT 20")
    }
  };
  const tx = fn => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  return { raw: db, s, tx, close: () => db.close() };
}

module.exports = { openDb };
