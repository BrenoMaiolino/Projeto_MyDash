/* Notícias por RSS (audiovisual e do dia, com fotos de capa) */
const FEEDS_AV = 'Meio & Mensagem|https://www.meioemensagem.com.br/feed\nADNEWS|https://adnews.com.br/feed/\nB9|https://www.b9.com.br/feed/\nTela Viva|https://telaviva.com.br/feed/\nPropmark|https://propmark.com.br/feed/';
const FEEDS_DIA = 'G1|https://g1.globo.com/rss/g1/\nG1 Política|https://g1.globo.com/rss/g1/politica/\nCNN Brasil|https://www.cnnbrasil.com.br/feed/\nFolha|https://feeds.folha.uol.com.br/emcimadahora/rss091.xml\nAgência Brasil|https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml';
const STOP = new Set('para como mais com que uma uns das dos por sobre apos entre sera pode tem foi sao nos nas seu sua aos pela pelo isso este esta ainda quando depois contra desde'.split(' '));
const toks = t => new Set(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(x => x.length > 3 && !STOP.has(x)));
const match = (a, b, minN = 2, minR = 0.5) => { if (!a.size || !b.size) return false; let n = 0; for (const x of a) if (b.has(x)) n++; return n >= minN && n / Math.min(a.size, b.size) >= minR; };
const imgOf = i => {
  let u = (i.getElementsByTagName('media:content')[0] || i.getElementsByTagName('media:thumbnail')[0])?.getAttribute('url');
  if (!u) { const en = i.querySelector('enclosure'); if (en && /image/.test(en.getAttribute('type') || 'image')) u = en.getAttribute('url'); }
  if (!u) { const m = ((i.getElementsByTagName('content:encoded')[0] || i.querySelector('description'))?.textContent || '').match(/<img[^>]+src=["']([^"']+)/i); u = m && m[1]; }
  return u && /^https?:/.test(u) ? u : null;
};
async function fetchFeed(name, url, force) {
  const cache = await store.get('feedcache2', {});
  if (!force && cache[url] && Date.now() - cache[url].t < 15 * 60e3) return cache[url].items;
  const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'text/xml');
  const items = [...doc.querySelectorAll('item, entry')].slice(0, 80).map((i, rank) => ({
    src: name || new URL(url).hostname.replace('www.', ''), rank, title: i.querySelector('title')?.textContent.trim(), img: imgOf(i),
    link: i.querySelector('link[href]')?.getAttribute('href') || i.querySelector('link')?.textContent.trim(),
    date: new Date(i.querySelector('pubDate, published, updated')?.textContent || 0).getTime(),
  }));
  cache[url] = { t: Date.now(), items }; store.set('feedcache2', cache); return items;
}
async function getNews(o, force) {
  const lines = o.feeds.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.includes('|') ? l.split('|') : ['', l]);
  const res = await Promise.allSettled(lines.map(([n, u]) => fetchFeed(n.trim(), u.trim(), force)));
  const lim = Date.now() - o.hours * 36e5, groups = res.filter(r => r.status === 'fulfilled').map(r => {
    const fresh = r.value.filter(i => i.title && i.link && i.date >= lim);
    return (fresh.length >= 3 ? fresh : r.value.filter(i => i.title && i.link).slice(0, 3));
  });
  const sigRes = o.signal ? await fetchFeed('', o.signal.trim(), force).catch(() => []) : [];
  const sig = sigRes.map(x => toks((x.title || '').replace(/ - [^-]+$/, '')));
  let items = groups.flat().map(i => ({ ...i, tk: toks(i.title) }));
  items.forEach(i => {
    i.cross = new Set(items.filter(j => j.src !== i.src && match(i.tk, j.tk)).map(j => j.src)).size;
    const si = sig.findIndex(t => match(i.tk, t)); i.sig = si < 0 ? 0 : 1 - (si / Math.max(sig.length, 1)) * 0.5;
    const ageH = Math.max(0, (Date.now() - i.date) / 36e5);
    i.score = 0.45 * (1 - Math.min(i.rank, 20) / 20) + 0.25 * Math.exp(-ageH / 10) + 0.6 * Math.min(1, i.cross / 2) + i.sig + (i.img ? 0.03 : 0);
  });
  items.sort(o.order === 'recentes' ? (a, c) => c.date - a.date : (a, c) => c.score - a.score);
  const kept = []; for (const i of items) if (!kept.some(k => k.title.toLowerCase().slice(0, 40) === i.title.toLowerCase().slice(0, 40) || match(i.tk, k.tk, 3, 0.75))) kept.push(i);
  items = kept.slice(0, o.count);
  return items;
}
async function renderNews(self, b, w, force) {
  const o = w.opts;
  b.innerHTML = `<div class="head"><h2>${esc(o.title)}</h2><button class="ico" title="Atualizar">↻</button></div><div class="nw"><div class="muted">Carregando…</div></div>`;
  $('.ico', b).onclick = () => renderNews(self, b, w, true);
  const items = await getNews(o, force);
  const age = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? `${Math.max(m, 1)} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
  const li = (i, big, k) => `<a class="ni ${big ? 'big' : ''}" style="--k:${k}" href="${esc(i.link)}">${o.images && i.img ? `<img src="${esc(i.img)}" loading="lazy" alt="">` : ''}<div class="nt"><small>${i.sig || i.cross >= 2 ? '🔥 ' : ''}${esc(i.src)} · ${age(i.date)}</small><span>${esc(i.title)}</span></div></a>`;
  $('.nw', b).innerHTML = items.length ? items.map((i, k) => li(i, k === 0 && o.images && i.img, k)).join('') : '<div class="muted">Sem notícias (verifique a internet ou as fontes).</div>';
  $$('img', b).forEach(im => im.onerror = () => im.remove());
}
const newsFields = [{ k: 'title', label: 'Título', type: 'text' }, { k: 'count', label: 'Quantidade', type: 'number', min: 3, max: 30 }, { k: 'hours', label: 'Só das últimas (horas)', type: 'number', min: 1, max: 168 },
  { k: 'order', label: 'Ordem', type: 'select', options: [['relevantes', 'Mais relevantes do momento'], ['recentes', 'Mais recentes']] }, { k: 'images', label: 'Mostrar fotos de capa', type: 'checkbox' },
  { k: 'signal', label: 'Termômetro de relevância (RSS do Google Notícias; vazio = desligado)', type: 'text' },
  { k: 'feeds', label: 'Fontes RSS (uma por linha: Nome|URL)', type: 'textarea' }];
T('news', 'Notícias do audiovisual (Brasil)', {
  box: { x: 76, y: 52, w: 23, h: 44 }, card: true, auto: false, opts: { title: 'Audiovisual & publicidade BR', count: 8, hours: 24, order: 'relevantes', images: true, feeds: FEEDS_AV, signal: 'https://news.google.com/rss/search?q=audiovisual+OR+cinema+OR+publicidade+OR+televis%C3%A3o+when:1d&hl=pt-BR&gl=BR&ceid=BR:pt-419' },
  fields: newsFields, render(b, w) { renderNews(this, b, w); },
});
T('newsdia', 'Notícias do dia (Brasil)', {
  box: { x: 76, y: 3, w: 23, h: 46 }, card: true, auto: false, opts: { title: 'Notícias do dia · Brasil', count: 8, hours: 12, order: 'relevantes', images: true, feeds: FEEDS_DIA, signal: 'https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419' },
  fields: newsFields, render(b, w) { renderNews(this, b, w); },
});
