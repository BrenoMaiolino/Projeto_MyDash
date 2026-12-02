/* Alertas de tempo: (1) tempestade/vento/chuva forte nas próximas horas, calculado com a previsão do Open-Meteo;
   (2) avisos oficiais do INMET/Defesa Civil para a sua cidade ou estado (precisa da permissão opcional do botão "Autorizar" em Geral).
   Mostra uma notificação por 5 s ao abrir a aba e quando surge um alerta novo. Atualiza a cada 4 min com a aba visível. Nada seu é enviado além das coordenadas da cidade. */
const Alerts = (() => {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const sevRank = s => /grande|extremo|severo/i.test(s) ? 3 : /perigo(?! pot)/i.test(s) ? 2 : 1;
  let list = [], last = 0;
  const loc = () => { const w = cfg.widgets.find(x => x.type === 'weather') || cfg.widgets.find(x => x.type === 'sunarc'), o = w?.opts || {}; return { lat: o.lat ?? -23.55, lon: o.lon ?? -46.63, city: o.city || '' }; };
  async function storm(l) {
    const out = [];
    try {
      const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l.lat}&longitude=${l.lon}&hourly=weather_code,wind_gusts_10m,precipitation&forecast_hours=6&timezone=auto`)).json(), h = j.hourly || {}, T = h.time || [];
      const at = (arr, f) => { for (let i = 0; i < T.length; i++) if (f(arr[i])) return i; return -1; }, when = i => i <= 0 ? 'agora' : `em cerca de ${i} h`;
      let i = at(h.weather_code || [], c => c >= 95); if (i >= 0) out.push({ id: 'st-storm', sev: 3, src: 'Previsão', title: 'Tempestade com raios', text: `Trovoadas previstas ${when(i)}. Evite áreas abertas e fique longe de árvores e fios.` });
      i = at(h.wind_gusts_10m || [], g => g >= 60); if (i >= 0) out.push({ id: 'st-wind', sev: h.wind_gusts_10m[i] >= 80 ? 3 : 2, src: 'Previsão', title: `Rajadas de vento de ${Math.round(h.wind_gusts_10m[i])} km/h`, text: `Ventos fortes ${when(i)}. Cuidado com queda de galhos e objetos soltos.` });
      i = at(h.precipitation || [], p => p >= 10); if (i >= 0) out.push({ id: 'st-rain', sev: h.precipitation[i] >= 20 ? 3 : 2, src: 'Previsão', title: `Chuva forte (${Math.round(h.precipitation[i])} mm/h)`, text: `Chuva intensa ${when(i)}. Risco de alagamentos.` });
    } catch { }
    return out;
  }
  async function inmet(l) {
    const out = [];
    try {
      const j = await (await fetch('https://apiprevmet3.inmet.gov.br/avisos/ativos')).json(), arr = [...(j.hoje || []), ...(j.futuro || [])], city = norm(l.city), uf = (cfg.alert.uf || '').trim().toUpperCase();
      for (const a of arr) {
        const blob = norm(JSON.stringify(a)), mine = (city && blob.includes(city)) || (uf && new RegExp('\\b' + uf.toLowerCase() + '\\b').test(norm(a.estados || a.uf || a.estado || '')));
        if (!mine) continue;
        const sev = a.severidade || a.aviso_severidade || '';
        out.push({ id: 'in-' + (a.id || a.id_aviso || blob.length), sev: sevRank(sev), src: 'INMET / Defesa Civil', title: (a.descricao || a.titulo || a.evento || 'Aviso meteorológico') + (sev ? ' — ' + sev : ''), text: [a.riscos && [].concat(a.riscos).join(' '), a.instrucoes && [].concat(a.instrucoes).join(' '), a.inicio && 'Início: ' + a.inicio, a.fim && 'Fim: ' + a.fim].filter(Boolean).join(' · ') });
      }
    } catch { }
    return out;
  }
  let toast, hideT;
  function show() {   // notificação: aparece 5 s e some
    if (!list.length) return;
    if (!toast) { toast = document.createElement('div'); toast.id = 'alerttoast'; document.body.append(toast); }
    const cut = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
    toast.innerHTML = list.slice(0, 2).map(a => `<div class="al sev${a.sev}"><b>⚠ ${esc(cut(a.title, 60))}</b><p>${esc(cut(a.text, 110))}</p><small>${esc(a.src)}</small></div>`).join('') + (list.length > 2 ? `<small>+ ${list.length - 2} alerta(s)</small>` : '');
    toast.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => toast.classList.remove('on'), 5000);
  }
  async function check(force) {
    if (!cfg?.alert?.on || NET.offline) { list = []; return; }
    if (!force && Date.now() - last < 24e4) return; last = Date.now();
    const l = loc(); list = (await Promise.all([storm(l), inmet(l)])).flat().sort((a, b) => b.sev - a.sev);
    let seen = []; try { seen = JSON.parse(localStorage.getItem('alert_seen')) || []; } catch { }
    const fresh = list.some(a => !seen.includes(a.id)); try { localStorage.setItem('alert_seen', JSON.stringify(list.map(a => a.id))); } catch { }
    if (fresh || force) show();   // ao abrir a aba e quando surge alerta novo
  }
  setInterval(() => { if (!document.hidden && cfg) check(); }, 60e3);
  return { check };
})();
