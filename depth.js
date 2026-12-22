/* Real depth on the shop photos. Each photo has a small depth map; the shader moves the
   camera inside the photo. If WebGL is missing the plain photos stay. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const walk = document.getElementById('walk');
  if (calm) { plainShop(); return; }

  function plainShop() {
    const h = document.createElement('div');
    h.className = 'wrap shop-heading';
    h.append(document.getElementById('shop-title'));
    walk.after(h);
  }

  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D i0,d0,i1,d1;
uniform vec4 c0,c1;          // photo area shown: offset.xy, size.zw
uniform vec4 m0,m1;          // vanishing point.xy, forward travel, side shift
uniform float mixv;
vec3 view(sampler2D img, sampler2D dep, vec4 c, vec4 m){
  vec2 p=c.xy+v*c.zw, s=p;
  for(int i=0;i<10;i++){
    float d=mix(.42,texture2D(dep,s).r,.45);
    vec2 t=m.xy+(p-m.xy)*(1.-m.z*d)-vec2(m.w,0.)*(d-.3);
    s=mix(s,t,.6);
  }
  return texture2D(img,clamp(s,.002,.998)).rgb;
}
void main(){
  vec3 col=view(i0,d0,c0,m0);
  if(mixv>0.) col=mix(col,view(i1,d1,c1,m1),mixv);
  gl_FragColor=vec4(col,1.);
}`;

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(self.createImageBitmap ? createImageBitmap(i).catch(() => i) : i); i.onerror = no; i.src = src; });

  async function stage(box, names) {
    const canvas = document.createElement('canvas');
    canvas.className = 'depth-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) throw new Error('no webgl');
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    await new Promise(ok => setTimeout(ok, 500));   // let the graphics chip build it on the side
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'shader');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const u = { c0: U('c0'), c1: U('c1'), m0: U('m0'), m1: U('m1'), mixv: U('mixv') };
    ['i0', 'd0', 'i1', 'd1'].forEach((n, i) => gl.uniform1i(U(n), i));

    const tex = img => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    };
    const rest = () => new Promise(ok => setTimeout(ok, 60));   // one picture at a time, so scrolling never waits
    const shots = [];
    for (const n of names) {
      const [a, b] = await Promise.all([load(`assets/interior-${n}${wide ? '' : '-1200'}.webp`), load(`assets/depth-${n}.png`)]);
      await rest();
      const img = tex(a);
      await rest();
      shots.push({ img, dep: tex(b) });
    }
    box.prepend(canvas);

    /* view = { shot, fx, fy: crop focus, vp: [x, y], go, side } */
    function crop(q) {
      const r = canvas.width / canvas.height, p = 4 / 3, k = .97;
      const w = (r > p ? 1 : r / p) * k, h = (r > p ? p / r : 1) * k;
      return [(1 - w) * q.fx, (1 - h) * q.fy, w, h];
    }
    function draw(a, b, mix) {
      const s = Math.min(devicePixelRatio || 1, wide ? 1.75 : 1.4);
      const w = Math.round(box.clientWidth * s), h = Math.round(box.clientHeight * s);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      [a, b].forEach((q, i) => {
        gl.activeTexture(gl.TEXTURE0 + i * 2); gl.bindTexture(gl.TEXTURE_2D, shots[q.shot].img);
        gl.activeTexture(gl.TEXTURE1 + i * 2); gl.bindTexture(gl.TEXTURE_2D, shots[q.shot].dep);
        gl.uniform4fv(i ? u.c1 : u.c0, crop(q));
        gl.uniform4f(i ? u.m1 : u.m0, q.vp[0], q.vp[1], q.go, q.side);
      });
      gl.uniform1f(u.mixv, mix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.classList.add('ready');
    }
    return { draw, canvas };
  }

  /* Runs step() only while the box is on screen and something is still moving. */
  function runner(box, step) {
    let on = false, raf = 0;
    const tick = () => { raf = 0; if (on && step()) wake(); };
    const wake = () => { if (on && !raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; wake(); }).observe(box);
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    return wake;
  }
  const ease = x => x * x * (3 - 2 * x);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  const wide = matchMedia('(min-width: 980px)').matches;

  /* Shop: scrolling walks through three real photos, ending at the mural. */
  const box = document.getElementById('walkStage');
  walk.classList.add('live');
  const push = wide ? .46 : .2;   // on a tall phone screen a longer push bends the chairs
  const near = new Promise(ok => { if (!(navigator.connection && navigator.connection.saveData)) addEventListener('load', () => setTimeout(ok, 700)); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); ok(); } }, { rootMargin: '1600px' }).observe(walk); });
  const legs = [
    { shot: 0, vp: [.64, .50], from: .30, to: .70 },
    { shot: 1, vp: [.55, .50], from: .30, to: .62 },
    { shot: 2, vp: [.39, .44], from: .62, to: .33 }
  ];
  near.then(() => stage(box, ['stations', 'front', 'mural'])).then(({ draw }) => {
    let at = 0;
    const leg = (i, t) => {
      const l = legs[i], k = ease(clamp(t));
      return { shot: l.shot, vp: l.vp, fx: l.from + (l.to - l.from) * k, fy: .5, go: .02 + push * clamp(t, 0, 1.15), side: push * .1 * (.5 - clamp(t)) };
    };
    runner(box, () => {
      const r = walk.getBoundingClientRect();
      const goal = clamp((parseFloat(getComputedStyle(box).top) - r.top) / (r.height - box.offsetHeight));
      at += (goal - at) * .12;
      const x = at * 3, i = Math.min(2, Math.floor(x)), t = x - i, fade = .16;
      const j = Math.min(2, i + 1);
      const m = i < 2 ? ease(clamp((t - (1 - fade)) / fade)) : 0;
      draw(leg(i, t), leg(j, (t - 1) * .9), m);
      return Math.abs(goal - at) > .0004;
    })();
  }).catch(() => { walk.classList.remove('live'); plainShop(); });

  /* The service picture leans slightly toward the pointer. */
  const pv = document.getElementById('preview'), frame = pv.firstElementChild;
  pv.addEventListener('pointermove', e => {
    const b = pv.getBoundingClientRect();
    frame.style.transform = `rotateY(${((e.clientX - b.left) / b.width - .5) * 9}deg) rotateX(${(.5 - (e.clientY - b.top) / b.height) * 6}deg)`;
  });
  pv.addEventListener('pointerleave', () => { frame.style.transform = ''; });
})();
