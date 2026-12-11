"""Run every JavaScript handbook example in Node and a real browser, then write public/content/js-content.js.
Needs Node.js and Playwright for Python.  Usage: python scripts/build-js-handbook.py"""
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import re,subprocess,json,glob,os,sys,hashlib
src=_os.path.join(ROOT,'content-src','js-handbook');tmp=_os.path.join(ROOT,'.build','js-handbook');_os.makedirs(tmp,exist_ok=True)
def run_node(code):
    h=hashlib.md5(code.encode()).hexdigest()[:10];f=f'{tmp}/{h}.js';open(f,'w').write(code)
    p=subprocess.run(['node',f],capture_output=True,text=True,timeout=10)
    out=p.stdout
    if p.returncode!=0: out+=('\n' if out and not out.endswith('\n') else '')+'Uncaught '+(p.stderr.strip().splitlines() or ['error'])[-1] if False else ''
    if p.stderr.strip(): out+= 'STDERR: '+p.stderr.strip().splitlines()[-1]
    return out.rstrip('\n')
chapters=[];domjobs=[];domq=[]
for f in sorted(glob.glob(src+'/j*.txt')):
    t=open(f).read()
    for m in re.finditer(r'^### (.+?)\n(.*?)(?=^### |\Z)',t,re.S|re.M):
        hdr=[x.strip() for x in m.group(1).split('|')];body=m.group(2)
        cid,grp,title,links=hdr[0],hdr[1],hdr[2],[x.strip() for x in hdr[3].split(',')] if len(hdr)>3 else []
        one=re.search(r'^> (.*)$',body,re.M).group(1)
        ch={'id':cid,'g':grp,'t':title,'one':one,'links':links,'parts':[],'quiz':[],'qa':[],'pit':[]}
        rest=re.sub(r'^> .*\n','',body,count=1,flags=re.M)
        pos=0
        for b in re.finditer(r'^```(\w+)\n(.*?)^```\s*$',rest,re.S|re.M):
            html=rest[pos:b.start()].strip()
            if html: ch['parts'].append(['html',html])
            kind,content=b.group(1),b.group(2)
            if kind in('run','show','dom'):
                code=content.rstrip('\n')
                part=[kind,code,'']
                if kind=='run': part[2]=run_node(code)
                if kind=='dom': domjobs.append((cid,len(ch['parts'])))
                ch['parts'].append(part)
            elif kind in('quiz','quizdom'):
                code,opts=content.split('@@\n')
                lines=opts.strip().split('\n');why=[l[4:].strip() for l in lines if l.startswith('why:')][0]
                os_=[l[2:].strip() for l in lines if l[:2] in('- ','* ')];ans=[i for i,l in enumerate([l for l in lines if l[:2] in('- ','* ')]) if l.startswith('* ')]
                code=code.rstrip('\n')
                if kind=='quizdom':
                    ch['quiz'].append([code,os_,ans[0] if ans else 0,why,None,len(ch['quiz']),True]);domq.append((cid,len(ch['quiz'])-1,code,os_,ans));pos=b.end();continue
                out=run_node(code);norm=', '.join(out.split('\n'))
                ok=len(ans)==1 and os_[ans[0]]==norm
                if not ok: print('QUIZ MISMATCH',cid,'| got:',repr(norm),'| marked:',[os_[a] for a in ans])
                if len(set(os_))!=len(os_): print('DUP OPTIONS',cid)
                ch['quiz'].append([code,os_,ans[0] if ans else 0,why,norm])
            elif kind=='qa':
                qs=re.findall(r'^Q: (.*?)\nA: (.*?)(?=\nQ: |\Z)',content.strip(),re.S|re.M);ch['qa']=[[q.strip(),a.strip()] for q,a in qs]
            elif kind=='pit':
                ch['pit']=[l.strip() for l in content.strip().split('\n') if l.strip()]
            pos=b.end()
        tail=rest[pos:].strip()
        if tail: ch['parts'].append(['html',tail])
        chapters.append(ch)
from playwright.sync_api import sync_playwright
open(tmp+'/blank.html','w').write('<!doctype html><html><body></body></html>')
def run_dom(pw,code):
    pg=pw.new_page();logs=[]
    pg.on('console',lambda m:logs.append(m.text));pg.on('pageerror',lambda e:logs.append('Uncaught '+str(e)))
    pg.goto('file://'+tmp+'/blank.html');pg.add_script_tag(content=code);pg.wait_for_timeout(400);pg.close()
    return '\n'.join(logs)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for cid,idx in domjobs:
        c=[x for x in chapters if x['id']==cid][0];c['parts'][idx][2]=run_dom(br,c['parts'][idx][1])
    for cid,qi,code,os_,ans in domq:
        out=run_dom(br,code);norm=', '.join(out.split('\n'))
        c=[x for x in chapters if x['id']==cid][0];c['quiz'][qi][4]=norm;c['quiz'][qi]=c['quiz'][qi][:5]
        if not(len(ans)==1 and os_[ans[0]]==norm): print('DOMQUIZ MISMATCH',cid,repr(norm))
    br.close()
for c in chapters:
    for q in c['quiz']: q[:]=q[:5]
