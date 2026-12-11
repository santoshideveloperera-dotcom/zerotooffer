/* Zero to Offer: navigation groups, site search, the level picker and "My path". */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const J = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- which top-level group a hash belongs to ---------- */
  const LESSON_IDS = () => new Set([...document.querySelectorAll('#list .li')].map(e => e.dataset.id));
  function groupOf(h) {
    if (!h || h === 'home' || h === 'top' || h === 'start' || h === 'inside') return 'home';
    if (h === 'path') return 'path';
    if (h === 'tracks' || h === 'prep' || h === 'mock-interview' || h === 'me' || ['js-react', 'debug-ai', 'cs', 'behavioural'].includes(h)) return 'interview';
    if (h === 'problems' || h.startsWith('q-') || h === 'playground' || h === 'machine-coding' || h === 'tools' || h === 'practice') return 'practise';
    if (['learn', 'course', 'outline', 'patterns', 'js-deep', 'lld', 'lld-patterns', 'lld-finder', 'hld', 'hld-topics', 'hld-guide', 'fe-sd'].includes(h) || /^(p|j|d|t|f)-/.test(h) || LESSON_IDS().has(h)) return 'learn';
    return null;
  }
  function markNav() {
    const h = decodeURIComponent(location.hash.slice(1)), g = groupOf(h);
    document.querySelectorAll('.dd').forEach(d => d.classList.toggle('on', d.dataset.g === g));
    document.querySelectorAll('.ddp a, .mnav a').forEach(a => { const ah = a.getAttribute('href').slice(1); const on = ah === h || (ah === 'patterns' && h.startsWith('p-')) || (ah === 'problems' && h.startsWith('q-')) || (ah === 'js-deep' && h.startsWith('j-')) || (ah === 'lld' && (h.startsWith('d-') || h.startsWith('lld'))) || (ah === 'hld' && (h.startsWith('t-') || h === 'hld-topics' || h === 'hld-guide')) || (ah === 'fe-sd' && h.startsWith('f-')) || (ah === 'learn' && LESSON_IDS().has(h));
      a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const pb = $('pathBtn'); if (pb) pb.classList.toggle('on', g === 'path');
  }

  /* ---------- dropdown menus ---------- */
  function closeAll(except) { document.querySelectorAll('.dd.open').forEach(d => { if (d !== except) { d.classList.remove('open'); d.querySelector('.ddb').setAttribute('aria-expanded', 'false'); } }); }
  function initNav() {
    document.querySelectorAll('.dd').forEach(d => {
      const b = d.querySelector('.ddb');
      b.addEventListener('click', e => { e.stopPropagation(); const open = !d.classList.contains('open'); closeAll(d); d.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); if (open) { const f = d.querySelector('.ddp a'); if (f && e.detail === 0) f.focus(); } });
      d.addEventListener('keydown', e => { const items = [...d.querySelectorAll('.ddp a')], k = items.indexOf(document.activeElement);
        if (e.key === 'Escape') { closeAll(); b.focus(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); if (!d.classList.contains('open')) b.click(); (items[k + 1] || items[0]).focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); (items[k - 1] || items[items.length - 1]).focus(); } });
      d.querySelectorAll('.ddp a').forEach(a => a.addEventListener('click', () => closeAll()));
    });
    document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeAll(); });
    document.addEventListener('focusin', e => { if (!e.target.closest('.dd')) closeAll(); });
    // links that open a page and then scroll to a block on it
    document.addEventListener('click', e => { const a = e.target.closest('a[data-then]'); if (!a) return; const id = a.dataset.then; setTimeout(() => { const el = $(id); if (el) el.scrollIntoView({ block: 'start' }); }, 120); });
    // links that open a mock interview with the round already chosen
    document.addEventListener('click', e => { const a = e.target.closest('a[data-mock]'); if (!a) return; const [r, l] = a.dataset.mock.split(':'); setTimeout(() => { const R = $('mkround'), L = $('mklevel'); if (R) R.value = r; if (L && l) L.value = l; }, 150); });
    // links that open one playground design
    document.addEventListener('click', e => { const a = e.target.closest('a[data-sc]'); if (!a) return; const id = a.dataset.sc; setTimeout(() => { if (window.ZOpenSc) ZOpenSc(id); }, 150); });
  }

  /* ---------- remember what has been opened ---------- */
  function track() {
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^(p|d|t|f)-(.+)$/);
    const seen = J('zto-seen', {});
    if (m) { (seen[m[1]] = seen[m[1]] || {})[m[2]] = 1; S('zto-seen', seen); }
    else if (['hld-guide', 'machine-coding', 'behavioural', 'js-react', 'cs', 'fe-sd', 'playground'].includes(h)) { (seen.v = seen.v || {})[h] = 1; S('zto-seen', seen); }
  }

  /* ---------- search ---------- */
  let index = null;
  function buildIndex() {
    const out = [], add = (type, title, sub, href, extra) => out.push(Object.assign({ type, title, sub: sub || '', href, k: (title + ' ' + (sub || '')).toLowerCase() }, extra || {}));
    document.querySelectorAll('#list .li').forEach(li => add('Lesson', (li.querySelector('.t') || li).textContent.trim(), 'Animated lesson', '#' + li.dataset.id));
    (window.ZTO_PT || []).forEach(p => add('Pattern', p.t, p.spot.replace(/<[^>]+>/g, ''), '#p-' + p.id));
    (window.ZPROBS || []).forEach(p => add('Problem', p.id.replace(/^js-/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), ({ E: 'Easy', M: 'Medium', H: 'Hard' })[p.diff] + ' · ' + p.pat, '#q-' + p.id));
    (window.JSH || []).forEach(c => add('JavaScript', c.t, c.one, '#j-' + c.id));
    (window.LLD || []).forEach(c => add('LLD', c.t, c.one, '#d-' + c.id));
    (window.HLD_TOPICS || []).forEach(c => add('System design', c.t, c.sum, '#t-' + c.id));
    String(window.HLD_SCEN || '').split('\n').forEach(l => { const f = l.split('|'); if (f[0] && f[1]) add('Design to draw', f[1], f[8] || 'HLD playground', '#playground', { sc: f[0] }); });
    (window.FESD || []).forEach(c => add('Frontend design', c.t, c.one, '#f-' + c.id));
    [['Mock interview', 'A timed AI interviewer that scores you', '#mock-interview'], ['Your progress', 'Stats, streak and a weekly study plan', '#me'], ['How to think about system design', 'The HLD guide', '#hld-guide'], ['Machine coding', 'Build a working app in 90 minutes', '#machine-coding'], ['Behavioural round', 'STAR stories and project deep-dives', '#behavioural'], ['Pattern drill', 'Name the pattern in 30 seconds', '#patterns', { then: 'zdrill' }], ['My path', 'Your step-by-step plan', '#path']].forEach(([t, s, h, x]) => add('Page', t, s, h, x));
    return out;
  }
  function score(it, q) {
    const t = it.title.toLowerCase(); if (t === q) return 100; if (t.startsWith(q)) return 80; if (t.includes(q)) return 60;
    const words = q.split(/\s+/).filter(Boolean); if (words.every(w => it.k.includes(w))) return 40 - (it.type === 'Problem' ? 2 : 0); return 0;
  }
  function openSearch() {
    if (!index) index = buildIndex();
    const dlg = $('srch'); dlg.hidden = false; document.body.classList.add('noscroll');
    const inp = $('srchIn'); inp.value = ''; render(''); setTimeout(() => inp.focus(), 0);
  }
  function closeSearch() { $('srch').hidden = true; document.body.classList.remove('noscroll'); const b = $('searchBtn'); if (b && document.activeElement && $('srch').contains(document.activeElement)) b.focus(); }
  let sel = 0, cur = [];
  function render(q) {
    q = q.trim().toLowerCase();
    const res = $('srchRes');
    if (!q) { cur = index.filter(x => x.type === 'Page' || x.type === 'Pattern').slice(0, 12);
      res.innerHTML = `<p class="shint">Try “sliding window”, “closures”, “rate limiter” or “two sum”.</p>` + list(cur); }
    else { cur = index.map(x => [x, score(x, q)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 30).map(x => x[0]);
      res.innerHTML = cur.length ? list(cur) : `<p class="shint">Nothing matches “${esc(q)}”. Try a shorter word, or a pattern name like “heap”.</p>`; }
    sel = 0; hi();
  }
  const list = items => '<ul class="slist" role="listbox">' + items.map((x, i) => `<li role="option" id="so${i}"><a href="${x.href}"${x.sc ? ` data-sc="${x.sc}"` : ''}${x.then ? ` data-then="${x.then}"` : ''}><span class="st">${esc(x.type)}</span><b>${esc(x.title)}</b><span class="ss">${esc(x.sub).slice(0, 110)}</span></a></li>`).join('') + '</ul>';
  function hi() { document.querySelectorAll('#srchRes li').forEach((li, i) => { li.classList.toggle('sel', i === sel); li.setAttribute('aria-selected', i === sel); }); const el = $('so' + sel); if (el) { el.scrollIntoView({ block: 'nearest' }); $('srchIn').setAttribute('aria-activedescendant', 'so' + sel); } }
  function initSearch() {
    const b = $('searchBtn'); if (b) b.onclick = openSearch;
    const mb = $('msearch'); if (mb) mb.onclick = () => { $('mnav').classList.remove('open'); openSearch(); };
    $('srchIn').addEventListener('input', e => render(e.target.value));
    $('srchIn').addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(cur.length - 1, sel + 1); hi(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); hi(); }
      if (e.key === 'Enter') { const a = document.querySelector(`#so${sel} a`); if (a) { e.preventDefault(); a.click(); } }
    });
    $('srch').addEventListener('click', e => { if (e.target.id === 'srch' || e.target.closest('#srchX')) closeSearch(); if (e.target.closest('#srchRes a')) closeSearch(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('srch').hidden) { closeSearch(); return; }
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(); }
    });
  }

  /* ---------- level picker and path ---------- */
  const LEVELS = { new: ['I’m new to DSA', 'Start from arrays and the basics of speed, one picture at a time.'], prep: ['I’m preparing for interviews', 'Patterns, problems with tests and mock rounds, in the right order.'], senior: ['I’m an experienced engineer', 'Skip the basics: system design, LLD, hard problems and senior mocks.'] };
  const GOALS = { big: 'Google, Amazon, Microsoft or similar', india: 'Indian product companies (Flipkart, Swiggy, Razorpay…)', frontend: 'Frontend or startup roles', unsure: 'Not sure yet' };
  const GOAL_SHORT = { big: 'Google, Amazon, Microsoft or similar', india: 'Indian product companies', frontend: 'frontend or startup roles', unsure: '' };
  const WHEN = { soon: 'Within a month', mid: 'In 1–3 months', later: 'No date yet, I’m learning' };

  function pickerHTML() {
    const p = J('zto-path', null);
    if (p && p.level) {
      const nx = nextItem(p);
      return `<h2 class="ph">Welcome back</h2><p class="pwb">You chose “${esc(LEVELS[p.level][0])}”${p.goal !== 'unsure' ? ', aiming for ' + esc(GOAL_SHORT[p.goal]) : ''}.</p>
        <div class="pact">${nx ? `<a class="btn pri big" href="${nx.href}"${attrs(nx)}>Continue: ${esc(nx.t)}</a>` : ''}<a class="btn big" href="#path">Open my path</a></div>
        <button class="linkb" id="pkChange">Change my level or goal</button>`;
    }
    return `<h2 class="ph" id="pkH">Where are you starting from?</h2><div class="lv" role="group" aria-labelledby="pkH">${Object.entries(LEVELS).map(([k, [t, d]]) => `<button class="lvb" data-l="${k}" aria-pressed="false"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="ob" id="ob" hidden>
        <fieldset><legend>Which interviews are you aiming for?</legend><div class="chips2">${Object.entries(GOALS).map(([k, t]) => `<label><input type="radio" name="obg" value="${k}"${k === 'unsure' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>When is your interview?</legend><div class="chips2">${Object.entries(WHEN).map(([k, t]) => `<label><input type="radio" name="obw" value="${k}"${k === 'mid' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
        <button class="btn pri big" id="obGo">Show my path</button>
      </div>`;
  }
  function initPicker() {
    const host = $('start'); if (!host) return;
    host.innerHTML = pickerHTML();
    const ch = $('pkChange'); if (ch) ch.onclick = () => { const p = J('zto-path', {}); p.level = null; S('zto-path', p); initPicker(); host.querySelector('.lvb').focus(); };
    host.querySelectorAll('.lvb').forEach(b => b.onclick = () => {
      host.querySelectorAll('.lvb').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      const ob = $('ob'); ob.hidden = false; ob.dataset.l = b.dataset.l;
      if (b.dataset.l === 'senior') { const r = ob.querySelector('input[value="later"]'); }
      ob.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    });
    const go = $('obGo'); if (go) go.onclick = () => {
      const ob = $('ob'); const p = { level: ob.dataset.l, goal: ob.querySelector('input[name=obg]:checked').value, when: ob.querySelector('input[name=obw]:checked').value, at: Date.now() };
      S('zto-path', p); location.hash = 'path';
    };
  }

  // ----- path content -----
  const probs = () => window.ZPROBS || [];
  const patOf = P => window.ZThinkUI ? ZThinkUI.patOf(P) : null;
  const ptT = id => ((window.ZTO_PT || []).find(p => p.id === id) || { t: id }).t;
  const lessonT = id => { const li = document.querySelector(`#list .li[data-id="${id}"] .t`); return li ? li.textContent.trim() : id; };
  const jsT = id => ((window.JSH || []).find(c => c.id === id) || { t: id }).t;
  const lldT = id => ((window.LLD || []).find(c => c.id === id) || { t: id }).t;
  const hldT = id => ((window.HLD_TOPICS || []).find(c => c.id === id) || { t: id }).t;
  const feT = id => ((window.FESD || []).find(c => c.id === id) || { t: id }).t;
  const scT = id => { const l = String(window.HLD_SCEN || '').split('\n').find(x => x.startsWith(id + '|')); return l ? l.split('|')[1] : id; };
  const pname = id => id.replace(/^js-/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
  const L = id => ({ k: 'lesson', id, t: lessonT(id), href: '#' + id, kind: 'Watch' });
  const PT = id => ({ k: 'pattern', id, t: ptT(id), href: '#p-' + id, kind: 'Pattern' });
  const Q = id => { const P = probs().find(p => p.id === id); return { k: 'problem', id, t: pname(id), href: '#q-' + id, kind: P ? ({ E: 'Easy', M: 'Medium', H: 'Hard' })[P.diff] : 'Problem' }; };
  const JS = id => ({ k: 'js', id, t: jsT(id), href: '#j-' + id, kind: 'Read' });
  const D = id => ({ k: 'lld', id, t: lldT(id), href: '#d-' + id, kind: 'LLD' });
  const T = id => ({ k: 'hld', id, t: hldT(id), href: '#t-' + id, kind: 'Concept' });
  const FE = id => ({ k: 'fe', id, t: feT(id), href: '#f-' + id, kind: 'Read' });
  const SC = id => ({ k: 'sc', id, t: 'Draw: ' + scT(id), href: '#playground', sc: id, kind: 'Design' });
  const V = (id, t, kind) => ({ k: 'view', id, t, href: '#' + id, kind: kind || 'Read' });
  const MOCK = (round, level, t) => ({ k: 'mock', id: round + ':' + level, t, href: '#mock-interview', mock: round + ':' + level, kind: 'Mock' });
  const DRILL = n => ({ k: 'drill', id: 'drill' + n, n, t: `Get ${n} right in the pattern drill`, href: '#patterns', then: 'zdrill', kind: 'Drill' });
  const BIGO = { k: 'bigo', id: 'bigo', t: 'How fast is fast enough? (Big-O in 3 minutes)', href: '#path', kind: 'Read', inline: true };
  const pick = (pat, diff, n) => probs().filter(P => patOf(P) === pat && P.diff === diff).slice(0, n).map(P => Q(P.id));
  const attrs = it => (it.sc ? ` data-sc="${it.sc}"` : '') + (it.then ? ` data-then="${it.then}"` : '') + (it.mock ? ` data-mock="${it.mock}"` : '');

  function stagesFor(p) {
    const fe = p.goal === 'frontend', big = p.goal === 'big';
    if (p.level === 'new') return [
      { t: 'See how algorithms work', why: 'Three short lessons you watch step by step. They teach the habit everything else uses: start simple, spot the repeated work, remove it.', items: [L('two-sum'), L('two-pointers'), L('binary-search'), BIGO] },
      { t: 'Learn your first six patterns', why: 'Most interview questions are one of a few shapes. Watch each one solve a real problem, then check the five ways.', items: ['hash-map', 'two-pointers', 'sliding-window', 'binary-search', 'monotonic-stack', 'tree-dfs'].map(PT) },
      { t: 'Solve your first problems', why: 'Easy problems for the patterns you just learned. Use “Think first” before you code.', items: ['hash-map', 'two-pointers', 'sliding-window', 'binary-search', 'monotonic-stack', 'tree-dfs'].flatMap(x => pick(x, 'E', 2)) },
      { t: 'Train your eye', why: 'Spotting the pattern fast is the skill that makes new problems feel familiar.', items: [DRILL(10)] },
      ...(fe ? [{ t: 'JavaScript you’ll be asked about', why: 'Frontend interviews test the language itself.', items: ['types', 'equality', 'scope-hoisting', 'closures', 'this', 'promises'].map(JS) }] : []),
      { t: 'Grow to the next level', why: 'Six more patterns and the lessons that go with them. After this, switch your level to “preparing for interviews”.', items: [...['prefix-sum', 'fast-slow', 'reversal', 'tree-bfs', 'heaps', 'graph-traversal'].map(PT), L('backtracking'), L('dp-intro')] }
    ];
    if (p.level === 'prep') return [
      { t: 'Find your gaps', why: 'A quick drill and one mock round tell you where to spend your time.', items: [DRILL(10), MOCK('dsa', 'sde1', 'Mock interview: coding round')] },
      { t: 'All 25 patterns', why: 'Watch each one, then do “Always check these 5 ways” before reading the answer.', items: (window.ZTO_PT || []).map(x => PT(x.id)) },
      { t: 'Medium problems, thinking first', why: 'Two per core pattern. Write your plan in plain words before any code.', items: ['hash-map', 'two-pointers', 'sliding-window', 'prefix-sum', 'binary-search', 'monotonic-stack', 'tree-dfs', 'tree-bfs', 'heaps', 'graph-traversal', 'backtracking', 'dp'].flatMap(x => pick(x, 'M', 2)) },
      fe ? { t: 'Frontend rounds', why: 'Language depth, polyfills and UI design are what frontend loops test.', items: [...['closures', 'this', 'event-loop', 'promises', 'async-await'].map(JS), Q('js-debounce'), Q('js-promise-all'), Q('js-deep-clone'), ...['framework', 'autocomplete', 'news-feed'].map(FE), V('js-react', 'React and JS interview questions')] }
         : { t: 'Design rounds', why: 'Low-level design and a first look at system design.', items: [...['srp', 'ocp', 'strategy', 'observer', 'factory-method'].map(D), L('parking-lot'), V('machine-coding', 'Machine coding: build an app in 90 minutes', 'Practise'), V('hld-guide', 'How to think about system design'), ...['scalability', 'caching', 'load-balancing-deep', 'sharding'].map(T), SC('url-shortener')] },
      { t: 'Interview practice', why: 'Do one round of each, then repeat the weakest every week.', items: [MOCK('dsa', 'sde2', 'Mock: coding round'), MOCK(fe ? 'js' : 'lld', 'sde2', fe ? 'Mock: JavaScript round' : 'Mock: low-level design'), MOCK('hld', 'sde2', 'Mock: system design'), MOCK('beh', 'sde2', 'Mock: behavioural'), V('behavioural', 'Prepare your STAR stories')] }
    ];
    return [
      { t: 'Baseline mock rounds', why: 'Find out quickly what still holds up and what is rusty.', items: [MOCK('hld', 'senior', 'Mock: system design (senior)'), MOCK('dsa', 'senior', 'Mock: coding (senior)')] },
      { t: 'System design in depth', why: 'Senior loops are decided here: trade-offs, numbers and failure handling.', items: [V('hld-guide', 'How to think about system design'), ...['consistency', 'cap', 'replication', 'sharding', 'consensus', 'kafka', 'delivery', 'cache-problems'].map(T), ...['url-shortener', 'facebook-feed', 'whatsapp', 'rate-limiter'].map(SC)] },
      fe ? { t: 'Frontend architecture', why: 'Senior frontend rounds go deep on rendering, state and performance.', items: [...(window.FESD || []).map(f => FE(f.id)), L('react-render'), L('state-scale'), L('web-perf')] }
         : { t: 'LLD and machine coding', why: 'Clean object models, concurrency and extensibility.', items: [...['srp', 'ocp', 'dip', 'strategy', 'observer', 'decorator', 'state'].map(D), L('concurrency-lld'), L('rate-limiter-lld'), V('machine-coding', 'Machine coding: build an app in 90 minutes', 'Practise')] },
      { t: 'Hard problems', why: 'Keep the coding round sharp with hard problems across patterns.', items: probs().filter(P => P.diff === 'H' && P.pat !== 'JavaScript').slice(0, 12).map(P => Q(P.id)) },
      { t: 'Senior full-stack', why: 'The questions senior engineers get about the systems they’ve run.', items: ['event-loop', 'node-scale', 'auth', 'web-perf', 'cicd', ...(big ? ['java-jvm'] : ['ts-types'])].map(L) },
      { t: 'Final rounds', why: 'Leadership and project deep-dives carry real weight at this level.', items: [V('behavioural', 'Project deep-dive and leadership stories'), MOCK('beh', 'senior', 'Mock: behavioural (senior)'), MOCK('hld', 'senior', 'Mock: system design again')] }
    ];
  }
  function trim(stages, when) { if (when !== 'soon') return stages; return stages.map(s => Object.assign({}, s, { items: s.items.slice(0, Math.max(1, Math.ceil(s.items.length * 0.6))) })); }
  function isDone(it) {
    const seen = J('zto-seen', {}), code = J('zto-code', {}), v1 = J('zto-v1', { done: {} }), jsh = J('zto-jsh-done', {}), mocks = J('zto-mocks', []), drill = J('zto-drill', { ok: 0 }), play = J('zto-play', { d: {} });
    switch (it.k) {
      case 'lesson': return !!(v1.done || {})[it.id];
      case 'pattern': return !!(seen.p || {})[it.id];
      case 'problem': return !!(code.solved || {})[it.id];
      case 'js': return !!jsh[it.id];
      case 'lld': return !!(seen.d || {})[it.id];
      case 'hld': return !!(seen.t || {})[it.id];
      case 'fe': return !!(seen.f || {})[it.id];
      case 'view': return !!(seen.v || {})[it.id];
      case 'sc': { const s = (play.d || {})[it.id]; return !!(s && s.board && s.board.nodes && s.board.nodes.length > 1); }
      case 'mock': { const [r, l] = it.id.split(':'); return mocks.some(m => m.round === r && (!l || m.level === l)); }
      case 'drill': return (drill.ok || 0) >= it.n;
      case 'bigo': return !!(seen.v || {}).bigo;
    }
    return false;
  }
  function nextItem(p) { const st = trim(stagesFor(p), p.when); for (const s of st) for (const it of s.items) if (!isDone(it)) return it; return null; }

  function renderPath() {
    const root = $('pathRoot'); if (!root) return;
    const p = J('zto-path', null);
    if (!p || !p.level) { root.innerHTML = `<h1 class="pt">Your path</h1><p class="lead">Answer three quick questions and you’ll get a step-by-step plan that matches your level and your interview date.</p><div id="pathPick" class="pathpick"></div>`;
      const host = $('pathPick'); host.id = 'start'; initPicker(); return; }
    const st = trim(stagesFor(p), p.when);
    const all = st.flatMap(s => s.items), done = all.filter(isDone).length, nx = nextItem(p);
    root.innerHTML = `<div class="phead"><div><h1 class="pt">Your path</h1>
        <p class="psum">${esc(LEVELS[p.level][0])}. ${p.goal === 'unsure' ? 'No target company yet' : 'Aiming for ' + esc(GOAL_SHORT[p.goal])}. ${p.when === 'later' ? 'No interview date yet' : 'Interview ' + esc(WHEN[p.when].toLowerCase())}.${p.when === 'soon' ? ' Trimmed to the must-dos.' : ''} <button class="linkb" id="pathChange">Change</button></p></div>
        <div class="pprog" aria-label="${done} of ${all.length} done"><b>${done}<span>/${all.length}</span></b><div class="bar"><i style="width:${all.length ? done / all.length * 100 : 0}%"></i></div><span>steps done</span></div></div>
      ${nx ? `<a class="pnext" href="${nx.href}"${attrs(nx)}><span>Next up</span><b>${esc(nx.t)}</b></a>` : `<div class="pnext done"><span>All done</span><b>You’ve finished this path. Switch to the next level, or keep doing weekly mock rounds.</b></div>`}
      <ol class="stages">${st.map((s, si) => { const d = s.items.filter(isDone).length, full = d === s.items.length, current = nx && s.items.includes(nx);
        const rows = items => `<ul class="items">${items.map(it => { const ok = isDone(it), isNext = nx && it === nx; return `<li class="${ok ? 'ok' : ''}${isNext ? ' nx' : ''}">${it.inline ? `<details class="bigo"${isNext ? ' open' : ''}><summary><span class="ck" aria-hidden="true"></span><span class="ik">${esc(it.kind)}</span><span class="it">${esc(it.t)}</span>${ok ? '<span class="sr">done</span>' : ''}</summary>${BIGO_HTML}</details>` : `<a href="${it.href}"${attrs(it)}><span class="ck" aria-hidden="true"></span><span class="ik">${esc(it.kind)}</span><span class="it">${esc(it.t)}</span>${ok ? '<span class="sr">done</span>' : ''}</a>`}</li>`; }).join('')}</ul>`;
        const head = `<div class="sh"><h2>${esc(s.t)}</h2><span class="sc">${d} of ${s.items.length}</span></div>`;
        if (current || s.items.length <= 5) return `<li class="stage${full ? ' full' : ''}">${head}<p class="sw">${esc(s.why)}</p>${rows(s.items)}</li>`;
        return `<li class="stage${full ? ' full' : ''}">${head}<details class="sd"><summary><p class="sw">${esc(s.why)}</p><span class="shw">${full ? 'Show the ' + s.items.length + ' steps you finished' : 'Show all ' + s.items.length + ' steps'}</span></summary>${rows(s.items)}</details></li>`; }).join('')}</ol>`;
    $('pathChange').onclick = () => { const q = J('zto-path', {}); q.level = null; S('zto-path', q); renderPath(); };
    const bd = root.querySelector('details.bigo'); if (bd) bd.addEventListener('toggle', () => { if (bd.open) { const seen = J('zto-seen', {}); (seen.v = seen.v || {}).bigo = 1; S('zto-seen', seen); } });
  }
  const BIGO_HTML = `<div class="bigoc"><p>Interviewers judge a solution by how its running time grows with the input size <b>n</b>. Read the limits in the question and aim for the speed in the right-hand column.</p>
    <table><thead><tr><th scope="col">If n is up to</th><th scope="col">Aim for</th><th scope="col">Usually means</th></tr></thead><tbody>
    <tr><td>10 to 20</td><td>O(2ⁿ) or O(n!)</td><td>Try every option: backtracking</td></tr>
    <tr><td>500</td><td>O(n³)</td><td>Three nested loops</td></tr>
    <tr><td>5,000</td><td>O(n²)</td><td>Two nested loops, or 2D DP</td></tr>
    <tr><td>100,000 to 1,000,000</td><td>O(n log n) or O(n)</td><td>Sort once, or one pass with a map, pointers or a heap</td></tr>
    <tr><td>Bigger, or a huge range of values</td><td>O(log n) or O(1)</td><td>Binary search, or maths</td></tr></tbody></table>
    <p>A computer does roughly 100 million simple steps a second, which is where these limits come from.</p></div>`;

  /* ---------- hero demo ---------- */
  function heroDemo() {
    const host = $('heroViz'); if (!host || !window.ZViz || !window.ZTHINK || host.dataset.done) return;
    host.dataset.done = '1';
    const ctl = ZViz.mount(host, window.ZTHINK['two-pointers'], { compact: true, speed: 2000 });
    if (ctl && !reduced) setTimeout(() => { if (host.isConnected && document.visibilityState === 'visible' && !location.hash.slice(1)) ctl.play(); }, 1200);
  }

  function onRoute() {
    markNav(); track();
    const h = location.hash.slice(1);
    if (h === 'path') renderPath();
    if (!h || h === 'home' || h === 'top' || h === 'start' || h === 'inside') initPicker();
  }
  window.addEventListener('hashchange', () => setTimeout(onRoute, 0));
  window.ZUX = { renderPath, initPicker, openSearch, stagesFor, isDone };
  function boot() { initNav(); initSearch(); initPicker(); heroDemo(); onRoute(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
