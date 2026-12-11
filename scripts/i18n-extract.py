#!/usr/bin/env python3
"""Collect every piece of English text the site shows, for translation.

Starts the real server (so account pages render too), opens the site with ?lang=xx, which makes
public/js/i18n.js record every string it is asked to translate, then visits every lesson (stepping
through each animation), pattern, problem, design, chapter and page. Strings inside data files that
were not reached by the crawl are added too.

Writes i18n/source.json: {"<hash>": {"en": "<english, numbers as {0}>", "part": "core"|"content"}}.
"core" = text on the first screen and in menus (loaded first); "content" = everything else.

Needs Node 22.12+ and Playwright for Python (pip install playwright && playwright install chromium).
Usage: python3 scripts/i18n-extract.py
"""
import json, os, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 4391
URL = f'http://localhost:{PORT}/'

def start_server():
    db = Path(tempfile.mkdtemp()) / 'i18n.db'
    env = dict(os.environ, PORT=str(PORT), DATABASE_PATH=str(db), ADMIN_EMAILS='i18n@example.com', APP_URL=URL.rstrip('/'))
    for k in ('ANTHROPIC_API_KEY', 'RESEND_API_KEY'): env.pop(k, None)
    p = subprocess.Popen(['node', 'server/index.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: urllib.request.urlopen(URL + 'api/health', timeout=1); return p
        except Exception: time.sleep(0.2)
    p.kill(); sys.exit('server did not start')

SEEN = "() => [...window.ZI18N_SEEN]"

import re, html as _html
def literals():
    """Quoted strings and template literals in public/js/*.js and index.html that read like sentences.
    ${...} becomes {0}, {1}… so messages with numbers match what the page shows."""
    out = set()
    files = [p for p in (ROOT / 'public/js').glob('*.js') if p.name not in ('i18n.js', 'judge.js')] + [ROOT / 'public/js/judge.js', ROOT / 'public/index.html']
    pat = re.compile(r"'((?:[^'\\\n]|\\.){6,})'|\"((?:[^\"\\\n]|\\.){6,})\"|`((?:[^`\\]|\\.){6,}?)`")
    for f in files:
        for m in pat.finditer(f.read_text()):
            t = next(g for g in m.groups() if g is not None)
            if '\n' in t or re.search(r'=>|;\s|\bfunction\b|querySelector|\bconst\b|\breturn\b|getElementById|px\b|var\(--', t): continue
            k = 0
            def sub(_):
                nonlocal k; k += 1; return '{%d}' % (k - 1)
            t = re.sub(r'\$\{[^}]*\}', sub, t).replace("\\'", "'").replace('\\"', '"')
            t = re.sub(r'^<(p|div|span|b|li|h\d)( [^>]*)?>(.*)</\1>$', r'\3', t)
            words = re.findall(r'[A-Za-z]{3,}', re.sub(r'<[^>]+>', ' ', t))
            if len(words) < 2 or not re.search(r'[A-Za-z]{3,} [a-z]{2,}', re.sub(r'<[^>]+>', ' ', t)): continue
            t = re.sub(r'\s+', ' ', t).strip()
            if re.search(r'\d', t.replace('{', '').replace('}', '')) and not re.search(r'\{\d\}', t):
                n = [0]
                def m2(_): n[0] += 1; return '{%d}' % (n[0] - 1)
                t = re.sub(r'\d+(?:[.,]\d+)*', m2, t)
            bare = re.sub(r'\{\d+\}', '', t)
            if re.search(r'[{}`]|^[^<]*>|<[^>]*$|=\s*"?$|^\W', bare): continue
            out.add(t)
    return out

def main():
    srv = start_server()
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            pg = b.new_page(viewport={'width': 1280, 'height': 900})
            pg.add_init_script("window.ZI18N_SEEN = new Set();")
            pg.route('**/i18n/xx-*.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
            pg.goto(URL + '?lang=xx', wait_until='networkidle')
            pg.wait_for_timeout(800)
            # the sign-in dialog and its other screens, while signed out
            for v in ['', 'signup', 'forgot']:
                try:
                    pg.evaluate("document.getElementById('acbtn')?.click()"); pg.wait_for_timeout(150)
                    if v: pg.evaluate("v => document.querySelector('.abox [data-v=' + v + ']')?.click()", v); pg.wait_for_timeout(150)
                    pg.evaluate("ZI18N.apply()"); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
                except Exception: pass
            # sign up so account, path and admin pages render with real data
            pg.evaluate("""async () => { await fetch('/api/auth/signup', {method:'POST', headers:{'content-type':'application/json','x-zto':'1'},
                body: JSON.stringify({email:'i18n@example.com', password:'translate-me-123', name:'Asha'})}); }""")
            # core = what a visitor sees first: header, homepage, footer and the open menus
            pg.add_init_script("window.ZI18N_VISIBLE = true;")
            pg.reload(wait_until='networkidle'); pg.wait_for_timeout(800)
            for sel in ['header button[aria-haspopup]', '.nav button', '#menuBtn']:
                for el in pg.query_selector_all(sel):
                    try: el.click(timeout=500); pg.wait_for_timeout(100); pg.evaluate("ZI18N.apply()")
                    except Exception: pass
            for h in ['path', 'account']: pg.evaluate("h => { location.hash = h; }", h); pg.wait_for_timeout(250)
            pg.set_viewport_size({'width': 390, 'height': 800}); pg.evaluate("location.hash = 'home'"); pg.wait_for_timeout(250)
            pg.evaluate("document.getElementById('menuBtn').click()"); pg.wait_for_timeout(250); pg.evaluate("ZI18N.apply()")
            pg.evaluate("document.getElementById('menuBtn').click()"); pg.set_viewport_size({'width': 1280, 'height': 900})
            core = set(pg.evaluate(SEEN))
            pg.evaluate("() => { window.ZI18N_VISIBLE = false; }")
            pg.evaluate("() => { location.hash = 'home'; }"); pg.wait_for_timeout(200)

            ids = pg.evaluate("""() => ({
              lessons: [...document.querySelectorAll('#list .li')].map(e => e.dataset.id).filter(Boolean),
              patterns: (window.ZTO_PT || []).map(p => p.id),
              problems: (window.ZPROBS || []).map(p => p.id),
              topics: (window.HLD_TOPICS || []).map(t => t.id).filter(Boolean),
              lld: (window.LLD || []).map(d => d.id).filter(Boolean),
              js: (window.JSH || []).map(c => c.id).filter(Boolean),
              fe: (window.FESD || []).map(f => f.id).filter(Boolean),
              hashes: [...new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => h && !/^(p|q|t|d|j|f)-/.test(h)))]
            })""")
            print({k: len(v) for k, v in ids.items()})

            def visit(h, settle=120):
                pg.evaluate("h => { location.hash = h; }", h); pg.wait_for_timeout(settle)
                pg.evaluate("ZI18N.apply()")

            for h in ids['hashes']: visit(h, 200)
            for lid in ids['lessons']:
                visit(lid, 150)
                for _ in range(80):
                    t = pg.evaluate("() => { const n = document.getElementById('next'); return n && !n.disabled && n.offsetParent ? n.textContent : '' }")
                    if not t.startswith('Next →'): break
                    pg.evaluate("document.getElementById('next').click()"); pg.wait_for_timeout(15)
            def step_players():
                pg.evaluate("""async () => { for (const p of document.querySelectorAll('[data-a=next]')) { if (!p.offsetParent) continue;
                    for (let i = 0; i < 120; i++) { if (p.disabled) break; const n = p.parentElement.querySelector('.n'); const before = n && n.textContent; p.click();
                      await new Promise(r => setTimeout(r, 5)); if (n && n.textContent === before) break; } } }""")
            for pid in ids['patterns']: visit('p-' + pid, 150); step_players()
            for q in ids['problems']: visit('q-' + q, 60)
            for t in ids['topics']: visit('t-' + t, 60); step_players()
            for d in ids['lld']: visit('d-' + d, 60)
            for j in ids['js']: visit('j-' + j, 60)
            for f in ids['fe']: visit('f-' + f, 60)
            visit('home', 200)
            pg.evaluate("ZI18N.apply()")  # everything still in the page, shown or not
            crawled = set(pg.evaluate(SEEN))
            # the same pages without a server (static hosting) show a few different messages
            lp = b.new_page(viewport={'width': 1280, 'height': 900})
            lp.add_init_script("window.ZI18N_SEEN = new Set();")
            lp.route('**/i18n/xx-*.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
            lp.route('**/api/**', lambda r: r.fulfill(status=404, body=''))
            lp.goto(URL + '?lang=xx', wait_until='networkidle'); lp.wait_for_timeout(600)
            for h in ['mock-interview', 'me', 'playground', 'path', 'problems', 'home']:
                lp.evaluate("h => { location.hash = h; }", h); lp.wait_for_timeout(250); lp.evaluate("ZI18N.apply()")
            crawled |= set(lp.evaluate(SEEN))

            # strings in data files that the crawl did not reach (hidden tabs, quiz answers, playground designs)
            data = set(pg.evaluate("""() => {
              const CODE = new Set(['sol','check','gen','brute','bgen','wrap','starter','code','js','ts','java','sig','fn','tests','in','out','cmp','cls','id','pid','lc','src','run','py','cpp','impl','snippet','ex','example','api']);
              const out = new Set(), div = document.createElement('div');
              const add = s => { if (typeof s !== 'string' || !/\\p{L}{2}/u.test(s) || /^\\s*(function|const|let|class|import|\\/\\/|public |def )/.test(s) || s.includes('\\n  ')) return;
                div.innerHTML = s; const n = ZI18N.norm(div.innerHTML); if (n) out.add(/\\d/.test(n) ? ZI18N.mask(n).m : n); };
              const walk = (v, k, d) => { if (d > 8 || CODE.has(k)) return; if (typeof v === 'string') add(v);
                else if (Array.isArray(v)) v.forEach(x => walk(x, k, d + 1)); else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) walk(vv, kk, d + 1); };
              for (const g of ['ZTHINK','ZPROBS','HLD_TOPICS','HLD_GUIDE','HLD_SCEN','HLD_ARCH','LLD','LLD_FIND','LLD_QUIZ','JSH','FESD']) walk(window[g], '', 0);
              return [...out]; }"""))
            b.close()
    finally:
        srv.kill()

    data |= literals()
    hashfn_src = (ROOT / 'public/js/i18n.js').read_text()
    allstr = core | crawled | data
    # hash in node with the same function the browser uses
    js = "const s=require('fs').readFileSync(0,'utf8');const a=JSON.parse(s);" + \
         "const hash=" + hashfn_src.split('const hash = ', 1)[1].split('};', 1)[0] + "};" + \
         "process.stdout.write(JSON.stringify(a.map(hash)));"
    lst = sorted(allstr)
    hashes = json.loads(subprocess.run(['node', '-e', js], input=json.dumps(lst), capture_output=True, text=True, check=True).stdout)
    out = {}
    for s, h in zip(lst, hashes):
        out[h] = {'en': s, 'part': 'core' if s in core else 'content'}
    (ROOT / 'i18n').mkdir(exist_ok=True)
    (ROOT / 'i18n/source.json').write_text(json.dumps(out, ensure_ascii=False, indent=0, sort_keys=True))
    n_core = sum(1 for v in out.values() if v['part'] == 'core')
    chars = lambda part: sum(len(v['en']) for v in out.values() if v['part'] == part)
    print(f"{len(out)} strings: core {n_core} ({chars('core'):,} chars), content {len(out)-n_core} ({chars('content'):,} chars); data-only {len(data - crawled - core)}")

if __name__ == '__main__':
    main()
