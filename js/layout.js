/* Layout: montar, arrastar (com ímã), redimensionar e estilizar widgets */
const COMMON = [
  { k: 'card', label: 'Fundo de vidro (cartão)', type: 'checkbox', inl: 1 },
  { k: 'size', label: 'Tamanho do texto', type: 'range', min: 0.5, max: 3, step: 0.05 },
  { k: 'textColor', label: 'Cor do texto', type: 'color' },
  { k: 'bgColor', label: 'Cor do cartão', type: 'color' },
  { k: 'bgOpacity', label: 'Opacidade do cartão (%)', type: 'range', min: 0, max: 100, step: 1 },
  { k: 'font', label: 'Fonte das letras', type: 'font' },
  { k: 'fontCustom', label: 'Ou digite o nome de outra fonte instalada', type: 'text', ph: 'ex: Bebas Neue' },
  { k: 'weight', label: 'Espessura', type: 'select', options: [['', 'Padrão'], ['100', 'Ultrafina'], ['200', 'Fina'], ['300', 'Leve'], ['400', 'Normal'], ['600', 'Seminegrito'], ['800', 'Negrito'], ['900', 'Super negrito']] },
  { k: 'align', label: 'Alinhamento', type: 'select', options: [['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']] },
  { k: 'auto', label: 'Altura automática', type: 'checkbox', inl: 1 },
];

