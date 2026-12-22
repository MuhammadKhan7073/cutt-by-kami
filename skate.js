/* Kami on ice: he skates along the top of the sign, jumps down, slides across the screen,
   spins, and jumps back up. Drawn on one canvas, and only while the opening is on screen. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = document.getElementById('gateStage'), plate = document.getElementById('gatePlate'), foot = document.getElementById('gateFoot'), gate = document.getElementById('home');
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.className = 'gate-skate'; cv.setAttribute('aria-hidden', 'true');
  const CELL = 280, GLIDE = 0, SLIDE = 1, FRONT = 2, BACK = 3, JUMP = 4, HUSH = 5;   // GLIDE and SLIDE face left
  const LOOP = 10.7;
  const pic = new Image();
  let W, H, p, floor, s, S, raf = 0, t = 0, last = 0, trail = [], bits = [], was = '';
  const ease = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;

  function measure() {
    const d = Math.min(devicePixelRatio || 1, 1.6);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const o = stage.getBoundingClientRect(), r = plate.getBoundingClientRect();
    p = { x: r.left - o.left, y: r.top - o.top + 2, w: r.width };
    floor = foot.getBoundingClientRect().top - o.top - 10;
    s = Math.min(p.y - 6, W >= 980 ? 138 : 98);
    S = Math.min(s * 1.75, H * .3);
    trail = [];
  }
  const spin = (k, turns) => { const c = Math.cos(k * turns * Math.PI * 2); return { f: c >= 0 ? FRONT : BACK, sx: Math.max(.22, Math.abs(c)) }; };

  /* where he is at time t: x, y of his skates, height, picture, flip, lean */
  function at(t) {
    const L = p.x + s * .5, R = p.x + p.w - s * .5, fr = W * .8, fl = Math.max(S * .55, W * .24);
    if (t < 3) {
      const k = t / 3, o = { on: 'sign', x: lerp(L, R, ease(k)), y: p.y, h: s, f: GLIDE, sx: -1, r: Math.sin(t * 5) * .04 };
      return t > 1.05 && t < 2 ? { ...o, ...spin(ease((t - 1.05) / .95), 3), r: 0 } : o;
    }
    if (t < 3.95) { const k = (t - 3) / .95; return { x: lerp(R, fr, k), y: lerp(p.y, floor, k * k) - Math.sin(k * Math.PI) * s * .35, h: lerp(s, S, k), f: JUMP, sx: 1, r: ease(k) * Math.PI * 2 }; }
    if (t < 6) { const k = (t - 3.95) / 2.05; return { on: 'floor', x: lerp(fr, fl, 1 - (1 - k) * (1 - k)), y: floor + Math.sin(k * Math.PI) * 5, h: S, f: SLIDE, sx: 1, r: Math.sin(k * 9) * .03 }; }
    if (t < 7.9) { const k = (t - 6) / 1.9; return { on: 'floor', x: lerp(fl, W * .3, ease(k)), y: floor, h: S, ...spin(ease(k), 6), r: 0, toss: k }; }
    if (t < 8.8) { const k = (t - 7.9) / .9; return { x: lerp(W * .3, L, k), y: lerp(floor, p.y, 1 - (1 - k) * (1 - k)) - Math.sin(k * Math.PI) * s * .2, h: lerp(S, s, k), f: JUMP, sx: 1, r: -ease(k) * Math.PI * 2 }; }
    return { on: 'sign', x: L, y: p.y, h: s, f: HUSH, sx: 1, r: Math.sin((t - 8.8) * 3) * .035 };
  }
  function man(q, alpha, mirror) {
    const u = q.h / .97;
    g.save(); g.globalAlpha = alpha; g.translate(q.x, q.y);
    if (mirror) g.scale(1, -.55);
    if (q.r) { g.translate(0, -q.h / 2); g.rotate(q.r); g.translate(0, q.h / 2); }
    g.scale(q.sx, 1);
    g.drawImage(pic, q.f * CELL, 0, CELL, CELL, -u / 2, -u * .985, u, u);
    g.restore();
  }
  function scissors(x, y, z, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.lineJoin = 'round';
    for (const m of [1, -1]) {
      g.save(); g.scale(m, 1); g.rotate(.3);
      g.beginPath(); g.moveTo(-1.6, 2); g.lineTo(0, -17); g.lineTo(2.4, 1); g.closePath();
      g.lineWidth = 2.6; g.strokeStyle = '#14100d'; g.stroke(); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.ellipse(0, 8, 3.6, 5, 0, 0, 7); g.lineWidth = 4.4; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke();
      g.restore();
    }
    g.restore();
  }
  const spray = (x, y, n, z) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 190 * z, vy: -Math.random() * 120 * z, r: (.7 + Math.random() * 1.5) * z, a: 1 }); };

  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    t = (t + dt) % LOOP;
    const q = at(t);
    g.clearRect(0, 0, W, H);
    if (q.on && q.on !== was) spray(q.x, q.y, 16, q.on === 'floor' ? 1.3 : .8);
    if (q.on === 'floor' && t < 6 && Math.random() < .5) spray(q.x + S * .1, q.y, 1, .8);
    was = q.on || '';
    trail.push({ x: q.x, y: q.y, a: 1, on: q.on });
    trail = trail.filter(b => (b.a -= dt / 1.1) > 0);
    g.lineWidth = 1.6; g.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      if (!a.on || a.on !== b.on) continue;
      g.strokeStyle = `rgba(236,244,250,${b.a * .75})`;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    g.fillStyle = '#eef5fa';
    bits = bits.filter(b => (b.a -= dt * 1.9) > 0);
    for (const b of bits) { b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = b.a; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (q.on === 'floor') man(q, .16, true);
    man(q, 1);
    if (q.toss) { const k = q.toss, z = S / 95; scissors(q.x + Math.sin(k * Math.PI * 2) * S * .42, q.y - S * .75 - Math.sin(k * Math.PI) * S * .62, z, k * Math.PI * 10); }
    wake();
  }
  const seen = () => !document.hidden && scrollY < (gate.offsetHeight - stage.offsetHeight) * .3;
  const wake = () => { if (!raf && p && seen()) raf = requestAnimationFrame(frame); };
  pic.src = 'assets/kami-skate.webp';
  Promise.all([pic.decode(), document.fonts.ready]).then(() => {
    document.getElementById('gateSign').after(cv);
    measure(); wake();
    addEventListener('scroll', wake, { passive: true });
    document.addEventListener('visibilitychange', wake);
    addEventListener('resize', () => { if (stage.clientWidth !== W || Math.abs(stage.clientHeight - H) > 2) { measure(); wake(); } });
  }, () => {});
})();
