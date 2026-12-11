/* Discussions: one thread per problem, pattern, chapter and design.
   On our own server the posts live in /api/posts. On claude.ai each person's posts live in their own shared document. */
window.ZDiscuss = (function () {
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };

  /* ---------- our server ---------- */
  const server = {
    async list(thread) { return (await ZTO.request('GET', '/api/posts?thread=' + encodeURIComponent(thread))).posts; },
    async add(thread, text) { await ZTO.request('POST', '/api/posts', { thread, text }); },
    async remove(p) { await ZTO.request('DELETE', '/api/posts/' + p.id); },
    canWrite: () => !!ZTO.user
  };

  /* ---------- claude.ai shared documents ---------- */
  let cdb = null, cuser = null, cuid = null, owner = false, canWriteC = null, all = null;
  const claude = {
    async init() {
      if (cdb) return true;
      const [d, u] = await Promise.all([ZTO.cap('db'), ZTO.cap('user')]);
      if (!d || !u) return false;
      cdb = d; cuser = u;
      try { cuid = await u.id(); owner = !!(await u.isOwner()); } catch (e) { return false; }
      try { canWriteC = u.can ? await u.can('data.write') : null; } catch (e) { canWriteC = null; }
      return !!cuid;
    },
    async list(thread, force) {
      if (!all || force) { const snap = await Promise.race([cdb.collection('posts').get(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]); all = snap.docs.map(d => ({ uid: d.id, items: ((d.data() || {}).items || []) })); }
      const posts = [];
      all.forEach(d => d.items.forEach(p => { if (p && p.t === thread && typeof p.x === 'string') posts.push({ uid: d.uid, text: p.x, at: +p.at || 0 }); }));
      posts.sort((a, b) => a.at - b.at);
      let names = {}; try { names = await cuser.profiles([...new Set(posts.map(p => p.uid))]); } catch (e) {}
      return posts.map(p => ({ ...p, author: { name: (names[p.uid] && names[p.uid].name) || 'Someone' }, canDelete: p.uid === cuid || owner }));
    },
    async mine(id) { const s = await cdb.collection('posts').doc(id).get(); return s.exists ? [...((s.data() || {}).items || [])] : []; },
    async add(thread, text) { const items = await claude.mine(cuid); items.push({ t: thread, x: text.slice(0, 1000), at: Date.now() }); await cdb.collection('posts').doc(cuid).set({ items: items.slice(-200) }); all = null; },
    async remove(p, thread) { const items = await claude.mine(p.uid); const i = items.findIndex(x => x && x.t === thread && +x.at === p.at && x.x === p.text); if (i >= 0) { items.splice(i, 1); await cdb.collection('posts').doc(p.uid).set({ items }); } all = null; },
    canWrite: () => canWriteC !== false
  };

  async function draw(el, src) {
    const th = el.dataset.thread;
    el.innerHTML = '<h4>Discussion</h4><p class="meta">Loading…</p>';
    let posts; try { posts = await src.list(th); } catch (e) { el.innerHTML = '<h4>Discussion</h4><p class="meta">Couldn’t load the discussion right now.</p>'; return; }
    if (el.dataset.thread !== th) return;
    const form = src === server && !ZTO.user
      ? '<p class="meta"><button class="btn" data-signin>Sign in to join the discussion</button></p>'
      : src.canWrite() ? '<div class="dform"><textarea maxlength="1000" rows="3" placeholder="Share an approach, a question or a mistake you made. Everyone can read it." aria-label="Write a post"></textarea><button class="btn pri">Post</button></div>'
      : '<p class="meta">Reading only: ask the site owner to invite you as a contributor to post.</p>';
    el.innerHTML = `<h4>Discussion ${posts.length ? `<span class="cnt">${posts.length}</span>` : ''}</h4><div class="dposts">${posts.length ? '' : '<p class="meta">No posts yet. Be the first to share how you thought about it.</p>'}</div>${form}`;
    const box = el.querySelector('.dposts');
    for (const p of posts) {
      const d = document.createElement('div'); d.className = 'dpost';
      const h = document.createElement('div'); h.className = 'dh';
      const n = document.createElement('b'); n.textContent = p.author.name;
      const t = document.createElement('span'); t.className = 'meta'; t.textContent = ago(p.at);
      h.append(n, t);
      if (p.canDelete) { const del = document.createElement('button'); del.className = 'dlink'; del.textContent = 'Remove'; del.onclick = async () => { try { await src.remove(p, th); } catch (e) {} draw(el, src); }; h.append(del); }
      const body = document.createElement('p'); body.textContent = p.text;
      d.append(h, body); box.append(d);
    }
    const si = el.querySelector('[data-signin]'); if (si) si.onclick = () => ZTO.needAuth('post');
    const fb = el.querySelector('.dform button');
    if (fb) fb.onclick = async () => {
      const ta = el.querySelector('textarea'), text = ta.value.trim(); if (!text) return;
      fb.disabled = true;
      try { await src.add(th, text); draw(el, src); }
      catch (e) { fb.disabled = false; fb.textContent = (e && e.message) ? 'Couldn’t post: ' + e.message : 'Couldn’t post. Try again'; }
    };
  }

  const mounted = new Set();
  if (window.ZTO) ZTO.onAccount(() => mounted.forEach(el => { if (el.isConnected && ZTO.mode === 'server') draw(el, server); else if (!el.isConnected) mounted.delete(el); }));

  return {
    async mount(el) {
      if (!el || !window.ZTO) return;
      el.innerHTML = '';
      const mode = await ZTO.ready();
      if (mode === 'server') { mounted.add(el); return draw(el, server); }
      if (mode === 'claude' && await claude.init()) return draw(el, claude);
    }
  };
})();