/* ---- montagem / edição ---- */
const els = {};
function createWidget(type, ov = {}) {
  const t = TYPES[type], { opts, ...rest } = ov;
  const w = { id: uid(), type, x: t.box.x, y: t.box.y, w: t.box.w, h: t.box.h || 24, auto: t.auto !== false, card: !!t.card, size: 1, textColor: '#ffffff', bgColor: '#0a0c10', bgOpacity: t.bgOpacity ?? 38, align: t.card ? 'left' : 'center', opts: clone(t.opts || {}), data: clone(t.data || {}), ...rest };
  Object.assign(w.opts, opts); return w;
}
function addWidget(type, silent) {
  const w = createWidget(type); cfg.widgets.push(w); if (!silent) { mount(w); save(); } return w;
}
function mount(w) {
  if (w.type === 'claude') { w.type = 'brief'; w.opts = {}; w.data = {}; }
  if (w.type === 'workhours' && w.opts?.style === 'arco') { w.type = 'sunarc'; w.opts.mode = 'jornada'; }
  if (w.type === 'news' && /nofilmschool/.test(w.opts?.feeds || '')) { w.opts = {}; w.x = 76; w.y = 52; w.w = 23; w.h = 44; w.auto = false; }
  w.opts = { ...clone(TYPES[w.type].opts || {}), ...w.opts }; w.data = { ...clone(TYPES[w.type].data || {}), ...w.data }; w.textColor ??= '#ffffff'; w.bgColor ??= '#0a0c10'; w.bgOpacity ??= 38;
  const el = document.createElement('div'); el.className = 'widget';
  el.innerHTML = '<div class="body"></div><div class="cap"><div class="tb"><span></span><button class="ico" data-a="cfg" title="Opções">⚙</button><button class="ico" data-a="del" title="Remover">✕</button></div><div class="rh"></div></div>';
  el.style.setProperty('--i', cfg.widgets.indexOf(w)); els[w.id] = el; $('#stage').appendChild(el); style(w); $('.tb span', el).textContent = TYPES[w.type].label; rerender(w);
  const cap = $('.cap', el);
  el.addEventListener('pointerdown', () => { const top = Math.max(...cfg.widgets.map(x => x.z || 0)); if ((w.z || 0) < top || w.z == null && cfg.widgets.length > 1) { w.z = top + 1; el.style.zIndex = 3 + w.z; save(); } }, true);
  cap.onpointerdown = e => {
    if (e.target.closest('button')) return;
    if (w.type === 'links' && !e.target.classList.contains('rh') && TYPES.links.editDown(el, w, e)) return;
    const rh = e.target.classList.contains('rh'), hOf = x => els[x.id].offsetHeight * (els[x.id].style.scale || 1) / innerHeight * 100;
    const s = { x: e.clientX, y: e.clientY, wx: w.x, wy: w.y, ww: w.w, wh: hOf(w) };
    const others = TYPES[w.type].free ? [] : cfg.widgets.filter(o => o !== w && els[o.id]).map(o => ({ x: o.x, y: o.y, w: o.w, h: els[o.id].offsetHeight * (els[o.id].style.scale || 1) / innerHeight * 100 }));
    const near = (v, c, thr) => { let b = null; for (const k of c) { const dd = Math.abs(v - k.v); if (dd < thr && (!b || dd < b.d)) b = { d: dd, ...k }; } return b; };
    const axis = (v, size, key, osize) => {   // devolve {v, g}: posição magnética e linha-guia
      const M = 1.5, c = [{ v: M, g: M }, { v: 100 - M - size, g: 100 - M }, { v: 50 - size / 2, g: 50 }];
      for (const o of others) { const p = o[key], q = o[osize]; c.push({ v: p, g: p }, { v: p + q - size, g: p + q }, { v: p + q / 2 - size / 2, g: p + q / 2 }, { v: p + q + 1, g: p + q }, { v: p - size - 1, g: p }); }
      const m = near(v, c, 1.6); if (m) return m;
      const gr = Math.round(v / 2.5) * 2.5; return Math.abs(gr - v) < 0.7 ? { v: gr } : { v };
    };
    cap.setPointerCapture(e.pointerId); el.classList.add('drag');
    cap.onpointermove = m => {
      const dx = (m.clientX - s.x) / innerWidth * 100, dy = (m.clientY - s.y) / innerHeight * 100, free = m.altKey; let gx, gy;
      if (rh) {
        let nw = clamp(s.ww + dx, 5, 100), nh = clamp(s.wh + dy, 4, 100);
        if (!free) { const r = axis(w.x + nw, 0, 'x', 'w'); nw = clamp(r.v - w.x, 5, 100); gx = r.g; const q = axis(w.y + nh, 0, 'y', 'h'); nh = clamp(q.v - w.y, 4, 100); gy = q.g; }
        w.w = nw; w.h = nh; w.auto = false;
      } else {
        let nx = clamp(s.wx + dx, -10, 98), ny = clamp(s.wy + dy, -5, 98);
        if (!free) { const r = axis(nx, w.w, 'x', 'w'); nx = r.v; gx = r.g; const q = axis(ny, s.wh, 'y', 'h'); ny = q.v; gy = q.g; }
        w.x = nx; w.y = ny;
      }
      style(w); guides(gx, gy);
    };
    cap.onpointerup = () => { cap.onpointermove = cap.onpointerup = null; el.classList.remove('drag'); guides(); save(); if (ui.edit === w.id) drawSide(); };
  };
  cap.onclick = e => {
    const a = e.target.dataset.a;
    if (a === 'cfg') { ui.tab = 'widgets'; ui.edit = w.id; drawSide(); }
    if (a === 'del') removeWidget(w);
  };
}
function sendZ(w, dir) {
  const zs = cfg.widgets.map(x => x.z || 0), z = dir === 'back' ? Math.min(...zs) - 1 : Math.max(...zs) + 1; w.z = z; style(w); save();
}
/* Tela dividida / janela estreita: cada widget é reduzido (scale) na proporção janela ÷ tela e
   alargado na mesma proporção, para ocupar a MESMA fração da tela e manter textos, ícones e cartões proporcionais. */
