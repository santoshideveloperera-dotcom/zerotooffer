/* Think-like-a-solver lessons, part 1: arrays and strings */
window.ZTHINK = window.ZTHINK || {};
Object.assign(window.ZTHINK, {

'hash-map': {
  pid: 'two-sum',
  story: 'A cashier has a ₹9 gift voucher and wants two items that use it up exactly. She doesn’t compare every pair of items. She keeps a notebook of prices she has already seen, and for each new item she asks one question: “Is 9 − this price already in my notebook?”',
  q: 'Given <code>nums</code> and <code>target</code>, return the indices of two numbers that add up to <code>target</code>.',
  first: ['“A pair that adds up to a target” means each number has exactly one partner: <b>target − x</b>.', 'So the real question is “have I already seen that partner?” A “seen before?” question points to a <b>hash map</b> or set.', 'n can be 10⁴ or more, so comparing every pair (n²) is the slow version. Aim for one pass, O(n).'],
  ways: [['n', '<b>Check every pair.</b> Two loops, O(n²) time. It works and is worth saying out loud first, but it is too slow for big inputs.'], ['m', '<b>Sort, then two pointers.</b> O(n log n). It finds the values, but sorting moves them, so you must sort (value, index) pairs to give back indices.'], ['y', '<b>Map value → index.</b> For each x, look up target − x in O(1). One pass: O(n) time, O(n) memory. This is the answer.'], ['n', '<b>Two pointers or binary search</b> need sorted input. This input isn’t sorted, so this is really way 2.'], ['n', '<b>No structure needed.</b> There is no nesting, ordering or “best so far” here, so no stack, heap, graph or DP.']],
  plan: ['Make an empty map from value to index.', 'Walk the array once. For each x, work out <code>need = target − x</code>.', 'If <code>need</code> is in the map, return its index and the current index.', 'Otherwise store x → i. Store it after the check so a number never pairs with itself.'],
  check: ['A repeated value, like [3,3] with target 6: checking before storing handles it.', 'Negatives and zero need no special case.', 'If they ask for the values, or for all pairs, the plan changes, so ask first.'],
  h: 230,
  code: `
function twoSum(nums, target) {
  const seen = new Map();             // value → index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
}`,
  frames(H) {
    const nums = [3, 8, 5, 2, 7], target = 9, F = [], seen = new Map();
    const rows = (hit) => [...seen].map(([v, i]) => [v, i, v === hit ? 'ok' : null]);
    const pic = (hi, top, hit) => [H.arr(nums, { x: 50, y: 90, hi, top, lab: 'nums' }), H.kv('seen (value → index)', rows(hit), { x: 330, y: 60, w: 150 }), H.tx(50, 30, 'target = 9', { c: 'hot', sz: 16 })];
    F.push({ cap: 'Start with an empty notebook: a map from <b>value</b> to <b>index</b>.', line: 2, vars: { target }, d: pic({}, {}) });
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i];
      F.push({ cap: `Look at <code>${nums[i]}</code>. Its partner would be <b>9 − ${nums[i]} = ${need}</b>.`, line: 4, vars: { i, 'nums[i]': nums[i], need }, d: pic({ [i]: 'cur' }, { i }) });
      if (seen.has(need)) {
        const j = seen.get(need);
        F.push({ cap: `<b>${need}</b> is in the notebook at index ${j}. Found it: <code>[${j}, ${i}]</code>, in one pass.`, line: 5, vars: { i, need, answer: [j, i] }, d: pic({ [i]: 'ok', [j]: 'ok' }, { i }, need) });
        break;
      }
      F.push({ cap: `Is ${need} in the notebook? <b>No.</b> So write down <code>${nums[i]} → ${i}</code> for later numbers to find.`, line: [5, 6], vars: { i, need }, d: (seen.set(nums[i], i), pic({ [i]: 'seen' }, { i })) });
    }
    return F;
  }
},

