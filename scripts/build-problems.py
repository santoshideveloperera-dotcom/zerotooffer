"""Verify every problem, then write public/content/probs-content.js (only if all pass).
Usage: python scripts/build-problems.py"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r = subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'verify-problems.py')], capture_output=True, text=True)
out = r.stdout.strip()
print(out.splitlines()[-1] if out else r.stderr)
if ' 0 bad' not in out:
    print(out); sys.exit('Some problems failed their checks; nothing was written.')
probs = json.load(open(os.path.join(ROOT, '.build', 'problems', 'probs.json')))
for p in probs:
    for k in ('params', 'brute', 'bgen'): p.pop(k, None)
open(os.path.join(ROOT, 'public', 'content', 'probs-content.js'), 'w').write('window.ZPROBS=' + json.dumps(probs, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('Wrote public/content/probs-content.js:', len(probs), 'problems')
