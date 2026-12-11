/* Zero to Offer: step-by-step DSA visual player.
   A lesson gives `code` (JS) and `frames()` returning [{cap, line, vars, d:[primitives]}]. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = v => v === null || v === undefined ? '·' : v === Infinity ? '∞' : v === -Infinity ? '−∞' : typeof v === 'number' && v < 0 ? '−' + (-v) : Array.isArray(v) ? '[' + v.map(fmt).join(',') + ']' : String(v);
  const FILL = { cur: 'var(--hot2)', ok: 'var(--ok2)', no: 'var(--bad2)', win: 'var(--acc2)', seen: 'var(--card)', dim: 'var(--card)', def: 'var(--card)', hot: 'var(--hot2)' };
  const STROKE = { cur: 'var(--hot)', ok: 'var(--ok)', no: 'var(--bad)', win: 'var(--acc)', seen: 'var(--mut)', dim: 'var(--line)', def: 'var(--line)', hot: 'var(--hot)' };
  const TXT = { cur: 'var(--ink)', ok: 'var(--ok)', no: 'var(--bad)', hot: 'var(--hot)' };
  const sw = c => c && c !== 'def' && c !== 'dim' && c !== 'seen' ? 2.6 : 1.4;

  function el(tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  function T(g, x, y, s, o = {}) { g.appendChild(el('text', { x, y, 'text-anchor': o.a || 'middle', 'dominant-baseline': 'central', 'font-size': o.sz || 15, 'font-weight': o.w || 700, fill: o.f || 'var(--ink)', 'font-family': 'JetBrains Mono,ui-monospace,monospace', opacity: o.o }, s)); }
  function R(g, x, y, w, h, c, o = {}) { g.appendChild(el('rect', { x, y, width: w, height: h, rx: o.rx === undefined ? 8 : o.rx, fill: FILL[c] || FILL.def, stroke: STROKE[c] || STROKE.def, 'stroke-width': sw(c), 'stroke-dasharray': o.dash, opacity: c === 'dim' ? 0.45 : 1 })); }
  function arrow(g, x1, y1, x2, y2, c, o = {}) {
    const col = STROKE[c] || 'var(--mut)';
    let cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    if (o.curve) { const L = Math.hypot(x2 - x1, y2 - y1) || 1; cx += -(y2 - y1) / L * o.curve; cy += (x2 - x1) / L * o.curve; }
    g.appendChild(el('path', { d: o.curve ? `M${x1},${y1} Q${cx},${cy} ${x2},${y2}` : `M${x1},${y1} L${x2},${y2}`, stroke: col, 'stroke-width': c && c !== 'def' && c !== 'dim' ? 2.6 : 1.6, fill: 'none', 'stroke-dasharray': o.dash, opacity: c === 'dim' ? 0.35 : 1 }));
    if (o.head !== false) {
      const a = o.curve ? Math.atan2(y2 - cy, x2 - cx) : Math.atan2(y2 - y1, x2 - x1), L = 9;
      g.appendChild(el('path', { d: `M${x2},${y2} L${x2 - L * Math.cos(a - 0.45)},${y2 - L * Math.sin(a - 0.45)} L${x2 - L * Math.cos(a + 0.45)},${y2 - L * Math.sin(a + 0.45)} Z`, fill: col, opacity: c === 'dim' ? 0.35 : 1 }));
    }
    return { mx: 0.25 * x1 + 0.5 * cx + 0.25 * x2, my: 0.25 * y1 + 0.5 * cy + 0.25 * y2 };
  }

  const DRAW = {
    // array: {x,y,v,w,h,hi:{i:cls},top:{name:i},bot:{name:i},rng:[[l,r,cls]],lab,ix}
    arr(g, p) {
      const w = p.w || 46, h = p.h || 40, x0 = p.x, y0 = p.y;
      if (p.lab) T(g, x0 - 10, y0 + h / 2, p.lab, { a: 'end', sz: 13, f: 'var(--mut)' });
      (p.rng || []).forEach(([l, r, c]) => { if (l <= r) R(g, x0 + l * w - 4, y0 - 5, (r - l + 1) * w + 8, h + 10, c || 'win', { rx: 12, dash: '6 4' }); });
      p.v.forEach((v, i) => { const c = (p.hi || {})[i]; R(g, x0 + i * w + 3, y0, w - 6, h, c); T(g, x0 + i * w + w / 2, y0 + h / 2, fmt(v), { f: TXT[c], o: c === 'dim' ? 0.5 : 1, sz: String(fmt(v)).length > 3 ? 12 : 15 });
        if (p.ix !== false) T(g, x0 + i * w + w / 2, y0 + h + 12, i, { sz: 11, w: 500, f: 'var(--mut)' }); });
      const ptr = (obj, above) => { const stack = {}; for (const [name, i] of Object.entries(obj || {})) { if (i === null || i === undefined || i < -1 || i > p.v.length) continue; const k = stack[i] = (stack[i] || 0) + 1; const cx = x0 + i * w + w / 2;
        if (above) { const ty = y0 - 14 - (k - 1) * 17; T(g, cx, ty, name, { sz: 13, f: 'var(--hot)' }); if (k === 1) arrow(g, cx, y0 - 6, cx, y0 - 1, 'hot', { head: true }); }
        else { const ty = y0 + h + 30 + (k - 1) * 17; T(g, cx, ty, name, { sz: 13, f: 'var(--acc)' }); } } };
      ptr(p.top, true); ptr(p.bot, false);
    },
    // key-value or list box: {x,y,title,rows:[[a,b,cls]] or [v,cls], w, rh, dir:'h'}
    kv(g, p) {
      const w = p.w || 150, rh = p.rh || 26;
      T(g, p.x, p.y - 12, p.title, { a: 'start', sz: 13, f: 'var(--mut)' });
      if (p.dir === 'h') {
        const cw = p.cw || 40; if (!p.rows.length) { R(g, p.x, p.y, cw * 2, rh + 6, 'dim', { dash: '4 3' }); T(g, p.x + cw, p.y + (rh + 6) / 2, 'empty', { sz: 11, f: 'var(--mut)' }); }
        p.rows.forEach((r, i) => { const [v, c] = Array.isArray(r) ? r : [r]; R(g, p.x + i * cw, p.y, cw - 4, rh + 6, c); T(g, p.x + i * cw + (cw - 4) / 2, p.y + (rh + 6) / 2, fmt(v), { sz: 13, f: TXT[c] }); });
        return;
      }
      R(g, p.x, p.y, w, Math.max(1, p.rows.length) * rh + 8, 'def');
      if (!p.rows.length) T(g, p.x + w / 2, p.y + (rh + 8) / 2, 'empty', { sz: 12, w: 500, f: 'var(--mut)' });
      p.rows.forEach((r, i) => { const y = p.y + 4 + i * rh; const c = r[2] || (r.length === 2 && typeof r[1] === 'string' && FILL[r[1]] ? r[1] : null);
        if (c) R(g, p.x + 4, y + 1, w - 8, rh - 2, c, { rx: 6 });
        if (r.length >= 2 && !(r.length === 2 && FILL[r[1]])) T(g, p.x + 12, y + rh / 2, fmt(r[0]) + ' → ' + fmt(r[1]), { a: 'start', sz: 13, f: TXT[c] });
        else T(g, p.x + 12, y + rh / 2, fmt(r[0]), { a: 'start', sz: 13, f: TXT[c] }); });
    },
    // graph: {n:[{id,x,y,l,c,s}], e:[{a,b,l,c,dir,curve,dash}], r}
    g(g, p) {
      const r = p.r || 19, pos = {}; p.n.forEach(n => pos[n.id] = n);
      (p.e || []).forEach(e => { const a = pos[e.a], b = pos[e.b]; if (!a || !b) return; const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
        const x1 = a.x + dx / L * r, y1 = a.y + dy / L * r, x2 = b.x - dx / L * (r + 2), y2 = b.y - dy / L * (r + 2);
        const m = arrow(g, x1, y1, x2, y2, e.c, { curve: e.curve, dash: e.dash, head: !!e.dir });
        if (e.l !== undefined) { const mx = m.mx, my = m.my; g.appendChild(el('rect', { x: mx - 12, y: my - 10, width: 24, height: 20, rx: 6, fill: 'var(--bg)' })); T(g, mx, my, e.l, { sz: 12, f: TXT[e.c] || 'var(--mut)' }); } });
      p.n.forEach(n => { const c = n.c; g.appendChild(el('circle', { cx: n.x, cy: n.y, r, fill: FILL[c] || FILL.def, stroke: STROKE[c] || 'var(--mut)', 'stroke-width': sw(c) + (c ? 0 : 0.4), opacity: c === 'dim' ? 0.4 : 1 }));
        T(g, n.x, n.y, n.l === undefined ? n.id : n.l, { sz: String(n.l === undefined ? n.id : n.l).length > 2 ? 12 : 15, f: TXT[c], o: c === 'dim' ? 0.5 : 1 });
        if (n.s !== undefined) T(g, n.x, n.y + r + 12, n.s, { sz: 12, f: 'var(--hot)' });
        if (n.t !== undefined) T(g, n.x, n.y - r - 10, n.t, { sz: 12, f: 'var(--acc)' }); });
    },
    // grid: {x,y,cw,v:[[...]], c:[[cls]], rl, cl (row/col labels)}
    grid(g, p) {
      const cw = p.cw || 38;
      if (p.cl) p.cl.forEach((s, j) => T(g, p.x + j * cw + cw / 2, p.y - 12, s, { sz: 12, f: 'var(--mut)' }));
      if (p.rl) p.rl.forEach((s, i) => T(g, p.x - 8, p.y + i * cw + cw / 2, s, { sz: 12, f: 'var(--mut)', a: 'end' }));
      p.v.forEach((row, i) => row.forEach((v, j) => { const c = p.c && p.c[i] && p.c[i][j]; R(g, p.x + j * cw + 2, p.y + i * cw + 2, cw - 4, cw - 4, c, { rx: 6 }); T(g, p.x + j * cw + cw / 2, p.y + i * cw + cw / 2, fmt(v), { sz: String(fmt(v)).length > 2 ? 11 : 14, f: TXT[c], o: c === 'dim' ? 0.5 : 1 }); }));
    },
    // intervals: {x,y,x0,x1,sc,rows:[[s,e,cls,label]], rh, axis}
    bars(g, p) {
      const sc = p.sc || 30, rh = p.rh || 30, X = v => p.x + (v - p.x0) * sc;
      if (p.axis !== false) { const yb = p.y + p.rows.length * rh + 6; g.appendChild(el('line', { x1: X(p.x0), y1: yb, x2: X(p.x1), y2: yb, stroke: 'var(--line)', 'stroke-width': 1.5 }));
        for (let v = p.x0; v <= p.x1; v += p.step || 1) T(g, X(v), yb + 12, v, { sz: 11, w: 500, f: 'var(--mut)' }); }
      p.rows.forEach(([s, e, c, l], i) => { R(g, X(s), p.y + i * rh + 4, Math.max(6, X(e) - X(s)), rh - 8, c || 'def', { rx: 6 }); if (l) T(g, X(s) - 8, p.y + i * rh + rh / 2, l, { sz: 12, a: 'end', f: TXT[c] || 'var(--mut)' }); });
    },
    tx(g, p) { T(g, p.x, p.y, p.s, { a: p.a || 'start', sz: p.sz || 14, f: TXT[p.c] || (p.m ? 'var(--mut)' : 'var(--ink)'), w: p.w }); },
    ln(g, p) { if (p.arrow) arrow(g, p.x1, p.y1, p.x2, p.y2, p.c, { dash: p.dash, curve: p.curve }); else g.appendChild(el('line', { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, stroke: STROKE[p.c] || 'var(--line)', 'stroke-width': p.sw || 2, 'stroke-dasharray': p.dash })); },
    box(g, p) { R(g, p.x, p.y, p.w, p.h, p.c, { dash: p.dash, rx: p.rx }); if (p.s !== undefined) T(g, p.x + p.w / 2, p.y + p.h / 2, p.s, { sz: p.sz || 14, f: TXT[p.c] }); }
  };

  /* helpers for writing frames */
  const H = {
    arr: (v, o = {}) => Object.assign({ t: 'arr', x: 60, y: 70, v: v.slice() }, o),
    kv: (title, rows, o = {}) => Object.assign({ t: 'kv', x: 460, y: 40, title, rows }, o),
    g: (n, e, o = {}) => Object.assign({ t: 'g', n, e }, o),
    grid: (v, c, o = {}) => Object.assign({ t: 'grid', x: 60, y: 40, v: v.map(r => r.slice()), c: c && c.map(r => r.slice()) }, o),
    bars: (rows, o = {}) => Object.assign({ t: 'bars', x: 70, y: 30, x0: 0, x1: 20, rows: rows.map(r => r.slice()) }, o),
    tx: (x, y, s, o = {}) => Object.assign({ t: 'tx', x, y, s }, o),
    ln: (x1, y1, x2, y2, o = {}) => Object.assign({ t: 'ln', x1, y1, x2, y2 }, o),
    box: (x, y, w, h, s, c, o = {}) => Object.assign({ t: 'box', x, y, w, h, s, c }, o),
    // lay out a binary tree from level-order array: returns {nodes:[{id,x,y,v}], edges:[[a,b]]}
    tree(a, o = {}) {
      const W = o.w || 520, x0 = o.x || 60, y0 = o.y || 40, dy = o.dy || 62, nodes = [], edges = [];
      if (!a.length || a[0] === null) return { nodes, edges };
      const q = [{ i: 0, d: 0, lo: 0, hi: 1 }]; let k = 1; const ids = [{ id: 0 }];
      nodes.push({ id: 0, v: a[0], x: x0 + W / 2, y: y0, d: 0 });
      let h = 0;
      while (h < q.length) { const n = q[h++]; for (const side of [0, 1]) { if (k >= a.length) break; const v = a[k], id = k++; if (v === null) continue;
        const lo = side ? (n.lo + n.hi) / 2 : n.lo, hi = side ? n.hi : (n.lo + n.hi) / 2; const nd = { i: id, d: n.d + 1, lo, hi };
        q.push(nd); nodes.push({ id, v, x: x0 + W * (lo + hi) / 2, y: y0 + (n.d + 1) * dy, d: n.d + 1, p: n.i, side }); edges.push([n.i, id]); } }
      return { nodes, edges };
    }
  };

  const css = `.vz{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px;margin:0 0 16px}
@media(max-width:980px){.vz{grid-template-columns:minmax(0,1fr)}}.vz.vzc{grid-template-columns:minmax(0,1fr);margin:0}
.vzl{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.vzfig{overflow-x:auto;background:radial-gradient(circle at 1px 1px,var(--line) 1px,transparent 1.5px) 0 0/22px 22px;padding:6px}
.vzfig svg{display:block;width:100%;height:auto;max-height:380px}
.vzcap{padding:12px 14px;border-top:1px solid var(--line);font-size:15.5px;min-height:74px}
.vzcap b{color:var(--hot)}.vzcap{font-size:15.5px}.vzcap code{background:var(--bg);padding:1px 5px;border-radius:6px;font-size:14px}
.vzctl{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line)}
.vzctl .btn{min-height:40px;padding:0 12px;font-size:14px}
.vzctl input[type=range]{flex:1;min-width:90px;accent-color:var(--acc)}
.vzctl .n{font-size:13px;color:var(--mut);font-weight:700;min-width:58px;text-align:right}
.vzr{display:flex;flex-direction:column;gap:10px;min-width:0}
.vzcode{background:var(--card);border:1px solid var(--line);border-radius:16px;margin:0;padding:10px 0;overflow-x:auto;font:12.8px/1.7 var(--code)}
.vzcode span{display:block;padding:0 12px 0 8px;white-space:pre;border-left:4px solid transparent}
.vzcode span.on{background:var(--hot2);border-left-color:var(--hot);font-weight:700}
.vzcode i{display:inline-block;width:22px;color:var(--mut);font-style:normal;user-select:none;text-align:right;margin-right:10px;font-size:11px}
.vzvars{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:6px 14px;font:13px var(--code);min-height:44px}
.vzvars b{color:var(--mut);font-weight:600}.vzvars .ch{color:var(--hot);font-weight:800}`;
  let cssDone = false;

  function mount(host, lesson, opts = {}) {
    if (!cssDone) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssDone = true; }
    let frames;
    try { frames = lesson.frames(H); } catch (e) { host.innerHTML = '<p class="meta">This animation could not load.</p>'; console.error(e); return; }
    const code = lesson.code.replace(/^\n+|\s+$/g, '').split('\n');
    const H0 = lesson.h || 260;
    host.innerHTML = `<div class="vz${opts.compact ? ' vzc' : ''}"><div class="vzl"><div class="vzfig"><svg viewBox="0 0 640 ${H0}" role="img" aria-label="Animation of the algorithm"></svg></div>
      <div class="vzcap" aria-live="polite"></div>
      <div class="vzctl"><button class="btn" data-a="prev" aria-label="Previous step">◀</button><button class="btn pri" data-a="play">▶ Play</button><button class="btn" data-a="next" aria-label="Next step">▶</button><button class="btn" data-a="reset" aria-label="Restart">↺</button><input type="range" min="0" max="${frames.length - 1}" value="0" aria-label="Step"><span class="n"></span></div></div>
      <div class="vzr"${opts.compact ? ' hidden' : ''}><pre class="vzcode" aria-label="Code">${code.map((l, i) => `<span data-l="${i + 1}"><i>${i + 1}</i>${esc(l)}</span>`).join('')}</pre><div class="vzvars" aria-label="Variables"></div></div></div>`;
    const svg = host.querySelector('svg'), cap = host.querySelector('.vzcap'), rng = host.querySelector('input'), num = host.querySelector('.n'), vars = host.querySelector('.vzvars'), pre = host.querySelector('.vzcode'), playB = host.querySelector('[data-a=play]');
    let i = 0, timer = null, prevVars = {};
    // fit the view to the union of everything any frame draws, so the picture is as large as possible
    try {
      let bx = null;
      frames.forEach(f => { while (svg.firstChild) svg.removeChild(svg.firstChild); const g = el('g', {}); svg.appendChild(g); (f.d || []).forEach(p => p && DRAW[p.t] && DRAW[p.t](g, p));
        const b = g.getBBox(); if (b.width) bx = bx ? { x1: Math.min(bx.x1, b.x), y1: Math.min(bx.y1, b.y), x2: Math.max(bx.x2, b.x + b.width), y2: Math.max(bx.y2, b.y + b.height) } : { x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height }; });
      if (bx) { const pad = 12; let w = bx.x2 - bx.x1 + 2 * pad, h = bx.y2 - bx.y1 + 2 * pad, x = bx.x1 - pad, y = bx.y1 - pad; if (h < w * 0.32) { y -= (w * 0.32 - h) / 2; h = w * 0.32; } svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); svg.style.minWidth = Math.round(w * 0.68) + 'px'; }
    } catch (e) {}
    function draw() {
      const f = frames[i];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const g = el('g', {}); svg.appendChild(g);
      (f.d || []).forEach(p => p && DRAW[p.t] && DRAW[p.t](g, p));
      cap.innerHTML = f.cap || '';
      rng.value = i; num.textContent = (i + 1) + ' / ' + frames.length;
      pre.querySelectorAll('span.on').forEach(s => s.classList.remove('on'));
      const lines = [].concat(f.line || []);
      lines.forEach(n => { const s = pre.querySelector(`span[data-l="${n}"]`); if (s) { s.classList.add('on'); } });
      const first = lines.length && pre.querySelector(`span[data-l="${lines[0]}"]`);
      if (first) { const top = first.offsetTop - pre.clientHeight / 2; if (pre.scrollHeight > pre.clientHeight) pre.scrollTop = Math.max(0, top); }
      const v = f.vars || {};
      vars.innerHTML = Object.keys(v).length ? Object.entries(v).map(([k, x]) => `<span><b>${esc(k)}</b> = <span class="${i && JSON.stringify(prevVars[k]) !== JSON.stringify(x) ? 'ch' : ''}">${esc(fmt(x))}</span></span>`).join('') : '<span><b>variables appear here</b></span>';
    }
    function go(n) { i = Math.max(0, Math.min(frames.length - 1, n)); prevVars = (frames[i - 1] || {}).vars || {}; draw(); }
    function stop() { clearInterval(timer); timer = null; playB.textContent = '▶ Play'; }
    host.querySelector('.vzctl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'prev') { stop(); go(i - 1); } else if (a === 'next') { stop(); go(i + 1); } else if (a === 'reset') { stop(); go(0); }
      else if (a === 'play') { if (timer) return stop(); if (i >= frames.length - 1) go(0); playB.textContent = '❚❚ Pause'; timer = setInterval(() => { if (i >= frames.length - 1 || !host.isConnected) return stop(); go(i + 1); }, opts.speed || 1700); } });
    rng.addEventListener('input', () => { stop(); go(+rng.value); });
    host.querySelector('.vzl').tabIndex = 0;
    host.querySelector('.vzl').addEventListener('keydown', e => { if (e.key === 'ArrowRight') { stop(); go(i + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { stop(); go(i - 1); e.preventDefault(); } });
    go(0);
    const play = () => { if (timer) return; if (i >= frames.length - 1) go(0); playB.textContent = '❚❚ Pause'; timer = setInterval(() => { if (i >= frames.length - 1 || !host.isConnected) return stop(); go(i + 1); }, opts.speed || 1700); };
    return { frames, go, stop, play };
  }
  window.ZViz = { mount, H, fmt };
})();