json.dump({'ch':chapters},open(tmp+'/chapters.json','w'),ensure_ascii=False)
print(len(chapters),'chapters')
for c in chapters:
    for p in c['parts']:
        if p[0]=='run' and ('STDERR' in p[2]): print('RUN ERR',c['id'],p[2][-200:])

# ---- assemble ----
import json,re
d=json.load(open(tmp+'/chapters.json'))
T={'/types':'Data types','/type-conversions':'Type conversions','/comparison':'Comparisons','/logical-operators':'Logical operators','/nullish-coalescing-operator':"Nullish coalescing operator '??'",'/optional-chaining':"Optional chaining '?.'",'/var':'The old "var"','/variables':'Variables','/function-basics':'Functions','/function-expressions':'Function expressions','/arrow-functions-basics':'Arrow functions, the basics','/object':'Objects','/object-copy':'Object references and copying','/keys-values-entries':'Object.keys, values, entries','/object-methods':'Object methods, "this"','/reference-type':'Reference Type','/bind':'Function binding','/constructor-new':'Constructor, operator "new"','/symbol':'Symbol type','/object-toprimitive':'Object to primitive conversion','/garbage-collection':'Garbage collection','/weakmap-weakset':'WeakMap and WeakSet','/weakref-finalizationregistry':'WeakRef and FinalizationRegistry','/number':'Numbers','/bigint':'BigInt','/string':'Strings','/unicode':'Unicode, String internals','/array':'Arrays','/array-methods':'Array methods','/iterable':'Iterables','/map-set':'Map and Set','/destructuring-assignment':'Destructuring assignment','/rest-parameters-spread':'Rest parameters and spread syntax','/json':'JSON methods, toJSON','/recursion':'Recursion and stack','/closure':'Variable scope, closure','/settimeout-setinterval':'Scheduling: setTimeout and setInterval','/call-apply-decorators':'Decorators and forwarding, call/apply','/currying-partials':'Currying','/property-descriptors':'Property flags and descriptors','/property-accessors':'Property getters and setters','/prototype-inheritance':'Prototypal inheritance','/function-prototype':'F.prototype','/native-prototypes':'Native prototypes','/prototype-methods':'Prototype methods, objects without __proto__','/class':'Class basic syntax','/class-inheritance':'Class inheritance','/static-properties-methods':'Static properties and methods','/private-protected-properties-methods':'Private and protected properties and methods','/instanceof':'Class checking: "instanceof"','/mixins':'Mixins','/extend-natives':'Extending built-in classes','/try-catch':'Error handling, "try...catch"','/custom-errors':'Custom errors, extending Error','/callbacks':'Introduction: callbacks','/promise-basics':'Promise','/promise-chaining':'Promises chaining','/promisify':'Promisification','/promise-error-handling':'Error handling with promises','/promise-api':'Promise API','/microtask-queue':'Microtasks','/event-loop':'Event loop: microtasks and macrotasks','/async-await':'Async/await','/generators':'Generators','/async-iterators-generators':'Async iteration and generators','/modules-intro':'Modules, introduction','/import-export':'Export and Import','/modules-dynamic-imports':'Dynamic imports','/proxy':'Proxy and Reflect','/dom-nodes':'DOM tree','/dom-navigation':'Walking the DOM','/searching-elements-dom':'Searching: getElement*, querySelector*','/basic-dom-node-properties':'Node properties: type, tag and contents','/dom-attributes-and-properties':'Attributes and properties','/modifying-document':'Modifying the document','/styles-and-classes':'Styles and classes','/introduction-browser-events':'Introduction to browser events','/bubbling-and-capturing':'Bubbling and capturing','/event-delegation':'Event delegation','/default-browser-action':'Browser default actions','/dispatch-events':'Dispatching custom events','/onload-ondomcontentloaded':'Page: DOMContentLoaded, load, beforeunload, unload','/script-async-defer':'Scripts: async, defer','/onload-onerror':'Resource loading: onload and onerror','/mutation-observer':'Mutation observer','/fetch':'Fetch','/fetch-abort':'Fetch: Abort','/fetch-crossorigin':'Fetch: Cross-Origin Requests','/fetch-api':'Fetch API','/formdata':'FormData','/url':'URL objects','/cookie':'Cookies, document.cookie','/localstorage':'LocalStorage, sessionStorage','/indexeddb':'IndexedDB','/long-polling':'Long polling','/websocket':'WebSocket','/server-sent-events':'Server Sent Events','/regexp-introduction':'Patterns and flags','/regexp-character-classes':'Character classes','/regexp-quantifiers':'Quantifiers +, *, ? and {n}','/regexp-greedy-and-lazy':'Greedy and lazy quantifiers','/regexp-groups':'Capturing groups','/regexp-lookahead-lookbehind':'Lookahead and lookbehind','/regexp-catastrophic-backtracking':'Catastrophic backtracking','/regexp-methods':'Methods of RegExp and String'}
for c in d['ch']:
    for l in c['links']:
        if l not in T: print('NO TITLE',l)
    c['links']=[[T.get(l,l),'https://javascript.info'+l] for l in c['links']]
open(_os.path.join(ROOT,'public','content','js-content.js'),'w').write('window.JSH='+json.dumps(d['ch'],ensure_ascii=False)+';\n')
print(len(d['ch']))
