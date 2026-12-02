/* Relógios (digitais, analógicos, em palavras, lunar) e complicações redondas estilo Apple Watch */
const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta'];
const numPt = n => n < 20 ? NUM[n] : DEZ[Math.floor(n / 10)] + (n % 10 ? ' e ' + NUM[n % 10] : '');
const HORA_PT = ['doze', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze'];
function palavras(d) {
  const h = d.getHours() % 12, m = d.getMinutes(), nx = (h + 1) % 12, art = x => (x === 1 ? 'à ' : 'às ') + HORA_PT[x];
  if (m === 0) return `${HORA_PT[h]} em ponto`; if (m === 15) return `${HORA_PT[h]} e quinze`; if (m === 30) return `${HORA_PT[h]} e meia`;
  if (m === 45) return `um quarto para ${nx === 1 ? 'a uma' : 'as ' + HORA_PT[nx]}`;
  return `${HORA_PT[h]} e ${numPt(m)}`;
}
/* lua: idade 0..1 (0 = nova); hemisfério sul (crescente iluminada à esquerda) */
const SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
const moonAge = ms => (((ms / 864e5 - NEW0) / SYN) % 1 + 1) % 1;
const moonName = p => p < .03 || p > .97 ? 'Lua nova' : p < .22 ? 'Crescente' : p < .28 ? 'Quarto crescente' : p < .47 ? 'Crescente gibosa' : p < .53 ? 'Lua cheia' : p < .72 ? 'Minguante gibosa' : p < .78 ? 'Quarto minguante' : 'Minguante';
function moonLit(cx, cy, r, p) {   // caminho da parte iluminada
  const c = Math.cos(2 * Math.PI * p), rx = Math.abs(c) * r, wax = p < .5;
  const outer = wax ? 0 : 1, term = wax ? (c > 0 ? 1 : 0) : (c > 0 ? 0 : 1);
  return `M${cx} ${cy - r}A${r} ${r} 0 0 ${outer} ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${term} ${cx} ${cy - r}Z`;
}
const ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function analogFace(st, o) {
  const ac = o.c1, tk = (i, a, b, w, op = 1, col = 'currentColor') => `<line x1="0" y1="${-a}" x2="0" y2="${-b}" stroke="${col}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" transform="rotate(${i * 6})"/>`;
  let f = '';
  if (st === 'classico') {
    f += `<circle r="97" fill="none" stroke="currentColor" stroke-opacity=".85" stroke-width="2"/>`;
    for (let i = 0; i < 60; i++) f += i % 5 ? tk(i, 90, 94, 1, .5) : tk(i, 86, 94, 2.4);
    for (let n = 1; n <= 12; n++) { const a = n * Math.PI / 6; f += `<text x="${(Math.sin(a) * 71).toFixed(1)}" y="${(-Math.cos(a) * 71 + 7).toFixed(1)}" text-anchor="middle" font-size="19" fill="currentColor">${n}</text>`; }
  } else if (st === 'minimal') {
    for (let i = 0; i < 12; i++) f += `<circle cx="${(Math.sin(i * Math.PI / 6) * 90).toFixed(1)}" cy="${(-Math.cos(i * Math.PI / 6) * 90).toFixed(1)}" r="${i % 3 ? 1.6 : 3}" fill="currentColor" fill-opacity="${i % 3 ? .6 : 1}"/>`;
  } else if (st === 'romano') {
    f += `<circle r="97" fill="none" stroke="currentColor" stroke-opacity=".8" stroke-width="1.6"/><circle r="92" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width=".8"/>`;
    for (let i = 0; i < 60; i += 1) if (i % 5) f += tk(i, 86, 89, .8, .5);
    for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6; f += `<text x="${(Math.sin(a) * 72).toFixed(1)}" y="${(-Math.cos(a) * 72 + 6).toFixed(1)}" text-anchor="middle" font-size="${ROM[n].length > 2 ? 15 : 18}" font-family="Georgia,serif" fill="currentColor">${ROM[n]}</text>`; }
  } else if (st === 'moderno') {
    for (const i of [0, 15, 30, 45]) f += tk(i, 80, 96, 5, 1, i === 0 ? ac : 'currentColor');
    for (let i = 0; i < 60; i += 5) if (i % 15) f += tk(i, 90, 96, 2, .55);
  } else if (st === 'pontos') {
    for (let i = 0; i < 60; i++) f += `<circle cx="${(Math.sin(i * Math.PI / 30) * 92).toFixed(1)}" cy="${(-Math.cos(i * Math.PI / 30) * 92).toFixed(1)}" r="${i % 5 ? 1.2 : 3}" fill="currentColor" fill-opacity="${i % 5 ? .45 : 1}"/>`;
  } else if (st === 'barras') {
    for (let i = 0; i < 12; i++) f += `<line x1="0" y1="-74" x2="0" y2="-93" stroke="${i % 3 ? 'currentColor' : ac}" stroke-width="${i % 3 ? 5 : 8}" stroke-linecap="round" transform="rotate(${i * 30})"/>`;
  }
  const th = st === 'moderno' || st === 'barras' ? [7, 4.5] : st === 'minimal' ? [3.4, 2] : [5, 3.2];
  f += `<g class="hh"><line y1="9" y2="-48" stroke="currentColor" stroke-width="${th[0]}" stroke-linecap="round"/></g><g class="mh"><line y1="12" y2="-72" stroke="currentColor" stroke-width="${th[1]}" stroke-linecap="round"/></g>`;
  if (o.seconds) f += `<g class="sh"><line y1="16" y2="-80" stroke="${ac}" stroke-width="1.8" stroke-linecap="round"/><circle r="4" fill="${ac}"/></g>`;
  f += `<circle r="${st === 'minimal' ? 3.4 : 5}" fill="${o.seconds ? ac : 'currentColor'}"/>`;
  return f;
}
function lunarFace(o, d) {
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), today = d.getDate(), ac = o.c1;
  let s = `<circle cx="200" cy="200" r="196" fill="rgba(0,0,0,.4)" stroke="currentColor" stroke-opacity=".18" stroke-width="2"/>`;
  s += `<circle cx="200" cy="200" r="152" fill="none" stroke="currentColor" stroke-opacity=".16"/><circle cx="200" cy="200" r="118" fill="none" stroke="currentColor" stroke-opacity=".16"/>`;
  for (let i = 1; i <= n; i++) {
    const a = (i - today) / n * 360, p = moonAge(new Date(d.getFullYear(), d.getMonth(), i, 12).getTime()), cur = i === today;
    s += `<text transform="rotate(${a.toFixed(2)} 200 200)" x="200" y="${cur ? 38 : 40}" text-anchor="middle" font-size="${cur ? 21 : 15}" font-weight="${cur ? 700 : 400}" fill="${cur ? '#fff' : 'currentColor'}" fill-opacity="${cur ? 1 : .6}">${String(i).padStart(2, '0')}</text>`;
    s += `<g transform="rotate(${a.toFixed(2)} 200 200)"><circle cx="200" cy="${cur ? 72 : 74}" r="${cur ? 11 : 8}" fill="#2a2f3a"/><path d="${moonLit(200, cur ? 72 : 74, cur ? 11 : 8, p)}" fill="${cur ? '#fff' : '#dfe5ee'}"/></g>`;
  }
  s += `<g class="mt">${[...Array(60)].map((_, i) => `<line x1="200" y1="${i % 5 ? 98 : 94}" x2="200" y2="104" stroke="${ac}" stroke-width="${i % 5 ? 2 : 3}" transform="rotate(${i * 6} 200 200)" data-i="${i}" stroke-opacity=".25"/>`).join('')}</g>`;
  const p = moonAge(d.getTime());
  s += `<defs><radialGradient id="mg${o._id}" cx=".4" cy=".35"><stop offset="0" stop-color="#4a505c"/><stop offset="1" stop-color="#14171d"/></radialGradient></defs><circle cx="200" cy="200" r="86" fill="url(#mg${o._id})"/><path d="${moonLit(200, 200, 86, p)}" fill="#cfd6e2" fill-opacity=".22"/><circle cx="215" cy="180" r="14" fill="#000" fill-opacity=".12"/><circle cx="178" cy="226" r="20" fill="#000" fill-opacity=".1"/><circle cx="224" cy="236" r="9" fill="#000" fill-opacity=".12"/>`;
  s += `<text class="lt" x="200" y="214" text-anchor="middle" font-size="58" font-weight="300" fill="#fff"></text><text class="ld" x="200" y="254" text-anchor="middle" font-size="17" fill="currentColor" fill-opacity=".9"></text><text class="ln" x="200" y="274" text-anchor="middle" font-size="13" fill="currentColor" fill-opacity=".6"></text>`;
  return s;
}

