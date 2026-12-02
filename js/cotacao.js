/* MyDash — cotação do dólar e do euro (AwesomeAPI, sem chave). Atualiza a cada 15 min; mostra o último valor se ficar sem internet. */
const COT = { USD: ['🇺🇸', 'Dólar'], EUR: ['🇪🇺', 'Euro'], GBP: ['🇬🇧', 'Libra'], BTC: ['₿', 'Bitcoin'] };
const brl = (v, big) => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: big ? 0 : 2, maximumFractionDigits: big ? 0 : 2 });
T('cotacao', 'Cotação (dólar e euro)', {
  box: { x: 4, y: 40, w: 17 }, card: true, auto: true, opts: { title: 'Câmbio · BRL', USD: true, EUR: true, GBP: false, BTC: false }, data: { t: 0, rows: {} },
  fields: [{ k: 'title', label: 'Título (vazio = sem)', type: 'text' }, { k: 'USD', label: 'Dólar (USD)', type: 'checkbox' }, { k: 'EUR', label: 'Euro (EUR)', type: 'checkbox' }, { k: 'GBP', label: 'Libra (GBP)', type: 'checkbox' }, { k: 'BTC', label: 'Bitcoin (BTC)', type: 'checkbox' }],
  render(b, w) {
    b.classList.add('cot'); this.paint(b, w); this.refresh(b, w);
  },
  paint(b, w) {
    const o = w.opts, d = w.data, ks = Object.keys(COT).filter(k => o[k]);
    const hm = d.t ? new Date(d.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    b.innerHTML = `${o.title ? `<h2>${esc(o.title)}</h2>` : ''}<div class="cot-l">${ks.map(k => {
      const r = d.rows?.[k]; const up = r && r.pct >= 0;
      return `<div class="cot-r"><span class="cot-f">${COT[k][0]}</span><span class="cot-n">${COT[k][1]}</span><b class="cot-v">${r ? brl(r.bid, k === 'BTC') : '…'}</b><small class="cot-p ${r ? (up ? 'up' : 'dn') : ''}">${r ? (up ? '▲' : '▼') + ' ' + Math.abs(r.pct).toFixed(2).replace('.', ',') + '%' : ''}</small></div>`;
    }).join('') || '<div class="muted">Escolha uma moeda em ⚙.</div>'}</div><div class="cot-t muted">${d.err ? 'sem conexão · ' : ''}${hm ? 'atualizado ' + hm : ''}</div>`;
  },
  async refresh(b, w) {
    const d = w.data, ks = Object.keys(COT).filter(k => w.opts[k]); if (!ks.length || d.busy) return;
    if (d.t && Date.now() - d.t < 15 * 60e3 && ks.every(k => d.rows?.[k])) return;
    d.busy = 1;
    try {
      const j = await (await fetch('https://economia.awesomeapi.com.br/last/' + ks.map(k => k + '-BRL').join(','))).json();
      d.rows = d.rows || {}; ks.forEach(k => { const r = j[k + 'BRL']; if (r) d.rows[k] = { bid: +r.bid, pct: +r.pctChange }; });
      d.t = Date.now(); d.err = 0; save();
    } catch { d.err = 1; d.t = d.t || 0; if (d.t) d.t = d.t; else d.t = 0; }
    d.busy = 0; if (b.isConnected) this.paint(b, w);
  },
  tick(b, w) { const d = w.data; if (b.isConnected && !d.busy && (!d.t || Date.now() - d.t > 15 * 60e3) && Date.now() - (d.try || 0) > 60e3) { d.try = Date.now(); this.refresh(b, w); } },
});

/* ---- Cartão quadrado estilo Apple: uma moeda por cartão (adicione um para o dólar e outro para o euro) ---- */
T('cambio', 'Dólar / Euro (cartão quadrado Apple)', {
  square: true, box: { x: 4, y: 60, w: 9 }, card: true, auto: true, bgOpacity: 55, opts: { moeda: 'USD', rounded: true }, data: { t: 0, v: null, pct: 0 },
  fields: [{ k: 'moeda', label: 'Moeda', type: 'select', options: Object.entries(COT).map(([k, v]) => [k, v[1] + ' (' + k + ')']) }],
  render(b, w) { b.classList.add('cambb'); this.paint(b, w); this.refresh(b, w); },
  paint(b, w) {
    const d = w.data, m = w.opts.moeda, up = d.pct >= 0, hm = d.t ? new Date(d.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    b.dataset.m = m; b.classList.toggle('up', up);
    b.innerHTML = `<div class="cb-h"><span class="cb-f">${COT[m][0]}</span><span class="cb-n">${COT[m][1]}</span></div><div class="cb-v">${d.v != null ? brl(d.v, m === 'BTC').replace('R$ ', '<small>R$</small>') : '…'}</div><div class="cb-p ${up ? 'up' : 'dn'}">${d.v != null ? (up ? '▲' : '▼') + ' ' + Math.abs(d.pct).toFixed(2).replace('.', ',') + '%' : ''}</div><div class="cb-t">${d.err ? 'offline' : hm}</div>`;
  },
  async refresh(b, w) {
    const d = w.data, m = w.opts.moeda; if (d.busy || d.m === m && d.t && Date.now() - d.t < 15 * 60e3) return;
    d.busy = 1;
    try { const j = await (await fetch(`https://economia.awesomeapi.com.br/last/${m}-BRL`)).json(), r = j[m + 'BRL']; d.v = +r.bid; d.pct = +r.pctChange; d.m = m; d.t = Date.now(); d.err = 0; save(); } catch { d.err = 1; }
    d.busy = 0; if (b.isConnected) this.paint(b, w);
  },
  tick(b, w) { const d = w.data; if (b.isConnected && !d.busy && (d.m !== w.opts.moeda || !d.t || Date.now() - d.t > 15 * 60e3) && Date.now() - (d.try || 0) > 60e3) { d.try = Date.now(); this.refresh(b, w); } },
});
