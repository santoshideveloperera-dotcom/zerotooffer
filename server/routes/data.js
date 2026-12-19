// Progress sync, discussions, AI and admin.
const { HttpError, readJson, send } = require('../lib/http');
const { extractJson } = require('../lib/ai');

const KEY = /^zto-[a-z0-9-]{1,40}$/;
const THREAD = /^[a-z]{1,3}-[a-z0-9-]{1,100}$/;
const MAX_VALUE = 512 * 1024, MAX_TOTAL = 5 * 1024 * 1024;
const day = () => new Date().toISOString().slice(0, 10);

module.exports = function dataRoutes(r, { db, cfg, auth, limit, ai, ip, cashfree }) {
  /* ---------- progress ---------- */
  r.get('/api/progress', (req, res) => {
    const u = auth.requireUser(req);
    const items = {};
    for (const row of db.s.getProgress.all(u.id)) items[row.key] = { v: row.value, at: row.at };
    send(res, 200, { items });
  });

  r.put('/api/progress/:key', async (req, res) => {
    const u = auth.requireUser(req);
    limit('progress:' + u.id, 240, 60000);
    const key = req.params.key;
    if (!KEY.test(key)) throw new HttpError(400, 'Unknown progress key.', 'bad_key');
    const b = await readJson(req, MAX_VALUE + 4096);
    if (typeof b.v !== 'string') throw new HttpError(400, 'Send the value as a string.', 'bad_value');
    if (b.v.length > MAX_VALUE) throw new HttpError(413, 'That progress entry is too large.', 'too_large');
    const at = Math.min(Number(b.at) || Date.now(), Date.now() + 60000);
    const cur = db.s.getProgressKey.get(u.id, key);
    if (cur && cur.at > at) return send(res, 200, { stored: false, reason: 'newer_on_server' });
    if (db.s.progressSize.get(u.id, key).n + b.v.length > MAX_TOTAL) throw new HttpError(413, 'Your saved progress is over the 5 MB limit.', 'quota');
    db.s.upsertProgress.run(u.id, key, b.v, at);
    send(res, 200, { stored: true });
  });

  /* ---------- discussions ---------- */
  const shape = (p, me) => ({ id: p.id, thread: p.thread, text: p.text, at: p.created_at, author: { id: p.user_id, name: p.name },
    mine: !!me && me.id === p.user_id, canDelete: !!me && (me.id === p.user_id || auth.isAdmin(me)) });

  r.get('/api/posts', (req, res) => {
    const thread = new URL(req.url, 'http://x').searchParams.get('thread') || '';
    if (!THREAD.test(thread)) throw new HttpError(400, 'Unknown discussion.', 'bad_thread');
    const me = auth.currentUser(req);
    send(res, 200, { posts: db.s.threadPosts.all(thread).map(p => shape(p, me)) });
  });

  r.post('/api/posts', async (req, res) => {
    const u = auth.requireUser(req);
    limit('post:' + u.id, 8, 60000);
    limit('post-day:' + u.id, 100, 86400000);
    const b = await readJson(req, 8192);
    const thread = String(b.thread || ''), text = String(b.text || '').trim();
    if (!THREAD.test(thread)) throw new HttpError(400, 'Unknown discussion.', 'bad_thread');
    if (!text) throw new HttpError(400, 'Write something first.', 'empty');
    if (text.length > 1000) throw new HttpError(400, 'Keep posts under 1,000 characters.', 'too_long');
    const { lastInsertRowid } = db.s.insertPost.run(thread, u.id, text, Date.now());
    const p = db.raw.prepare('SELECT p.id, p.thread, p.text, p.created_at, p.user_id, u.name FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?').get(lastInsertRowid);
    send(res, 201, { post: shape(p, u) });
  });

  r.delete('/api/posts/:id', (req, res) => {
    const u = auth.requireUser(req);
    const p = db.s.getPost.get(Number(req.params.id));
    if (!p) throw new HttpError(404, 'That post doesn’t exist.', 'not_found');
    if (p.user_id !== u.id && !auth.isAdmin(u)) throw new HttpError(403, 'You can only remove your own posts.', 'forbidden');
    db.s.deletePost.run(p.id);
    send(res, 200, { ok: true });
  });

  /* ---------- AI ---------- */
  // With payments switched on, free accounts get a small daily taste of AI and Pro gets the full limit.
  const paywall = () => !!(cashfree && cashfree.enabled());
  const dailyFor = u => (!paywall() || auth.isPro(u) || auth.isAdmin(u)) ? cfg.aiDailyLimit : cfg.aiFreeDaily;
  const remaining = u => Math.max(0, dailyFor(u) - ((db.s.getUsage.get(u.id, day()) || {}).count || 0));

  r.get('/api/ai/status', (req, res) => {
    const u = auth.currentUser(req);
    send(res, 200, { enabled: ai.enabled(), signedIn: !!u, remaining: u ? remaining(u) : 0, dailyLimit: u ? dailyFor(u) : cfg.aiDailyLimit, pro: !!u && auth.isPro(u), paywall: paywall() });
  });

  r.post('/api/ai', async (req, res) => {
    const u = auth.requireUser(req);
    if (!ai.enabled()) throw new HttpError(503, 'AI features aren’t set up on this server yet.', 'unavailable');
    limit('ai:' + u.id, 12, 60000);
    if (!auth.isAdmin(u) && remaining(u) <= 0) {
      if (paywall() && !auth.isPro(u)) throw new HttpError(402, `You’ve used today’s ${cfg.aiFreeDaily} free AI requests. Pro gives you ${cfg.aiDailyLimit} a day for mock interviews and plan reviews.`, 'pro_required');
      throw new HttpError(429, `You’ve used today’s ${dailyFor(u)} AI requests. They reset at midnight UTC.`, 'quota');
    }
    const b = await readJson(req, 200 * 1024);
    const input = b.input;
    const size = JSON.stringify(input || '').length;
    if (!input || size > 120000) throw new HttpError(400, size ? 'That request is too long for the AI.' : 'Nothing to send.', 'bad_input');
    db.s.bumpUsage.run(u.id, day());
    const system = b.json ? 'Reply with a single JSON object only. No prose before or after it, no code fences.' : undefined;
    if (b.stream && !b.json) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      try { await ai.call({ input, stream: true, onText: t => res.write(t) }); }
      catch (e) { res.write('\n\n[The AI reply was cut off. Try again.]'); console.error('[ai]', e.message); }
      return res.end();
    }
    let text;
    try { text = await ai.call({ input, system }); }
    catch (e) { console.error('[ai]', e.message); throw new HttpError(e.status || 502, 'The AI service didn’t answer. Try again in a moment.', 'ai_failed'); }
    if (b.json) {
      const json = extractJson(text);
      if (!json) throw new HttpError(502, 'The AI reply wasn’t in the expected format. Try again.', 'ai_format');
      return send(res, 200, { json, remaining: remaining(u) });
    }
    send(res, 200, { text, remaining: remaining(u) });
  });

  /* ---------- admin ---------- */
  r.get('/api/admin/stats', (req, res) => {
    auth.requireAdmin(req);
    const now = Date.now(), d7 = now - 7 * 86400000, d1 = now - 86400000;
    const S = db.s.stat;
    send(res, 200, {
      users: S.users.get().n, signups7d: S.signups.get(d7).n, active1d: S.active.get(d1).n, active7d: S.active.get(d7).n,
      posts: S.posts.get().n, aiToday: S.aiToday.get(day()).n,
      recentUsers: S.recentUsers.all(), topThreads: S.topThreads.all(), recentPosts: db.s.recentPosts.all(30),
      pro: S.pro.get(now).n, paid30d: S.revenue.get(now - 30 * 86400000), paidAll: S.revenue.get(0), recentPayments: S.recentPayments.all()
    });
  });

  r.get('/api/health', (req, res) => send(res, 200, { ok: true, ai: ai.enabled(), time: Date.now() }));
};
