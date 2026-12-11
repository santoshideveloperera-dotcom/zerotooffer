// End-to-end tests: real server on a random port, real SQLite (in memory), fake AI and email services.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { loadConfig } = require('../lib/config');
const { openDb } = require('../lib/db');
const { createApp } = require('../app');

let server, base, db, fakeAI, aiCalls = [], mails = [];

// A stand-in for the Anthropic API: answers normally, streams when asked, returns JSON when the prompt asks.
function startFakeAI() {
  return new Promise(resolve => {
    fakeAI = http.createServer((req, res) => {
      let body = ''; req.on('data', c => body += c); req.on('end', () => {
        const b = JSON.parse(body); aiCalls.push({ headers: req.headers, body: b });
        const last = b.messages[b.messages.length - 1].content;
        const reply = b.system && b.system.includes('JSON') ? 'Sure! ```json\n{"verdict":"works","good":"Nice {braces} in strings"}\n```' : 'Echo: ' + last;
        if (b.stream) {
          res.writeHead(200, { 'content-type': 'text/event-stream' });
          for (const part of [reply.slice(0, 5), reply.slice(5)]) res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: part } })}\n\n`);
          res.end('event: message_stop\ndata: {"type":"message_stop"}\n\n');
        } else { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ content: [{ type: 'text', text: reply }] })); }
      });
    }).listen(0, () => resolve(`http://127.0.0.1:${fakeAI.address().port}/v1/messages`));
  });
}

before(async () => {
  const aiUrl = await startFakeAI();
  const cfg = loadConfig({ PORT: '0', ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_API_URL: aiUrl, AI_DAILY_LIMIT: '3', ADMIN_EMAILS: 'boss@example.com', NODE_ENV: 'test' });
  db = openDb(':memory:');
  const fetchImpl = async (url, opts) => { if (String(url).includes('resend')) { mails.push(JSON.parse(opts.body)); return { ok: true }; } return fetch(url, opts); };
  cfg.resendKey = 'test-resend';
  await new Promise(r => { server = http.createServer(createApp({ cfg, db, fetchImpl })).listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fakeAI.close(); db.close(); });

// A tiny client that keeps its own cookie, like one browser.
function client() {
  let jar = '';
  return async function call(method, path, body, extra = {}) {
    const headers = Object.assign({ 'x-zto': '1' }, body !== undefined ? { 'content-type': 'application/json' } : {}, jar ? { cookie: jar } : {}, extra);
    const r = await fetch(base + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) jar = sc.split(';')[0];
    const type = r.headers.get('content-type') || '';
    return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() : await r.text() };
  };
}

test('serves the site with security headers and gzip', async () => {
  const r = await fetch(base + '/', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Zero to Offer/);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const js = await fetch(base + '/js/ux.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type'), /javascript/);
  const again = await fetch(base + '/js/ux.js', { headers: { 'if-none-match': js.headers.get('etag') } });
  assert.equal(again.status, 304);
  assert.equal((await fetch(base + '/../server/index.js')).status, 404);
  assert.equal((await fetch(base + '/%2e%2e/server/index.js')).status, 404);
  assert.equal((await fetch(base + '/nope.html')).status, 404);
});

test('health and unknown endpoints', async () => {
  const c = client();
  assert.deepEqual((await c('GET', '/api/health')).body.ok, true);
  assert.equal((await c('GET', '/api/nope')).status, 404);
  assert.equal((await c('PUT', '/api/health', {})).status, 405);
});

test('writes need the site header and our origin', async () => {
  const noHeader = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(noHeader.status, 403);
  const c = client();
  const evil = await c('POST', '/api/auth/login', { email: 'a@b.co', password: 'x' }, { origin: 'https://evil.example' });
  assert.equal(evil.status, 403);
});

test('sign up, sign in, sign out', async () => {
  const c = client();
  assert.equal((await c('GET', '/api/me')).body.user, null);
  assert.equal((await c('POST', '/api/auth/signup', { email: 'bad', name: 'A', password: 'longenough' })).status, 400);
  assert.equal((await c('POST', '/api/auth/signup', { email: 'a@example.com', name: 'A', password: 'short' })).status, 400);
  const s = await c('POST', '/api/auth/signup', { email: 'Asha@Example.com', name: '  Asha   K ', password: 'correct horse' });
  assert.equal(s.status, 201);
  assert.equal(s.body.user.email, 'asha@example.com');
  assert.equal(s.body.user.name, 'Asha K');
  assert.match(s.headers.get('set-cookie'), /HttpOnly/);
  assert.equal((await c('GET', '/api/me')).body.user.name, 'Asha K');
  assert.equal((await c('POST', '/api/auth/signup', { email: 'asha@example.com', name: 'B', password: 'another one' })).status, 409);
  await c('POST', '/api/auth/logout', {});
  assert.equal((await c('GET', '/api/me')).body.user, null);
  assert.equal((await c('POST', '/api/auth/login', { email: 'asha@example.com', password: 'wrong pass' })).status, 401);
  assert.equal((await c('POST', '/api/auth/login', { email: 'nobody@example.com', password: 'wrong pass' })).status, 401);
  const ok = await c('POST', '/api/auth/login', { email: 'ASHA@example.com', password: 'correct horse' });
  assert.equal(ok.status, 200);
  assert.equal((await c('GET', '/api/me')).body.user.email, 'asha@example.com');
  // stored password is hashed
  assert.match(db.s.getUserByEmail.get('asha@example.com').pass_hash, /^scrypt\$/);
});

test('password reset by email', async () => {
  const c = client();
  await c('POST', '/api/auth/signup', { email: 'ravi@example.com', name: 'Ravi', password: 'first password' });
  const other = client();
  mails.length = 0;
  assert.equal((await other('POST', '/api/auth/forgot', { email: 'nobody@example.com' })).status, 200);
  assert.equal(mails.length, 0);
  assert.equal((await other('POST', '/api/auth/forgot', { email: 'ravi@example.com' })).status, 200);
  assert.equal(mails.length, 1);
  const tok = mails[0].text.match(/#reset-([A-Za-z0-9_-]+)/)[1];
  assert.equal((await other('POST', '/api/auth/reset', { token: 'wrong', password: 'new password 1' })).status, 400);
  const r = await other('POST', '/api/auth/reset', { token: tok, password: 'new password 1' });
  assert.equal(r.status, 200);
  assert.equal((await other('GET', '/api/me')).body.user.email, 'ravi@example.com');
  // old sessions are signed out, the token can't be reused, and the new password works
  assert.equal((await c('GET', '/api/me')).body.user, null);
  assert.equal((await other('POST', '/api/auth/reset', { token: tok, password: 'new password 2' })).status, 400);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'ravi@example.com', password: 'new password 1' })).status, 200);
});

