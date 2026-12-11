const HARNESS_SRC = "// Shared judge harness: runs in Node (verification) and in a browser Web Worker.\nfunction ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }\nfunction TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }\nconst __H = {\n  toList(a) { let head = null; for (let i = a.length - 1; i >= 0; i--) head = new ListNode(a[i], head); return head; },\n  fromList(h) { const out = []; let n = 0; while (h && n++ < 100000) { out.push(h.val); h = h.next; } return out; },\n  toTree(a) {\n    if (!a.length || a[0] === null) return null;\n    const root = new TreeNode(a[0]), q = [root]; let i = 1;\n    while (q.length && i < a.length) {\n      const n = q.shift();\n      if (i < a.length && a[i] !== null) { n.left = new TreeNode(a[i]); q.push(n.left); } i++;\n      if (i < a.length && a[i] !== null) { n.right = new TreeNode(a[i]); q.push(n.right); } i++;\n    }\n    return root;\n  },\n  fromTree(root) {\n    const out = [], q = [root];\n    while (q.length) { const n = q.shift(); if (n) { out.push(n.val); q.push(n.left, n.right); } else out.push(null); }\n    while (out.length && out[out.length - 1] === null) out.pop();\n    return out;\n  },\n  clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); },\n  conv(v, t) { return t === 'list' ? __H.toList(v) : t === 'tree' ? __H.toTree(v) : __H.clone(v); },\n  back(v, t) { return t === 'list' ? __H.fromList(v) : t === 'tree' ? __H.fromTree(v) : v; },\n  key(v) { return JSON.stringify(v); },\n  canon(v, cmp) {\n    if (!Array.isArray(v)) return v;\n    if (cmp === 'unordered') return [...v].sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1);\n    if (cmp === 'nested') return v.map(x => Array.isArray(x) ? [...x].sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1) : x).sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1);\n    return v;\n  },\n  equal(a, b, cmp) {\n    if (cmp === 'float') return typeof a === 'number' && Math.abs(a - b) < 1e-5;\n    return __H.key(__H.canon(a, cmp)) === __H.key(__H.canon(b, cmp));\n  },\n  rng(seed) { let s = seed >>> 0 || 1; return n => { s = (s * 1664525 + 1013904223) >>> 0; return s % n; }; },\n  show(v) { const s = v === undefined ? 'undefined' : JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + '\u2026' : s; },\n  async call(P, impl, args) {\n    if (P.cls) {\n      // args = [[op, ...a], ...]; first op is the constructor\n      const ops = args[0], out = [];\n      let obj = null;\n      for (const [op, ...a] of ops) {\n        if (obj === null) { obj = new impl(...__H.clone(a)); out.push(null); }\n        else { const r = await obj[op](...__H.clone(a)); out.push(r === undefined ? null : r); }\n      }\n      return out;\n    }\n    if (P._wrap || P.wrap) { const w = P._wrap || (P._wrap = new (Object.getPrototypeOf(async function () {}).constructor)('impl', 'args', 'H', P.wrap)); return await w(impl, __H.clone(args), __H); }\n    const conv = args.map((v, i) => __H.conv(v, (P.types || [])[i]));\n    const r = await impl(...conv);\n    return __H.back(r, P.out);\n  },\n  async run(P, impl, ref, opts = {}) {\n    const results = [];\n    const check = P._check || (P.check ? new Function('args', 'out', 'expected', P.check) : null);\n    const judge = (args, got, exp) => check ? !!check(__H.clone(args), got, exp) : __H.equal(got, exp, P.cmp);\n    for (const [i, t] of (P.tests || []).entries()) {\n      const t0 = Date.now(); let got, err = null;\n      try { got = await __H.call(P, impl, t[0]); } catch (e) { err = String(e && e.message || e); }\n      results.push({ i, hidden: false, args: __H.show(t[0]), exp: __H.show(t[1]), got: err ? 'Error: ' + err : __H.show(got), pass: !err && judge(t[0], got, t[1]), ms: Date.now() - t0 });\n    }\n    if (opts.hidden && P.gen && ref) {\n      const gen = P._gen || new Function('rnd', P.gen);\n      const inputs = gen(__H.rng(42));\n      for (const [k, args] of inputs.entries()) {\n        let exp; try { exp = await __H.call(P, ref, args); } catch (e) { exp = 'reference failed'; }\n        const t0 = Date.now(); let got, err = null;\n        try { got = await __H.call(P, impl, args); } catch (e) { err = String(e && e.message || e); }\n        results.push({ i: k, hidden: true, args: __H.show(args), exp: __H.show(exp), got: err ? 'Error: ' + err : __H.show(got), pass: !err && judge(args, got, exp), ms: Date.now() - t0 });\n      }\n    }\n    return results;\n  }\n};\nif (typeof module !== 'undefined') module.exports = { __H, ListNode, TreeNode };\n";
const HARNESS_LINES = 77;
/* Coding problems: list, editor, Web Worker judge, hints, AI help. HARNESS_SRC is injected at build time. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PR = window.ZPROBS || [];
  const PATS = [...new Set(PR.map(p => p.pat))];
  const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' };
  let st = { solved: {}, tried: {}, code: {} };
  const load = () => { try { st = Object.assign({ solved: {}, tried: {}, code: {} }, JSON.parse(localStorage.getItem('zto-code') || '{}')); } catch (e) {} };
  const save = () => { try { localStorage.setItem('zto-code', JSON.stringify(st)); } catch (e) {} };
  load();
  let cur = null, filt = { pat: 'all', diff: 'all', status: 'all' }, busy = null, revealConfirm = false;

  const starter = P => P.starter || (P.cls ? 'class ' + P.fn + ' {\n  constructor() {}\n}\n' :
    (P.types && P.types.includes('list') ? '// ListNode: { val, next }\n' : '') +
    (P.types && P.types.includes('tree') ? '// TreeNode: { val, left, right }\n' : '') +
    'function ' + P.sig + ' {\n  \n}\n');

  function list() {
    const q = $('cq').value.trim().toLowerCase();
    const n = Object.keys(st.solved).filter(id => PR.some(p => p.id === id)).length;
    $('cprog').innerHTML = `<div class="jbar"><i style="width:${Math.round(n / PR.length * 100)}%"></i></div><span>${n} of ${PR.length} solved</span>`;
    const ok = p => (filt.pat === 'all' || p.pat === filt.pat) && (filt.diff === 'all' || p.diff === filt.diff) &&
      (filt.status === 'all' || (filt.status === 'solved' ? st.solved[p.id] : filt.status === 'tried' ? (st.tried[p.id] && !st.solved[p.id]) : !st.solved[p.id])) &&
      (!q || (p.id + ' ' + p.fn + ' ' + p.pat + ' ' + p.desc).toLowerCase().includes(q));
    $('clist').innerHTML = PATS.map(pat => {
      const ps = PR.filter(p => p.pat === pat && ok(p)); if (!ps.length) return '';
      const done = PR.filter(p => p.pat === pat && st.solved[p.id]).length, all = PR.filter(p => p.pat === pat).length;
      return `<h4>${esc(pat)} <span class="cnt">${done}/${all}</span></h4>` + ps.map(p => `<button data-cp="${p.id}" class="${cur && cur.id === p.id ? 'on' : ''}"><span class="cst ${st.solved[p.id] ? 'ok' : st.tried[p.id] ? 'try' : ''}" aria-label="${st.solved[p.id] ? 'solved' : st.tried[p.id] ? 'attempted' : 'not started'}"></span>${esc(title(p))}<em class="cd ${p.diff}">${DIFF[p.diff]}</em></button>`).join('');
    }).join('') || '<p class="meta" style="padding:8px">No problems match these filters.</p>';
  }
  const title = p => p.id.replace(/^js-/, '').split('-').map((w, i) => i ? w : w[0].toUpperCase() + w.slice(1)).join(' ').replace(/\bii\b/, 'II').replace(/\bk\b/, 'K').replace(/\blru\b/i, 'LRU').replace(/\blis\b/, 'Longest increasing subsequence').replace(/^Lcs$/, 'Longest common subsequence').replace(/\bbst\b/, 'BST').replace(/\blca\b/, 'LCA').replace(/\brpn\b/, 'RPN');

  function show(id, scroll, noHash) {
    const P = PR.find(p => p.id === id); if (!P) return; cur = P; revealConfirm = false;
    const i = PR.indexOf(P);
    const ex = (P.tests || []).slice(0, 2).map(t => `<div class="cex"><b>Input</b><code>${esc(P.cls ? JSON.stringify(t[0][0]) : t[0].map(a => JSON.stringify(a)).join(', '))}</code><b>Output</b><code>${esc(JSON.stringify(t[1]))}</code></div>`).join('');
    $('cdoc').innerHTML = `<button class="btn tback" id="cback">← All problems</button>
      <div class="meta">${esc(P.pat)} · <span class="cd ${P.diff}">${DIFF[P.diff]}</span>${st.solved[P.id] ? ' · <span class="okt">✓ Solved</span>' : ''}${P.lc !== '-' ? ` · <a href="https://leetcode.com/problems/${esc(P.lc)}/" target="_blank" rel="noopener">Also on LeetCode</a>` : ''}</div>
      <h3>${esc(title(P))}</h3>
      <div class="cdesc">${P.desc}</div>
      <h4>Examples</h4>${ex}
      <div id="cthink"></div>
      <div class="ced"><div class="cedh"><span>JavaScript · <code>${esc(P.sig)}</code></span><span class="meta">Ctrl/⌘ + Enter runs</span></div>
      <textarea id="ccode" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your solution">${esc(st.code[P.id] || starter(P))}</textarea></div>
      <div class="cact"><button class="btn" id="crun">▶ Run examples</button><button class="btn pri" id="csub">Submit</button><button class="btn" id="chint">Hint</button><button class="btn ai" id="cai" hidden>✦ Ask AI for a nudge</button><button class="btn" id="csol">Show solution</button><button class="btn" id="creset">Reset</button></div>
      <div id="cout" class="cout" aria-live="polite"></div>
      <div id="cextra"></div>
      <div class="zdisc" data-thread="q-${P.id}"></div>
      <div class="tnav">${i > 0 ? `<button class="btn" data-cp="${PR[i - 1].id}">← ${esc(title(PR[i - 1]))}</button>` : '<span></span>'}${i < PR.length - 1 ? `<button class="btn pri" data-cp="${PR[i + 1].id}">${esc(title(PR[i + 1]))} →</button>` : '<span></span>'}</div>`;
    $('cgrid').classList.add('detail'); list();
    if (window.ZThinkUI) ZThinkUI.judgePanel(P, $('cthink'));
    if (window.ZTO) ZTO.aiAvailable().then(ok => { const b = $('cai'); if (b) b.hidden = !ok; });
    if (window.ZDiscuss) ZDiscuss.mount(document.querySelector('#cdoc .zdisc'));
    if (!noHash && location.hash !== '#q-' + id) history.replaceState(null, '', '#q-' + id);
    if (scroll) $('problems').scrollIntoView();
  }

  /* ---------- editor niceties ---------- */
  document.addEventListener('keydown', e => {
    const ta = e.target; if (!ta || ta.id !== 'ccode') return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); judge(e.shiftKey ? 'submit' : 'run'); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); return; }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      const before = ta.value.slice(0, ta.selectionStart), line = before.split('\n').pop(), ind = (line.match(/^\s*/) || [''])[0];
      const extra = /[{[(]\s*$/.test(line) ? '  ' : '';
      e.preventDefault(); ta.setRangeText('\n' + ind + extra, ta.selectionStart, ta.selectionEnd, 'end');
    }
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'ccode' && cur) { st.code[cur.id] = e.target.value; clearTimeout(window.__csave); window.__csave = setTimeout(save, 800); } });

  /* ---------- judging in a Web Worker ---------- */
  function workerSource(P, code, mode) {
    const meta = JSON.stringify({ id: P.id, fn: P.fn, types: P.types, out: P.out, cmp: P.cmp, cls: P.cls, tests: P.tests, gen: P.gen ? 1 : 0 }).replace(/</g, '\\u003c');
    return HARNESS_SRC + `
self.onunhandledrejection = e => e.preventDefault();
const __logs = [];
console.log = console.info = console.warn = console.error = (...a) => { if (__logs.length < 40) __logs.push(a.map(x => typeof x === 'string' ? x : (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })()).join(' ')); };
${code}
;(async () => {
  const P = ${meta};
  P._wrap = ${P.wrap ? 'async function (impl, args, H) {\n' + P.wrap + '\n}' : 'null'};
  P._gen = ${P.gen ? 'function (rnd) {\n' + P.gen + '\n}' : 'null'};
  P._check = ${P.check ? 'function (args, out, expected) {\n' + P.check + '\n}' : 'null'};
  const __ref = (function () {
${P.sol}
    return ${P.fn};
  })();
  let impl;
  try { impl = (typeof ${P.fn} !== 'undefined') ? ${P.fn} : undefined; } catch (e) {}
  if (!impl) { postMessage({ error: 'No function named ${P.fn} was found. Keep the name from the starter code.' }); return; }
  try {
    const res = await __H.run(P, impl, __ref, { hidden: ${mode === 'submit'} });
    postMessage({ res, logs: __logs });
  } catch (e) { postMessage({ error: String(e && e.message || e), logs: __logs }); }
})();`;
  }
  function judge(mode) {
    if (!cur || busy) return;
    const P = cur, code = $('ccode').value; st.code[P.id] = code; save();
    const out = $('cout'); out.innerHTML = `<p class="meta">${mode === 'submit' ? 'Running all tests, including hidden ones…' : 'Running the examples…'}</p>`;
    let w;
    try { const url = URL.createObjectURL(new Blob([workerSource(P, code, mode)], { type: 'text/javascript' })); w = new Worker(url); URL.revokeObjectURL(url); }
    catch (e) { out.innerHTML = '<p class="cbad">This browser blocked the code runner, so tests can’t run here.</p>'; return; }
    const limit = mode === 'submit' ? 9000 : 5000, t0 = performance.now();
    busy = w; $('crun').disabled = $('csub').disabled = true;
    const done = () => { w.terminate(); busy = null; const a = $('crun'), b = $('csub'); if (a) a.disabled = false; if (b) b.disabled = false; };
    const kill = setTimeout(() => { done(); render(P, mode, { error: 'Time limit exceeded (' + limit / 1000 + ' s). Check for an infinite loop, or a solution that is too slow for the large hidden tests.' }); }, limit);
    w.onmessage = e => { clearTimeout(kill); done(); render(P, mode, e.data, performance.now() - t0); };
    w.onerror = e => { e.preventDefault(); clearTimeout(kill); done(); const ln = e.lineno ? e.lineno - HARNESS_LINES - 3 : 0, n = code.split('\n').length; render(P, mode, { error: (e.message || 'Your code has an error') + (ln >= 1 && ln <= n && !/end of input/i.test(e.message || '') ? ' (line ' + ln + ')' : /end of input/i.test(e.message || '') ? ' — a bracket or brace is probably not closed.' : '') }); };
  }
  function render(P, mode, d) {
    const out = $('cout'); if (!out || cur !== P) return;
    if (!st.tried[P.id]) { st.tried[P.id] = Date.now(); }
    if (d.error) { out.innerHTML = `<p class="cbad">${esc(d.error)}</p>${logs(d.logs)}`; save(); lastFail = d.error; return; }
    const res = d.res, pass = res.filter(r => r.pass).length, all = res.length, ok = pass === all;
    const vis = res.filter(r => !r.hidden), hid = res.filter(r => r.hidden);
    const row = r => `<div class="crow ${r.pass ? 'ok' : 'no'}"><b>${r.pass ? '✓' : '✗'} ${r.hidden ? 'Hidden test ' + (r.i + 1) : 'Example ' + (r.i + 1)}</b><span class="meta">${r.ms} ms</span>${r.pass ? '' : `<div class="cio"><span>Input</span><code>${esc(r.args)}</code><span>Expected</span><code>${esc(r.exp)}</code><span>Got</span><code>${esc(r.got)}</code></div>`}</div>`;
    let head;
    if (mode === 'submit' && ok) {
      const first = !st.solved[P.id]; st.solved[P.id] = Date.now();
      head = first ? `<p class="cgood">Accepted: all ${all} tests passed, and this problem is now marked solved.</p>` : `<p class="cgood">Accepted: all ${all} tests passed.</p>`;
      if (window.ZTO) ZTO.touch('solve');
    } else if (mode === 'submit') head = `<p class="cbad">${pass} of ${all} tests passed.${hid.some(r => !r.pass) ? ' A hidden test failed: look for edge cases (empty input, duplicates, negatives, large input).' : ''}</p>`;
    else head = ok ? `<p class="cgood">All examples pass. Press Submit to run the hidden tests.</p>` : `<p class="cbad">${pass} of ${all} examples pass.</p>`;
    lastFail = ok ? '' : res.filter(r => !r.pass).slice(0, 2).map(r => `input ${r.args} expected ${r.exp} got ${r.got}`).join('; ');
    out.innerHTML = head + vis.map(row).join('') + (hid.length ? `<details ${hid.some(r => !r.pass) ? 'open' : ''}><summary>Hidden tests: ${hid.filter(r => r.pass).length}/${hid.length} passed</summary>${hid.map(row).join('')}</details>` : '') + logs(d.logs) +
      (mode === 'submit' && ok ? `<div class="cact"><button class="btn ai" id="creview" ${window.ZTO ? '' : 'hidden'}>✦ Get an AI code review</button></div>` : '');
    if (mode === 'submit' && ok && window.ZTO) ZTO.aiAvailable().then(a => { const b = $('creview'); if (b) b.hidden = !a; });
    save(); list();
  }
  let lastFail = '';
  const logs = l => l && l.length ? `<details><summary>console.log output (${l.length})</summary><pre class="clog">${esc(l.join('\n'))}</pre></details>` : '';

  /* ---------- hints, solution, AI ---------- */
  async function aiNudge(kind) {
    const P = cur, code = $('ccode').value, box = $('cextra');
    box.innerHTML = `<div class="aibox"><b>${kind === 'review' ? 'AI code review' : 'AI nudge'}</b><p class="aitxt">Thinking…</p><button class="btn" id="aistop">Stop</button></div>`;
    const txt = box.querySelector('.aitxt'), ctrl = new AbortController();
    $('aistop').onclick = () => ctrl.abort();
    const task = kind === 'review'
      ? 'The candidate’s solution passed all tests. Review it like a senior interviewer: (1) time and space complexity, (2) correctness risks or edge cases, (3) readability, (4) one follow-up question an interviewer might ask. Under 170 words. Plain text, no markdown headings; use short lines starting with "- ".'
      : 'Give ONE hint (max 3 sentences) that moves the candidate one step forward. Do not write code and do not reveal the full algorithm unless they are clearly stuck on a trivial bug. If their code has a bug, point at where to look.';
    const prompt = `You are a friendly coding-interview coach.\nProblem (${P.pat}, ${DIFF[P.diff]}): ${P.desc.replace(/<[^>]+>/g, '')}\nSignature: ${P.sig}\nCandidate's JavaScript:\n\`\`\`js\n${code.slice(0, 6000)}\n\`\`\`\n${lastFail ? 'Latest failing test: ' + lastFail.slice(0, 800) + '\n' : ''}\nTask: ${task}`;
    try {
      const r = await ZTO.ask(prompt, { signal: ctrl.signal, onText: ({ text }) => { txt.textContent = text; } });
      txt.textContent = r.text; ZTO.touch('ai');
    } catch (e) { if (e && e.name === 'AbortError') txt.textContent += ' (stopped)'; else txt.textContent = ZTO.aiError(e); }
    const s = $('aistop'); if (s) s.remove();
  }
  document.addEventListener('click', e => {
    const t = e.target;
    const cp = t.closest('[data-cp]'); if (cp && cp.closest('#problems')) { show(cp.dataset.cp, true); return; }
    if (t.closest('#cback')) { $('cgrid').classList.remove('detail'); history.replaceState(null, '', '#problems'); $('problems').scrollIntoView(); return; }
    if (t.closest('#crun')) { judge('run'); return; }
    if (t.closest('#csub')) { judge('submit'); return; }
    if (t.closest('#creset')) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Tap again to reset'; setTimeout(() => { t.textContent = 'Reset'; delete t.dataset.sure; }, 2500); return; } $('ccode').value = starter(cur); delete st.code[cur.id]; save(); t.textContent = 'Reset'; delete t.dataset.sure; return; }
    if (t.closest('#chint')) { $('cextra').innerHTML = `<div class="aibox"><b>Hint</b><p>${esc(cur.hint || 'Think about which pattern fits this problem.')}</p></div>`; return; }
    if (t.closest('#csol')) {
      if (!revealConfirm && !st.solved[cur.id]) { revealConfirm = true; $('cextra').innerHTML = '<div class="aibox"><b>Sure?</b><p>Trying for 20 more minutes, or asking for a hint first, helps it stick. Press Show solution again to reveal it.</p></div>'; return; }
      $('cextra').innerHTML = `<div class="aibox"><b>Reference solution</b><pre class="clog">${esc(cur.sol)}</pre><button class="btn" id="cuse">Copy into the editor</button></div>`; return;
    }
    if (t.closest('#cuse')) { $('ccode').value = cur.sol; st.code[cur.id] = cur.sol; save(); return; }
    if (t.closest('#cai')) { aiNudge('hint'); return; }
    if (t.closest('#creview')) { aiNudge('review'); return; }
  });
  ['cfpat', 'cfdiff', 'cfst'].forEach((id, k) => { const el = $(id); if (el) el.onchange = () => { filt[['pat', 'diff', 'status'][k]] = el.value; list(); }; });
  $('cfpat').innerHTML = '<option value="all">All patterns</option>' + PATS.map(p => `<option>${esc(p)}</option>`).join('');
  $('cq').oninput = list;
  function fromHash() { const h = decodeURIComponent(location.hash.slice(1)); if (h.startsWith('q-')) show(h.slice(2), false, true); else if (h === 'problems') $('cgrid').classList.remove('detail'); }
  addEventListener('hashchange', fromHash);
  if (window.ZTO) ZTO.on(s => { if (s === 'pulled') { load(); list(); } });
  list(); show(PR[0].id, false, true); $('cgrid').classList.remove('detail'); fromHash();
  window.ZJudge = { stats: () => ({ solved: st.solved, tried: st.tried, probs: PR }) };
})();
