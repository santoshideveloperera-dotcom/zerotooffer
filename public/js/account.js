/* Zero to Offer: sign-in dialog, account menu, account settings page and admin page.
   Only shows up when the site is served by our own backend (ZTO.mode === 'server'). */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmtDate = t => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  const css = `.acbtn{min-height:42px;display:inline-flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);font-weight:700;font-size:14px;color:var(--ink)}
.acbtn .av{width:26px;height:26px;border-radius:50%;background:var(--acc);color:var(--onacc);display:grid;place-items:center;font-size:13px;font-weight:800}
.acwrap{position:relative}.acmenu{position:absolute;right:0;top:calc(100% + 8px);width:250px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:6px;box-shadow:0 22px 48px -12px rgba(20,33,61,.28);display:none;z-index:50}
.acwrap.open .acmenu{display:grid}.acmenu .who{padding:8px 12px 10px;border-bottom:1px solid var(--line);margin-bottom:4px}.acmenu .who b{display:block}.acmenu .who span{font-size:13px;color:var(--mut);word-break:break-all}
.acmenu a,.acmenu button{display:block;text-align:left;padding:10px 12px;border-radius:9px;border:0;background:none;color:var(--ink);font:600 14.5px var(--ui);text-decoration:none;cursor:pointer}
.acmenu a:hover,.acmenu button:hover{background:var(--bg)}
@media(max-width:940px){.acwrap{display:none}}
.mnav .mac{display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px}
.adlg{position:fixed;inset:0;z-index:90;background:rgba(20,33,61,.42);display:grid;place-items:center;padding:16px}
.adlg[hidden]{display:none}
.abox{width:min(440px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:24px;box-shadow:0 30px 80px -20px rgba(0,0,0,.45)}
.abox h2{font-size:24px;margin:0 0 6px}.abox .sub{color:var(--mut);margin:0 0 18px;font-size:15px}
.abox form{display:grid;gap:14px}.abox label{display:grid;gap:6px;font-weight:700;font-size:14px}
.abox input{min-height:48px;border:1px solid var(--line);border-radius:12px;padding:0 14px;background:var(--bg);color:var(--ink);font:16px var(--ui)}
.abox input:focus{outline:3px solid var(--acc2);border-color:var(--acc)}
.abox .err{color:var(--bad);font-weight:600;font-size:14px;margin:0;min-height:1em}.abox .ok{color:var(--ok);font-weight:600;font-size:14px;margin:0}
.abox .btn.pri{min-height:50px;font-size:16px;width:100%}
.abox .alt{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:14px;font-size:14px}
.abox .alt button{border:0;background:none;color:var(--acc);font:700 14px var(--ui);text-decoration:underline;text-underline-offset:3px;padding:6px 0;cursor:pointer}
.abox .x{float:right;border:1px solid var(--line);background:var(--bg);border-radius:8px;min-height:34px;padding:0 10px;font:700 12px var(--ui);color:var(--mut);cursor:pointer}
.abox .fine{font-size:12.5px;color:var(--mut);margin:12px 0 0}
.apage{max-width:760px}.apage .card2{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin:0 0 16px}
.apage h2{font-size:20px;margin:0 0 10px}.apage form{display:grid;gap:12px;max-width:420px}.apage label{display:grid;gap:6px;font-weight:700;font-size:14px}
.apage input{min-height:46px;border:1px solid var(--line);border-radius:12px;padding:0 14px;background:var(--bg);color:var(--ink);font:16px var(--ui)}
.apage .row2{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.apage .msg{font-weight:600;font-size:14px}
.apage .danger{border-color:color-mix(in srgb,var(--bad) 40%,var(--line))}.apage .btn.bad{background:var(--bad);border-color:var(--bad);color:#fff}
.astats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:0 0 16px}
.astats div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px}.astats b{display:block;font-size:28px}.astats span{color:var(--mut);font-size:13px}
.atable{width:100%;border-collapse:collapse;font-size:14px}.atable th,.atable td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}.atable th{color:var(--mut);font-size:12.5px}
.atable td.t{max-width:380px;overflow-wrap:anywhere}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- header button and menu ---------- */
  function header() {
    const nav = document.querySelector('.nav'); if (!nav || $('acwrap')) return;
    const w = document.createElement('div'); w.className = 'acwrap'; w.id = 'acwrap'; w.hidden = true;
    w.innerHTML = `<button class="acbtn" id="acbtn" aria-expanded="false" aria-controls="acmenu">Sign in</button><div class="acmenu" id="acmenu"></div>`;
    nav.insertBefore(w, $('pathBtn'));
    $('acbtn').onclick = e => { e.stopPropagation(); if (!ZTO.user) return open('signin'); const o = !w.classList.contains('open'); w.classList.toggle('open', o); $('acbtn').setAttribute('aria-expanded', String(o)); };
    document.addEventListener('click', e => { if (!e.target.closest('#acwrap')) { w.classList.remove('open'); $('acbtn').setAttribute('aria-expanded', 'false'); } });
    const mn = $('mnav');
    if (mn) { const box = document.createElement('div'); box.className = 'mac'; box.id = 'mac'; box.hidden = true; mn.querySelector('.mtop').after(box); }
  }
  function renderHeader(u) {
    const w = $('acwrap'); if (!w) return;
    w.hidden = ZTO.mode !== 'server';
    const b = $('acbtn'), m = $('acmenu'), mac = $('mac');
    if (mac) mac.hidden = ZTO.mode !== 'server';
    if (!u) { b.innerHTML = 'Sign in'; m.innerHTML = ''; if (mac) mac.innerHTML = '<button class="btn" data-acsignin>Sign in or create a free account</button>'; }
    else {
      b.innerHTML = `<span class="av" aria-hidden="true">${esc(u.name.trim()[0] || '?').toUpperCase()}</span><span>${esc(u.name.split(' ')[0])}</span>`;
      m.innerHTML = `<div class="who"><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div><a href="#path">My path</a><a href="#me">Your progress</a><a href="#account">Account settings</a>${u.admin ? '<a href="#admin">Admin</a>' : ''}<button data-acout>Sign out</button>`;
      if (mac) mac.innerHTML = `<a href="#account" class="btn">Signed in as ${esc(u.name.split(' ')[0])}: account</a>`;
    }
    document.querySelectorAll('[data-acsignin]').forEach(x => x.onclick = () => { const mn = $('mnav'); if (mn) mn.classList.remove('open'); open('signin'); });
    const so = m.querySelector('[data-acout]'); if (so) so.onclick = async () => { w.classList.remove('open'); await ZTO.signOut(); toast('Signed out.'); };
  }

  /* ---------- dialog ---------- */
  let lastFocus = null, resetToken = null;
  const REASONS = { ai: 'Sign in to use the AI features. It’s free.', post: 'Sign in to join the discussion.', sync: 'Sign in to keep your progress on every device.' };
  function dialog() {
    if ($('adlg')) return;
    const d = document.createElement('div'); d.className = 'adlg'; d.id = 'adlg'; d.hidden = true;
    d.innerHTML = '<div class="abox" role="dialog" aria-modal="true" aria-labelledby="adlgT"></div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d) close(); });
    d.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { const f = [...d.querySelectorAll('button,input,a[href]')].filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    });
  }
  function close() { $('adlg').hidden = true; document.body.classList.remove('noscroll'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function open(view, reason) {
    dialog(); if (!$('adlg').hidden && view === 'signin' && reason === undefined) return;
    lastFocus = document.activeElement;
    const box = $('adlg').querySelector('.abox');
    const field = (id, label, type, ac, extra = '') => `<label for="${id}">${label}<input id="${id}" name="${id}" type="${type}" autocomplete="${ac}" required ${extra}></label>`;
    const V = {
      signin: { t: 'Sign in', sub: REASONS[reason] || 'Welcome back. Your progress follows you to every device.',
        f: field('aEmail', 'Email', 'email', 'email') + field('aPass', 'Password', 'password', 'current-password'), btn: 'Sign in',
        alt: '<button type="button" data-v="signup">Create a free account</button><button type="button" data-v="forgot">Forgot password?</button>' },
      signup: { t: 'Create your free account', sub: REASONS[reason] || 'Keep your progress, use AI mock interviews, and join discussions.',
        f: field('aName', 'Your name', 'text', 'name', 'maxlength="60"') + field('aEmail', 'Email', 'email', 'email') + field('aPass', 'Password (at least 8 characters)', 'password', 'new-password', 'minlength="8"'), btn: 'Create account',
        alt: '<button type="button" data-v="signin">I already have an account</button>', fine: 'By creating an account you agree to the <a href="/terms.html" target="_blank">terms</a> and <a href="/privacy.html" target="_blank">privacy policy</a>.' },
      forgot: { t: 'Reset your password', sub: 'Enter your email and we’ll send you a link to choose a new password.', f: field('aEmail', 'Email', 'email', 'email'), btn: 'Send reset link', alt: '<button type="button" data-v="signin">Back to sign in</button>' },
      reset: { t: 'Choose a new password', sub: 'You’ll be signed in on this device, and signed out everywhere else.', f: field('aPass', 'New password (at least 8 characters)', 'password', 'new-password', 'minlength="8"'), btn: 'Save new password', alt: '' }
    }[view];
    box.innerHTML = `<button class="x" type="button" aria-label="Close">Esc</button><h2 id="adlgT">${V.t}</h2><p class="sub">${V.sub}</p>
      <form novalidate>${V.f}<p class="err" role="alert"></p><button class="btn pri" type="submit">${V.btn}</button></form><div class="alt">${V.alt}</div>${V.fine ? `<p class="fine">${V.fine}</p>` : ''}`;
    box.querySelector('.x').onclick = close;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => open(b.dataset.v, reason));
    const form = box.querySelector('form'), err = box.querySelector('.err'), btn = form.querySelector('.btn.pri');
    form.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const val = id => (box.querySelector('#' + id) || {}).value || '';
      if (view !== 'reset' && !/^\S+@\S+\.\S+$/.test(val('aEmail').trim())) { err.textContent = 'Enter a valid email address.'; box.querySelector('#aEmail').focus(); return; }
      if ((view === 'signup' || view === 'reset') && val('aPass').length < 8) { err.textContent = 'Use a password of at least 8 characters.'; box.querySelector('#aPass').focus(); return; }
      if (view === 'signup' && !val('aName').trim()) { err.textContent = 'Enter your name.'; box.querySelector('#aName').focus(); return; }
      btn.disabled = true; const label = btn.textContent; btn.textContent = 'Please wait…';
      try {
        if (view === 'signin') { const u = await ZTO.signIn(val('aEmail').trim(), val('aPass')); close(); toast('Signed in as ' + u.name + '.'); }
        else if (view === 'signup') { const u = await ZTO.signUp(val('aName').trim(), val('aEmail').trim(), val('aPass')); close(); toast('Welcome, ' + u.name.split(' ')[0] + '! Your progress is now saved to your account.'); }
        else if (view === 'forgot') { await ZTO.forgot(val('aEmail').trim()); form.innerHTML = '<p class="ok">If an account uses that email, a reset link is on its way. It works for one hour.</p>'; }
        else if (view === 'reset') { await ZTO.resetPassword(resetToken, val('aPass')); resetToken = null; close(); toast('Password changed. You’re signed in.'); }
      } catch (ex) { err.textContent = (ex && ex.message) || 'Something went wrong. Try again.'; btn.disabled = false; btn.textContent = label; }
    };
    $('adlg').hidden = false; document.body.classList.add('noscroll');
    setTimeout(() => { const f = box.querySelector('input'); if (f) f.focus(); }, 0);
  }

  function toast(msg) {
    let t = $('atoast');
    if (!t) { t = document.createElement('div'); t.id = 'atoast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:95;background:var(--ink);color:var(--bg);padding:12px 18px;border-radius:12px;font-weight:700;font-size:14.5px;max-width:min(560px,92vw);box-shadow:0 16px 40px -10px rgba(0,0,0,.4)'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 4200);
  }

  /* ---------- account page ---------- */
  function renderAccount() {
    const root = $('accountRoot'); if (!root) return;
    if (ZTO.mode !== 'server') { root.innerHTML = '<h1 class="pt">Account</h1><p class="lead">Accounts are available on the full site.</p>'; return; }
    const u = ZTO.user;
    if (!u) { root.innerHTML = `<h1 class="pt">Account</h1><p class="lead">Sign in to manage your account.</p><button class="btn pri big" data-acsignin>Sign in</button>`; root.querySelector('[data-acsignin]').onclick = () => open('signin'); return; }
    root.innerHTML = `<h1 class="pt">Account settings</h1><p class="lead">Signed in as ${esc(u.email)} since ${fmtDate(u.createdAt)}.</p>
      <div class="card2"><h2>Your name</h2><form id="fName"><label for="acName">Shown on your discussion posts<input id="acName" value="${esc(u.name)}" maxlength="60" autocomplete="name"></label><div class="row2"><button class="btn pri">Save name</button><span class="msg" role="status"></span></div></form></div>
      <div class="card2"><h2>Password</h2><form id="fPass"><label for="acCur">Current password<input id="acCur" type="password" autocomplete="current-password"></label><label for="acNew">New password (at least 8 characters)<input id="acNew" type="password" autocomplete="new-password" minlength="8"></label><div class="row2"><button class="btn pri">Change password</button><span class="msg" role="status"></span></div></form></div>
      <div class="card2"><h2>Your data</h2><p>Download everything we hold about you: your account, saved progress and posts.</p><a class="btn" href="/api/me/export" download>Download my data</a></div>
      <div class="card2 danger"><h2>Delete account</h2><p>This permanently deletes your account, saved progress and posts. Progress saved in this browser stays here.</p><form id="fDel"><label for="acDel">Type your password to confirm<input id="acDel" type="password" autocomplete="current-password"></label><div class="row2"><button class="btn bad">Delete my account</button><span class="msg" role="status"></span></div></form></div>`;
    const wire = (id, fn) => { const f = $(id); f.onsubmit = async e => { e.preventDefault(); const m = f.querySelector('.msg'), b = f.querySelector('button'); m.textContent = ''; m.style.color = ''; b.disabled = true;
      try { m.textContent = await fn(); m.style.color = 'var(--ok)'; } catch (ex) { m.textContent = (ex && ex.message) || 'Something went wrong.'; m.style.color = 'var(--bad)'; } b.disabled = false; }; };
    wire('fName', async () => { await ZTO.rename($('acName').value.trim()); return 'Saved.'; });
    wire('fPass', async () => { if ($('acNew').value.length < 8) throw { message: 'Use at least 8 characters.' }; await ZTO.changePassword($('acCur').value, $('acNew').value); $('acCur').value = $('acNew').value = ''; return 'Password changed. Other devices were signed out.'; });
    wire('fDel', async () => { if (!confirm('Delete your account and everything saved in it? This can’t be undone.')) return 'Not deleted.'; await ZTO.deleteAccount($('acDel').value); location.hash = 'home'; toast('Your account was deleted.'); return 'Deleted.'; });
  }

  /* ---------- admin page ---------- */
  async function renderAdmin() {
    const root = $('adminRoot'); if (!root) return;
    if (!ZTO.user || !ZTO.user.admin) { root.innerHTML = '<h1 class="pt">Admin</h1><p class="lead">Only admins can see this page.</p>'; return; }
    root.innerHTML = '<h1 class="pt">Admin</h1><p class="lead">Loading…</p>';
    let s; try { s = await ZTO.request('GET', '/api/admin/stats'); } catch (e) { root.innerHTML = `<h1 class="pt">Admin</h1><p class="lead">${esc(e.message)}</p>`; return; }
    root.innerHTML = `<h1 class="pt">Admin</h1>
      <div class="astats"><div><b>${s.users}</b><span>accounts</span></div><div><b>${s.signups7d}</b><span>new in 7 days</span></div><div><b>${s.active1d}</b><span>active today</span></div><div><b>${s.active7d}</b><span>active in 7 days</span></div><div><b>${s.posts}</b><span>posts</span></div><div><b>${s.aiToday}</b><span>AI requests today</span></div>${s.paidAll ? `<div><b>${s.pro}</b><span>Pro now</span></div><div><b>₹${s.paid30d.total.toLocaleString('en-IN')}</b><span>paid in 30 days (${s.paid30d.n})</span></div><div><b>₹${s.paidAll.total.toLocaleString('en-IN')}</b><span>paid in total</span></div>` : ''}</div>
      <div class="card2"><h2>Newest accounts</h2><table class="atable"><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Joined</th><th scope="col">Last seen</th></tr></thead><tbody>${s.recentUsers.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${fmtDate(u.created_at)}</td><td>${fmtDate(u.last_seen)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card2"><h2>Recent posts</h2>${s.recentPosts.length ? `<table class="atable"><thead><tr><th scope="col">Where</th><th scope="col">Post</th><th scope="col">By</th><th scope="col"></th></tr></thead><tbody>${s.recentPosts.map(p => `<tr><td><a href="#${esc(p.thread)}">${esc(p.thread)}</a></td><td class="t">${esc(p.text)}</td><td>${esc(p.name)}<br><span class="meta">${esc(p.email)}</span></td><td><button class="btn" data-del="${p.id}">Remove</button></td></tr>`).join('')}</tbody></table>` : '<p>No posts yet.</p>'}</div>
      <div class="card2"><h2>Busiest discussions</h2>${s.topThreads.length ? `<ul>${s.topThreads.map(t => `<li><a href="#${esc(t.thread)}">${esc(t.thread)}</a>: ${t.n}</li>`).join('')}</ul>` : '<p>None yet.</p>'}</div>`;
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { b.disabled = true; try { await ZTO.request('DELETE', '/api/posts/' + b.dataset.del); b.closest('tr').remove(); } catch (e) { b.textContent = 'Failed'; } });
  }

  function onRoute() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('reset-')) { resetToken = h.slice(6); history.replaceState(null, '', location.pathname + '#home'); window.dispatchEvent(new HashChangeEvent('hashchange')); ZTO.ready().then(m => { if (m === 'server') open('reset'); }); return; }
    if (h === 'account') renderAccount();
    if (h === 'admin') renderAdmin();
  }

  function boot() {
    if (!window.ZTO) return;
    header();
    window.addEventListener('zto:need-auth', e => open(ZTO.user ? 'signin' : 'signup', (e.detail || {}).reason));
    window.addEventListener('hashchange', () => setTimeout(onRoute, 0));
    let lastUid;
    ZTO.ready().then(() => { ZTO.onAccount(u => { renderHeader(u); const id = u ? u.id : null; if (id === lastUid) return; lastUid = id; const h = location.hash.slice(1); if (h === 'account') renderAccount(); if (h === 'admin') renderAdmin(); }); onRoute(); });
  }
  window.ZAccount = { open, toast };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
