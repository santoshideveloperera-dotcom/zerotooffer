/* Discussions: one shared thread per problem, pattern, chapter and design. Each person's posts live in their own document. */
window.ZDiscuss = (function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let all = null, loading = null, uid = null, user = null, db = null, owner = false, canWrite = null;
  async function ready() {
    if (db) return true;
    const [d, u] = await Promise.all([ZTO.cap('db'), ZTO.cap('user')]);
    if (!d || !u) return false;
    db = d; user = u;
    try { uid = await u.id(); owner = !!(await u.isOwner()); } catch (e) { return false; }
    try { canWrite = u.can ? await u.can('data.write') : null; } catch (e) { canWrite = null; }
    return !!uid;
  }
  async function fetchAll(force) {
    if (all && !force) return all;
    if (loading && !force) return loading;
    loading = (async () => {
      const snap = await Promise.race([db.collection('posts').get(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]);
      all = snap.docs.map(d => ({ uid: d.id, items: ((d.data() || {}).items || []) }));
      return all;
    })();
    try { return await loading; } finally { loading = null; }
  }
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };
  async function draw(el) {
    const th = el.dataset.thread;
    el.innerHTML = '<h4>Discussion</h4><p class="meta">Loading…</p>';
    let docs; try { docs = await fetchAll(); } catch (e) { el.innerHTML = '<h4>Discussion</h4><p class="meta">Couldn’t load the discussion right now.</p>'; return; }
    if (el.dataset.thread !== th) return;
    const posts = [];
    docs.forEach(d => d.items.forEach((p, i) => { if (p && p.t === th && typeof p.x === 'string') posts.push({ uid: d.uid, i, x: p.x, at: +p.at || 0 }); }));
    posts.sort((a, b) => a.at - b.at);
    let names = {}; try { names = await user.profiles([...new Set(posts.map(p => p.uid))]); } catch (e) {}
    el.innerHTML = `<h4>Discussion ${posts.length ? `<span class="cnt">${posts.length}</span>` : ''}</h4>
      <div class="dposts">${posts.length ? '' : '<p class="meta">No posts yet. Share your approach, a question or a mistake you made.</p>'}</div>
      ${canWrite === false ? '<p class="meta">Reading only: ask the site owner to invite you as a contributor to post.</p>' : '<div class="dform"><textarea maxlength="1000" rows="3" placeholder="Share an approach or ask a question. Visible to everyone who can open this page." aria-label="Write a post"></textarea><button class="btn pri">Post</button></div>'}`;
    const box = el.querySelector('.dposts');
    for (const p of posts) {
      const d = document.createElement('div'); d.className = 'dpost';
      const h = document.createElement('div'); h.className = 'dh';
      const n = document.createElement('b'); n.textContent = (names[p.uid] && names[p.uid].name) || 'Someone';
      const t = document.createElement('span'); t.className = 'meta'; t.textContent = ago(p.at);
      h.append(n, t);
      if (p.uid === uid || owner) { const del = document.createElement('button'); del.className = 'dlink'; del.textContent = 'Remove'; del.onclick = () => remove(el, p); h.append(del); }
      const body = document.createElement('p'); body.textContent = p.x;
      d.append(h, body); box.append(d);
    }
    const fb = el.querySelector('.dform button'); if (fb) fb.onclick = () => post(el);
  }
  async function myDoc(id) { const s = await db.collection('posts').doc(id).get(); return s.exists ? [...((s.data() || {}).items || [])] : []; }
  async function post(el) {
    const ta = el.querySelector('textarea'), text = ta.value.trim(); if (!text) return;
    const btn = el.querySelector('.dform button'); btn.disabled = true;
    try {
      const items = await myDoc(uid);
      items.push({ t: el.dataset.thread, x: text.slice(0, 1000), at: Date.now() });
      await db.collection('posts').doc(uid).set({ items: items.slice(-200) });
      ta.value = ''; await fetchAll(true); draw(el);
    } catch (e) { btn.disabled = false; btn.textContent = 'Couldn’t post. Try again'; }
  }
  async function remove(el, p) {
    try {
      const items = await myDoc(p.uid);
      const idx = items.findIndex(x => x && x.t === el.dataset.thread && +x.at === p.at && x.x === p.x);
      if (idx >= 0) { items.splice(idx, 1); await db.collection('posts').doc(p.uid).set({ items }); }
      await fetchAll(true); draw(el);
    } catch (e) {}
  }
  return {
    async mount(el) {
      if (!el || !window.ZTO) return;
      el.innerHTML = '';
      if (!(await ready())) return;
      draw(el);
    }
  };
})();
