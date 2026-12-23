/* Light, impact and sound for Crush by Kami.
   Board space is 700 x 800, one cell is 100. Glows are small pictures made once and added
   with 'lighter', so a phone never has to blur anything while playing. */
(() => {
  const W = 700, H = 800, CAP = 260, TAU = Math.PI * 2;
  const CREAM = '#f6ead6', GOLD = '#d4b68c', RUST = '#b8432b', HOT = '#ff9a3c';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ease = t => 1 - (1 - t) ** 3;
  const P = p => Array.isArray(p) ? { x: p[0], y: p[1] } : p;
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rgb = c => {
    if (c[0] === '#') { if (c.length === 4) c = '#' + [...c.slice(1)].map(x => x + x).join(''); const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
    return (c.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  };

  /* ---------- pictures made once ---------- */
  const cache = {};
  const once = (key, make) => cache[key] || (cache[key] = make());
  const glow = colour => once('g' + colour, () => {
    const c = sheet(128, 128), g = c.getContext('2d'), v = rgb(colour).join(), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, `rgba(${v},1)`); r.addColorStop(.22, `rgba(${v},.55)`); r.addColorStop(.55, `rgba(${v},.14)`); r.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
  });
  const flash = () => once('flash', () => {
    const c = sheet(192, 192), g = c.getContext('2d'); g.translate(96, 96);
    for (let i = 0; i < 12; i++) {                       // uneven rays, like a camera flash
      const l = i % 3 ? 52 + i % 2 * 14 : 94, w = i % 3 ? 5 : 8, r = g.createLinearGradient(0, 0, l, 0);
      r.addColorStop(0, 'rgba(255,248,230,.95)'); r.addColorStop(1, 'rgba(255,214,150,0)');
      g.save(); g.rotate(i / 12 * TAU + (i % 2) * .13); g.fillStyle = r; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); g.restore();
    }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 60);
    r.addColorStop(0, '#fff'); r.addColorStop(.3, 'rgba(255,250,235,.95)'); r.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = r; g.fillRect(-96, -96, 192, 192); return c;
  });
  const ring = colour => once('r' + colour, () => {
    const c = sheet(192, 192), g = c.getContext('2d'), v = rgb(colour).join(), r = g.createRadialGradient(96, 96, 50, 96, 96, 95);
    r.addColorStop(0, `rgba(${v},0)`); r.addColorStop(.62, `rgba(${v},.28)`); r.addColorStop(.84, 'rgba(255,214,164,.95)'); r.addColorStop(.92, `rgba(${v},.6)`); r.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 192, 192); return c;
  });
  const puff = () => once('puff', () => {
    const c = sheet(96, 96), g = c.getContext('2d');
    for (const [x, y, s] of [[48, 48, 34], [30, 42, 22], [66, 42, 24], [40, 64, 22], [62, 62, 20]]) {
      const r = g.createRadialGradient(x - s * .3, y - s * .35, 1, x, y, s);
      r.addColorStop(0, '#fffdf7'); r.addColorStop(.5, 'rgba(250,240,222,1)'); r.addColorStop(.86, 'rgba(232,214,186,.9)'); r.addColorStop(1, 'rgba(214,192,160,0)');
      g.fillStyle = r; g.fillRect(0, 0, 96, 96);
    }
    return c;
  });
  const streak = () => once('streak', () => {            // the shaving beam, horizontal
    const c = sheet(256, 96), g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 96);
    r.addColorStop(0, 'rgba(184,67,43,0)'); r.addColorStop(.3, 'rgba(232,120,52,.5)'); r.addColorStop(.42, 'rgba(255,214,140,.95)'); r.addColorStop(.5, '#fff');
    r.addColorStop(.58, 'rgba(255,214,140,.95)'); r.addColorStop(.7, 'rgba(232,120,52,.5)'); r.addColorStop(1, 'rgba(184,67,43,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 96);
    g.globalCompositeOperation = 'destination-in';
    const m = g.createLinearGradient(0, 0, 256, 0); m.addColorStop(0, 'transparent'); m.addColorStop(.16, '#000'); m.addColorStop(.84, '#000'); m.addColorStop(1, 'transparent');
    g.fillStyle = m; g.fillRect(0, 0, 256, 96); return c;
  });
  const edgeH = () => once('edge', () => {               // one strip of light, bright at the top
    const c = sheet(8, 128), g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 128);
    r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.12, 'rgba(240,130,56,.7)'); r.addColorStop(.45, 'rgba(184,67,43,.22)'); r.addColorStop(1, 'rgba(184,67,43,0)');
    g.fillStyle = r; g.fillRect(0, 0, 8, 128); return c;
  });
  const drawnHat = () => once('hat', () => {
    const c = sheet(192, 192), g = c.getContext('2d'); g.lineJoin = 'round';
    const shape = () => { g.beginPath(); g.moveTo(58, 40); g.quadraticCurveTo(96, 28, 134, 40); g.lineTo(148, 104); g.quadraticCurveTo(184, 122, 180, 140); g.quadraticCurveTo(96, 176, 12, 140); g.quadraticCurveTo(8, 122, 44, 104); g.closePath(); };
    shape(); g.lineWidth = 20; g.strokeStyle = CREAM; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#17110d'; g.stroke();
    g.fillStyle = RUST; g.fill(); g.save(); g.clip(); g.fillStyle = CREAM;
    for (const [x, y] of [[74, 58], [106, 50], [128, 72], [92, 82], [62, 90], [120, 100], [36, 128], [72, 126], [104, 134], [140, 128], [164, 134]]) { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
    g.restore(); g.lineWidth = 6; g.strokeStyle = '#17110d'; g.beginPath(); g.moveTo(44, 104); g.quadraticCurveTo(96, 122, 148, 104); g.stroke(); return c;
  });

  window.CrushFX = (opts = {}) => {
    const calm = !!opts.calm;
    let parts = [], things = [], heat = 0, heatNow = 0, burn = 0, t = 0, word = null, cry = null;
    let shake = 0, punch = 0, kx = 0, ky = 0, white = 0;
    const hatPic = new Image(); hatPic.src = opts.hat || 'assets/crush/hat.webp';
    const hatImg = () => hatPic.complete && hatPic.naturalWidth ? hatPic : drawnHat();

    /* ---------- particles: one flat pool, oldest makes room ---------- */
    const spare = [];
    let next = 0;
    function add(kind, x, y, vx, vy, life, size, colour) {
      if (calm && Math.random() < .75) return;
      let p;
      if (parts.length >= CAP) { next = (next + 1) % CAP; p = parts[next]; } else { p = spare.pop() || {}; parts.push(p); }
      p.k = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.l = p.m = life; p.s = size; p.c = colour; p.a = rnd(0, TAU); p.w = rnd(-9, 9);
    }
    const put = (life, draw, late) => { things.push({ l: life, m: life, draw, late: !!late }); if (things.length > 90) things.shift(); };
    const kick = (s, z) => { if (calm) return; shake = Math.min(20, Math.max(shake, s)); punch = Math.min(.05, Math.max(punch, z)); };
    const spark = () => calm ? glow(GOLD) : flash();
    const stamp = (g, pic, x, y, w, h, a) => { if (a <= .01) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(pic, x - w / 2, y - (h || w) / 2, w, h || w); };

    function burst(x, y, colour, power = 1) {
      const n = clamp(power, 1, 8), big = 1 + n * .07, spin = rnd(0, TAU), rc = ring(colour), gc = glow(colour), f = flash();
      put(.4, (g, k) => {
        const u = 1 - k;
        stamp(g, gc, x, y, 190 * big * (.7 + u * .6), 0, k * .75);
        if (u < .55 && !calm) { g.save(); g.translate(x, y); g.rotate(spin); const s = 175 * big * (.55 + ease(u / .55) * .6); stamp(g, f, 0, 0, s, 0, 1 - (u / .55) ** 2); g.restore(); }
        const r = (50 + 105 * big * ease(u));
        stamp(g, rc, x, y, r, 0, k * 1.15);
      });
      const shards = 5 + (n >> 1), hairs = 2 + (n > 3 ? 1 : 0);
      for (let i = 0; i < shards; i++) { const a = spin + i / shards * TAU + rnd(-.3, .3), v = rnd(230, 430) * big; add(0, x, y, Math.cos(a) * v, Math.sin(a) * v - 90, rnd(.4, .64), rnd(15, 27), colour); }
      for (let i = 0; i < hairs; i++) add(1, x + rnd(-20, 20), y + rnd(-20, 20), rnd(-190, 190), rnd(-330, -100), rnd(.45, .7), rnd(15, 27), '#1a120c');
      for (let i = 0; i < 1 + (n >> 1); i++) { const a = rnd(0, TAU), v = rnd(260, 560); add(2, x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.2, .4), rnd(16, 28), n > 4 ? HOT : GOLD); }
      kick(1.2 + n * .9, .002 + n * .0022);
    }

    /* jagged line from a to b, newly drawn a few times a second so it crackles */
    function bolt(g, a, b, seed, wild) {
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, n = clamp(Math.round(d / 32), 2, 12), nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d;
      g.moveTo(a.x, a.y);
      for (let i = 1; i < n; i++) { const s = Math.sin(seed * 12.99 + i * 78.23) * 43758.5, o = ((s - Math.floor(s)) - .5) * wild, q = i / n; g.lineTo(a.x + (b.x - a.x) * q + nx * o, a.y + (b.y - a.y) * q + ny * o); }
      g.lineTo(b.x, b.y);
    }
    const layers = (g, path, k, colour, w) => {
      g.lineCap = g.lineJoin = 'round';
      g.globalAlpha = k * .22; g.strokeStyle = colour; g.lineWidth = w * 4.2; g.beginPath(); path(); g.stroke();
      g.globalAlpha = k * .6; g.strokeStyle = HOT; g.lineWidth = w * 1.9; g.beginPath(); path(); g.stroke();
      g.globalAlpha = k; g.strokeStyle = '#fffaf0'; g.lineWidth = w * .8; g.beginPath(); path(); g.stroke();
    };
    function link(points, colour = GOLD, power = 1) {
      const pts = (points || []).map(P); if (pts.length < 2) return;
      const n = clamp(power, 1, 8), w = 5 + n * .9, id = Math.random() * 99, gc = glow(colour);
      put(.34 + n * .02, (g, k) => {
        const u = 1 - k, reach = Math.min(1, u / .3) * (pts.length - 1), seed = id + Math.floor(t * 22);
        const path = () => {
          for (let i = 0; i < reach; i++) { const a = pts[i], b = pts[i + 1], q = Math.min(1, reach - i); bolt(g, a, { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q }, seed + i, 22 + n * 3); }
        };
        layers(g, path, Math.min(1, k * 1.8), colour, w);
        for (let i = 0; i <= reach; i++) stamp(g, gc, pts[i].x, pts[i].y, 80 + n * 6, 0, k * .8);
      });
    }

    function beam(axis, x, y, power = 1) {
      const n = clamp(power, 1, 8), flat = axis === 'h', len = flat ? W : H, pic = streak(), o = flat ? x : y, across = flat ? y : x;
      put(.46, (g, k) => {
        const u = ease(Math.min(1, (1 - k) / .38)), a = o - u * o - 30, b = o + u * (len - o) + 30, thick = (96 + n * 8) * (k > .5 ? 1 : k * 2) * (1 + Math.sin(t * 90) * .06);
        g.save(); if (!flat) { g.translate(across, 0); g.rotate(Math.PI / 2); }
        const cy = flat ? across : 0;
        stamp(g, pic, (a + b) / 2, cy, b - a, thick * 1.7, k * .8); stamp(g, pic, (a + b) / 2, cy, b - a, thick * .62, Math.min(1, k * 2));
        if (u < 1) { stamp(g, spark(), a + 30, cy, 170, 0, 1); stamp(g, spark(), b - 30, cy, 170, 0, 1); }
        g.restore();
      });
      for (let i = 0; i < 22; i++) {
        const s = i % 2 ? 1 : -1, v = rnd(500, 1300) * s, c = rnd(-170, 170), q = rnd(0, 60) * s;
        flat ? add(2, x + q, y + rnd(-14, 14), v, c, rnd(.25, .5), rnd(22, 40), i % 3 ? GOLD : HOT) : add(2, x + rnd(-14, 14), y + q, c, v, rnd(.25, .5), rnd(22, 40), i % 3 ? GOLD : HOT);
        if (i < 9) flat ? add(1, rnd(0, W), y, rnd(-80, 80), rnd(-300, -80), rnd(.5, .8), rnd(16, 30), '#1a120c') : add(1, x, rnd(0, H), rnd(-240, 240), rnd(-160, 0), rnd(.5, .8), rnd(16, 30), '#1a120c');
      }
      kick(7 + n * .6, .014); if (!calm) { if (flat) kx = 9; else ky = 9; }
    }

    function blast(x, y, radius = 150, power = 1) {
      const n = clamp(power, 1, 8), r = radius, rc = ring('#ffb46a'), rg = ring(HOT), gc = glow('#ffd9a0');
      put(.55, (g, k) => {
        const u = ease(1 - k);
        stamp(g, gc, x, y, r * 3 * (.5 + u * .5), 0, k * k * .8);
        if (k > .55 && !calm) stamp(g, flash(), x, y, r * 2.5 * (.6 + u * .5), 0, (k - .55) / .45);
        stamp(g, rc, x, y, r * 2.5 * u + 30, 0, k * 1.3); stamp(g, rg, x, y, r * 1.75 * u + 20, 0, k);
      });
      const m = 16 + n;
      for (let i = 0; i < m; i++) { const a = i / m * TAU + rnd(-.15, .15), v = r * rnd(2.4, 4.4); add(3, x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.4, .68), rnd(30, 62), CREAM); }
      for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = r * rnd(3, 6); add(2, x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.25, .45), rnd(20, 34), HOT); }
      kick(11 + n * .7, .026);
    }

    function hat(x, y, targets = [], power = 1) {
      const n = clamp(power, 1, 8), ts = targets.map(P).slice(0, 40), id = Math.random() * 99, dur = .8, gc = glow('#ffcf8a'), hit = [];
      put(dur, (g, k) => {
        const u = 1 - k, seed = id + Math.floor(t * 20);
        stamp(g, gc, x, y, 420 * Math.min(1, u * 5), 0, Math.min(1, k * 2) * .85);
        const live = ts.map((p, i) => ({ p, i, s: .12 + i / Math.max(1, ts.length) * .38 })).filter(o => u > o.s && u < o.s + .34);
        layers(g, () => live.forEach(o => bolt(g, { x, y }, o.p, seed + o.i, 46)), Math.min(1, k * 2.4), GOLD, 5 + n * .4);
        for (const o of live) {
          const v = (u - o.s) / .34; stamp(g, spark(), o.p.x, o.p.y, 150 * (.6 + v * .5), 0, 1 - v);
          if (!hit[o.i]) { hit[o.i] = 1; for (let j = 0; j < 2; j++) add(2, o.p.x, o.p.y, rnd(-420, 420), rnd(-420, 420), .3, 24, GOLD); }
        }
      });
      put(dur, (g, k) => {
        const u = 1 - k, s = 150 * (u < .15 ? .7 + u / .15 * .7 : k < .2 ? 1.4 * k / .2 : 1.4);
        g.save(); g.globalAlpha = 1; g.translate(x, y - Math.sin(Math.min(1, u * 1.4) * Math.PI) * 26);
        g.rotate(calm ? 0 : Math.sin(u * 26) * .16); g.scale(calm ? 1 : Math.cos(u * 21), 1); g.drawImage(hatImg(), -s / 2, -s / 2, s, s); g.restore();
      }, true);
      kick(9 + n * .6, .03);
    }

    /* ---------- the combo word ---------- */
    const WORDS = ['', '', 'Fresh', 'Smooth', 'Sharp', 'Clean', 'Kami mode'];
    function combo(n, x = W / 2, y = 320) {
      if (n < 2) return;
      const hot = clamp((n - 2) / 5, 0, 1), c = wordPic(n);
      const wx = clamp(x, 330, 370), wy = 150, tilt = (n % 2 ? 1 : -1) * (.03 + hot * .035);
      if (!cry || cry.l < .2) word = { l: .8, m: .8, c, wx, wy, tilt, hot, n };      // a shout has the stage to itself
      if (n >= 5) burn = 1;
      for (let i = 0; i < 6 + n * 2; i++) { const s = i % 2 ? 1 : -1; add(2, wx + s * rnd(60, 220), wy + rnd(-50, 60), s * rnd(200, 700), rnd(-260, 200), rnd(.3, .55), rnd(22, 42), i % 3 ? GOLD : HOT); }
      kick(3 + n * 1.6, .008 + n * .004); if (n >= 6 && !calm) white = .22;
    }
    const pics = {};
    function wordPic(n) {                                  // painted once per word, then only moved
      const real = document.fonts && document.fonts.check('700 58px Figtree'), key = n + (real ? 'f' : '');
      if (pics[key]) return pics[key];
      if (Object.keys(pics).length > 14) for (const k in pics) delete pics[k];
      const text = WORDS[n] || 'Unreal', hot = clamp((n - 2) / 5, 0, 1), num = 'x' + n;
      const c = pics[key] = sheet(700, 300), g = c.getContext('2d');
      g.textAlign = 'center'; g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
      let size = 118 + hot * 26; g.font = `700 ${size}px Figtree, Arial, sans-serif`;
      const wide = g.measureText(text).width; if (wide > 600) { size *= 600 / wide; g.font = `700 ${size}px Figtree, Arial, sans-serif`; }
      const paint = (s, px, py, z) => {
        g.lineWidth = z * .24; g.strokeStyle = '#140d08'; g.strokeText(s, px, py + z * .05);
        g.lineWidth = z * .1; g.strokeStyle = hot > .55 ? RUST : '#5a3a1c'; g.strokeText(s, px, py);
        const f = g.createLinearGradient(0, py - z * .75, 0, py + z * .08);
        f.addColorStop(0, '#fffdf6'); f.addColorStop(.45, hot > .3 ? '#ffe2a6' : CREAM); f.addColorStop(1, hot > .75 ? '#ff6a2c' : hot > .3 ? HOT : GOLD);
        g.fillStyle = f; g.fillText(s, px, py);
      };
      paint(text, 350, 150, size); g.font = `700 ${78 + hot * 26}px Figtree, Arial, sans-serif`; paint(num, 350, 250, 78 + hot * 26);
      return c;
    }
    function drawWord(g) {
      const w = word, u = 1 - w.l / w.m, a = w.l < .22 ? w.l / .22 : 1;
      const s = calm ? 1 : u < .1 ? 1.45 - .55 * (u / .1) : u < .2 ? .9 + (u - .1) : 1 + u * .05;
      g.save(); g.translate(w.wx, w.wy - (w.l < .22 ? (1 - a) * 14 : 0));
      g.globalCompositeOperation = 'lighter';
      stamp(g, glow(w.hot > .5 ? HOT : GOLD), 0, -20, 560, 260, a * (.35 + w.hot * .4));
      if (!calm && u < .3) stamp(g, flash(), 0, -20, 660, 240, (1 - u / .3) * .8);
      g.globalCompositeOperation = 'source-over'; g.rotate(w.tilt); g.scale(s * .7, s * .7); g.globalAlpha = Math.min(1, a * (u < .04 ? u / .04 : 1)); g.drawImage(w.c, -350, -170); g.restore();
    }

    /* ---------- the shout: quick moves in a row ---------- */
    const CRIES = ['', '', ['Double', 'Crunch'], ['Triple', 'Crunch'], ['Maniac', 'Crunch'], ['Savage', 'Crunch'], ['Savage!', 'Savage!']];
    function shout(n) {
      const p = clamp((n - 2) / 5, 0, 1), i = Math.min(6, n), c = cryPic(i), m = .95 + p * .25;
      word = null; cry = { l: m, m, c, p, n, tilt: (n % 2 ? 1 : -1) * (.02 + p * .04), y: 236 };
      if (n >= 4) burn = 1;
      for (let k = 0, all = calm ? 8 : 16 + i * 7; k < all; k++) { const a = rnd(0, TAU), v = rnd(320, 620 + p * 520); add(2, W / 2 + Math.cos(a) * 150, cry.y + Math.sin(a) * 70, Math.cos(a) * v, Math.sin(a) * v, rnd(.35, .6 + p * .25), rnd(24, 46 + p * 22), k % 3 ? GOLD : HOT); }
      if (n >= 5) for (const s of [0, 1]) for (let k = 0; k < 12; k++) add(4, s ? W + 10 : -10, H * .75, (s ? -1 : 1) * rnd(200, 720), rnd(-1150, -480), rnd(.9, 1.5), rnd(12, 24), [CREAM, GOLD, RUST, HOT][k % 4]);
      kick(6 + p * 13, .016 + p * .03); if (!calm) white = Math.max(white, .1 + p * .16);
    }
    function cryPic(i) {
      const real = document.fonts && document.fonts.check('700 58px Figtree'), key = 'cry' + i + (real ? 'f' : '');
      if (pics[key]) return pics[key];
      const p = (i - 2) / 4, c = pics[key] = sheet(700, 360), g = c.getContext('2d');
      g.textAlign = 'center'; g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
      CRIES[i].forEach((s, k) => {
        let z = 138 + p * 24; g.font = `700 ${z}px Figtree, Arial, sans-serif`; const wide = g.measureText(s).width; if (wide > 560) { z *= 560 / wide; g.font = `700 ${z}px Figtree, Arial, sans-serif`; }
        const y = k ? 312 : 158;
        g.lineWidth = z * .28; g.strokeStyle = '#140d08'; g.strokeText(s, 350, y + z * .06);
        g.lineWidth = z * .12; g.strokeStyle = p > .4 ? RUST : '#5a3a1c'; g.strokeText(s, 350, y);
        const f = g.createLinearGradient(0, y - z * .74, 0, y + z * .06); f.addColorStop(0, '#fffdf6'); f.addColorStop(.42, p > .2 ? '#ffe2a6' : CREAM); f.addColorStop(1, p > .7 ? '#ff5a24' : p > .2 ? HOT : GOLD);
        g.fillStyle = f; g.fillText(s, 350, y);
      });
      return c;
    }
    function drawCry(g) {
      const w = cry, u = (w.m - w.l), a = w.l < .2 ? w.l / .2 : 1, s = calm ? .92 : u < .09 ? .35 + .69 * ease(u / .09) : u < .18 ? 1.04 - .1 * ((u - .09) / .09) : .94;
      const jit = calm ? 0 : w.p * 7 * Math.max(0, 1 - u / .55), pic = z => g.drawImage(w.c, -350 * z, -190 * z, 700 * z, 360 * z);
      g.save(); g.translate(W / 2 + rnd(-jit, jit), w.y + rnd(-jit, jit) * .6);
      g.globalCompositeOperation = 'lighter';
      stamp(g, glow(w.p > .4 ? HOT : GOLD), 0, 0, 760, 480, a * (.4 + w.p * .35));
      if (!calm && u < .34) { g.save(); g.rotate(u * (1 + w.p * 2)); stamp(g, flash(), 0, 0, 760 + w.p * 260, 0, (1 - u / .34) * .9); g.restore(); }
      g.globalCompositeOperation = 'source-over'; g.rotate(w.tilt + (calm ? 0 : Math.sin(u * 34) * .03 * w.p * Math.max(0, 1 - u / .5)));
      g.globalAlpha = a; pic(s);
      if (!calm && w.n > 4 && u < .4) { const k = u / .4; g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .4; pic(s * (1 + k * .16)); }      // the echo
      g.restore();
    }

    function win() {
      const cols = [CREAM, GOLD, RUST, HOT];
      for (const s of [0, 1]) for (let i = 0; i < 62; i++) { const d = s ? -1 : 1; add(i % 5 === 0 ? 1 : 4, s ? W + 10 : -10, H * .8, d * rnd(160, 780), rnd(-1250, -500), rnd(1.3, 2.3), rnd(14, 28), i % 5 === 0 ? '#1a120c' : cols[i % 4]); }
      for (let i = 0; i < 5; i++) { const x = rnd(110, 590), y = rnd(120, 460), c = cols[i % 2], at = .8 + i * .16; let done = false; put(at, (g, k) => { if (k < .1 && !done) { done = true; burst(x, y, c, 5); } }); }
      burn = 1; kick(8, .03);
    }

    /* ---------- time and drawing ---------- */
    function update(dt) {
      dt = Math.min(.05, dt || 0); t += dt;
      heatNow += (heat - heatNow) * Math.min(1, dt * 6); burn = Math.max(0, burn - dt * .9); white = Math.max(0, white - dt * 1.6);
      shake *= Math.exp(-dt * 11); if (shake < .15) shake = 0; punch *= Math.exp(-dt * 9); if (punch < .0004) punch = 0;
      kx *= Math.exp(-dt * 9); ky *= Math.exp(-dt * 9);
      for (let i = things.length - 1; i >= 0; i--) if ((things[i].l -= dt) <= 0) things.splice(i, 1);
      if (word && (word.l -= dt) <= 0) word = null;
      if (cry && (cry.l -= dt) <= 0) cry = null;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if ((p.l -= dt) <= 0) { spare.push(p); parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
        const drag = p.k === 3 ? 6 : p.k === 2 ? 3.2 : p.k === 4 ? 1.1 : 1.6, f = Math.max(0, 1 - drag * dt);
        p.vx *= f; p.vy = p.vy * f + (p.k === 2 ? 120 : p.k === 3 ? 0 : p.k === 4 ? 780 : 1150) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
      }
    }

    function edges(g, a) {
      const e = edgeH(), f = calm ? 1 : .86 + Math.sin(t * 17) * .08 + Math.sin(t * 31) * .06, d = 60 + a * 70;
      g.globalAlpha = Math.min(1, a * f);
      g.drawImage(e, 0, 0, W, d);
      for (const [x, y, r, l] of [[W, H, Math.PI, W], [0, H, -Math.PI / 2, H], [W, 0, Math.PI / 2, H]]) { g.save(); g.translate(x, y); g.rotate(r); g.drawImage(e, 0, 0, l, d); g.restore(); }
    }

    /* light on the board itself, behind the pieces */
    function under(g) {
      const a = Math.max(heatNow * .5, 0);
      g.save(); g.globalCompositeOperation = 'lighter';
      if (a > .02) stamp(g, glow(RUST), W / 2, H / 2, 1150, 1300, a * .7);
      g.restore(); g.globalAlpha = 1;
    }

    function over(g) {
      g.save(); g.beginPath(); g.rect(-40, -40, W + 80, H + 80); g.clip();
      g.lineCap = 'round';
      g.globalCompositeOperation = 'lighter';
      const a = Math.max(heatNow, burn);
      if (a > .02) edges(g, a);
      for (const o of things) if (!o.late) o.draw(g, o.l / o.m);
      for (const c of [GOLD, HOT]) {                       // sparks, all of one colour in one stroke
        g.beginPath(); let any = false;
        for (const p of parts) if (p.k === 2 && p.c === c) { any = true; const v = Math.hypot(p.vx, p.vy) || 1, z = p.s * (p.l / p.m) * Math.min(1.6, v / 260); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / v * z, p.y - p.vy / v * z); }
        if (any) { g.globalAlpha = .55; g.strokeStyle = c; g.lineWidth = 9; g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff3d8'; g.lineWidth = 3.4; g.stroke(); }
      }
      if (white > .01) { g.globalAlpha = white; g.fillStyle = '#ffe9c4'; g.fillRect(-40, -40, W + 80, H + 80); }
      g.globalCompositeOperation = 'source-over';
      // solid bits on top, so they show against the flash: shards, hair, foam, confetti
      for (const p of parts) {
        const k = p.l / p.m;
        if (p.k === 0 || p.k === 4) {
          const c = Math.cos(p.a), s = Math.sin(p.a), z = p.k ? p.s * .5 : p.s * (.35 + k * .65), q = p.k ? Math.cos(p.a * 1.7) : 1;
          g.globalAlpha = Math.min(1, k * 3); g.fillStyle = p.c; g.beginPath();
          if (p.k) { g.moveTo(p.x - c * z, p.y - s * z); g.lineTo(p.x - s * z * q, p.y + c * z * q); g.lineTo(p.x + c * z, p.y + s * z); g.lineTo(p.x + s * z * q, p.y - c * z * q); }
          else { g.moveTo(p.x + c * z, p.y + s * z); g.lineTo(p.x - s * z * .6, p.y + c * z * .6); g.lineTo(p.x - c * z * .7, p.y - s * z * .7); }
          g.fill();
        } else if (p.k === 3) stamp(g, puff(), p.x, p.y, p.s * (1.5 - k * .6), 0, Math.min(1, k * 1.7));
      }
      g.globalAlpha = 1; let any = false; g.beginPath();   // the lit side of every shard in one go
      for (const p of parts) if (p.k === 0) { any = true; const k = p.l / p.m, z = p.s * (.35 + k * .65) * Math.min(1, k * 3), c = Math.cos(p.a) * z, s = Math.sin(p.a) * z; g.moveTo(p.x + c, p.y + s); g.lineTo(p.x - s * .6, p.y + c * .6); g.lineTo(p.x, p.y); }
      if (any) { g.fillStyle = 'rgba(255,246,228,.75)'; g.fill(); }
      any = false; g.beginPath();                          // and every hair in one go, curling up as it ends
      for (const p of parts) if (p.k === 1) { any = true; const z = p.s * Math.min(1, p.l / p.m * 3), c = Math.cos(p.a) * z, s = Math.sin(p.a) * z; g.moveTo(p.x - c, p.y - s); g.quadraticCurveTo(p.x - s * .9, p.y + c * .9, p.x + c, p.y + s); }
      if (any) { g.strokeStyle = '#b98a5a'; g.lineWidth = 7.5; g.stroke(); g.strokeStyle = '#1a120c'; g.lineWidth = 4.5; g.stroke(); }
      for (const o of things) if (o.late) o.draw(g, o.l / o.m);
      if (word) drawWord(g);
      if (cry) drawCry(g);
      g.restore(); g.globalAlpha = 1;
    }
    const still = { x: 0, y: 0, zoom: 1 }, view = { x: 0, y: 0, zoom: 1 };
    function cam() {
      if (calm) return still;
      view.x = Math.sin(t * 71) * shake * .8 + Math.sin(t * 63) * kx; view.y = Math.cos(t * 83) * shake * .8 + Math.sin(t * 59) * ky; view.zoom = 1 + punch; return view;
    }

    /* ---------- sound ---------- */
    const sound = (() => {
      let ac = null, out = null, bus = null, noise = null, off = false, dead = false;
      const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = i => 261.63 * 2 ** (NOTES[clamp(i, 0, NOTES.length - 1)] / 12);
      function unlock() {
        if (dead) return;
        try {
          if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 8; comp.attack.value = .003; comp.release.value = .16;
            out = ac.createGain(); out.gain.value = off ? 0 : .75; out.connect(comp); comp.connect(ac.destination);
            bus = ac.createGain(); bus.connect(out);      // everything but the voice, so it can step back for a shout
            noise = ac.createBuffer(1, ac.sampleRate * .6 | 0, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          }
          if (ac.state === 'suspended') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
        } catch (e) { ac = null; dead = true; }
      }
      const ready = () => ac && !off && ac.state !== 'closed';
      function tone(f, at, len, vol, type = 'sine', to = 0, attack = .004) {
        const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
        o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
        g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(.0001, s + len);
        o.connect(g); g.connect(bus); o.start(s); o.stop(s + len + .02);
      }
      function hiss(at, len, vol, freq, q = 1, to = 0, type = 'bandpass') {
        const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime + at;
        b.buffer = noise; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, s); if (to) f.frequency.exponentialRampToValueAtTime(to, s + len);
        g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + len);
        b.connect(f); f.connect(g); g.connect(bus); b.start(s, Math.random() * .3); b.stop(s + len + .02);
      }
      const bell = (f, at, vol, len = .42) => { tone(f, at, len, vol, 'triangle'); tone(f * 2, at, len * .6, vol * .35); tone(f * 3.01, at, len * .25, vol * .14); };
      const thump = (at, vol, f = 120) => { tone(f, at, .2, vol, 'sine', 42, .002); hiss(at, .05, vol * .4, 300, .7, 0, 'lowpass'); };
      const snip = (at, vol) => { hiss(at, .028, vol, 5200, 3); hiss(at + .055, .035, vol * .9, 3800, 4); };
      const clap = (at, vol) => { hiss(at, .02, vol, 1500, 1.2); hiss(at + .012, .02, vol, 1700, 1.2); hiss(at + .026, .13, vol, 1600, 1.1); };
      const safe = f => (...a) => { if (!ready()) return; try { f(...a); } catch (e) {} };
      /* the voice: small files, asked for when a level opens. Without them the game simply has no voice */
      const CLIPS = ['double', 'triple', 'maniac', 'savage', 'wild1', 'wild2', 'wild3'], voice = {};
      let speaking = null;
      function voices() {
        if (!ac || !window.fetch) return;
        for (const k of CLIPS) if (!voice[k]) {
          voice[k] = 'coming';
          fetch(`assets/crush/voice/${k}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((yes, no) => { ac.decodeAudioData(b, yes, no); })).then(b => { voice[k] = b; }).catch(() => { voice[k] = null; });
        }
      }
      function hush(len = .07) {
        if (!speaking) return;
        const v = speaking, s = ac.currentTime; speaking = null;
        try { v.g.gain.cancelScheduledValues(s); v.g.gain.setTargetAtTime(.0001, s, len / 3); v.b.stop(s + len + .05); bus.gain.cancelScheduledValues(s); bus.gain.setTargetAtTime(1, s, .08); } catch (e) {}
      }
      function say(n) {
        // past six it goes round three takes and keeps climbing, up to a limit
        const k = n < 6 ? CLIPS[n - 2] : CLIPS[4 + (n - 6) % 3], clip = voice[k], s = ac.currentTime; hush();
        if (!clip || !clip.duration) return;
        const b = ac.createBufferSource(), g = ac.createGain(), rate = n < 9 ? 1 : (387 + Math.min(24, (n - 8) * 4) + (n > 14 ? [0, -7, 5, -3][n % 4] : 0)) / [335, 375, 387][(n - 6) % 3];      // the pitch of each take in Hz
        b.buffer = clip; b.playbackRate.value = rate; g.gain.value = 1.15; b.connect(g); g.connect(out); b.start(s + .02);
        const me = speaking = { b, g }, end = s + clip.duration / rate; b.onended = () => { if (speaking === me) speaking = null; };
        bus.gain.cancelScheduledValues(s); bus.gain.setTargetAtTime(.55, s, .02); bus.gain.setTargetAtTime(1, end - .12, .09);
      }
      return {
        unlock, voices, hush: () => { if (ac) hush(); },
        shout: safe(n => {
          const i = Math.min(10, n); say(n);
          tone(note(i) / 2, 0, .6, .2 + Math.min(.12, i * .012), 'triangle', note(Math.min(10, i + 2)), .02); bell(note(i), .16, .14, .6); if (n > 4) { thump(0, .8, 150); hiss(0, .5, .12, 1200, 1.2, 7000); }
        }),
        mute(on) { off = !!on; if (out) out.gain.setTargetAtTime(off ? 0 : .75, ac.currentTime, .015); },
        swap: safe(() => { hiss(0, .07, .16, 900, 1, 2600); tone(330, 0, .06, .08, 'triangle', 440); }),
        bad: safe(() => { tone(190, 0, .12, .24, 'triangle', 130); tone(150, .1, .16, .22, 'triangle', 95); }),
        match: safe((chain = 1, size = 3) => {
          const c = Math.max(1, chain), i = c - 1;
          thump(0, .5 + Math.min(.3, c * .05), 110 + c * 5); snip(0, .28);
          bell(note(i), .01, .26); bell(note(i + 2), .055, .16); if (size > 3) bell(note(i + 4), .1, .15);
          if (c >= 3) clap(.02, .26);
          if (c >= 4) tone(note(i % 5) / 4, 0, .34, .3, 'triangle', 0, .008);
          if (c >= 6) for (let k = 0; k < 5; k++) bell(note(i + k) * 2, .06 + k * .035, .06, .3);
        }),
        special: safe(kind => {
          if (kind === 'h' || kind === 'v') { hiss(0, .42, .4, 700, 1.4, 5200); tone(130, 0, .4, .16, 'sawtooth', 260, .02); thump(0, .7); snip(.12, .2); }
          else if (kind === 'b') { thump(0, 1, 150); thump(.03, .6, 80); hiss(0, .5, .5, 1800, .6, 160, 'lowpass'); }
          else { [0, 2, 4, 5, 7, 9].forEach((k, i) => bell(note(k), i * .055, .17, .5)); thump(0, .8); hiss(.05, .6, .16, 2400, 2, 7000); tone(65.4, 0, .7, .35, 'triangle'); }
        }),
        combo: safe(n => { const i = clamp(n, 2, 8) - 2; [0, 2, 4].forEach((k, j) => bell(note(i + k) , .02 + j * .06, .17, .5)); thump(.02, .5 + i * .07, 130); if (n >= 5) { tone(note(i % 5) / 4, 0, .5, .3, 'triangle'); hiss(0, .4, .16, 3000, 1.5, 8000); } }),
        tick: safe(() => { tone(1250, 0, .035, .14, 'triangle'); }),
        win: safe(() => { [0, 2, 3, 5, 7, 8].forEach((k, i) => { bell(note(k), i * .1, .22, .6); if (i % 2 === 0) thump(i * .1, .5); }); [5, 7, 8].forEach(k => bell(note(k), .68, .15, 1.1)); clap(.68, .3); }),
        lose: safe(() => { [392, 349.2, 311.1, 261.6].forEach((f, i) => tone(f, i * .16, .3, .22, 'triangle')); tone(98, .48, .6, .3, 'triangle', 65); }),
        star: safe((i = 0) => { bell(note(3 + i * 2) , 0, .28, .7); bell(note(5 + i * 2), .07, .18, .6); thump(0, .5); })
      };
    })();

    [GOLD, HOT, RUST, '#ffd9a0', '#ffcf8a'].forEach(glow); ['#ffb46a', HOT].forEach(ring); flash(); puff(); streak(); edgeH(); drawnHat();

    return {
      update, under, over, cam, burst, link, beam, blast, hat, combo, shout, win, sound,
      busy: () => !!(parts.length || things.length || word || cry || shake || punch || burn > .02 || white > .01 || Math.abs(heat - heatNow) > .01 || heatNow > .02),
      heat(v) { heat = clamp(v || 0, 0, 1); },
      clear() { parts = []; things = []; word = cry = null; sound.hush(); heat = heatNow = burn = shake = punch = kx = ky = white = 0; }
    };
  };
})();