test('progress sync keeps the newest value and stays private', async () => {
  const a = client(), b = client();
  await a('POST', '/api/auth/signup', { email: 'p1@example.com', name: 'P1', password: 'password 11' });
  await b('POST', '/api/auth/signup', { email: 'p2@example.com', name: 'P2', password: 'password 22' });
  assert.equal((await client()('GET', '/api/progress')).status, 401);
  assert.equal((await a('PUT', '/api/progress/zto-code', { v: '{"solved":{"two-sum":1}}', at: 1000 })).body.stored, true);
  assert.equal((await a('PUT', '/api/progress/zto-code', { v: 'older', at: 500 })).body.stored, false);
  assert.equal((await a('PUT', '/api/progress/not-ours', { v: 'x', at: 1 })).status, 400);
  assert.equal((await a('PUT', '/api/progress/zto-code', { v: 5, at: 1 })).status, 400);
  const got = await a('GET', '/api/progress');
  assert.equal(got.body.items['zto-code'].v, '{"solved":{"two-sum":1}}');
  assert.deepEqual((await b('GET', '/api/progress')).body.items, {});
});

test('discussions: post, read, remove, moderation', async () => {
  const a = client(), b = client(), boss = client(), anon = client();
  await a('POST', '/api/auth/signup', { email: 'd1@example.com', name: 'Dev One', password: 'password 11' });
  await b('POST', '/api/auth/signup', { email: 'd2@example.com', name: 'Dev Two', password: 'password 22' });
  await boss('POST', '/api/auth/signup', { email: 'boss@example.com', name: 'Boss', password: 'password 33' });
  assert.equal((await anon('POST', '/api/posts', { thread: 'q-two-sum', text: 'hi' })).status, 401);
  assert.equal((await a('POST', '/api/posts', { thread: 'Bad Thread', text: 'hi' })).status, 400);
  assert.equal((await a('POST', '/api/posts', { thread: 'q-two-sum', text: '   ' })).status, 400);
  const p1 = await a('POST', '/api/posts', { thread: 'q-two-sum', text: 'Use a map <b>not</b> two loops' });
  assert.equal(p1.status, 201);
  const p2 = await b('POST', '/api/posts', { thread: 'q-two-sum', text: 'Thanks!' });
  const list = await anon('GET', '/api/posts?thread=q-two-sum');
  assert.equal(list.body.posts.length, 2);
  assert.equal(list.body.posts[0].author.name, 'Dev One');
  assert.equal(list.body.posts[0].text, 'Use a map <b>not</b> two loops'); // stored as text; the page escapes it
  assert.equal(list.body.posts[0].canDelete, false);
  assert.equal((await b('DELETE', '/api/posts/' + p1.body.post.id)).status, 403);
  assert.equal((await a('DELETE', '/api/posts/' + p1.body.post.id)).status, 200);
  assert.equal((await boss('DELETE', '/api/posts/' + p2.body.post.id)).status, 200);
  assert.equal((await anon('GET', '/api/posts?thread=q-two-sum')).body.posts.length, 0);
});

