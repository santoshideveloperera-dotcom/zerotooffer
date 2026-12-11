/* Think-like-a-solver lessons, part 4: backtracking, DP, bits, Fenwick */
window.ZTHINK = window.ZTHINK || {};
(function () {
Object.assign(window.ZTHINK, {

'backtracking': {
  pid: 'subsets',
  story: 'Packing a lunch box from three items: a roti, an apple and a juice. For each item in turn you decide “take it” or “leave it”. Every way of deciding all three gives one possible lunch. Exploring every branch of those decisions, and undoing each choice before trying the other, lists every lunch exactly once.',
  q: 'Return every subset of <code>nums</code> (distinct values), in any order.',
  first: ['“<b>All</b> subsets / combinations / permutations / ways to place” means you must list every option: <b>backtracking</b>.', 'Draw the decision tree: at each step, what choices are there? Here: take or skip one number.', 'The output itself is 2ⁿ items, so exponential time is expected. n is small (≤ 10–20).'],
  ways: [['m', '<b>Count from 0 to 2ⁿ − 1 and read the bits</b> as take/skip. Works for subsets; doesn’t extend to permutations or pruning.'], ['n', '<b>Sort first</b> only matters when there are duplicates (Subsets II).'], ['n', '<b>A map</b> doesn’t generate anything.'], ['n', '<b>Pointers</b> can’t list exponentially many answers.'], ['y', '<b>Backtracking.</b> Choose, recurse, undo. Each leaf of the decision tree is one subset. O(n · 2ⁿ).']],
  plan: ['Keep the current choice in a list.', 'At index i, if every number is decided, record a copy.', 'Otherwise take nums[i]: push it, recurse on i + 1.', 'Then undo (pop) and skip it: recurse on i + 1 again.'],
  check: ['Push a <b>copy</b> (cur.slice()), not cur itself: cur keeps changing.', 'Undo every change you make before trying the next branch.', 'Duplicates in the input need sorting and skipping (Subsets II).'],
  h: 290,
  code: `
function subsets(nums) {
  const out = [], cur = [];
  const go = i => {
    if (i === nums.length) { out.push(cur.slice()); return; }   // all decided: record
    cur.push(nums[i]); go(i + 1);      // choice 1: take nums[i]
    cur.pop();          go(i + 1);      // choice 2: undo, then skip it
  };
  go(0);
  return out;
}`,
  frames(H) {
    const nums = [1, 2, 3], F = [], out = [], nodes = [], edges = []; let leaf = 0;
    // build the full decision tree with positions
    const build = (i, cur, id, depth) => { const me = { id, cur: cur.slice(), d: depth };
      if (i === nums.length) { me.x = 40 + (leaf++) * 74; nodes.push(me); return me; }
      const a = build(i + 1, [...cur, nums[i]], id + 'T', depth + 1), b = build(i + 1, cur, id + 'S', depth + 1);
      me.x = (a.x + b.x) / 2; nodes.push(me); edges.push({ a: id, b: a.id, l: '+' + nums[i] }, { a: id, b: b.id, l: '−' }); return me; };
    build(0, [], 'r', 0);
    const lbl = c => c.length ? c.join('') : '∅';
    const seen = new Set();
    const pic = (curId, rec) => [H.g(nodes.filter(n => seen.has(n.id)).map(n => ({ id: n.id, l: lbl(n.cur), x: n.x, y: 30 + n.d * 68, c: n.id === curId ? (rec ? 'ok' : 'cur') : n.d === 3 ? 'ok' : 'seen' })),
      edges.filter(e => seen.has(e.b)).map(e => Object.assign({}, e, { c: e.b === curId ? 'cur' : null })), { r: 20 }), H.kv('recorded', out.map(s => [lbl(s), 'ok']), { x: 40, y: 300, dir: 'h', cw: 52 })];
    const go = (i, id, cur) => { seen.add(id);
      if (i === nums.length) { out.push(cur.slice()); F.push({ cap: `All 3 numbers decided: record <b>{${cur.join(', ') || ' '}}</b>. Then go back up and try the other choice.`, line: 4, vars: { i, cur: cur.slice(), found: out.length }, d: pic(id, true) }); return; }
      F.push({ cap: i === 0 ? 'Start with nothing chosen. At each level we decide one number: <b>take it (+)</b> or <b>skip it (−)</b>.' : `Current choice ${cur.length ? '{' + cur.join(', ') + '}' : '∅ (nothing taken)'}. Next decide on <b>${nums[i]}</b>.`, line: i === 0 ? 8 : [3, 5], vars: { i, cur: cur.slice() }, d: pic(id) });
      go(i + 1, id + 'T', [...cur, nums[i]]); go(i + 1, id + 'S', cur); };
    go(0, 'r', []);
    F.push({ cap: `8 = 2³ subsets, one per leaf. Every branch was explored once: O(n · 2ⁿ).`, line: 10, vars: { found: out.length }, d: pic() });
    return F;
  }
},

'dp': {
  pid: 'coin-change',
  story: 'A shopkeeper giving ₹6 change with ₹1, ₹3 and ₹4 coins. The habit “biggest coin first” gives 4 + 1 + 1, three coins, but 3 + 3 is only two. So instead she works it out from small amounts up: the best for ₹1, then ₹2, and so on. Each answer reuses earlier ones, so nothing is worked out twice.',
  q: 'Return the fewest coins from <code>coins</code> (unlimited of each) that make <code>amount</code>, or −1.',
  first: ['“<b>Fewest / most / number of ways</b>” over choices that repeat is DP. Check greedy first, and look for a counterexample (4 + 1 + 1 vs 3 + 3).', 'Define the state in one sentence: <b>dp[a] = fewest coins that make a</b>.', 'Transition: the last coin is some c, so dp[a] = 1 + min over c of dp[a − c]. Base case: dp[0] = 0.'],
  ways: [['n', '<b>Try every combination</b> by recursion: exponential, because the same amounts are solved again and again.'], ['n', '<b>Sort the coins and take the biggest first</b> (greedy): fast but wrong here (3 coins instead of 2).'], ['m', '<b>Recursion + a memo map</b> (top-down DP) is the same idea and also correct.'], ['n', '<b>Pointers or binary search</b> don’t fit.'], ['y', '<b>Bottom-up DP table.</b> Fill dp[0..amount] in order. O(amount × coins) time, O(amount) memory.']],
  plan: ['dp[0] = 0; every other dp[a] starts at ∞ (not possible yet).', 'For each amount a from 1 up, try each coin c ≤ a.', 'Using c last costs dp[a − c] + 1; keep the smallest.', 'The answer is dp[amount], or −1 if it’s still ∞.'],
  check: ['Use ∞ for “impossible” so min() works, and convert to −1 at the end.', 'amount = 0 needs 0 coins.', 'Say why greedy fails before writing DP: interviewers look for that.'],
  h: 230,
  code: `
function coinChange(coins, amount) {
  const dp = Array(amount + 1).fill(Infinity);   // dp[a] = fewest coins for a
  dp[0] = 0;
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);   // use coin c last
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
  frames(H) {
    const coins = [1, 3, 4], amount = 6, dp = Array(amount + 1).fill(Infinity), F = []; dp[0] = 0;
    const pic = (a, from, note) => [H.arr(dp, { x: 70, y: 90, w: 60, hi: Object.assign({}, a >= 0 ? { [a]: 'cur' } : {}, from !== undefined ? { [from]: 'ok' } : {}), top: a >= 0 ? { a } : {}, lab: 'dp' }), H.tx(70, 24, 'coins = [1, 3, 4]   amount = 6', { sz: 15 }), note ? H.tx(70, 180, note, { c: 'hot', sz: 13 }) : null];
    F.push({ cap: 'Greedy would give 6 = 4 + 1 + 1 (3 coins). Let’s see if DP finds better. dp[a] = fewest coins for amount a; dp[0] = 0.', line: [2, 3], vars: {}, d: pic(-1) });
    for (let a = 1; a <= amount; a++) { const tries = [];
      let best = Infinity, from;
      for (const c of coins) if (c <= a) { const v = dp[a - c] + 1; tries.push(`${c}: dp[${a - c}]+1 = ${v}`); if (v < best) { best = v; from = a - c; } }
      dp[a] = best;
      F.push({ cap: `Amount <b>${a}</b>. Try each coin as the last one: ${tries.join(' · ')}. Best: <b>${best}</b>.`, line: [4, 5, 6], vars: { a, 'dp[a]': best }, d: pic(a, from, `best: one coin of ${a - from} on top of the best way to make ${from}`) }); }
    F.push({ cap: `dp[6] = <b>2</b> (3 + 3), beating greedy’s 3 coins. Each amount was solved once: O(amount × coins).`, line: 7, vars: { answer: dp[amount] }, d: pic(amount, 3) });
    return F;
  }
},

'bits': {
  pid: 'single-number',
  story: 'A panel of light switches, one per bit. Every number flips the switches where it has a 1. Flip a switch twice and it’s back off. If every number shows up twice except one, all the paired flips cancel out, and the switches left on spell the odd one out.',
  q: 'Every value in <code>nums</code> appears twice except one. Return it in O(n) time and O(1) memory.',
  first: ['“Appears twice”, “pairs cancel”, “O(1) extra memory” with integers points to <b>XOR</b>.', 'Remember the rules: a ^ a = 0, a ^ 0 = a, and order doesn’t matter.', 'Other bit signals: powers of two (n & (n − 1)), subsets as bitmasks, counting 1 bits.'],
  ways: [['n', '<b>Count each value by scanning the array.</b> O(n²).'], ['m', '<b>Sort, then look for the value without a twin.</b> O(n log n).'], ['m', '<b>A map of counts</b> (or a set you add/remove from). O(n) time but O(n) memory.'], ['n', '<b>Pointers</b> have nothing to compare.'], ['y', '<b>XOR everything.</b> Pairs cancel to 0, leaving the single number. O(n) time, O(1) memory.']],
  plan: ['Start with x = 0.', 'XOR every number into x.', 'Each pair cancels itself out, whatever the order.', 'What’s left in x is the number without a pair.'],
  check: ['Works for negative numbers too (two’s complement bits cancel the same way).', 'Only works when every other value appears an even number of times.', 'For “appears three times” (Single Number II), count bits mod 3 instead.'],
  h: 260,
  code: `
function singleNumber(nums) {
  let x = 0;
  for (const n of nums) x ^= n;   // pairs cancel: a ^ a = 0
  return x;
}`,
  frames(H) {
    const nums = [4, 1, 2, 1, 2], F = [], bits = v => [4, 2, 1].map(b => (v & b) ? 1 : 0); let x = 0;
    const pic = (k) => { const rows = nums.slice(0, k + 1).map(bits), lab = nums.slice(0, k + 1).map(String);
      return [H.grid([...rows, bits(x)], [...rows.map((r, i) => r.map(b => i === k ? (b ? 'cur' : 'def') : b ? 'seen' : 'dim')), bits(x).map(b => b ? 'ok' : 'dim')], { x: 140, y: 40, cw: 36, cl: ['4', '2', '1'], rl: [...lab, 'x = ' + x] }), H.tx(300, 60, 'bits: 4s 2s 1s', { m: 1, sz: 12 })]; };
    F.push({ cap: 'Write each number in binary. x starts at 0: every switch off.', line: 2, vars: { x }, d: [H.grid([bits(0)], [bits(0).map(() => 'dim')], { x: 140, y: 40, cw: 36, cl: ['4', '2', '1'], rl: ['x = 0'] })] });
    nums.forEach((n, k) => { const before = x; x ^= n;
      F.push({ cap: `x ^= <b>${n}</b> (${bits(n).join('')}): flip the switches where ${n} has a 1. ${before} ^ ${n} = <b>${x}</b>.${nums.indexOf(n) < k ? ` ${n} appeared before, so its switches are flipped back.` : ''}`, line: 3, vars: { n, x }, d: pic(k) }); });
    F.push({ cap: `Every pair cancelled. The only switches still on spell <b>${x}</b>, the single number. O(n) time, O(1) memory.`, line: 4, vars: { answer: x }, d: pic(nums.length - 1) });
    return F;
  }
},

'fenwick': {
  pid: null,
  runnable: false,
  story: 'A cricket scoreboard with subtotals for some blocks of overs and an innings total. Correct one ball and only the few subtotals that include that over change. To get runs in overs 1–7 you add three subtotals instead of 7 overs. Each box covers a block whose size is a power of two.',
  q: 'Range Sum Query – Mutable: support <code>update(i, value)</code> and <code>sumRange(l, r)</code> on an array, both fast.',
  first: ['Range sums <b>with updates</b> in between: plain prefix sums break (one update changes O(n) prefixes).', 'Think of boxes that each store the sum of a block; a query adds a few boxes, an update fixes a few boxes.', 'Fenwick tree: box i covers the last lowbit(i) items ending at i. Both operations touch O(log n) boxes.'],
  ways: [['n', '<b>Sum the range each time.</b> O(1) update, O(n) query.'], ['n', '<b>Sort</b> breaks positions.'], ['m', '<b>Prefix sums.</b> O(1) query, but an update rewrites O(n) prefixes.'], ['n', '<b>Pointers</b> don’t help with arbitrary ranges.'], ['y', '<b>Fenwick tree</b> (or segment tree). O(log n) for both. Use a segment tree for min/max or range updates.']],
  plan: ['Store t[1..n]; t[i] = sum of the lowbit(i) items ending at i (lowbit(i) = i & −i).', 'sum(i): add t[i], then jump i −= lowbit(i), until 0.', 'add(i, d): add d to t[i], then jump i += lowbit(i), while i ≤ n.', 'range(l, r) = sum(r) − sum(l − 1).'],
  check: ['Fenwick trees are 1-indexed: shift input indices by +1.', 'update(i, value) sets a value: add (value − old) and remember the old values.', 'For min/max queries use a segment tree instead.'],
  h: 300,
  code: `
class Fenwick {                        // 1-indexed
  constructor(n) { this.t = Array(n + 1).fill(0); }
  add(i, d) { for (; i < this.t.length; i += i & -i) this.t[i] += d; }
  sum(i) { let s = 0; for (; i > 0; i -= i & -i) s += this.t[i]; return s; }
  range(l, r) { return this.sum(r) - this.sum(l - 1); }
}`,
  frames(H) {
    const a = [3, 2, -1, 6, 5, 4, -3, 3], n = 8, t = Array(n + 1).fill(0), F = [];
    for (let i = 1; i <= n; i++) for (let j = i; j <= n; j += j & -j) t[j] += a[i - 1];
    const low = i => i & -i;
    const pic = (hl, c, note) => [H.arr(a, { x: 90, y: 20, w: 50, lab: 'a', ix: false }), ...a.map((_, i) => H.tx(90 + i * 50 + 25, 72, i + 1, { a: 'middle', sz: 11, m: 1 })),
      H.bars([1, 2, 3, 4, 5, 6, 7, 8].map(i => [i - low(i) + 0.5, i + 0.5, hl.includes(i) ? (c || 'cur') : 'def', `t[${i}]=${t[i]}`]), { x: 90, y: 90, x0: 0.5, x1: 8.5, sc: 50, rh: 24, axis: false }), note ? H.tx(90, 300, note, { c: 'hot', sz: 13 }) : null];
    F.push({ cap: 'Each box t[i] stores the sum of a block that ends at position i. Its length is the lowest set bit of i: 1, 2, 1, 4, 1, 2, 1, 8.', line: 1, vars: {}, d: pic([]) });
    let i = 7, s = 0; const used = [];
    while (i > 0) { used.push(i); s += t[i]; F.push({ cap: `sum(7): take <b>t[${i}]</b> = ${t[i]} (positions ${i - low(i) + 1}–${i}). Running total ${s}. Jump back by ${low(i)}.`, line: 4, vars: { i, s }, d: pic(used.slice(), 'ok') }); i -= low(i); }
    F.push({ cap: `sum(7) = <b>${s}</b> from just ${used.length} boxes instead of 7 numbers.`, line: 4, vars: { 'sum(7)': s }, d: pic(used, 'ok') });
    const d = 2; a[2] += d; i = 3; const upd = [];
    while (i <= n) { upd.push(i); t[i] += d; F.push({ cap: `add(3, +2): every box that covers position 3 changes. Fix <b>t[${i}]</b>, then jump forward by ${low(i)}.`, line: 3, vars: { i, d }, d: pic(upd.slice(), 'hot') }); i += low(i); }
    F.push({ cap: `Only ${upd.length} boxes changed (t[3], t[4], t[8]). Both operations are O(log n).`, line: 3, vars: {}, d: pic(upd, 'hot') });
    return F;
  }
}
});
})();
