/* Cut like Kami: rub the clippers over the wild hair, the fresh cut is underneath.
   Two pictures per customer (wild and neat, same pose); the hair layer is erased where the clippers pass. */
(() => {
  const box = document.querySelector('#game');
  if (!box) return;
  const q = s => box.querySelector(s);
  const cv = q('#gameCanvas'), cx = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 720, GRID = 60, R = 62, SECONDS = 14;
  /* face: centre x, centre y, half width, half height of the part the clippers must not touch */
  const PEOPLE = [
    { id: 'student', name: 'The student', say: 'Bhai, exam is over. Take it all off.', face: [351, 350, 62, 66] },
    { id: 'uncle', name: 'The uncle', say: 'Beta, only a little. Shaadi is tonight.', face: [360, 312, 84, 60] },
    { id: 'groom', name: 'The groom', say: 'She arrives in ten minutes. Please.', face: [360, 312, 62, 52] }
  ];
  const hair = document.createElement('canvas');
  hair.width = hair.height = N;
  const hx = hair.getContext('2d');
  let state = 'idle', who = 0, cells = null, total = 1, left = 0, time = 0, last = 0, raf = 0;
  let tool = null, prev = null, bits = [], shake = 0, oops = 0, scores = [], quiet = false;

  const load = p => p.pics || (p.pics = Promise.all(['before', 'after'].map(v => {
    const i = new Image();
    i.src = `assets/game/${p.id}-${v}.webp`;
    return i.decode().then(() => i);
  })).catch(e => { p.pics = null; throw e; }));

  /* Which grid squares hold hair that must go: where the two pictures differ. */
  function findHair([before, after]) {
    const c = document.createElement('canvas');
    c.width = c.height = GRID;
    const g = c.getContext('2d', { willReadFrequently: true });
    const read = i => { g.drawImage(i, 0, 0, GRID, GRID); return g.getImageData(0, 0, GRID, GRID).data; };
    const a = read(before), b = read(after), out = new Uint8Array(GRID * GRID);
    let n = 0;
    for (let i = 0; i < out.length; i++) {
      const d = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]);
      if (d > 70) { out[i] = 1; n++; }
    }
    cells = out; total = left = n;
  }

  /* ---------- clipper buzz, only while cutting ---------- */
  let ac, buzz;
  function sound(on) {
    if (quiet && on) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter();
        buzz = ac.createGain(); buzz.gain.value = 0;
        o.type = 'sawtooth'; o.frequency.value = 118; o2.type = 'square'; o2.frequency.value = 59;
        f.type = 'lowpass'; f.frequency.value = 900;
        o.connect(f); o2.connect(f); f.connect(buzz); buzz.connect(ac.destination); o.start(); o2.start();
      }
      if (ac.state === 'suspended') ac.resume();
      buzz.gain.setTargetAtTime(on ? .035 : 0, ac.currentTime, .02);
    } catch (e) {}
  }

  function cut(x, y) {
    const from = prev || { x, y }, steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 18));
    const p = PEOPLE[who], [fx, fy, fw, fh] = p.face;
    for (let s = 1; s <= steps; s++) {
      const px = from.x + (x - from.x) * s / steps, py = from.y + (y - from.y) * s / steps;
      if (((px - fx) / fw) ** 2 + ((py - fy) / fh) ** 2 < 1) {
        if (oops <= 0) { oops = .9; time -= 1; shake = calm ? 0 : .35; if (navigator.vibrate) navigator.vibrate(60); }
        continue;
      }
      hx.globalCompositeOperation = 'destination-out';
      hx.beginPath(); hx.arc(px, py, R, 0, 7); hx.fill();
      const g = N / GRID, r = R / g;
      for (let j = Math.max(0, Math.floor(py / g - r)); j <= Math.min(GRID - 1, py / g + r); j++)
        for (let i = Math.max(0, Math.floor(px / g - r)); i <= Math.min(GRID - 1, px / g + r); i++) {
          const k = j * GRID + i;
          if (cells[k] && (i + .5 - px / g) ** 2 + (j + .5 - py / g) ** 2 < r * r) {
            cells[k] = 0; left--;
            if (!calm && bits.length < 70 && Math.random() < .3) bits.push({ x: (i + .5) * g, y: (j + .5) * g, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 120, a: Math.random() * 6, w: 10 + Math.random() * 18 });
          }
        }
    }
    prev = { x, y };
  }

  function clippers(x, y) {
    const j = tool && tool.on && !calm ? (Math.random() - .5) * 3 : 0;
    cx.save(); cx.translate(x + j, y); cx.lineJoin = 'round'; cx.lineWidth = 6; cx.strokeStyle = '#0b0b0b';
    cx.fillStyle = '#ede5d8'; cx.beginPath(); cx.rect(-40, -20, 80, 24); cx.fill(); cx.stroke();
    cx.fillStyle = '#0b0b0b'; for (let i = -34; i < 36; i += 11) cx.fillRect(i, -26, 6, 14);
    cx.fillStyle = '#b8432b'; cx.beginPath(); cx.moveTo(-36, 6); cx.lineTo(36, 6); cx.lineTo(27, 128); cx.quadraticCurveTo(0, 144, -27, 128); cx.closePath(); cx.fill(); cx.stroke();
    cx.fillStyle = '#ede5d8'; cx.fillRect(-8, 40, 16, 30);
    cx.restore();
  }

  function draw() {
    const [before, after] = PEOPLE[who].ready;
    cx.save();
    if (shake > 0) cx.translate((Math.random() - .5) * 22, (Math.random() - .5) * 12);
    cx.drawImage(after, 0, 0, N, N);
    cx.drawImage(hair, 0, 0);
    cx.lineCap = 'round'; cx.lineWidth = 7; cx.strokeStyle = '#0a0a0a';
    for (const b of bits) { cx.beginPath(); cx.moveTo(b.x, b.y); cx.quadraticCurveTo(b.x + Math.cos(b.a) * b.w, b.y + Math.sin(b.a) * b.w, b.x + Math.cos(b.a + 1) * b.w * 1.5, b.y + Math.sin(b.a + 1) * b.w * 1.5); cx.stroke(); }
    if (oops > 0) { cx.font = '700 64px Figtree, Arial, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 12; cx.strokeText('Oye! My face!', N / 2, 90); cx.fillStyle = '#fff'; cx.fillText('Oye! My face!', N / 2, 90); }
    if (tool && state === 'play') clippers(tool.x, tool.y);
    cx.restore();
  }

  const done = () => Math.round(100 * (1 - left / total));
  function hud() {
    q('#gameTime').style.transform = `scaleX(${Math.max(0, time / SECONDS)})`;
    q('#gameDone').textContent = done() + '%';
  }

  function tick(t) {
    raf = 0;
    if (state !== 'play') return;
    const dt = Math.min(.05, (t - last) / 1000 || 0);
    last = t; time -= dt; oops -= dt; shake -= dt;
    for (const b of bits) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 5 * dt; }
    bits = bits.filter(b => b.y < N + 40);
    draw(); hud();
    if (left / total < .05) return next(100);
    if (time <= 0) return next(done());
    raf = requestAnimationFrame(tick);
  }

  async function customer(i) {
    who = i;
    const p = PEOPLE[i];
    p.ready = await load(p);
    if (PEOPLE[i + 1]) load(PEOPLE[i + 1]).catch(() => {});
    hx.globalCompositeOperation = 'source-over';
    hx.clearRect(0, 0, N, N); hx.drawImage(p.ready[0], 0, 0, N, N);
    findHair(p.ready);
    time = SECONDS; prev = null; bits = []; oops = shake = 0;
    q('#gameWho').textContent = p.name;
    q('#gameSay').textContent = p.say;
  }

  async function next(score) {
    state = 'between'; sound(false); tool = null; oops = shake = 0; bits = [];
    scores.push(score);
    if (score === 100) { left = 0; hx.clearRect(0, 0, N, N); }   // sweep the last few hairs
    PEOPLE[who].shot = document.createElement('canvas');
    PEOPLE[who].shot.width = PEOPLE[who].shot.height = N;
    draw(); hud();
    PEOPLE[who].shot.getContext('2d').drawImage(cv, 0, 0);
    q('#gameSay').textContent = score === 100 ? 'Fresh! Next, please.' : score > 75 ? 'Hmm. It will grow back.' : 'What have you done?';
    if (who + 1 < PEOPLE.length) {
      setTimeout(async () => {
        if (state !== 'between') return;
        try { await customer(who + 1); } catch (e) { return finish(); }
        go();
      }, 1300);
    } else setTimeout(() => { if (state === 'between') finish(); }, 1300);
  }

  function go() { state = 'play'; last = performance.now(); if (!raf) raf = requestAnimationFrame(tick); }

  let final = 0;
  function finish() {
    state = 'over'; box.classList.remove('playing');
    final = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length));
    let best = 0;
    try { best = Number(localStorage.getItem('cbk-best')) || 0; localStorage.setItem('cbk-best', String(Math.max(best, final))); } catch (e) {}
    q('#gameScore').textContent = final + '%';
    q('#gameVerdict').textContent = final === 100 ? 'Kami wants a word. Bring your own apron.' : final >= 85 ? 'Not bad. Kami is watching you.' : final >= 60 ? 'They will wear a cap for a week.' : 'Leave it to Kami.';
    q('#gameBest').textContent = best && best >= final ? `Your best is ${best}%` : 'Your best so far';
    q('#gameStart').hidden = true; q('#gameOver').hidden = false;
    q('#gameAgain').focus({ preventScroll: true });
  }

  async function start() {
    const b = q('#gamePlay');
    b.disabled = true;
    scores = []; q('#gameError').hidden = true;
    try { await customer(0); } catch (e) { q('#gameError').hidden = false; b.disabled = false; return; }
    b.disabled = false;
    q('#gameStart').hidden = true; q('#gameOver').hidden = true;
    box.classList.add('playing');
    cv.scrollIntoView({ block: 'center', behavior: calm ? 'instant' : 'smooth' });
    cv.focus({ preventScroll: true });
    go();
  }
  function stop() { state = 'idle'; sound(false); tool = null; box.classList.remove('playing'); q('#gameOver').hidden = true; q('#gameStart').hidden = false; }

  /* ---------- finger, mouse and arrow keys ---------- */
  const at = e => {
    const r = cv.getBoundingClientRect(), k = N / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k - (e.pointerType === 'touch' ? 70 : 0) };   // above the finger, so it stays visible
  };
  cv.addEventListener('pointerdown', e => { if (state !== 'play') return; cv.setPointerCapture(e.pointerId); tool = { ...at(e), on: true }; prev = null; cut(tool.x, tool.y); sound(true); });
  cv.addEventListener('pointermove', e => {
    if (state !== 'play') return;
    const on = !!(tool && tool.on);
    if (on) for (const m of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const p = at(m); cut(p.x, p.y); }
    if (on || e.pointerType === 'mouse') tool = { ...at(e), on };
  });
  const lift = () => { if (tool) tool.on = false; prev = null; sound(false); };
  cv.addEventListener('pointerup', lift);
  cv.addEventListener('pointercancel', lift);
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -34], ArrowDown: [0, 34] }[e.key];
    if (e.key === 'Escape' && state === 'play') return stop();
    if (!d || state !== 'play') return;
    e.preventDefault();
    if (!tool) tool = { x: N / 2, y: 60, on: true };
    tool.x = Math.min(N, Math.max(0, tool.x + d[0])); tool.y = Math.min(N, Math.max(0, tool.y + d[1]));
    cut(tool.x, tool.y);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sound(false); if (state === 'play' || state === 'between') stop(); } });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && state === 'play') stop(); }).observe(cv);

  /* ---------- a picture of your three haircuts to send to friends ---------- */
  async function card() {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1080; c.height = 1350;
    g.fillStyle = '#0d0e0d'; g.fillRect(0, 0, 1080, 1350);
    g.textAlign = 'center'; g.fillStyle = '#ede5d8';
    g.font = '400 84px Newsreader, Georgia, serif'; g.fillText('I tried to cut like Kami', 540, 150);
    PEOPLE.forEach((p, i) => {
      if (!p.shot) return;
      const x = 40 + i * 340;
      g.drawImage(p.shot, 60, 0, 600, 720, x, 230, 320, 384);
      g.font = '700 44px Figtree, Arial, sans-serif'; g.fillText((scores[i] || 0) + '%', x + 160, 680);
    });
    g.fillStyle = '#d4b68c'; g.font = '400 300px Newsreader, Georgia, serif'; g.fillText(final + '%', 540, 990);
    g.fillStyle = '#ede5d8'; g.font = '600 48px Figtree, Arial, sans-serif'; g.fillText('Can you beat me?', 540, 1100);
    g.fillStyle = '#b3ab9e'; g.font = '400 38px Figtree, Arial, sans-serif'; g.fillText('Cutt By Kami, Defence View Phase 2, Karachi', 540, 1260);
    return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
  q('#gameShare').addEventListener('click', async () => {
    const url = location.origin + location.pathname + '#game', text = `I got ${final}% cutting hair like Kami. Can you beat me? ${url}`;
    try {
      const f = new File([await card()], 'cut-like-kami.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], text });
      if (navigator.share) return await navigator.share({ text });
    } catch (e) { if (e.name === 'AbortError') return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
  q('#gameBook').addEventListener('click', () => { selected.add('haircut'); save(); refresh(true); sheet.showModal(); });
  q('#gamePlay').addEventListener('click', start);
  q('#gameAgain').addEventListener('click', start);
  q('#gameStop').addEventListener('click', stop);
  q('#gameSound').addEventListener('click', e => { quiet = !quiet; if (quiet) sound(false); e.currentTarget.setAttribute('aria-pressed', String(!quiet)); e.currentTarget.textContent = quiet ? 'Sound off' : 'Sound on'; });

  /* First customer waits in the chair once the game is near the screen. */
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    load(PEOPLE[0]).then(p => { if (state === 'idle') { PEOPLE[0].ready = p; cx.drawImage(p[0], 0, 0, N, N); } }).catch(() => {});
  }, { rootMargin: '700px' }).observe(box);
})();
