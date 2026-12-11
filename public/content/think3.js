/* Think-like-a-solver lessons, part 3: trees and graphs */
window.ZTHINK = window.ZTHINK || {};
(function () {
Object.assign(window.ZTHINK, {

'tree-dfs': {
  pid: 'path-sum',
  story: 'A company org chart. The CEO has a budget of 22 to hand down one chain of command to a single team lead at the bottom. Each manager keeps their share and passes the rest to one report. You want to know whether some chain uses the budget exactly. Each manager only needs to ask their reports: “Can you finish this with what’s left?”',
  q: 'Return whether some root-to-leaf path in the tree adds up to <code>targetSum</code>.',
  first: ['A tree question about <b>paths, depth, or a value from the whole subtree</b> is usually DFS (recursion).', 'Ask: what does a node need from its children, and what does it pass down to them? Here it passes down “how much is still needed”.', 'Write the base cases first: empty node, and leaf.'],
  ways: [['m', '<b>List every root-to-leaf path</b> and sum each. Correct, but stores all paths: more memory than needed.'], ['n', '<b>Sort first.</b> A tree’s shape is the information; sorting destroys it.'], ['n', '<b>A map</b> doesn’t help a single path question (it does for “any path” sums).'], ['n', '<b>Pointers</b> don’t apply to a branching structure.'], ['y', '<b>DFS, passing the remainder down.</b> At a leaf, check whether the remainder is exactly the leaf. O(n) time, O(height) stack.']],
  plan: ['If the node is empty, there is no path: false.', 'Subtract the node’s value from the target.', 'At a leaf, return whether nothing is left.', 'Otherwise ask the left child, then the right, with what’s left.'],
  check: ['A leaf has no children; a node with one child is not a leaf.', 'Values can be negative, so you can’t stop early when the sum passes the target.', 'An empty tree returns false even when the target is 0.'],
  h: 300,
  code: `
function hasPathSum(root, target) {
  if (!root) return false;
  const rest = target - root.val;      // what the path below must add
  if (!root.left && !root.right) return rest === 0;   // leaf: exact?
  return hasPathSum(root.left, rest) || hasPathSum(root.right, rest);
}`,
  frames(H) {
    const a = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], t = H.tree(a, { x: 30, w: 560, y: 40, dy: 66 }), F = [];
    const byId = {}; t.nodes.forEach(n => byId[n.id] = n);
    const kids = id => t.edges.filter(e => e[0] === id).map(e => byId[e[1]]);
    const state = {}; let path = [];
    const pic = (cur) => H.g(t.nodes.map(n => ({ id: n.id, l: n.v, x: n.x, y: n.y, c: state[n.id] === 'ok' ? 'ok' : state[n.id] === 'no' ? 'no' : n.id === cur ? 'cur' : path.includes(n.id) ? 'seen' : null, s: state['r' + n.id] })),
      t.edges.map(([x, y]) => ({ a: x, b: y, c: path.includes(x) && path.includes(y) ? (state[y] === 'ok' ? 'ok' : 'cur') : null })), { r: 19 });
    F.push({ cap: 'Find a root-to-leaf path that adds up to <b>22</b>. Each node subtracts its value and asks a child to finish the job.', line: 1, vars: { target: 22 }, d: [pic()] });
    let found = false;
    const go = (n, target) => {
      if (found || !n) return false;
      path.push(n.id); const rest = target - n.v; state['r' + n.id] = 'need ' + rest;
      const ch = kids(n.id);
      if (!ch.length) { const ok = rest === 0; state[n.id] = ok ? 'ok' : 'no';
        F.push({ cap: `Leaf <b>${n.v}</b>: ${target} − ${n.v} = ${rest}. ${ok ? 'Exactly 0 left. <b>Found the path</b> ' + path.map(i => byId[i].v).join(' → ') + '.' : 'Not 0, so this path fails. Go back up.'}`, line: [3, 4], vars: { 'node.val': n.v, target, rest }, d: [pic(n.id)] });
        if (ok) { found = true; path.forEach(i => state[i] = 'ok'); return true; } path.pop(); return false; }
      F.push({ cap: `At <b>${n.v}</b>: ${target} − ${n.v} = <b>${rest}</b> still needed below. Ask the ${ch.length > 1 ? 'left child first' : 'only child'}.`, line: [3, 5], vars: { 'node.val': n.v, target, rest }, d: [pic(n.id)] });
      const left = ch.find(c => c.side === 0), right = ch.find(c => c.side === 1);
      const r = go(left, rest) || go(right, rest);
      if (!found) path.pop();
      return r;
    };
    go(byId[0], 22);
    F.push({ cap: 'The right subtree was never visited: the <code>||</code> stops as soon as one side answers true. Each node is visited at most once: O(n).', line: 5, vars: { answer: true }, d: [pic()] });
    return F;
  }
},

'tree-bfs': {
  pid: 'right-side-view',
  story: 'A fire drill in an office tower, cleared floor by floor. On each floor, the last person out of the window side is the one you’d see from the street on the right. Finish one floor completely before starting the next.',
  q: 'Return the values visible from the right side of the tree, top to bottom.',
  first: ['“<b>Level by level</b>”, “each row”, “minimum depth”, “right side” mean <b>BFS</b> with a queue.', 'Ask: what do I need from each level? Here, its last node.', 'Process the tree one whole level at a time so you know where each level ends.'],
  ways: [['n', '<b>Look at every node’s depth</b> and compare positions by hand: messy.'], ['n', '<b>Sort</b> doesn’t apply to a tree’s levels.'], ['m', '<b>A map depth → value</b>, filled by DFS visiting the right child first, also works.'], ['n', '<b>Pointers</b> don’t fit a branching structure.'], ['y', '<b>BFS level by level.</b> The last node in each level is the one you see. O(n).']],
  plan: ['Start with a list holding the root.', 'For each level, record its last node’s value.', 'Build the next level from all children, left to right.', 'Stop when a level is empty.'],
  check: ['A left node is visible when nothing on its right is at that depth.', 'Empty tree returns [].', 'Build each level fully before reading it, or the end of the level is unclear.'],
  h: 300,
  code: `
function rightSideView(root) {
  const out = []; let level = root ? [root] : [];
  while (level.length) {
    out.push(level[level.length - 1].val);   // last node on this level
    const next = [];
    for (const n of level) { if (n.left) next.push(n.left); if (n.right) next.push(n.right); }
    level = next;
  }
  return out;
}`,
  frames(H) {
    const a = [1, 2, 3, 4, 5, null, 6, 7], t = H.tree(a, { x: 30, w: 540, y: 40, dy: 66 }), F = [], out = [];
    const byD = {}; t.nodes.forEach(n => (byD[n.d] = byD[n.d] || []).push(n));
    const pic = (d, done) => [H.g(t.nodes.map(n => ({ id: n.id, l: n.v, x: n.x, y: n.y, c: n.d === d ? (n === byD[d][byD[d].length - 1] ? 'ok' : 'cur') : n.d < d || done ? (out.includes(n.v) && byD[n.d][byD[n.d].length - 1] === n ? 'ok' : 'seen') : null })), t.edges.map(([x, y]) => ({ a: x, b: y })), { r: 19 }),
      ...Object.keys(byD).map(k => H.tx(600, byD[k][0].y, 'level ' + k, { m: 1, sz: 12, a: 'start' })), H.kv('seen from the right', out.map(v => [v, 'ok']), { x: 30, y: 300, dir: 'h', cw: 40 })];
    F.push({ cap: 'Walk the tree one level at a time. On each level, the rightmost node is the one you can see.', line: 2, vars: {}, d: pic(-1) });
    Object.keys(byD).forEach(k => { const lv = byD[k], last = lv[lv.length - 1]; out.push(last.v);
      F.push({ cap: `Level ${k} holds <b>${lv.map(n => n.v).join(', ')}</b>. The last one, <b>${last.v}</b>, is visible.${last.x < 300 && +k > 0 ? ' It’s on the left of the tree, but nothing is to its right on this level.' : ''}`, line: [3, 4], vars: { level: lv.map(n => n.v), out: out.slice() }, d: pic(+k) });
      if (byD[+k + 1]) F.push({ cap: `Collect their children, left to right: <b>${byD[+k + 1].map(n => n.v).join(', ')}</b>. That’s the next level.`, line: [5, 6, 7], vars: { next: byD[+k + 1].map(n => n.v), out: out.slice() }, d: pic(+k) }); });
    F.push({ cap: `Right side view: <b>[${out.join(', ')}]</b>. Each node joins exactly one level: O(n).`, line: 9, vars: { out }, d: pic(-1, true) });
    return F;
  }
},

'bst': {
  pid: 'validate-bst',
  story: 'A library shelved by call number. Every book in the left wing of a section must be lower than the section’s number, and everything in the right wing higher, all the way down. A book that looks fine next to its neighbour can still be in the wrong wing of the building.',
  q: 'Return whether the binary tree is a valid binary search tree.',
  first: ['BST means <b>sorted order</b>: an in-order walk gives increasing values, and every node lives inside a <b>range</b>.', 'Trap: checking only a node against its own children isn’t enough. A grandchild can break the rule.', 'Pass the allowed (low, high) range down as you go.'],
  ways: [['m', '<b>For each node, check its whole subtree</b> against it: O(n²).'], ['m', '<b>In-order walk into an array, then check it’s strictly increasing.</b> O(n) time, O(n) memory. Good.'], ['n', '<b>A map</b> doesn’t capture order.'], ['m', '<b>In-order walk keeping only the previous value</b> works too, with O(h) memory.'], ['y', '<b>DFS with a range.</b> Each node must be inside (low, high); children get a narrower range. O(n).']],
  plan: ['Start the root with the range (−∞, +∞).', 'If a node’s value is outside its range, the tree is invalid.', 'The left child gets (low, node.val); the right child gets (node.val, high).', 'Empty nodes are fine.'],
  check: ['Use strict comparisons if duplicates aren’t allowed.', 'Values can be very large or small; use ±Infinity, not a made-up sentinel.', 'A node valid against its parent can still break a higher ancestor’s range.'],
  h: 300,
  code: `
function isValidBST(root, lo = -Infinity, hi = Infinity) {
  if (!root) return true;
  if (root.val <= lo || root.val >= hi) return false;   // outside its range
  return isValidBST(root.left, lo, root.val) && isValidBST(root.right, root.val, hi);
}`,
  frames(H) {
    const a = [8, 4, 12, 2, 6, 10, 14, null, null, 5, 9], t = H.tree(a, { x: 20, w: 580, y: 44, dy: 72 }), F = [], byId = {}, st = {};
    t.nodes.forEach(n => byId[n.id] = n);
    const kid = (id, side) => { const e = t.edges.find(e => e[0] === id && byId[e[1]].side === side); return e ? byId[e[1]] : null; };
    const fm = v => v === Infinity ? '∞' : v === -Infinity ? '−∞' : v;
    const pic = cur => H.g(t.nodes.map(n => ({ id: n.id, l: n.v, x: n.x, y: n.y, c: st[n.id] === 'no' ? 'no' : n.id === cur ? 'cur' : st[n.id] ? 'ok' : null, s: st['r' + n.id] })), t.edges.map(([x, y]) => ({ a: x, b: y })), { r: 19 });
    F.push({ cap: 'Each node gets an allowed range. Under each node you’ll see it: values must be strictly inside.', line: 1, vars: {}, d: [pic()] });
    let bad = false;
    const go = (n, lo, hi) => { if (!n || bad) return true; st['r' + n.id] = `(${fm(lo)}, ${fm(hi)})`;
      if (n.v <= lo || n.v >= hi) { st[n.id] = 'no'; bad = true; F.push({ cap: `<b>${n.v}</b> must be between ${fm(lo)} and ${fm(hi)}. It isn’t: it’s in the left part of 8 but bigger than 8. <b>Not a valid BST</b>, even though ${n.v} > its parent ${byId[n.p].v} looks fine locally.`, line: 3, vars: { val: n.v, lo, hi }, d: [pic(n.id)] }); return false; }
      st[n.id] = 'ok'; F.push({ cap: `<b>${n.v}</b> is inside (${fm(lo)}, ${fm(hi)}). Its left side must stay below ${n.v}, its right side above ${n.v}.`, line: [3, 4], vars: { val: n.v, lo, hi }, d: [pic(n.id)] });
      return go(kid(n.id, 0), lo, n.v) && go(kid(n.id, 1), n.v, hi); };
    go(byId[0], -Infinity, Infinity);
    return F;
  }
},

'graph-traversal': {
  pid: 'num-islands',
  story: 'A satellite photo of an archipelago. To count islands, scan the map. Each time you land on unexplored land, that’s a new island, so send a team to walk every piece of land connected to it and mark it explored. Explored land is never counted again.',
  q: 'The grid holds "1" (land) and "0" (water). Count the groups of land connected up, down, left or right.',
  first: ['A <b>grid</b> with “connected”, “regions”, “islands” or “spread” is a graph: each cell is a node, its 4 neighbours are edges.', 'Counting groups = count how many times you start a new search from an unvisited cell.', 'Fewest steps → BFS. Just visiting everything → DFS or BFS, either works.'],
  ways: [['n', '<b>Check every cell against every other</b> for connection: hopeless.'], ['n', '<b>Sort</b> doesn’t apply to a grid’s shape.'], ['m', '<b>A visited set</b> is part of the answer, not the whole thing.'], ['n', '<b>Pointers</b> can’t follow branching paths.'], ['y', '<b>DFS/BFS flood fill.</b> Each new land cell starts one flood that marks its whole island. O(rows × cols).']],
  plan: ['Scan every cell.', 'When you find unvisited land, add 1 to the count.', 'Flood from there: mark the cell visited and spread to its 4 neighbours that are land.', 'Keep scanning; visited land is skipped.'],
  check: ['Mark a cell visited before (or as) you push it, or it gets visited twice.', 'Check bounds before reading a neighbour.', 'Diagonals don’t count unless the question says so.'],
  h: 230,
  code: `
function numIslands(grid) {
  let count = 0;
  const sink = (r, c) => {                     // flood one island
    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length || grid[r][c] !== "1") return;
    grid[r][c] = "0";                          // mark visited
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++)
      if (grid[r][c] === "1") { count++; sink(r, c); }
  return count;
}`,
  frames(H) {
    const g = [[1, 1, 0, 0, 0], [1, 1, 0, 1, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 1]], R = 4, C = 5, F = [];
    const own = g.map(r => r.map(() => 0)); let count = 0;
    const lbl = (r, c) => own[r][c] ? '#' + own[r][c] : g[r][c] ? '1' : '0';
    const pic = (cur, scan) => [H.grid(g.map((row, r) => row.map((v, c) => lbl(r, c))), g.map((row, r) => row.map((v, c) => cur && cur[0] === r && cur[1] === c ? 'cur' : own[r][c] === count && count ? 'ok' : own[r][c] ? 'seen' : v ? 'def' : 'dim')), { x: 60, y: 30, cw: 46 }),
      scan ? H.box(60 + scan[1] * 46 + 1, 30 + scan[0] * 46 + 1, 44, 44, '', 'hot', { dash: '4 3' }) : null, H.tx(320, 40, 'islands = ' + count, { c: 'hot', sz: 16 }), H.tx(320, 70, '#n = part of island n', { m: 1, sz: 12 })];
    F.push({ cap: 'Land is 1, water is 0. Scan the cells in reading order.', line: 2, vars: { count }, d: pic() });
    const sink = (r, c) => { if (r < 0 || c < 0 || r >= R || c >= C || !g[r][c] || own[r][c]) return; own[r][c] = count;
      F.push({ cap: `Flood: mark (${r}, ${c}) as part of island ${count}, then spread to its 4 neighbours.`, line: [5, 6], vars: { count, r, c }, d: pic([r, c]) });
      sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1); };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (g[r][c] && !own[r][c]) { count++;
      F.push({ cap: `(${r}, ${c}) is land nobody has explored. <b>New island #${count}.</b>`, line: 10, vars: { count, r, c }, d: pic(null, [r, c]) }); sink(r, c); }
    F.push({ cap: `Scan finished: <b>${count}</b> islands. Every cell is looked at a constant number of times: O(rows × cols).`, line: 11, vars: { count }, d: pic() });
    return F;
  }
},

'topo-sort': {
  pid: 'course-order',
  story: 'npm install. A package can only be built after everything it depends on is built. Start with the packages that depend on nothing. Each time one finishes, cross it off its dependents’ lists; any package whose list becomes empty is ready next. If some packages are never ready, there’s a dependency loop.',
  q: 'Return an order to take <code>numCourses</code> courses given prerequisite pairs <code>[a, b]</code> (take b before a), or [] if impossible.',
  first: ['“<b>Prerequisites</b>”, “build order”, “depends on”, “schedule” mean a directed graph and <b>topological sort</b>.', 'Ask: who is ready right now? Anyone with zero unfinished prerequisites (in-degree 0).', 'If you can’t place everyone, there’s a cycle.'],
  ways: [['n', '<b>Try every ordering</b> and check it: n! orderings.'], ['n', '<b>Sort by number of prerequisites.</b> Tempting but wrong: a course with one prerequisite can still need to wait for a long chain.'], ['m', '<b>A map of prerequisites</b> is how you store the graph, but not the algorithm.'], ['n', '<b>Pointers</b> don’t fit a graph.'], ['y', '<b>Kahn’s algorithm (BFS on in-degrees).</b> Queue the ready courses, and as each is taken, release its dependents. O(V + E).']],
  plan: ['Build “b unlocks a” lists and count each course’s prerequisites (in-degree).', 'Queue every course with in-degree 0.', 'Take a course from the queue, add it to the order, and lower its dependents’ counts. Queue any that reach 0.', 'If the order has every course, return it; otherwise there was a cycle: return [].'],
  check: ['Read the pair direction carefully: [a, b] means b comes first.', 'Courses with no prerequisites and no dependents still go in the order.', 'Cycle detection comes for free: leftover courses mean a loop.'],
  h: 250,
  code: `
function findOrder(n, prereqs) {
  const next = Array.from({ length: n }, () => []), indeg = Array(n).fill(0);
  for (const [a, b] of prereqs) { next[b].push(a); indeg[a]++; }   // b before a
  const queue = [], order = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
  while (queue.length) {
    const c = queue.shift(); order.push(c);
    for (const d of next[c]) if (--indeg[d] === 0) queue.push(d);   // last prerequisite done
  }
  return order.length === n ? order : [];   // leftovers mean a cycle
}`,
  frames(H) {
    const n = 6, pre = [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3], [5, 3], [5, 2]], P = [[60, 120], [190, 50], [190, 190], [320, 120], [450, 50], [450, 190]], F = [];
    const next = Array.from({ length: n }, () => []), indeg = Array(n).fill(0); pre.forEach(([a, b]) => { next[b].push(a); indeg[a]++; });
    const queue = [], order = [];
    const pic = (cur, rel) => [H.g(P.map(([x, y], i) => ({ id: i, x, y, c: i === cur ? 'cur' : order.includes(i) ? 'ok' : queue.includes(i) ? 'hot' : null, s: order.includes(i) ? undefined : 'in ' + indeg[i] })),
      pre.map(([a, b]) => ({ a: b, b: a, dir: 1, c: order.includes(b) ? (b === cur && rel ? 'cur' : 'dim') : null })), { r: 21 }),
      H.kv('ready queue', queue.map(v => [v, 'hot']), { x: 40, y: 270, dir: 'h', cw: 40 }), H.kv('order', order.map(v => [v, 'ok']), { x: 260, y: 270, dir: 'h', cw: 40 })];
    F.push({ cap: 'Arrows point from a prerequisite to the course it unlocks. “in” is how many prerequisites are still unfinished.', line: [2, 3], vars: { indeg: indeg.slice() }, d: pic() });
    for (let i = 0; i < n; i++) if (!indeg[i]) queue.push(i);
    F.push({ cap: `Course${queue.length > 1 ? 's' : ''} <b>${queue.join(', ')}</b> need${queue.length > 1 ? '' : 's'} nothing. Put ${queue.length > 1 ? 'them' : 'it'} in the ready queue.`, line: 5, vars: { queue: queue.slice() }, d: pic() });
    while (queue.length) { const c = queue.shift(); order.push(c); const freed = [];
      for (const d of next[c]) if (--indeg[d] === 0) { queue.push(d); freed.push(d); }
      F.push({ cap: `Take course <b>${c}</b>. Cross it off ${next[c].length ? 'the lists of ' + next[c].join(', ') : 'nobody’s list'}.${freed.length ? ` <b>${freed.join(', ')}</b> now ha${freed.length > 1 ? 've' : 's'} nothing left to wait for: ready.` : ''}`, line: [7, 8], vars: { c, order: order.slice(), queue: queue.slice() }, d: pic(c, true) }); }
    F.push({ cap: `All ${n} courses placed: <b>${order.join(' → ')}</b>. If a loop existed, some courses would never reach in-degree 0 and the answer would be [].`, line: 10, vars: { order }, d: pic() });
    return F;
  }
},

'union-find': {
  pid: 'redundant-connection',
  story: 'WhatsApp groups merging. Every group has one admin. To check whether two people are already in the same group, ask each for their admin. If two people in the same group try to add each other again, that connection is redundant. Otherwise, merge the groups by making one admin report to the other.',
  q: 'A tree on nodes 1..n got one extra edge. Return the edge that, if removed, leaves a tree (the last such edge in the input).',
  first: ['“<b>Are these already connected?</b>” asked again and again while edges are added means <b>union-find</b>.', 'An edge between two nodes that already share a group closes a cycle.', 'Two operations: find(x) = the group’s leader, union(a, b) = merge two groups.'],
  ways: [['m', '<b>For each new edge, DFS to see if a path already exists.</b> O(n) per edge, O(n²) total.'], ['n', '<b>Sort the edges.</b> Order of arrival matters (“the last one”), so sorting breaks it.'], ['n', '<b>A set of seen nodes</b> isn’t enough: both ends can be seen without being connected.'], ['n', '<b>Pointers</b> don’t fit a graph.'], ['y', '<b>Union-find.</b> For each edge, if both ends have the same leader it’s the extra edge; otherwise merge. Nearly O(1) per edge.']],
  plan: ['Give every node itself as its parent.', 'find(x) follows parents to the leader (and flattens the path on the way).', 'For each edge [a, b]: if find(a) = find(b), return this edge.', 'Otherwise union: point one leader at the other.'],
  check: ['Nodes are 1..n, so size the parent array n + 1.', 'Path compression keeps the trees flat; without it, find can become slow.', 'Return the first edge that closes a cycle; with one extra edge, that’s the answer.'],
  h: 260,
  code: `
function findRedundantConnection(edges) {
  const parent = Array.from({ length: edges.length + 1 }, (_, i) => i);
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
  for (const [a, b] of edges) {
    const ra = find(a), rb = find(b);
    if (ra === rb) return [a, b];      // same group already: this edge makes a loop
    parent[ra] = rb;                   // merge the two groups
  }
}`,
  frames(H) {
    const edges = [[1, 2], [2, 3], [4, 5], [3, 4], [1, 4]], n = 5, parent = Array.from({ length: n + 1 }, (_, i) => i), F = [], added = [];
    const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    const P = { 1: [80, 60], 2: [220, 40], 3: [300, 150], 4: [150, 190], 5: [40, 190] };
    const pic = (cur, bad) => [H.g(Object.keys(P).map(k => ({ id: +k, x: P[k][0], y: P[k][1], c: cur && cur.includes(+k) ? (bad ? 'no' : 'cur') : null, s: 'lead ' + find(+k) })),
      [...added.map(([a, b]) => ({ a, b, c: 'ok' })), ...(cur ? [{ a: cur[0], b: cur[1], c: bad ? 'no' : 'cur', dash: bad ? '6 4' : undefined }] : [])], { r: 21 }),
      H.arr(parent.slice(1), { x: 430, y: 90, w: 38, lab: 'parent', ix: false }), ...[1, 2, 3, 4, 5].map(i => H.tx(430 + (i - 1) * 38 + 19, 145, i, { a: 'middle', sz: 11, m: 1 })), H.tx(430, 40, 'node →', { m: 1, sz: 12 })];
    F.push({ cap: 'Every node starts as its own group, its own leader.', line: 2, vars: {}, d: pic() });
    for (const [a, b] of edges) { const ra = find(a), rb = find(b);
      if (ra === rb) { F.push({ cap: `Edge ${a}–${b}: both already have leader <b>${ra}</b>. They’re connected already, so this edge closes a loop. <b>Answer: [${a}, ${b}]</b>.`, line: [5, 6], vars: { a, b, 'find(a)': ra, 'find(b)': rb }, d: pic([a, b], true) }); break; }
      F.push({ cap: `Edge ${a}–${b}: leaders ${ra} and ${rb} differ, so these are different groups. Merge them: leader ${ra} now reports to ${rb}.`, line: [5, 7], vars: { a, b, 'find(a)': ra, 'find(b)': rb }, d: pic([a, b]) });
      parent[ra] = rb; added.push([a, b]); }
    return F;
  }
},

'dijkstra': {
  pid: 'network-delay',
  story: 'Google Maps finding the fastest route. It always fixes the closest junction it hasn’t fixed yet, because nothing can get there faster by going through a junction that’s further away. From that junction it updates the travel times of its neighbours, then fixes the next closest.',
  q: 'A signal starts at node <code>k</code>. Edges <code>[u, v, w]</code> take w time. Return when every node has the signal, or −1.',
  first: ['Shortest path with <b>weights</b> (time, cost, distance) and no negative weights means <b>Dijkstra</b>.', 'Unweighted (every step costs 1)? Then plain BFS is enough.', 'Ask: what’s the closest node I haven’t settled yet? That one’s distance is final.'],
  ways: [['n', '<b>Try every path.</b> Exponential.'], ['n', '<b>Sort the edges</b> by weight: that’s for a spanning tree (Kruskal), not shortest paths.'], ['m', '<b>BFS</b> is right only if all weights are equal.'], ['m', '<b>Bellman-Ford</b> (relax every edge n − 1 times) works, O(V·E), and handles negative weights.'], ['y', '<b>Dijkstra.</b> Settle the closest unsettled node, relax its edges, repeat. O(E log V) with a heap; O(V²) with the simple scan shown.']],
  plan: ['dist[k] = 0, everything else ∞.', 'Pick the unsettled node with the smallest dist and settle it.', 'For each edge u → v with weight w: dist[v] = min(dist[v], dist[u] + w).', 'When all are settled, the answer is the largest dist (or −1 if any is still ∞).'],
  check: ['Negative weights break Dijkstra: say so if asked.', 'Directed vs undirected edges: read the question.', 'Unreachable nodes stay at ∞, so return −1.'],
  h: 270,
  code: `
function networkDelayTime(times, n, k) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of times) adj[u].push([v, w]);
  const dist = Array(n + 1).fill(Infinity), done = Array(n + 1).fill(false);
  dist[k] = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;                                  // closest unsettled node
    for (let v = 1; v <= n; v++) if (!done[v] && (u < 0 || dist[v] < dist[u])) u = v;
    if (dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, w] of adj[u]) dist[v] = Math.min(dist[v], dist[u] + w);   // relax
  }
  const ans = Math.max(...dist.slice(1));
  return ans === Infinity ? -1 : ans;
}`,
  frames(H) {
    const n = 5, E = [[1, 2, 2], [1, 3, 5], [2, 3, 1], [2, 4, 6], [3, 4, 2], [4, 5, 1], [3, 5, 7]], P = { 1: [60, 130], 2: [210, 50], 3: [210, 220], 4: [370, 110], 5: [520, 220] }, F = [];
    const dist = Array(n + 1).fill(Infinity), done = Array(n + 1).fill(false); dist[1] = 0;
    const pic = (u, relax) => [H.g(Object.keys(P).map(k => ({ id: +k, x: P[k][0], y: P[k][1], c: +k === u ? 'cur' : done[+k] ? 'ok' : null, s: dist[+k] === Infinity ? '∞' : String(dist[+k]) })),
      E.map(([a, b, w]) => ({ a, b, l: w, dir: 1, c: relax && relax.includes(a + '-' + b) ? 'hot' : done[a] && done[b] && dist[b] === dist[a] + w ? 'ok' : null })), { r: 21 }), H.tx(40, 18, 'Under each node: best time found so far', { m: 1, sz: 12 })];
    F.push({ cap: 'Start at node 1 with time 0. Every other node is ∞ until a path is found.', line: [4, 5], vars: { 'dist[1]': 0 }, d: pic() });
    for (let r = 0; r < n; r++) { let u = -1; for (let v = 1; v <= n; v++) if (!done[v] && (u < 0 || dist[v] < dist[u])) u = v;
      if (dist[u] === Infinity) break; done[u] = true; const rl = [], msg = [];
      for (const [a, b, w] of E) if (a === u) { rl.push(a + '-' + b); const nd = dist[u] + w; if (nd < dist[b]) { msg.push(`${b}: ${dist[b] === Infinity ? '∞' : dist[b]} → <b>${nd}</b>`); dist[b] = nd; } else msg.push(`${b}: ${nd} isn’t better than ${dist[b]}`); }
      F.push({ cap: `Closest unsettled node: <b>${u}</b> at time ${dist[u]}. That’s final. ${msg.length ? 'Relax its edges: ' + msg.join('; ') + '.' : 'It has no outgoing edges.'}`, line: [8, 10, 11], vars: { u, 'dist[u]': dist[u] }, d: pic(u, rl) }); }
    const ans = Math.max(...dist.slice(1));
    F.push({ cap: `Everything is settled. The last node hears the signal at time <b>${ans}</b>, so that’s the answer. Notice node 3 was reached via 2 (2 + 1 = 3), not directly (5).`, line: [13, 14], vars: { dist: dist.slice(1), answer: ans }, d: pic() });
    return F;
  }
},

'trie': {
  pid: 'trie',
  story: 'The search box in a food-delivery app. Type “ca” and it walks down c → a, then lists everything below that point: cake, carrot, cart. It never compares “ca” with every dish name; shared starts are stored once.',
  q: 'Implement a prefix tree with <code>insert(word)</code>, <code>search(word)</code> and <code>startsWith(prefix)</code>.',
  first: ['“<b>Prefix</b>”, “starts with”, “autocomplete”, or many words searched on a grid mean a <b>trie</b>.', 'Each edge is one letter; a path from the root spells a prefix.', 'Mark where whole words end, or “car” and “cart” can’t be told apart from “ca”.'],
  ways: [['n', '<b>Compare the prefix with every word.</b> O(total length of all words) per query.'], ['m', '<b>Sort the words, binary search the prefix.</b> O(L log n) per query; works for a fixed list, awkward with inserts.'], ['m', '<b>A set of every prefix of every word.</b> Fast lookups but lots of memory, and no easy way to list completions.'], ['n', '<b>Pointers</b> don’t apply.'], ['y', '<b>A trie.</b> Insert and search walk one node per letter: O(L), independent of how many words are stored.']],
  plan: ['A node is a map from letter to child node, plus an “end of word” flag.', 'insert: walk letter by letter, creating missing children; flag the last node.', 'startsWith: walk the letters; if you never fall off, the prefix exists.', 'search: same walk, but also require the end-of-word flag.'],
  check: ['“ca” is a prefix of “car” but not a word: that’s what the end flag is for.', 'Empty string: decide (usually startsWith("") is true).', 'Use a Map or object keyed by letter; arrays of 26 also work for lowercase only.'],
  h: 290,
  code: `
class Trie {
  constructor() { this.root = {}; }
  insert(word) {
    let node = this.root;
    for (const ch of word) node = node[ch] || (node[ch] = {});   // walk or create
    node.$end = true;                                             // a word ends here
  }
  search(word) { const n = this.walk(word); return !!(n && n.$end); }
  startsWith(prefix) { return !!this.walk(prefix); }
  walk(s) { let node = this.root; for (const ch of s) { node = node[ch]; if (!node) return null; } return node; }
}`,
  frames(H) {
    const F = [], root = { id: 'r', ch: '', kids: {} }; let nid = 0;
    const layout = () => { const nodes = [], edges = []; let leaf = 0;
      const go = (n, d) => { const ks = Object.keys(n.kids).sort(); let xs = [];
        ks.forEach(k => { go(n.kids[k], d + 1); xs.push(n.kids[k].x); edges.push([n.id, n.kids[k].id]); });
        n.x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : 40 + (leaf++) * 120; n.y = 30 + d * 52; nodes.push(n); };
      go(root, 0); return { nodes, edges }; };
    const pic = (path, newIds, c) => { const t = layout(); return H.g(t.nodes.map(n => ({ id: n.id, l: n.id === 'r' ? '•' : n.ch, x: n.x, y: n.y, c: path.includes(n.id) ? (newIds && newIds.includes(n.id) ? 'hot' : c || 'cur') : n.end ? 'ok' : null })), t.edges.map(([a, b]) => ({ a, b, c: path.includes(a) && path.includes(b) ? (c || 'cur') : null })), { r: 17 }); };
    F.push({ cap: 'An empty trie: just the root. Each child edge will be one letter. Green nodes mark where a whole word ends.', line: 2, vars: {}, d: [pic([])] });
    for (const w of ['car', 'cat', 'cart', 'dog']) { let n = root; const path = ['r'], made = [];
      for (const ch of w) { if (!n.kids[ch]) { n.kids[ch] = { id: 'n' + (nid++), ch, kids: {} }; made.push(n.kids[ch].id); } n = n.kids[ch]; path.push(n.id); }
      n.end = true;
      F.push({ cap: `insert(“${w}”): walk ${w.split('').join(' → ')}. ${made.length === w.length ? 'Every node is new (orange).' : made.length ? `Reuse the shared start, create ${made.length} new node${made.length > 1 ? 's' : ''} (orange).` : 'All nodes exist already.'} Mark the last node as a word end (green).`, line: [5, 6], vars: { word: w, 'new nodes': made.length }, d: [pic(path, made)] }); }
    const walk = s => { let n = root; const p = ['r']; for (const ch of s) { n = n.kids[ch]; if (!n) return [null, p]; p.push(n.id); } return [n, p]; };
    let [n, p] = walk('ca'); F.push({ cap: 'startsWith(“ca”): walk c → a. We never fell off, so <b>true</b>. Below this node are “car”, “cat” and “cart”: that’s autocomplete.', line: [9, 10], vars: { prefix: 'ca', result: true }, d: [pic(p, null, 'ok')] });
    F.push({ cap: 'search(“ca”): same walk, but the “a” node isn’t marked as a word end. <b>false</b>: “ca” was never inserted.', line: 8, vars: { word: 'ca', result: !!n.end }, d: [pic(p, null, 'no')] });
    [n, p] = walk('cat'); F.push({ cap: 'search(“cat”): walk c → a → t, and t is a word end: <b>true</b>. Each query costs O(length of the word), no matter how many words are stored.', line: 8, vars: { word: 'cat', result: !!n.end }, d: [pic(p, null, 'ok')] });
    return F;
  }
}
});
})();