const CLOCK_STYLES = [['digital', 'Digital grande'], ['empilhado', 'Digital empilhado (12 / 45)'], ['data', 'Digital com data (12:45 DOMINGO 1 ABR)'], ['palavras', 'Por extenso (duas e quarenta e cinco)'], ['classico', 'Analógico clássico'], ['minimal', 'Analógico minimal'], ['romano', 'Analógico romano'], ['moderno', 'Analógico moderno'], ['pontos', 'Analógico de pontos'], ['barras', 'Analógico de barras'], ['lunar', 'Lunar (calendário + fases da lua, estilo Apple)']];
T('clock', 'Relógio', {
  box: { x: 25, y: 29, w: 50 }, opts: { style: 'digital', hour12: false, seconds: false, date: false, size: 260, c1: '#ff5a4d', _id: '' },
  fields: [{ k: 'style', label: 'Modelo do relógio', type: 'select', options: CLOCK_STYLES }, { k: 'hour12', label: 'Formato 12h', type: 'checkbox' }, { k: 'seconds', label: 'Mostrar segundos', type: 'checkbox' }, { k: 'date', label: 'Mostrar data (digital)', type: 'checkbox' },
    { k: 'size', label: 'Tamanho do relógio analógico/lunar (px)', type: 'range', min: 120, max: 640, step: 10 }, { k: 'c1', label: 'Cor de destaque (ponteiro, ticks)', type: 'color' }],
  render(b, w) {
    const o = w.opts, st = o.style; o._id = w.id; this.last = '';
    if (st === 'lunar') b.innerHTML = `<svg class="ck-svg" viewBox="0 0 400 400" style="width:${o.size}px;max-width:100%">${lunarFace(o, new Date())}</svg>`;
    else if (CLOCK_STYLES.findIndex(x => x[0] === st) >= 4) b.innerHTML = `<svg class="ck-svg" viewBox="-100 -100 200 200" style="width:${o.size}px;max-width:100%">${analogFace(st, o)}</svg>`;
    else b.innerHTML = '<div class="ck"></div>';
    b.dataset.day = ''; this.tick(b, w);
  },
  tick(b, w) {
    const o = w.opts, st = o.style, d = new Date(), hh = d.getHours(), mm = d.getMinutes(), ss = d.getSeconds();
    const hour = (o.hour12 ? (hh % 12 || 12) : String(hh).padStart(2, '0')), min = String(mm).padStart(2, '0'), sec = String(ss).padStart(2, '0');
    const wk = d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', ''), dm = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
    if (st === 'digital') { const k = `${hour}:${min}${o.seconds ? ':' + sec : ''}|${o.date ? wk + dm : ''}`; if (b.dataset.k !== k) { b.dataset.k = k; $('.ck', b).innerHTML = `<div class="c">${hour}:${min}${o.seconds ? ':' + sec : ''}</div>${o.date ? `<div class="cd big">${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>` : ''}`; } }
    else if (st === 'empilhado') { const k = `${hour}${min}${o.seconds ? sec : ''}`; if (b.dataset.k !== k) { b.dataset.k = k; $('.ck', b).innerHTML = `<div class="ck-st"><b>${hour}</b><b>${min}</b>${o.seconds ? `<small>${sec}</small>` : ''}</div>${o.date ? `<div class="cd">${wk}, ${dm}</div>` : ''}`; } }
    else if (st === 'data') { const k = `${hour}${min}${o.seconds ? sec : ''}${dm}`; if (b.dataset.k !== k) { b.dataset.k = k; $('.ck', b).innerHTML = `<div class="ck-dt"><b>${hour}:${min}${o.seconds ? `<small>${sec}</small>` : ''}</b><span>${wk.toUpperCase()}</span><span>${dm.toUpperCase()}</span></div>`; } }
    else if (st === 'palavras') { const k = palavras(d); if (b.dataset.k !== k) { b.dataset.k = k; $('.ck', b).innerHTML = `<div class="ck-w">${esc(k.toUpperCase())}</div>${o.date ? `<div class="cd">${wk}, ${dm}</div>` : ''}`; } }
    else if (st === 'lunar') {
      const day = d.toDateString(); if (b.dataset.day !== day) { b.dataset.day = day; $('.ck-svg', b).innerHTML = lunarFace(o, d); b.dataset.mm = ''; }
      $('.lt', b).textContent = `${hour}:${min}`; $('.ld', b).textContent = `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`; $('.ln', b).textContent = moonName(moonAge(d.getTime()));
      if (b.dataset.mm !== String(mm)) { b.dataset.mm = String(mm); $$('.mt line', b).forEach(l => l.setAttribute('stroke-opacity', +l.dataset.i <= mm ? 1 : .25)); }
    } else {
      const rot = (sel, deg) => { const e = $(sel, b); if (e) e.setAttribute('transform', `rotate(${deg})`); };
      rot('.hh', (hh % 12 + mm / 60) * 30); rot('.mh', (mm + ss / 60) * 6); rot('.sh', ss * 6);
    }
  },
});

/* ---- Complicações redondas (estilo Apple Watch) ---- */
const wxCache = {};
async function compWx(o) {
  const key = o.city; if (wxCache[key] && Date.now() - wxCache[key].t < 24e4) return wxCache[key]; if (wxCache[key]?.busy) return wxCache[key];
  wxCache[key] = { ...(wxCache[key] || {}), busy: 1, t: wxCache[key]?.t || 0 };
  try {
    await geoResolve(o);
    const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m&hourly=precipitation_probability,uv_index&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=1&timezone=auto`)).json();
    const hi = Math.max(0, j.hourly.time.findIndex(x => x.slice(0, 13) === j.current.time.slice(0, 13)));
    const f = s => { const t = new Date(s); return t.getHours() * 60 + t.getMinutes(); };
    wxCache[key] = { t: Date.now(), temp: j.current.temperature_2m, code: j.current.weather_code, day: !!j.current.is_day, min: j.daily.temperature_2m_min[0], max: j.daily.temperature_2m_max[0], rise: f(j.daily.sunrise[0]), set: f(j.daily.sunset[0]), wind: j.current.wind_speed_10m, wdir: j.current.wind_direction_10m, rain: j.hourly.precipitation_probability[hi] ?? 0, uv: j.hourly.uv_index[hi] ?? 0, uvmax: j.daily.uv_index_max[0] };
  } catch { wxCache[key] = { ...wxCache[key], busy: 0, t: Date.now() - 6e5 }; }
  return wxCache[key];
}
const aqiCache = {};
async function compAqi(o) {
  const c = aqiCache[o.city]; if (c && (c.busy || Date.now() - c.t < 24e4)) return c; aqiCache[o.city] = { ...(c || {}), busy: 1, t: c?.t || 0 };
  try { const j = await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${o.lat}&longitude=${o.lon}&current=us_aqi,pm2_5&timezone=auto`)).json(); aqiCache[o.city] = { t: Date.now(), aqi: j.current.us_aqi, pm: j.current.pm2_5 }; }
  catch { aqiCache[o.city] = { ...aqiCache[o.city], busy: 0, t: Date.now() - 6e5 }; }
  return aqiCache[o.city];
}
const batt = { v: null }; navigator.getBattery?.().then(x => { const u = () => batt.v = x.level; u(); x.onlevelchange = u; });
const dayPct = () => { const wh = allWidgets().find(x => x.type === 'workhours'), s = hm(wh?.opts.start || '09:00'), e = hm(wh?.opts.end || '18:00'), d = new Date(), now = d.getHours() * 60 + d.getMinutes(); return { p: clamp((now - s) / (e - s), 0, 1), left: Math.max(0, e - now) }; };
const taskPct = () => { const it = allWidgets().filter(x => x.type === 'tasks').flatMap(x => x.data.items || []), dn = it.filter(t => t.done).length; return { p: it.length ? dn / it.length : 0, dn, n: it.length }; };
const ARC = 2 * Math.PI * 40 * .75;
const COMP_KINDS = [['temp', 'Temperatura (medidor)'], ['weather', 'Tempo (ícone animado)'], ['workday', 'Jornada do dia (%)'], ['timeleft', 'Tempo que falta do dia'], ['tasks', 'Tarefas (%)'], ['battery', 'Bateria'], ['rings', 'Anéis de atividade (dia + tarefas + bateria)'], ['date', 'Data'], ['moon', 'Fase da lua'], ['sun', 'Pôr/nascer do sol'], ['rain', 'Chance de chuva'], ['wind', 'Velocidade do vento'], ['uv', 'Raios UV (índice)'], ['aqi', 'Qualidade do ar'], ['workhours', 'Horário de trabalho'], ['worked', 'Horas trabalhadas hoje']];
const COMP_COL = { temp: ['#4da3ff', '#7cf0c0', '#ffd24a', '#ff6b6b'], workday: ['#4da3ff', '#7cf0c0'], tasks: ['#ff9f43', '#ffd24a'], battery: ['#7cf0c0', '#a3e635'], timeleft: ['#a06bff', '#ff4d94'], sun: ['#ffd24a', '#ff9f43'], rain: ['#4da3ff', '#22d3ee'], wind: ['#7cf0c0', '#4da3ff'], uv: ['#4ade80', '#a3e635', '#ffd24a', '#ff9f43', '#ff4d4d', '#c04dff'], aqi: ['#4ade80', '#ffd24a', '#ff9f43', '#ff4d4d', '#c04dff', '#8b1a3a'], workhours: ['#4da3ff', '#a06bff'], worked: ['#7cf0c0', '#4da3ff'] };
const SEG = { uv: 1, aqi: 1 };
T('comp', 'Complicação redonda (estilo Apple)', {
  square: true, box: { x: 80, y: 4, w: 8 }, card: true, auto: true, bgOpacity: 55, opts: { kind: 'temp', grad: 'auto', c1: '#7cf0c0', c2: '#4da3ff', shape: 'circle', marker: true, city: 'São Paulo', lat: -23.55, lon: -46.63, _c: 'São Paulo' },
  fields: [{ k: 'kind', label: 'O que mostrar', type: 'select', options: COMP_KINDS }, { k: 'marker', label: 'Bolinha marcando o valor no anel', type: 'checkbox' }, { k: 'shape', label: 'Formato', type: 'select', options: [['circle', 'Redondo'], ['squircle', 'Quadrado arredondado']] }, { k: 'grad', label: 'Cores do anel (auto = padrão do tipo)', type: 'gradient', custom: ['c1', 'c2'] }, { k: 'city', label: 'Cidade (temperatura / tempo / sol)', type: 'text' }],
  render(b, w) {
    b.classList.add('compb'); b.classList.toggle('sq', w.opts.shape === 'squircle'); const id = 'cg' + w.id, o = w.opts;
    const stops = o.grad === 'auto' ? (COMP_COL[o.kind] || COMP_COL.workday) : gradColors(o.grad, o.c1, o.c2);
    const g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.map((c, i) => `<stop offset="${(i / Math.max(1, stops.length - 1) * 100).toFixed(0)}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
    const gauge = `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="9" stroke-linecap="round" stroke-dasharray="${ARC} 999" transform="rotate(135 50 50)"/><circle class="ga" cx="50" cy="50" r="40" fill="none" stroke="url(#${id})" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 999" transform="rotate(135 50 50)"/>`;
    const ring = (r, col, cls) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-opacity=".22" stroke-width="9"/><circle class="${cls}" cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 999" transform="rotate(-90 50 50)"/>`;
    const full = kind => ({ temp: 1, workday: 1, timeleft: 1, tasks: 1, battery: 1, sun: 1, rain: 1, wind: 1, uv: 1, aqi: 1, workhours: 1, worked: 1 }[kind]);
    const seg = () => [...Array(48)].map((_, i) => `<circle cx="50" cy="50" r="40" fill="none" stroke="${lerpColor(stops, i / 47)}" stroke-width="9" stroke-dasharray="${(ARC / 48 + .6).toFixed(2)} 999" transform="rotate(${(135 + i * 270 / 48).toFixed(2)} 50 50)"/>`).join('');
    const mk = o.marker !== false ? '<circle class="mk" r="5.2" fill="#fff" stroke="rgba(0,0,0,.45)" stroke-width="1.4" cx="-20" cy="-20"/>' : '';
    b.innerHTML = `<svg viewBox="0 0 100 100">${g}${full(o.kind) ? (SEG[o.kind] ? `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="9" stroke-dasharray="${ARC} 999" transform="rotate(135 50 50)"/>${seg()}` : gauge) + mk : o.kind === 'rings' ? ring(42, '#ff375f', 'r1') + ring(30, '#a3e635', 'r2') + ring(18, '#22d3ee', 'r3') : ''}<g class="ct"></g></svg>`;
    this.tick(b, w);
  },
  tick(b, w) {
    const o = w.opts, k = o.kind, d = new Date(), ct = $('.ct', b), ga = $('.ga', b); let html = '', p = null;
    const fit = (v, sz, max) => String(v).length * sz * .56 > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '';
    const T1 = (v, y = 56, sz = 26) => `<text x="50" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="600" fill="currentColor"${fit(v, sz, 60)}>${v}</text>`, T2 = (v, y = 72, sz = 11, op = .85) => { sz = Math.max(sz, 10.5); return `<text x="50" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="500" fill="currentColor" fill-opacity="${Math.max(op, .8)}"${fit(v, sz, 62)}>${v}</text>`; };
    if (k === 'temp' || k === 'weather' || k === 'sun') {
      let c = wxCache[o.city]; if (!c || (!c.busy && Date.now() - c.t > 24e4)) compWx(o); c = wxCache[o.city];
      if (!c || c.temp == null) html = T1('…');
      else if (k === 'temp') { p = clamp((c.temp - c.min) / Math.max(1, c.max - c.min), 0, 1); html = T1(Math.round(c.temp) + '°', 57) + T2(`${Math.round(c.min)}° · ${Math.round(c.max)}°`, 75, 9); }
      else if (k === 'weather') html = `<g transform="translate(26 14) scale(.75)">${wInner(c.code, c.day)}</g>` + T1(Math.round(c.temp) + '°', 82, 20);
      else { const now = d.getHours() * 60 + d.getMinutes(), nxt = now < c.rise ? c.rise : now < c.set ? c.set : c.rise, t = String(Math.floor(nxt / 60)).padStart(2, '0') + ':' + String(nxt % 60).padStart(2, '0'); p = c.set > c.rise ? clamp((now - c.rise) / (c.set - c.rise), 0, 1) : 0; html = T1(t, 56, 22) + T2(now >= c.rise && now < c.set ? 'pôr do sol' : 'nascer', 74); }
    } else if (k === 'rain' || k === 'wind' || k === 'uv' || k === 'aqi') {
      let c = wxCache[o.city]; if (!c || (!c.busy && Date.now() - c.t > 24e4)) compWx(o); c = wxCache[o.city];
      if (k === 'aqi') { let a = aqiCache[o.city]; if (!a || (!a.busy && Date.now() - a.t > 24e4)) compAqi(o); a = aqiCache[o.city]; if (a?.aqi == null) html = T1('…'); else { const v = Math.round(a.aqi); p = clamp(v / 300, 0, 1); html = T1(v, 54, 26) + T2('PM2.5 ' + Math.round(a.pm), 70, 8.5) + T2(v <= 50 ? 'Boa' : v <= 100 ? 'Moderada' : v <= 150 ? 'Sensíveis' : v <= 200 ? 'Ruim' : v <= 300 ? 'Muito ruim' : 'Perigosa', 87, 8.5, .9); } }
      else if (!c || c.temp == null) html = T1('…');
      else if (k === 'rain') { p = c.rain / 100; html = T1(c.rain + '%', 56, 24) + T2('💧 chuva', 74); }
      else if (k === 'wind') { p = clamp(c.wind / 60, 0, 1); const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']; html = T1(Math.round(c.wind), 54, 26) + T2('km/h', 68, 9) + T2('vento ' + dirs[Math.round(c.wdir / 45) % 8], 87); }
      else { const v = Math.round(c.uv * 10) / 10; p = clamp(v / 11, 0, 1); const col = lerpColor(COMP_COL.uv, p); html = T1(Math.round(v), 54, 28) + `<text x="50" y="74" text-anchor="middle" font-size="15" fill="${col}">☀︎</text>` + T2(v < 3 ? 'baixo' : v < 6 ? 'moderado' : v < 8 ? 'alto' : v < 11 ? 'muito alto' : 'extremo', 89); }
    }
    else if (k === 'workhours') { const wh = allWidgets().find(x => x.type === 'workhours'), s0 = wh?.opts.start || '09:00', e0 = wh?.opts.end || '18:00'; p = dayPct().p; html = T1(s0.replace(/^0/, '').replace(':00', 'h'), 46, 16) + T2('até', 58, 8) + T1(e0.replace(/^0/, '').replace(':00', 'h'), 74, 16) + T2('expediente', 89); }
    else if (k === 'worked') { const wh = allWidgets().find(x => x.type === 'workhours'), s0 = hm(wh?.opts.start || '09:00'), e0 = hm(wh?.opts.end || '18:00'), now = d.getHours() * 60 + d.getMinutes(), done = clamp(now - s0, 0, e0 - s0); p = (e0 - s0) > 0 ? done / (e0 - s0) : 0; html = T1(`${Math.floor(done / 60)}h${String(done % 60).padStart(2, '0')}`, 56, 21) + T2(`de ${Math.round((e0 - s0) / 60)}h`, 72, 9); }
    else if (k === 'workday') { const r = dayPct(); p = r.p; html = T1(Math.round(r.p * 100) + '%', 57, 24) + T2('do dia', 73); }
    else if (k === 'timeleft') { const r = dayPct(); p = 1 - r.p; html = T1(`${Math.floor(r.left / 60)}h${String(r.left % 60).padStart(2, '0')}`, 56, 22) + T2('restam', 72); }
    else if (k === 'tasks') { const r = taskPct(); p = r.p; html = T1(Math.round(r.p * 100) + '%', 57, 24) + T2(`${r.dn}/${r.n} tarefas`, 74); }
    else if (k === 'battery') { p = batt.v ?? 1; html = T1(Math.round(p * 100), 57, 26) + T2('⚡ bateria', 74); }
    else if (k === 'rings') { const a = dayPct().p, t = taskPct().p, bt = batt.v ?? 1; [['r1', a], ['r2', t], ['r3', bt]].forEach(([c, v]) => { const e = $('.' + c, b); if (e) { const L = 2 * Math.PI * +e.getAttribute('r'); e.setAttribute('stroke-dasharray', `${(L * v).toFixed(1)} 999`); } }); }
    else if (k === 'date') html = T2(d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase(), 32, 13, .8).replace('fill="currentColor"', 'fill="#ff5a4d"') + T1(d.getDate(), 72, 44) + T2(MESES[d.getMonth()], 88, 11);
    else if (k === 'moon') { const pm = moonAge(d.getTime()); html = `<circle cx="50" cy="46" r="30" fill="#2a2f3a"/><path d="${moonLit(50, 46, 30, pm)}" fill="#e6ebf3"/>` + T2(moonName(pm).replace('Quarto ', 'Q. ').replace(' gibosa', ' gib.'), 91); }
    if (ct.dataset.h !== html) { ct.dataset.h = html; ct.innerHTML = html; }
    const mkE = $('.mk', b);
    if (mkE && p != null) { const a = (135 + 270 * clamp(p, 0, 1)) * Math.PI / 180; mkE.setAttribute('cx', (50 + 40 * Math.cos(a)).toFixed(2)); mkE.setAttribute('cy', (50 + 40 * Math.sin(a)).toFixed(2)); }
    if (ga && p != null) ga.setAttribute('stroke-dasharray', `${(ARC * clamp(p, 0, 1)).toFixed(1)} 999`);
  },
});

/* ---- Cartão do sol estilo Apple Tempo: fundo que muda com a hora, arco, sol animado ou ícone do tempo ---- */
const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => { const x = hex2(a), y = hex2(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function skyColors(t, rise, set) {   // t, rise, set em minutos
  const A = [[rise - 100, '#0b1030', '#16205a'], [rise - 35, '#2a3f7a', '#e98a5a'], [rise + 60, '#3b82d8', '#8cc4f5'], [set - 150, '#2f7bd9', '#7dbbf2'], [set - 35, '#2b4a8c', '#f2994f'], [set + 30, '#1c2457', '#8a4b8f'], [set + 90, '#0b1030', '#16205a']];
  if (t <= A[0][0] || t >= A[6][0]) return [A[0][1], A[0][2]];
  for (let i = 0; i < 6; i++) if (t <= A[i + 1][0]) { const k = (t - A[i][0]) / (A[i + 1][0] - A[i][0]); return [mixHex(A[i][1], A[i + 1][1], k), mixHex(A[i][2], A[i + 1][2], k)]; }
}
const fmtHM = (m, h12) => { const h = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, '0'); return h12 ? `${h % 12 || 12}:${mm}${h < 12 ? ' AM' : ' PM'}` : `${String(h).padStart(2, '0')}:${mm}`; };
const elev = (t, rise, set) => { if (t >= rise && t <= set) return Math.sin(Math.PI * (t - rise) / (set - rise)); const len = 1440 - (set - rise), tn = t > set ? t - set : t + 1440 - set; return -.55 * Math.sin(Math.PI * tn / len); };
T('suntile', 'Arco do sol — cartão Apple (cores mudam no dia)', {
  square: true, box: { x: 80, y: 14, w: 15 }, card: true, auto: true, opts: { city: 'São Paulo', lat: -23.55, lon: -46.63, _c: 'São Paulo', bg: true, marker: 'sol', hour12: false },
  fields: [{ k: 'bg', label: 'Fundo colorido que muda durante o dia (desligue para ficar sem fundo)', type: 'checkbox' }, { k: 'marker', label: 'No arco mostrar', type: 'select', options: [['sol', 'Sol animado'], ['tempo', 'Ícone do tempo (chuva, nuvem…)'], ['bolinha', 'Bolinha branca (Apple)']] }, { k: 'hour12', label: 'Horário em AM/PM', type: 'checkbox' }, { k: 'city', label: 'Cidade', type: 'text' }],
  render(b, w) {
    b.classList.add('suntb'); b.dataset.k = ''; if (!w.opts.bg) { b.style.background = ''; style(w); }
    let pts = ''; b.innerHTML = `<div class="st-h"><svg viewBox="0 0 24 24"><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6m0 0-2.4-2.4M12 10l2.4-2.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="st-t">PÔR DO SOL</span></div><div class="st-big">--:--</div><svg class="st-arc" viewBox="0 0 200 90"><line x1="0" x2="200" y1="48" y2="48" stroke="currentColor" stroke-opacity=".45" stroke-width="1.2"/><path class="st-p" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="3.4" stroke-linecap="round"/><g class="st-m"></g></svg><div class="st-s"></div>`;
    this.tick(b, w);
  },
  tick(b, w) {
    const o = w.opts; let c = wxCache[o.city]; if (!c || (!c.busy && Date.now() - c.t > 24e4)) compWx(o); c = wxCache[o.city]; if (!c || c.rise == null) return;
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes(), { rise, set } = c, nextSet = now >= rise && now < set;
    const key = `${now}|${rise}|${set}|${o.bg}|${o.marker}|${o.hour12}|${c.code}`; if (b.dataset.k === key) return; b.dataset.k = key;
    $('.st-t', b).textContent = nextSet ? 'PÔR DO SOL' : 'NASCER DO SOL'; $('.st-big', b).textContent = fmtHM(nextSet ? set : rise, o.hour12);
    $('.st-s', b).textContent = nextSet ? `Nascer do sol: ${fmtHM(rise, o.hour12)}` : `Pôr do sol: ${fmtHM(set, o.hour12)}`;
    let p = ''; for (let t = 0; t <= 1440; t += 15) p += `${t ? 'L' : 'M'}${(t / 1440 * 200).toFixed(1)} ${(48 - 30 * elev(t, rise, set)).toFixed(1)}`; $('.st-p', b).setAttribute('d', p);
    const x = now / 1440 * 200, y = 48 - 30 * elev(now, rise, set), m = $('.st-m', b);
    m.innerHTML = o.marker === 'bolinha' ? `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff"/>` : `<circle cx="${x}" cy="${y}" r="13" fill="#fff" fill-opacity=".14"/><g transform="translate(${x - 14} ${y - 14}) scale(.44)">${o.marker === 'tempo' ? wInner(c.code, c.day) : wInner(0, true, '#ffd24a')}</g>`;
    if (o.bg) { const [a, z] = skyColors(now, rise, set); b.style.background = `linear-gradient(180deg,${a},${z})`; b.style.color = '#fff'; } else if (b.style.background) { b.style.background = ''; style(w); }
  },
});
