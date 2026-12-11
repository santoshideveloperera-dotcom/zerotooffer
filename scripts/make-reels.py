#!/usr/bin/env python3
"""Makes vertical 1080x1920 short videos (Reels, Shorts) from the site's pattern animations.
Serve public/ first (python3 -m http.server 8766 in public/), then: python3 scripts/make-reels.py [pattern-id ...]
Needs Playwright for Python and ffmpeg. Writes marketing/reels/<name>.mp4 and a cover PNG."""
import json, subprocess, sys, os, shutil
from playwright.sync_api import sync_playwright
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'marketing', 'reels')
REELS=[
 ('hash-map','Two Sum in one pass','Watch the hash map remember every number it has seen.','01-two-sum-hash-map'),
 ('sliding-window','Longest substring without repeats','A sliding window solves it in one pass: O(n).','02-sliding-window'),
 ('two-pointers','Stop checking every pair','Two pointers find the answer in O(n), not O(n²).','03-two-pointers'),
 ('binary-search','Binary search, step by step','Throw away half the array on every check.','04-binary-search'),
 ('monotonic-stack','Next greater element','A monotonic stack answers it for every item in one pass.','05-monotonic-stack'),
]
CSS='''html,body{margin:0;height:100%;overflow:hidden}
#reel{box-sizing:border-box;width:432px;height:768px;padding:34px 22px 26px;display:flex;flex-direction:column;background:var(--bg);font-family:var(--ui)}
.brand{display:flex;align-items:center;gap:8px;font:800 15px var(--ui);color:var(--ink);margin-bottom:22px}
.brand i{width:26px;height:26px;border-radius:8px;background:var(--acc);display:inline-block}
.hook{font:850 31px/1.12 var(--ui);color:var(--ink);letter-spacing:-.5px}
.sub{font:500 17px/1.4 var(--ui);color:var(--mut);margin:10px 0 18px}
#vh{flex:1;display:flex;flex-direction:column;justify-content:center}
#vh .vzctl,#vh .vzr{display:none!important}
#vh .vz{display:block}#vh .vzfig svg{width:100%!important;min-width:0!important;height:auto!important;max-height:none!important}#vh .vzl{border-radius:18px}
#vh .vzcap{font-size:17px;min-height:118px;line-height:1.5}
.step{font:600 13px var(--code);color:var(--mut);text-align:right;margin-top:8px}
.cta{margin-top:16px;padding:13px 16px;border-radius:14px;background:var(--acc);color:var(--onacc,#fff);font:750 16px var(--ui);text-align:center}
#end{position:fixed;inset:0;display:none;flex-direction:column;justify-content:center;padding:40px 30px;background:var(--acc);color:#fff;font-family:var(--ui)}
#end h1{font:850 36px/1.15 var(--ui);margin:0 0 18px}#end p{font:500 19px/1.5 var(--ui);margin:0 0 10px;opacity:.95}
#end .b{margin-top:26px;font:800 20px var(--ui);background:#fff;color:var(--acc);padding:14px 18px;border-radius:14px;text-align:center}'''
def run(pid, hook, sub, name):
    d=f'/tmp/reel-{name}'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':432,'height':768},device_scale_factor=2.5)
        pg.goto(os.environ.get('SITE', 'http://localhost:8766/'),wait_until='networkidle'); pg.wait_for_timeout(800)
        n=pg.evaluate("""([pid,hook,sub,css])=>{const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
          document.body.innerHTML=`<div id=reel><div class=brand><i></i>Zero to Offer</div><div class=hook></div><div class=sub></div><div id=vh></div><div class=step></div><div class=cta>Practise it free · link in bio</div></div>
          <div id=end><h1>Don’t memorise 500 problems.</h1><p>Learn the 25 patterns behind them.</p><p>Watch each one think, step by step, then solve 263 problems checked by real tests.</p><div class=b>Free · link in bio</div></div>`;
          document.querySelector('.hook').textContent=hook;document.querySelector('.sub').textContent=sub;
          ZViz.mount(document.getElementById('vh'),ZTHINK[pid],{compact:true});
          return +document.querySelector('#vh .n').textContent.split('/')[1];}""",[pid,hook,sub,CSS])
        durs=[]
        for i in range(n):
            pg.evaluate("()=>{const s=document.querySelector('#vh .n').textContent;document.querySelector('.step').textContent='step '+s}")
            pg.wait_for_timeout(120); pg.screenshot(path=f'{d}/{i:03d}.png')
            cap=pg.evaluate("document.querySelector('#vh .vzcap').textContent")
            durs.append(min(4.6,max(2.0,1.2+len(cap)*0.035))+(0.8 if i==0 else 0))
            pg.evaluate("document.querySelector('#vh [data-a=next]').click()")
        pg.evaluate("document.getElementById('end').style.display='flex'"); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{d}/end.png'); b.close()
    tot=sum(durs)
    if tot>52: durs=[max(1.4,x*52/tot) for x in durs]
    files=[f'{d}/{i:03d}.png' for i in range(n)]+[f'{d}/end.png']; durs.append(3.0)
    with open(f'{d}/list.txt','w') as f:
        for fn,du in zip(files,durs): f.write(f"file '{fn}'\nduration {du:.2f}\n")
        f.write(f"file '{files[-1]}'\n")
    out=f'{OUT}/{name}.mp4'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f'{d}/list.txt','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-r','30','-c:v','libx264','-preset','veryfast','-crf','20','-movflags','+faststart',out],check=True)
    shutil.copy(f'{d}/003.png' if n>3 else f'{d}/000.png', f'{OUT}/{name}-cover.png')
    print(name, n, 'steps', round(sum(durs),1), 's')
import json as _j
if os.environ.get('EXTRA'): REELS+= [tuple(x) for x in _j.load(open(os.environ['EXTRA']))]
for r in REELS:
    if len(sys.argv)>1 and r[0] not in sys.argv[1:]: continue
    run(*r)
