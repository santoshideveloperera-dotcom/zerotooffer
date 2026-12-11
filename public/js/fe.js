/* Frontend system design reader */
(function () {
  const $ = id => document.getElementById(id);
  const F = window.FESD || [];
  let cur = null;
  function list() { $('flistx').innerHTML = F.map((d, i) => `<button data-fs="${d.id}" class="${cur && cur.id === d.id ? 'on' : ''}">${i ? i + '. ' : ''}${d.t}<small>${d.one}</small></button>`).join(''); }
  function show(id, scroll, noHash) {
    const i = F.findIndex(d => d.id === id); if (i < 0) return; cur = F[i];
    $('fdoc').innerHTML = `<button class="btn tback" id="fback">← All designs</button><div class="meta">${i ? 'Design ' + i + ' of ' + (F.length - 1) : 'Start here'}</div><h3>${cur.t}</h3><p class="tsum">${cur.one}</p><div class="jbody">${cur.body}</div>
      <div class="zdisc" data-thread="f-${cur.id}"></div>
      <div class="tnav">${i > 0 ? `<button class="btn" data-fs="${F[i - 1].id}">← ${F[i - 1].t}</button>` : '<span></span>'}${i < F.length - 1 ? `<button class="btn pri" data-fs="${F[i + 1].id}">${F[i + 1].t} →</button>` : '<a class="btn pri" href="#mock-interview" style="display:inline-flex;align-items:center;text-decoration:none">Practise in a mock interview →</a>'}</div>`;
    $('fgrid').classList.add('detail'); list();
    if (window.ZDiscuss) ZDiscuss.mount(document.querySelector('#fdoc .zdisc'));
    if (!noHash && location.hash !== '#f-' + id) history.replaceState(null, '', '#f-' + id);
    if (scroll) $('fe-sd').scrollIntoView();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fs]'); if (b && b.closest('#fe-sd')) { show(b.dataset.fs, true); return; }
    if (e.target.closest('#fback')) { $('fgrid').classList.remove('detail'); history.replaceState(null, '', '#fe-sd'); $('fe-sd').scrollIntoView(); }
  });
  function fromHash() { const h = decodeURIComponent(location.hash.slice(1)); if (h.startsWith('f-')) show(h.slice(2), false, true); else if (h === 'fe-sd') $('fgrid').classList.remove('detail'); }
  addEventListener('hashchange', fromHash);
  list(); show(F[0].id, false, true); $('fgrid').classList.remove('detail'); fromHash();
})();
