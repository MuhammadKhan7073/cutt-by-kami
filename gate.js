/* The gate: the kid in the dark, then the camera pulls back and the shop lights come on. */
(() => {
  const gate = document.getElementById('home'), stage = document.getElementById('gateStage'), room = document.getElementById('gateRoom');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KID = { x: .392, y: .45, w: .165 };   // middle of the kid in the photo, and how wide his hat is
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const part = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const dark = stage.querySelector('.gate-dark'), shade = stage.querySelector('.gate-shade'), signEl = document.getElementById('gateSign'), copyEl = document.getElementById('heroCopy');
  // straight to the layer: no style work for the rest of the page. Fully clear layers are not drawn at all.
  const fade = (e, v) => { e.style.opacity = v; e.style.display = v > 0 ? '' : 'none'; };
  let at = calm ? 1 : 0, raf = 0, W, H, bw, bh, from, to;

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    bh = Math.max(H, W * .75); bw = bh * 4 / 3;
    room.style.width = bw + 'px'; room.style.height = bh + 'px';
    const wide = W >= 980;
    const fit = (z, cx, cy) => ({ z, x: Math.min(0, Math.max(W - bw * z, cx * W - KID.x * bw * z)), y: Math.min(0, Math.max(H - bh * z, cy * H - KID.y * bh * z)) });
    from = fit(wide ? H * .92 / (KID.w * bw * 1.15) : W * 1.02 / (KID.w * bw), .5, wide ? .57 : .55);
    to = wide ? fit(1.18, .56, .5) : fit(1, .5, .3);
  }
  function paint() {
    const k = part(at, 0, .72);
    const z = from.z * Math.pow(to.z / from.z, k);            // even pull-back at every size
    const m = from.z === to.z ? k : (from.z - z) / (from.z - to.z);
    room.style.transform = `translate(${from.x + (to.x - from.x) * m}px, ${from.y + (to.y - from.y) * m}px) scale(${z})`;
    const sign = 1 - part(at, .04, .3), copy = part(at, .58, .8);
    fade(dark, 1 - part(at, .12, .62)); fade(signEl, sign); fade(shade, copy); fade(copyEl, copy);
    const cv = signEl.nextElementSibling;
    if (cv.classList.contains('gate-skate')) fade(cv, sign);
    copyEl.style.setProperty('--copy', copy);
    document.body.classList.toggle('gate-start', at < .55 && !calm);
  }
  function tick() {
    raf = 0;
    const goal = calm ? 1 : clamp(scrollY / Math.max(1, gate.offsetHeight - stage.offsetHeight));
    at += (goal - at) * .16;
    if (Math.abs(goal - at) < .0006) at = goal;
    paint();
    if (at !== goal) wake();
  }
  const goalNow = () => calm ? 1 : clamp(scrollY / Math.max(1, gate.offsetHeight - stage.offsetHeight));
  let bar = true;
  const wake = () => {
    const b = scrollY < gate.offsetHeight - H * .55;
    if (b !== bar) { bar = b; document.body.classList.toggle('in-gate', b); }
    if (raf || goalNow() === at) return;      // nothing to repaint once the gate is behind you
    raf = requestAnimationFrame(tick);
  };
  measure();
  at = calm ? 1 : clamp(scrollY / Math.max(1, gate.offsetHeight - stage.offsetHeight));
  paint();
  document.body.classList.remove('pre');
  gate.classList.add('live');
  bar = scrollY < gate.offsetHeight - H * .55;
  document.body.classList.toggle('in-gate', bar);
  // the small photo opens the page fast, the full one takes over after everything else is in
  addEventListener('load', () => {
    const big = new Image();
    big.src = innerWidth < 980 ? 'assets/interior-mural-1200.webp' : 'assets/interior-mural.webp';
    big.decode().then(() => { document.getElementById('gatePhoto').src = big.src; }, () => {});
  });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); paint(); });
  const end = () => gate.offsetHeight - stage.offsetHeight, first = copyEl.querySelector('a');
  // keyboard: Tab or Enter on the sign opens the gate at once and lands on the first link behind it
  const enter = () => { scrollTo({ top: end(), behavior: 'instant' }); at = 1; paint(); first.focus({ preventScroll: true }); };
  signEl.addEventListener('click', e => e.detail === 0 ? enter() : scrollTo({ top: end(), behavior: 'smooth' }));
  signEl.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); enter(); } });
})();
