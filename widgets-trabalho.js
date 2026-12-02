/* Widgets de trabalho: tarefas, notas, atalhos, referências, favoritos, kanban */
T('tasks', 'Tarefas (com %)', {
  box: { x: 1.5, y: 8, w: 22 }, card: true, opts: { title: 'Tarefas de hoje' }, data: { items: [] },
  fields: [{ k: 'title', label: 'Título', type: 'text' }],
  render(b, w) {
    const d = w.data; d.items = (d.items || []).filter(t => !t.done || t.doneDate === today());
    b.innerHTML = `<div class="head"><h2>${esc(w.opts.title)}</h2><div class="ring"><span></span></div></div><ul class="tasks"></ul><form><input placeholder="Nova tarefa e Enter…" autocomplete="off"></form>`;
    const ul = $('ul', b), ring = $('.ring', b); let fresh = -1;
    const draw = () => {
      ul.innerHTML = d.items.map((t, i) => `<li class="${t.done ? 'done' : ''} ${i === fresh ? 'new' : ''}"><input type="checkbox" data-i="${i}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span><button class="x" data-d="${i}">✕</button></li>`).join('');
      const p = d.items.length ? Math.round(d.items.filter(t => t.done).length / d.items.length * 100) : 0;
      fresh = -1; ring.style.setProperty('--p', p); $('span', ring).textContent = p + '%'; save();
    };
    ul.onclick = e => {
      if (e.target.dataset.i !== undefined) { const t = d.items[e.target.dataset.i]; t.done = e.target.checked; t.doneDate = t.done ? today() : null; draw(); }
      else if (e.target.dataset.d !== undefined) { d.items.splice(e.target.dataset.d, 1); draw(); }
    };
    $('form', b).onsubmit = e => { e.preventDefault(); const i = $('input', b), v = i.value.trim(); if (!v) return; fresh = d.items.length; d.items.push({ text: v, done: false }); i.value = ''; draw(); };
    draw();
  },
});

T('notes', 'Bloco de notas', {
  box: { x: 1.5, y: 52, w: 22, h: 24 }, card: true, auto: false, opts: { title: 'Notas' }, data: { text: '' },
  fields: [{ k: 'title', label: 'Título', type: 'text' }],
  render(b, w) {
    b.innerHTML = `<h2>${esc(w.opts.title)}</h2><textarea class="notes" placeholder="Anotações, briefing, timecodes…"></textarea>`;
    const t = $('textarea', b); t.value = w.data.text || ''; t.oninput = () => { w.data.text = t.value; save(); };
  },
});


/* ---- Nota livre (post-it): cada uma é um widget, pode empilhar/sobrepor, cor em primeiro lugar ---- */
const NOTE_COLORS = ['#fde68a', '#fbcfe8', '#bfdbfe', '#bbf7d0', '#fed7aa', '#ddd6fe', '#fecaca', '#a5f3fc', '#f8fafc', '#334155'];
const lum = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const inkFor = h => lum(h) > .55 ? '#1f2937' : '#f8fafc';
T('postit', 'Nota livre (post-it)', {
  free: true, box: { x: 40, y: 30, w: 14, h: 20 }, card: true, auto: false, opts: { rot: 0, font: 'hand' }, data: { text: '' },
  fields: [{ k: 'rot', label: 'Inclinação (°)', type: 'range', min: -10, max: 10, step: 0.5 }, { k: 'font', label: 'Letra', type: 'select', options: [['hand', 'Manuscrita'], ['sans', 'Normal'], ['mono', 'Código']] }],
  render(b, w) {
    w.card = true; w.bgOpacity = 100; w.bgColor ||= NOTE_COLORS[0];
    b.innerHTML = `<div class="pc"><button class="pcb" title="Cor da nota"><i></i>🎨</button><div class="pp">${NOTE_COLORS.map(c => `<i data-c="${c}" style="background:${c}"></i>`).join('')}<label class="pcu" title="Outra cor"><input type="color"></label></div><button class="ico" data-z="back" title="Mandar para trás">⬇</button><button class="ico" data-z="front" title="Trazer para frente">⬆</button></div><textarea class="pt f-${w.opts.font}" placeholder="Escreva aqui…"></textarea>`;
    const t = $('textarea', b); t.value = w.data.text || ''; t.oninput = () => { w.data.text = t.value; save(); };
    const pc = $('.pc', b), pp = $('.pp', b);
    const paint = c => { w.bgColor = c; w.textColor = inkFor(c); style(w); $$('.pp i', b).forEach(i => i.classList.toggle('on', i.dataset.c === c)); $('.pcb i', b).style.background = c; save(); };
    paint(w.bgColor); w.opts.rot ||= 0; style(w);
    pc.onclick = e => { const c = e.target.dataset.c, z = e.target.dataset.z; if (e.target.closest('.pcb')) { pp.classList.toggle('open'); return; } if (c) { paint(c); pp.classList.remove('open'); } if (z) sendZ(w, z); };
    $('.pp input', b).oninput = e => paint(e.target.value);
    document.addEventListener('pointerdown', e => { if (!b.isConnected) return; if (e.target.closest?.('.pc') !== pc) pp.classList.remove('open'); }, true);
  },
});

