/* =====================  FUNDO  ===================== */
const PRESETS = {
  carros: { label: 'Carros (selecionados)', cats: ['Featured_pictures_of_automobiles', 'Quality_images_of_automobiles'] },
  esportivos: { label: 'Esportivos', q: 'sports car' }, supercarros: { label: 'Supercarros', q: 'supercar' },
  classicos: { label: 'Carros clássicos', q: 'classic car' }, rua: { label: 'Carros na cidade à noite', q: 'car night city' },
  natureza: { label: 'Natureza', q: 'landscape mountains' }, custom: { label: 'Minha busca…' },
};
/* Temas de wallpaper: só trocam a imagem de fundo. Para criar outro, coloque a imagem em temas/ e adicione uma linha aqui. */
const TEMAS = {};
const WAPI = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1920';
async function commonsList() {
  const b = cfg.bg, p = PRESETS[b.preset] || PRESETS.carros, q = b.preset === 'custom' ? b.query.trim() : p.q;
  const key = 'list:' + b.preset + ':' + q, c = await store.get(key, null);
  if (c && Date.now() - c.t < 3 * 864e5 && c.items.length) return c.items;
  const urls = p.cats ? p.cats.map(x => `${WAPI}&generator=categorymembers&gcmtitle=Category:${x}&gcmtype=file&gcmlimit=100`)
    : [`${WAPI}&generator=search&gsrnamespace=6&gsrlimit=50&gsroffset=${Math.floor(Math.random() * 60)}&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}`];
  const items = [];
  for (const u of urls) {
    try {
      const j = await (await fetch(u)).json();
      for (const pg of Object.values(j.query?.pages || {})) {
        const ii = pg.imageinfo?.[0]; if (!ii?.thumburl || !/\.jpe?g(\?|$)/i.test(ii.thumburl) || ii.width < 1800 || ii.width < ii.height * 1.3) continue;
        items.push({ src: ii.thumburl, page: ii.descriptionshorturl, title: pg.title.replace(/^File:/, '').replace(/\.\w+$/, ''), by: (ii.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, '').slice(0, 40), from: 'Wikimedia Commons' });
      }
    } catch { }
  }
  if (items.length) store.set(key, { t: Date.now(), items });
  return items;
}
const pickRandom = (arr, avoid) => { if (!arr.length) return null; let i; do { i = Math.floor(Math.random() * arr.length); } while (arr.length > 1 && arr[i].src === avoid); return arr[i]; };

async function pickBg(force) {
  const b = cfg.bg;
  if (b.source === 'color') return showBg(null);
  const cur = b.current, lim = { tab: 0, hour: 36e5, day: 864e5, pause: Infinity }[b.freq];
  if (!force && cur && cur.source === b.source && Date.now() - cur.t < lim) return showBg(cur);
  let it = null;
  try {
    if (b.source === 'commons') it = pickRandom(await commonsList(), cur?.src);
    else if (b.source === 'unsplash' && b.unsplashKey) {
      const j = await (await fetch(`https://api.unsplash.com/photos/random?orientation=landscape&query=${encodeURIComponent(b.query || 'car')}&client_id=${encodeURIComponent(b.unsplashKey)}`)).json();
      if (j.urls) it = { src: j.urls.raw + '&w=1920&q=80&fit=max', page: j.links.html, title: j.alt_description || 'Foto', by: j.user.name, from: 'Unsplash' };
    } else if (b.source === 'upload') { const u = pickRandom(uploads.map(s => ({ src: s })), cur?.src); if (u) it = { ...u, title: 'Minha foto', from: 'Upload', noCurrent: true }; }
    else if (b.source === 'fav') it = pickRandom(b.fav, cur?.src);
    else if (b.source === 'tema') { const t = TEMAS[b.tema] || { src: '', label: '' }; it = { src: t.src, title: t.label.replace(/^\S+\s/, ''), from: 'Tema', noCurrent: true }; }
  } catch { }
  if (!it) return showBg(cur && cur.source === b.source ? cur : null);
  it.t = Date.now(); it.source = b.source;
  if (!it.noCurrent) { b.current = it; save(); }
  showBg(it);
}
let shownBg = null;
function showBg(it) {
  const bg = $('#bg'), b = cfg.bg; shownBg = it; filters();
  if (!it) {
    bg.style.backgroundImage = `linear-gradient(${b.angle}deg,${gradColors(b.grad, b.color1, b.color2).join(',')})`; bg.classList.add('on'); $('#credit').innerHTML = ''; return;
  }
  const img = new Image();
  img.onload = () => { bg.style.backgroundImage = `url("${it.src}")`; bg.classList.add('on'); };
  img.src = it.src;
  const isFav = b.fav.some(f => f.src === it.src);
  $('#credit').innerHTML = `📷 ${it.page ? `<a href="${esc(it.page)}">${esc(it.title.slice(0, 50))}</a>` : esc(it.title)}${it.by ? ' — ' + esc(it.by) : ''} • ${esc(it.from)}<button id="cFav" title="Favoritar">${isFav ? '♥' : '♡'}</button><button id="cNext">↻ próxima</button>`;
  $('#cFav').onclick = () => toggleFav(it); $('#cNext').onclick = () => { bg.classList.remove('on'); setTimeout(() => pickBg(true), 250); };
}
function filters() {
  const b = cfg.bg, bg = $('#bg');
  bg.style.filter = `blur(${(b.blur * 0.3).toFixed(1)}px) brightness(${b.brightness}%) contrast(${b.contrast}%) saturate(${b.saturate}%) grayscale(${b.gray}%)`;
  bg.style.transform = b.blur > 0 ? `scale(${1 + b.blur * .0009})` : '';
  $('#shade').style.background = `rgba(0,0,0,${b.dim / 100})`;
}
function toggleFav(it) {
  const f = cfg.bg.fav, i = f.findIndex(x => x.src === it.src);
  if (i >= 0) f.splice(i, 1); else if (!it.noCurrent) f.push({ src: it.src, page: it.page, title: it.title, by: it.by, from: it.from });
  save(); const c = $('#cFav'); if (c) c.textContent = f.some(x => x.src === it.src) ? '♥' : '♡'; if (ui.tab === 'bg') drawSide();
}
async function resizeFile(file) {
  const bm = await createImageBitmap(file), r = Math.min(1, 1920 / bm.width), c = document.createElement('canvas');
  c.width = bm.width * r; c.height = bm.height * r; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
}
