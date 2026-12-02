/* Datas comemorativas: temas de Natal e Páscoa (neve, Papai Noel, presentes, luzes / coelho e ovos) + aviso de feriados */
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
function easter(y) {   // Meeus/Jones/Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nthWeekday = (y, m, wd, n) => { const f = new Date(y, m, 1), off = (wd - f.getDay() + 7) % 7; return new Date(y, m, 1 + off + (n - 1) * 7); };
function holidaysOf(y) {
  const E = easter(y);
  return [
    ['🎆', 'Ano Novo', new Date(y, 0, 1)], ['🎭', 'Carnaval', addD(E, -47)], ['✝️', 'Sexta-feira Santa', addD(E, -2)], ['🐰', 'Páscoa', E], ['🇧🇷', 'Tiradentes', new Date(y, 3, 21)],
    ['👷', 'Dia do Trabalho', new Date(y, 4, 1)], ['💐', 'Dia das Mães', nthWeekday(y, 4, 0, 2)], ['⛪', 'Corpus Christi', addD(E, 60)], ['💘', 'Dia dos Namorados', new Date(y, 5, 12)],
    ['🇧🇷', 'Independência do Brasil', new Date(y, 8, 7)], ['👔', 'Dia dos Pais', nthWeekday(y, 7, 0, 2)],
    ['🧸', 'Dia das Crianças / N. S. Aparecida', new Date(y, 9, 12)], ['🎃', 'Halloween', new Date(y, 9, 31)], ['🕯️', 'Finados', new Date(y, 10, 2)], ['🇧🇷', 'Proclamação da República', new Date(y, 10, 15)],
    ['✊🏾', 'Consciência Negra', new Date(y, 10, 20)], ['🛍️', 'Black Friday', nthWeekday(y, 10, 5, 4)], ['🎄', 'Natal', new Date(y, 11, 25)], ['🥂', 'Réveillon', new Date(y, 11, 31)],
  ].map(([ic, name, date]) => ({ ic, name, date }));
}
function nextHolidays(days = 30, from = new Date()) {
  const t0 = new Date(from.getFullYear(), from.getMonth(), from.getDate()), out = [];
  for (const h of [...holidaysOf(t0.getFullYear()), ...holidaysOf(t0.getFullYear() + 1)]) { const n = Math.round((h.date - t0) / 864e5); if (n >= 0 && n <= days) out.push({ ...h, n }); }
  return out.sort((a, b) => a.n - b.n);
}
const dayWord = n => n === 0 ? 'é hoje!' : n === 1 ? 'é amanhã' : `em ${n} dias`;

/* ---------- arte ---------- */
const bow = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cx="-7" cy="0" rx="8" ry="5" fill="${c}" transform="rotate(-25 -7 0)"/><ellipse cx="7" cy="0" rx="8" ry="5" fill="${c}" transform="rotate(25 7 0)"/><circle r="3.5" fill="${c}" stroke="rgba(0,0,0,.2)" stroke-width=".8"/></g>`;
const gift = (x, y, w, h, c, r) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="6" rx="2" fill="rgba(255,255,255,.18)"/><rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="${r}"/><rect x="${x}" y="${y + h * .42}" width="${w}" height="7" fill="${r}"/>${bow(x + w / 2, y - 1, r)}</g>`;
const GIFTS = `<svg viewBox="0 0 130 110" class="sg-gifts">${gift(6, 56, 54, 50, '#2e9e5b', '#ffd166')}${gift(62, 70, 46, 36, '#d62828', '#ffd166')}${gift(24, 24, 32, 28, '#3a86ff', '#ffffff')}${gift(100, 82, 26, 24, '#a855f7', '#ffe27a')}<ellipse cx="65" cy="108" rx="62" ry="4" fill="rgba(0,0,0,.18)"/></svg>`;
const SANTA = `<svg viewBox="0 0 230 270" class="sg-santa"><defs><clipPath id="sb"><path d="M28 270C28 196 62 154 114 154S200 196 200 270Z"/></clipPath></defs>
<g class="sg-bob"><path d="M28 270C28 196 62 154 114 154S200 196 200 270Z" fill="#d62828"/><g clip-path="url(#sb)"><rect x="150" y="150" width="60" height="130" fill="rgba(0,0,0,.14)"/><rect x="28" y="214" width="180" height="18" fill="#1d1d1f"/><path d="M104 150h20v130h-20z" fill="#fff"/>${[160, 180, 200, 220, 240].map(y => `<circle cx="104" cy="${y}" r="5" fill="#fff"/><circle cx="124" cy="${y + 8}" r="5" fill="#fff"/>`).join('')}</g><rect x="98" y="210" width="32" height="26" rx="4" fill="#ffd166" stroke="#c9972f" stroke-width="2"/><rect x="106" y="217" width="16" height="12" rx="2" fill="#d62828"/>
<circle cx="114" cy="98" r="35" fill="#f8cfa8"/><circle cx="92" cy="106" r="7" fill="#f4a3a0" opacity=".55"/><circle cx="136" cy="106" r="7" fill="#f4a3a0" opacity=".55"/>
<path d="M78 98C72 124 82 160 114 164S158 124 150 98C142 114 128 114 114 116 100 114 86 114 78 98Z" fill="#fff"/>${[[86, 142], [102, 154], [124, 154], [142, 142], [114, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff"/>`).join('')}
<ellipse cx="100" cy="114" rx="17" ry="9" fill="#fff" stroke="#e4e4e4" transform="rotate(12 100 114)"/><ellipse cx="128" cy="114" rx="17" ry="9" fill="#fff" stroke="#e4e4e4" transform="rotate(-12 128 114)"/><circle cx="114" cy="108" r="7.5" fill="#f0a08a"/>
<circle cx="100" cy="94" r="3.4" fill="#1d1d1f"/><circle cx="128" cy="94" r="3.4" fill="#1d1d1f"/><path d="M92 85q8-6 16 0M120 85q8-6 16 0" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M76 80C78 32 136 12 176 50 156 44 134 52 122 80Z" fill="#d62828"/><rect x="70" y="74" width="84" height="22" rx="11" fill="#fff"/><g class="sg-pom"><circle cx="176" cy="52" r="13" fill="#fff"/></g></g>
<g class="sg-wave"><path d="M46 188C10 166 6 128 26 104L50 116C40 138 50 158 70 172Z" fill="#c12020"/><ellipse cx="36" cy="110" rx="18" ry="10" fill="#fff" transform="rotate(-25 36 110)"/><circle cx="26" cy="94" r="15" fill="#fff"/><ellipse cx="14" cy="98" rx="6" ry="10" fill="#fff" transform="rotate(-20 14 98)"/></g></svg>`;
const egg = (x, y, s, c1, c2, k) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-22C14-22 20 0 20 10A20 20 0 0 1-20 10C-20 0-14-22 0-22Z" fill="${c1}"/>${k === 0 ? `<path d="M-19 4q5-6 10 0t10 0 10 0 9-3v8q-4 4-9 0t-10 0-10 0-10 0z" fill="${c2}"/>` : k === 1 ? `<circle cx="-7" cy="-4" r="3.5" fill="${c2}"/><circle cx="7" cy="2" r="3.5" fill="${c2}"/><circle cx="-3" cy="14" r="3.5" fill="${c2}"/>` : `<rect x="-20" y="-2" width="40" height="6" fill="${c2}"/><rect x="-18" y="12" width="36" height="4" fill="${c2}"/>`}<ellipse cx="-8" cy="-10" rx="3" ry="6" fill="rgba(255,255,255,.45)" transform="rotate(20 -8 -10)"/></g>`;
const EGGS = `<svg viewBox="0 0 170 80" class="sg-gifts">${egg(24, 54, 1.1, '#ff8fab', '#fff', 0)}${egg(66, 58, 1, '#8ecae6', '#ffd166', 1)}${egg(104, 54, 1.15, '#b8e07a', '#fff', 2)}${egg(142, 58, .95, '#c9a7ff', '#ffe27a', 0)}<ellipse cx="85" cy="78" rx="80" ry="3" fill="rgba(0,0,0,.15)"/></svg>`;
const BUNNY = `<svg viewBox="0 0 230 270" class="sg-santa"><g class="sg-bob"><g class="sg-ear"><ellipse cx="82" cy="52" rx="19" ry="52" fill="#fff" transform="rotate(-10 82 52)"/><ellipse cx="82" cy="54" rx="9" ry="38" fill="#f9b4c8" transform="rotate(-10 82 54)"/></g><g class="sg-ear2"><ellipse cx="146" cy="52" rx="19" ry="52" fill="#fff" transform="rotate(14 146 52)"/><ellipse cx="146" cy="54" rx="9" ry="38" fill="#f9b4c8" transform="rotate(14 146 54)"/></g>
<ellipse cx="114" cy="226" rx="70" ry="60" fill="#fff"/><circle cx="114" cy="132" r="48" fill="#fff"/><circle cx="96" cy="124" r="5" fill="#2b2d42"/><circle cx="132" cy="124" r="5" fill="#2b2d42"/><circle cx="92" cy="140" r="9" fill="#f9b4c8" opacity=".6"/><circle cx="136" cy="140" r="9" fill="#f9b4c8" opacity=".6"/><path d="M106 138q8 8 16 0" stroke="#2b2d42" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="114" cy="134" rx="6" ry="4.5" fill="#f08aa4"/><path d="M60 134h-26M60 142h-24M168 134h26M168 142h24" stroke="#d8dde6" stroke-width="2" stroke-linecap="round"/>
<g transform="translate(44 196)"><path d="M0 6h126l-12 56H12Z" fill="#c68642"/><path d="M6 20h114M10 36h106M14 50h98" stroke="#a46a30" stroke-width="3"/><path d="M8 6C20-26 106-26 118 6" stroke="#a46a30" stroke-width="6" fill="none" stroke-linecap="round"/>${egg(34, 2, .7, '#ff8fab', '#fff', 0)}${egg(63, -4, .75, '#8ecae6', '#ffd166', 1)}${egg(92, 2, .7, '#b8e07a', '#fff', 2)}</g></g></svg>`;

