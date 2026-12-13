/* Zero to Offer: "Think like a solver" — topic pages, Think-first panel in the judge, pattern drill. */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const WAYS = [
    ['Try everything', 'Brute force: what is the obvious way, and how slow is it?'],
    ['Sort first', 'Does putting things in order make the problem easy?'],
    ['Remember what you’ve seen', 'Hash map, set or prefix sums, so you never search twice.'],
    ['Move smartly in one pass', 'Two pointers, a sliding window, binary search or in-place swaps.'],
    ['Use a structure or break it down', 'Stack, heap, tree or graph search, recursion, DP.']
  ];
  // Which of the five ways each pattern belongs to (first = best fit).
  const WAYFIT = { 'hash-map': [3], 'two-pointers': [4], 'sliding-window': [4], 'prefix-sum': [3], 'binary-search': [4], 'cyclic-sort': [4], 'fast-slow': [4], 'reversal': [4], 'monotonic-stack': [5], 'monotonic-deque': [5, 4], 'intervals': [2], 'greedy': [2, 4], 'heaps': [5], 'tree-dfs': [5], 'tree-bfs': [5], 'bst': [5, 4], 'graph-traversal': [5], 'topo-sort': [5], 'union-find': [5], 'dijkstra': [5], 'trie': [5], 'backtracking': [5], 'dp': [5], 'bits': [3, 4], 'fenwick': [3, 5] };
  const PAT_DEFAULT = { 'Arrays & hashing': 'hash-map', 'Two pointers': 'two-pointers', 'Sliding window': 'sliding-window', 'Stack': 'monotonic-stack', 'Binary search': 'binary-search', 'Trees': 'tree-dfs', 'Heap': 'heaps', 'Backtracking': 'backtracking', 'Graphs': 'graph-traversal', 'Advanced graphs': 'dijkstra', 'DP 1D': 'dp', 'DP 2D': 'dp', 'Greedy': 'greedy', 'Intervals': 'intervals', 'Bit manipulation': 'bits' };
  const PMAP = {
    'top-k-frequent': 'heaps', 'product-except-self': 'prefix-sum', 'subarray-sum-k': 'prefix-sum', 'pivot-index': 'prefix-sum', 'range-sum-query': 'prefix-sum', 'move-zeroes': 'two-pointers', 'rotate-array': 'reversal', 'sort-colors': 'two-pointers', 'longest-common-prefix': null, 'first-missing-positive': 'cyclic-sort', 'next-permutation': 'two-pointers', 'find-duplicate': 'fast-slow',
    'max-sliding-window': 'monotonic-deque',
    'reverse-list': 'reversal', 'reverse-k-group': 'reversal', 'swap-pairs': 'reversal', 'reorder-list': 'reversal', 'merge-two-lists': 'two-pointers', 'list-cycle': 'fast-slow', 'remove-nth': 'fast-slow', 'palindrome-list': 'fast-slow', 'middle-of-list': 'fast-slow', 'merge-k-lists': 'heaps', 'add-two-numbers': null, 'remove-dups-list': null, 'odd-even-list': null, 'rotate-list': null, 'partition-list': null,
    'level-order': 'tree-bfs', 'right-side-view': 'tree-bfs', 'zigzag-level-order': 'tree-bfs', 'min-depth': 'tree-bfs', 'max-width-tree': 'tree-bfs', 'validate-bst': 'bst', 'kth-smallest-bst': 'bst', 'lca-bst': 'bst',
    'word-search-ii': 'trie',
    'min-stack': 'monotonic-stack', 'lru-cache': 'hash-map', 'lfu-cache': 'hash-map', 'trie': 'trie', 'median-finder': 'heaps', 'browser-history': null, 'hit-counter': null,
    'course-schedule': 'topo-sort', 'course-order': 'topo-sort', 'connected-components': 'union-find', 'redundant-connection': 'union-find', 'graph-valid-tree': 'union-find', 'number-of-provinces': 'union-find',
    'min-cost-points': 'union-find', 'reconstruct-itinerary': 'graph-traversal', 'alien-dictionary': 'topo-sort', 'critical-connections': 'graph-traversal', 'cheapest-flights': 'dijkstra',
    'pow-x-n': 'bits', 'happy-number': 'fast-slow', 'missing-number': 'cyclic-sort'
  };
  const patOf = P => P.id in PMAP ? PMAP[P.id] : (PAT_DEFAULT[P.pat] || null);
  const PT = () => window.ZTO_PT || [];
  const ptById = id => PT().find(p => p.id === id);
  const probs = () => (window.ZPROBS || []);
  const title = id => id.replace(/^js-/, '').split('-').map((w, i) => i ? w : w[0].toUpperCase() + w.slice(1)).join(' ').replace(/\bii\b/, 'II').replace(/\biii\b/, 'III').replace(/\bk\b/, 'K').replace(/\blru\b/i, 'LRU').replace(/\blfu\b/i, 'LFU').replace(/\bbst\b/, 'BST').replace(/\blca\b/, 'LCA').replace(/\brpn\b/, 'RPN').replace(/^Lis$/, 'Longest increasing subsequence').replace(/^Lcs$/, 'Longest common subsequence');
  const solved = () => { try { return (JSON.parse(localStorage.getItem('zto-code') || '{}').solved) || {}; } catch (e) { return {}; } };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' };

  const css = `.zt{margin:0 0 18px}.zt h4{font-size:18px;margin:22px 0 8px;display:flex;gap:10px;align-items:center}
.zt h4 .num{flex:none;width:28px;height:28px;border-radius:50%;background:var(--acc);color:var(--bg);display:grid;place-items:center;font-size:14px}
.zt .story{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.zt .story p{margin:0 0 8px}.zt .story p:last-child{margin:0}.zt .story .q{font-weight:600}
.zt ol,.zt ul{margin:0;padding-left:22px}.zt li{padding:3px 0}
.zt .first{background:var(--acc2);border-radius:14px;padding:12px 16px 12px 34px}
.zways{display:grid;gap:8px}.zway{font-weight:400;display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-align:left;font:inherit;color:inherit;cursor:pointer;width:100%}
.zway .wn{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--bg);border:1px solid var(--line)}
.zway b.t{display:block;font-weight:800}.zway .wd{font-size:14px;color:var(--mut)}.zway .verdict{display:none;margin-top:6px;font-size:14.5px}
.zways.show .zway{cursor:default}.zways.show .verdict{display:block}
.zways.show .zway.y{border-color:var(--ok);background:var(--ok2)}.zways.show .zway.y .wn{background:var(--ok);color:var(--bg);border-color:var(--ok)}
.zways.show .zway.m .wn{background:var(--acc2);border-color:var(--acc)}.zways.show .zway.n{opacity:.8}.zways.show .zway.n .wn{background:var(--bad2);border-color:var(--bad)}
.zway.pick{outline:3px solid var(--hot);outline-offset:1px}
.zt .wayq{margin:0 0 8px;font-weight:700}.zt .wayres{margin:8px 0 0;font-weight:700}
.zplist{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.zplist a{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--card);text-decoration:none;color:var(--ink);font-weight:600;font-size:14.5px}
.zplist a:hover{border-color:var(--acc)}.zplist .cd{font-size:12px;font-weight:800;padding:2px 8px;border-radius:99px;flex:none}
.zplist .cd.E{background:var(--ok2);color:var(--ok)}.zplist .cd.M{background:var(--hot2);color:var(--hot)}.zplist .cd.H{background:var(--bad2);color:var(--bad)}
.zplist .ok{color:var(--ok)}
.zroutine{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 18px;margin:0 0 18px}
.zroutine h3{font-size:20px;margin:0 0 6px}.zroutine .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media(max-width:760px){.zroutine .cols{grid-template-columns:minmax(0,1fr)}}
.zroutine ol{margin:0;padding-left:22px}.zroutine li{padding:2px 0;font-size:15px}
.zthink{border:1px solid var(--line);border-radius:14px;background:var(--card);margin:0 0 14px}
.zthink>summary{padding:12px 14px;font-weight:800;cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:10px;align-items:center;min-height:48px}
.zthink>summary::-webkit-details-marker{display:none}.zthink>summary::after{content:'▾';color:var(--mut)}.zthink[open]>summary::after{content:'▴'}
.zthink .in{padding:0 14px 14px;display:grid;gap:14px}
.zstep h5{margin:0 0 6px;font-size:15px}.zstep .opts{display:flex;flex-wrap:wrap;gap:6px}
.zstep .opts button{min-height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 14px inherit;cursor:pointer}
.zstep .opts button.right{background:var(--ok2);border-color:var(--ok);color:var(--ok)}.zstep .opts button.wrong{background:var(--bad2);border-color:var(--bad);color:var(--bad)}
.zstep .zfb{margin:8px 0 0;font-size:14.5px}.zstep textarea{width:100%;min-height:96px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg);color:var(--ink);font:15px/1.6 var(--ui);resize:vertical}
.zstep .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.zstep .row .btn{min-height:40px;font-size:14px}
.zstep .aiout{margin-top:8px;font-size:14.5px;background:var(--bg);border-radius:12px;padding:10px 12px}
.zstep .locked{color:var(--mut);font-size:14px}
.zdrill{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 18px;margin-top:22px}
.zdrill h3{margin:0 0 4px;font-size:22px}.zdrill .dq{background:var(--bg);border-radius:12px;padding:12px 14px;margin:10px 0;font-size:15.5px}
.zdrill .opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(max-width:600px){.zdrill .opts{grid-template-columns:minmax(0,1fr)}}
.zdrill .opts button{min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:700 14.5px inherit;cursor:pointer;text-align:left;padding:8px 12px}
.zdrill .opts button.right{background:var(--ok2);border-color:var(--ok);color:var(--ok)}.zdrill .opts button.wrong{background:var(--bad2);border-color:var(--bad);color:var(--bad)}
.zdrill .zfb{margin:10px 0 0}.zdrill .score{font-weight:800;color:var(--acc)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- topic page block ---------- */
  function practiceFor(pid) {
    const s = solved(), order = { E: 0, M: 1, H: 2 };
    return probs().filter(P => patOf(P) === pid).sort((a, b) => order[a.diff] - order[b.diff]).map(P => `<a href="#q-${P.id}"><span>${s[P.id] ? '<span class="ok">✓ </span>' : ''}${esc(title(P.id))}</span><span class="cd ${P.diff}">${DIFF[P.diff]}</span></a>`).join('');
  }
  function waysHTML(L) {
    return `<p class="wayq">Before you look: which way would you try? Tap one.</p><div class="zways">${WAYS.map((w, i) => `<button class="zway ${L.ways[i][0]}" data-w="${i}"><span class="wn">${i + 1}</span><span><b class="t">${w[0]}</b><span class="wd">${w[1]}</span><span class="verdict">${L.ways[i][0] === 'y' ? '✓ ' : L.ways[i][0] === 'm' ? '≈ ' : '✗ '}${L.ways[i][1]}</span></span></button>`).join('')}</div><p class="wayres" aria-live="polite"></p>`;
  }
  function mountTopic(p, card) {
    const L = (window.ZTHINK || {})[p.id];
    const old = card.querySelector('.zt'); if (old) old.remove();
    const spot = card.querySelector('.spot');
    const box = document.createElement('div'); box.className = 'zt';
    const pr = practiceFor(p.id);
    if (!L) { box.innerHTML = pr ? `<h4><span class="num">✓</span>Practise it here, with tests</h4><div class="zplist">${pr}</div>` : ''; (spot || card.firstChild).after(box); return; }
    const P = probs().find(x => x.id === L.pid);
    box.innerHTML = `<h4><span class="num">1</span>See it work, step by step</h4><div class="zviz"></div>
      <h4><span class="num">2</span>The problem, in the real world</h4><div class="story"><p>${L.story}</p><p class="q">The interview version: ${L.q}${P ? ` <a href="#q-${P.id}">Solve it with tests →</a>` : ''}</p></div>
      <h4><span class="num">3</span>What should come to mind first</h4><ul class="first">${L.first.map(x => `<li>${x}</li>`).join('')}</ul>
      <h4><span class="num">4</span>Always check these 5 ways</h4>${waysHTML(L)}
      <h4><span class="num">5</span>The plan, in plain words</h4><ol>${L.plan.map(x => `<li>${x}</li>`).join('')}</ol>
      <h4><span class="num">6</span>Before you say “done”, check</h4><ul>${L.check.map(x => `<li>${x}</li>`).join('')}</ul>
      ${pr ? `<h4><span class="num">7</span>Practise this pattern here, with tests</h4><div class="zplist">${pr}</div>` : ''}`;
    (spot || card.firstChild).after(box);
    const cb = card.querySelector('.cbox'); if (cb) { const th = document.createElement('h4'); th.style.cssText = 'font-size:18px;margin:22px 0 8px'; th.textContent = 'The template, to write from memory'; (cb.previousElementSibling && cb.previousElementSibling.tagName === 'OL' && cb.previousElementSibling.previousElementSibling && /five questions/.test(cb.previousElementSibling.previousElementSibling.textContent) ? cb.previousElementSibling.previousElementSibling : cb).before(th); }
    if (window.ZViz) ZViz.mount(box.querySelector('.zviz'), L);
    const wb = box.querySelector('.zways');
    wb.addEventListener('click', e => { const b = e.target.closest('.zway'); if (!b || wb.classList.contains('show')) return; b.classList.add('pick'); wb.classList.add('show');
      const v = L.ways[+b.dataset.w][0]; box.querySelector('.wayres').innerHTML = v === 'y' ? '✓ Good call. Here’s why each way does or doesn’t fit.' : v === 'm' ? '≈ That works, but there’s a better fit. Compare the verdicts below.' : '✗ Not this time. Read why, and look at the green one.'; });
  }

  /* ---------- the 5-ways routine card on the patterns page ---------- */
  function mountRoutine() {
    const pg = document.querySelector('#patterns .pgrid'); if (!pg || document.querySelector('.zroutine')) return;
    const d = document.createElement('div'); d.className = 'zroutine';
    d.innerHTML = `<h3>How to think about any problem</h3><p class="meta" style="margin:0 0 10px">Every pattern below is taught the same way: watch it work, see the real-world version, then check the five ways. Do it on every problem until it’s a habit.</p>
      <div class="cols"><div><b>The routine</b><ol><li>Picture it with a tiny example, drawn by hand.</li><li>Say it in real-world words: what is actually being asked?</li><li>Read the constraints: n ≤ 20, 10³ or 10⁵ tells you the speed you need.</li><li>Check the five ways, and say the cost of each.</li><li>Write the plan in plain words before any code.</li><li>Code from the pattern’s template.</li><li>Dry-run your example and check the edge cases.</li></ol></div>
      <div><b>The five ways, always in this order</b><ol>${WAYS.map(w => `<li><b>${w[0]}.</b> ${w[1]}</li>`).join('')}</ol></div></div>`;
    pg.before(d);
  }

  /* ---------- pattern drill ---------- */
  let drill = load('zto-drill', { n: 0, ok: 0, streak: 0 });
  function mountDrill() {
    const f = document.querySelector('#patterns .finder'); if (!f || document.getElementById('zdrill')) return;
    const d = document.createElement('div'); d.className = 'zdrill'; d.id = 'zdrill';
    f.after(d); nextDrill();
  }
  function nextDrill() {
    const d = document.getElementById('zdrill'); if (!d) return;
    const pool = probs().filter(P => patOf(P) && ptById(patOf(P)));
    if (!pool.length) { d.innerHTML = ''; return; }
    const P = pool[Math.floor(Math.random() * pool.length)], ans = patOf(P);
    const others = PT().map(p => p.id).filter(id => id !== ans).sort(() => Math.random() - 0.5).slice(0, 3);
    const opts = [ans, ...others].sort(() => Math.random() - 0.5);
    d.innerHTML = `<h3>Pattern drill</h3><p class="meta" style="margin:0">Read the problem and pick the pattern before thinking about code. Speed matters: aim for under 30 seconds. <span class="score">${drill.ok}/${drill.n} right${drill.streak > 1 ? ` · streak ${drill.streak}` : ''}</span></p>
      <div class="dq"><b>${esc(title(P.id))}.</b> ${P.desc}</div><div class="opts">${opts.map(id => `<button data-o="${id}">${esc(ptById(id).t)}</button>`).join('')}</div><div class="zfb" aria-live="polite"></div>`;
    d.querySelector('.opts').onclick = e => { const b = e.target.closest('button'); if (!b || d.dataset.done === '1') return; d.dataset.done = '1';
      const ok = b.dataset.o === ans; drill.n++; if (ok) { drill.ok++; drill.streak++; } else drill.streak = 0; save('zto-drill', drill);
      d.querySelectorAll('.opts button').forEach(x => { if (x.dataset.o === ans) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      const pt = ptById(ans);
      d.querySelector('.zfb').innerHTML = `${ok ? '✓ Right.' : '✗ It’s <b>' + esc(pt.t) + '</b>.'} <b>The signal:</b> ${pt.spot} <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn pri" id="zdnext">Next problem</button><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#p-${ans}">Open ${esc(pt.t)}</a><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#q-${P.id}">Solve this one</a></div>`;
      d.querySelector('#zdnext').onclick = () => { d.dataset.done = ''; nextDrill(); }; };
    d.dataset.done = '';
  }

  /* ---------- Think-first panel inside a judge problem ---------- */
  let thinkState = load('zto-think', {});
  function judgePanel(P, host) {
    if (!host) return;
    const pid = patOf(P), pt = pid && ptById(pid), s = thinkState[P.id] || (thinkState[P.id] = {});
    const isJS = P.pat === 'JavaScript';
    const opts = pt ? [pid, ...PT().map(p => p.id).filter(id => id !== pid).sort((a, b) => (a + P.id).length % 7 - (b + P.id).length % 7 || (a < b ? -1 : 1)).slice(0, 3)] : [];
    const seeded = opts.map((id, i) => [id, (id.charCodeAt(0) * 31 + P.id.length * 7 + i * 13) % 17]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    const done = !!solved()[P.id];
    host.innerHTML = `<details class="zthink"${done ? '' : ' open'}><summary><span>🧠 Think first, then code</span><span class="meta">${s.plan ? 'Plan saved' : 'About 2 minutes'}</span></summary><div class="in">
      ${window.ZSignals ? ZSignals.mini(P) : ''}
      ${pt ? `<div class="zstep" data-s="1"><h5>1. Which pattern is this?</h5><div class="opts">${seeded.map(id => `<button data-p="${id}">${esc(ptById(id).t)}</button>`).join('')}</div><div class="zfb" aria-live="polite"></div></div>
      <div class="zstep" data-s="2"><h5>2. Which of the five ways wins?</h5><div class="opts">${WAYS.map((w, i) => `<button data-w="${i + 1}">${i + 1}. ${w[0]}</button>`).join('')}</div><div class="zfb" aria-live="polite"></div></div>` :
      `<div class="zstep"><h5>1. Check the five ways</h5><p class="meta" style="margin:0">${isJS ? 'This is a JavaScript-behaviour question, so think about the language rules: closures, <code>this</code>, timers and promises.' : 'This one mixes ideas, so walk the five ways:'} ${WAYS.map((w, i) => `<b>${i + 1}.</b> ${w[0]}`).join(' · ')}</p></div>`}
      <div class="zstep" data-s="3"><h5>${pt ? '3' : '2'}. Write the plan in plain words</h5><textarea aria-label="Your plan" placeholder="e.g. Keep a map from value to index. For each number, look for target minus it…">${esc(s.plan || '')}</textarea>
        <div class="row"><button class="btn ai" data-a="ai" hidden>✦ Check my plan</button>${pt ? `<button class="btn" data-a="tpl">Put the ${esc(pt.t)} template in the editor</button><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#p-${pid}">See ${esc(pt.t)} animated</a>` : ''}</div><div class="aiout" hidden></div></div>
    </div></details>`;
    const box = host.querySelector('.in');
    const mark = (step, btn, ok) => { step.querySelectorAll('button').forEach(b => b.disabled = true); btn.classList.add(ok ? 'right' : 'wrong'); };
    if (pt) {
      const s1 = box.querySelector('[data-s="1"]'), s2 = box.querySelector('[data-s="2"]');
      s1.querySelector('.opts').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const ok = b.dataset.p === pid;
        mark(s1, b, ok); if (!ok) s1.querySelector(`[data-p="${pid}"]`).classList.add('right');
        s1.querySelector('.zfb').innerHTML = `${ok ? '✓ Yes.' : '✗ It’s <b>' + esc(pt.t) + '</b>.'} <b>Signal:</b> ${pt.spot}`; s.pat = ok ? 1 : 0; save('zto-think', thinkState); };
      s2.querySelector('.opts').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const fit = WAYFIT[pid] || [5], w = +b.dataset.w, ok = fit.includes(w);
        mark(s2, b, ok); if (!ok) s2.querySelector(`[data-w="${fit[0]}"]`).classList.add('right');
        s2.querySelector('.zfb').innerHTML = `${ok ? '✓' : '✗'} ${esc(pt.t)} is way <b>${fit[0]}: ${WAYS[fit[0] - 1][0]}</b>${fit.length > 1 ? ` (way ${fit[1]} also fits)` : ''}. Still say the brute force (way 1) and its cost out loud in the interview.`; };
    }
    const ta = box.querySelector('textarea');
    ta.addEventListener('input', () => { s.plan = ta.value; save('zto-think', thinkState); });
    const tb = box.querySelector('[data-a="tpl"]');
    if (tb) tb.onclick = () => { const ed = document.getElementById('ccode'); if (!ed) return; const tpl = '/* ' + pt.t + ' template — adapt it, then delete this comment\n' + pt.code.replace(/\*\//g, '* /') + '\n*/\n';
      if (!ed.value.includes(pt.t + ' template')) { ed.value = tpl + ed.value; ed.dispatchEvent(new Event('input', { bubbles: true })); } ed.focus(); tb.textContent = 'Template added above your code'; };
    const ab = box.querySelector('[data-a="ai"]'), out = box.querySelector('.aiout');
    if (window.ZTO && ab) ZTO.aiAvailable().then(ok => { ab.hidden = !ok; });
    if (ab) ab.onclick = async () => {
      if (ta.value.trim().length < 15) { out.hidden = false; out.textContent = 'Write a few sentences first: what you’ll keep track of, and what you do at each step.'; return; }
      ab.disabled = true; out.hidden = false; out.textContent = 'Reading your plan…';
      try {
        const r = await ZTO.askJSON(`You are a friendly interview coach. A candidate wrote a plan (no code) for a coding problem. Judge the PLAN only. Never write code and never give the full solution.
Problem: ${P.desc.replace(/<[^>]+>/g, '')}
Signature: ${P.sig}
Reference idea (for you only, do not reveal it): ${(P.hint || '').replace(/<[^>]+>/g, '')}
Candidate's plan: """${ta.value.slice(0, 2000)}"""
Reply as JSON: {"verdict":"works"|"close"|"not yet","good":"one sentence on what is right","gap":"one sentence on the most important missing piece or bug, or empty","question":"one Socratic question that leads them to the gap without giving the answer","cost":"time and memory of their plan, e.g. O(n) time, O(n) memory"}`);
        if (ZTO.touch) ZTO.touch('ai');
        out.innerHTML = `<b>${r.verdict === 'works' ? '✓ This plan works.' : r.verdict === 'close' ? '≈ Close.' : '✗ Not yet.'}</b> ${esc(r.good || '')} ${r.gap ? '<br><b>Gap:</b> ' + esc(r.gap) : ''} ${r.question ? '<br><b>Ask yourself:</b> ' + esc(r.question) : ''} ${r.cost ? '<br><b>Cost:</b> ' + esc(r.cost) : ''}`;
      } catch (e) { out.textContent = (window.ZTO && ZTO.aiError) ? ZTO.aiError(e) : 'The coach is not available right now.'; }
      ab.disabled = false;
    };
  }

  window.ZThinkUI = { mountTopic, mountRoutine, mountDrill, nextDrill, judgePanel, patOf, WAYS, WAYFIT, PMAP };
})();
