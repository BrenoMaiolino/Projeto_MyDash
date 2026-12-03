/* =====================  BARRA LATERAL  ===================== */
const ui = { tab: 'widgets', edit: null };
function openSide(v) { if (!v && typeof Prev !== 'undefined') Prev.hide(0); document.body.classList.toggle('editing', v); if (v) drawSide(); }
const syncLive = () => { const b = $('#livebtn'); b.classList.toggle('off', cfg.live.on === false); b.title = cfg.live.on === false ? 'Efeitos de clima: DESLIGADOS (clique para ligar)' : 'Efeitos de clima: LIGADOS (clique para desligar)'; };
const fb = $('#fxb'); fb.value = 0; fb.oninput = () => { cfg.live.fxblur = +fb.value; Live.setFxBlur(); save(); };
$('#livebtn').onclick = () => { cfg.live.on = cfg.live.on === false; save(); syncLive(); Live.apply(); };
setTimeout(syncLive, 400);
/* menu de config suspenso: arrastável pela barra de abas, posição lembrada */
(() => {
  const side = $('#side'), bar = $('.tabs', side), pos = JSON.parse(localStorage.getItem('sidePos') || 'null');
  const put = p => { side.style.left = clamp(p.x, 0, innerWidth - 120) + 'px'; side.style.top = clamp(p.y, 0, innerHeight - 80) + 'px'; };
  if (pos) put(pos);
  bar.onpointerdown = e => {
    if (e.target.closest('button')) return; const r = side.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; bar.setPointerCapture(e.pointerId); side.classList.add('moving');
    bar.onpointermove = m => put({ x: m.clientX - dx, y: m.clientY - dy });
    bar.onpointerup = () => { bar.onpointermove = bar.onpointerup = null; side.classList.remove('moving'); localStorage.setItem('sidePos', JSON.stringify({ x: parseFloat(side.style.left), y: parseFloat(side.style.top) })); };
  };
})();
$('#gear').onclick = () => openSide(!document.body.classList.contains('editing'));
$('#sideClose').onclick = () => openSide(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') openSide(false); });
document.querySelectorAll('.tabs [data-tab]').forEach(btn => btn.onclick = () => { ui.tab = btn.dataset.tab; ui.edit = null; drawSide(); });

const swatches = (f, v) => `<div class="sw" data-k="${f.k}">${PALETTE.map(c => `<button type="button" class="sc ${c === v ? 'on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}<label class="sc custom ${PALETTE.includes(v) ? '' : 'on'}" title="Outra cor"><input type="color" data-k="${f.k}" value="${esc(v || '#ffffff')}"></label></div>`;
function fieldsUI(root, fields, obj, cb) {
  // gradiente "personalizado" mostra dois seletores de cor extras logo abaixo
  const list = fields.flatMap(f => f.type === 'gradient' && obj[f.k] === 'custom' ? [f, ...f.custom.map((ck, i) => ({ k: ck, label: `Cor ${i + 1}`, type: 'color' }))] : [f]);
  root.insertAdjacentHTML('beforeend', list.map(f => {
    const v = obj[f.k], id = 'f_' + f.k;
    if (f.type === 'color') return `<div class="fld">${esc(f.label)}${swatches(f, v)}</div>`;
    if (f.type === 'gradient') return `<div class="fld">${esc(f.label)}<div class="gs" data-k="${f.k}">${GRADS.map(g => `<button type="button" class="gc ${v === g.id ? 'on' : ''}" data-g="${g.id}" title="${g.name}" style="background:${cssGrad(g.stops)}"></button>`).join('')}<button type="button" class="gc cus ${v === 'custom' ? 'on' : ''}" data-g="custom" title="Personalizado">✎</button></div></div>`;
    let inp;
    if (f.type === 'checkbox') inp = `<input type=checkbox id="${id}" data-k="${f.k}" ${v ? 'checked' : ''}>`;
    else if (f.type === 'font') inp = `<div class="fnt" data-k="${f.k}">${(f.noDefault ? [] : [['', 'Padrão', '']]).concat(FONT_LIST).map(([val, lab, css]) => `<button type="button" class="fn ${val === v ? 'on' : ''}" data-f="${val}" style="font-family:${css || 'inherit'}" title="${esc(lab)}"><b>Aa 12:45</b><small>${esc(lab)}</small></button>`).join('')}</div>`;
    else if (f.type === 'select') inp = `<select id="${id}" data-k="${f.k}">${f.options.map(([val, lab]) => `<option value="${val}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
    else if (f.type === 'textarea') inp = `<textarea id="${id}" data-k="${f.k}" rows=5>${esc(v)}</textarea>`;
    else inp = `<input id="${id}" data-k="${f.k}" type="${f.type}" value="${esc(v)}" ${f.min != null ? `min=${f.min}` : ''} ${f.max != null ? `max=${f.max}` : ''} ${f.step ? `step=${f.step}` : ''} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}>`;
    return f.type === 'checkbox' ? `<label class="fld inl">${inp}${esc(f.label)}</label>` : `<label class="fld">${esc(f.label)}${inp}</label>`;
  }).join(''));
  const handler = e => {
    const k = e.target.dataset.k, f = list.find(x => x.k === k); if (!f || !root.contains(e.target)) return;
    if (e.type === 'input' && f.type !== 'range') return; if (e.type === 'change' && f.type === 'range') return;
    let val = e.target.value; if (f.type === 'checkbox') val = e.target.checked; else if (f.type === 'range' || f.type === 'number') val = parseFloat(val) || 0;
    if (f.type === 'color') { const box = e.target.closest('.sw'); box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); box.querySelector('.custom').classList.add('on'); }
    obj[k] = val; cb(f); save();
  };
  root.addEventListener('input', handler); root.addEventListener('change', handler);
  root.addEventListener('click', e => {   // clique rápido em bolinha de cor / gradiente pronto
    const el = e.target.closest('.sc[data-c], .gc[data-g], .fn[data-f]'); if (!el || !root.contains(el)) return;
    const box = el.parentElement, k = box.dataset.k, f = list.find(x => x.k === k); if (!f) return;
    const val = el.dataset.c ?? el.dataset.g ?? el.dataset.f, prev = obj[k];
    obj[k] = val; box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); el.classList.add('on');
    const ci = box.querySelector('input[type=color]'); if (ci && el.dataset.c) ci.value = val;
    cb(f); save(); if (f.type === 'gradient' && (prev === 'custom') !== (val === 'custom')) drawSide();
  });
}