'two-pointers': {
  pid: 'two-sum-sorted',
  story: 'Two friends search a shelf of books sorted by price for two that cost exactly ₹10 together. One starts at the cheapest end, the other at the most expensive. Too expensive? The friend at the pricey end steps down. Too cheap? The friend at the cheap end steps up. Every step rules out a whole book.',
  q: 'The array is sorted. Return the 1-based positions of two numbers that add up to <code>target</code>, using O(1) extra memory.',
  first: ['The word <b>sorted</b> is the biggest clue. Sorted plus “pair” or “triplet” almost always means <b>two pointers</b>.', 'Ask: if the sum is too big, which move makes it smaller for sure? Moving the right pointer left.', 'O(1) extra memory rules out the hash map you would normally use.'],
  ways: [['n', '<b>Check every pair.</b> O(n²). Ignores that the input is sorted.'], ['n', '<b>Sort first.</b> It’s already sorted, so this way is done for you. Use that.'], ['m', '<b>Hash map of seen values.</b> O(n) time, but O(n) memory, which the question forbids.'], ['y', '<b>Two pointers from both ends.</b> Each step moves one pointer and throws away one number for good. O(n) time, O(1) memory.'], ['n', '<b>No structure needed.</b> No nesting or “best so far” here.']],
  plan: ['Put <code>l</code> at the start and <code>r</code> at the end.', 'Add the two values.', 'Equal to the target: return the positions (+1, since they want 1-based).', 'Too small: move <code>l</code> right to get a bigger number. Too big: move <code>r</code> left.'],
  check: ['1-based vs 0-based positions: read the question carefully.', 'Negative numbers still work because the order is still sorted.', 'The loop runs while l < r, so an element is never used twice.'],
  h: 220,
  code: `
function twoSumSorted(numbers, target) {
  let l = 0, r = numbers.length - 1;
  while (l < r) {
    const sum = numbers[l] + numbers[r];
    if (sum === target) return [l + 1, r + 1];
    if (sum < target) l++;     // too small: need a bigger number
    else r--;                  // too big: need a smaller number
  }
}`,
  frames(H) {
    const a = [1, 3, 4, 6, 8, 11], t = 10, F = []; let l = 0, r = a.length - 1;
    const dimmed = () => { const o = {}; a.forEach((_, i) => { if (i < l || i > r) o[i] = 'dim'; }); return o; };
    const pic = (extra) => [H.arr(a, { x: 110, y: 90, w: 60, hi: Object.assign(dimmed(), extra), top: { l, r }, lab: 'numbers' }), H.tx(110, 30, 'target = 10', { c: 'hot', sz: 16 })];
    F.push({ cap: 'One pointer at each end. The array is sorted, so the left value is the smallest and the right value is the biggest.', line: 2, vars: { l, r }, d: pic({ [l]: 'cur', [r]: 'cur' }) });
    while (l < r) {
      const s = a[l] + a[r];
      if (s === t) { F.push({ cap: `${a[l]} + ${a[r]} = <b>10</b>. Found: positions <code>[${l + 1}, ${r + 1}]</code>. Grey numbers were ruled out without checking pairs.`, line: 5, vars: { l, r, sum: s }, d: pic({ [l]: 'ok', [r]: 'ok' }) }); break; }
      if (s < t) { F.push({ cap: `${a[l]} + ${a[r]} = ${s}, <b>too small</b>. ${a[l]} can’t work with anything, because ${a[r]} is already the biggest partner. Move <code>l</code> right.`, line: [4, 6], vars: { l, r, sum: s }, d: pic({ [l]: 'no', [r]: 'cur' }) }); l++; }
      else { F.push({ cap: `${a[l]} + ${a[r]} = ${s}, <b>too big</b>. ${a[r]} can’t work with anything, because ${a[l]} is already the smallest partner. Move <code>r</code> left.`, line: [4, 7], vars: { l, r, sum: s }, d: pic({ [l]: 'cur', [r]: 'no' }) }); r--; }
    }
    return F;
  }
},

