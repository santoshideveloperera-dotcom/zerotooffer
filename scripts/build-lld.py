"""Compile and run every LLD example (TypeScript -> JS, and Java), then write public/content/lld-content.js.
Needs Node.js with tsc on PATH and a JDK.  Usage: python scripts/build-lld.py"""
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import re,subprocess,os,json,sys,glob,shutil
src=_os.path.join(ROOT,'content-src','lld');out=_os.path.join(ROOT,'.build','lld');os.makedirs(out,exist_ok=True)
files={}
for f in sorted(glob.glob(src+'/c*.txt')):
    t=open(f).read()
    for m in re.finditer(r'^@@@ (\S+)\n(.*?)(?=^@@@ |\Z)',t,re.S|re.M):
        files[m.group(1)]=m.group(2).rstrip()+'\n'
only=sys.argv[1:] 
ids=sorted({k.split('.')[0] for k in files})
res={}
for i in ids:
    if only and i not in only: continue
    d=f'{out}/{i}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    ts=files.get(i+'.ts');jv=files.get(i+'.java')
    r={'id':i}
    if ts:
        open(f'{d}/a.ts','w').write(ts)
        p=subprocess.run(['tsc','--target','es2022','--strict','--lib','es2022,dom','--outDir',d,f'{d}/a.ts'],capture_output=True,text=True)
        if p.stdout.strip(): print('TSERR',i,p.stdout[:800])
        js=open(f'{d}/a.js').read()
        js=js.replace('"use strict";\n','')
        js='\n'.join((' '*((len(l)-len(l.lstrip(' ')))//2))+l.lstrip(' ') for l in js.split('\n'))
        js=re.sub(r'(?m)^[ ]+(?!return|break|continue)[A-Za-z_$]+;\n','',js)
        if re.search(r'^(interface|type) ',ts,re.M): js='// JavaScript has no interfaces: any object with the right methods fits (duck typing).\n'+js
        js=re.sub(r'\n{3,}','\n\n',js).strip()+'\n'
        r['js']=js;open(f'{d}/b.js','w').write(js)
        p=subprocess.run(['node',f'{d}/b.js'],capture_output=True,text=True,timeout=20)
        r['jsout']=p.stdout+p.stderr
    if jv:
        open(f'{d}/Main.java','w').write(jv)
        p=subprocess.run(['javac','-d',d,f'{d}/Main.java'],capture_output=True,text=True)
        err=[l for l in p.stderr.splitlines() if 'Picked up' not in l]
        if err: print('JERR',i,'\n'.join(err)[:800])
        p=subprocess.run(['java','-cp',d,'Main'],capture_output=True,text=True,timeout=30)
        r['jout']='\n'.join(l for l in (p.stdout+p.stderr).splitlines() if 'Picked up' not in l)
    res[i]=r
    print('==',i,'| JS:',r.get('jsout','').strip().replace('\n',' / ')[:300],'| JAVA:',r.get('jout','').strip().replace('\n',' / ')[:300])
json.dump({'files':files,'js':{k:v['js'] for k,v in res.items() if 'js' in v},'out':{k:[v.get('jsout','').strip(),v.get('jout','').strip()] for k,v in res.items()}},open(out+'/code.json','w'))

# ---- assemble ----
d=json.load(open(out+'/code.json'))
F=d['files'];code={}
for k in sorted({k.split('.')[0] for k in F}):
    code[k]={'ts':F[k+'.ts'],'java':F[k+'.java'],'js':d['js'][k],'before':F.get(k+'.before.ts',''),'out':d['out'][k]}
meta=''.join(open(_os.path.join(src,f'meta{i}.js')).read() for i in (1,2,3))
open(_os.path.join(ROOT,'public','content','lld-content.js'),'w').write(meta+'\nwindow.LLD_CODE='+json.dumps(code,ensure_ascii=False)+';\n')
