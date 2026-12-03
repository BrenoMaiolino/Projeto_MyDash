/* Widgets do dia: saudação, relógio, clima, busca, jornada, sol, bateria, prazos, foco, calendário */
T('greeting', 'Saudação', {
  box: { x: 25, y: 24, w: 50 }, opts: { name: '', fixed: '' },
  fields: [{ k: 'name', label: 'Seu nome', type: 'text' }, { k: 'fixed', label: 'Texto fixo (opcional, use {nome})', type: 'text' }],
  render(b, w) { b.innerHTML = '<div class="gr"></div>'; this.tick(b, w); },
  tick(b, w) {
    const h = new Date().getHours();
    const g = w.opts.fixed ? w.opts.fixed.replace('{nome}', w.opts.name)
      : `${h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${w.opts.name ? ', ' + w.opts.name : ''}`;
    const e = b.firstChild; if (e && e.textContent !== g) e.textContent = g;
  },
});

T('clock', 'Relógio', {
  box: { x: 25, y: 29, w: 50 }, opts: { hour12: false, seconds: false, date: false },
  fields: [{ k: 'hour12', label: 'Formato 12h', type: 'checkbox' }, { k: 'seconds', label: 'Mostrar segundos', type: 'checkbox' }, { k: 'date', label: 'Mostrar data', type: 'checkbox' }],
  render(b, w) { b.innerHTML = '<div class="c"></div><div class="cd big"></div>'; this.tick(b, w); },
  tick(b, w) {
    const d = new Date();
    b.firstChild.textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: w.opts.seconds ? '2-digit' : undefined, hour12: w.opts.hour12 });
    b.lastChild.textContent = w.opts.date ? d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  },
});

