/* Zero to Offer — "Read 3 signals before you read the whole question".
   Size (how big n is) sets the speed you need, the goal (what you must return) narrows the approach,
   and the shape (what the input looks like) points at the structure. Together they usually name the pattern.
   Renders the decoder into #sig3 and gives the Think-first coach a short signals step (ZSignals.mini). */
(function () {
  'use strict';
  const SIZE = [
    ['n ≤ 12', 'about n! steps', 'you can try every order', ['backtracking']],
    ['n ≤ 20–25', 'about 2ⁿ steps', 'you can try every subset', ['backtracking', 'bits']],
    ['n ≤ 500', 'about n³ steps', 'three nested loops are fine', ['dp']],
    ['n ≤ 5,000', 'about n² steps', 'two nested loops are fine', ['dp', 'two-pointers']],
    ['n up to 10⁵–10⁶', 'n log n or n', 'one pass, sorting, or a heap — no nested loops', ['two-pointers', 'sliding-window', 'hash-map', 'prefix-sum', 'heaps', 'binary-search', 'greedy']],
    ['n or values up to 10⁹+', 'log n or constant', 'you cannot even loop once — halve the range or use maths', ['binary-search', 'bits']]
  ];
  const GOAL = [
    ['true or false', 'decide if it can be done', ['two-pointers', 'graph-traversal', 'dp', 'greedy']],
    ['every subset, combination or arrangement', 'list them all', ['backtracking']],
    ['how many ways', 'count without listing them', ['dp']],
    ['the k largest, k-th, or top k', 'rank only part of the data', ['heaps']],
    ['shortest path or fewest steps', 'explore level by level', ['graph-traversal', 'tree-bfs', 'dijkstra']],
    ['the minimum, maximum, longest or shortest', 'find the best answer', ['dp', 'greedy', 'sliding-window', 'binary-search']],
    ['an index or a pair', 'find a position fast', ['hash-map', 'two-pointers', 'binary-search']]
  ];
  const SHAPE = [
    ['a sorted array', ['two-pointers', 'binary-search']],
    ['a contiguous subarray or substring', ['sliding-window', 'prefix-sum', 'monotonic-deque']],
    ['numbers from 1 to n', ['cyclic-sort']],
    ['a linked list', ['fast-slow', 'reversal']],
    ['intervals [start, end]', ['intervals', 'heaps']],
    ['a tree', ['tree-dfs', 'tree-bfs', 'bst']],
    ['a grid or matrix', ['graph-traversal', 'dp']],
    ['a graph or dependencies', ['graph-traversal', 'topo-sort', 'union-find', 'dijkstra']],
    ['words or prefixes', ['trie', 'hash-map']],
    ['brackets, or "next greater"', ['monotonic-stack']]
  ];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const title = id => { const p = (window.ZTO_PT || []).find(x => x.id === id); return p ? p.t : id; };

  const css = `.s3{border:1px solid var(--line);border-radius:18px;background:var(--card);padding:18px 18px 16px;margin:18px 0 26px}
.s3 h3{margin:0 0 4px;font-size:22px}.s3 .lead{margin:0 0 14px}
.s3g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.s3c h4{margin:0 0 2px;font-size:15px;display:flex;gap:8px;align-items:center}.s3c h4 i{font-style:normal;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--acc);color:var(--onacc,#fff);font-size:13px}
.s3c p.q{margin:0 0 8px;font-size:13.5px;color:var(--mut)}
.s3c button{display:block;width:100%;text-align:left;margin:0 0 6px;padding:8px 11px;border-radius:11px;border:1px solid var(--line);background:var(--bg);font:600 13.5px/1.3 var(--ui);color:var(--ink);cursor:pointer;min-height:40px}
.s3c button small{display:block;font-weight:500;color:var(--mut);font-size:12px;margin-top:2px}
.s3c button[aria-pressed=true]{border-color:var(--acc);background:var(--acc2);box-shadow:0 0 0 2px color-mix(in srgb,var(--acc) 30%,transparent)}
.s3r{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--bg);border:1px dashed var(--line);font-size:14.5px;min-height:24px}
.s3r a{display:inline-block;margin:6px 8px 0 0;padding:6px 12px;border-radius:99px;background:var(--acc);color:var(--onacc,#fff);text-decoration:none;font-weight:700;font-size:13.5px}
.s3r a.two{background:var(--acc2);color:var(--ink)}
.z3s{margin:0;padding:0;list-style:none;display:grid;gap:6px}.z3s li{font-size:14px;line-height:1.45}.z3s b{display:inline-block;min-width:54px}
@media(max-width:820px){.s3g{grid-template-columns:1fr}}`;

  function decoder(host) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const pick = { s: -1, g: -1, h: -1 };
    host.innerHTML = `<div class="s3"><h3>Read 3 signals before you solve</h3>
      <p class="lead">Before reading every word of a question, check three things. Together they usually tell you the pattern. Pick one in each column.</p>
      <div class="s3g">
        <div class="s3c"><h4><i>1</i>Size</h4><p class="q">How big can n get? That sets your speed limit.</p>${SIZE.map((r, i) => `<button data-k="s" data-i="${i}" aria-pressed="false">${esc(r[0])} → ${esc(r[1])}<small>${esc(r[2])}</small></button>`).join('')}</div>
        <div class="s3c"><h4><i>2</i>Goal</h4><p class="q">What must you return? That narrows the approach.</p>${GOAL.map((r, i) => `<button data-k="g" data-i="${i}" aria-pressed="false">${esc(r[0])}<small>${esc(r[1])}</small></button>`).join('')}</div>
        <div class="s3c"><h4><i>3</i>Shape</h4><p class="q">What does the input look like? That points at the structure.</p>${SHAPE.map((r, i) => `<button data-k="h" data-i="${i}" aria-pressed="false">${esc(r[0])}</button>`).join('')}</div>
      </div>
      <div class="s3r" aria-live="polite">Pick a signal in any column to see the patterns it points to.</div></div>`;
    const out = host.querySelector('.s3r');
    host.addEventListener('click', e => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      const k = b.dataset.k, i = +b.dataset.i; pick[k] = pick[k] === i ? -1 : i;
      host.querySelectorAll(`button[data-k="${k}"]`).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.i === pick[k])));
      const lists = [pick.s >= 0 && SIZE[pick.s][3], pick.g >= 0 && GOAL[pick.g][2], pick.h >= 0 && SHAPE[pick.h][1]].filter(Boolean);
      if (!lists.length) { out.textContent = 'Pick a signal in any column to see the patterns it points to.'; return; }
      const score = {}; lists.forEach(l => l.forEach((id, r) => { score[id] = (score[id] || 0) + 10 - r; }));
      const all = Object.entries(score).filter(([id]) => lists.every(l => l.includes(id))).sort((a, b) => b[1] - a[1]);
      const near = Object.entries(score).sort((a, b) => b[1] - a[1]).filter(([id]) => !all.some(x => x[0] === id)).slice(0, 3);
      const link = (id, two) => `<a href="#p-${id}"${two ? ' class="two"' : ''}>${esc(title(id))}</a>`;
      out.innerHTML = all.length
        ? `<b>${lists.length === 1 ? 'Start with' : 'All your signals point to'}:</b><br>${all.slice(0, 4).map(([id]) => link(id)).join('')}${near.length && lists.length > 1 ? `<br><span class="meta">Also worth a look:</span><br>${near.map(([id]) => link(id, 1)).join('')}` : ''}`
        : `<b>These signals don't agree on one pattern.</b> The problem may combine two ideas. Closest matches:<br>${near.map(([id]) => link(id, 1)).join('')}`;
    });
  }

  /* For one problem: read what we can from its statement and say the three signals in plain words. */
  function detect(P) {
    const t = ((P.desc || '') + ' ' + (P.sig || '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const L = t.toLowerCase();
    let size = null; const m = t.match(/[^.;]*(?:≤|<=|10\^|10⁵|10⁹|10⁴|10⁶)[^.;]*/);
    if (m) size = m[0].trim();
    let goal = null;
    if (/\breturn (?:true|whether)|\btrue if\b|\bcan you\b|\bis it possible\b/i.test(t)) goal = 'true or false';
    else if (/\ball (?:possible |the )?(?:unique )?(?:subsets|combinations|permutations|arrangements|solutions|paths|partitions)\b/i.test(t)) goal = 'every possibility, listed';
    else if (/\bnumber of (?:distinct |different |unique )?ways\b|\bhow many ways\b/i.test(t)) goal = 'a count of ways';
    else if (/\bk(?:-th|th)?\s+(?:largest|smallest|most|closest|frequent)|\btop k\b|\bkth\b/i.test(t)) goal = 'the k largest / k-th';
    else if (/shortest path|fewest (?:steps|moves)|minimum number of (?:steps|moves|jumps)/i.test(t)) goal = 'shortest path / fewest steps';
    else if (/\b(?:minimum|maximum|longest|shortest|fewest|largest|smallest|most|least|max|min)\b/i.test(t)) goal = 'the best value (min / max / longest)';
    else if (/\bindices\b|\bindex\b/i.test(t)) goal = 'an index or a pair';
    else if (/\bnumber of\b|\bhow many\b|\bcount\b/i.test(t)) goal = 'a count';
    let shape = null;
    if (/\bsorted\b/.test(L)) shape = 'a sorted array';
    else if (/substring|subarray|contiguous|window/.test(L)) shape = 'a contiguous part (substring / subarray)';
    else if (/\[1, ?n\]|1 to n|0 to n|range \[0|from 1 to/.test(L)) shape = 'numbers from 1 to n';
    else if (/linked list|\bhead\b|\bnode\.next/.test(L)) shape = 'a linked list';
    else if (/interval|meeting|\[start, ?end\]/.test(L)) shape = 'intervals';
    else if (/\broot\b|binary tree|\btree\b/.test(L)) shape = 'a tree';
    else if (/\bgrid\b|\bmatrix\b|\bboard\b/.test(L)) shape = 'a grid';
    else if (/\bgraph\b|\bedges\b|prerequisite|course|\bnodes\b/.test(L)) shape = 'a graph';
    else if (/\bwords?\b|prefix|dictionary/.test(L)) shape = 'words';
    else if (/bracket|parenthes|next greater|temperature/.test(L)) shape = 'brackets / next greater';
    else if (/\bnums\b|\barr\b|\barray\b/.test(L)) shape = 'an array (not sorted)';
    else if (/\bstring\b|\(s\b|\bs\)/.test(L)) shape = 'a string';
    return { size, goal, shape };
  }
  function mini(P) {
    const d = detect(P);
    return `<div class="zstep z3"><h5>0. Scan the 3 signals first</h5><ul class="z3s">
      <li><b>Size</b> ${d.size ? esc(d.size) : 'Not given. Ask: how big can n get? Up to 10⁵ means no nested loops.'}</li>
      <li><b>Goal</b> ${d.goal ? 'Return ' + esc(d.goal) + '.' : 'Read the last sentence: what exactly do you return?'}</li>
      <li><b>Shape</b> ${d.shape ? 'Input is ' + esc(d.shape) + '.' : 'Look at the input: array, string, tree, grid or graph?'}</li></ul>
      <p class="meta" style="margin:6px 0 0"><a href="#patterns" data-then="sig3">How the 3 signals point to a pattern</a></p></div>`;
  }

  window.ZSignals = { mini, detect, SIZE, GOAL, SHAPE };
  const start = () => { const h = document.getElementById('sig3'); if (h) decoder(h); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
