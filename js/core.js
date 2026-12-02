/* MyDash — núcleo: utilidades, armazenamento e registro de widgets */
/* ---- Rede protegida: só https, sem cookies, sem referer; "modo offline" bloqueia tudo ---- */
const NET = { offline: false };
const _fetch = window.fetch.bind(window);
window.fetch = (u, o) => {
  let url; try { url = new URL(u, location.href); } catch { return Promise.reject(new TypeError('URL inválida')); }
  if (url.protocol !== 'https:') return Promise.reject(new TypeError('Bloqueado: só https'));
  if (NET.offline) return Promise.reject(new TypeError('Modo offline ligado'));
  return _fetch(url.href, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', ...(o || {}) });
};
/* ---- Modos de desempenho ---- */
const PERF = { low: { fps: 0, k: 0, dpr: 1, cards: false, snow: false }, mid: { fps: 30, k: .5, dpr: 1, cards: false, snow: true }, high: { fps: 60, k: 1, dpr: 1.5, cards: true, snow: true } };
const perf = () => PERF[cfg?.perf] || PERF.mid;
const setPerfClass = () => { document.body.classList.remove('perf-low', 'perf-mid', 'perf-high'); document.body.classList.add('perf-' + (PERF[cfg?.perf] ? cfg.perf : 'mid')); };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get: (k, d) => new Promise(r => chrome.storage.local.get(k, v => r(v[k] ?? d))),
  set: (k, v) => new Promise(r => chrome.storage.local.set({ [k]: v }, r)),
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const favicon = u => { try { return `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(new URL(u).origin)}&size=32`; } catch { return ''; } }; // ícone vem do próprio navegador, nada é enviado à internet
const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const rgba = (h, a) => { const n = parseInt((h || '#000000').slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
let cfg, uploads = [];
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 120); };
let toastT;
const savedToast = () => {
  let t = document.querySelector('#saved'); if (!t) { t = Object.assign(document.createElement('div'), { id: 'saved', textContent: '✓ Salvo' }); document.body.appendChild(t); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1300);
};
/* grava em 3 lugares: chrome.storage (principal), cópia de segurança e espelho no localStorage */
const flush = async () => {
  clearTimeout(saveT); if (!cfg) return;
  const json = JSON.stringify(cfg);
  try { localStorage.setItem('cfg_mirror', json); } catch { }
  await store.set('cfg', cfg); chrome.storage.local.set({ cfg_bak: cfg, cfg_bak_t: Date.now() }); savedToast();
};
addEventListener('pagehide', flush); addEventListener('blur', flush); addEventListener('beforeunload', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());

/* =====================  WIDGETS  ===================== */
const TYPES = {};
const T = (type, label, def) => (TYPES[type] = { label, ...def });

/* ---- cores e gradientes prontos ---- */
const PALETTE = ['#ffffff', '#cbd5e1', '#0a0c10', '#ffd24a', '#ff9f43', '#ff6b6b', '#ff4d94', '#a06bff', '#4da3ff', '#22d3ee', '#7cf0c0', '#a3e635'];
const GRADS = [
  { id: 'por-do-sol', name: 'Pôr do sol', stops: ['#ffd24a', '#ff7a3d', '#ff3d6e'] },
  { id: 'oceano', name: 'Oceano', stops: ['#4da3ff', '#7cf0c0'] },
  { id: 'aurora', name: 'Aurora', stops: ['#7cf0c0', '#4da3ff', '#a06bff'] },
  { id: 'fogo', name: 'Fogo', stops: ['#ffb347', '#ff416c'] },
  { id: 'neon', name: 'Neon', stops: ['#00f5a0', '#00d9f5'] },
  { id: 'lavanda', name: 'Lavanda', stops: ['#a18cd1', '#fbc2eb'] },
  { id: 'ouro', name: 'Ouro', stops: ['#f6d365', '#fda085'] },
  { id: 'gelo', name: 'Gelo', stops: ['#e0f7ff', '#74b9ff'] },
  { id: 'floresta', name: 'Floresta', stops: ['#d4fc79', '#56ab2f'] },
  { id: 'rosa', name: 'Rosa', stops: ['#ff9a9e', '#fad0c4'] },
  { id: 'cinema', name: 'Cinema', stops: ['#f5c518', '#e50914'] },
  { id: 'noite', name: 'Noite', stops: ['#0f172a', '#334155'] },
  { id: 'branco', name: 'Branco', stops: ['#ffffff', '#9fb3c8'] },
];
const gradColors = (id, a, b) => (GRADS.find(g => g.id === id) || { stops: [a || '#ffffff', b || a || '#ffffff'] }).stops;
const cssGrad = (stops, deg = 90) => `linear-gradient(${deg}deg,${stops.join(',')})`;
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lerpColor = (stops, t) => {
  const x = clamp(t, 0, 1) * (stops.length - 1), i = Math.min(Math.floor(x), stops.length - 2), f = x - i;
  const A = hex2rgb(stops[i]), B = hex2rgb(stops[i + 1]);
  return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * f)).join(',')})`;
};

/* ---- fontes (todas instaladas no macOS; "Outra" aceita qualquer nome instalado) ---- */
const FONT_LIST = [['sys', 'Apple SF', '-apple-system,"SF Pro Display","Segoe UI",Roboto,sans-serif'], ['round', 'SF Arredondada', '"SF Pro Rounded",ui-rounded,"Nunito","Varela Round",sans-serif'], ['helv', 'Helvetica Neue', '"Helvetica Neue",Helvetica,Arial,sans-serif'], ['avenir', 'Avenir Next', '"Avenir Next",Avenir,sans-serif'], ['avcond', 'Avenir Condensada', '"Avenir Next Condensed","Arial Narrow",sans-serif'], ['futura', 'Futura', 'Futura,"Trebuchet MS",sans-serif'], ['gill', 'Gill Sans', '"Gill Sans",Calibri,sans-serif'], ['optima', 'Optima', 'Optima,Candara,sans-serif'], ['din', 'DIN Alternate', '"DIN Alternate","DIN Condensed",sans-serif'], ['mono', 'SF Mono', 'ui-monospace,"SF Mono",Menlo,monospace'], ['courier', 'Courier New', '"Courier New",Courier,monospace'], ['typewriter', 'American Typewriter', '"American Typewriter",Courier,serif'], ['serif', 'Georgia', 'Georgia,"Times New Roman",serif'], ['didot', 'Didot', 'Didot,"Bodoni 72",serif'], ['baskerville', 'Baskerville', 'Baskerville,"Palatino",serif'], ['rockwell', 'Rockwell', 'Rockwell,"Courier New",serif'], ['impact', 'Impact', 'Impact,"Arial Black",sans-serif'], ['copperplate', 'Copperplate', 'Copperplate,"Copperplate Gothic Light",serif'], ['marker', 'Marker Felt', '"Marker Felt","Comic Sans MS",cursive'], ['chalk', 'Chalkboard', '"Chalkboard SE","Comic Sans MS",cursive'], ['bradley', 'Bradley Hand', '"Bradley Hand","Segoe Print",cursive'], ['brush', 'Brush Script', '"Brush Script MT","Snell Roundhand",cursive'], ['zapfino', 'Zapfino', 'Zapfino,"Snell Roundhand",cursive']];
const FONT_CSS = Object.fromEntries(FONT_LIST.map(([k, , c]) => [k, c]));
const fontOf = (k, custom) => custom ? `"${custom}",${FONT_CSS.sys}` : FONT_CSS[k] || '';