test('AI: needs sign-in, streams, returns JSON, enforces the daily limit', async () => {
  const a = client();
  assert.equal((await a('POST', '/api/ai', { input: 'hi' })).status, 401);
  await a('POST', '/api/auth/signup', { email: 'ai@example.com', name: 'AI user', password: 'password 11' });
  assert.equal((await a('GET', '/api/ai/status')).body.remaining, 3);
  const t = await a('POST', '/api/ai', { input: 'hello there' });
  assert.equal(t.body.text, 'Echo: hello there');
  assert.equal(aiCalls[aiCalls.length - 1].headers['x-api-key'], 'test-key');
  const s = await a('POST', '/api/ai', { input: [{ role: 'assistant', content: 'skip me' }, { role: 'user', content: 'stream me' }], stream: true });
  assert.equal(s.body, 'Echo: stream me');
  const j = await a('POST', '/api/ai', { input: 'give json', json: true });
  assert.deepEqual(j.body.json, { verdict: 'works', good: 'Nice {braces} in strings' });
  const over = await a('POST', '/api/ai', { input: 'one more' });
  assert.equal(over.status, 429);
  assert.equal(over.body.code, 'quota');
});

test('admin stats only for admins', async () => {
  const u = client(), boss = client();
  await u('POST', '/api/auth/signup', { email: 'normal@example.com', name: 'N', password: 'password 11' });
  assert.equal((await u('GET', '/api/admin/stats')).status, 403);
  await boss('POST', '/api/auth/login', { email: 'boss@example.com', password: 'password 33' });
  const s = await boss('GET', '/api/admin/stats');
  assert.equal(s.status, 200);
  assert.ok(s.body.users >= 5);
  assert.ok(Array.isArray(s.body.recentUsers));
});

test('account: rename, change password, export, delete', async () => {
  const c = client();
  await c('POST', '/api/auth/signup', { email: 'acct@example.com', name: 'Old', password: 'password 11' });
  assert.equal((await c('PATCH', '/api/me', { name: 'New Name' })).body.user.name, 'New Name');
  assert.equal((await c('POST', '/api/me/password', { current: 'wrong one', password: 'password 22' })).status, 400);
  assert.equal((await c('POST', '/api/me/password', { current: 'password 11', password: 'password 22' })).status, 200);
  await c('PUT', '/api/progress/zto-path', { v: '{"level":"new"}', at: Date.now() });
  await c('POST', '/api/posts', { thread: 'p-hash-map', text: 'mine' });
  const ex = await c('GET', '/api/me/export');
  assert.equal(ex.body.progress.length, 1);
  assert.equal(ex.body.posts.length, 1);
  assert.equal((await c('DELETE', '/api/me', { password: 'password 11' })).status, 400);
  assert.equal((await c('DELETE', '/api/me', { password: 'password 22' })).status, 200);
  assert.equal((await c('GET', '/api/me')).body.user, null);
  assert.equal(db.s.getUserByEmail.get('acct@example.com'), undefined);
  assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM posts WHERE thread = 'p-hash-map'").get().n, 0);
});

test('sign-in attempts are rate limited', async () => {
  const c = client();
  let last;
  for (let i = 0; i < 12; i++) last = await c('POST', '/api/auth/login', { email: 'spray@example.com', password: 'nope nope' });
  assert.equal(last.status, 429);
  assert.ok(last.headers.get('retry-after'));
});

test('SEO files and absolute links use APP_URL', async () => {
  const robots = await (await fetch(base + '/robots.txt')).text();
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: http:\/\/localhost:0\/sitemap\.xml/);
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  assert.match(sm, /<loc>http:\/\/localhost:0\/privacy\.html<\/loc>/);
  const html = await (await fetch(base + '/')).text();
  assert.ok(!html.includes('%APP_URL%'));
  assert.match(html, /<link rel="canonical" href="http:\/\/localhost:0\/">/);
  assert.equal((await fetch(base + '/privacy.html')).status, 200);
  assert.equal((await fetch(base + '/og.png')).headers.get('content-type'), 'image/png');
});
