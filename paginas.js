/* Páginas: abas no topo (arrastar, renomear, fechar), modelos prontos e troca de página */
const TEMPLATES = [
  {
    id: 'inicio', name: 'Início completo', icon: '🏠', type: 'dash', desc: 'Saudação, relógio, clima, sol, tarefas, resumo do Claude, notícias e atalhos.',
    build: () => ['greeting', 'clock', 'weather', 'search', 'sunarc', 'battery', 'tasks', 'brief', 'newsdia', 'news', 'links'].map(t => createWidget(t)),
  },
  {
    id: 'foco', name: 'Foco', icon: '🎯', type: 'dash', desc: 'Relógio grande, Pomodoro, tarefas e notas para trabalhar sem distração.',
    build: () => [
      createWidget('greeting', { x: 25, y: 20 }), createWidget('clock', { x: 25, y: 26 }), createWidget('workhours', { x: 43, y: 7, w: 14 }),
      createWidget('pomodoro', { x: 42, y: 56, w: 16 }), createWidget('tasks', { x: 2, y: 28, w: 24 }),
      createWidget('notes', { x: 74, y: 28, w: 24, h: 36, auto: false }), createWidget('battery'),
    ],
  },
  {
    id: 'minimal', name: 'Minimalista', icon: '✨', type: 'dash', desc: 'Só o essencial: saudação, relógio, clima e busca.',
    build: () => [createWidget('greeting', { y: 34 }), createWidget('clock', { y: 40 }), createWidget('weather', { y: 64 }), createWidget('search', { y: 72 }), createWidget('battery')],
  },
  {
    id: 'noticias', name: 'Notícias', icon: '📰', type: 'dash', desc: 'As notícias do dia e do audiovisual lado a lado, com fotos de capa.',
    build: () => [
      createWidget('newsdia', { x: 2, y: 8, w: 47, h: 84, auto: false, size: 1.1 }), createWidget('news', { x: 51, y: 8, w: 47, h: 84, auto: false, size: 1.1 }),
    ],
  },
  {
    id: 'projetos', name: 'Projetos e edição', icon: '🎬', type: 'dash', desc: 'Kanban de vídeos, tarefas, resumo do Claude, referências e prazo.',
    build: () => [
      createWidget('kanban', { x: 2, y: 8, w: 62 }), createWidget('brief', { x: 66, y: 8, w: 32, h: 62, auto: false }), createWidget('tasks', { x: 2, y: 52, w: 30 }),
      createWidget('refs', { x: 34, y: 52, w: 30 }), createWidget('countdown', { x: 66, y: 74, w: 22 }),
    ],
  },
  { id: 'brainstorm', name: 'Brainstorm (lousa)', icon: '🧠', type: 'board', desc: 'Sem widgets: fundo pontilhado para desenhar, escrever e colar post-its.', build: () => [] },
];

const allWidgets = () => cfg.pages.flatMap(p => p.widgets || []);
const activePage = () => cfg.pages.find(p => p.id === cfg.page) || cfg.pages[0];
function migratePages() {
  if (!cfg.pages) { cfg.pages = [{ id: uid(), name: 'Início', icon: '🏠', type: 'dash', widgets: cfg.widgets || [] }]; delete cfg.widgets; }
  if (!cfg.pages.some(p => p.id === cfg.page)) cfg.page = cfg.pages[0].id;
}
function bindPages() {   // cfg.widgets passa a apontar para os widgets da página ativa (sem duplicar no salvamento)
  delete cfg.widgets;
  Object.defineProperty(cfg, 'widgets', { configurable: true, enumerable: false, get: () => activePage().widgets || (activePage().widgets = []), set: v => { activePage().widgets = v; } });
}

function showPage(id, first) {
  cfg.page = id; const p = activePage();
  Object.keys(els).forEach(k => { els[k].remove(); delete els[k]; });
  document.body.classList.toggle('board', p.type === 'board');
  if (p.type === 'board') Board.open(p); else { Board.close(); p.widgets.forEach(mount); }
  ui.edit = null; renderTabs(); if (!first) { save(); } if (document.body.classList.contains('editing')) drawSide();
}