/* ---------- controle ---------- */
const Season = (() => {
  let root, lightsT;
  const S = () => cfg.season;
  function which(d = new Date()) {
    const m = S().mode; if (m === 'off') return null; if (m === 'natal' || m === 'pascoa') return m;
    const y = d.getFullYear(), t = new Date(y, d.getMonth(), d.getDate()), E = easter(y);
    if (t >= new Date(y, 11, 1) && t <= new Date(y, 11, 26)) return 'natal';
    if (t >= addD(E, -14) && t <= addD(E, 1)) return 'pascoa';
    return null;
  }
  const snowOn = () => which() === 'natal' && S().snow !== false && perf().snow;
  function lights() {
    const W = innerWidth, n = Math.ceil(W / 46), cols = ['#ff4d4d', '#ffd24a', '#4ade80', '#4da3ff', '#ff4d94'];
    let bulbs = '', path = `M0 6 `; const y = x => 8 + 14 * Math.sin(x / W * Math.PI * 6) * .5 + 8 * (1 - Math.abs(Math.cos(x / W * Math.PI * 3)));
    for (let x = 0; x <= W; x += 8) path += `L${x} ${y(x).toFixed(1)}`;
    for (let i = 0; i <= n; i++) { const x = i * 46 + 10, c = cols[i % 5]; bulbs += `<g transform="translate(${x} ${y(x).toFixed(1)})"><path d="M0 0v6" stroke="#2c2c2c" stroke-width="2"/><ellipse class="sg-bulb" style="animation-delay:${(i % 5) * .35}s;--c:${c}" cx="0" cy="12" rx="5" ry="7.5" fill="${c}"/></g>`; }
    return `<svg class="sg-lights" width="${W}" height="60"><path d="${path}" fill="none" stroke="#2c2c2c" stroke-width="2"/>${bulbs}</svg>`;
  }
  function apply() {
    if (!root) { root = document.createElement('div'); root.id = 'season'; ($('#fx') || $('#shade')).after(root); addEventListener('resize', () => { if (root.dataset.s === 'natal' && S().lights !== false) apply(); }); }
    const s = which(), o = S(), sc = (o.scale ?? 100) / 100; root.dataset.s = s || ''; document.body.dataset.season = s || '';
    if (!s) { root.innerHTML = ''; if (typeof Live !== 'undefined') Live.apply(); return; }
    const natal = s === 'natal';
    root.innerHTML = (natal && o.lights !== false ? lights() : '') + (o.char !== false ? `<div class="sg-char" style="--sc:${sc}">${natal ? SANTA : BUNNY}</div>` : '') + (o.gifts !== false ? `<div class="sg-pile" style="--sc:${sc}">${natal ? GIFTS : EGGS}</div>` : '');
    if (typeof Live !== 'undefined') Live.apply();
  }
  /* aviso de feriados */
  function toast() {
    const o = S(); if (o.notify === false) return [];
    const list = nextHolidays(o.notifyDays ?? 10).filter(h => h.n <= (o.notifyDays ?? 10)).slice(0, 3);
    let box = $('#hol'); if (!box) { box = Object.assign(document.createElement('div'), { id: 'hol' }); document.body.appendChild(box); }
    list.forEach((h, i) => {
      const t = Object.assign(document.createElement('div'), { className: 'hol-t' }); t.style.animationDelay = i * 140 + 'ms';
      t.innerHTML = `<span class="hol-i">${h.ic}</span><span><b>${esc(h.name)}</b><br>${dayWord(h.n)} · ${h.date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span><button class="ico" title="Fechar">✕</button>`;
      const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
      t.querySelector('button').onclick = kill; box.appendChild(t); setTimeout(kill, 14000 + i * 1500);
    });
    return list;
  }
  function daily() { const o = S(); if (o.noted === localDay()) return; o.noted = localDay(); save(); toast(); }
  return { apply, which, snowOn, toast, daily };
})();
