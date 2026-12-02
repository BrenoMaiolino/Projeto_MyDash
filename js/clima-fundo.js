/* Wallpaper vivo: efeitos de clima em canvas por cima da foto (chuva com gotas no vidro, tempestade com raios, sol forte, neve) */
const LIVE_MODES = [['auto', 'Automático (segue o clima real)'], ['off', 'Desligado'], ['drizzle', 'Garoa'], ['rain', 'Chuva'], ['storm', 'Tempestade com raios'], ['sun', 'Sol forte'], ['cloud', 'Nublado'], ['fog', 'Neblina'], ['night', 'Noite estrelada'], ['wind', 'Ventania com folhas'], ['hail', 'Granizo']];
const Live = (() => {
  let cardsOn = false, cardList = [], cardT = 0; const cardState = new WeakMap();
  let drawT = 0, cv, g, cv2, g2, W = 0, H = 0, raf = 0, mode = 'off', wx = null, last = 0, t = 0, drops = [], streaks = [], flakes = [], bolt = null, flash = 0, nextBolt = 0, dust = [], clouds = [], cloudSpr = null, stars = [], gusts = [], shoot = null;
  const R = (a, b) => a + Math.random() * (b - a), dpr = () => Math.min(devicePixelRatio || 1, perf().dpr);

  function setup() {
    cv = Object.assign(document.createElement('canvas'), { id: 'fx' }); $('#shade').after(cv); g = cv.getContext('2d');
    cv2 = Object.assign(document.createElement('canvas'), { id: 'fx2' }); $('#stage').after(cv2); g2 = cv2.getContext('2d');
    const rs = () => { const d = dpr(); W = cv.width = cv2.width = innerWidth * d; H = cv.height = cv2.height = innerHeight * d; seed(); }; addEventListener('resize', rs); rs();
    document.addEventListener('visibilitychange', () => document.hidden ? cancelAnimationFrame(raf) : apply());
  }
  const power = () => (cfg.live?.intensity ?? 100) / 100 * perf().k;
  function seed() {
    const p = power(), d = dpr();
    const n = { drizzle: 90, rain: 220, storm: 420 }[mode] || 0;
    streaks = [...Array(Math.round(n * p))].map(() => newStreak(true));
    const nd = { drizzle: 18, rain: 34, storm: 46 }[mode] || 0;
    drops = [...Array(Math.round(nd * p))].map(() => newDrop(true));
    flakes = mode === 'snow' ? [...Array(Math.round(170 * p))].map(() => ({ x: R(0, W), y: R(0, H), z: R(.4, 1), s: R(0, 6) })) : [];
    clouds = mode === 'cloud' ? [...Array(Math.max(5, Math.round(14 * p)))].map(() => ({ x: R(-.2, 1.2) * W, y: R(-.05, .6) * H, s: R(.7, 1.7) * d, v: R(.12, .4) * d, a: R(.3, .6), f: Math.random() < .5 ? 1 : -1 })) : [];
    clouds = mode === 'fog' ? [...Array(Math.max(5, Math.round(10 * p)))].map(() => ({ x: R(-.3, 1.2) * W, y: R(.25, .95) * H, s: R(1.6, 3) * d, v: R(.08, .25) * d, a: R(.12, .3), f: Math.random() < .5 ? 1 : -1 })) : clouds;
    stars = mode === 'night' ? [...Array(Math.round(220 * p))].map(() => ({ x: R(0, W), y: R(0, H * .9), r: R(.5, 1.8) * d, s: R(0, 6), k: R(.02, .08) })) : [];
    gusts = mode === 'wind' ? [...Array(Math.round(40 * p) + 6)].map(() => ({ x: R(0, W), y: R(0, H), l: R(80, 260) * d, v: R(14, 30) * d, a: R(.12, .35), leaf: Math.random() < .3, r: R(0, 6), c: ['#d98b3a', '#b5651d', '#8aa63a', '#c4452d'][Math.floor(R(0, 4))] })) : [];
    if (mode === 'hail') streaks = [...Array(Math.round(130 * p))].map(() => ({ x: R(0, 1.2 * W), y: R(0, H), r: R(1.6, 4) * d, v: R(16, 28) * d }));
    dust = mode === 'sun' ? [...Array(Math.round(40 * p))].map(() => ({ x: R(0, W), y: R(0, H), r: R(.8, 2.4) * d, v: R(.1, .4), s: R(0, 6) })) : [];
  }
  const newStreak = init => { const d = dpr(), z = R(.4, 1); return { x: R(-.2 * W, 1.1 * W), y: init ? R(0, H) : R(-H * .2, 0), l: R(14, 38) * z * d, v: R(14, 26) * z * d * (mode === 'storm' ? 1.35 : 1), a: R(.3, .75) * z, w: Math.max(1, z * 2) * d }; };
  const newDrop = init => { const d = dpr(), big = Math.random() < .25; return { x: R(0, W), y: init ? R(0, H) : R(-20, H * .3), r: (big ? R(6, 11) : R(2.5, 6)) * d, v: 0, hold: R(20, 240), life: R(500, 1400), trail: [] }; };

  function bolt1() {
    const d = dpr(), x0 = R(.15, .85) * W, pts = [[x0, 0]]; let x = x0, y = 0; const main = [];
    while (y < H * R(.5, .85)) { x += R(-60, 60) * d; y += R(28, 60) * d; pts.push([x, y]); if (Math.random() < .22) main.push({ i: pts.length - 1, dir: Math.random() < .5 ? -1 : 1 }); }
    const br = main.map(b => { const q = [pts[b.i]]; let bx = q[0][0], by = q[0][1]; for (let k = 0; k < R(3, 6); k++) { bx += b.dir * R(20, 60) * d; by += R(20, 50) * d; q.push([bx, by]); } return q; });
    return { pts, br, life: 1 };
  }
  function drawBolt(b) {
    const a = b.life; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[14, `rgba(150,170,255,${.12 * a})`], [6, `rgba(190,205,255,${.3 * a})`], [2.4, `rgba(255,255,255,${.95 * a})`]]) {
      g.lineWidth = w * dpr(); g.strokeStyle = c;
      for (const line of [b.pts, ...b.br]) { g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    }
    g.restore();
  }


  /* ---- chuva interagindo com os cartões: batidas, gotas escorrendo, água acumulando no topo, pingos caindo da borda ---- */
  function scanCards() {
    const d = dpr(), out = [];
    $$('#stage .widget.card:not(.out)').forEach(el => {
      if (el.style.rotate && parseFloat(el.style.rotate) !== 0) return;
      const b = $('.body', el); if (!b) return; const r = b.getBoundingClientRect(); if (r.width < 40 || r.height < 30) return;
      const cs = getComputedStyle(b); let rad = parseFloat(cs.borderTopLeftRadius) || 0; if (cs.borderTopLeftRadius.endsWith('%')) rad = parseFloat(cs.borderTopLeftRadius) / 100 * Math.min(r.width, r.height);
      let st = cardState.get(b); if (!st) cardState.set(b, st = { water: 0, drops: [], rip: [], spl: [], bead: [{ x: Math.random(), s: Math.random() * .6 }, { x: Math.random(), s: Math.random() * .6 }] });
      st.x = r.left * d; st.y = r.top * d; st.w = r.width * d; st.h = r.height * d; st.r = Math.min(rad * d, st.w / 2, st.h / 2); out.push(st);
    });
    cardList = out;
  }
  const falling = [];
  /* neve nos cartões: acumula no topo (por cima da borda), flocos grudam e derretem, blocos caem da borda de baixo */
  const clumps = [];
  function snowCards(dt, p, d) {
    cardT += dt; if (!cardList.length || cardT % 20 < dt) scanCards();
    g2.clearRect(0, 0, W, H); const k = p * ((cfg.live.cardInt ?? 100) / 100);
    for (const c of cardList) {
      const area = (c.w * c.h) / (d * d); c.snow = clamp((c.snow ?? 0) + .0005 * k * dt, 0, 1); c.sd ??= Math.random() * 100; c.melt ??= [];
      if (c.melt.length < 70 && Math.random() < Math.min(.8, area / 70000 * .07 * k * dt)) c.melt.push({ x: R(0, c.w), y: R(2, c.h), r: R(1.2, 3.4) * d, a: 1 });
      if (c.snow > .55 && Math.random() < .0035 * k * dt) { clumps.push({ x: c.x + R(.12, .88) * c.w, y: c.y + c.h, v: .5 * d, r: R(3, 7) * d, a: 1 }); c.snow -= .08; }
      g2.save(); g2.beginPath(); if (g2.roundRect) g2.roundRect(c.x, c.y, c.w, c.h, c.r); else g2.rect(c.x, c.y, c.w, c.h); g2.clip();
      for (let i = c.melt.length - 1; i >= 0; i--) { const m = c.melt[i]; m.a -= .0035 * dt; if (m.a <= 0) { c.melt.splice(i, 1); continue; } g2.fillStyle = `rgba(255,255,255,${(.85 * m.a).toFixed(3)})`; g2.beginPath(); g2.arc(c.x + m.x, c.y + m.y, m.r * (.6 + .4 * m.a), 0, 7); g2.fill(); }
      g2.restore();
      // camada de neve no topo (sobre a borda)
      const x0 = c.x + Math.min(c.r * .55, c.w / 3), x1 = c.x + c.w - Math.min(c.r * .55, c.w / 3), th = (3.5 + 13 * c.snow) * d, base = c.y + 1.5 * d;
      if (c.snow > .02 && x1 > x0) {
        const prof = x => th * (.72 + .2 * Math.sin((x - c.x) * .05 / d + c.sd) + .12 * Math.sin((x - c.x) * .13 / d + c.sd * 2)) * Math.min(1, (x - x0) / (14 * d), (x1 - x) / (14 * d) + .25);
        g2.beginPath(); g2.moveTo(x0, base); for (let x = x0; x <= x1; x += 5 * d) g2.lineTo(x, base - prof(x)); g2.lineTo(x1, base); g2.closePath();
        const gr = g2.createLinearGradient(0, base - th, 0, base); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe0f4'); g2.fillStyle = gr; g2.fill();
        g2.strokeStyle = 'rgba(110,140,185,.45)'; g2.lineWidth = 1 * d; g2.beginPath(); g2.moveTo(x0, base); g2.lineTo(x1, base); g2.stroke();
      }
    }
    for (let i = clumps.length - 1; i >= 0; i--) { const f = clumps[i]; f.v += .35 * dt * d; f.y += f.v * dt; f.a -= .009 * dt; if (f.y > H || f.a <= 0) { clumps.splice(i, 1); continue; } g2.fillStyle = `rgba(250,253,255,${f.a.toFixed(3)})`; g2.beginPath(); g2.arc(f.x, f.y, f.r, 0, 7); g2.arc(f.x + f.r * .8, f.y - f.r * .3, f.r * .7, 0, 7); g2.fill(); }
  }

  function cardsFrame(dt, p, d) {
    cardT += dt; if (!cardList.length || cardT % 20 < dt) scanCards();
    const k = ({ drizzle: .4, rain: 1, storm: 1.7 }[mode] || 1) * p * ((cfg.live.cardInt ?? 100) / 100);
    g2.clearRect(0, 0, W, H);
    for (const c of cardList) {
      const area = (c.w * c.h) / (d * d);
      c.water = clamp(c.water + (.0007 * k * dt), 0, 1);
      // gotas que acertam o cartão e ficam na face
      if (c.drops.length < 38 && Math.random() < Math.min(.6, area / 70000 * .05 * k * dt)) c.drops.push({ x: R(0, c.w), y: R(0, c.h * .85), r: R(2, 6.5) * d, v: 0, hold: R(30, 280), tr: [] });
      // respingos (aneizinhos) onde a chuva bate
      if (Math.random() < Math.min(.9, area / 70000 * .22 * k * dt)) c.rip.push({ x: R(4, c.w - 4), y: R(4, c.h - 4), r: 1, a: .55 });
      // coroa de respingo na borda de cima
      if (Math.random() < Math.min(.8, c.w / d / 600 * .35 * k * dt)) { const x = R(6, c.w - 6); for (let i = 0; i < 3; i++) c.spl.push({ x, y: 0, vx: R(-1.4, 1.4) * d, vy: -R(1.2, 3) * d, a: .8 }); }
      // gotas que crescem no topo e escorrem
      for (const b of c.bead) { b.s += .0022 * dt * c.water * k; if (b.s >= 1) { c.drops.push({ x: b.x * c.w, y: 6 * d, r: R(5, 8) * d, v: 1.2 * d, hold: 0, tr: [] }); b.s = 0; b.x = Math.random(); } }
      g2.save(); g2.beginPath(); if (g2.roundRect) g2.roundRect(c.x, c.y, c.w, c.h, c.r); else g2.rect(c.x, c.y, c.w, c.h); g2.clip(); g2.translate(c.x, c.y);
      // lâmina de água no topo (acumula devagar)
      if (c.water > .02) {
        const hh = (2.2 + 4.2 * c.water) * d; g2.beginPath(); g2.moveTo(0, 0);
        const prof = x => hh * (1 + .28 * Math.sin(x * .045 / d + cardT * .02) + .18 * Math.sin(x * .13 / d - cardT * .031)) + c.bead.reduce((a, b) => a + (b.s > .15 ? Math.exp(-Math.pow((x - b.x * c.w) / (14 * d), 2)) * b.s * 9 * d : 0), 0);
        for (let x = 0; x <= c.w; x += 6 * d) g2.lineTo(x, prof(x)); g2.lineTo(c.w, 0); g2.closePath();
        const gr = g2.createLinearGradient(0, 0, 0, hh * 2.2); gr.addColorStop(0, `rgba(205,228,255,${.42 * c.water + .12})`); gr.addColorStop(1, 'rgba(160,200,245,.08)'); g2.fillStyle = gr; g2.fill();
        g2.beginPath(); for (let x = 0; x <= c.w; x += 6 * d) x ? g2.lineTo(x, prof(x)) : g2.moveTo(x, prof(x)); g2.strokeStyle = `rgba(255,255,255,${.35 + .3 * c.water})`; g2.lineWidth = 1.2 * d; g2.stroke();
      }
      // respingos
      for (let i = c.rip.length - 1; i >= 0; i--) { const q = c.rip[i]; q.r += .55 * dt * d; q.a -= .02 * dt; if (q.a <= 0) { c.rip.splice(i, 1); continue; } g2.strokeStyle = `rgba(235,245,255,${q.a})`; g2.lineWidth = 1.1 * d; g2.beginPath(); g2.ellipse(q.x, q.y, q.r, q.r * .55, 0, 0, 7); g2.stroke(); }
      for (let i = c.spl.length - 1; i >= 0; i--) { const q = c.spl[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += .22 * dt * d; q.a -= .03 * dt; if (q.a <= 0 || q.y > 14 * d) { c.spl.splice(i, 1); continue; } g2.fillStyle = `rgba(235,245,255,${q.a})`; g2.beginPath(); g2.arc(q.x, q.y, 1.3 * d, 0, 7); g2.fill(); }
      // gotas escorrendo pela face
      for (let i = c.drops.length - 1; i >= 0; i--) {
        const o = c.drops[i];
        if (o.hold > 0) o.hold -= dt; else { o.v = Math.min(o.v + .025 * dt * d, o.r * .13 + 1.6 * d); o.y += o.v * dt; o.tr.push([o.x + Math.sin(o.y * .02) * .6 * d, o.y]); if (o.tr.length > 34) o.tr.shift(); if (Math.random() < .004 * dt) { o.hold = R(20, 110); o.v = 0; } }
        if (o.y > c.h + o.r) { falling.push({ x: c.x + o.x, y: c.y + c.h + o.r, v: o.v + 1 * d, r: o.r * .75, a: 1 }); c.drops.splice(i, 1); continue; }
        if (o.tr.length > 1) { g2.strokeStyle = 'rgba(255,255,255,.1)'; g2.lineWidth = o.r * .5; g2.lineCap = 'round'; g2.beginPath(); o.tr.forEach(([x, y], j) => j ? g2.lineTo(x, y) : g2.moveTo(x, y)); g2.stroke(); }
        const gr = g2.createRadialGradient(o.x - o.r * .3, o.y - o.r * .35, o.r * .1, o.x, o.y, o.r); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(.5, 'rgba(190,215,240,.16)'); gr.addColorStop(1, 'rgba(15,25,45,.32)');
        g2.fillStyle = gr; g2.beginPath(); g2.ellipse(o.x, o.y, o.r * .8, o.r, 0, 0, 7); g2.fill(); g2.strokeStyle = 'rgba(255,255,255,.4)'; g2.lineWidth = Math.max(1, o.r * .12); g2.beginPath(); g2.arc(o.x, o.y, o.r * .84, Math.PI * .15, Math.PI * .85); g2.stroke();
      }
      g2.restore();
    }
    // pingos que despencam da borda de baixo
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i]; f.v += .5 * dt * d; f.y += f.v * dt; f.a -= .008 * dt; if (f.y > H || f.a <= 0) { falling.splice(i, 1); continue; }
      g2.fillStyle = `rgba(215,232,255,${.75 * f.a})`; g2.beginPath(); g2.ellipse(f.x, f.y, f.r * .6, f.r * (1 + Math.min(.9, f.v * .05)), 0, 0, 7); g2.fill();
    }
  }

  function cloudSprite() {   // nuvem fofa desenhada uma vez e reaproveitada
    const c = document.createElement('canvas'); c.width = 420; c.height = 200; const x = c.getContext('2d');
    for (const [px, py, pr] of [[110, 120, 70], [180, 90, 85], [260, 105, 80], [320, 130, 60], [215, 135, 75], [150, 140, 55]]) {
      const gr = x.createRadialGradient(px, py, 0, px, py, pr); gr.addColorStop(0, 'rgba(138,148,163,.9)'); gr.addColorStop(.55, 'rgba(112,122,138,.5)'); gr.addColorStop(1, 'rgba(96,106,122,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill();
    }
    return c;
  }
  function cloudy(dt, p, d) {
    cloudSpr = cloudSpr || cloudSprite();
    g.fillStyle = 'rgba(52,62,78,.42)'; g.fillRect(0, 0, W, H);
    for (const c of clouds) {
      c.x += c.v * dt * c.f; const w = 420 * c.s * 1.6; if (c.f > 0 && c.x > W + w * .2) c.x = -w; if (c.f < 0 && c.x < -w) c.x = W + w * .2;
      g.globalAlpha = c.a; g.drawImage(cloudSpr, c.x, c.y, w, 200 * c.s * 1.6);
    }
    g.globalAlpha = 1;
  }
  function fogFx(dt, p, d) {
    cloudSpr = cloudSpr || cloudSprite(); g.fillStyle = 'rgba(150,160,172,.26)'; g.fillRect(0, 0, W, H);
    for (const c of clouds) { c.x += c.v * dt * c.f; const w = 420 * c.s * 1.6; if (c.f > 0 && c.x > W + w * .2) c.x = -w; if (c.f < 0 && c.x < -w) c.x = W + w * .2; g.globalAlpha = c.a; g.drawImage(cloudSpr, c.x, c.y - 100 * c.s, w, 200 * c.s * 1.2); }
    g.globalAlpha = 1;
  }
  function nightFx(dt, p, d) {
    g.fillStyle = 'rgba(4,9,30,.45)'; g.fillRect(0, 0, W, H);
    for (const s of stars) { const a = .35 + .65 * Math.abs(Math.sin(t * s.k + s.s)); g.fillStyle = `rgba(255,250,235,${a.toFixed(2)})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
    if (!shoot && Math.random() < .004 * dt) shoot = { x: R(.2, .9) * W, y: R(0, .3) * H, l: 0, v: R(16, 24) * d };
    if (shoot) { shoot.x -= shoot.v * dt; shoot.y += shoot.v * .55 * dt; shoot.l += dt; const L = 110 * d, gr = g.createLinearGradient(shoot.x, shoot.y, shoot.x + L, shoot.y - L * .55); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(shoot.x, shoot.y); g.lineTo(shoot.x + L, shoot.y - L * .55); g.stroke(); if (shoot.l > 45) shoot = null; }
  }
  function windFx(dt, p, d) {
    g.fillStyle = 'rgba(120,135,150,.12)'; g.fillRect(0, 0, W, H);
    for (const q of gusts) {
      q.x += q.v * dt; q.y += Math.sin((t + q.r * 40) / 25) * 1.2 * d * dt; q.r += .06 * dt; if (q.x - q.l > W) { q.x = -q.l; q.y = R(0, H); }
      if (q.leaf) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.c; g.globalAlpha = .85; g.beginPath(); g.ellipse(0, 0, 7 * d, 3.2 * d, 0, 0, 7); g.fill(); g.restore(); g.globalAlpha = 1; }
      else { const gr = g.createLinearGradient(q.x - q.l, q.y, q.x, q.y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${q.a})`); g.strokeStyle = gr; g.lineWidth = 1.6 * d; g.beginPath(); g.moveTo(q.x - q.l, q.y); g.lineTo(q.x, q.y); g.stroke(); }
    }
  }
  function hailFx(dt, p, d) {
    g.fillStyle = 'rgba(40,52,72,.30)'; g.fillRect(0, 0, W, H);
    for (const h of streaks) {
      h.y += h.v * dt; h.x -= h.v * .25 * dt; if (h.y > H) { if (h.y < H + h.v * 2) { h.bounce = 10; } h.y = R(-80, 0); h.x = R(0, 1.2 * W); }
      g.fillStyle = 'rgba(240,248,255,.85)'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(h.x + h.v * .25, h.y - h.v * .9, h.r * .6, 0, 7); g.fill();
    }
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame); const cap = perf().fps; if (cap && ts - drawT < 1000 / cap - 3) return; drawT = ts; const dt = Math.min(2.5, (ts - last) / 16.7 || 1); last = ts; t += dt; g.clearRect(0, 0, W, H);
    const p = power(), d = dpr();
    if (cfg.live.cards !== false && perf().cards && mode === 'snow') { cardsOn = true; mode === 'snow' ? snowCards(dt, p, d) : cardsFrame(dt, p, d); } else if (cardsOn) { cardsOn = false; g2.clearRect(0, 0, W, H); }
    if (mode === 'sun') return sun(dt, p, d);
    if (mode === 'cloud') return cloudy(dt, p, d);
    if (mode === 'fog') return fogFx(dt, p, d);
    if (mode === 'night') return nightFx(dt, p, d);
    if (mode === 'wind') return windFx(dt, p, d);
    if (mode === 'hail') return hailFx(dt, p, d);
    if (mode === 'snow') { for (const f of flakes) { f.y += (.9 + f.z * 1.6) * dt * d; f.x += (Math.sin(t / 70 + f.s) * .7 - .25) * f.z * d * dt * .8; if (f.y > H + 6) { f.y = -6; f.x = R(0, W); } if (f.x < -6) f.x = W + 4; g.fillStyle = `rgba(255,255,255,${(.35 + .5 * f.z).toFixed(2)})`; g.beginPath(); g.arc(f.x, f.y, (1 + f.z * 2.6) * d, 0, 7); g.fill(); } return; }
    if (!streaks.length) return;
    const storm = mode === 'storm', slant = storm ? .32 : .12;
    if (storm) { g.fillStyle = 'rgba(8,14,32,.28)'; g.fillRect(0, 0, W, H); }
    g.lineCap = 'round';
    for (const s of streaks) {
      s.y += s.v * dt; s.x -= s.v * dt * slant;
      if (s.y > H) Object.assign(s, newStreak(false), { y: R(-60, 0) });
      g.strokeStyle = `rgba(210,225,245,${s.a})`; g.lineWidth = s.w; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.l * slant, s.y - s.l); g.stroke();
    }
    // gotas no vidro
    for (const o of drops) {
      if (o.hold > 0) o.hold -= dt; else { o.v = Math.min(o.v + .02 * dt, o.r * .12 + 1.4); o.y += o.v * dt; o.trail.push([o.x, o.y]); if (o.trail.length > 28) o.trail.shift(); if (Math.random() < .004) o.hold = R(30, 120), o.v = 0; }
      o.life -= dt;
      if (o.y > H + 20 || o.life <= 0) { Object.assign(o, newDrop(false)); continue; }
      if (o.trail.length > 1) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = o.r * .45; g.beginPath(); o.trail.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      const gr = g.createRadialGradient(o.x - o.r * .3, o.y - o.r * .35, o.r * .1, o.x, o.y, o.r);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.45, 'rgba(190,210,235,.12)'); gr.addColorStop(1, 'rgba(20,30,50,.28)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(o.x, o.y, o.r * .82, o.r, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, o.r * .12); g.beginPath(); g.arc(o.x, o.y, o.r * .85, Math.PI * .15, Math.PI * .85); g.stroke();
    }
    if (storm) {
      if (ts > nextBolt) { bolt = bolt1(); flash = 1; nextBolt = ts + R(2500, 8000) / Math.max(.5, p); if (Math.random() < .5) setTimeout(() => { flash = .8; if (bolt) bolt.life = 1; }, 140); }
      if (flash > .01) { g.fillStyle = `rgba(215,225,255,${flash * .5})`; g.fillRect(0, 0, W, H); flash *= Math.pow(.9, dt); }
      if (bolt) { drawBolt(bolt); bolt.life -= .035 * dt; if (bolt.life <= 0) bolt = null; }
    }
  }

  function sun(dt, p, d) {
    const x = W * .84, y = H * .1, pulse = 1 + Math.sin(t / 140) * .03;
    g.globalCompositeOperation = 'lighter';
    // véu de luz quente por toda a cena
    let gr = g.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 1.05); gr.addColorStop(0, `rgba(255,226,150,${.42 * p})`); gr.addColorStop(.3, `rgba(255,200,110,${.16 * p})`); gr.addColorStop(.7, `rgba(255,175,80,${.05 * p})`); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // raios difusos e bem largos (o desfoque do canvas termina de suavizar)
    g.save(); g.translate(x, y); g.rotate(t / 2600);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, L = Math.max(W, H) * (.85 + .2 * Math.sin(i * 2.3 + t / 320)), wdt = .12 + .05 * Math.sin(i * 1.7);
      const lg = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); lg.addColorStop(0, `rgba(255,238,185,${.12 * p})`); lg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = lg;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - wdt) * L, Math.sin(a - wdt) * L); g.lineTo(Math.cos(a + wdt) * L, Math.sin(a + wdt) * L); g.fill(); }
    g.restore();
    // sol: núcleo + halo grande e macio
    const R1 = 170 * d * pulse; gr = g.createRadialGradient(x, y, 0, x, y, R1); gr.addColorStop(0, 'rgba(255,252,235,.95)'); gr.addColorStop(.18, `rgba(255,240,190,${.7 * p})`); gr.addColorStop(.5, `rgba(255,214,130,${.22 * p})`); gr.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R1, 0, 7); g.fill();
    // reflexos de lente fracos
    const cx = W / 2, cy = H / 2;
    for (const [k, r, c] of [[.38, 70, 'rgba(255,200,120,.07)'], [.65, 40, 'rgba(170,215,255,.06)'], [.95, 110, 'rgba(255,175,95,.05)']]) { const fx = x + (cx - x) * k, fy = y + (cy - y) * k; g.fillStyle = c; g.beginPath(); g.arc(fx, fy, r * d * p, 0, 7); g.fill(); }
    // poeira em suspensão
    for (const q of dust) { q.y -= q.v * dt * d * .4; q.x += Math.sin(t / 80 + q.s) * .3 * d; if (q.y < -5) { q.y = H + 5; q.x = R(0, W); } g.fillStyle = `rgba(255,240,205,${.14 + .12 * Math.sin(t / 40 + q.s)})`; g.beginPath(); g.arc(q.x, q.y, q.r * 1.4, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }

  /* ---- clima real ---- */
  async function fetchWx() {
    if (wx && Date.now() - wx.t < 24e4) return wx;
    const w = allWidgets().find(x => x.type === 'weather') || allWidgets().find(x => x.type === 'sunarc'), o = w?.opts || {};
    const lat = o.lat ?? -23.52, lon = o.lon ?? -46.19;
    try {
      const A = await Accu.get(lat, lon); if (A) { wx = { t: Date.now(), code: A.code, day: A.day, rain: A.rain, gust: A.gust }; return wx; }
      const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,is_day,precipitation,wind_gusts_10m&timezone=auto`)).json();
      wx = { t: Date.now(), code: j.current.weather_code, day: !!j.current.is_day, rain: j.current.precipitation, gust: j.current.wind_gusts_10m };
    } catch { wx = wx || { t: Date.now(), code: -1, day: true }; }
    return wx;
  }
  const fromCode = w => { const c = w.code; if (c >= 95) return 'storm'; if (c === 45 || c === 48) return 'fog'; if (w.gust > 60 && c < 51) return 'wind'; if ((c === 0 || c === 1) && w.day === false) return 'night'; if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return w.gust > 60 && w.rain > 2 ? 'storm' : 'rain'; if (c >= 51 && c <= 57) return 'drizzle'; if ((c === 0 || c === 1) && w.day) return 'sun'; if (c === 2 || c === 3) return 'cloud'; return 'off'; };

  const effBlur = () => L_blur(); 
  function L_blur() { if (mode === 'night' || mode === 'wind' || mode === 'hail') return 0; const v = cfg.live.fxblur; return v ?? (mode === 'sun' ? 47 : 0); }
  function setFxBlur() { const f = $('#fxb'); if (f) f.value = L_blur(); if (cv) cv.style.filter = L_blur() > 0 ? `blur(${(L_blur() * .3).toFixed(1)}px)` : ''; if (cv2) cv2.style.filter = (cfg.live.cardBlur || 0) > 0 ? `blur(${(cfg.live.cardBlur * .06).toFixed(1)}px)` : ''; }
  async function apply() {
    cancelAnimationFrame(raf); if (!cv) setup();
    const L = cfg.live; let m = L.mode;
    if (m === 'auto' && perf().fps) { const w = await fetchWx(); m = fromCode(w); L.now = m; }
    if (typeof Season !== 'undefined' && Season.snowOn()) m = 'snow';
    if (L.on === false || !perf().fps) m = 'off';
    mode = m; cv.style.zIndex = (m === 'cloud' || m === 'fog' || m === 'night') ? '0' : '';   // nuvens, neblina e estrelas ficam ATRÁS dos widgets (chuva/vento/granizo passam por cima)
    setFxBlur(); seed(); g.clearRect(0, 0, W, H); g2.clearRect(0, 0, W, H); cardsOn = false; cardT = 0; const el = $('#liveNow'); if (el) el.textContent = 'Agora: ' + (mode === 'snow' ? 'Neve (tema de Natal)' : LIVE_MODES.find(x => x[0] === mode)?.[1] || mode);
    if (mode !== 'off' && !document.hidden) { last = performance.now(); nextBolt = last + 1500; raf = requestAnimationFrame(frame); }
  }
  setInterval(() => { if (cfg?.live?.mode === 'auto' && !document.hidden) { wx = wx && Date.now() - wx.t < 24e4 ? wx : null; apply(); } }, 24e4);
  return { setFxBlur, effBlur, zap() { bolt = bolt1(); flash = 1; }, apply, get mode() { return mode; } };
})();
