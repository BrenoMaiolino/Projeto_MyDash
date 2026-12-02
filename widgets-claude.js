/* Resumo do Claude: briefing automático (sem conversa) usando a API da Anthropic */
const md = t => esc(t).replace(/```(\w*)\n?([\s\S]*?)```/g, '<pre>$2</pre>').replace(/`([^`\n]+)`/g, '<code>$1</code>')
  .replace(/^#{1,3} (.*)$/gm, '<b>$1</b>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^[-*] /gm, '• ').replace(/\n/g, '<br>');

/* ---- uso de tokens (somado de cada resposta da API) ---- */
let usageLog = [], rateLimit = null;
const loadUsage = async () => { usageLog = await store.get('claudeUsage', []); rateLimit = await store.get('claudeRL', null); };
async function recordUsage(u, r) {
  const cut = Date.now() - 35 * 864e5;
  usageLog = [...usageLog.filter(x => x.t > cut), { t: Date.now(), i: u?.input_tokens || 0, o: u?.output_tokens || 0 }];
  const h = n => r.headers.get('anthropic-ratelimit-' + n);
  if (h('tokens-limit')) rateLimit = { limit: +h('tokens-limit'), left: +h('tokens-remaining') };
  await store.set('claudeUsage', usageLog); await store.set('claudeRL', rateLimit);
}
const sumSince = ms => usageLog.filter(x => x.t > Date.now() - ms).reduce((a, x) => ({ i: a.i + x.i, o: a.o + x.o }), { i: 0, o: 0 });
const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n);

async function claudeAsk({ system, user, model, max = 1000 }) {
  const key = await store.get('claudeKey', '');
  if (!key) throw new Error('Cole sua chave da API primeiro.');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model, max_tokens: max, system, messages: [{ role: 'user', content: user }] }),
  });
  const j = await r.json(); if (j.error) throw new Error(j.error.message);
  await recordUsage(j.usage, r);
  return j.content.map(c => c.text || '').join('');
}
function drawUsage(el, w) {
  if (!el) return; const o = w.opts, h5 = sumSince(5 * 36e5), wk = sumSince(7 * 864e5), day = sumSince(Date.now() - new Date().setHours(0, 0, 0, 0)), tot = usageLog.reduce((a, x) => ({ i: a.i + x.i, o: a.o + x.o }), { i: 0, o: 0 });
  const row = (label, u, lim) => { const n = u.i + u.o, p = lim ? Math.min(100, n / lim * 100) : 0; return `<div class="us-r"><span>${label}</span><b>${fmtN(n)} / ${fmtN(lim)} · ${Math.round(p)}%</b></div><div class="us-b"><i class="${p > 90 ? 'hot' : p > 75 ? 'warn' : ''}" style="width:${p}%"></i></div>`; };
  el.innerHTML = `<div class="sh"><span>Uso de tokens</span><a href="https://claude.ai/settings/usage" title="Uso real da assinatura do Claude.ai">assinatura ↗</a></div>${row('Últimas 5 h', h5, o.limit5h)}${row('Semana (7 dias)', wk, o.limitWeek)}
    <div class="muted us-s">Hoje ${fmtN(day.i + day.o)} (↑${fmtN(day.i)} ↓${fmtN(day.o)}) · Total ${fmtN(tot.i + tot.o)}${rateLimit ? ` · API livre ${fmtN(rateLimit.left)}/${fmtN(rateLimit.limit)} por min` : ''}</div>`;
}
chrome.storage.onChanged?.addListener(c => { if (c.claudeUsage) { usageLog = c.claudeUsage.newValue || []; cfg?.widgets.filter(w => w.type === 'brief' && els[w.id]).forEach(w => drawUsage($('.us', els[w.id]), w)); } });

/* Junta o que o Claude precisa ler: notícias dos widgets na tela + tarefas, projetos e notas */
async function briefInput(o) {
  const out = [`Agora: ${new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}`];
  if (o.news) {
    for (const w of allWidgets().filter(x => x.type === 'news' || x.type === 'newsdia')) {
      const items = await getNews({ ...w.opts, count: 10 }).catch(() => []);
      if (items.length) out.push(`## ${w.opts.title}\n` + items.map(i => `- [${i.src}] ${i.title}`).join('\n'));
    }
  }
  if (o.work) allWidgets().forEach(w => {
    if (w.type === 'tasks') out.push('## Tarefas\n' + (w.data.items.map(t => `- ${t.done ? '[feita]' : '[pendente]'} ${t.text}`).join('\n') || '- nenhuma'));
    if (w.type === 'kanban') out.push('## Projetos (kanban)\n' + w.data.cols.map(c => `- ${c.n}: ${c.cards.map(k => k.t).join(', ') || '—'}`).join('\n'));
    if (w.type === 'brief' && w.data.projects?.length) out.push('## Projetos em andamento (% concluído)\n' + w.data.projects.map(p => `- ${p.name}: ${p.pct}%`).join('\n'));
    if (w.type === 'notes' && w.data.text) out.push('## Notas\n' + w.data.text.slice(0, 1500));
  });
  return out.join('\n\n');
}

