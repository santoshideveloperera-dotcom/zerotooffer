/* "7 lists, 140 topics": a tickable checklist across DSA, system design, SQL, APIs, microservices, networking and Linux.
   Ticks live in localStorage (key zto-l7), which the progress sync already copies to the user's account. */
(function () {
  const L = window.LISTS7, all = document.getElementById('l7all'), tabsEl = document.getElementById('l7tabs'), body = document.getElementById('l7body');
  if (!L || !all) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'zto-l7', TAB = 'zto-l7-tab';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  let done = load(), cur = 0, open = null;
  try { cur = Math.min(L.length - 1, Math.max(0, +localStorage.getItem(TAB) || 0)); } catch (e) {}

  // Fill DSA and system design from the site's own lessons, so their text stays in one place.
  function items(list) {
    if (list.items) return list.items;
    if (list.patterns) {
      const PT = window.ZTO_PT || [];
      return list.items = list.patterns.map(id => {
        const p = PT.find(x => x.id === id) || { t: id };
        return { k: id, t: p.t, p: p.mem || '', a: p.spot ? 'Spot it when: ' + p.spot : '', l: 'p-' + id, ll: 'Open the animated lesson' };
      });
    }
    const H = window.HLD_TOPICS || [];
    return list.items = list.hld.map(id => {
      const h = H.find(x => x.id === id) || { t: id };
      return { k: id, t: h.t, p: h.sum || '', a: (h.def || '').replace(/<[^>]+>/g, ''), l: 't-' + id, ll: 'Open the full topic' };
    });
  }
  const richOf = (list, i) => ((window.RICH7 || {})[list.id] || [])[i];
  const key = (list, it, i) => list.id + ':' + (it.k || i);
  const count = list => items(list).filter((it, i) => done[key(list, it, i)]).length;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };

  function renderAll() {
    const total = L.reduce((n, l) => n + count(l), 0);
    all.innerHTML = L.map((l, i) => {
      const n = count(l);
      return `<button type="button" class="l7c${i === cur ? ' on' : ''}" data-i="${i}" aria-pressed="${i === cur}">
        <b>${esc(l.name)}</b><span>${n} of 20 done</span><span class="l7bar"><i style="width:${n * 5}%"></i></span></button>`;
    }).join('');
    const tot = document.getElementById('l7tot');
    if (tot) tot.innerHTML = `<span>${total} of 140 topics done</span><span class="l7bar"><i style="width:${total / 1.4}%"></i></span>`;
  }

  // Longer lesson: story, sample data, the example and its real output, steps, common mistake, interview question, quiz.
  const picks = {};
  const tbl = t => `<figure class="l7tb"><figcaption translate="no">${esc(t.title)}</figcaption><div><table translate="no"><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map(r => `<tr>${r.map(v => `<td${v === 'NULL' ? ' class="nul"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></figure>`;
  function rich(r, it, k) {
    const pick = picks[k], answered = pick !== undefined;
    return `<p class="l7story">${esc(r.story)}</p>
      <p>${esc(it.p)}</p>
      ${r.data.length ? `<h4>The data</h4><div class="l7tbs">${r.data.map(tbl).join('')}</div>` : ''}
      <h4>The example</h4><pre translate="no"><code>${esc(r.code)}</code></pre>
      ${r.result ? `<h4>What you get back</h4><div class="l7tbs">${tbl(r.result)}</div>` : ''}
      <h4>Step by step</h4><ol>${r.why.map(w => `<li>${esc(w)}</li>`).join('')}</ol>
      <div class="l7warn"><b>Common mistake</b> ${esc(r.mistake)}</div>
      <h4>The interviewer asks</h4><p><b>${esc(r.ask[0])}</b><br>${esc(r.ask[1])}</p>
      <div class="l7quiz"><b>Your turn: ${esc(r.quiz.q)}</b>
        <div>${r.quiz.options.map((o, i) => `<button type="button" data-lq="${i}" class="${answered && i === r.quiz.answer ? 'ok' : answered && i === pick ? 'bad' : ''}">${esc(o)}</button>`).join('')}</div>
        <p role="status">${answered ? esc((pick === r.quiz.answer ? 'Correct. ' : 'Not quite. ') + r.quiz.why) : ''}</p></div>`;
  }

  function renderList() {
    const list = L[cur], its = items(list);
    body.innerHTML = `<div class="l7list"><div class="l7head"><div><h3 style="margin:0;font-size:22px">${esc(list.name)}</h3><p>${esc(list.blurb)}</p></div><b>${count(list)} / 20</b></div>
      ${its.map((it, i) => {
        const k = key(list, it, i), isOpen = open === k;
        return `<div class="l7i${done[k] ? ' done' : ''}${isOpen ? ' open' : ''}" data-k="${esc(k)}">
          <div class="l7row"><button type="button" class="l7ck" data-ck aria-pressed="${!!done[k]}" aria-label="Mark ${esc(it.t)} as done"><span aria-hidden="true">${done[k] ? '✓' : ''}</span></button>
          <button type="button" class="l7t" data-op aria-expanded="${isOpen}"><em>${i + 1}</em>${esc(it.t)}</button></div>
          ${isOpen && richOf(list, i) ? `<div class="l7d">${rich(richOf(list, i), it, k)}
            ${done[k] ? '' : '<p><button type="button" class="btn pri" data-ck>I can explain this. Tick it off</button></p>'}
          </div>` : isOpen ? `<div class="l7d">
            ${it.p ? `<h4>In plain words</h4><p>${esc(it.p)}</p>` : ''}
            ${it.a ? `<h4>${list.patterns ? 'When to use it' : list.hld ? 'The definition' : 'What to say in the interview'}</h4><p>${esc(it.a.replace(/^Spot it when: /, ''))}</p>` : ''}
            ${it.c ? `<pre translate="no"><code>${esc(it.c)}</code></pre>` : ''}
            ${it.l ? `<p><a class="btn" href="#${esc(it.l)}">${esc(it.ll || 'Read the full lesson')}</a></p>` : ''}
            ${done[k] ? '' : '<p><button type="button" class="btn pri" data-ck>I can explain this. Tick it off</button></p>'}
          </div>` : ''}
        </div>`;
      }).join('')}</div>`;
  }

  function render() { renderAll(); renderList(); }

  all.onclick = e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    cur = +b.dataset.i; open = null; try { localStorage.setItem(TAB, cur); } catch (e2) {}
    render();
  };
  body.onclick = e => {
    const row = e.target.closest('.l7i'); if (!row) return;
    const k = row.dataset.k;
    const q = e.target.closest('[data-lq]');
    if (q) {
      picks[k] = +q.dataset.lq; renderList();
      const b = body.querySelector(`.l7i[data-k="${CSS.escape(k)}"] [data-lq="${picks[k]}"]`); if (b) b.focus();
    } else if (e.target.closest('[data-ck]')) {
      if (done[k]) delete done[k]; else done[k] = Date.now();
      save();
      if (done[k] && open === k) open = null;
      render();
      const again = body.querySelector(`.l7i[data-k="${CSS.escape(k)}"] [data-op]`); if (again) again.focus();
    } else if (e.target.closest('[data-op]')) {
      open = open === k ? null : k; renderList();
      const again = body.querySelector(`.l7i[data-k="${CSS.escape(k)}"] [data-op]`); if (again) again.focus();
    }
  };
  if (tabsEl) tabsEl.remove(); // the progress cards above double as the tabs
  // Ticks synced from another device arrive through localStorage.
  window.addEventListener('storage', e => { if (e.key === KEY) { done = load(); render(); } });
  if (window.ZTO && ZTO.on) ZTO.on(() => { const d = load(); if (JSON.stringify(d) !== JSON.stringify(done)) { done = d; render(); } });
  render();
})();
