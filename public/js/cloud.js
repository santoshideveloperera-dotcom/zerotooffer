/* Zero to Offer: accounts, progress sync, AI and voice helpers.
   Works in three modes:
   - "server": the site is served by our own backend (server/). Accounts, sync, AI and discussions use /api.
   - "claude": the site runs as a claude.ai artifact. The platform's capabilities provide the same features.
   - "local":  opened as a file or on a static host. Everything that doesn't need a server still works. */
window.ZTO = (function () {
  const api = { state: 'local', mode: 'local', user: null, listeners: new Set(), accountListeners: new Set() };
  const hasClaude = !!(window.claude && window.claude.use);
  const use = n => { try { return hasClaude ? window.claude.use(n) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
  const cache = {};
  api.on = fn => { api.listeners.add(fn); fn(api.state); };
  api.onAccount = fn => { api.accountListeners.add(fn); fn(api.user); };
  const setState = s => { api.state = s; api.listeners.forEach(f => { try { f(s); } catch (e) {} }); };
  const setUser = u => { api.user = u; api.accountListeners.forEach(f => { try { f(u); } catch (e) {} }); };

  /* ---------- talking to our server ---------- */
  api.request = async (method, path, body) => {
    const r = await fetch(path, { method, credentials: 'same-origin', headers: Object.assign({ 'x-zto': '1' }, body !== undefined ? { 'content-type': 'application/json' } : {}), body: body !== undefined ? JSON.stringify(body) : undefined });
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok) throw { status: r.status, code: (data && data.code) || 'error', message: (data && data.error) || 'The server didn’t answer. Check your connection and try again.' };
    return data;
  };
  let modeReady;
  const detect = () => modeReady || (modeReady = (async () => {
    if (hasClaude) { api.mode = 'claude'; return api.mode; }
    if (!/^https?:$/.test(location.protocol)) return api.mode;
    if (document.querySelector('meta[name="zto-static"]')) return api.mode; // static build: no server to ask
    try {
      const r = await fetch('/api/health', { credentials: 'same-origin' });
      if (r.ok) { const h = await r.json(); if (h && h.ok) { api.mode = 'server'; api.serverAI = !!h.ai; } }
    } catch (e) {}
    return api.mode;
  })());
  api.ready = detect;

  /* ---------- accounts (server mode) ---------- */
  const needAuth = reason => { try { window.dispatchEvent(new CustomEvent('zto:need-auth', { detail: { reason } })); } catch (e) {} };
  api.needAuth = needAuth;
  api.signUp = async (name, email, password) => { const d = await api.request('POST', '/api/auth/signup', { name, email, password }); setUser(d.user); startSync(); return d.user; };
  api.signIn = async (email, password) => { const d = await api.request('POST', '/api/auth/login', { email, password }); setUser(d.user); startSync(); return d.user; };
  api.signOut = async () => { try { await api.request('POST', '/api/auth/logout', {}); } catch (e) {} stopSync(); setUser(null); setState('local'); };
  api.forgot = email => api.request('POST', '/api/auth/forgot', { email });
  api.resetPassword = async (token, password) => { const d = await api.request('POST', '/api/auth/reset', { token, password }); setUser(d.user); startSync(); return d.user; };
  api.rename = async name => { const d = await api.request('PATCH', '/api/me', { name }); setUser(d.user); return d.user; };
  api.changePassword = (current, password) => api.request('POST', '/api/me/password', { current, password });
  api.deleteAccount = async password => { await api.request('DELETE', '/api/me', { password }); stopSync(); setUser(null); setState('local'); };

  /* ---------- AI ---------- */
  function serverSample() {
    const sample = async (input, opts = {}) => {
      if (!api.user) { needAuth('ai'); throw { code: 'signed_out' }; }
      if (opts.onText) {
        const r = await fetch('/api/ai', { method: 'POST', credentials: 'same-origin', headers: { 'x-zto': '1', 'content-type': 'application/json' }, body: JSON.stringify({ input, stream: true }) });
        if (!r.ok) { let d = {}; try { d = await r.json(); } catch (e) {} throw { status: r.status, code: d.code || 'error', message: d.error }; }
        const reader = r.body.getReader(), dec = new TextDecoder(); let text = '';
        for (;;) { const { done, value } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); try { opts.onText({ text }); } catch (e) {} }
        return { text };
      }
      const d = await api.request('POST', '/api/ai', { input });
      return { text: d.text };
    };
    sample.json = async input => {
      if (!api.user) { needAuth('ai'); throw { code: 'signed_out' }; }
      return (await api.request('POST', '/api/ai', { input, json: true })).json;
    };
    return sample;
  }

  /* ---------- voice from the browser itself (server and local modes) ---------- */
  function browserTTS() {
    if (!('speechSynthesis' in window)) return null;
    const subs = new Set(); const emit = state => subs.forEach(f => { try { f({ state }); } catch (e) {} });
    return {
      speak(text) { return new Promise(res => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text)); u.lang = 'en-IN'; u.onstart = () => emit('speaking'); u.onend = u.onerror = () => { emit('idle'); res(); }; speechSynthesis.speak(u); }); },
      stop() { speechSynthesis.cancel(); emit('idle'); },
      onState(f) { subs.add(f); return () => subs.delete(f); }
    };
  }
  function browserDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    let rec = null; const fin = new Set(), st = new Set();
    const emit = (set, v) => set.forEach(f => { try { f(v); } catch (e) {} });
    return {
      start() { return new Promise((res, rej) => {
        rec = new SR(); rec.lang = 'en-IN'; rec.continuous = true; rec.interimResults = false;
        rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) emit(fin, { text: e.results[i][0].transcript.trim() }); };
        rec.onstart = () => { emit(st, { state: 'listening' }); res(); };
        rec.onerror = e => { emit(st, { state: 'idle' }); rej({ code: e.error === 'not-allowed' ? 'not_granted' : e.error }); };
        rec.onend = () => emit(st, { state: 'idle' });
        try { rec.start(); } catch (e) { rej(e); }
      }); },
      stop() { if (rec) rec.stop(); return Promise.resolve(); },
      onFinal(f) { fin.add(f); }, onState(f) { st.add(f); }
    };
  }

  api.cap = n => cache[n] || (cache[n] = (async () => {
    const mode = await detect();
    if (mode === 'claude') return use(n).catch(() => null);
    if (n === 'sample') return mode === 'server' && api.serverAI ? serverSample() : null;
    if (n === 'tts') return browserTTS();
    if (n === 'dictation') return browserDictation();
    return null;
  })());

  // True when AI can be used now, or right after signing in.
  api.aiAvailable = async () => !!(await api.cap('sample'));
  api.ask = async (input, opts = {}) => {
    const s = await api.cap('sample');
    if (!s) throw { code: 'unavailable' };
    return s(input, opts);
  };
  api.askJSON = async (input, opts = {}) => {
    const s = await api.cap('sample');
    if (!s) throw { code: 'unavailable' };
    return s.json(input, opts);
  };
  api.aiHint = () => api.mode === 'server' ? 'AI features aren’t switched on for this site yet.'
    : api.mode === 'claude' ? 'AI features need this page opened on claude.ai while signed in.'
    : 'AI features need the full site with an account. Open it from its web address instead of a saved file.';
  api.aiError = e => {
    const c = e && e.code;
    if (c === 'signed_out') return 'Sign in (it’s free) to use the AI features.';
    if (c === 'pro_required') return (e.message || 'You’ve used today’s free AI requests.') + ' See Pro under Pricing.';
    if (c === 'quota') return e.message || 'You’ve used today’s AI requests. They reset at midnight UTC.';
    if (c === 'not_granted') return 'AI access was declined for this page.';
    if (c === 'rate_limited') return 'Too many AI requests right now. Wait a minute and try again.';
    if (c === 'unavailable') return api.aiHint();
    return (e && e.message) ? e.message : 'The AI request failed. Try again in a moment.';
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

  /* ---------- sync: every zto-* key, newest copy wins ---------- */
  const META = 'zto-sync-meta';
  const SKIP = k => !/^zto-/.test(k) || k === META || k === 'zto-lld-lang';
  const readMeta = () => { try { return JSON.parse(localStorage.getItem(META) || '{}'); } catch (e) { return {}; } };
  let origSet = null, store = null, dirty = new Set(), timer = null, flushing = false;
  const writeMeta = m => { try { origSet.call(localStorage, META, JSON.stringify(m)); } catch (e) {} };
  try {
    origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      origSet.call(this, k, v);
      try { if (this === window.localStorage && !SKIP(k)) { const m = readMeta(); m[k] = Date.now(); writeMeta(m); dirty.add(k); schedule(); } } catch (e) {}
    };
  } catch (e) { origSet = function (k, v) { return localStorage.setItem(k, v); }; }

  // A "store" hides where synced data lives: the claude.ai database or our /api/progress.
  const claudeStore = (db, uid) => ({
    async pull() { const snap = await Promise.race([db.collection('data/users/' + uid).get(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]);
      const out = {}; if (snap.metadata && snap.metadata.fromCache && !snap.docs.length) return null;
      for (const d of snap.docs) { const x = d.data() || {}; if (typeof x.v === 'string') out[d.id] = { v: x.v, at: x.at || 0 }; } return out; },
    push: (k, v, at) => db.collection('data/users/' + uid).doc(k).set({ v, at })
  });
  const serverStore = () => ({
    async pull() { return (await api.request('GET', '/api/progress')).items || {}; },
    push: (k, v, at) => api.request('PUT', '/api/progress/' + encodeURIComponent(k), { v, at })
  });

  function schedule() { if (!store) return; clearTimeout(timer); timer = setTimeout(flush, 1500); }
  async function flush() {
    if (!store || flushing) return; flushing = true; setState('syncing');
    let failed = false;
    try {
      const m = readMeta();
      for (const k of [...dirty]) {
        dirty.delete(k);
        const v = localStorage.getItem(k); if (v == null) continue;
        try { await store.push(k, v, m[k] || Date.now()); } catch (e) { failed = true; if (e && e.status === 401) { stopSync(); setUser(null); return; } dirty.add(k); }
      }
      setState(failed ? 'error' : 'synced');
    } finally { flushing = false; if (dirty.size && !failed) schedule(); }
  }
  api.syncNow = flush;
  async function merge() {
    setState('syncing');
    let remote; try { remote = await store.pull(); } catch (e) { setState('error'); return; }
    if (!remote) { setState('synced'); return; }
    const m = readMeta(); let changed = false;
    for (const [k, d] of Object.entries(remote)) {
      if (SKIP(k)) continue;
      if (!m[k] || d.at > m[k]) { if (localStorage.getItem(k) !== d.v) { origSet.call(localStorage, k, d.v); changed = true; } m[k] = d.at || Date.now(); }
      else if (d.at < m[k]) dirty.add(k);
    }
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP(k) && !(k in remote)) { dirty.add(k); if (!m[k]) m[k] = Date.now(); } }
    writeMeta(m); setState('synced');
    if (dirty.size) flush();
    if (changed) api.listeners.forEach(f => { try { f('pulled'); } catch (e) {} });
  }
  function startSync() { if (api.mode === 'server' && api.user) { store = serverStore(); merge(); } }
  function stopSync() { store = null; clearTimeout(timer); dirty = new Set(); }

  async function start() {
    const mode = await detect();
    if (mode === 'server') {
      try { const d = await api.request('GET', '/api/me'); setUser(d.user); } catch (e) { setUser(null); }
      if (api.user) startSync(); else setState('local');
      return;
    }
    if (mode !== 'claude') { setUser(null); return; }
    const [d, u] = await Promise.all([use('db').catch(() => null), use('user').catch(() => null)]);
    if (!d || !u) { setState('local'); return; }
    let uid = null; try { uid = await u.id(); } catch (e) {}
    if (!uid) { setState('local'); return; }
    api.uid = uid; api.claudeUser = u; store = claudeStore(d, uid);
    merge();
  }
  let startedResolve; api.started = new Promise(r => { startedResolve = r; });
  api.setUser = setUser;
  setTimeout(() => start().finally(startedResolve), 30);
  return api;
})();