function drawSide() {
  if (typeof Prev !== 'undefined') Prev.hide(0);
  const body = $('#sideBody'), keepScroll = body.scrollTop; body.innerHTML = '';
  document.querySelectorAll('.tabs [data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === ui.tab));
  const key = ui.tab + '|' + ui.edit; if (key !== ui.last) { ui.last = key; body.classList.remove('sfade'); void body.offsetWidth; body.classList.add('sfade'); }
  if (ui.tab === 'widgets') sideWidgets(body); else if (ui.tab === 'bg') sideBg(body); else sideGeral(body);
  body.scrollTop = keepScroll;
}
function sideWidgets(body) {
  if (activePage().type === 'board') { body.innerHTML = '<div class="sec"><h3>Lousa (brainstorm)</h3><p class="muted">Esta página não tem widgets: é só o fundo pontilhado para desenhar e escrever. Use a barra de ferramentas embaixo (caneta, marca-texto, borracha, texto, post-it e mover). Atalhos: P M E T S V e Ctrl+Z.</p></div>'; return; }
  const w = cfg.widgets.find(x => x.id === ui.edit);
  if (w) {
    const t = TYPES[w.type];
    body.innerHTML = `<button class="btn back">← Voltar</button><div class="sec"><h3>${esc(t.label)}</h3><div id="wf"></div></div>`;
    $('.back', body).onclick = () => { ui.edit = null; drawSide(); };
    const wf = $('#wf', body), sub = document.createElement('div'), com = document.createElement('div');
    wf.append(sub, com);
    if (t.fields.length) fieldsUI(sub, t.fields, w.opts, () => rerender(w));
    if (t.editor) t.editor(sub, w);
    fieldsUI(com, COMMON, w, f => { style(w); if (f.k === 'auto' && !w.auto && !w.h) w.h = 24; save(); });
    save(); wf.addEventListener('change', save);
    const del = document.createElement('button'); del.className = 'btn danger'; del.textContent = 'Remover widget'; del.onclick = () => removeWidget(w); wf.append(del);
    return;
  }
  body.innerHTML = `<div class="sec"><h3>Página</h3><button class="btn ib" data-tpl="1">${PIC.palette}Trocar o modelo desta página…</button></div><div class="sec"><h3>No painel</h3><div class="list">${cfg.widgets.map(x => `<div class="item"><span>${esc(TYPES[x.type].label)}</span><button class="ico" data-c="${x.id}" title="Configurar">${PIC.gear}</button><button class="ico" data-r="${x.id}" title="Remover">${PIC.x}</button></div>`).join('') || '<div class="muted">Nenhum widget.</div>'}</div></div>
  <div class="sec"><h3>Adicionar</h3><div class="grid">${Object.entries(TYPES).map(([k, t]) => `<button class="btn" data-add="${k}">+ ${esc(t.label)}</button>`).join('')}</div></div>
  <div class="muted">Dica: com este painel aberto, arraste os widgets pela tela e puxe o canto inferior direito para redimensionar.</div>`;
  body.onclick = e => {
    const d = e.target.dataset;
    if (d.tpl) openChooser('replace'); else if (d.c) { ui.edit = d.c; drawSide(); } else if (d.r) removeWidget(cfg.widgets.find(x => x.id === d.r)); else if (d.add) { addWidget(d.add); drawSide(); }
  };
  $$('[data-add]', body).forEach(b => { b.onmouseenter = () => Prev.show(b.dataset.add, b); b.onmouseleave = () => Prev.hide(250); });
}

/* ---- prévia ao lado do menu: passe o mouse num widget da lista "Adicionar" ---- */
const Prev = (() => {
  let el, st, tm, tk, cur = null;
  const VARS = { clock: ['style', () => CLOCK_STYLES], comp: ['kind', () => COMP_KINDS] };
  const NOPREV = { brief: 'Mostra uso de tokens, projetos com % e um resumo escrito pelo Claude (precisa da sua chave da API; nunca gasta sozinho sem autorização).' };
  const ensure = () => {
    if (el) return el; el = document.createElement('div'); el.id = 'wprev'; document.body.appendChild(el);
    el.onmouseenter = () => clearTimeout(tm); el.onmouseleave = () => hide(200);
    el.onclick = e => {
      const v = e.target.closest('[data-v]'), a = e.target.closest('.wp-add');
      if (v && cur) { cur.ov = { [VARS[cur.type][0]]: v.dataset.v }; paint(); }
      if (a && cur) { const t = cur.type; if (t === 'postit') newNote(); else { const w = createWidget(t, { opts: cur.ov || {} }); cfg.widgets.push(w); mount(w); save(); } hide(0); drawSide(); }
    };
    return el;
  };
  function clear() { clearInterval(tk); if (st) { delete els[st.w.id]; st.el.remove(); st = null; } }
  function paint() {
    const { type, ov } = cur, t = TYPES[type], box = $('.wp-stage', el); clear(); box.innerHTML = '';
    const v = VARS[type]; if (v) $$('.wp-var button', el).forEach(b => b.classList.toggle('on', b.dataset.v === (ov?.[v[0]] ?? TYPES[type].opts[v[0]])));
    if (NOPREV[type]) { box.innerHTML = `<p class="muted" style="padding:6px">${esc(NOPREV[type])}</p>`; return; }
    const w = createWidget(type, { opts: ov || {} }), e = document.createElement('div'); e.className = 'widget'; e.innerHTML = '<div class="body"></div>'; e.style.animation = 'none';
    els[w.id] = e; box.appendChild(e); style(w);
    const fit = type === 'clock' || type === 'comp', real = Math.max(120, w.w / 100 * innerWidth), k = Math.min(1, (box.clientWidth - 8) / real);
    Object.assign(e.style, { position: 'relative', left: 'auto', top: 'auto', width: fit ? 'max-content' : real + 'px', height: w.auto ? 'auto' : (w.h / 100 * innerHeight) + 'px', zoom: k, margin: '0 auto', pointerEvents: 'none', zIndex: 'auto' });
    st = { w, el: e }; try { t.render.call(t, $('.body', e), w); } catch { }
    if (fit) requestAnimationFrame(() => { const sw = e.scrollWidth || real; e.style.zoom = Math.min(type === 'comp' ? 1.3 : 1.3, (box.clientWidth - 8) / sw); });
    tk = setInterval(() => { try { t.tick && t.tick.call(t, $('.body', e), w); } catch { } }, 1000);
  }
  function show(type, anchor) {
    ensure(); clearTimeout(tm); if (cur?.type !== type) cur = { type, ov: null }; else if (!cur.ov) cur.ov = null;
    const t = TYPES[type], v = VARS[type], side = $('#side').getBoundingClientRect();
    el.innerHTML = `<h4>${esc(t.label)}</h4><div class="wp-stage"></div>${v ? `<div class="wp-var">${v[1]().map(([k, l]) => `<button data-v="${k}">${esc(l.replace(/\s*\(.*\)/, ''))}</button>`).join('')}</div>` : ''}<button class="btn wp-add">＋ Adicionar à página</button>`;
    const bgi = getComputedStyle($('#bg')).backgroundImage; $('.wp-stage', el).style.backgroundImage = bgi !== 'none' ? bgi : '';
    el.style.left = Math.min(side.right + 14, innerWidth - 370) + 'px'; el.classList.add('on'); paint();
    const r = anchor.getBoundingClientRect(); el.style.top = clamp(r.top - 30, 10, Math.max(10, innerHeight - el.offsetHeight - 10)) + 'px';
  }
  function hide(ms) { clearTimeout(tm); tm = setTimeout(() => { if (el) el.classList.remove('on'); clear(); cur = null; }, ms); }
  return { show, hide };
})();
function sideBg(body) {
  const b = cfg.bg;
  body.innerHTML = '<div class="sec"><h3>Fonte</h3><div id="s1"></div></div><div class="sec"><h3>Troca de foto</h3><div id="s2"></div><div class="grid"><button class="btn" id="bNext">' + PIC.refresh + 'Próxima foto</button><button class="btn" id="bFav">' + PIC.heart + 'Favoritar atual</button></div></div><div class="sec"><h3>Wallpaper vivo (clima)</h3><div id="lv"></div><p class="muted" id="liveNow"></p></div><div class="sec"><h3>Filtros</h3><div id="s3"></div></div><div class="sec"><h3>Favoritas</h3><div class="thumbs" id="favs"></div></div>';
  const src = [{ k: 'source', label: 'De onde vêm as fotos', type: 'select', options: [['commons', 'Wikimedia Commons (grátis, sem chave)'], ['unsplash', 'Unsplash (precisa de chave)'], ['upload', 'Minhas fotos (upload)'], ['fav', 'Só as favoritas'], ['color', 'Cor / gradiente']] }];
  fieldsUI($('#s1', body), src, b, () => { pickBg(true); drawSide(); });
  const reload = () => pickBg(true);
  if (b.source === 'commons') {
    fieldsUI($('#s1', body), [{ k: 'preset', label: 'Tema', type: 'select', options: Object.entries(PRESETS).map(([k, p]) => [k, p.label]) }], b, () => { reload(); drawSide(); });
    if (b.preset === 'custom') fieldsUI($('#s1', body), [{ k: 'query', label: 'Buscar por (em inglês rende mais)', type: 'text', ph: 'ex: porsche 911' }], b, reload);
  }
  if (b.source === 'unsplash') {
    fieldsUI($('#s1', body), [{ k: 'unsplashKey', label: 'Access Key do Unsplash (unsplash.com/developers)', type: 'text' }, { k: 'query', label: 'Buscar por', type: 'text', ph: 'car' }], b, reload);
  }
  if (b.source === 'tema') fieldsUI($('#s1', body), [{ k: 'tema', label: 'Tema', type: 'select', options: Object.entries(TEMAS).map(([k, t]) => [k, t.label]) }], b, () => { save(); pickBg(true); });
  if (b.source === 'upload') {
    $('#s1', body).insertAdjacentHTML('beforeend', `<input type="file" id="up" accept="image/*" multiple><div class="thumbs" id="ups" style="margin-top:8px">${uploads.map((s, i) => `<div style="background-image:url(${s})" data-u="${i}"><button data-x="${i}">✕</button></div>`).join('')}</div>`);
    $('#up', body).onchange = async e => { for (const f of e.target.files) uploads.push(await resizeFile(f)); await store.set('uploads', uploads); pickBg(true); drawSide(); };
    $('#ups', body).onclick = async e => { const x = e.target.dataset.x; if (x !== undefined) { uploads.splice(x, 1); await store.set('uploads', uploads); drawSide(); } else if (e.target.dataset.u !== undefined) showBg({ src: uploads[e.target.dataset.u], title: 'Minha foto', from: 'Upload', noCurrent: true }); };
  }
  if (b.source === 'color') fieldsUI($('#s1', body), [{ k: 'grad', label: 'Gradiente de fundo', type: 'gradient', custom: ['color1', 'color2'] }, { k: 'angle', label: 'Ângulo', type: 'range', min: 0, max: 360, step: 5 }], b, () => { save(); showBg(null); });
  fieldsUI($('#s2', body), [{ k: 'freq', label: 'Trocar foto', type: 'select', options: [['tab', 'A cada nova aba'], ['hour', 'A cada hora'], ['day', 'Uma por dia'], ['pause', 'Manter a atual (pausado)']] }], b, save);
  fieldsUI($('#lv', body), [{ k: 'mode', label: 'Efeito', type: 'select', options: LIVE_MODES }, { k: 'intensity', label: 'Intensidade (%)', type: 'range', min: 20, max: 160, step: 5 }, { k: 'fxblur', label: 'Desfoque do efeito (%)', type: 'range', min: 0, max: 100, step: 1 }, { k: 'cards', label: 'Chuva interage com os cartões (batidas, gotas escorrendo, água no topo)', type: 'checkbox' }, { k: 'cardInt', label: 'Intensidade da chuva nos cartões (%)', type: 'range', min: 10, max: 200, step: 5 }, { k: 'cardBlur', label: 'Desfoque da chuva nos cartões (%)', type: 'range', min: 0, max: 100, step: 1 }], Object.assign(cfg.live, { fxblur: cfg.live.fxblur ?? Live.effBlur(), cards: cfg.live.cards !== false, cardInt: cfg.live.cardInt ?? 100, cardBlur: cfg.live.cardBlur ?? 0 }), (f) => { save(); f && (f.k === 'fxblur' || f.k === 'cardBlur') ? Live.setFxBlur() : f && f.k === 'cardInt' ? 0 : Live.apply(); });
  $('#liveNow', body).textContent = cfg.live.mode === 'auto' ? 'Agora: ' + (LIVE_MODES.find(x => x[0] === Live.mode)?.[1] || '—') : '';
  fieldsUI($('#s3', body), [
    { k: 'blur', label: 'Desfoque da foto (%)', type: 'range', min: 0, max: 100, step: 1 }, { k: 'brightness', label: 'Brilho', type: 'range', min: 30, max: 150, step: 1 },
    { k: 'contrast', label: 'Contraste', type: 'range', min: 50, max: 150, step: 1 }, { k: 'saturate', label: 'Saturação', type: 'range', min: 0, max: 200, step: 1 },
    { k: 'gray', label: 'Preto e branco', type: 'range', min: 0, max: 100, step: 1 }, { k: 'dim', label: 'Escurecer', type: 'range', min: 0, max: 80, step: 1 },
  ], b, () => { filters(); save(); });
  $('#bNext', body).onclick = () => { $('#bg').classList.remove('on'); setTimeout(() => pickBg(true), 250); };
  $('#bFav', body).onclick = () => { if (shownBg) toggleFav(shownBg); };
  $('#favs', body).innerHTML = b.fav.map((f, i) => `<div style="background-image:url(${esc(f.src)})" data-p="${i}"><button data-x="${i}">✕</button></div>`).join('') || '<div class="muted" style="grid-column:1/-1">Clique em ♡ no crédito da foto para guardar aqui.</div>';
  $('#favs', body).onclick = e => {
    const x = e.target.dataset.x; if (x !== undefined) { b.fav.splice(x, 1); save(); drawSide(); }
    else if (e.target.dataset.p !== undefined) { const f = b.fav[e.target.dataset.p]; b.current = { ...f, t: Date.now(), source: b.source }; save(); showBg(b.current); }
  };
}
/* Geral: cada seção vira um cartão recolhível (ícone + título), numa ordem lógica, com busca. O estado aberto/fechado é lembrado. */
const PIC = {"puzzle": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.4 14.2a1 1 0 0 1 .9-1.7 2 2 0 1 0 0-3 1 1 0 0 1-.9-1.7V6a2 2 0 0 0-2-2h-2.1a1 1 0 0 1-1.7-.9 2 2 0 1 0-3 0 1 1 0 0 1-1.7.9H6.8a2 2 0 0 0-2 2v2.1a1 1 0 0 1-.9 1.7 2 2 0 1 0 0 3 1 1 0 0 1 .9 1.7V18a2 2 0 0 0 2 2h2.1a1 1 0 0 1 1.7.9 2 2 0 1 0 3 0 1 1 0 0 1 1.7-.9h2.1a2 2 0 0 0 2-2z\"/></svg>", "image": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21\"/></svg>", "gear": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>", "x": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M18 6 6 18M6 6l12 12\"/></svg>", "zap": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M13 2 3 14h9l-1 8 10-12h-9z\"/></svg>", "palette": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"13.5\" cy=\"6.5\" r=\".5\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\"/><path d=\"M12 2a10 10 0 0 0 0 20 1.7 1.7 0 0 0 1.3-2.8 1.7 1.7 0 0 1 1.3-2.8H16a6 6 0 0 0 6-6c0-4.9-4.5-8.4-10-8.4z\"/></svg>", "cal": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/></svg>", "sun": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/></svg>", "cloud": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z\"/></svg>", "alert": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z\"/><path d=\"M12 9v4M12 17h.01\"/></svg>", "upload": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12\"/></svg>", "download": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3\"/></svg>", "lock": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/></svg>", "save": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z\"/><path d=\"M17 21v-8H7v8M7 3v5h8\"/></svg>", "layout": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 9h18M9 21V9\"/></svg>", "info": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/></svg>", "search": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/></svg>", "leaf": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z\"/><path d=\"M2 21c0-3 1.9-5.4 5.1-6.5C9 13.8 11 13 13 12\"/></svg>", "gauge": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m12 14 4-4\"/><path d=\"M3.3 19a10 10 0 1 1 17.4 0\"/></svg>", "rocket": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z\"/><path d=\"m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z\"/><path d=\"M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5\"/></svg>", "folder": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z\"/></svg>", "bell": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0\"/></svg>", "edit": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 20h9M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z\"/></svg>", "heart": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z\"/></svg>", "refresh": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 12a9 9 0 0 1 9-9 9.8 9.8 0 0 1 6.7 2.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.8 9.8 0 0 1-6.7-2.7L3 16M8 16H3v5\"/></svg>", "check": "<svg class=\"pi\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 6 9 17l-5-5\"/></svg>"};
const SEC_META = { 'Desempenho': ['zap', 0], 'Tema geral': ['palette', 1], 'Datas comemorativas': ['cal', 2], 'Bom dia diário': ['sun', 3], 'Fonte do clima: AccuWeather': ['cloud', 4], 'Alertas de tempestade e Defesa Civil': ['alert', 5], 'Atualização pelo GitHub': ['upload', 6], 'Privacidade': ['lock', 7], 'Backup': ['save', 8], 'Layout': ['layout', 9], 'Sobre': ['info', 10] };
function accordionize(body) {
  let open = {}; try { open = JSON.parse(localStorage.getItem('secOpen') || '{"Desempenho":1}'); } catch { }
  const secs = [...body.querySelectorAll(':scope > .sec')].sort((a, b) => (SEC_META[$('h3', a)?.textContent]?.[1] ?? 99) - (SEC_META[$('h3', b)?.textContent]?.[1] ?? 99));
  const bar = document.createElement('div'); bar.className = 'gsearch'; bar.innerHTML = '<input type="search" placeholder="Buscar uma configuração…" aria-label="Buscar">'; bar.insertAdjacentHTML('afterbegin', PIC.search); body.prepend(bar);
  for (const sec of secs) {
    const h = $('h3', sec), name = h.textContent, [ic] = SEC_META[name] || ['info'];
    const acc = document.createElement('section'); acc.className = 'acc' + (open[name] ? ' open' : ''); acc.dataset.n = name;
    const head = document.createElement('button'); head.type = 'button'; head.className = 'acch'; head.innerHTML = `<i>${PIC[ic] || ''}</i><span>${esc(name)}</span><b>›</b>`;
    const bodyEl = document.createElement('div'); bodyEl.className = 'accb'; h.remove(); while (sec.firstChild) bodyEl.append(sec.firstChild);
    acc.append(head, bodyEl); sec.replaceWith(acc); body.append(acc);
    head.onclick = () => { acc.classList.toggle('open'); open[name] = acc.classList.contains('open') ? 1 : 0; localStorage.setItem('secOpen', JSON.stringify(open)); };
  }
  $('input', bar).oninput = e => { const q = e.target.value.trim().toLowerCase(); body.querySelectorAll('.acc').forEach(a => { const hit = !q || a.textContent.toLowerCase().includes(q) || [...a.querySelectorAll('input,select')].some(i => (i.placeholder || '').toLowerCase().includes(q)); a.hidden = !hit; if (q && hit) a.classList.add('open'); else if (!q) a.classList.toggle('open', !!open[a.dataset.n]); }); };
}
function sideGeral(body) {
  body.innerHTML = `<div class="sec"><h3>Desempenho</h3><div class="perf">${[['low', PIC.leaf, 'PC fraco', 'Sem efeitos de clima, sem animações, sem desfoque de vidro. Mínimo de CPU e RAM.'], ['mid', PIC.gauge, 'PC médio', 'Chuva/neve a 30 quadros e metade das partículas; sem interação nos cartões.'], ['high', PIC.rocket, 'PC normal', 'Tudo ligado: 60 quadros, chuva/neve interagindo com os cartões.']].map(([k, i, n]) => `<button class="btn pf ${cfg.perf === k ? 'on' : ''}" data-pf="${k}">${i}<br>${n}</button>`).join('')}</div><p class="muted" id="pfDesc"></p></div><div class="sec"><h3>Atualização pelo GitHub</h3><div id="up"></div><div class="grid"><button class="btn" id="upDir">${PIC.folder}Autorizar a pasta</button><button class="btn" id="upNow">⟳ Verificar agora</button></div><button class="btn" id="upGo" style="margin-top:6px;width:100%">${PIC.upload}Atualizar agora</button><p class="muted" id="upMsg" style="margin-top:8px"></p><p class="muted">Versão instalada: <b id="upCur"></b>. Verifica sozinha a cada 1 h. Quando sair versão nova no repositório aparece o botão ⬆ Atualizar; ao clicar, os arquivos são baixados do GitHub e gravados na pasta da extensão (autorize a pasta uma única vez). Suas configurações, notas e fundos não são apagados. Só é feito GET de arquivos públicos.</p></div><div class="sec"><h3>Fonte do clima: AccuWeather</h3><label class="chk"><input type="checkbox" id="acOn"> Usar AccuWeather (senão, Open-Meteo)</label><input id="acKey" type="password" placeholder="Cole sua chave (apikey) do AccuWeather" autocomplete="off" style="width:100%;margin-top:6px"><div class="row2" style="margin-top:6px"><span>Renovar a cada (min)</span><input id="acMin" type="number" min="10" max="240" style="width:80px"></div><button class="btn" id="acTest" style="margin-top:6px">Autorizar e testar</button><p class="muted" id="acMsg" style="margin-top:8px">Chave grátis em developer.accuweather.com (plano grátis ≈ 50 consultas/dia: por isso o padrão é 40 min; abaixo disso pode estourar o limite e o app volta ao Open-Meteo sozinho). A chave fica só neste navegador.</p></div><div class="sec"><h3>Alertas de tempestade e Defesa Civil</h3><label class="chk"><input type="checkbox" id="alOn"> Mostrar alertas (notificação de 5 s)</label><div class="row2" style="margin-top:6px"><span>Seu estado (UF)</span><input id="alUf" maxlength="2" placeholder="SP" style="width:60px;text-transform:uppercase"></div><button class="btn" id="alTest" style="margin-top:6px">Autorizar avisos oficiais e verificar agora</button><p class="muted" id="alMsg" style="margin-top:8px">Tempestade, vento forte e chuva forte nas próximas 6 h vêm da previsão (automático). Avisos oficiais do INMET/Defesa Civil exigem autorizar o acesso a apiprevmet3.inmet.gov.br; filtramos pela sua cidade e UF. Atualiza a cada 4 min.</p></div><div class="sec"><h3>Privacidade</h3><div id="pv"></div><button class="btn" id="pvFeeds">Liberar fontes de notícias que eu adicionei</button><button class="btn danger" id="pvWipe">Apagar TODOS os meus dados desta extensão</button><p class="muted" style="margin-top:8px">Tudo (notas, tarefas, chaves, fotos) fica só neste navegador, sem conta e sem sincronização. A extensão não tem servidor nem analytics. Só sai para a internet o que o widget precisa: cidade/coordenadas (clima), endereços (trânsito) e o texto enviado ao Claude (se você usar a chave).</p></div><div class="sec"><h3>Tema geral</h3><div id="th"></div></div><div class="sec"><h3>Datas comemorativas</h3><div id="sz"></div><button class="btn" id="szNow">${PIC.bell}Ver aviso de feriados agora</button><div id="szList" class="muted" style="margin-top:8px"></div></div><div class="sec"><h3>Bom dia diário</h3><div id="dy"></div><button class="btn" id="dyNow">Ver o popup agora</button></div><div class="sec"><h3>Backup</h3><div class="grid"><button class="btn" id="exp">${PIC.download}Exportar tudo</button><button class="btn" id="imp">${PIC.upload}Importar</button></div><input type="file" id="impf" accept=".json" class="hidden"><p class="muted" id="bkMsg" style="margin-top:8px">Guarde o arquivo em local seguro: ele contém suas chaves de API.</p></div>
  <div class="sec"><h3>Layout</h3><button class="btn danger" id="reset">Restaurar layout padrão</button><p class="muted" style="margin-top:8px">Mantém suas fotos enviadas. Apaga widgets, tarefas e notas.</p></div>
  <div class="sec"><h3>Sobre</h3><p class="muted">Painel do Breno — feito sob medida, inspirado no Tabliss. Tudo fica salvo só neste Chrome.</p></div>`;
  fieldsUI($('#th', body), [{ k: 'accent', label: 'Cor de destaque (anéis, checks, links)', type: 'color' }, { k: 'anim', label: 'Animações (sol, clima, ícones)', type: 'checkbox' }, { k: 'font', label: 'Fonte geral do painel', type: 'font', noDefault: true }], cfg.theme, applyTheme);
  fieldsUI($('#sz', body), [{ k: 'mode', label: 'Tema', type: 'select', options: [['auto', 'Automático (Natal em dezembro, Páscoa perto da data)'], ['natal', 'Natal (sempre)'], ['pascoa', 'Páscoa (sempre)'], ['off', 'Desligado']] }, { k: 'snow', label: 'Neve no Natal (cartões também reagem)', type: 'checkbox' }, { k: 'char', label: 'Papai Noel / coelho no canto direito', type: 'checkbox' }, { k: 'gifts', label: 'Presentes / ovos de Páscoa', type: 'checkbox' }, { k: 'lights', label: 'Pisca-pisca no topo (Natal)', type: 'checkbox' }, { k: 'scale', label: 'Tamanho dos enfeites (%)', type: 'range', min: 50, max: 170, step: 5 }, { k: 'notify', label: 'Avisar feriados se aproximando', type: 'checkbox' }, { k: 'notifyDays', label: 'Avisar com quantos dias de antecedência', type: 'range', min: 1, max: 30, step: 1 }], cfg.season, () => { save(); Season.apply(); });
  $('#szNow', body).onclick = () => { $('#hol')?.replaceChildren(); Season.toast(); };
  $('#szList', body).innerHTML = '<b>Próximos:</b><br>' + nextHolidays(60).slice(0, 6).map(h => `${esc(h.name)} — ${h.n === 0 ? 'hoje' : h.n + ' d'} (${h.date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })})`).join('<br>');
  fieldsUI($('#dy', body), [{ k: 'on', label: 'Mostrar o popup de bom dia 1x por dia (ao abrir a primeira aba)', type: 'checkbox' }, { k: 'news', label: 'Incluir notícias relevantes', type: 'checkbox' }], cfg.daily, () => { });
  $('#dyNow', body).onclick = () => { openSide(false); showGoodMorning(); };
  { const A = cfg.accu, on = $('#acOn', body), key = $('#acKey', body), mn = $('#acMin', body), msg = $('#acMsg', body);
    on.checked = !!A.on; key.value = A.key || ''; mn.value = A.min || 40;
    const sv = () => { A.on = on.checked; A.key = key.value.trim(); A.min = Math.max(10, +mn.value || 40); save(); };
    on.onchange = key.onchange = mn.onchange = () => { sv(); Accu.clear(); Live.apply(); };
    $('#acTest', body).onclick = async () => {
      sv(); if (!A.key) { msg.textContent = 'Cole a chave primeiro.'; return; }
      try { const ok = await chrome.permissions.request({ origins: ['https://dataservice.accuweather.com/*'] }); if (!ok) { msg.textContent = 'Sem permissão: o navegador bloqueou o acesso ao AccuWeather.'; return; } } catch { }
      Accu.clear(); const w = cfg.widgets.find(x => x.type === 'weather'), o = w?.opts || { lat: -23.55, lon: -46.63 }; msg.textContent = 'Testando…';
      const r = await Accu.get(o.lat, o.lon); msg.textContent = r ? `✓ Funcionando: ${Math.round(r.temp)}° · ${r.text || ''}` : '✗ Não funcionou (chave inválida, limite diário ou sem rede). Continuando com o Open-Meteo.';
      if (r) { cfg.widgets.filter(x => x.type === 'weather').forEach(rerender); Live.apply(); }
    };
  }
  { const A = cfg.alert, on = $('#alOn', body), uf = $('#alUf', body), msg = $('#alMsg', body);
    on.checked = A.on !== false; uf.value = A.uf || '';
    const sv = () => { A.on = on.checked; A.uf = uf.value.trim().toUpperCase().slice(0, 2); save(); Alerts.check(true); };
    on.onchange = uf.onchange = sv;
    $('#alTest', body).onclick = async () => {
      sv(); try { await chrome.permissions.request({ origins: ['https://apiprevmet3.inmet.gov.br/*'] }); } catch { }
      msg.textContent = 'Verificando…'; await Alerts.check(true); msg.textContent = document.getElementById('alerttoast')?.classList.contains('on') ? '⚠ Há alertas ativos para a sua região (notificação no topo).' : '✓ Nenhum alerta ativo para a sua região agora.';
    };
  }
  $('#exp', body).onclick = async () => {
    await flush();
    const all = await new Promise(r => chrome.storage.local.get(null, r)), keep = {};
    for (const k in all) if (!/^(cfg_bak|cfg_bak_t|feedcache2|list:)/.test(k)) keep[k] = all[k];
    keep.cfg = cfg;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'MyDash', v: 2, when: new Date().toISOString(), data: keep }, null, 1)], { type: 'application/json' }));
    a.download = 'MyDash-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('#bkMsg', body).textContent = '✓ Backup salvo na pasta de downloads (inclui notas, tarefas, fotos enviadas e chaves).';
  };
  $('#imp', body).onclick = () => $('#impf', body).click();
  $('#impf', body).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()), data = j.data || { cfg: j.cfg, uploads: j.uploads };   // aceita o formato antigo também
      if (!data.cfg || !(Array.isArray(data.cfg.pages) || Array.isArray(data.cfg.widgets))) throw new Error('sem configuração');
      if (!confirm('Importar este backup e SUBSTITUIR as configurações atuais?')) return;
      clearTimeout(saveT); const keep = data.cfg; cfg = null;   // cfg = null impede que o salvamento automático sobrescreva o que foi importado
      await new Promise(r => chrome.storage.local.set({ ...data, cfg: keep, cfg_bak: keep }, r));
      try { localStorage.setItem('cfg_mirror', JSON.stringify(keep)); } catch { }
      location.reload();
    } catch (err) { alert('Arquivo de backup inválido: ' + err.message); }
    e.target.value = '';
  };
  const PFD = { low: 'Mínimo de consumo: sem clima animado, sem animações e sem vidro desfocado.', mid: 'Equilibrado: efeitos leves a 30 quadros.', high: 'Visual completo com todas as interações.' };
  const pfd = () => $('#pfDesc', body).textContent = PFD[cfg.perf] || '';
  pfd();
  $$('[data-pf]', body).forEach(b => b.onclick = () => { cfg.perf = b.dataset.pf; setPerfClass(); save(); $$('[data-pf]', body).forEach(x => x.classList.toggle('on', x === b)); pfd(); Live.apply(); Season.apply(); });
  fieldsUI($('#pv', body), [{ k: 'offline', label: 'Modo offline (bloqueia toda conexão com a internet)', type: 'checkbox' }], cfg.priv, () => { NET.offline = !!cfg.priv.offline; save(); });
  $('#upCur', body).textContent = Upd.cur();
  fieldsUI($('#up', body), [{ k: 'repo', label: 'Repositório do GitHub (dono/nome)', type: 'text', ph: 'seu-usuario/mydash' }, { k: 'branch', label: 'Branch', type: 'text', ph: 'main' }, { k: 'path', label: 'Subpasta com a extensão (vazio = raiz)', type: 'text' }, { k: 'auto', label: 'Verificar sozinha a cada 1 h', type: 'checkbox' }], cfg.upd = { repo: 'BrenoMaiolino/Projeto_MyDash', branch: 'main', path: '', auto: true, ...(cfg.upd || {}) }, () => { cfg.upd.last = 0; save(); });
  const um = t => $('#upMsg', body).textContent = t;
  $('#upNow', body).onclick = async () => { um('Verificando…'); const r = await Upd.check(true); um(r.msg || ''); };
  $('#upDir', body).onclick = async () => { try { await Upd.getDir(true); um('✓ Pasta autorizada. Pode atualizar.'); } catch (e) { um(e.name === 'AbortError' ? 'Cancelado.' : 'Não foi possível: ' + e.message); } };
  $('#upGo', body).onclick = async () => { um('Atualizando…'); const r = await Upd.install(); um(r.msg || ''); };
  $('#pvFeeds', body).onclick = async () => {
    const hs = new Set(); cfg.widgets.forEach(w => ['feeds', 'signal'].forEach(k => String(w.opts?.[k] || '').split('\n').forEach(l => { const u = (l.includes('|') ? l.split('|').pop() : l).trim(); try { if (u) hs.add(new URL(u).origin + '/*'); } catch { } })));
    if (!hs.size) return alert('Nenhuma fonte para liberar.');
    try { alert((await chrome.permissions.request({ origins: [...hs] })) ? 'Fontes liberadas.' : 'Você não liberou.'); } catch (e) { alert('Não foi possível: ' + e.message); }
  };
  $('#pvWipe', body).onclick = async () => { if (confirm('Apagar tudo (widgets, notas, tarefas, chaves e fotos)? Não dá para desfazer.')) { clearTimeout(saveT); cfg = null; try { localStorage.clear(); } catch { } await new Promise(r => chrome.storage.local.clear(r)); location.reload(); } };
  $('#reset', body).onclick = async () => { if (confirm('Restaurar o layout padrão?')) { clearTimeout(saveT); cfg = null; localStorage.removeItem('cfg_mirror'); await store.set('cfg_bak', null); await store.set('cfg', null); location.reload(); } };
  accordionize(body);
}

const FONTS = { sys: '-apple-system,"SF Pro Display","Segoe UI",Roboto,sans-serif', round: '"SF Pro Rounded","Nunito","Varela Round",ui-rounded,sans-serif', serif: 'Georgia,"Times New Roman",serif', mono: 'ui-monospace,"SF Mono",Menlo,monospace' };
function applyTheme() { const t = cfg.theme; document.body.classList.toggle('noanim', t.anim === false); document.documentElement.style.setProperty('--accent', t.accent); document.body.style.fontFamily = FONT_CSS[t.font] || FONT_CSS.sys; }
