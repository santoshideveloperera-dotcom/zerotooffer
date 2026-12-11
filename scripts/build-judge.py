"""Rebuild public/js/judge.js from src/judge.js plus the test harness.
Usage: python scripts/build-judge.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h = open(os.path.join(ROOT, 'content-src', 'problems', 'harness.js')).read()
src = open(os.path.join(ROOT, 'src', 'judge.js')).read()
open(os.path.join(ROOT, 'public', 'js', 'judge.js'), 'w').write('const HARNESS_SRC = ' + json.dumps(h) + ';\nconst HARNESS_LINES = ' + str(h.count('\n')) + ';\n' + src)
print('Wrote public/js/judge.js')
