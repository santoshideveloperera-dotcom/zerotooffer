/* Zero to Offer: account sync, AI helpers, activity log.
   Uses the artifact platform's capabilities when they exist; everything works without them. */
window.ZTO = (function () {
  const use = n => { try { return (window.claude && window.claude.use) ? window.claude.use(n) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
  const api = { state: 'local', listeners: new Set() };
  const cache = {};
  api.cap = n => cache[n] || (cache[n] = use(n).catch(() => null));
  api.on = fn => { api.listeners.add(fn); fn(api.state); };
  const setState = s => { api.state = s; api.listeners.forEach(f => { try { f(s); } catch (e) {} }); };

  /* ---------- AI ---------- */
  api.aiAvailable = async () => !!(await api.cap('sample'));
  api.ask = async (input, opts = {}) => {
    const s = await api.cap('sample');
    if (!s) throw { code: 'unavailable', message: 'AI isn’t available in this view.' };
    return s(input, opts);
  };
  api.askJSON = async (input, opts = {}) => {
    const s = await api.cap('sample');
    if (!s) throw { code: 'unavailable', message: 'AI isn’t available in this view.' };
    return s.json(input, opts);
  };
  api.aiError = e => {
    const c = e && e.code;
    if (c === 'not_granted') return 'AI access was declined for this page.';
    if (c === 'rate_limited') return 'Too many AI requests right now. Wait a minute and try again.';
    if (c === 'unavailable') return 'AI features need this page opened on claude.ai while signed in.';
    return 'The AI request failed: ' + ((e && e.message) || 'unknown error');
  };

  /* ---------- activity (for streaks) ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  api.today = today;
  api.touch = (what) => {
    try {
      const a = JSON.parse(localStorage.getItem('zto-activity') || '{}');
      const t = today(); a[t] = a[t] || {}; a[t][what] = (a[t][what] || 0) + 1;
      localStorage.setItem('zto-activity', JSON.stringify(a));
    } catch (e) {}
  };

  /* ---------- sync ---------- */
  const META = 'zto-sync-meta';
  const readMeta = () => { try { return JSON.parse(localStorage.getItem(META) || '{}'); } catch (e) { return {}; } };
  const writeMeta = m => { try { origSet.call(localStorage, META, JSON.stringify(m)); } catch (e) {} };
  let origSet = null, db = null, uid = null, dirty = new Set(), timer = null, flushing = false;
  try {
    origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      origSet.call(this, k, v);
      try {
        if (this === window.localStorage && /^zto-/.test(k) && k !== META && k !== 'zto-lld-lang') {
          const m = readMeta(); m[k] = Date.now(); writeMeta(m);
          dirty.add(k); schedule();
        }
      } catch (e) {}
    };
  } catch (e) { origSet = (k, v) => localStorage.setItem(k, v); }
  function schedule() { if (!db) return; clearTimeout(timer); timer = setTimeout(flush, 1500); }
  async function flush() {
    if (!db || flushing) return; flushing = true; setState('syncing');
    try {
      const m = readMeta();
      for (const k of [...dirty]) {
        dirty.delete(k);
        const v = localStorage.getItem(k);
        if (v == null) continue;
        try { await db.collection('data/users/' + uid).doc(k).set({ v, at: m[k] || Date.now() }); }
        catch (e) { console.warn('sync failed for', k, e && e.message); }
      }
      setState('synced');
    } finally { flushing = false; if (dirty.size) schedule(); }
  }
  api.syncNow = flush;
  async function start() {
    const [d, u] = await Promise.all([api.cap('db'), api.cap('user')]);
    if (!d || !u) { setState('local'); return; }
    try { uid = await u.id(); } catch (e) { uid = null; }
    if (!uid) { setState('local'); return; }
    db = d; api.user = u; api.uid = uid; setState('syncing');
    let snap;
    try {
      snap = await Promise.race([db.collection('data/users/' + uid).get(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]);
    } catch (e) { setState('error'); return; }
    if (snap.metadata && snap.metadata.fromCache && !snap.docs.length) { setState('synced'); return; }
    const m = readMeta(); let changed = false; const remote = new Set();
    for (const doc of snap.docs) {
      const k = doc.id, data = doc.data() || {}; remote.add(k);
      if (!/^zto-/.test(k) || typeof data.v !== 'string') continue;
      if (!m[k] || (data.at || 0) > m[k]) {
        if (localStorage.getItem(k) !== data.v) { origSet.call(localStorage, k, data.v); changed = true; }
        m[k] = data.at || Date.now();
      } else if ((data.at || 0) < m[k]) dirty.add(k);
    }
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^zto-/.test(k) && k !== META && k !== 'zto-lld-lang' && !remote.has(k)) { dirty.add(k); if (!m[k]) m[k] = Date.now(); } }
    writeMeta(m);
    setState('synced');
    if (dirty.size) flush();
    if (changed) api.listeners.forEach(f => { try { f('pulled'); } catch (e) {} });
  }
  setTimeout(start, 50);
  return api;
})();
