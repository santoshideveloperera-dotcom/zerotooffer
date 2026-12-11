// Shared judge harness: runs in Node (verification) and in a browser Web Worker.
function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }
function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }
const __H = {
  toList(a) { let head = null; for (let i = a.length - 1; i >= 0; i--) head = new ListNode(a[i], head); return head; },
  fromList(h) { const out = []; let n = 0; while (h && n++ < 100000) { out.push(h.val); h = h.next; } return out; },
  toTree(a) {
    if (!a.length || a[0] === null) return null;
    const root = new TreeNode(a[0]), q = [root]; let i = 1;
    while (q.length && i < a.length) {
      const n = q.shift();
      if (i < a.length && a[i] !== null) { n.left = new TreeNode(a[i]); q.push(n.left); } i++;
      if (i < a.length && a[i] !== null) { n.right = new TreeNode(a[i]); q.push(n.right); } i++;
    }
    return root;
  },
  fromTree(root) {
    const out = [], q = [root];
    while (q.length) { const n = q.shift(); if (n) { out.push(n.val); q.push(n.left, n.right); } else out.push(null); }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  },
  clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); },
  conv(v, t) { return t === 'list' ? __H.toList(v) : t === 'tree' ? __H.toTree(v) : __H.clone(v); },
  back(v, t) { return t === 'list' ? __H.fromList(v) : t === 'tree' ? __H.fromTree(v) : v; },
  key(v) { return JSON.stringify(v); },
  canon(v, cmp) {
    if (!Array.isArray(v)) return v;
    if (cmp === 'unordered') return [...v].sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1);
    if (cmp === 'nested') return v.map(x => Array.isArray(x) ? [...x].sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1) : x).sort((a, b) => __H.key(a) < __H.key(b) ? -1 : 1);
    return v;
  },
  equal(a, b, cmp) {
    if (cmp === 'float') return typeof a === 'number' && Math.abs(a - b) < 1e-5;
    return __H.key(__H.canon(a, cmp)) === __H.key(__H.canon(b, cmp));
  },
  rng(seed) { let s = seed >>> 0 || 1; return n => { s = (s * 1664525 + 1013904223) >>> 0; return s % n; }; },
  show(v) { const s = v === undefined ? 'undefined' : JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + '…' : s; },
  async call(P, impl, args) {
    if (P.cls) {
      // args = [[op, ...a], ...]; first op is the constructor
      const ops = args[0], out = [];
      let obj = null;
      for (const [op, ...a] of ops) {
        if (obj === null) { obj = new impl(...__H.clone(a)); out.push(null); }
        else { const r = await obj[op](...__H.clone(a)); out.push(r === undefined ? null : r); }
      }
      return out;
    }
    if (P._wrap || P.wrap) { const w = P._wrap || (P._wrap = new (Object.getPrototypeOf(async function () {}).constructor)('impl', 'args', 'H', P.wrap)); return await w(impl, __H.clone(args), __H); }
    const conv = args.map((v, i) => __H.conv(v, (P.types || [])[i]));
    const r = await impl(...conv);
    return __H.back(r, P.out);
  },
  async run(P, impl, ref, opts = {}) {
    const results = [];
    const check = P._check || (P.check ? new Function('args', 'out', 'expected', P.check) : null);
    const judge = (args, got, exp) => check ? !!check(__H.clone(args), got, exp) : __H.equal(got, exp, P.cmp);
    for (const [i, t] of (P.tests || []).entries()) {
      const t0 = Date.now(); let got, err = null;
      try { got = await __H.call(P, impl, t[0]); } catch (e) { err = String(e && e.message || e); }
      results.push({ i, hidden: false, args: __H.show(t[0]), exp: __H.show(t[1]), got: err ? 'Error: ' + err : __H.show(got), pass: !err && judge(t[0], got, t[1]), ms: Date.now() - t0 });
    }
    if (opts.hidden && P.gen && ref) {
      const gen = P._gen || new Function('rnd', P.gen);
      const inputs = gen(__H.rng(42));
      for (const [k, args] of inputs.entries()) {
        let exp; try { exp = await __H.call(P, ref, args); } catch (e) { exp = 'reference failed'; }
        const t0 = Date.now(); let got, err = null;
        try { got = await __H.call(P, impl, args); } catch (e) { err = String(e && e.message || e); }
        results.push({ i: k, hidden: true, args: __H.show(args), exp: __H.show(exp), got: err ? 'Error: ' + err : __H.show(got), pass: !err && judge(args, got, exp), ms: Date.now() - t0 });
      }
    }
    return results;
  }
};
if (typeof module !== 'undefined') module.exports = { __H, ListNode, TreeNode };