/* ---- abas ---- */
const bar = $('#pagebar');
function renderTabs() {
  bar.innerHTML = cfg.pages.map(p => `<div class="ptab ${p.id === cfg.page ? 'on' : ''}" draggable="true" data-id="${p.id}"><span>${p.icon || '📄'} <em>${esc(p.name)}</em></span><b class="px" title="Fechar página">×</b></div>`).join('') + '<button class="pplus" title="Nova página">＋</button>';
}
function renameTab(tab) {
  const p = cfg.pages.find(x => x.id === tab.dataset.id), em = $('em', tab);
  const inp = Object.assign(document.createElement('input'), { value: p.name, className: 'prn' });
  em.replaceWith(inp); inp.focus(); inp.select(); tab.draggable = false;
  const done = ok => { if (ok && inp.value.trim()) { p.name = inp.value.trim().slice(0, 28); save(); } renderTabs(); };
  inp.onkeydown = e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  inp.onblur = () => done(true); inp.onclick = e => e.stopPropagation();
}
function removePage(id) {
  if (cfg.pages.length < 2) return alert('Mantenha pelo menos uma página.');
  const p = cfg.pages.find(x => x.id === id);
  if (!confirm(`Fechar a página "${p.name}"? O que está nela será apagado.`)) return;
  const i = cfg.pages.indexOf(p); cfg.pages.splice(i, 1);
  showPage(id === cfg.page ? cfg.pages[Math.max(0, i - 1)].id : cfg.page);
}
bar.onclick = e => {
  const tab = e.target.closest('.ptab');
  if (e.target.closest('.pplus')) return openChooser('new');
  if (!tab || e.target.classList.contains('prn')) return;
  if (e.target.classList.contains('px')) return removePage(tab.dataset.id);
  if (tab.dataset.id !== cfg.page) showPage(tab.dataset.id);
};
bar.ondblclick = e => { const tab = e.target.closest('.ptab'); if (tab) renameTab(tab); };
let dragTab = null;   // arrastar para reordenar (fica salvo)
bar.ondragstart = e => { dragTab = e.target.closest('.ptab'); if (dragTab) { dragTab.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragTab.dataset.id); } };
bar.ondragover = e => {
  const t = e.target.closest('.ptab'); if (!dragTab) return; e.preventDefault();
  if (!t || t === dragTab) return; const r = t.getBoundingClientRect();
  bar.insertBefore(dragTab, e.clientX < r.left + r.width / 2 ? t : t.nextSibling);
};
bar.ondragend = () => {
  if (!dragTab) return; dragTab.classList.remove('dragging'); dragTab = null;
  const order = [...bar.querySelectorAll('.ptab')].map(x => x.dataset.id); cfg.pages.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); save();
};
document.addEventListener('keydown', e => { const n = /^Digit([1-9])$/.exec(e.code)?.[1]; if (e.altKey && n && cfg.pages[n - 1]) { e.preventDefault(); showPage(cfg.pages[n - 1].id); } });

/* ---- escolher modelo ---- */
function openChooser(mode) {
  document.querySelector('#chooser')?.remove();
  const list = TEMPLATES.filter(t => mode === 'new' || t.type === 'dash');
  const m = Object.assign(document.createElement('div'), { id: 'chooser' });
  m.innerHTML = `<div class="cbox"><div class="head"><h2>${mode === 'new' ? 'Nova página — escolha um modelo' : 'Trocar o modelo desta página'}</h2><button class="ico" data-x>✕</button></div>${mode === 'replace' ? '<p class="muted" style="margin-bottom:10px">Os widgets atuais desta página serão substituídos.</p>' : ''}<div class="cgrid">${list.map(t => `<button class="cc" data-t="${t.id}"><div class="pv ${t.type}">${t.type === 'board' ? '<span>✏️ 🗒️</span>' : t.build().map(w => `<i style="left:${w.x}%;top:${w.y}%;width:${w.w}%;height:${w.auto === false ? w.h : 12}%"></i>`).join('')}</div><b>${t.icon} ${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  const close = () => { m.classList.add('out'); setTimeout(() => m.remove(), 200); };
  m.onclick = e => {
    if (e.target === m || e.target.dataset.x !== undefined) return close();
    const c = e.target.closest('.cc'); if (!c) return; const t = TEMPLATES.find(x => x.id === c.dataset.t);
    if (mode === 'new') {
      const n = cfg.pages.filter(p => p.name.startsWith(t.name)).length;
      const p = { id: uid(), name: n ? `${t.name} ${n + 1}` : t.name, icon: t.icon, type: t.type, widgets: t.build() };
      cfg.pages.push(p); showPage(p.id);
    } else { activePage().widgets = t.build(); showPage(cfg.page); }
    close();
  };
  addEventListener('keydown', function esc_(e) { if (e.key === 'Escape') { close(); removeEventListener('keydown', esc_); } });
}