/* ---- Trânsito até em casa: mapa do Google + tempo de carro e de ônibus ---- */
const fmtMin = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
async function geoPlace(w, q) {
  const g = (w.data.geo ||= {}); if (g[q]) return g[q];
  const j = await (await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`)).json();
  if (!j[0]) throw new Error('Local não encontrado: ' + q); return (g[q] = [+j[0].lat, +j[0].lon]);
}
async function routesGoogle(o, mode) {   // precisa de chave (Routes API)
  const body = { origin: { address: o.origin }, destination: { address: o.dest }, travelMode: mode === 'bus' ? 'TRANSIT' : 'DRIVE', languageCode: 'pt-BR' };
  if (mode !== 'bus') body.routingPreference = 'TRAFFIC_AWARE';
  const r = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': o.gkey, 'X-Goog-FieldMask': 'routes.duration,routes.staticDuration,routes.distanceMeters' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'Erro ' + r.status);
  const x = j.routes?.[0]; if (!x) return null;
  return { s: parseInt(x.duration), free: x.staticDuration ? parseInt(x.staticDuration) : null, km: (x.distanceMeters / 1000).toFixed(0) };
}
async function routeOSRM(w) {   // sem chave: carro sem trânsito ao vivo
  const [a, b] = await Promise.all([geoPlace(w, w.opts.origin), geoPlace(w, w.opts.dest)]);
  const j = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=false`)).json();
  const x = j.routes?.[0]; return x ? { s: x.duration, km: (x.distance / 1000).toFixed(0), osrm: 1 } : null;
}
T('transito', 'Trânsito até em casa (mapa)', {
  box: { x: 50, y: 44, w: 26, h: 40 }, card: true, auto: false,
  opts: { title: 'Trânsito até em casa', origin: 'Avenida Paulista, São Paulo, SP', dest: 'Aeroporto de Congonhas, São Paulo, SP', gkey: '', mode: 'car' },
  data: { car: null, bus: null, t: 0, geo: {} },
  fields: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'origin', label: 'Origem', type: 'text' }, { k: 'dest', label: 'Destino (casa)', type: 'text' },
    { k: 'gkey', label: 'Chave Google (Routes API) — opcional: trânsito ao vivo e tempo de ônibus', type: 'text' }],
  render(b, w) {
    const o = w.opts, d = w.data, enc = encodeURIComponent;
    b.classList.add('trb');
    const mapSrc = () => NET.offline ? 'about:blank' : `https://maps.google.com/maps?output=embed&hl=pt-BR&saddr=${enc(o.origin)}&daddr=${enc(o.dest)}&dirflg=${o.mode === 'bus' ? 'r' : 'd'}${o.mode === 'bus' ? '' : '&layer=t'}`;
    b.innerHTML = `<h2>${esc(o.title)}</h2><div class="tr-row"><button class="tr-t" data-m="car">🚗 <b class="tc">…</b><small></small></button><button class="tr-t" data-m="bus">🚌 <b class="tb">…</b><small></small></button><button class="ico" data-r title="Atualizar agora">↻</button></div><div class="tr-sub muted"></div><iframe class="tr-map" referrerpolicy="no-referrer" src="${esc(mapSrc())}"></iframe><a class="tr-open" target="_blank" href="https://www.google.com/maps/dir/?api=1&origin=${enc(o.origin)}&destination=${enc(o.dest)}&travelmode=${o.mode === 'bus' ? 'transit' : 'driving'}">Abrir no Google Maps ↗</a>`;
    const paint = () => {
      $$('.tr-t', b).forEach(x => x.classList.toggle('on', x.dataset.m === o.mode));
      const c = d.car, u = d.bus;
      $('.tc', b).textContent = c ? fmtMin(c.s) : '—'; $('.tr-t[data-m=car] small', b).textContent = c ? (c.free && c.s > c.free * 1.15 ? `+${fmtMin(c.s - c.free)} de trânsito` : c.osrm ? 'sem trânsito' : 'fluindo') : '';
      $('.tb', b).textContent = u ? fmtMin(u.s) : (o.gkey ? '—' : 'precisa de chave'); $('.tr-t[data-m=bus] small', b).textContent = u ? 'transporte público' : '';
      $('.tr-sub', b).textContent = d.err ? '⚠️ ' + d.err : d.t ? `${c ? c.km + ' km · ' : ''}atualizado ${new Date(d.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${o.gkey ? '' : ' · tempo estimado sem trânsito ao vivo (cole a chave do Google nas opções)'}` : 'Calculando…';
    };
    this.refresh = async () => {
      if (d.busy) return; d.busy = 1; d.err = '';
      try {
        if (o.gkey) { [d.car, d.bus] = await Promise.all([routesGoogle(o, 'car'), routesGoogle(o, 'bus').catch(() => null)]); }
        else { d.car = await routeOSRM(w); d.bus = null; }
        d.t = Date.now();
      } catch (e) { d.err = e.message || 'falha ao calcular'; d.t = Date.now() - 6e5; }
      d.busy = 0; save(); if (b.isConnected) paint();
    };
    b.onclick = e => {
      const m = e.target.closest('[data-m]')?.dataset.m;
      if (m) { o.mode = m; save(); $('.tr-map', b).src = mapSrc(); $('.tr-open', b).href = `https://www.google.com/maps/dir/?api=1&origin=${enc(o.origin)}&destination=${enc(o.dest)}&travelmode=${m === 'bus' ? 'transit' : 'driving'}`; paint(); }
      if (e.target.closest('[data-r]')) this.refresh();
    };
    paint(); if (!d.t || Date.now() - d.t > 9e5) this.refresh();
  },
  tick(b, w) { const d = w.data; if (b.isConnected && !d.busy && d.t && Date.now() - d.t > 9e5 && w.opts.gkey) this.refresh(); },
});