/* referência = largura da TELA do computador: janela em tela cheia = 1; metade da tela (tela dividida) = ~0,5 */
let K = 1;
const calcK = () => { const ref = Math.max(screen.availWidth || 0, screen.width || 0, innerWidth); let k = innerWidth / ref; k = k > .92 ? 1 : Math.max(.5, k); K = +k.toFixed(3); document.documentElement.style.setProperty('--k', K); document.documentElement.style.setProperty('--u', K < 1 ? (ref / 100) + 'px' : '1vw'); return K; };
calcK();
function style(w) {
  const el = els[w.id]; if (!el) return;
  const sc = !TYPES[w.type].free && K < 1, kk = sc ? K : 1;
  el.style.scale = sc ? K : ''; el.style.transformOrigin = sc ? '0 0' : '';
  Object.assign(el.style, { left: w.x + '%', top: w.y + '%', width: (w.w / kk) + '%', height: (w.auto || TYPES[w.type].square) ? 'auto' : (w.h / kk) + '%', minWidth: TYPES[w.type].square ? '112px' : '', textAlign: w.align });
  el.style.setProperty('--s', w.size); el.style.zIndex = w.z != null ? 3 + w.z : ''; el.style.rotate = TYPES[w.type].free ? (w.opts.rot || 0) + 'deg' : ''; el.classList.toggle('postit', !!TYPES[w.type].free); el.style.color = w.textColor || ''; el.style.fontFamily = fontOf(w.font, w.fontCustom); el.style.fontWeight = w.weight || ''; el.classList.toggle('fw', !!w.weight);
  $('.body', el).style.background = w.card ? rgba(w.bgColor, (w.bgOpacity ?? 38) / 100) : '';
  el.classList.toggle('card', w.card); el.classList.toggle('auto', w.auto || !!TYPES[w.type].square);
}
function rerender(w) { const r = TYPES[w.type].render; if (r) r.call(TYPES[w.type], $('.body', els[w.id]), w); }
function removeWidget(w) { const el = els[w.id]; if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 260); } delete els[w.id]; cfg.widgets = cfg.widgets.filter(x => x !== w); if (ui.edit === w.id) ui.edit = null; save(); drawSide(); }

const gX = Object.assign(document.createElement('div'), { className: 'guide gx' }), gY = Object.assign(document.createElement('div'), { className: 'guide gy' });
document.body.append(gX, gY);
function guides(x, y) { gX.style.display = x == null ? 'none' : 'block'; gY.style.display = y == null ? 'none' : 'block'; if (x != null) gX.style.left = x + '%'; if (y != null) gY.style.top = y + '%'; }

setInterval(() => !document.hidden && cfg?.widgets.forEach(w => { const t = TYPES[w.type]; if (t.tick && els[w.id]) t.tick($('.body', els[w.id]), w); }), 1000);

/* botão rápido: nova nota livre, em cascata, ciclando as cores */
function newNote() {
  if (activePage().type === 'board') return;
  const n = cfg.widgets.filter(x => x.type === 'postit').length, top = Math.max(0, ...cfg.widgets.map(x => x.z || 0));
  const w = createWidget('postit', { x: 38 + (n % 6) * 2.2, y: 26 + (n % 6) * 3.5, z: top + 1, bgColor: NOTE_COLORS[n % NOTE_COLORS.length], opts: { rot: [-3, 2, -1.5, 3, -2, 1][n % 6] } });
  cfg.widgets.push(w); mount(w); save(); setTimeout(() => $('textarea', els[w.id])?.focus(), 80);
}
$('#addnote').onclick = newNote;

/* ---- Atualização automática a cada 15 min (clima, notícias; o trânsito tem a própria rotina; o resumo do Claude nunca é refeito sozinho para não gastar créditos) ---- */
const WX_MS = 4 * 60e3, NEWS_MS = 15 * 60e3; let wxT = Date.now(), newsT = Date.now();
function autoRefresh() {
  if (document.hidden || NET.offline || !cfg) return;
  const now = Date.now(), doWx = now - wxT >= WX_MS, doNews = now - newsT >= NEWS_MS; if (!doWx && !doNews) return;
  if (doWx) wxT = now; if (doNews) newsT = now;
  cfg.widgets.forEach(w => {
    const b = els[w.id] && $(".body", els[w.id]); if (!b) return;
    try {
      if (doWx && w.type === "weather") TYPES.weather.render(b, w);
      else if (doNews && (w.type === "news" || w.type === "newsdia")) renderNews(TYPES[w.type], b, w, true);
    } catch { }
  });
}
setInterval(autoRefresh, 60e3); document.addEventListener('visibilitychange', () => !document.hidden && autoRefresh());

let kT; addEventListener('resize', () => { clearTimeout(kT); kT = setTimeout(() => { const old = K; calcK(); if (K !== old && cfg) cfg.widgets.forEach(style); }, 120); });
