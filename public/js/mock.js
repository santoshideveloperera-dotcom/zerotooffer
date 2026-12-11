/* AI mock interviews: timed interviewer chat with optional voice, scorecard and history. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ROUNDS = {
    dsa: { name: 'DSA coding', scratch: true, guide: 'Ask ONE data-structures-and-algorithms problem suited to the level (two for 60 minutes), in your own words, with one small example. Expect the candidate to clarify, propose a brute force, improve it, state time/space complexity, write JavaScript in the scratchpad and dry-run it. Probe edge cases. If they are stuck for a while, give a small nudge, never the answer.', areas: ['Problem solving', 'Coding', 'Complexity analysis', 'Testing and edge cases', 'Communication'] },
    js: { name: 'JavaScript and frontend', scratch: true, guide: 'Mix 2–3 short JavaScript fundamentals questions (closures, this, the event loop, promises, prototypes) with ONE small coding task (e.g. a debounce, a Promise.all polyfill, deep clone or a small React component) and one frontend performance or browser question. Ask follow-ups that test depth.', areas: ['JavaScript fundamentals', 'Browser and performance', 'Coding', 'React and UI architecture', 'Communication'] },
    lld: { name: 'Low-level design', scratch: true, guide: 'Run a machine-coding style low-level design round (e.g. parking lot, splitwise, elevator, rate limiter, library system — pick one). Expect requirements clarification, core entities and classes, relationships, key methods, SOLID principles and design patterns, extensibility, and concurrency concerns. Ask how they would add a new feature.', areas: ['Requirements', 'Object modelling', 'Design patterns and SOLID', 'Extensibility', 'Communication'] },
    hld: { name: 'System design (HLD)', scratch: false, guide: 'Run a system design round on one well-known product (e.g. URL shortener, news feed, chat, ride hailing, notification system — pick one fitting the level). Drive through functional and non-functional requirements, back-of-the-envelope estimates, APIs, data model, high-level architecture, then 1–2 deep dives (scaling, caching, consistency, failure handling). Push on trade-offs and numbers.', areas: ['Requirements and scoping', 'Estimation', 'Architecture', 'Deep dive and trade-offs', 'Communication'] },
    beh: { name: 'Behavioural', scratch: false, guide: 'Ask 3–4 behavioural questions (ownership, conflict, failure, influence without authority, a hard technical decision). After each answer, probe with 1–2 follow-ups for specifics: their own actions, numbers, outcome, what they learned. Coach toward the STAR format only at the end.', areas: ['Ownership', 'Collaboration and conflict', 'Impact and results', 'Self-awareness', 'Communication'] },
  };
  const LEVELS = { sde1: 'SDE-1 / fresher', sde2: 'SDE-2 (2–5 years)', senior: 'Senior (5+ years)' };
  let S = null, timer = null, speakOn = false, tts = null, dict = null, listening = false;
  const hist = () => { try { return JSON.parse(localStorage.getItem('zto-mocks') || '[]'); } catch (e) { return []; } };
  const saveHist = h => { try { localStorage.setItem('zto-mocks', JSON.stringify(h.slice(0, 50))); } catch (e) {} };

  function setupView() {
    clearInterval(timer); S = null;
    $('mkbody').innerHTML = `<div class="mksetup">
      <label class="field">Round<select id="mkround">${Object.entries(ROUNDS).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('')}</select></label>
      <label class="field">Level<select id="mklevel">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${k === 'sde2' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Length<select id="mkmin"><option value="30">30 minutes</option><option value="45" selected>45 minutes</option><option value="60">60 minutes</option></select></label>
      <label class="field">Focus (optional)<input id="mkfocus" placeholder="e.g. product company, graphs, payments, React" maxlength="120"></label>
      <label class="mkchk"><input type="checkbox" id="mkspeak"> Read the interviewer’s questions aloud</label>
      <button class="btn pri" id="mkstart">Start interview</button>
      <p class="meta" id="mkavail">The interviewer is Claude, playing a strict but fair interviewer. Your answers are sent to it to reply and to score you.</p></div>`;
    ZTO.aiAvailable().then(ok => { if (!ok) { $('mkavail').textContent = 'AI mock interviews need this page opened on claude.ai while signed in. Meanwhile, use Score your mock under Tools with a friend.'; $('mkstart').disabled = true; } });
    ZTO.cap('tts').then(t => { tts = t; if (!t) { const l = $('mkspeak'); if (l) l.closest('label').hidden = true; } });
    renderHist();
  }
  function renderHist() {
    const h = hist();
    $('mkhist').innerHTML = h.length ? `<h3>Your past interviews</h3>` + h.map((m, i) => `<details class="mkh"><summary><b>${esc(m.verdict || '—')}</b> · ${esc(ROUNDS[m.round] ? ROUNDS[m.round].name : m.round)} · ${esc(LEVELS[m.level] || '')} · ${esc(m.date)}${m.overall ? ' · ' + esc(String(m.overall)) + '/4' : ''}</summary>${m.card ? cardHtml(m.card) : ''}</details>`).join('') : '';
  }
  const sys = () => {
    const R = ROUNDS[S.round];
    return `You are an experienced interviewer at a top product company (think Google, Microsoft, Atlassian, Nutanix, Flipkart) conducting a ${S.min}-minute ${R.name} interview for a ${LEVELS[S.level]} software engineer.${S.focus ? ' Focus: ' + S.focus + '.' : ''}
Rules: stay in character as the interviewer for the whole conversation. Speak in short turns (under 90 words), ask one thing at a time, and never give away full solutions. React to what the candidate actually said: probe weak spots, ask "why" and "what if", raise the bar when they do well. Be warm but neutral; don't praise every answer. Plain text only, no markdown headings or bullet lists.
Round plan: ${R.guide}
The candidate's code, if any, arrives inside [Scratchpad] blocks. Time remaining is given in [Clock] notes; when under 5 minutes, start wrapping up and invite their questions.`;
  };
  async function start() {
    S = { round: $('mkround').value, level: $('mklevel').value, min: +$('mkmin').value, focus: $('mkfocus').value.trim(), msgs: [], startAt: Date.now() };
    speakOn = $('mkspeak') && $('mkspeak').checked;
    const R = ROUNDS[S.round];
    $('mkbody').innerHTML = `<div class="mkbar"><b>${esc(R.name)}</b><span class="meta">${esc(LEVELS[S.level])}</span><span class="mkclock" id="mkclock"></span><button class="btn" id="mkend">End and get feedback</button></div>
      <div class="mkchat" id="mkchat" aria-live="polite"></div>
      ${R.scratch ? '<details class="mkscratch" open><summary>Scratchpad (shared with the interviewer)</summary><textarea id="mkcode" spellcheck="false" placeholder="// write code or notes here"></textarea></details>' : ''}
      ${S.round === 'hld' ? '<label class="mkchk"><input type="checkbox" id="mkattach"> Attach my current playground design to my next message</label>' : ''}
      <div class="mkin"><textarea id="mkmsg" rows="3" placeholder="Answer, think aloud, or ask a clarifying question. Enter sends, Shift+Enter for a new line."></textarea>
      <div class="mkbtns"><button class="btn" id="mkmic" hidden aria-pressed="false">🎙 Speak</button><button class="btn pri" id="mksend">Send</button></div></div>`;
    ZTO.cap('dictation').then(d => { dict = d; const b = $('mkmic'); if (d && b) { b.hidden = false; d.onFinal(({ text }) => { const m = $('mkmsg'); m.value = (m.value ? m.value + ' ' : '') + text; }); d.onState(({ state }) => { listening = state === 'listening'; const bb = $('mkmic'); if (bb) { bb.textContent = listening ? '■ Stop' : '🎙 Speak'; bb.setAttribute('aria-pressed', String(listening)); } }); } });
    tick(); timer = setInterval(tick, 1000);
    await turn('[Clock] ' + S.min + ' minutes. Start the interview: greet me in one line and give me the first question.');
  }
  function left() { return Math.max(0, S.min * 60 - Math.floor((Date.now() - S.startAt) / 1000)); }
  function tick() { if (!S) return; const l = left(), c = $('mkclock'); if (c) { c.textContent = String(Math.floor(l / 60)).padStart(2, '0') + ':' + String(l % 60).padStart(2, '0'); c.classList.toggle('low', l < 300); } if (l === 0) { clearInterval(timer); finish(); } }
  function bubble(role, text) {
    const d = document.createElement('div'); d.className = 'mkm ' + role;
    const who = document.createElement('b'); who.textContent = role === 'assistant' ? 'Interviewer' : 'You';
    const p = document.createElement('p'); p.textContent = text;
    d.append(who, p); $('mkchat').append(d); d.scrollIntoView({ block: 'nearest' }); return p;
  }
  async function turn(userText, shown) {
    if (shown) bubble('user', shown);
    S.msgs.push({ role: 'user', content: userText });
    const p = bubble('assistant', '…'); $('mksend').disabled = true;
    try {
      const input = [{ role: 'user', content: sys() + '\n\n' + S.msgs[0].content }, ...S.msgs.slice(1)];
      const r = await ZTO.ask(input, { cache: false, onText: ({ text }) => { p.textContent = text; } });
      p.textContent = r.text; S.msgs.push({ role: 'assistant', content: r.text }); ZTO.touch('mock');
      if (speakOn && tts) tts.speak(r.text.slice(0, 1900)).catch(() => {});
    } catch (e) { p.textContent = ZTO.aiError(e); S.msgs.pop(); }
    const b = $('mksend'); if (b) b.disabled = false;
  }
  function send() {
    const m = $('mkmsg'); const text = m.value.trim(); if (!text || !S) return; m.value = '';
    let full = '[Clock] ' + Math.ceil(left() / 60) + ' minutes left.\n' + text;
    const code = $('mkcode'); if (code && code.value.trim()) full += '\n[Scratchpad]\n' + code.value.slice(0, 5000) + '\n[/Scratchpad]';
    const at = $('mkattach'); if (at && at.checked && window.ZPlaySummary) { full += '\n[My design]\n' + window.ZPlaySummary() + '\n[/My design]'; at.checked = false; }
    turn(full, text);
  }
  async function finish() {
    if (!S || S.ending) return; S.ending = true; clearInterval(timer);
    if (dict && listening) dict.stop().catch(() => {});
    if (tts) try { tts.stop(); } catch (e) {}
    const R = ROUNDS[S.round];
    $('mkbody').insertAdjacentHTML('beforeend', '<p class="meta" id="mkscoring">Writing your scorecard…</p>');
    const transcript = S.msgs.slice(1).map(m => (m.role === 'assistant' ? 'Interviewer: ' : 'Candidate: ') + m.content).join('\n\n').slice(-24000);
    const prompt = `You were the interviewer in this ${R.name} interview for a ${LEVELS[S.level]} role. Write an honest, calibrated scorecard like a real hiring committee packet. Score each area 1–4 (1 = clear gap, 2 = below the bar, 3 = meets the bar, 4 = exceeds). If the candidate said little, score low and say so.
Areas: ${R.areas.join(', ')}.
Return JSON only: {"verdict":"Strong hire|Hire|Lean hire|Lean no hire|No hire","overall":number 1-4 with one decimal,"summary":"2 sentences","scores":[{"area":string,"score":1-4,"note":"one sentence with specific evidence from the transcript"}],"strengths":[3 short strings],"improve":[3 short, specific, actionable strings],"practice":[3 specific things to practise next]}.
Transcript:
${transcript || '(the candidate did not answer)'}`;
    try {
      const card = await ZTO.askJSON(prompt, { modelTier: 'default' });
      const h = hist(); h.unshift({ round: S.round, level: S.level, date: ZTO.today(), verdict: card.verdict, overall: card.overall, card }); saveHist(h);
      const sc = $('mkscoring'); if (sc) sc.remove();
      $('mkbody').innerHTML = `<div class="mkcard">${cardHtml(card)}<button class="btn pri" id="mkagain">Start another interview</button></div>`;
      renderHist();
    } catch (e) { const sc = $('mkscoring'); if (sc) sc.textContent = ZTO.aiError(e); S.ending = false; }
  }
  function cardHtml(c) {
    const n = v => Math.max(0, Math.min(4, Number(v) || 0));
    return `<div class="mkverdict v${(c.verdict || '').toLowerCase().replace(/\s+/g, '-')}"><b>${esc(c.verdict || '')}</b><span>${esc(String(c.overall || ''))} / 4</span></div>
      <p>${esc(c.summary || '')}</p>
      <div class="mkscores">${(c.scores || []).map(s => `<div class="mks"><span>${esc(s.area)}</span><i><s style="width:${n(s.score) * 25}%"></s></i><b>${n(s.score)}</b><small>${esc(s.note || '')}</small></div>`).join('')}</div>
      <div class="mklists"><div><h4>What went well</h4><ul>${(c.strengths || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>What to improve</h4><ul>${(c.improve || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>Practise next</h4><ul>${(c.practice || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
  }
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#mkstart')) { start(); return; }
    if (t.closest('#mksend')) { send(); return; }
    if (t.closest('#mkend')) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Tap again to end'; setTimeout(() => { if (t.isConnected) { t.textContent = 'End and get feedback'; delete t.dataset.sure; } }, 3000); return; } finish(); return; }
    if (t.closest('#mkagain')) { setupView(); return; }
    if (t.closest('#mkmic') && dict) { if (listening) dict.stop().catch(() => {}); else dict.start().catch(err => { if (err && err.code === 'not_granted') { const b = $('mkmic'); if (b) b.hidden = true; } }); }
  });
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'mkmsg' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  setupView();
})();
