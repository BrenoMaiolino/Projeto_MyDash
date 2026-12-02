/* Lousa (brainstorm): fundo pontilhado, desenho livre, texto e post-its */
const Board = (() => {
  const root = Object.assign(document.createElement('div'), { id: 'board', className: 'hidden' });
  const COLORS = ['#ffffff', '#111111', '#ffd24a', '#ff6b6b', '#4da3ff', '#7cf0c0', '#a06bff'];
  const STICKY = ['#fff2a8', '#ffd1dc', '#c9f0ff', '#d4f8c4'];
  root.innerHTML = `<canvas></canvas><div id="btexts"></div><div id="btools">
    <div class="bg_">${[['pen', '✏️', 'Caneta (P)'], ['marker', '🖍️', 'Marca-texto (M)'], ['eraser', '🧽', 'Borracha (E)'], ['text', 'T', 'Texto (T)'], ['sticky', '🗒️', 'Post-it (S)'], ['move', '✋', 'Mover (V)']].map(([t, i, n]) => `<button data-t="${t}" title="${n}">${i}</button>`).join('')}</div>
    <div class="bg_">${COLORS.map(c => `<button class="bc" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
    <input type="range" id="bsize" min="1" max="24" value="4" title="Espessura / tamanho">
    <div class="bg_"><button data-a="undo" title="Desfazer (Ctrl+Z)">↶</button><button data-a="clear" title="Limpar tudo">🗑️</button><button data-a="theme" title="Fundo claro/escuro">◐</button></div></div>`;
  document.body.appendChild(root);
  const cv = $('canvas', root), ctx = cv.getContext('2d'), layer = $('#btexts', root), cache = document.createElement('canvas'), cctx = cache.getContext('2d');
  let page = null, b = null, cur = null, hist = [];

  const dpr = () => devicePixelRatio || 1;
  function path(c, s) {
    const p = s.pts; c.beginPath(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = s.w; c.strokeStyle = s.c; c.globalAlpha = s.a;
    if (p.length === 1) { c.fillStyle = s.c; c.arc(p[0][0], p[0][1], s.w / 2, 0, 7); c.fill(); c.globalAlpha = 1; return; }
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); c.stroke(); c.globalAlpha = 1;
  }
  function redraw() {   // desenha tudo no cache; o traço atual vai por cima durante o desenho
    const w = innerWidth, h = innerHeight, d = dpr();
    for (const c of [cv, cache]) { c.width = w * d; c.height = h * d; }
    cctx.setTransform(d, 0, 0, d, 0, 0); b.strokes.forEach(s => path(cctx, s)); paint();
  }
  function paint() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(cache, 0, 0); ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0); if (cur) path(ctx, cur); }

  const snap = () => { hist.push(JSON.stringify({ s: b.strokes, t: b.texts })); if (hist.length > 40) hist.shift(); };
  function undo() { const j = hist.pop(); if (!j) return; const o = JSON.parse(j); b.strokes = o.s; b.texts = o.t; mountTexts(); redraw(); save(); }
  function setTool(t) { b.ui.tool = t; root.dataset.tool = t; root.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === t)); save(); }
  function setColor(c) { b.ui.color = c; root.querySelectorAll('.bc').forEach(x => x.classList.toggle('on', x.dataset.c === c)); save(); }
  function applyTheme() { root.classList.toggle('light', b.theme === 'light'); }

  /* ---- texto e post-its ---- */
  function mountTexts() { layer.innerHTML = ''; b.texts.forEach(mountText); }
  function mountText(t) {
    const el = document.createElement('div'); el.className = 'bt ' + t.k; el.style.cssText = `left:${t.x}px;top:${t.y}px;font-size:${t.s}px;color:${t.k === 'sticky' ? '#1a1a1a' : t.c}${t.k === 'sticky' ? `;background:${t.bg}` : ''}`;
    el.innerHTML = '<i class="bh" title="Arrastar">⠿</i><b class="bx" title="Remover">×</b><div class="be" contenteditable="plaintext-only" spellcheck="false"></div>';
    const be = $('.be', el); be.textContent = t.t; layer.appendChild(el);
    be.oninput = () => { t.t = be.textContent; save(); };
    be.onblur = () => { if (!be.textContent.trim()) { snap(); b.texts = b.texts.filter(x => x !== t); el.remove(); save(); } };
    $('.bx', el).onclick = () => { snap(); b.texts = b.texts.filter(x => x !== t); el.remove(); save(); };
    $('.bh', el).onpointerdown = e => {
      e.preventDefault(); snap(); const s = { x: e.clientX, y: e.clientY, tx: t.x, ty: t.y }, h = e.target; h.setPointerCapture(e.pointerId);
      h.onpointermove = m => { t.x = s.tx + m.clientX - s.x; t.y = s.ty + m.clientY - s.y; el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; };
      h.onpointerup = () => { h.onpointermove = h.onpointerup = null; save(); };
    };
    return be;
  }
  function addText(x, y, kind) {
    snap(); const n = b.texts.filter(t => t.k === 'sticky').length;
    const t = { x: Math.max(8, x - 8), y: Math.max(8, y - 8), t: '', k: kind, c: b.ui.color === '#111111' && b.theme === 'dark' ? '#ffffff' : b.ui.color, s: kind === 'sticky' ? 17 : Math.round(14 + b.ui.size * 1.3), bg: STICKY[n % STICKY.length] };
    b.texts.push(t); mountText(t).focus(); save();
  }

  /* ---- desenho ---- */
  const pt = e => [e.clientX, e.clientY];
  cv.onpointerdown = e => {
    const tool = b.ui.tool; if (e.button) return;
    if (tool === 'text' || tool === 'sticky') return addText(e.clientX, e.clientY, tool);
    if (tool === 'move') return;
    cv.setPointerCapture(e.pointerId); snap();
    if (tool === 'eraser') { cur = { erase: 1 }; erase(e); return; }
    const mk = tool === 'marker';
    cur = { c: b.ui.color, w: mk ? b.ui.size * 3 + 6 : b.ui.size, a: mk ? 0.35 : 1, pts: [pt(e)] }; paint();
  };
  cv.onpointermove = e => {
    if (!cur) return;
    if (cur.erase) return erase(e);
    const l = cur.pts[cur.pts.length - 1], p = pt(e); if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 1.8) return;
    cur.pts.push(p); paint();
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!cur) return; if (!cur.erase) { b.strokes.push(cur); cctx.setTransform(dpr(), 0, 0, dpr(), 0, 0); path(cctx, cur); }
    cur = null; paint(); save();
  };
  function erase(e) {   // borracha de objeto: apaga o traço que o cursor encosta
    const r = 10 + b.ui.size, n = b.strokes.length;
    b.strokes = b.strokes.filter(s => !s.pts.some(p => Math.hypot(p[0] - e.clientX, p[1] - e.clientY) < r + s.w / 2));
    if (b.strokes.length !== n) { const keep = cur; cur = null; redraw(); cur = keep; }
  }

  /* ---- barra de ferramentas ---- */
  $('#btools', root).onclick = e => {
    const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]');
    if (t) setTool(t.dataset.t); if (c) setColor(c.dataset.c);
    if (a?.dataset.a === 'undo') undo();
    if (a?.dataset.a === 'clear' && confirm('Limpar toda a lousa?')) { snap(); b.strokes = []; b.texts = []; mountTexts(); redraw(); save(); }
    if (a?.dataset.a === 'theme') { b.theme = b.theme === 'dark' ? 'light' : 'dark'; setColor(b.theme === 'light' && b.ui.color === '#ffffff' ? '#111111' : b.theme === 'dark' && b.ui.color === '#111111' ? '#ffffff' : b.ui.color); applyTheme(); save(); }
  };
  $('#bsize', root).oninput = e => { b.ui.size = +e.target.value; save(); };
  addEventListener('resize', () => { if (b && !root.classList.contains('hidden')) redraw(); });
  addEventListener('keydown', e => {
    if (!b || root.classList.contains('hidden') || e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); return undo(); }
    const m = { p: 'pen', m: 'marker', e: 'eraser', t: 'text', s: 'sticky', v: 'move' }[e.key.toLowerCase()]; if (m && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setTool(m); }
  });

  return {
    open(p) {
      page = p; b = p.board ||= { strokes: [], texts: [], theme: 'dark', ui: { tool: 'pen', color: '#ffffff', size: 4 } }; hist = []; cur = null;
      root.classList.remove('hidden'); applyTheme(); $('#bsize', root).value = b.ui.size; setTool(b.ui.tool); setColor(b.ui.color); mountTexts(); redraw();
    },
    close() { root.classList.add('hidden'); layer.innerHTML = ''; b = null; },
  };
})();
