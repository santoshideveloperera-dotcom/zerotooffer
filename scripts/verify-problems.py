"""Check every coding problem: reference solution vs tests, hidden tests, and brute-force cross-checks.
Usage: python scripts/verify-problems.py [problem-id ...]"""
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import re, json, glob, subprocess, sys, os
src = _os.path.join(ROOT, 'content-src', 'problems')
build = _os.path.join(ROOT, '.build', 'problems')
def parse():
    probs = []
    for f in sorted(glob.glob(src + '/p*.txt')):
        t = open(f).read()
        for m in re.finditer(r'^### (.+?)\n(.*?)(?=^### |\Z)', t, re.S | re.M):
            hid, pat, diff, lc = [x.strip() for x in m.group(1).split('|')]
            body = m.group(2)
            P = {'id': hid, 'pat': pat, 'diff': diff, 'lc': lc}
            head, *secs = re.split(r'^--- ', body, flags=re.M)
            for line in head.split('\n'):
                if line.startswith('sig: '):
                    sig = line[5:].strip(); P['sig'] = sig
                    mm = re.match(r'(\w+)\((.*)\)', sig); P['fn'] = mm.group(1); P['params'] = [x.strip() for x in mm.group(2).split(',') if x.strip()]
                elif line.startswith('in: '): P['types'] = [x.strip() for x in line[4:].split(',')]
                elif line.startswith('out: '): P['out'] = line[5:].strip()
                elif line.startswith('cmp: '): P['cmp'] = line[5:].strip()
                elif line.startswith('cls: '): P['cls'] = True
                elif line.startswith('> '): P['desc'] = P.get('desc', '') + line[2:]
            for s in secs:
                name, _, content = s.partition('\n'); name = name.strip(); content = content.rstrip('\n')
                if name == 'solution': P['sol'] = content
                elif name == 'starter': P['starter'] = content
                elif name == 'gen': P['gen'] = content
                elif name == 'hint': P['hint'] = content.strip()
                elif name == 'check': P['check'] = content
                elif name == 'wrap': P['wrap'] = content
                elif name == 'brute': P['brute'] = content
                elif name == 'bgen': P['bgen'] = content
                elif name == 'tests':
                    P['tests'] = []
                    for l in content.strip().split('\n'):
                        a, b = l.split(' => ')
                        P['tests'].append([json.loads(a), json.loads(b)])
            probs.append(P)
    return probs
probs = parse()
ids = [p['id'] for p in probs]
assert len(ids) == len(set(ids)), 'duplicate ids'
os.makedirs(build, exist_ok=True)
json.dump(probs, open(build + '/probs.json', 'w'))
runner = r'''
const { __H, ListNode, TreeNode } = require(process.env.ZTO_HARNESS);
global.ListNode = ListNode; global.TreeNode = TreeNode;
const probs = require(process.env.ZTO_PROBS);
const only = process.argv.slice(2);
(async () => {
  let bad = 0;
  for (const P of probs) {
    if (only.length && !only.includes(P.id)) continue;
    let impl;
    try { impl = new Function('ListNode', 'TreeNode', P.sol + '\nreturn ' + P.fn + ';')(ListNode, TreeNode); } catch (e) { console.log('COMPILE', P.id, e.message); bad++; continue; }
    const t0 = Date.now();
    const res = await __H.run(P, impl, impl, { hidden: true });
    const fails = res.filter(r => !r.pass);
    const ms = Date.now() - t0;
    if (fails.length) { bad++; console.log('FAIL', P.id, JSON.stringify(fails.slice(0, 2))); }
    if (ms > 1500) console.log('SLOW', P.id, ms + 'ms');
    if (!(P.tests && P.tests.length >= 2)) console.log('FEW TESTS', P.id);
    if (P.brute && (P.bgen || P.gen)) {
      const bimpl = new Function('ListNode', 'TreeNode', P.brute + '\nreturn ' + P.fn + ';')(ListNode, TreeNode);
      const ins = new Function('rnd', P.bgen || P.gen)(__H.rng(7));
      const check = P.check ? new Function('args', 'out', 'expected', P.check) : null;
      let bb = 0;
      for (const a of ins) { const e = await __H.call(P, bimpl, a), g = await __H.call(P, impl, a);
        const ok = check ? check(__H.clone(a), g, e) : __H.equal(g, e, P.cmp);
        if (!ok) { bb++; if (bb < 2) console.log('BRUTE MISMATCH', P.id, __H.show(a).slice(0,200), 'ref', __H.show(g).slice(0,100), 'brute', __H.show(e).slice(0,100)); } }
      if (bb) bad++; global.BR=(global.BR||0)+1; global.BRN=(global.BRN||0)+ins.length;
    }
    if (P.gen && !P.brute && process.env.LISTNB) console.log('NOBRUTE', P.id);
  }
  console.log(probs.length, 'problems,', bad, 'bad;', global.BR||0, 'brute-checked on', global.BRN||0, 'inputs');
})();
'''
open(build + '/run.js', 'w').write(runner)
p = subprocess.run(['node', build + '/run.js'] + sys.argv[1:], capture_output=True, text=True, timeout=600, env=dict(os.environ, ZTO_HARNESS=src + '/harness.js', ZTO_PROBS=build + '/probs.json'))
print(p.stdout[-6000:], p.stderr[-3000:])
