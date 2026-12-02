/* Popup diário de bom dia: monta o resumo localmente (sem gastar créditos).
   O resumo curto com Claude só roda se você clicar no botão. */
const localDay = () => new Date().toLocaleDateString('sv');
const FRASES = ['Domingo é dia de recarregar — mas uma espiadinha no painel não faz mal. 😄', 'Segunda-feira: um passo de cada vez e a semana flui.', 'Terça com foco: o que sai hoje do papel?', 'Meio de semana — o ritmo já é seu.', 'Quinta: reta final, bora fechar as entregas.', 'Sexta! Fecha o que dá e deixa o fim de semana leve.', 'Sábado criativo: boas ideias aparecem quando a mente descansa.'];

async function maybeGoodMorning(force) {
  const d = cfg.daily; if (!force && (!d.on || d.last === localDay())) return;
  d.last = localDay(); save(); showGoodMorning();
}

async function showGoodMorning() {
  document.querySelector('#gm')?.remove();
  const aw = allWidgets(), h = new Date().getHours(), hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const name = aw.find(w => w.type === 'greeting')?.opts.name || '';
  const projects = aw.filter(w => w.type === 'brief').flatMap(w => w.data.projects || []);
  const brief = aw.find(w => w.type === 'brief'), lim5 = brief?.opts.limit5h || 200000, limW = brief?.opts.limitWeek || 1000000;
  const tasks = aw.filter(w => w.type === 'tasks').flatMap(w => w.data.items || []).filter(t => !t.done);
  const prazos = aw.filter(w => w.type === 'countdown' && w.opts.date).map(w => ({ n: w.opts.label, d: Math.ceil((new Date(w.opts.date + 'T23:59:59') - new Date()) / 864e5) })).filter(p => p.d >= 0).sort((a, b) => a.d - b.d);
  await loadUsage();
  const h5 = sumSince(5 * 36e5), wk = sumSince(7 * 864e5), pct = (u, l) => Math.min(100, Math.round((u.i + u.o) / l * 100));
  const avg = projects.length ? Math.round(projects.reduce((a, p) => a + p.pct, 0) / projects.length) : 0;
  const bar = (p, cls = '') => `<div class="us-b"><i class="${cls || (p > 90 ? 'hot' : p > 75 ? 'warn' : '')}" style="width:${p}%"></i></div>`;

  const m = Object.assign(document.createElement('div'), { id: 'gm' });
  m.innerHTML = `<div class="gm-card"><button class="ico gm-x" data-x title="Fechar (Esc)">✕</button>
    <div class="gm-h"><div class="gm-e">${h < 12 ? '☀️' : h < 18 ? '🌤️' : '🌙'}</div><h1>${hi}, ${esc(name)}!</h1><p>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}<br>${FRASES[new Date().getDay()]}${(() => { const hs = typeof nextHolidays === 'function' ? nextHolidays(cfg.season?.notifyDays ?? 10).slice(0, 2) : []; return hs.length && cfg.season?.notify !== false ? '<br>' + hs.map(x => `${x.ic} ${esc(x.name)} ${dayWord(x.n)}`).join(' · ') : ''; })()}</p></div>
    <div class="gm-s" style="--k:1"><h3>🎬 Projetos${projects.length ? ` · média ${avg}%` : ''}</h3>${projects.map(p => `<div class="gm-r"><span>${p.pct >= 100 ? '✅ ' : ''}${esc(p.name)}</span><b>${p.pct}%</b></div>${bar(p.pct, 'ok')}`).join('') || '<p class="muted">Sem projetos ainda — adicione no widget do Claude.</p>'}</div>
    <div class="gm-s" style="--k:2"><h3>✅ Hoje</h3>${tasks.length ? `<p>${tasks.length} tarefa${tasks.length > 1 ? 's' : ''} pendente${tasks.length > 1 ? 's' : ''}:</p><ul>${tasks.slice(0, 4).map(t => `<li>${esc(t.text)}</li>`).join('')}</ul>` : '<p class="muted">Nenhuma tarefa pendente. 🎉</p>'}${prazos.slice(0, 2).map(p => `<p>⏳ ${esc(p.n)}: <b>${p.d === 0 ? 'hoje!' : p.d + ' dia' + (p.d > 1 ? 's' : '')}</b></p>`).join('')}</div>
    <div class="gm-s" style="--k:3"><h3>🔋 Consumo do Claude</h3><div class="gm-r"><span>Últimas 5 h</span><b>${fmtN(h5.i + h5.o)} · ${pct(h5, lim5)}%</b></div>${bar(pct(h5, lim5))}<div class="gm-r"><span>Semana</span><b>${fmtN(wk.i + wk.o)} · ${pct(wk, limW)}%</b></div>${bar(pct(wk, limW))}</div>
    <div class="gm-s gm-n" style="--k:4" ${cfg.daily.news ? '' : 'hidden'}><h3>📰 Notícias relevantes até agora</h3><div class="gm-nw muted">Carregando…</div></div>
    <div class="gm-s gm-ai" style="--k:5"><button class="btn" data-ai>✨ Resumo curto com Claude</button> <span class="muted">usa ~600 tokens (centavos) — só roda se você clicar</span><div class="gm-t"></div></div>
    <button class="btn gm-ok" data-x>Bom trabalho! 🚀</button></div>`;
  document.body.appendChild(m);
  const onKey = e => { if (e.key === 'Escape') close(); };
  const close = () => { m.classList.add('out'); setTimeout(() => m.remove(), 250); removeEventListener('keydown', onKey); };
  addEventListener('keydown', onKey);
  let heads = [];
  m.onclick = async e => {
    if (e.target === m || e.target.closest('[data-x]')) return close();
    if (!e.target.closest('[data-ai]')) return;
    const out = $('.gm-t', m), btn = e.target.closest('[data-ai]'); btn.disabled = true; out.textContent = 'Claude está escrevendo…';
    try {
      const user = `Escreva um bom dia curto e animado (no máximo 3 frases) para o usuário. Projetos: ${projects.map(p => `${p.name} ${p.pct}%`).join('; ') || 'nenhum'}. Tarefas pendentes: ${tasks.length}. Principais notícias: ${heads.slice(0, 4).join(' | ') || 'indisponíveis'}. Não invente fatos.`;
      out.textContent = await claudeAsk({ system: 'Você é um assistente simpático. Responda em português do Brasil, curto.', user, model: brief?.opts.model || 'claude-haiku-5-5', max: 200 });
    } catch (err) { out.textContent = '⚠️ ' + err.message; btn.disabled = false; }
  };
  if (cfg.daily.news) {
    const get = (type, n) => { const w = aw.find(x => x.type === type); return getNews({ ...TYPES[type].opts, ...(w?.opts || {}), count: n, hours: 24, order: 'relevantes' }).catch(() => []); };
    const [dia, av] = await Promise.all([get('newsdia', 4), get('news', 2)]);
    heads = [...dia, ...av].map(i => i.title);
    const li = i => `<a class="gm-i" href="${esc(i.link)}">${i.img ? `<img src="${esc(i.img)}" alt="">` : ''}<span><small>${i.sig || i.cross >= 2 ? '🔥 ' : ''}${esc(i.src)}</small>${esc(i.title)}</span></a>`;
    const box = $('.gm-nw', m); box.className = 'gm-nw';
    box.innerHTML = (dia.map(li).join('') + (av.length ? '<div class="gm-sub">Audiovisual</div>' + av.map(li).join('') : '')) || '<span class="muted">Sem notícias agora.</span>';
    $$('img', box).forEach(im => im.onerror = () => im.remove());
  }
}