'sliding-window': {
  pid: 'longest-substring',
  story: 'A caterpillar crawls along a branch eating leaves, but it gets sick if it eats the same kind of leaf twice in its body. Its head keeps moving forward. When the head reaches a leaf kind already inside, the tail jumps forward past the old one. The longest the caterpillar ever gets is the answer.',
  q: 'Return the length of the longest substring of <code>s</code> with no repeated characters.',
  first: ['<b>Contiguous</b> (substring or subarray) plus <b>longest / shortest / at most K</b> is the sliding-window signal.', 'Ask: what makes the window invalid, and how do I fix it by moving only the left edge?', 'Here “invalid” means a repeated character. Remember where each character was last seen.'],
  ways: [['n', '<b>Check every substring.</b> O(n²) substrings, each checked for repeats: O(n³) or O(n²). Too slow.'], ['n', '<b>Sort first.</b> Sorting destroys the order, and a substring depends on order.'], ['m', '<b>Remember the last position of each character.</b> Needed, but on its own it doesn’t say which substring to look at.'], ['y', '<b>Sliding window + that map.</b> Grow the right edge; when a repeat appears, jump the left edge past its last position. Each character is visited once: O(n).'], ['n', '<b>DP or recursion</b> is overkill: the window already carries all the state.']],
  plan: ['Keep <code>left</code> = start of the window and a map from character to its last index.', 'Move <code>right</code> one step at a time.', 'If <code>s[right]</code> was seen inside the window, move <code>left</code> to one past that spot.', 'Record the new position of the character and update the best length.'],
  check: ['A repeat seen before the window started must not move left backwards: check <code>last ≥ left</code>.', 'Empty string returns 0.', 'Spaces and symbols count as characters too.'],
  h: 240,
  code: `
function lengthOfLongestSubstring(s) {
  const last = new Map();             // char → last index
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  frames(H) {
    const s = 'pwwkew'.split(''), F = [], last = new Map(); let left = 0, best = 0;
    const pic = (right, hi, rep) => [H.arr(s, { x: 40, y: 100, w: 56, hi, top: { left, right }, rng: [[left, right, 'win']], lab: 's' }), H.kv('last seen', [...last].map(([c, i]) => [c, i, c === rep ? 'no' : null]), { x: 400, y: 70, w: 110 }), H.tx(40, 30, 'best = ' + best, { c: 'ok', sz: 16 })];
    F.push({ cap: 'The window is the part between <code>left</code> and <code>right</code>. It must never hold a repeated letter.', line: 3, vars: { left, best }, d: pic(-5, {}) });
    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      if (last.has(ch) && last.get(ch) >= left) {
        const j = last.get(ch);
        F.push({ cap: `Add <code>${ch}</code>, but <b>${ch}</b> is already in the window at ${j}. The window is now invalid.`, line: [5, 6], vars: { left, right, ch }, d: pic(right, { [right]: 'no', [j]: 'no' }, ch) });
        left = j + 1;
        F.push({ cap: `Jump <code>left</code> to ${left}, just past the old <b>${ch}</b>. No need to step one by one.`, line: 6, vars: { left, right, ch }, d: pic(right, { [right]: 'cur' }) });
      }
      last.set(ch, right);
      const len = right - left + 1, improved = len > best; best = Math.max(best, len);
      F.push({ cap: `Window “${s.slice(left, right + 1).join('')}” has length ${len}. ${improved ? '<b>New best.</b>' : 'Not longer than the best.'}`, line: [7, 8], vars: { left, right, ch, best }, d: pic(right, { [right]: 'cur' }) });
    }
    F.push({ cap: `Done in one pass. The longest substring without repeats has length <b>${best}</b> (“wke”).`, line: 10, vars: { best }, d: pic(-5, {}) });
    return F;
  }
},

'prefix-sum': {
  pid: 'subarray-sum-k',
  story: 'A car’s odometer. To know the distance between two towns you don’t re-drive the road; you subtract the two readings. To count trips of exactly 3 km, at each reading ask: “How many earlier readings were exactly 3 less than now?”',
  q: 'Count the contiguous subarrays of <code>nums</code> that add up to exactly <code>k</code>. Values can be negative.',
  first: ['“Subarray sum equals k” with <b>negatives allowed</b>: a sliding window breaks, because adding a number can make the sum smaller.', 'Sum of nums[i..j] = prefix[j] − prefix[i−1]. So a subarray ending here works if an earlier prefix equals <b>current − k</b>.', 'Counting “earlier prefixes equal to X” is a hash-map count.'],
  ways: [['n', '<b>Every start and end.</b> O(n²) with a running sum. Fine for small n, too slow for 2×10⁴+.'], ['n', '<b>Sort first.</b> Subarrays depend on order, so sorting breaks them.'], ['y', '<b>Prefix sums + a count map.</b> Running sum, and look up how many earlier prefixes equal sum − k. O(n).'], ['n', '<b>Sliding window.</b> Only works when all values are positive. Negatives break the “shrink when too big” rule.'], ['n', '<b>DP or a stack</b> doesn’t fit: the prefix trick already answers it.']],
  plan: ['Keep a map: prefix sum → how many times it has appeared. Start with {0: 1} for the empty prefix.', 'Add each number to a running sum.', 'Add <code>count[sum − k]</code> to the answer: each of those earlier prefixes starts a subarray that ends here with sum k.', 'Then record the current sum in the map.'],
  check: ['Forgetting {0: 1} misses subarrays that start at index 0.', 'Update the map after the lookup, or a zero-length subarray gets counted when k = 0.', 'Zeros and negatives are why a window doesn’t work here.'],
  h: 250,
  code: `
function subarraySum(nums, k) {
  const count = new Map([[0, 1]]);    // prefix sum → times seen
  let sum = 0, total = 0;
  for (const x of nums) {
    sum += x;
    total += count.get(sum - k) || 0;
    count.set(sum, (count.get(sum) || 0) + 1);
  }
  return total;
}`,
  frames(H) {
    const nums = [1, 2, 3, -2, 2], k = 3, F = [], count = new Map([[0, 1]]); let sum = 0, total = 0;
    const pre = [0]; nums.forEach(x => pre.push(pre[pre.length - 1] + x));
    const pic = (i, hit, rng) => [H.arr(nums, { x: 70, y: 60, w: 52, hi: i >= 0 ? { [i]: 'cur' } : {}, rng: rng ? [rng] : [], lab: 'nums' }), H.arr(pre.slice(0, i + 2), { x: 44, y: 160, w: 52, ix: false, lab: 'prefix', hi: Object.fromEntries(pre.slice(0, i + 2).map((p, j) => [j, j === i + 1 ? 'cur' : p === hit ? 'ok' : null])) }),
      H.kv('count (sum → times)', [...count].map(([s, c]) => [s, c, s === hit ? 'ok' : null]), { x: 370, y: 50, w: 140 }), H.tx(70, 22, 'k = 3   total = ' + total, { c: 'hot', sz: 15 })];
    F.push({ cap: 'Start the count map with <code>0 → 1</code>: the empty prefix, so subarrays starting at index 0 are counted.', line: 2, vars: { sum, total }, d: pic(-1) });
    nums.forEach((x, i) => {
      sum += x; const need = sum - k, c = count.get(need) || 0;
      let rng = null; if (c) { const st = pre.indexOf(need); rng = [st, i, 'ok']; }
      F.push({ cap: `Running sum = <b>${sum}</b>. A subarray ending here sums to 3 if some earlier prefix was <b>${sum} − 3 = ${need}</b>. ${c ? `Seen ${c} time${c > 1 ? 's' : ''}, so add ${c}.` : 'Never seen, so add 0.'}`, line: [5, 6], vars: { x, sum, need, total: total + c }, d: (total += c, pic(i, c ? need : null, rng)) });
      count.set(sum, (count.get(sum) || 0) + 1);
      F.push({ cap: `Record prefix ${sum} in the map for later positions.`, line: 7, vars: { x, sum, total }, d: pic(i) });
    });
    F.push({ cap: `<b>${total}</b> subarrays sum to 3: [1,2], [3], [2,3,−2] and [3,−2,2]. One pass, O(n).`, line: 9, vars: { total }, d: pic(-1) });
    return F;
  }
},

'binary-search': {
  pid: 'koko-bananas',
  story: 'You’re setting the speed of a conveyor belt so a factory finishes its orders before the 8-hour shift ends. Too slow and you miss the deadline; faster always works. So try the middle speed. If it’s fast enough, every faster speed is too, so look lower; if not, look higher.',
  q: 'Koko eats up to k bananas an hour, from one pile at a time. Return the smallest k that finishes all <code>piles</code> within <code>h</code> hours.',
  first: ['“<b>Smallest value such that</b> something works” is binary search on the answer.', 'Check the yes/no question is <b>monotonic</b>: if speed k works, every speed above k works too.', 'Find the range: at least 1, at most the biggest pile (then every pile takes one hour).'],
  ways: [['n', '<b>Try every speed</b> from 1 upward. Up to 10⁹ speeds × n piles. Far too slow.'], ['n', '<b>Sort the piles.</b> Doesn’t change the hours needed at a given speed.'], ['n', '<b>A map</b> doesn’t help: nothing repeats.'], ['y', '<b>Binary search the speed.</b> Each guess costs O(n) to check, and halves the range: O(n log max).'], ['n', '<b>A heap or DP</b> has nothing to optimise step by step here.']],
  plan: ['Set <code>lo = 1</code> and <code>hi = max(piles)</code>.', 'Take the middle speed and count the hours: sum of ceil(pile / speed).', 'Fast enough? Keep it as a candidate and search lower: <code>hi = mid</code>.', 'Too slow? Search higher: <code>lo = mid + 1</code>. Stop when lo = hi.'],
  check: ['Use <code>hi = mid</code> (not mid − 1) when mid itself might be the answer.', 'Use integer ceiling for hours per pile.', 'Make sure the loop always shrinks the range, or it runs forever.'],
  h: 240,
  code: `
function minEatingSpeed(piles, h) {
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const hours = piles.reduce((t, p) => t + Math.ceil(p / mid), 0);
    if (hours <= h) hi = mid;   // fast enough: try slower
    else lo = mid + 1;          // too slow: go faster
  }
  return lo;
}`,
  frames(H) {
    const piles = [3, 6, 7, 11], h = 8, F = [], speeds = Array.from({ length: 11 }, (_, i) => i + 1); let lo = 1, hi = 11;
    const pic = (mid, verdict) => { const hi_ = {}; speeds.forEach((s, i) => { if (s < lo || s > hi) hi_[i] = 'dim'; }); if (mid) hi_[mid - 1] = verdict || 'cur';
      return [H.arr(speeds, { x: 50, y: 120, w: 42, hi: hi_, top: Object.assign({ lo: lo - 1, hi: hi - 1 }, mid ? { mid: mid - 1 } : {}), lab: 'speed', ix: false }), H.tx(50, 30, 'piles = [3, 6, 7, 11]   h = 8 hours', { sz: 15 })]; };
    F.push({ cap: 'Possible speeds run from <b>1</b> to <b>11</b> (the biggest pile). Faster always works if slower works, so binary search applies.', line: 2, vars: { lo, hi }, d: pic(0) });
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2), hours = piles.reduce((t, p) => t + Math.ceil(p / mid), 0);
      const parts = piles.map(p => Math.ceil(p / mid)).join(' + ');
      if (hours <= h) { F.push({ cap: `Try speed <b>${mid}</b>: ${parts} = ${hours} hours ≤ 8. <b>Fast enough</b>, so everything above ${mid} works too. Search lower, keeping ${mid}.`, line: [4, 5, 6], vars: { lo, hi, mid, hours }, d: pic(mid, 'ok') }); hi = mid; }
      else { F.push({ cap: `Try speed <b>${mid}</b>: ${parts} = ${hours} hours > 8. <b>Too slow</b>, and so is everything below. Search higher.`, line: [4, 5, 7], vars: { lo, hi, mid, hours }, d: pic(mid, 'no') }); lo = mid + 1; }
    }
    F.push({ cap: `lo = hi = <b>${lo}</b>. The slowest speed that finishes in time, found in ${F.length - 1} checks instead of 11.`, line: 9, vars: { lo, hi }, d: pic(lo, 'ok') });
    return F;
  }
},

'cyclic-sort': {
  pid: 'first-missing-positive',
  story: 'A cinema with seats numbered 1 to n. Walk each person to the seat printed on their ticket; anyone with a ticket for a seat that doesn’t exist stands aside. Afterwards, the first seat without its owner is the first missing ticket number.',
  q: 'Return the smallest positive integer missing from <code>nums</code>, in O(n) time and O(1) extra memory.',
  first: ['The answer must be between <b>1 and n + 1</b>. Values in a range tied to n mean each value has a “home” index.', 'O(1) extra memory rules out a set, so use the array itself as the set.', 'Put value v at index v − 1 by swapping, then scan for the first index that holds the wrong value.'],
  ways: [['n', '<b>Try 1, 2, 3…</b> and search the array each time: O(n²).'], ['m', '<b>Sort, then scan.</b> O(n log n). Works, but misses the O(n) requirement.'], ['m', '<b>Put everything in a set</b>, then check 1, 2, 3…: O(n) time but O(n) memory, which is not allowed.'], ['y', '<b>Cyclic sort in place.</b> Swap each value to its home index. Every swap fixes one value, so O(n) time, O(1) memory.'], ['n', '<b>A heap or recursion</b> adds cost without helping.']],
  plan: ['For each index i, while nums[i] is between 1 and n and not already home, swap it to index nums[i] − 1.', 'Skip values that are ≤ 0, > n, or duplicates already home.', 'Scan: the first index i with nums[i] ≠ i + 1 gives the answer i + 1.', 'If every seat is filled, the answer is n + 1.'],
  check: ['Use a <code>while</code>, not an if: the value swapped in also needs placing.', 'Duplicates: stop when the target seat already holds the same value, or you loop forever.', 'All of 1..n present means the answer is n + 1.'],
  h: 220,
  code: `