async function geoResolve(o) {
  if (o._c === o.city) return;
  try {
    const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o.city)}&count=1&language=pt`)).json();
    if (g.results?.[0]) { o.lat = g.results[0].latitude; o.lon = g.results[0].longitude; o.city = g.results[0].name; o._c = o.city; save(); }
  } catch { }
}
function wInner(code, day, col = '#ffd24a', mono = false) {
  const k = d => (mono ? col : d);
  const rays = [...Array(8)].map((_, i) => `<line x1="0" y1="-17" x2="0" y2="-24" transform="rotate(${i * 45})"/>`).join('');
  const sun = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><g class="a-spin" stroke="${col}" stroke-width="3" stroke-linecap="round">${rays}</g><circle class="a-pulse" r="11" fill="${col}"/></g>`;
  const cloud = (dark) => `<g class="a-drift" fill="${k(dark ? '#aab4c3' : '#eef3f9')}"><circle cx="23" cy="40" r="9"/><circle cx="34" cy="34" r="12"/><circle cx="45" cy="41" r="8"/><rect x="23" y="40" width="22" height="9"/></g>`;
  const drops = n => `<g stroke="${k('#6ec1ff')}" stroke-width="3" stroke-linecap="round">${[26, 35, 44].slice(0, n).map((x, i) => `<line class="a-fall" style="animation-delay:${i * .25}s" x1="${x}" y1="50" x2="${x - 2}" y2="55"/>`).join('')}</g>`;
  let inner;
  if (code === 0) inner = day ? sun(32, 32, 1.05) : `<path class="a-pulse" d="M40 12a20 20 0 1 0 14 30 16 16 0 0 1-14-30z" fill="${k('#f4f1de')}"/><circle class="a-twinkle" cx="14" cy="16" r="2" fill="${k('#fff')}"/><circle class="a-twinkle" style="animation-delay:.8s" cx="52" cy="14" r="1.6" fill="${k('#fff')}"/>`;
  else if (code === 3) inner = cloud(true);
  else if (code < 4) inner = (day ? sun(24, 24, .7) : `<path d="M30 8a14 14 0 1 0 10 22 11 11 0 0 1-10-22z" fill="${k('#f4f1de')}"/>`) + cloud();
  else if (code < 50) inner = cloud(true) + `<g stroke="${k('#fff')}" stroke-opacity=".7" stroke-width="2.5" stroke-linecap="round"><line class="a-fog" x1="16" y1="52" x2="48" y2="52"/><line class="a-fog" style="animation-delay:.6s" x1="20" y1="58" x2="52" y2="58"/></g>`;
  else if (code < 70 || (code >= 80 && code < 83)) inner = cloud(true) + drops(3);
  else if (code < 80 || (code >= 85 && code < 90)) inner = cloud(true) + `<g fill="${k('#fff')}">${[26, 35, 44].map((x, i) => `<circle class="a-fall" style="animation-delay:${i * .3}s" cx="${x}" cy="51" r="2"/>`).join('')}</g>`;
  else inner = cloud(true) + `<polygon class="a-bolt" points="34,40 26,54 33,54 30,64 42,48 35,48 38,40" fill="${k('#ffd24a')}"/>`;
  return inner;
}
const wIcon = (c, d) => `<svg class="wi" viewBox="0 0 64 64">${wInner(c, d)}</svg>`;
const wLabel = c => c === 0 ? 'Céu limpo' : c < 3 ? 'Parcialmente nublado' : c === 3 ? 'Nublado' : c < 50 ? 'Neblina' : c < 70 ? 'Chuva' : c < 80 ? 'Neve' : c < 90 ? 'Pancadas de chuva' : 'Tempestade';
T('weather', 'Clima (animado)', {
  box: { x: 35, y: 52, w: 30 }, opts: { city: 'São Paulo', lat: -23.55, lon: -46.63, _c: 'São Paulo', unit: 'C', minmax: true, icon: true },
  fields: [{ k: 'city', label: 'Cidade', type: 'text' }, { k: 'unit', label: 'Unidade', type: 'select', options: [['C', 'Celsius'], ['F', 'Fahrenheit']] }, { k: 'minmax', label: 'Mostrar mín/máx', type: 'checkbox' }, { k: 'icon', label: 'Mostrar ícone animado do tempo', type: 'checkbox' }],
  async render(b, w) {
    b.innerHTML = '<div class="we-box"></div>'; const el = b.firstChild, o = w.opts;
    try {
      await geoResolve(o);
      const A = await Accu.get(o.lat, o.lon), cv = x => x == null ? 0 : o.unit === 'F' ? x * 9 / 5 + 32 : x;
      const j = A ? { current: { temperature_2m: cv(A.temp), weather_code: A.code, is_day: A.day }, daily: { temperature_2m_min: [cv(A.min)], temperature_2m_max: [cv(A.max)] } }
        : await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&temperature_unit=${o.unit === 'F' ? 'fahrenheit' : 'celsius'}`)).json();
      const c = j.current;
      el.innerHTML = `${o.icon === false ? '' : wIcon(c.weather_code, c.is_day)}<div class="we-t"><div class="we-n">${Math.round(c.temperature_2m)}°</div><div class="we-c">${esc(o.city)}${o.minmax ? ` · ${Math.round(j.daily.temperature_2m_min[0])}° / ${Math.round(j.daily.temperature_2m_max[0])}°` : ''}</div></div>`;
    } catch { el.textContent = ''; }
  },
});

const ENGINES = { google: 'https://www.google.com/search?q=', duckduckgo: 'https://duckduckgo.com/?q=', bing: 'https://www.bing.com/search?q=', youtube: 'https://www.youtube.com/results?search_query=', brave: 'https://search.brave.com/search?q=' };
T('search', 'Busca', {
  box: { x: 32, y: 58, w: 36 }, opts: { engine: 'google', placeholder: 'Pesquisar' },
  fields: [{ k: 'engine', label: 'Buscador', type: 'select', options: Object.keys(ENGINES).map(k => [k, k]) }, { k: 'placeholder', label: 'Texto', type: 'text' }],
  render(b, w) {
    b.innerHTML = `<form class="sf"><input placeholder="${esc(w.opts.placeholder)}" autocomplete="off"></form>`;
    b.firstChild.onsubmit = e => { e.preventDefault(); const q = $('input', b).value.trim(); if (q) location.href = ENGINES[w.opts.engine] + encodeURIComponent(q); };
  },
});

const hm = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
T('workhours', 'Jornada de trabalho (anel %)', {
  box: { x: 43, y: 3, w: 14 }, opts: { start: '09:00', end: '18:00', style: 'anel', grad: 'oceano', c1: '#4da3ff', c2: '#7cf0c0', size: 130, text: '#ffffff', showLeft: true },
  fields: [
    { k: 'start', label: 'Início', type: 'time' }, { k: 'end', label: 'Fim', type: 'time' },
    { k: 'style', label: 'Estilo', type: 'select', options: [['anel', 'Anel com %'], ['barra', 'Barra']] },
    { k: 'grad', label: 'Gradiente', type: 'gradient', custom: ['c1', 'c2'] }, { k: 'size', label: 'Tamanho do anel (px)', type: 'range', min: 60, max: 320, step: 5 }, { k: 'text', label: 'Cor do texto', type: 'color' },
    { k: 'showLeft', label: 'Mostrar tempo restante', type: 'checkbox' },
  ],
  render(b, w) {
    const o = w.opts, id = 'wr' + w.id, st = gradColors(o.grad, o.c1, o.c2); b.style.color = o.text;
    const t = `<div class="wh-t"><span class="wh-l" ${o.showLeft ? '' : 'hidden'}></span></div>`;
    b.innerHTML = o.style === 'barra'
      ? `<div class="wh-t"><span class="wh-p"></span></div><div class="bar" style="background:${o.text}33"><i style="background:${cssGrad(st)}"></i></div>${t}`
      : `<div class="wr" style="width:${o.size}px;margin:0 0 0 calc(50% - ${o.size / 2}px);font-size:${o.size / 120}em"><svg viewBox="0 0 120 120"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${st.map((c, k) => `<stop offset="${k / (st.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
        <circle cx="60" cy="60" r="50" fill="none" stroke="${o.text}" stroke-opacity=".18" stroke-width="10"/>
        <circle class="pr" cx="60" cy="60" r="50" fill="none" stroke="url(#${id})" stroke-width="10" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="314.16" transform="rotate(-90 60 60)"/></svg>
        <div class="wr-c"><span class="wh-p"></span><small>do dia</small></div></div>${t}`;
    this.tick(b, w);
  },
  tick(b, w) {
    const o = w.opts, d = new Date(), now = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, s = hm(o.start), e = hm(o.end);
    const raw = (now - s) / (e - s), pct = clamp(raw, 0, 1), left = Math.max(0, Math.round(e - now));
    if (o.style === 'barra') $('.bar i', b).style.width = pct * 100 + '%'; else $('.pr', b).style.strokeDashoffset = 314.16 * (1 - pct);
    $('.wh-p', b).textContent = Math.round(pct * 100) + '%';
    $('.wh-l', b).textContent = raw < 0 ? `começa às ${o.start}` : raw >= 1 ? 'jornada encerrada' : `faltam ${Math.floor(left / 60)}h${String(left % 60).padStart(2, '0')}`;
  },
});

const wst = {};   // clima por widget (arco do sol)
async function loadSky(w) {
  const o = w.opts; await geoResolve(o);
  const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&current=weather_code,is_day&daily=sunrise,sunset&timezone=auto&forecast_days=1`)).json();
  const f = t => hm(t.split('T')[1]);
  wst[w.id] = { t: Date.now(), code: j.current.weather_code, day: !!j.current.is_day, s: f(j.daily.sunrise[0]), e: f(j.daily.sunset[0]) };
}
T('sunarc', 'Arco do sol (reage ao tempo)', {
  box: { x: 38, y: 5, w: 24 }, opts: { mode: 'real', city: 'São Paulo', lat: -23.55, lon: -46.63, _c: 'São Paulo', start: '09:00', end: '18:00', grad: 'por-do-sol', c1: '#ffd24a', c2: '#ff7a3d', text: '#ffffff', glow: true, react: true },
  fields: [
    { k: 'mode', label: 'Percurso do sol', type: 'select', options: [['real', 'Sol real (nascer → pôr)'], ['jornada', 'Minha jornada de trabalho']] },
    { k: 'city', label: 'Cidade (clima e sol real)', type: 'text' },
    { k: 'start', label: 'Início da jornada', type: 'time' }, { k: 'end', label: 'Fim da jornada', type: 'time' },
    { k: 'react', label: 'Reagir ao tempo (nublado, chuva, lua à noite…)', type: 'checkbox' }, { k: 'glow', label: 'Brilho pulsando no sol', type: 'checkbox' },
    { k: 'grad', label: 'Gradiente do arco (o sol acompanha a cor)', type: 'gradient', custom: ['c1', 'c2'] }, { k: 'text', label: 'Cor da linha do horizonte', type: 'color' },
  ],
  render(b, w) {
    const o = w.opts, id = 'wc' + w.id, st = gradColors(o.grad, o.c1, o.c2), X = p => 20 + (p + 0.25) / 1.5 * 260, Y = p => 62 - Math.sin(Math.PI * p) * 46;
    let d = ''; for (let p = -0.25; p <= 1.2501; p += 0.02) d += (d ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(p).toFixed(1);
    b.style.color = o.text;
    b.innerHTML = `<svg viewBox="0 0 300 100" style="width:100%;display:block;overflow:visible"><defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="63.3" x2="236.7" y1="0" y2="0">${st.map((c, k) => `<stop offset="${k / (st.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient><clipPath id="${id}"><rect x="0" y="0" width="0" height="100"/></clipPath><clipPath id="${id}b"><rect x="0" y="62" width="300" height="40"/></clipPath>
      <filter id="${id}f" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <path d="${d}" fill="none" stroke="${o.text}" stroke-opacity=".28" stroke-width="2"/>
      <path d="${d}" fill="none" stroke="${o.text}" stroke-opacity=".3" stroke-width="2" clip-path="url(#${id}b)"/>
      <path d="${d}" fill="none" stroke="url(#${id}g)" stroke-width="3" stroke-linecap="round" clip-path="url(#${id})"/>
      <line x1="8" x2="292" y1="62" y2="62" stroke="${o.text}" stroke-opacity=".75" stroke-width="1"/>
      <g class="sg"><circle class="gl a-pulse" r="11" fill="currentColor" filter="url(#${id}f)"/><svg class="si" x="-16" y="-16" width="32" height="32" viewBox="0 0 64 64" overflow="visible"></svg></g></svg>`;
    this.tick(b, w);
    if (!wst[w.id]) loadSky(w).then(() => this.tick(b, w)).catch(() => { });
  },
  tick(b, w) {
    const o = w.opts, d = new Date(), now = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, st = wst[w.id], sg = $('.sg', b); if (!sg) return;
    if (st && !st.busy && Date.now() - st.t > 24e4) { st.busy = 1; loadSky(w).catch(() => { st.busy = 0; }); }
    const real = o.mode === 'real' && st, s = real ? st.s : hm(o.start), e = real ? st.e : hm(o.end);
    const p = clamp((now - s) / (e - s), -0.25, 1.25), x = 20 + (p + 0.25) / 1.5 * 260, y = 62 - Math.sin(Math.PI * p) * 46;
    sg.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); $('rect', b).setAttribute('width', x);
    const night = st ? (o.mode === 'real' ? (now < st.s || now > st.e) : !st.day) : (d.getHours() < 6 || d.getHours() >= 18);
    const col = lerpColor(gradColors(o.grad, o.c1, o.c2), (now - s) / (e - s)); sg.style.color = col;
    const code = o.react && st ? st.code : 0, key = code + '|' + night, si = $('.si', b);
    if (si.dataset.k !== key) {
      si.dataset.k = key; si.innerHTML = `<title>${wLabel(code)}${night ? ' (noite)' : ''}</title>` + wInner(code, !night, 'currentColor', true);
      $('.gl', b).style.display = code === 0 && !night && o.glow ? '' : 'none';
    }
  },
});

T('timeleft', 'Tempo restante do dia', {
  box: { x: 40, y: 12, w: 20 }, opts: { start: '09:00', end: '18:00', label: 'para acabar o dia', done: 'Jornada encerrada 🎬' },
  fields: [{ k: 'start', label: 'Início', type: 'time' }, { k: 'end', label: 'Fim', type: 'time' }, { k: 'label', label: 'Texto embaixo', type: 'text' }, { k: 'done', label: 'Texto ao encerrar', type: 'text' }],
  render(b, w) { b.innerHTML = '<div class="big tl-n"></div><div class="muted tl-l"></div>'; this.tick(b, w); },
  tick(b, w) {
    const o = w.opts, d = new Date(), now = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, left = Math.ceil(hm(o.end) - now);
    $('.tl-n', b).textContent = now < hm(o.start) ? `Começa às ${o.start}` : left <= 0 ? o.done : `${Math.floor(left / 60)}h${String(left % 60).padStart(2, '0')}`;
    $('.tl-l', b).textContent = left > 0 && now >= hm(o.start) ? o.label : '';
  },
});

T('battery', 'Bateria', {
  box: { x: 45, y: 94, w: 10 }, opts: {}, fields: [],
  render(b) { b.innerHTML = '<div class="big"></div>'; navigator.getBattery?.().then(x => { const u = () => b.firstChild.textContent = Math.round(x.level * 100) + '%'; u(); x.onlevelchange = u; }); },
});

T('countdown', 'Contagem regressiva (entrega)', {
  box: { x: 38, y: 62, w: 24 }, opts: { label: 'Entrega do vídeo', date: '' },
  fields: [{ k: 'label', label: 'Nome do prazo', type: 'text' }, { k: 'date', label: 'Data', type: 'date' }],
  render(b, w) {
    if (!w.opts.date) { b.innerHTML = '<div class="muted">Escolha a data no ⚙</div>'; return; }
    const d = Math.ceil((new Date(w.opts.date + 'T23:59:59') - new Date()) / 864e5);
    b.innerHTML = `<div class="big">${d > 0 ? d + ' dia' + (d > 1 ? 's' : '') : d === 0 ? 'É hoje!' : 'Prazo passou'}</div><div class="muted">${esc(w.opts.label)}</div>`;
  },
});

const QUOTES = ['A edição é onde o filme realmente nasce.', 'Corte no movimento, respire no silêncio.', 'Boa luz perdoa muita coisa; mau áudio não perdoa nada.', 'Feito é melhor que perfeito — exporte.', 'Cada frame precisa merecer estar ali.', 'Ritmo é o que separa vídeo bom de vídeo esquecido.', 'Referência inspira; repertório transforma.'];
/* ---- Frase do dia: escolha uma pessoa (filósofo, cineasta, empresário…) e a extensão busca citações dela no Wikiquote ---- */
const QUOTE_PEOPLE = ['Sêneca', 'Marco Aurélio', 'Nietzsche', 'Aristóteles', 'Platão', 'Sócrates', 'Epicteto', 'Sun Tzu', 'Confúcio', 'Schopenhauer', 'Albert Einstein', 'Steve Jobs', 'Stanley Kubrick', 'Alfred Hitchcock', 'Martin Scorsese', 'Walt Disney', 'Leonardo da Vinci', 'Pablo Picasso', 'Clarice Lispector', 'Fernando Pessoa'];
const WQ = { pt: 'https://pt.wikiquote.org/w/api.php', en: 'https://en.wikiquote.org/w/api.php' };
const WQ_STOP = /^(sobre|ver também|liga|referên|notas|fonte|about|see also|external|references|disputed|misattributed|quotes about|cita[cç][õo]es sobre|atribu)/i;
async function wqQuotes(person) {
  const q = new URLSearchParams({ format: 'json', origin: '*' });
  for (const lang of ['pt', 'en']) {
    try {
      const sr = await (await fetch(`${WQ[lang]}?${new URLSearchParams({ action: 'opensearch', search: person, limit: 3, format: 'json', origin: '*' })}`)).json();
      for (const title of (sr?.[1] || [])) {
      const pj = await (await fetch(`${WQ[lang]}?${new URLSearchParams({ action: 'parse', page: title, prop: 'text', redirects: 1, format: 'json', origin: '*' })}`)).json();
      const html = pj?.parse?.text?.['*']; if (!html) continue;
      const doc = new DOMParser().parseFromString(html, 'text/html'), root = doc.querySelector('.mw-parser-output') || doc.body, out = [];
      for (const el of root.children) {
        if (/^H[1-6]$/.test(el.tagName) || el.classList.contains('mw-heading')) { if (WQ_STOP.test((el.textContent || '').trim())) break; continue; }
        if (el.tagName !== 'UL') continue;
        for (const li of el.children) {
          const c = li.cloneNode(true); c.querySelectorAll('ul,ol,sup,style,.reference').forEach(n => n.remove());
          const t = c.textContent.replace(/\s+/g, ' ').replace(/\[\d+\]/g, '').replace(/^["“”«]+|["“”»]+$/g, '').trim();
          if (t.length >= 25 && t.length <= 260 && !/^(fonte|source|ver|see)\b/i.test(t) && !out.includes(t)) out.push(t);
        }
      }
      if (out.length >= 3) return { title: title.replace(/\s*\(.*\)$/, ''), lang, quotes: out };
      }
    } catch { }
  }
  return null;
}
T('quote', 'Frase do dia', {
  box: { x: 30, y: 70, w: 40 }, opts: { person: '', fresh: 'dia' }, data: { n: 0 },
  fields: [{ k: 'person', label: 'Pessoa (filósofo, diretor, empresário…) — vazio = mistura de grandes nomes', type: 'text', ph: 'ex.: Nietzsche, Steve Jobs, Hitchcock' },
    { k: 'fresh', label: 'Trocar a frase', type: 'select', options: [['dia', 'Uma por dia'], ['aba', 'A cada nova aba']] }],
  editor(root, w) {
    const box = document.createElement('div'); box.className = 'qp'; box.innerHTML = '<h4>Sugestões</h4>' + QUOTE_PEOPLE.map(p => `<button type="button" class="chip" data-p="${esc(p)}">${esc(p)}</button>`).join('');
    box.onclick = e => { const p = e.target.dataset.p; if (!p) return; w.opts.person = p; const inp = root.querySelector('[data-k="person"]'); if (inp) inp.value = p; w.data.n++; save(); rerender(w); };
    root.append(box);
  },
  async render(b, w) {
    const o = w.opts, d = w.data, day = new Date().toDateString(), person = (o.person || '').trim();
    b.innerHTML = '<div class="quote big">…</div><div class="qa muted"></div><button class="ico qn" title="Outra frase">↻</button>';
    const paint = (txt, who, tag) => { $('.quote', b).textContent = '“' + txt + '”'; $('.qa', b).textContent = who ? '— ' + who + (tag ? ' (' + tag + ')' : '') : ''; };
    const fallback = () => paint(QUOTES[Math.floor(Date.now() / 864e5) % QUOTES.length], '', '');
    const cache = await store.get('quotecache', {});
    const names = person ? [person] : QUOTE_PEOPLE;
    const pick = (list, salt) => list[Math.floor((o.fresh === 'aba' ? Math.random() : ((Date.now() / 864e5 | 0) * 9301 + salt * 49297) % 233280 / 233280) * list.length) % list.length];
    const show = async (again) => {
      const who = person || pick(names, 1 + d.n), key = who.toLowerCase();
      let c = cache[key];
      if (!c || Date.now() - c.t > 7 * 864e5) { const r = await wqQuotes(who); if (r) { c = cache[key] = { t: Date.now(), ...r }; store.set('quotecache', cache); } }
      if (!c) return fallback();
      const qt = again ? c.quotes[Math.floor(Math.random() * c.quotes.length)] : pick(c.quotes, 7 + d.n);
      paint(qt, c.title, c.lang === 'en' ? 'em inglês' : '');
    };
    $('.qn', b).onclick = () => { d.n++; show(true); };
    show(false);
  },
});

function beep() { try { const a = new AudioContext(); [0, 0.25, 0.5].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(.2, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .2); o.start(a.currentTime + t); o.stop(a.currentTime + t + .22); }); } catch { } }
T('pomodoro', 'Pomodoro', {
  box: { x: 43, y: 62, w: 16 }, card: true, opts: { focus: 25, short: 5, long: 15, rounds: 4, sound: true, auto: false },
  data: { phase: 'focus', running: false, end: 0, left: 0, done: 0 },
  fields: [{ k: 'focus', label: 'Foco (min)', type: 'number', min: 1, max: 180 }, { k: 'short', label: 'Pausa curta (min)', type: 'number', min: 1, max: 60 }, { k: 'long', label: 'Pausa longa (min)', type: 'number', min: 1, max: 90 }, { k: 'rounds', label: 'Ciclos até a pausa longa', type: 'number', min: 2, max: 10 }, { k: 'sound', label: 'Tocar som ao terminar', type: 'checkbox' }, { k: 'auto', label: 'Iniciar próxima fase sozinho', type: 'checkbox' }],
  render(b, w) {
    const o = w.opts, d = w.data, dur = ph => (ph === 'focus' ? o.focus : ph === 'short' ? o.short : o.long) * 60;
    if (!d.left) d.left = dur(d.phase);
    b.innerHTML = `<div class="pm"><div class="pm-l"></div><div class="wr"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="9"/><circle class="pr" cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" stroke-dasharray="314.16" transform="rotate(-90 60 60)"/></svg><div class="wr-c"><span class="pm-t"></span></div></div><div class="pm-dots"></div><div class="pm-b"><button class="ico" data-a="go">▶</button><button class="ico" data-a="rs" title="Zerar">↺</button><button class="ico" data-a="sk" title="Pular fase">⏭</button></div></div>`;
    const remain = () => d.running ? Math.max(0, Math.round((d.end - Date.now()) / 1000)) : d.left;
    const draw = () => {
      const r = remain(), tot = dur(d.phase);
      $('.pm-t', b).textContent = `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
      $('.pm-l', b).textContent = d.phase === 'focus' ? '🎯 Foco' : d.phase === 'short' ? '☕ Pausa curta' : '🌴 Pausa longa';
      $('.pr', b).style.strokeDashoffset = 314.16 * (1 - r / tot);
      $('.pm-dots', b).textContent = [...Array(o.rounds)].map((_, i) => i < d.done % o.rounds ? '●' : '○').join(' ');
      $('[data-a=go]', b).textContent = d.running ? '⏸' : '▶';
    };
    const next = (finished) => {
      if (d.phase === 'focus') { if (finished) d.done++; d.phase = d.done % o.rounds === 0 && finished ? 'long' : 'short'; } else d.phase = 'focus';
      d.left = dur(d.phase); d.running = false; if (o.auto && finished) { d.running = true; d.end = Date.now() + d.left * 1000; } save(); draw();
    };
    b.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'go') { if (d.running) { d.left = remain(); d.running = false; } else { d.running = true; d.end = Date.now() + d.left * 1000; } }
      if (a === 'rs') { d.running = false; d.left = dur(d.phase); }
      if (a === 'sk') return next(false);
      save(); draw();
    };
    const iv = setInterval(() => {
      if (!document.contains(b)) return clearInterval(iv);
      if (d.running && Date.now() >= d.end) { if (o.sound) beep(); document.title = d.phase === 'focus' ? '✅ Hora da pausa!' : '🎯 Volte ao foco!'; next(true); }
      draw();
    }, 500);
    draw();
  },
});

/* 5º dia útil do mês (seg–sex, sem feriados nacionais/ponto facultativo bancário) */
const BIZ_OFF = /^(Ano Novo|Carnaval|Sexta-feira Santa|Tiradentes|Dia do Trabalho|Corpus Christi|Independência|Dia das Crianças|Finados|Proclamação|Consciência Negra|Natal)/;
function bizDay(y, m, n = 5) {
  const off = new Set(holidaysOf(y).filter(h => BIZ_OFF.test(h.name)).map(h => h.date.toDateString()));
  let c = 0; for (let d = 1; d <= 31; d++) { const t = new Date(y, m, d); if (t.getMonth() !== m) break; if (t.getDay() && t.getDay() < 6 && !off.has(t.toDateString()) && ++c === n) return d; }
  return 0;
}
T('calendar', 'Calendário do mês', {
  box: { x: 1.5, y: 40, w: 17 }, card: true, opts: { d5: true }, fields: [{ k: 'd5', label: 'Marcar o 5º dia útil com pontilhado sutil', type: 'checkbox' }],
  render(b, w) {
    let off = 0;
    const draw = () => {
      const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() + off);
      const first = t.getDay(), days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), now = new Date();
      const cells = [...Array(first).fill(''), ...Array.from({ length: days }, (_, i) => i + 1)], d5 = w.opts.d5 !== false ? bizDay(t.getFullYear(), t.getMonth()) : 0;
      b.innerHTML = `<div class="head"><button class="ico" data-o="-1">‹</button><h2>${t.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2><button class="ico" data-o="1">›</button></div><div class="cal">${'DSTQQSS'.split('').map(x => `<b>${x}</b>`).join('')}${cells.map(c => `<span class="${c && off === 0 && c === now.getDate() ? 'td' : ''}${c && c === d5 ? ' d5' : ''}"${c && c === d5 ? ' title="5º dia útil do mês"' : ''}>${c}</span>`).join('')}</div>`;
    };
    b.onclick = e => { const o = e.target.dataset.o; if (o) { off += +o; draw(); } }; draw();
  },
});
