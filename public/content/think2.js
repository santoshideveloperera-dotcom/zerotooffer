/* Think-like-a-solver lessons, part 2: lists, stacks, intervals, greedy, heaps */
window.ZTHINK = window.ZTHINK || {};
(function () {
  // binary min-heap helpers for the heap lesson
  const hpush = (h, x) => { h.push(x); let i = h.length - 1; while (i) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
  const hpop = h => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l] < h[m]) m = l; if (r < h.length && h[r] < h[m]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top; };

Object.assign(window.ZTHINK, {

'fast-slow': {
  pid: 'list-cycle',
  story: 'Two runners set off on a trail. One jogs, the other runs twice as fast. If the trail is a straight road, the fast runner simply reaches the end. If the trail loops back on itself, the fast runner eventually comes round and catches the jogger from behind. Meeting again means there is a loop.',
  q: 'Given the head of a linked list, return whether it has a cycle, using O(1) extra memory.',
  first: ['Linked list + “cycle”, “middle”, or “k-th from the end” means <b>two pointers moving at different speeds</b>.', 'Ask: can I detect a repeat without remembering every node? Memory limit O(1) says yes, I must.', 'If there is a loop, the gap between the two pointers shrinks by one each step, so they must meet.'],
  ways: [['n', '<b>Walk forever and hope to stop.</b> There is no end on a cycle, so brute force never finishes.'], ['n', '<b>Sort first.</b> You can’t sort a linked list’s shape, and order isn’t the question.'], ['m', '<b>A set of visited nodes.</b> O(n) time, O(n) memory. Correct, but breaks the O(1) memory rule.'], ['y', '<b>Fast and slow pointers.</b> Slow moves 1, fast moves 2. They meet only on a cycle. O(n) time, O(1) memory.'], ['n', '<b>Recursion</b> uses O(n) stack and still needs to remember visits.']],
  plan: ['Start both pointers at the head.', 'Move slow one step and fast two steps, while fast and fast.next exist.', 'If they ever point at the same node, there is a cycle.', 'If fast runs off the end, there is none.'],
  check: ['Compare nodes (===), not values: different nodes can hold the same value.', 'Check <code>fast && fast.next</code> before jumping two steps.', 'Empty list or one node without a loop returns false.'],
  h: 230,
  code: `
function hasCycle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;          // 1 step
    fast = fast.next.next;     // 2 steps
    if (slow === fast) return true;
  }
  return false;
}`,
  frames(H) {
    const vals = [1, 2, 3, 4, 5, 6], pos = 2, n = vals.length, F = []; const next = i => i < n - 1 ? i + 1 : pos;
    const pic = (s, f, meet) => H.g(vals.map((v, i) => ({ id: i, l: v, x: 60 + i * 86, y: 130, c: meet && i === s ? 'ok' : i === s && i === f ? 'cur' : i === s ? 'cur' : i === f ? 'hot' : null, t: i === s ? 'slow' : undefined, s: i === f ? 'fast' : undefined })),
      [...vals.slice(0, -1).map((_, i) => ({ a: i, b: i + 1, dir: 1 })), { a: n - 1, b: pos, dir: 1, curve: 70, c: 'no' }], { r: 21 });
    let s = 0, f = 0;
    F.push({ cap: 'The last node links back to node 3, making a loop. Both pointers start at the head.', line: 2, vars: { slow: vals[s], fast: vals[f] }, d: [pic(s, f)] });
    for (let k = 0; k < 10; k++) {
      s = next(s); f = next(next(f));
      if (s === f) { F.push({ cap: `slow → ${vals[s]}, fast → ${vals[f]}. <b>They meet</b>, which can only happen inside a loop. Return true.`, line: [4, 5, 6], vars: { slow: vals[s], fast: vals[f] }, d: [pic(s, f, true)] }); break; }
      F.push({ cap: `slow moves one step to <b>${vals[s]}</b>; fast moves two steps to <b>${vals[f]}</b>. Not the same node yet.`, line: [4, 5], vars: { slow: vals[s], fast: vals[f] }, d: [pic(s, f)] });
    }
    return F;
  }
},

'reversal': {
  pid: 'reverse-list',
  story: 'A conga line wants to face the other way. Nobody moves; each person just lets go of the person in front and grabs the person behind. You walk down the line doing this one person at a time, holding the rest of the line so it doesn’t get lost.',
  q: 'Reverse a singly linked list and return the new head.',
  first: ['Reversing a list in place means <b>turning each arrow around</b>, one node at a time.', 'Ask: what do I lose when I change <code>cur.next</code>? The rest of the list, so save it first.', 'Three pointers: prev (already reversed), cur (being turned), next (the rest).'],
  ways: [['m', '<b>Copy values into an array and rebuild.</b> O(n) time but O(n) memory, and it doesn’t really reverse the nodes.'], ['n', '<b>Sort first.</b> Reversing isn’t sorting.'], ['n', '<b>A map</b> doesn’t help: nothing needs looking up.'], ['y', '<b>Walk once, turning each arrow.</b> prev / cur / next pointers. O(n) time, O(1) memory.'], ['m', '<b>Recursion</b> also works (reverse the rest, then fix one arrow) but uses O(n) stack space.']],
  plan: ['prev = null, cur = head.', 'Save <code>next = cur.next</code> so the rest isn’t lost.', 'Point <code>cur.next</code> back at prev.', 'Move both forward: prev = cur, cur = next. When cur is null, prev is the new head.'],
  check: ['Return prev, not cur (cur is null at the end).', 'Empty list returns null; one node returns itself.', 'Draw the three pointers before coding; most bugs are an arrow changed too early.'],
  h: 220,
  code: `
function reverseList(head) {
  let prev = null, cur = head;
  while (cur) {
    const next = cur.next;   // remember the rest
    cur.next = prev;         // turn this arrow around
    prev = cur;              // step forward
    cur = next;
  }
  return prev;
}`,
  frames(H) {
    const vals = [1, 2, 3, 4], n = vals.length, F = []; const nx = vals.map((_, i) => i + 1 < n ? i + 1 : 'R');
    const NL = { id: 'L', l: 'null', x: 40, y: 120 }, NR = { id: 'R', l: 'null', x: 40 + (n + 1) * 100, y: 120 };
    const pic = (prev, cur, next, turned) => H.g([NL, ...vals.map((v, i) => ({ id: i, l: v, x: 40 + (i + 1) * 100, y: 120, c: i === cur ? 'cur' : turned.includes(i) ? 'ok' : null, t: [i === prev ? 'prev' : '', i === cur ? 'cur' : ''].filter(Boolean).join(' '), s: i === next ? 'next' : undefined })), NR],
      vals.map((_, i) => ({ a: i, b: nx[i], dir: 1, c: turned.includes(i) ? 'ok' : null, curve: turned.includes(i) ? 30 : 0 })), { r: 22 });
    let prev = 'L', cur = 0;
    F.push({ cap: 'Every arrow points right. Goal: make every arrow point left. <code>prev</code> starts at null, <code>cur</code> at the head.', line: 2, vars: { prev: null, cur: vals[0] }, d: [pic(prev, cur, null, [])] });
    const turned = [];
    while (cur !== 'R') {
      const next = nx[cur];
      F.push({ cap: `Save <b>next</b> = ${next === 'R' ? 'null' : vals[next]} first. Without it, turning the arrow would lose the rest of the list.`, line: 4, vars: { prev: prev === 'L' ? null : vals[prev], cur: vals[cur], next: next === 'R' ? null : vals[next] }, d: [pic(prev, cur, next, turned)] });
      nx[cur] = prev; turned.push(cur);
      F.push({ cap: `Turn ${vals[cur]}’s arrow around to point at <b>${prev === 'L' ? 'null' : vals[prev]}</b>.`, line: 5, vars: { prev: prev === 'L' ? null : vals[prev], cur: vals[cur], next: next === 'R' ? null : vals[next] }, d: [pic(prev, cur, next, turned)] });
      prev = cur; cur = next;
    }
    F.push({ cap: `cur fell off the end. Every arrow now points left, and <b>prev = ${vals[prev]}</b> is the new head. O(n) time, O(1) memory.`, line: 9, vars: { prev: vals[prev], cur: null }, d: [pic(prev, null, null, turned)] });
    return F;
  }
},

'monotonic-stack': {
  pid: 'daily-temperatures',
  story: 'People stand in a queue, each looking ahead for the first person taller than them. When a tall person arrives, everyone shorter who is still waiting can stop looking: they’ve found their answer. Those still waiting always form a line of falling heights.',
  q: 'For each day in <code>temps</code>, return how many days until a warmer one (0 if never).',
  first: ['“<b>Next greater</b>” or “next smaller” element is the monotonic-stack signal.', 'Ask: who is still waiting for an answer? Keep exactly those on a stack.', 'Each day is pushed once and popped once, so the whole thing is O(n).'],
  ways: [['n', '<b>For each day, scan forward.</b> O(n²) in the worst case (a long cooling streak).'], ['n', '<b>Sort first.</b> Loses which day comes after which.'], ['n', '<b>A map of temperatures</b> doesn’t tell you which warmer day comes next.'], ['n', '<b>Two pointers</b> have no rule for which side to move.'], ['y', '<b>A stack of waiting days</b>, temperatures falling. A warmer day pops and answers everyone colder. O(n).']],
  plan: ['Keep a stack of day indices still waiting, coldest on top.', 'For each new day, while it is warmer than the day on top: pop that day and set its answer to the gap.', 'Push the new day; it is now waiting too.', 'Anything left on the stack at the end never warms up: its answer stays 0.'],
  check: ['Store indices, not temperatures, so you can compute the gap.', 'Strictly warmer: equal temperatures don’t count, so use <code>&lt;</code>.', 'Days left on the stack keep their default 0.'],
  h: 250,
  code: `
function dailyTemperatures(temps) {
  const ans = Array(temps.length).fill(0), stack = [];  // waiting days
  for (let i = 0; i < temps.length; i++) {
    while (stack.length && temps[stack[stack.length - 1]] < temps[i]) {
      const j = stack.pop();
      ans[j] = i - j;          // day j finally sees a warmer day
    }
    stack.push(i);
  }
  return ans;
}`,
  frames(H) {
    const t = [73, 74, 75, 71, 69, 72, 76, 73], n = t.length, ans = Array(n).fill(0), st = [], F = [];
    const pic = (i, pop) => [H.arr(t, { x: 70, y: 50, w: 54, hi: Object.assign(Object.fromEntries(st.map(j => [j, 'seen'])), i >= 0 ? { [i]: 'cur' } : {}, pop !== undefined ? { [pop]: 'ok' } : {}), top: i >= 0 ? { i } : {}, lab: 'temps' }),
      H.kv('stack (waiting days, top →)', st.map(j => [t[j], pop === j ? 'no' : null]), { x: 70, y: 150, dir: 'h', cw: 46 }), H.arr(ans, { x: 70, y: 210, w: 54, ix: false, lab: 'answer', hi: pop !== undefined ? { [pop]: 'ok' } : {} })];
    F.push({ cap: 'The stack holds days still waiting for a warmer day. Their temperatures always fall from bottom to top.', line: 2, vars: {}, d: pic(-1) });
    for (let i = 0; i < n; i++) {
      F.push({ cap: `Day ${i}: <b>${t[i]}°</b>.${st.length ? ` Is it warmer than the waiting day on top (${t[st[st.length - 1]]}°)?` : ' Nobody is waiting.'}`, line: [3, 4], vars: { i, 'temps[i]': t[i] }, d: pic(i) });
      while (st.length && t[st[st.length - 1]] < t[i]) { const j = st[st.length - 1]; ans[j] = i - j;
        F.push({ cap: `${t[i]}° > ${t[j]}°, so day ${j} has its answer: <b>${i} − ${j} = ${i - j}</b> days. Pop it.`, line: [5, 6], vars: { i, j, 'ans[j]': i - j }, d: pic(i, j) }); st.pop(); }
      st.push(i);
      F.push({ cap: `Push day ${i} (${t[i]}°). It waits for something warmer.`, line: 8, vars: { i }, d: pic(i) });
    }
    F.push({ cap: `Days still on the stack never warm up, so they keep 0. Every day was pushed and popped at most once: <b>O(n)</b>.`, line: 10, vars: { answer: ans }, d: pic(-1) });
    return F;
  }
},

'monotonic-deque': {
  pid: 'max-sliding-window',
  story: 'A cricket squad that changes every match: one player joins, the longest-serving leaves. You always want the strongest player as captain. When a stronger player joins, every weaker one who joined earlier can never be captain again (the newcomer is better and will stay longer), so drop them.',
  q: 'Return the maximum of every window of size <code>k</code> as it slides across <code>nums</code>.',
  first: ['“Max (or min) of every window” is the <b>monotonic deque</b> signal.', 'Ask: which numbers could still become the max later? Only those with no bigger number after them.', 'Keep those in a deque, biggest at the front. Remove from the front when they leave the window.'],
  ways: [['n', '<b>Take the max of each window.</b> O(n·k). Too slow when k is large.'], ['n', '<b>Sort each window.</b> Even worse: O(n·k log k).'], ['n', '<b>A map</b> doesn’t give the maximum.'], ['m', '<b>A sliding window</b> alone can’t update the max when the max leaves.'], ['y', '<b>A deque of candidates</b>, values falling. Each index enters and leaves once: O(n). (A heap also works in O(n log n).)']],
  plan: ['Keep a deque of indices whose values are falling.', 'Before adding i, pop from the back every value ≤ nums[i]: they can never be the max again.', 'If the front index has left the window, remove it.', 'Once the first window is full, the front is the max: record it.'],
  check: ['Store indices so you can tell when the front leaves the window.', 'Use ≤ when popping, so equal values don’t pile up.', 'Start recording only once i ≥ k − 1.'],
  h: 250,
  code: `
function maxSlidingWindow(nums, k) {
  const dq = [], out = [];            // indices, values falling
  for (let i = 0; i < nums.length; i++) {
    while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    if (dq[0] <= i - k) dq.shift();   // front left the window
    if (i >= k - 1) out.push(nums[dq[0]]);
  }
  return out;
}`,
  frames(H) {
    const a = [1, 3, -1, -3, 5, 3, 6, 7], k = 3, dq = [], out = [], F = [];
    const pic = (i, popped) => [H.arr(a, { x: 70, y: 50, w: 54, rng: i >= 0 ? [[Math.max(0, i - k + 1), i, 'win']] : [], hi: Object.assign(Object.fromEntries(dq.map(j => [j, 'seen'])), i >= 0 ? { [i]: 'cur' } : {}, dq.length && i >= k - 1 ? { [dq[0]]: 'ok' } : {}, popped !== undefined ? { [popped]: 'no' } : {}), top: i >= 0 ? { i } : {}, lab: 'nums' }),
      H.kv('deque (front → back)', dq.map((j, x) => [a[j], x === 0 && i >= k - 1 ? 'ok' : null]), { x: 70, y: 150, dir: 'h', cw: 46 }), H.kv('maxes', out.map(v => [v]), { x: 330, y: 150, dir: 'h', cw: 40 })];
    F.push({ cap: 'The deque holds candidates for the maximum, biggest at the front. Window size k = 3.', line: 2, vars: { k }, d: pic(-1) });
    for (let i = 0; i < a.length; i++) {
      while (dq.length && a[dq[dq.length - 1]] <= a[i]) { const j = dq[dq.length - 1];
        F.push({ cap: `<b>${a[i]}</b> arrives. ${a[j]} is not bigger and is older, so it can never be a max again. Pop it from the back.`, line: 4, vars: { i, 'nums[i]': a[i] }, d: pic(i, j) }); dq.pop(); }
      dq.push(i);
      let msg = `Push ${a[i]} on the back.`;
      if (dq[0] <= i - k) { msg += ` The front (${a[dq[0]]}) has left the window, so remove it.`; dq.shift(); }
      if (i >= k - 1) { out.push(a[dq[0]]); msg += ` The window’s max is the front: <b>${a[dq[0]]}</b>.`; }
      F.push({ cap: msg, line: i >= k - 1 ? [5, 6, 7] : [5, 6], vars: { i, 'nums[i]': a[i], out: out.slice() }, d: pic(i) });
    }
    F.push({ cap: `Maxes: <b>[${out.join(', ')}]</b>. Each index was added and removed at most once: O(n).`, line: 9, vars: { out }, d: pic(-1) });
    return F;
  }
},

'intervals': {
  pid: 'merge-intervals',
  story: 'A shared meeting room calendar full of overlapping bookings. To see when the room is really busy, sort the bookings by start time. Walk down the list: if the next booking starts before the current busy block ends, stretch the block; otherwise start a new block.',
  q: 'Merge all overlapping intervals and return the result sorted by start.',
  first: ['Start and end times, overlaps, merging, or “minimum rooms” mean <b>sort by start</b> first.', 'After sorting, an interval can only overlap the block just before it.', 'Ask: what exactly counts as overlapping? Here, touching ends ([1,4] and [4,5]) merge.'],
  ways: [['n', '<b>Compare every pair</b> and merge repeatedly: O(n²) or worse.'], ['y', '<b>Sort by start, then one pass.</b> Extend the last block or start a new one. O(n log n).'], ['n', '<b>A map</b> of times doesn’t capture ranges well.'], ['m', '<b>Pointers</b> help only after sorting, which is way 2.'], ['n', '<b>A heap</b> is for “how many at once” (meeting rooms II), not merging.']],
  plan: ['Sort intervals by start.', 'Walk through them, keeping the output list.', 'If the current interval starts at or before the last block’s end, extend that end (take the max).', 'Otherwise push it as a new block.'],
  check: ['Take the <b>max</b> of the ends: an interval can sit completely inside another.', 'Decide whether touching intervals merge (here they do: start ≤ end).', 'One interval returns as is.'],
  h: 270,
  code: `
function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [s, e] of intervals) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);  // overlap: stretch
    else out.push([s, e]);                                     // gap: new block
  }
  return out;
}`,
  frames(H) {
    const raw = [[8, 10], [1, 3], [15, 18], [2, 6], [9, 12]], F = [];
    const opts = { x: 90, x0: 0, x1: 18, sc: 28, rh: 26, step: 2 };
    F.push({ cap: 'Bookings in the order they were made. Overlaps are hard to see like this.', line: 1, vars: {}, d: [H.bars(raw.map(r => [r[0], r[1], 'def', `[${r}]`]), Object.assign({ y: 20 }, opts))] });
    const iv = raw.slice().sort((a, b) => a[0] - b[0]); const out = [];
    const pic = (cur, how) => [H.tx(90, 12, 'sorted by start', { m: 1, sz: 12 }), H.bars(iv.map((r, i) => [r[0], r[1], i === cur ? 'cur' : i < cur ? 'dim' : 'def', `[${r}]`]), Object.assign({ y: 20 }, opts)),
      H.tx(90, 186, 'merged', { m: 1, sz: 12 }), H.bars(out.map((r, i) => [r[0], r[1], i === out.length - 1 && how ? how : 'ok', `[${r}]`]), Object.assign({ y: 194, axis: false }, opts))];
    F.push({ cap: '<b>Sort by start.</b> Now any overlap can only be with the block just above.', line: 2, vars: {}, d: pic(-1) });
    iv.forEach(([s, e], i) => { const last = out[out.length - 1];
      if (last && s <= last[1]) { const old = last[1]; last[1] = Math.max(last[1], e); F.push({ cap: `[${s},${e}] starts at ${s} ≤ ${old}, the end of the last block. <b>Overlap:</b> stretch the block to end at ${last[1]}.`, line: [5, 6], vars: { s, e, last: last.slice() }, d: pic(i, 'cur') }); }
      else { out.push([s, e]); F.push({ cap: `[${s},${e}] ${last ? `starts at ${s} > ${last[1]}, after the last block ends. <b>Gap:</b>` : 'is the first one:'} start a new block.`, line: [5, 7], vars: { s, e }, d: pic(i, 'cur') }); } });
    F.push({ cap: `Merged into <b>${out.map(r => '[' + r + ']').join(', ')}</b>. Sorting costs O(n log n); the pass is O(n).`, line: 9, vars: { out }, d: pic(iv.length) });
    return F;
  }
},

'greedy': {
  pid: 'jump-game',
  story: 'Crossing a river on stepping stones. Each stone says how far you can leap from it. You don’t plan every route; you just keep track of the furthest stone you could possibly reach so far. If you ever stand at a stone beyond that, you’re stuck.',
  q: 'Each value is the maximum jump from that index. Can you reach the last index from the first?',
  first: ['“Can you reach” with jumps looks like DP, but ask: <b>is there one number that sums up everything so far?</b> Here, the furthest reachable index.', 'Greedy is safe when a local best choice can never hurt later. Reaching further never hurts.', 'If you can’t prove the greedy choice is safe, fall back to DP.'],
  ways: [['n', '<b>Try every jump path</b> (recursion): exponential.'], ['n', '<b>Sort first.</b> Positions matter, so sorting breaks it.'], ['m', '<b>DP: “can I reach i?”</b> for every i, checking earlier indices. Correct, O(n²).'], ['y', '<b>One pass keeping the furthest reach.</b> If i is beyond it, you’re stuck. O(n), O(1) memory.'], ['m', '<b>BFS over indices</b> works for “fewest jumps” (Jump Game II), but is more than needed here.']],
  plan: ['Keep <code>reach</code> = the furthest index reachable so far (start 0).', 'Walk i from left to right.', 'If i > reach, you can never get to i: return false.', 'Otherwise update reach = max(reach, i + nums[i]). If you finish the loop, return true.'],
  check: ['A 0 is only a problem if the furthest reach stops on it.', 'One element: you’re already at the end, return true.', 'You can stop early once reach ≥ last index.'],
  h: 220,
  code: `
function canJump(nums) {
  let reach = 0;                       // furthest index reachable so far
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false;       // stuck before i
    reach = Math.max(reach, i + nums[i]);
  }
  return true;
}`,
  frames(H) {
    const a = [2, 3, 1, 0, 2, 0, 1], F = []; let reach = 0;
    const pic = (i, c) => [H.arr(a, { x: 80, y: 90, w: 60, rng: [[0, Math.min(reach, a.length - 1), 'win']], hi: i >= 0 ? { [i]: c || 'cur' } : {}, top: i >= 0 ? { i } : {}, bot: { reach: Math.min(reach, a.length - 1) }, lab: 'nums' }), H.tx(80, 26, 'Shaded = every index you can reach so far', { m: 1, sz: 13 })];
    F.push({ cap: 'Start at index 0. So far, the furthest you can reach is index 0.', line: 2, vars: { reach }, d: pic(-1) });
    for (let i = 0; i < a.length; i++) {
      if (i > reach) { F.push({ cap: `Index ${i} is beyond the furthest reach (${reach}). <b>Stuck.</b>`, line: 4, vars: { i, reach }, d: pic(i, 'no') }); break; }
      const nr = Math.max(reach, i + a[i]);
      F.push({ cap: `From index ${i} you can jump up to ${a[i]}, reaching ${i + a[i]}. ${nr > reach ? `New furthest reach: <b>${nr}</b>.` : `That doesn’t beat ${reach}.`}${nr >= a.length - 1 ? ' That covers the last index, so the answer is <b>true</b>.' : ''}`, line: 5, vars: { i, 'nums[i]': a[i], reach: nr }, d: (reach = nr, pic(i, nr >= a.length - 1 ? 'ok' : 'cur')) });
      if (reach >= a.length - 1) break;
    }
    return F;
  }
},

'heaps': {
  pid: 'kth-largest',
  runnable: false,
  story: 'A talent show keeps only the best 3 acts on stage. The weakest of the three sits on the end. When a new act arrives, it replaces that weakest one only if it’s better. When the show ends, the act on the end is the 3rd best overall.',
  q: 'Return the k-th largest element in <code>nums</code> (counting duplicates).',
  first: ['“<b>Top K</b>”, “k-th largest”, “k closest” mean a <b>heap of size k</b>.', 'For the k largest, use a <b>min</b>-heap: its top is the weakest of the best, the one to replace.', 'Cost O(n log k), better than sorting when k is small.'],
  ways: [['n', '<b>Pick the maximum k times.</b> O(n·k).'], ['m', '<b>Sort, then index.</b> O(n log n). Fine in practice and worth saying first.'], ['n', '<b>A map</b> of counts doesn’t order anything (unless values are small: then counting sort).'], ['m', '<b>Quickselect</b> (partition around a pivot) is O(n) on average, O(n²) worst case.'], ['y', '<b>A min-heap of size k.</b> Push each value; if size > k, pop the smallest. The top is the answer. O(n log k).']],
  plan: ['Make an empty min-heap.', 'Push each number.', 'If the heap has more than k items, pop the smallest.', 'At the end the heap holds the k largest, and its top is the k-th largest.'],
  check: ['Min-heap for “largest”, max-heap for “smallest”: it’s the opposite of what you’d guess.', 'Duplicates count separately.', 'JavaScript has no built-in heap: be ready to write one (see the template).'],
  h: 260,
  code: `
function findKthLargest(nums, k) {
  const heap = new MinHeap();          // the MinHeap class from the template below
  for (const x of nums) {
    heap.push(x);
    if (heap.size() > k) heap.pop();   // drop the smallest of them
  }
  return heap.peek();                  // smallest of the k largest
}`,
  frames(H) {
    const a = [3, 2, 1, 5, 6, 4], k = 3, h = [], F = [];
    const tree = (hl, bad) => { const t = H.tree(h, { x: 340, w: 240, y: 70, dy: 62 }); return H.g(t.nodes.map(n => ({ id: n.id, l: n.v, x: n.x, y: n.y, c: n.id === 0 ? (bad ? 'no' : 'ok') : n.v === hl ? 'cur' : null, t: n.id === 0 ? 'top' : undefined })), t.edges.map(([x, y]) => ({ a: x, b: y }))); };
    const pic = (i, hl, bad) => [H.arr(a, { x: 60, y: 70, w: 44, hi: i >= 0 ? { [i]: 'cur' } : {}, lab: 'nums' }), H.tx(60, 20, 'k = 3: keep the 3 largest in a min-heap', { m: 1, sz: 13 }), tree(hl, bad)];
    F.push({ cap: 'A <b>min-heap</b>: the smallest value sits on top. We’ll keep at most 3 values in it.', line: 2, vars: { k }, d: pic(-1) });
    a.forEach((x, i) => { hpush(h, x);
      if (h.length > k) { F.push({ cap: `Push <b>${x}</b>. Now there are 4, one too many. The top (${h[0]}) is the smallest, so it can’t be in the top 3.`, line: [4, 5], vars: { x, size: h.length }, d: pic(i, x, true) }); const p = hpop(h);
        F.push({ cap: `Pop ${p}. The heap again holds the 3 largest seen so far.`, line: 5, vars: { x, size: h.length, top: h[0] }, d: pic(i) }); }
      else F.push({ cap: `Push <b>${x}</b>. The heap has ${h.length} of its 3 slots filled.`, line: 4, vars: { x, size: h.length, top: h[0] }, d: pic(i, x) }); });
    F.push({ cap: `The heap holds the 3 largest (${h.slice().sort((p, q) => q - p).join(', ')}). Its top, <b>${h[0]}</b>, is the 3rd largest. O(n log k).`, line: 7, vars: { answer: h[0] }, d: pic(-1) });
    return F;
  }
}
});
})();
