# Writing content

## Coding problems (`content-src/problems/p*.txt`)

Each problem starts with a header line and is followed by fields and sections:

```
### two-sum | Arrays & hashing | E | two-sum
sig: twoSum(nums, target)
in: list, any            optional: convert arguments to ListNode / TreeNode (list, tree, any)
out: list                optional: convert the result back
cmp: unordered           optional: exact (default), unordered, nested, float
cls: true                optional: design problem called with [["Class", ...args], ["method", ...]]
> One-paragraph description shown to the student (HTML allowed).
--- solution
function twoSum(nums, target) { ... }
--- tests
[[2,7,11,15],9] => [0,1]
--- gen
// returns an array of argument lists for hidden tests; rnd(n) gives 0..n-1 from a fixed seed
--- brute
// a simple, obviously-correct (slow) answer; checked against the reference on random inputs
--- bgen
// small inputs for the brute-force check (defaults to gen)
--- check
// optional validator when many answers are right: return true/false from (args, out, expected)
--- wrap
// optional adapter, e.g. for in-place functions: const a = args[0]; impl(a); return a;
--- starter
// optional starting code (defaults to an empty function from sig)
--- hint
One or two sentences that point at the idea without giving the code.
```

Header fields: `id | pattern | E/M/H | LeetCode slug (or -)`.

Run `npm run build:problems`. Nothing is written unless every problem passes.

## Pattern lessons (`public/content/think*.js`)

Each entry in `window.ZTHINK` is keyed by a pattern id and has:

- `pid`: the judge problem it solves.
- `story`, `q`: the real-world version and the interview version.
- `first`: what should come to mind first.
- `ways`: exactly five `[verdict, text]` pairs, in the fixed order *try everything, sort first, remember what you’ve seen, move smartly in one pass, use a structure or break it down*. Verdict is `y` (best), `m` (works, not best) or `n` (doesn’t fit).
- `plan`, `check`: the plan in plain words, and edge cases.
- `code`: a full solution (it should pass the judge problem).
- `frames(H)`: runs the algorithm and returns frames `{ cap, line, vars, d: [shapes] }`. Shape helpers: `H.arr`, `H.kv`, `H.g`, `H.grid`, `H.bars`, `H.tx`, `H.box`, and `H.tree` to lay out a binary tree.

Colours carry meaning everywhere: `cur` (highlighter yellow) is where the algorithm is looking, `ok` is done or correct, `no` is wrong, `win` is the current window or range, `dim` is ruled out.

## LLD examples (`content-src/lld/c*.txt`) and JS handbook (`content-src/js-handbook/j*.txt`)

Every code example is compiled and run by its build script; the outputs shown on the site are the real outputs from that run. Edit the text files, then run `npm run build:lld` or `npm run build:js-handbook`.
