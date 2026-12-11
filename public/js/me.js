/* My progress: stats across every part of the site, streak, weak areas and a study plan. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function streak(act) {
    let n = 0; const d = new Date();
    if (!act[day(d)]) d.setDate(d.getDate() - 1);
    while (act[day(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function heat(act) {
    const cells = []; const d = new Date(); d.setDate(d.getDate() - 83);
    for (let i = 0; i < 84; i++) { const k = day(d), a = act[k], n = a ? Object.values(a).reduce((x, y) => x + y, 0) : 0; cells.push(`<i class="h${n ? Math.min(4, 1 + Math.floor(n / 3)) : 0}" title="${k}: ${n} actions"></i>`); d.setDate(d.getDate() + 1); }
    return `<div class="heat" role="img" aria-label="Activity over the last 12 weeks">${cells.join('')}</div>`;
  }
  function render() {
    const code = J('zto-code', { solved: {}, tried: {} }), probs = window.ZPROBS || [];
    const solved = probs.filter(p => code.solved && code.solved[p.id]);
    const jsh = J('zto-jsh-done', {}), jshN = Object.keys(jsh).length, jshT = (window.JSH || []).length;
    const v1 = J('zto-v1', { done: {} }), lessons = Object.keys(v1.done || {}).length;
    const play = J('zto-play', { d: {} }), designs = Object.entries(play.d || {}).filter(([, s]) => s.board && s.board.nodes && s.board.nodes.length > 1).length;
    const levelsDone = Object.values(play.d || {}).reduce((s, x) => s + (x.done || []).filter(Boolean).length, 0);
    const mocks = J('zto-mocks', []), act = J('zto-activity', {});
    const avg = mocks.length ? (mocks.reduce((s, m) => s + (Number(m.overall) || 0), 0) / mocks.length).toFixed(1) : '—';
    const byPat = {}; probs.forEach(p => { byPat[p.pat] = byPat[p.pat] || [0, 0]; byPat[p.pat][1]++; if (code.solved && code.solved[p.id]) byPat[p.pat][0]++; });
    const tried = Object.keys(code.tried || {}).filter(id => !(code.solved || {})[id]).map(id => probs.find(p => p.id === id)).filter(Boolean);
    const weakPats = Object.entries(byPat).filter(([pat, [s, t]]) => s < t).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 4).map(([p]) => p);
    const mockWeak = {}; mocks.slice(0, 6).forEach(m => (m.card && m.card.scores || []).forEach(s => { if ((+s.score) <= 2) mockWeak[s.area] = (mockWeak[s.area] || 0) + 1; }));
    const tile = (n, l, sub) => `<div class="mt"><b>${n}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
    $('mestats').innerHTML = tile(solved.length + '<small>/' + probs.length + '</small>', 'Problems solved', ['E', 'M', 'H'].map(d => solved.filter(p => p.diff === d).length + ' ' + { E: 'easy', M: 'medium', H: 'hard' }[d]).join(' · ')) +
      tile(streak(act) + (streak(act) === 1 ? ' day' : ' days'), 'Current streak', Object.keys(act).length + ' active days in total') +
      tile(lessons, 'Lessons completed', jshN + '/' + jshT + ' JavaScript chapters') +
      tile(designs, 'HLD designs drawn', levelsDone + ' levels judged “just right”') +
      tile(mocks.length, 'AI mock interviews', 'average score ' + avg + ' / 4');
    $('meheat').innerHTML = heat(act);
    $('mepat').innerHTML = Object.entries(byPat).map(([p, [s, t]]) => `<div class="pbar"><span>${esc(p)}</span><i><s style="width:${Math.round(s / t * 100)}%"></s></i><b>${s}/${t}</b></div>`).join('');
    const weak = [];
    if (tried.length) weak.push(`Unfinished problems: ${tried.slice(0, 4).map(p => `<a href="#q-${p.id}">${esc(p.id.replace(/^js-/, ''))}</a>`).join(', ')}`);
    if (weakPats.length) weak.push(`Patterns with the most left to do: ${weakPats.map(esc).join(', ')}`);
    if (Object.keys(mockWeak).length) weak.push(`Low scores in recent mocks: ${Object.keys(mockWeak).map(esc).join(', ')}`);
    $('meweak').innerHTML = weak.length ? '<ul>' + weak.map(w => `<li>${w}</li>`).join('') + '</ul>' : '<p class="meta">Solve a few problems or take a mock interview, and your weak spots will show up here.</p>';
    plan();
  }

  /* ---------- study plan ---------- */
  const TRACKS = {
    fullstack: ['dsa', 'js', 'lld', 'hld', 'beh'], frontend: ['dsa', 'js', 'fe', 'lld', 'beh'], backend: ['dsa', 'lld', 'hld', 'js', 'beh'],
  };
  const BLOCKS = {
    dsa: [['Arrays & hashing', 'Two pointers', 'Sliding window'], ['Stack', 'Binary search', 'Linked list'], ['Trees', 'Heap', 'Backtracking'], ['Graphs', 'Advanced graphs', 'Intervals'], ['DP 1D', 'DP 2D', 'Greedy']],
    js: ['#j-types', '#j-closures', '#j-this', '#j-promises', '#j-event-loop', '#j-dom', '#j-events', '#j-fetch'],
  };
  function makePlan(cfg) {
    const start = new Date(), end = new Date(cfg.date + 'T00:00:00');
    const weeks = Math.max(1, Math.min(16, Math.round((end - start) / (7 * 864e5))));
    const order = TRACKS[cfg.role] || TRACKS.fullstack, out = [];
    for (let w = 0; w < weeks; w++) {
      const f = weeks === 1 ? 1 : w / (weeks - 1), items = [];
      const pats = BLOCKS.dsa[Math.min(4, Math.floor(f * 5))];
      items.push(['dsa', `Solve ${Math.max(4, Math.round(cfg.hours * 1.5))} problems in ${pats.join(', ')}`, '#problems']);
      if (f < 0.5 && order.includes('js')) items.push(['js', 'Read 4–5 JavaScript chapters and do their quizzes', '#js-deep']);
      if (order.includes('fe') && f >= 0.3 && f < 0.8) items.push(['fe', 'Work through two frontend system design walkthroughs', '#fe-sd']);
      if (f >= 0.2 && f < 0.7) items.push(['lld', 'Learn 5 design patterns, then one machine-coding problem', '#lld-patterns']);
      if (order.includes('hld') && f >= 0.4) items.push(['hld', 'Read 6 HLD concepts, then build two playground designs at all three levels', '#playground']);
      if (f >= 0.5) items.push(['mock', `Take ${f > 0.8 ? 3 : 1} AI mock interview${f > 0.8 ? 's' : ''} and fix the top weakness`, '#mock-interview']);
      if (f >= 0.7) items.push(['beh', 'Write 6 STAR stories and rehearse two in a behavioural mock', '#behavioural']);
      out.push({ w: w + 1, items });
    }
    return { cfg, weeks: out, made: ZTO.today(), checks: {} };
  }
  function plan() {
    const P = J('zto-plan', null);
    if (!P) { $('meplan').innerHTML = '<p class="meta">No plan yet. Fill in the form to get a week-by-week plan.</p>'; return; }
    const startD = new Date(P.made + 'T00:00:00'), wk = Math.max(0, Math.floor((Date.now() - startD) / (7 * 864e5)));
    $('meplan').innerHTML = `<p class="meta">${P.weeks.length}-week plan for a ${esc(P.cfg.role)} role, ${esc(String(P.cfg.hours))} hours a day, interviews from ${esc(P.cfg.date)}.</p>` +
      P.weeks.map((w, i) => `<details class="mweek" ${i === Math.min(wk, P.weeks.length - 1) ? 'open' : ''}><summary>Week ${w.w}${i === wk ? ' · this week' : ''}</summary><ul>${w.items.map((it, j) => { const k = i + '-' + j; return `<li><label><input type="checkbox" data-pk="${k}" ${P.checks[k] ? 'checked' : ''}> ${esc(it[1])}</label> <a href="${it[2]}">Open</a></li>`; }).join('')}</ul></details>`).join('');
  }
  document.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.pk; if (!k) return;
    const P = J('zto-plan', null); if (!P) return; P.checks[k] = e.target.checked; localStorage.setItem('zto-plan', JSON.stringify(P)); ZTO.touch('plan');
  });
  document.addEventListener('click', e => {
    if (e.target.closest('#mkplan')) {
      const date = $('mpdate').value; if (!date) { $('mpdate').focus(); return; }
      localStorage.setItem('zto-plan', JSON.stringify(makePlan({ date, hours: +$('mphours').value, role: $('mprole').value })));
      plan();
    }
  });
  const d = new Date(); d.setDate(d.getDate() + 42); if ($('mpdate')) $('mpdate').value = day(d);
  ZTO.on(s => {
    const chip = $('syncChip'), txt = { local: ZTO.mode === 'server' ? 'Progress is saved in this browser only. Sign in to keep it in your account and use it on any device.' : ZTO.mode === 'claude' ? 'Progress is saved in this browser only. Open this page on claude.ai while signed in to sync it across your devices.' : 'Progress is saved in this browser only.', syncing: 'Syncing your progress…', synced: 'Your progress is saved to your account and syncs across devices.', error: 'Couldn’t reach your account just now; progress is saved in this browser and will sync later.', pulled: 'Loaded newer progress from your other device.' }[s];
    if (chip && txt) { chip.textContent = txt; chip.className = 'sync ' + s; }
    if (s === 'pulled') { const b = $('syncReload'); if (b) b.hidden = false; render(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('#syncReload')) location.reload(); });
  addEventListener('hashchange', () => { if (location.hash === '#me') render(); });
  render();
})();
