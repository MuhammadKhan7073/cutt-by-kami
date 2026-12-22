/* The gate: the kid in the dark, then the camera pulls back and the shop lights come on. */
(() => {
  const gate = document.getElementById('home'), stage = document.getElementById('gateStage'), room = document.getElementById('gateRoom');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KID = { x: .392, y: .45, w: .165 };   // middle of the kid in the photo, and how wide his hat is
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const part = (p, a, b) => ease(clamp((p - a) / (b - a)));
  let at = calm ? 1 : 0, raf = 0, W, H, bw, bh, from, to;

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    bh = Math.max(H, W * .75); bw = bh * 4 / 3;
    room.style.width = bw + 'px'; room.style.height = bh + 'px';
    const wide = W >= 980;
    const fit = (z, cx, cy) => ({ z, x: Math.min(0, Math.max(W - bw * z, cx * W - KID.x * bw * z)), y: Math.min(0, Math.max(H - bh * z, cy * H - KID.y * bh * z)) });
    from = fit(wide ? H * .92 / (KID.w * bw * 1.15) : W * 1.02 / (KID.w * bw), .5, wide ? .36 : .43);
    to = wide ? fit(1.18, .56, .5) : fit(1, .5, .3);
  }
  function paint() {
    const k = part(at, 0, .72);
    const z = from.z * Math.pow(to.z / from.z, k);            // even pull-back at every size
    const m = from.z === to.z ? k : (from.z - z) / (from.z - to.z);
    room.style.transform = `translate(${from.x + (to.x - from.x) * m}px, ${from.y + (to.y - from.y) * m}px) scale(${z})`;
    const s = stage.style;
    s.setProperty('--dark', 1 - part(at, .12, .62));
    s.setProperty('--sign', 1 - part(at, .04, .3));
    s.setProperty('--copy', part(at, .58, .8));
    document.body.classList.toggle('gate-start', at < .55 && !calm);
    document.body.classList.toggle('in-gate', gate.getBoundingClientRect().bottom > H * .55);
  }
  function tick() {
    raf = 0;
    const goal = calm ? 1 : clamp(scrollY / Math.max(1, gate.offsetHeight - stage.offsetHeight));
    at += (goal - at) * .16;
    if (Math.abs(goal - at) < .0006) at = goal;
    paint();
    if (at !== goal) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  measure();
  at = calm ? 1 : clamp(scrollY / Math.max(1, gate.offsetHeight - stage.offsetHeight));
  paint();
  gate.classList.add('live');
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); paint(); });
  document.getElementById('gateSign').addEventListener('click', () => scrollTo({ top: gate.offsetHeight - stage.offsetHeight, behavior: 'smooth' }));
})();