function firstMissingPositive(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++)
    while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const j = nums[i] - 1; [nums[i], nums[j]] = [nums[j], nums[i]];
    }
  for (let i = 0; i < n; i++) if (nums[i] !== i + 1) return i + 1;
  return n + 1;
}`,
  frames(H) {
    const a = [3, 4, -1, 1], n = a.length, F = [];
    const home = () => { const o = {}; a.forEach((v, i) => { if (v === i + 1) o[i] = 'ok'; }); return o; };
    const pic = (hi, top) => [H.arr(a, { x: 140, y: 100, w: 70, hi: Object.assign(home(), hi), top, lab: 'nums' }), H.tx(140, 30, 'Seat i should hold the value i + 1', { m: 1, sz: 14 }), ...a.map((_, i) => H.tx(140 + i * 70 + 35, 174, 'wants ' + (i + 1), { a: 'middle', sz: 11, m: 1 }))];
    F.push({ cap: 'Each value v belongs at index v − 1. Green means a value is home.', line: 2, vars: { n }, d: pic({}, {}) });
    for (let i = 0; i < n; i++) {
      while (a[i] > 0 && a[i] <= n && a[a[i] - 1] !== a[i]) { const j = a[i] - 1;
        F.push({ cap: `<code>${a[i]}</code> at index ${i} belongs at index ${j}. Swap them.`, line: [4, 5], vars: { i, 'nums[i]': a[i], j }, d: pic({ [i]: 'cur', [j]: 'cur' }, { i }) });
        [a[i], a[j]] = [a[j], a[i]];
        F.push({ cap: `Now index ${j} holds ${a[j]}. Index ${i} got <code>${a[i]}</code>; check it again.`, line: 5, vars: { i, 'nums[i]': a[i] }, d: pic({ [i]: 'cur' }, { i }) }); }
      if (!(a[i] === i + 1)) F.push({ cap: `<code>${a[i]}</code> ${a[i] <= 0 || a[i] > n ? 'has no seat (≤ 0 or > n)' : 'is a duplicate'}. Leave it and move on.`, line: 4, vars: { i, 'nums[i]': a[i] }, d: pic({ [i]: 'no' }, { i }) });
    }
    const miss = a.findIndex((v, i) => v !== i + 1);
    F.push({ cap: `Scan for the first seat without its owner: index ${miss} holds ${a[miss]}, so <b>${miss + 1}</b> is missing.`, line: 7, vars: { answer: miss + 1 }, d: pic({ [miss]: 'no' }, { i: miss }) });
    return F;
  }
}
});