const BRIEF_PROMPT = 'Faça um briefing curto para o meu dia, em português do Brasil, com tópicos objetivos:\n1) O que aconteceu de mais importante hoje no Brasil (3 a 5 tópicos).\n2) Novidades do audiovisual e da publicidade (2 a 4 tópicos).\n3) O que eu devo priorizar hoje com base nas minhas tarefas e projetos.\nNão invente fatos além do que está listado; se algo não estiver claro pelos títulos, diga apenas o que dá para afirmar.';
T('brief', 'Resumo do Claude (briefing)', {
  box: { x: 1.5, y: 36, w: 24, h: 60 }, card: true, auto: false,
  opts: { title: 'Claude · uso, projetos e resumo', model: 'claude-haiku-5-5', auto: 'daily', news: true, work: true, prompt: BRIEF_PROMPT, confirm: true, showUsage: true, showProjects: true, showSummary: true, limit5h: 200000, limitWeek: 1000000 },
  data: { text: '', t: 0, lock: 0, projects: [] },
  fields: [
    { k: 'title', label: 'Título', type: 'text' },
    { k: 'showUsage', label: 'Mostrar uso de tokens', type: 'checkbox' }, { k: 'limit5h', label: 'Meta de tokens em 5 h (para a barra de %)', type: 'number', min: 1000, max: 100000000 }, { k: 'limitWeek', label: 'Meta de tokens na semana', type: 'number', min: 1000, max: 1000000000 },
    { k: 'showProjects', label: 'Mostrar projetos com %', type: 'checkbox' }, { k: 'showSummary', label: 'Mostrar resumo do dia', type: 'checkbox' },
    { k: 'auto', label: 'Gerar resumo', type: 'select', options: [['daily', 'Sozinho, 1x por dia (ao abrir a primeira aba)'], ['hourly', 'Sozinho, a cada hora'], ['manual', 'Só quando eu clicar em ↻']] },
    { k: 'confirm', label: 'Pedir minha autorização antes de gastar créditos (resumo automático)', type: 'checkbox' },
    { k: 'news', label: 'Incluir as notícias que estão no painel', type: 'checkbox' },
    { k: 'work', label: 'Incluir minhas tarefas, projetos e notas', type: 'checkbox' },
    { k: 'prompt', label: 'O que pedir ao Claude', type: 'textarea' },
    { k: 'model', label: 'Modelo', type: 'text' },
  ],
  async render(b, w) {
    const o = w.opts, d = w.data, key = await store.get('claudeKey', '');
    if (!key) {
      b.innerHTML = `<h2>${esc(o.title)}</h2><p class="muted" style="margin-bottom:8px">Cole sua chave da API Anthropic (console.anthropic.com → API Keys). Fica só neste Chrome e não entra no backup.</p><form class="row2"><input type="password" placeholder="sk-ant-…"><button class="ico">✓</button></form>`;
      $('form', b).onsubmit = async e => { e.preventDefault(); const v = $('input', b).value.trim(); if (v) { await store.set('claudeKey', v); this.render(b, w); } };
      return;
    }
    await loadUsage();
    b.innerHTML = `<div class="head"><h2>${esc(o.title)}</h2><span><button class="ico" data-a="go" title="Gerar resumo agora" ${o.showSummary ? '' : 'hidden'}>↻</button> <button class="ico" data-a="key" title="Trocar chave">🔑</button></span></div>
      <div class="us" ${o.showUsage ? '' : 'hidden'}></div>
      <div class="cp" ${o.showProjects ? '' : 'hidden'}><div class="sh"><span>Projetos em andamento</span></div><div class="pjs"></div><form class="row2"><input placeholder="+ novo projeto (Enter)" autocomplete="off"></form></div>
      <div ${o.showSummary ? '' : 'hidden'}><div class="sh"><span>Resumo do dia</span></div><div class="bf"></div><div class="muted bt"></div></div>`;
    drawUsage($('.us', b), w);
    const pj = $('.pjs', b);
    const drawP = () => {
      pj.innerHTML = d.projects.map((p, i) => `<div class="pj"><div class="pj-h"><span data-n="${i}" title="Duplo clique para renomear">${p.pct >= 100 ? '✅ ' : ''}${esc(p.name)}</span><b>${p.pct}%</b><button class="x" data-d="${i}">✕</button></div><input type="range" class="pj-r" min="0" max="100" step="1" value="${p.pct}" data-i="${i}" style="--p:${p.pct}%"></div>`).join('') || '<div class="muted">Adicione os vídeos/projetos que está fazendo e arraste a barra para atualizar a %.</div>';
    };
    pj.oninput = e => { const r = e.target; if (r.dataset.i === undefined) return; const p = d.projects[r.dataset.i]; p.pct = +r.value; r.style.setProperty('--p', p.pct + '%'); r.closest('.pj').querySelector('b').textContent = p.pct + '%'; save(); };
    pj.onchange = drawP;
    pj.onclick = e => { if (e.target.dataset.d !== undefined) { d.projects.splice(e.target.dataset.d, 1); save(); drawP(); } };
    pj.ondblclick = e => { const i = e.target.dataset.n; if (i === undefined) return; const n = prompt('Nome do projeto:', d.projects[i].name); if (n?.trim()) { d.projects[i].name = n.trim(); save(); drawP(); } };
    $('.cp form', b).onsubmit = e => { e.preventDefault(); const inp = $('input', e.target), v = inp.value.trim(); if (!v) return; d.projects.push({ name: v, pct: 0 }); inp.value = ''; save(); drawP(); };
    drawP();
    const box = $('.bf', b), foot = $('.bt', b);
    const show = () => {
      box.innerHTML = d.text ? md(d.text) : '<span class="muted">Nenhum resumo ainda. Clique em ↻ para gerar.</span>';
      foot.textContent = d.t ? `Gerado ${new Date(d.t).toLocaleString('pt-BR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : '';
    };
    const gen = async () => {
      if (Date.now() - d.lock < 60e3) return;   // evita gerar duas vezes (outra aba)
      d.lock = Date.now(); box.innerHTML = '<span class="muted shimmer">Claude está resumindo o seu dia…</span>';
      try { d.text = await claudeAsk({ system: 'Você é o assistente pessoal do usuário. Seja direto, claro e prático. Use tópicos curtos.', user: o.prompt + '\n\n' + await briefInput(o), model: o.model }); d.t = Date.now(); }
      catch (err) { box.innerHTML = `⚠️ ${esc(err.message)}`; d.lock = 0; return; }
      d.lock = 0; save(); show(); drawUsage($('.us', b), w);
    };
    b.onclick = async e => { const a = e.target.dataset.a; if (a === 'go') gen(); if (a === 'key') { await store.set('claudeKey', ''); this.render(b, w); } };
    show();
    const stale = !d.t || (o.auto === 'daily' && new Date(d.t).toDateString() !== new Date().toDateString()) || (o.auto === 'hourly' && Date.now() - d.t > 36e5);
    if (o.showSummary && o.auto !== 'manual' && stale) {
      if (o.confirm) box.innerHTML = '<span class="muted">Há um resumo novo para gerar. Isso usa créditos da sua API.</span><br><button class="btn" data-a="go" style="margin-top:8px">Autorizar e gerar</button>';
      else setTimeout(gen, 1500);   // espera as notícias carregarem
    }
  },
  tick(b, w) { if (Math.floor(Date.now() / 1000) % 30 === 0) drawUsage($('.us', b), w); },
});