const LINKS_DEFAULT = [['Drive', 'https://drive.google.com'], ['Frame.io', 'https://app.frame.io'], ['Pexels', 'https://www.pexels.com/videos/'], ['Pixabay Música', 'https://pixabay.com/music/'], ['Freesound', 'https://freesound.org'], ['Coolors', 'https://coolors.co'], ['Google Fonts', 'https://fonts.google.com'], ['CapCut', 'https://www.capcut.com'], ['YouTube Studio', 'https://studio.youtube.com'], ['Higgsfield', 'https://higgsfield.ai']].map(([n, u]) => ({ n, u }));
const topSites = () => new Promise(r => { try { chrome.topSites.get(x => r(x || [])); } catch { r([]); } });
const hostOf = u => { try { return new URL(u).hostname.replace('www.', ''); } catch { return u; } };
const fixUrl = u => { u = (u || '').trim(); return u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? 'https://' + u : u; };
const tileIcon = l => l.ic?.t === 'emoji' && l.ic.v ? `<em class="emo">${esc(l.ic.v)}</em>` : l.ic?.t === 'img' && l.ic.v ? `<img src="${esc(l.ic.v)}" alt="" class="own">` : l.ic?.t === 'letter' ? `<em>${esc((l.n || '?')[0].toUpperCase())}</em>` : `<img src="${esc(favicon(l.u))}" alt="">`;
T('links', 'Atalhos (ícones)', {
  box: { x: 28, y: 76, w: 44 }, card: true, opts: { title: 'Atalhos', mode: 'both', autoCount: 8, cols: 6, size: 46, gap: 12, label: true }, data: { items: LINKS_DEFAULT },
  fields: [{ k: 'title', label: 'Título (vazio = sem)', type: 'text' }, { k: 'mode', label: 'Origem', type: 'select', options: [['manual', 'Só os que eu adicionar'], ['auto', 'Só automáticos (sites que mais abro)'], ['both', 'Manuais + automáticos']] },
    { k: 'autoCount', label: 'Quantidade de automáticos', type: 'number', min: 1, max: 20 }, { k: 'cols', label: 'Colunas', type: 'number', min: 2, max: 12 }, { k: 'size', label: 'Tamanho dos ícones (px)', type: 'range', min: 28, max: 120, step: 2 }, { k: 'gap', label: 'Espaço entre atalhos (px)', type: 'range', min: 0, max: 40, step: 1 }, { k: 'label', label: 'Mostrar o nome embaixo', type: 'checkbox' }],
  /* Gerenciar atalhos (painel lateral): escolher, link com https, ícone, ordem */
  editor(root, w) {
    const d = w.data, redraw = () => { save(); rerender(w); }, ICS = [['auto', 'Ícone do site'], ['letter', 'Letra'], ['emoji', 'Emoji'], ['img', 'Imagem']];
    const box = document.createElement('div'); box.className = 'lk-ed'; root.append(box);
    const paint = () => {
      box.innerHTML = `<h4>Atalhos (${d.items.length})</h4><div class="lk-list">${d.items.map((l, i) => `<div class="lk-r" draggable="true" data-i="${i}">
        <span class="lk-h" title="Arraste para mudar a ordem">⠿</span>
        <div class="lk-f"><input class="lk-n" data-i="${i}" value="${esc(l.n)}" placeholder="Nome">
        <input class="lk-u" data-i="${i}" value="${esc(l.u)}" placeholder="https://site.com">
        <div class="lk-i"><select data-ic="${i}">${ICS.map(([k, t]) => `<option value="${k}" ${(l.ic?.t || 'auto') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${l.ic?.t === 'emoji' ? `<input class="lk-e" data-e="${i}" value="${esc(l.ic.v || '')}" maxlength="4" placeholder="😀">` : ''}
        ${l.ic?.t === 'img' ? `<label class="btn lk-up">${l.ic.v ? '✓ trocar' : 'escolher'}<input type="file" accept="image/*" data-img="${i}" hidden></label>` : ''}</div></div>
        <div class="lk-b"><button class="ico" data-up="${i}" title="Subir">↑</button><button class="ico" data-dn="${i}" title="Descer">↓</button><button class="ico" data-del="${i}" title="Remover">✕</button></div></div>`).join('') || '<div class="muted">Nenhum atalho.</div>'}</div>
        <form class="lk-new"><input name="n" placeholder="Nome"><input name="u" placeholder="https://site.com"><button class="btn">＋ Adicionar</button></form>`;
    };
    paint();
    box.addEventListener('change', e => {
      const t = e.target, i = +(t.dataset.i ?? t.dataset.ic ?? t.dataset.e ?? t.dataset.img);
      if (t.classList.contains('lk-n')) { d.items[i].n = t.value.trim() || hostOf(d.items[i].u); redraw(); }
      else if (t.classList.contains('lk-u')) { t.value = d.items[i].u = fixUrl(t.value); redraw(); }
      else if (t.dataset.ic !== undefined) { d.items[i].ic = { t: t.value === 'auto' ? undefined : t.value, v: d.items[i].ic?.v || '' }; if (t.value === 'auto') delete d.items[i].ic; redraw(); paint(); }
      else if (t.dataset.e !== undefined) { d.items[i].ic = { t: 'emoji', v: t.value.trim() }; redraw(); }
      else if (t.dataset.img !== undefined && t.files[0]) { createImageBitmap(t.files[0]).then(bm => { const r = Math.min(1, 128 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = bm.width * r; c.height = bm.height * r; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); d.items[i].ic = { t: 'img', v: c.toDataURL('image/png') }; redraw(); paint(); }); }
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-up],button[data-dn],button[data-del]'); if (!b) return;
      const i = +(b.dataset.up ?? b.dataset.dn ?? b.dataset.del);
      if (b.dataset.del !== undefined) d.items.splice(i, 1);
      else { const j = b.dataset.up !== undefined ? i - 1 : i + 1; if (j < 0 || j >= d.items.length) return; [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; }
      redraw(); paint();
    });
    box.addEventListener('submit', e => {
      e.preventDefault(); const f = e.target; const u = fixUrl(f.u.value); if (!u) return;
      d.items.push({ n: f.n.value.trim() || hostOf(u), u }); redraw(); paint();
    });
    let from = null;   // arrastar pela alça para reordenar (aqui no painel)
    box.addEventListener('dragstart', e => { const r = e.target.closest?.('.lk-r'); if (!r) return; from = +r.dataset.i; r.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
    box.addEventListener('dragend', () => { from = null; $$('.lk-r.drag,.lk-r.over', box).forEach(x => x.classList.remove('drag', 'over')); });
    box.addEventListener('dragover', e => { const r = e.target.closest?.('.lk-r'); if (from === null || !r) return; e.preventDefault(); $$('.lk-r.over', box).forEach(x => x.classList.remove('over')); r.classList.add('over'); });
    box.addEventListener('drop', e => { const r = e.target.closest?.('.lk-r'); if (from === null || !r) return; e.preventDefault(); const to = +r.dataset.i; if (to !== from) { const [m] = d.items.splice(from, 1); d.items.splice(to, 0, m); redraw(); paint(); } from = null; });
  },
  /* na tela (modo de edição) só dá para mexer no tamanho: o controle fica cobrido pela camada de mover, então é tratado pelo ponto do clique */
  editDown(el, w, e) {
    const sl = document.elementsFromPoint(e.clientX, e.clientY).find(n => el.contains(n) && n.matches?.('.tl-size input'));
    if (!sl) return false;
    e.preventDefault(); const set = ev => { const r = sl.getBoundingClientRect(), p = clamp((ev.clientX - r.left) / r.width, 0, 1); sl.value = Math.round((28 + p * 92) / 2) * 2; sl.dispatchEvent(new Event('input')); };
    set(e); const up = () => { removeEventListener('pointermove', set); removeEventListener('pointerup', up); }; addEventListener('pointermove', set); addEventListener('pointerup', up); return true;
  },
  async render(b, w) {
    const d = w.data, o = w.opts;
    b.innerHTML = `${o.title ? `<h2>${esc(o.title)}</h2>` : ''}<div class="tiles" style="grid-template-columns:repeat(${o.cols},1fr);--ts:${o.size ?? 46}px;gap:${o.gap ?? 12}px 6px"></div>`;
    const box = $('.tiles', b);
    if (!$('.tl-size', b)) { const r = document.createElement('label'); r.className = 'tl-size'; r.innerHTML = 'Tamanho <input type="range" min="28" max="120" step="2">'; const inp = $('input', r); inp.value = o.size ?? 46; inp.oninput = () => { o.size = +inp.value; box.style.setProperty('--ts', o.size + 'px'); save(); }; b.insertBefore(r, box); }
    let auto = []; if (o.mode !== 'manual') { const have = new Set(d.items.map(i => hostOf(i.u))); auto = (await topSites()).filter(s => !have.has(hostOf(s.url))).slice(0, o.autoCount).map(s => ({ n: (s.title || hostOf(s.url)).split(/[-|–—·:]/)[0].trim().slice(0, 18) || hostOf(s.url), u: s.url, auto: 1 })); }
    const all = [...(o.mode === 'auto' ? [] : d.items), ...auto];
    box.innerHTML = all.map((l, k) => `<a class="tile" style="--k:${k}" href="${esc(l.u)}" title="${esc(l.n)}"><div class="ti">${tileIcon(l)}</div>${o.label === false ? '' : `<span>${esc(l.n)}</span>`}</a>`).join('') || '<div class="muted" style="grid-column:1/-1">Nenhum atalho ainda. Adicione em ⚙ → Atalhos.</div>';
    $$('img:not(.own)', box).forEach(im => im.onerror = () => { im.replaceWith(Object.assign(document.createElement('em'), { textContent: (im.closest('a').title[0] || '?').toUpperCase() })); });
  },
});

const ytId = u => { try { const x = new URL(u); if (x.hostname.includes('youtu.be')) return x.pathname.slice(1); if (x.hostname.includes('youtube.com')) return x.searchParams.get('v') || (x.pathname.match(/\/(shorts|embed)\/([\w-]{11})/) || [])[2]; } catch { } return null; };
T('refs', 'Referências de vídeo', {
  box: { x: 25, y: 74, w: 50 }, card: true, opts: { title: 'Referências de vídeo' }, data: { items: [] },
  fields: [{ k: 'title', label: 'Título', type: 'text' }],
  render(b, w) {
    const d = w.data;
    b.innerHTML = `<div class="head"><h2>${esc(w.opts.title)}</h2><form style="flex:1;max-width:420px"><input placeholder="Cole um link (YouTube, Vimeo, Instagram…) e Enter"></form></div><div class="refs"></div>`;
    const box = $('.refs', b);
    const draw = () => {
      box.innerHTML = d.items.map((r, i) => `<div class="ref"><a href="${esc(r.u)}">${r.img ? `<img src="${esc(r.img)}" alt="">` : `<div class="ph">${esc(new URL(r.u).hostname)}</div>`}</a><a href="${esc(r.u)}">${esc(r.t)}</a><button class="x" data-d="${i}">✕</button></div>`).join('') || '<div class="muted">Cole links de vídeos que te inspiram — ficam salvos aqui.</div>'; save();
    };
    box.onclick = e => { if (e.target.dataset.d !== undefined) { d.items.splice(e.target.dataset.d, 1); draw(); } };
    $('form', b).onsubmit = async e => {
      e.preventDefault(); const inp = $('input', b); let u = inp.value.trim(); if (!u) return; if (!/^https?:\/\//.test(u)) u = 'https://' + u; inp.value = '';
      let t, img = null; try { t = new URL(u).hostname.replace('www.', ''); } catch { return; }
      const id = ytId(u); if (id) img = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
      try { const j = await (await fetch('https://noembed.com/embed?url=' + encodeURIComponent(u))).json(); if (j.title) t = j.title; if (j.thumbnail_url && !img) img = j.thumbnail_url; } catch { }
      d.items.unshift({ u, t, img }); draw();
    };
    draw();
  },
});

function flatFolders(nodes, path = '', out = []) {
  for (const n of nodes) if (!n.url) { const p = n.id === '0' ? '' : (path ? `${path} / ${n.title}` : n.title); if (n.id !== '0') out.push({ id: n.id, title: p }); flatFolders(n.children || [], p, out); }
  return out;
}
T('favorites', 'Favoritos do Chrome', {
  box: { x: 76.5, y: 30, w: 22 }, card: true, opts: { title: 'Favoritos', folder: '' }, fields: [{ k: 'title', label: 'Título', type: 'text' }],
  async render(b, w) {
    b.innerHTML = `<h2>${esc(w.opts.title)}</h2><select></select><ul class="favs"></ul>`;
    try {
      const folders = flatFolders(await chrome.bookmarks.getTree()), sel = $('select', b);
      if (!w.opts.folder) w.opts.folder = folders[0]?.id;
      sel.innerHTML = folders.map(f => `<option value="${f.id}" ${f.id === w.opts.folder ? 'selected' : ''}>${esc(f.title)}</option>`).join('');
      const show = async () => {
        w.opts.folder = sel.value; save();
        const kids = await chrome.bookmarks.getChildren(sel.value);
        $('.favs', b).innerHTML = kids.map(k => k.url ? `<li><a href="${esc(k.url)}"><img src="${favicon(k.url)}" alt=""><span>${esc(k.title || k.url)}</span></a></li>` : `<li class="muted" style="padding:5px 4px">📁 ${esc(k.title)}</li>`).join('') || '<li class="muted">Pasta vazia</li>';
      };
      sel.onchange = show; show();
    } catch { b.innerHTML += '<div class="muted">Sem acesso aos favoritos.</div>'; }
  },
});

T('kanban', 'Quadro de projetos (Kanban)', {
  box: { x: 20, y: 62, w: 60 }, card: true, auto: true, opts: { title: 'Meus vídeos / entregas' },
  data: { cols: ['Pauta', 'Gravando', 'Editando', 'Revisão', 'Entregue'].map(n => ({ n, cards: [] })) },
  fields: [{ k: 'title', label: 'Título', type: 'text' }],
  render(b, w) {
    const d = w.data; let drag = null, fresh = null;
    const draw = () => {
      b.innerHTML = `<h2>${esc(w.opts.title)}</h2><div class="kb">${d.cols.map((c, ci) => `<div class="kc" data-c="${ci}"><div class="kh">${esc(c.n)} <small>${c.cards.length}</small></div>${c.cards.map((k, ki) => `<div class="kcard ${fresh && fresh.c === ci && fresh.k === ki ? 'new' : ''}" draggable="true" data-c="${ci}" data-k="${ki}"><span>${esc(k.t)}</span><button class="x" data-d="${ci}:${ki}">✕</button></div>`).join('')}<input class="kadd" data-c="${ci}" placeholder="+ cartão"></div>`).join('')}</div>`;
      fresh = null; save();
    };
    b.onclick = e => { const x = e.target.dataset.d; if (x) { const [c, k] = x.split(':'); d.cols[c].cards.splice(k, 1); draw(); } };
    b.onkeydown = e => { if (e.key === 'Enter' && e.target.classList.contains('kadd') && e.target.value.trim()) { const cc = d.cols[e.target.dataset.c].cards; cc.push({ t: e.target.value.trim() }); fresh = { c: +e.target.dataset.c, k: cc.length - 1 }; draw(); } };
    b.ondragstart = e => { const k = e.target.closest('.kcard'); if (k) drag = { c: +k.dataset.c, k: +k.dataset.k }; };
    b.ondragover = e => { if (drag && e.target.closest('.kc')) e.preventDefault(); };
    b.ondrop = e => { const col = e.target.closest('.kc'); if (!drag || !col) return; e.preventDefault(); const [card] = d.cols[drag.c].cards.splice(drag.k, 1); const tc = d.cols[+col.dataset.c].cards; tc.push(card); fresh = { c: +col.dataset.c, k: tc.length - 1 }; drag = null; draw(); };
    draw();
  },
});
