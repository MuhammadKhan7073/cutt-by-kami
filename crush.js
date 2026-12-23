/* Crush by Kami, the screen: draws the board, plays the steps from crush-core.js, menus, progress.
   Quick combos: every clear adds a link. Move again before the bar runs out and the chain keeps growing. */
(() => {
  const box = document.querySelector('#crushBox');
  if (!box || !window.CrushCore || !window.CrushLevels) return;
  const C = window.CrushCore, LEVELS = window.CrushLevels.list, q = s => document.querySelector(s);
  const cv = q('#crushCanvas'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = window.CrushFX({ calm }), S = 100;
  const NAMES = ['hair', 'scissors', 'comb', 'blade', 'clippers', 'brush'];
  const TINT = ['#a8703f', '#f08a2c', '#f2c230', '#9fd8f0', '#d8543a', '#e0489a'], CREAM = '#f6ead6';
  const PICS = [...NAMES, 'hat', 'knot', 'gum', 'clip', 'gold', 'foam'];
  const GIFT = 10, linkTime = () => Math.max(1100, 2600 - links * 130);      // longer chains need quicker hands
  const TEACH = {
    swap: ['Line up three', 'Swap two pieces that touch. Three of a kind in a line get crushed.', 't0'],
    run: ['Match four', 'Four in a line makes a clipper run. Crush it and it shaves the whole line.', 'run'],
    foam: ['Shaving foam', 'Match on top of the foam to wipe it off.', 'foam'],
    knot: ['Tangled knots', 'Knots block the way. Match right next to one to cut it.', 'knot'],
    order: ['One customer at a time', 'Only the first order counts. Save the rest for later.', 'order'],
    gold: ['Golden scissors', 'Clear the pieces under them. Bring them down to the floor.', 'gold'],
    clip: ['Clipped pieces', 'A clipped piece cannot move. Match it to open the clip.', 'clip'],
    blast: ['Make an L or a T', 'Five in a corner makes a foam bomb. It clears everything around it.', 'bomb'],
    gum: ['Gum in the hair', 'It grows after every move, unless you cut some. Cut it fast.', 'gum'],
    timer: ['Waiting customers', 'Crush the piece before its number ends. If not, you lose 3 moves and get a knot.', 'timer'],
    flip: ['Upside down', 'Every 4 moves the shop flips and everything falls the other way. Plan for it.', 'flip'],
    hat: ["Kami's bucket hat", 'Five in a straight line. Swap the hat with any piece and that kind is gone.', 'hat']
  };
  const HARD = { 13: 'Swap two power pieces with each other. The blast is much bigger.', 14: 'Open the clips first. Then bring the gold down.', 15: 'The gum is hungry. Go for it from the first move.', 16: 'Knots and waiting customers together.',
    17: 'The same order comes twice. Save your power pieces.', 18: 'Foam under clips. Every piece counts twice.', 19: 'Gold on top, gum at the bottom. Which one first?', 20: "Everything at once. This is Kami's chair." };
  const POWERNAME = { h: 'Clipper run', v: 'Clipper run', b: 'Foam bomb', hat: 'Bucket hat' };
  const TROUBLE = { knot: 'New knots!', clip: 'Clips! Those pieces are stuck.', gum: 'Gum! Cut it before it grows.', timer: 'Customers are waiting now.', flip: 'From now on the shop flips.' };

  /* ---------- progress ---------- */
  let prog = { open: 1, stars: {}, best: {}, endless: 0, orders: 0, sound: true, lost: {} };
  try { prog = { ...prog, ...JSON.parse(localStorage.getItem('cbk-crush') || '{}') }; } catch (e) {}
  for (const k of ['stars', 'best', 'lost']) if (!prog[k] || typeof prog[k] !== 'object') prog[k] = {};
  if (!(prog.held && prog.held.g && Array.isArray(prog.held.g.pc) && prog.held.g.pc.length === C.N && prog.held.kit && prog.held.name && (prog.held.n === 'e' || LEVELS[prog.held.n - 1]))) prog.held = null;
  prog.open = Math.min(20, Math.max(1, prog.open | 0));
  const keep = () => { try { localStorage.setItem('cbk-crush', JSON.stringify(prog)); } catch (e) {} };

  /* ---------- pictures ---------- */
  const pic = {}, small = {};
  let loading;
  const load = () => loading || (loading = Promise.all(PICS.map(n => new Promise((ok, bad) => {
    const i = new Image(); i.onload = () => { pic[n] = i; ok(); }; i.onerror = () => bad(Error(n)); i.src = `assets/crush/${n}.webp`;
  }))).then(() => { for (const n of PICS) small[n] = paper(S, S, g => { g.imageSmoothingQuality = 'high'; if (n === 'hat') g.drawImage(pic.hat, -13, -11, 126, 126); else g.drawImage(pic[n], 0, 0, S, S); }); specials(); }).catch(e => { loading = null; throw e; }));
  function paper(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (paint) paint(c.getContext('2d')); return c; }
  /* power pieces: the piece itself, with shaving light through it or foam round it */
  function specials() {
    const arrow = (g, x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(15, 0); g.lineTo(-7, -17); g.lineTo(-7, 17); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#17110d'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore(); };
    NAMES.forEach((n, t) => {
      small[n + 'h'] = paper(S, S, g => { const r = g.createLinearGradient(0, 20, 0, 80); r.addColorStop(0, 'rgba(255,240,205,0)'); r.addColorStop(.5, 'rgba(255,240,205,.95)'); r.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = r; g.fillRect(2, 20, 96, 60); g.drawImage(pic[n], 14, 14, 72, 72); arrow(g, 83, 50, 0); arrow(g, 17, 50, Math.PI); });
      small[n + 'v'] = paper(S, S, g => { const r = g.createLinearGradient(20, 0, 80, 0); r.addColorStop(0, 'rgba(255,240,205,0)'); r.addColorStop(.5, 'rgba(255,240,205,.95)'); r.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = r; g.fillRect(20, 2, 60, 96); g.drawImage(pic[n], 14, 14, 72, 72); arrow(g, 50, 17, -Math.PI / 2); arrow(g, 50, 83, Math.PI / 2); });
      small[n + 'b'] = paper(S, S, g => {
        const puffs = (r, c) => { g.fillStyle = c; g.beginPath(); for (let a = 0; a < 9; a++) { const x = 50 + Math.cos(a * .698) * 33, y = 50 + Math.sin(a * .698) * 33; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); };
        puffs(16, '#17110d'); puffs(13, '#fff8ea'); g.fillStyle = TINT[t]; g.beginPath(); g.arc(50, 50, 33, 0, 7); g.fill(); g.drawImage(pic[n], 17, 17, 66, 66);
      });
    });
  }
  const pieceArt = p => p.p === 'hat' ? small.hat : p.t === C.GOLD ? small.gold : small[NAMES[p.t] + (p.p || '')];

  /* ---------- the board on screen ---------- */
  let g = null, level = null, view = null, sprites = new Map(), back = null, cells = null;
  let state = 'menu', busy = false, queued = null, sel = -1, cursor = -1, showCursor = false, armed = false, hint = null, idle = 0;
  let clock = 0, last = 0, raf = 0, waits = [], links = 0, linkLeft = 0, gifted = 0, lastSpot = null, streak = 0, shout = 0, kit = {}, run = 0, shown = 0, lamp = 0, frame = 0;
  const wait = ms => new Promise(r => waits.push([clock + ms, r]));
  const mid = i => [C.xy(i)[0] * S + 50, C.xy(i)[1] * S + 50];

  function paintBack() {
    cells = new Path2D();
    back = paper(700, 800, b => {
      b.fillStyle = '#17240f'; b.fillRect(0, 0, 700, 800);
      for (let i = 0; i < C.N; i++) {
        if (g.hole[i]) continue;
        const [x, y] = C.xy(i); cells.rect(x * S, y * S, S, S);
        b.fillStyle = (x + y) % 2 ? '#2f4a2a' : '#35532f'; b.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
        b.fillStyle = 'rgba(246,234,214,.05)'; b.beginPath(); b.arc(x * S + 50, y * S + 50, 9, 0, 7); b.fill();   // the shop ceiling dots
      }
    });
  }
  /* sprite list follows a snapshot; how it moves there is up to the step */
  function sync(snap, how, spawn) {
    view = snap; const seen = new Set(); let longest = 0;
    snap.pc.forEach((p, i) => {
      if (!p) return; seen.add(p.id);
      const [x, y] = C.xy(i); let s = sprites.get(p.id);
      if (!s) { s = { x, y, k: 1 }; if (spawn && spawn[p.id]) s.y = view.dir > 0 ? -spawn[p.id] : C.H - 1 + spawn[p.id]; else if (how === 'clear') { s.pop = clock; } sprites.set(p.id, s); }
      if (p.p && !s.piece?.p && s.piece) s.pop = clock;
      s.piece = p; s.dead = 0;
      if (s.x !== x || s.y !== y) {
        const d = Math.hypot(x - s.x, y - s.y);
        s.from = [s.x, s.y]; s.to = [x, y]; s.at = clock; s.how = how;
        s.for = how === 'fall' ? 90 + 95 * Math.sqrt(d) : how === 'shuffle' ? 380 : 130; longest = Math.max(longest, s.for);
      }
    });
    for (const [id, s] of sprites) if (!seen.has(id) && !s.dead) s.dead = clock;
    return longest;
  }
  function stepSprites() {
    for (const [id, s] of sprites) {
      if (s.dead && clock - s.dead > 170) { sprites.delete(id); continue; }
      if (!s.to) continue;
      const u = Math.min(1, (clock - s.at) / s.for), e = s.how === 'fall' ? u * u * (1.6 - .6 * u) : 1 - (1 - u) ** 3;
      s.x = s.from[0] + (s.to[0] - s.from[0]) * e; s.y = s.from[1] + (s.to[1] - s.from[1]) * e;
      if (u >= 1) { if (s.how === 'fall') s.land = clock; s.to = null; }
    }
  }
  function badge(x, y, text, hot) {
    cx.beginPath(); cx.arc(x, y, 21, 0, 7); cx.fillStyle = hot ? '#b8432b' : '#17110d'; cx.fill(); cx.lineWidth = 4; cx.strokeStyle = CREAM; cx.stroke();
    cx.fillStyle = '#fff'; cx.font = '700 28px Figtree, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, x, y + 2);
  }
  function drawSprite(s) {
    const p = s.piece; let k = 1, sy = 1, dx = 0;
    if (s.dead) { const u = (clock - s.dead) / 170; k = u < .3 ? 1 + u : 1.3 * (1 - (u - .3) / .7); }
    if (s.pop) { const u = (clock - s.pop) / 260; if (u >= 1) s.pop = 0; else k *= u < .5 ? .3 + u * 2 : 1.3 - (u - .5) * .6; }
    if (s.land && !calm) { const u = (clock - s.land) / 170; if (u >= 1) s.land = 0; else sy = 1 - Math.sin(u * Math.PI) * .13; }
    const i = C.at(Math.round(s.x), Math.round(s.y)), x = s.x * S + 50, y = s.y * S + 50;
    if (hint && !s.to && hint.includes(i)) { const w = Math.sin(clock / 90); if (calm) k *= 1.08; else { dx = w * 5; k *= 1.05; } }
    if (sel === i && !s.dead) k *= 1.1 + (calm ? 0 : Math.sin(clock / 110) * .03);
    if (p.p && !s.dead && !calm) k *= 1 + Math.sin(clock / 170 + s.x) * .035;
    const w = 94 * k, h = 94 * k * sy, art = pieceArt(p);
    if (!art) return;
    if (p.p === 'hat' && !s.dead) { cx.globalAlpha = .55 + Math.sin(clock / 200) * .2; cx.drawImage(halo, x - 75, y - 75, 150, 150); cx.globalAlpha = 1; }
    if (s.dead) cx.globalAlpha = Math.max(0, 1 - (clock - s.dead) / 200);
    cx.drawImage(art, x - w / 2 + dx, y - h / 2 + (94 - 94 * sy) / 2, w, h); cx.globalAlpha = 1;
    if (p.clip && !s.dead) { cx.fillStyle = 'rgba(13,14,13,.34)'; cx.fillRect(x - 49, y - 49, 98, 98); cx.drawImage(small.clip, x - 14, y - 46, 62, 62); }
    if (p.n && !s.dead) badge(x + 27, y + 27, p.n, p.n < 4);
  }
  const halo = paper(150, 150, b => { const r = b.createRadialGradient(75, 75, 10, 75, 75, 75); r.addColorStop(0, 'rgba(255,208,130,.95)'); r.addColorStop(1, 'rgba(255,208,130,0)'); b.fillStyle = r; b.fillRect(0, 0, 150, 150); });

  function draw() {
    if (!view || !small.hair) return;
    const c = fx.cam();
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#17240f'; cx.fillRect(0, 0, 700, 800);
    cx.save(); cx.translate(350 + c.x, 400 + c.y); cx.scale(c.zoom, c.zoom); cx.translate(-350, -400);
    cx.drawImage(back, 0, 0);
    if (level.flip || g.flip) {            // which way things fall now
      cx.fillStyle = 'rgba(246,234,214,.2)'; const d = view.dir, o = calm ? 0 : (clock / 14) % 200;
      for (let y = -200; y < 1000; y += 200) { const yy = d > 0 ? y + o : 800 - y - o; cx.beginPath(); cx.moveTo(200, yy); cx.lineTo(350, yy + 90 * d); cx.lineTo(500, yy); cx.lineTo(500, yy + 50 * d); cx.lineTo(350, yy + 140 * d); cx.lineTo(200, yy + 50 * d); cx.fill(); }
    }
    for (let i = 0; i < C.N; i++) if (view.foam[i]) { const [x, y] = C.xy(i); cx.globalAlpha = view.foam[i] > 1 ? 1 : .6; cx.drawImage(small.foam, x * S, y * S, S, S); cx.globalAlpha = 1; if (view.foam[i] > 1) { cx.lineWidth = 5; cx.strokeStyle = '#fffaf0'; cx.strokeRect(x * S + 5, y * S + 5, 90, 90); } }
    if (sel >= 0) { const [x, y] = C.xy(sel); cx.fillStyle = 'rgba(246,234,214,.3)'; cx.fillRect(x * S + 2, y * S + 2, 96, 96); }
    fx.under(cx);
    cx.save(); cx.clip(cells);
    for (const s of sprites.values()) if (!s.dead) drawSprite(s);
    for (const s of sprites.values()) if (s.dead) drawSprite(s);
    view.block.forEach((b, i) => {
      if (!b) return; const [x, y] = mid(i), w = b.k === 'gum' ? 98 + (calm ? 0 : Math.sin(clock / 300 + i) * 4) : 96;
      cx.drawImage(small[b.k], x - w / 2, y - w / 2, w, w);
      if (b.n > 1) for (let d = 0; d < b.n; d++) { cx.beginPath(); cx.arc(x - (b.n - 1) * 12 + d * 24, y + 36, 9, 0, 7); cx.fillStyle = '#f0c36a'; cx.fill(); cx.lineWidth = 4; cx.strokeStyle = '#17110d'; cx.stroke(); }
    });
    cx.restore();
    if (view.goals.some(v => v.k === 'gold')) for (let x = 0; x < C.W; x++) for (let y = view.dir > 0 ? 7 : 0; y >= 0 && y < 8; y -= view.dir) {
      const i = C.at(x, y); if (g.hole[i]) continue;
      const by = view.dir > 0 ? y * S + 94 : y * S + 6; cx.strokeStyle = '#ffd36e'; cx.lineWidth = 9; cx.lineCap = 'round'; cx.globalAlpha = .8 + (calm ? .2 : Math.sin(clock / 260 + x) * .2);
      cx.beginPath(); cx.moveTo(x * S + 28, by - 14 * view.dir); cx.lineTo(x * S + 50, by); cx.lineTo(x * S + 72, by - 14 * view.dir); cx.stroke(); cx.globalAlpha = 1; break;
    }
    if (armed || (showCursor && cursor >= 0)) {
      cx.lineWidth = 6; cx.strokeStyle = armed ? '#ff9a3c' : '#fff'; cx.setLineDash(armed ? [18, 12] : []);
      if (showCursor && cursor >= 0) { const [x, y] = C.xy(cursor); cx.strokeRect(x * S + 5, y * S + 5, 90, 90); } else cx.strokeRect(6, 6, 688, 788);
      cx.setLineDash([]);
    }
    fx.over(cx); cx.restore();
  }

  function tick(t) {
    raf = 0; if (state !== 'play' && state !== 'ending') return;
    const dt = Math.min(50, t - last || 16); last = t; clock += dt;
    if (waits.length) { const due = waits.filter(w => w[0] <= clock); waits = waits.filter(w => w[0] > clock); due.forEach(w => w[1]()); }
    if (noteT && clock > noteT) { noteT = 0; standing(); }
    if (!busy && links) { linkLeft -= dt; if (linkLeft <= 0) cool(); }
    if (!busy && state === 'play') { idle += dt; if (level.n < 4 && idle > 7000 && !hint) hint = C.moves(g)[0] || null; }
    q('#crushMeter i').style.transform = `scaleX(${links ? Math.max(0, busy ? 1 : linkLeft / linkTime()) : 0})`;
    stepSprites(); fx.update(dt / 1000);
    if (shown !== view.score) { const d = view.score - shown; shown += Math.abs(d) < 8 ? d : Math.ceil(d * .18); q('#crushScore').textContent = shown.toLocaleString('en-PK'); }
    if (busy || fx.busy() || sel >= 0 || hint || ++frame % 3 === 0) draw();    // calm board: draw less, prog battery
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && (state === 'play' || state === 'ending')) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function cool() { links = 0; gifted = 0; streak = shout = 0; lastSpot = null; fx.heat(0); box.classList.remove('hot'); }

  /* ---------- hud ---------- */
  function icon(k, size = 56) {
    return paper(size, size, b => {
      const im = k[0] === 't' && k.length === 2 ? pic[NAMES[k[1]]] : pic[k]; b.imageSmoothingQuality = 'high';
      if (k === 'timer') { b.drawImage(pic.hair, 0, 0, size * .86, size * .86); b.fillStyle = '#b8432b'; b.beginPath(); b.arc(size * .7, size * .7, size * .27, 0, 7); b.fill(); b.lineWidth = size * .05; b.strokeStyle = CREAM; b.stroke(); b.lineWidth = size * .06; b.lineCap = 'round'; b.strokeStyle = '#fff'; b.beginPath(); b.moveTo(size * .7, size * .56); b.lineTo(size * .7, size * .71); b.lineTo(size * .8, size * .76); b.stroke(); }
      else if (im) b.drawImage(im, 0, 0, size, size);
    });
  }
  const WORD = { foam: 'foam', knot: 'knots', gum: 'gum', clip: 'clips', gold: 'golden scissors', timer: 'waiting customers' };
  const word = k => WORD[k] || { t0: 'hair', t1: 'scissors', t2: 'combs', t3: 'blades', t4: 'clippers', t5: 'brushes' }[k];
  function goals(ul, snap, all) {
    const from = all ? 0 : Math.max(0, Math.min(snap.order, snap.orders.length - 3)), list = [...snap.goals.map(v => [v, false]), ...snap.orders.slice(from).map((o, i) => [o, i + from > snap.order])];
    const key = list.map(([v, w]) => v.k + w).join() + from;
    if (ul.dataset.key !== key) {
      ul.dataset.key = key;
      ul.replaceChildren(...list.map(([v, w]) => { const li = document.createElement('li'); if (w) li.className = 'wait'; li.append(icon(v.k), document.createElement('b')); return li; }));
    }
    list.forEach(([v], i) => {
      const li = ul.children[i], b = li.lastChild, left = v.need - v.got, was = Number(b.textContent);
      if (String(left) !== b.textContent) { b.textContent = left; li.setAttribute('aria-label', `${left} ${word(v.k)} left`); if (was > left && !calm && li.firstChild.animate) li.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 260); }
      li.classList.toggle('done', left <= 0);
    });
  }
  function hud() {
    goals(q('#crushGoals'), view);
    const m = q('#crushMoves'); m.textContent = view.moves; m.classList.toggle('low', view.moves < 6); m.nextSibling.textContent = view.moves === 1 ? ' move' : ' moves';
    for (const b of document.querySelectorAll('#crushTools [data-power]')) { const n = kit[b.dataset.power] || 0; b.querySelector('small').textContent = n; b.disabled = !n; b.setAttribute('aria-pressed', String(b.dataset.power === 'snip' && armed)); }
  }
  let noteT = 0;
  const note = (t, ms = 2600) => { q('#crushNote').textContent = t; noteT = clock + ms; };
  const standing = () => { if (clock < noteT) return; const f = g.flip ? g.flip - g.turn % g.flip : 0; q('#crushNote').textContent = armed ? 'Tap the piece to snip.' : f ? (f === 1 ? 'The shop flips after this move.' : `The shop flips in ${f} moves.`) : ''; };

  /* ---------- playing the steps ---------- */
  async function play(steps) {
    const me = run; busy = true; hint = null; idle = 0; sel = -1;
    const alive = () => me === run;
    for (const s of steps) {
      if (!alive()) return;
      if (s.type === 'bad') {
        fx.sound.bad(); const A = sprites.get(view.pc[s.a]?.id), B = sprites.get(view.pc[s.b]?.id), a = C.xy(s.a), b = C.xy(s.b);
        if (A && B) { const go = (v, f, t) => { v.from = f; v.to = t; v.at = clock; v.for = 110; v.how = 'swap'; }; go(A, a, b); go(B, b, a); await wait(120); if (!alive()) return; go(A, b, a); go(B, a, b); await wait(120); }
        continue;
      }
      if (s.type === 'swap') { fx.sound.swap(); sync(s.snap, 'swap'); hud(); await wait(125); continue; }
      if (s.type === 'clear') { await clear(s); if (!alive()) return; continue; }
      if (s.type === 'fall') {
        const ms = sync(s.snap, 'fall', s.spawn); if (s.gold) { fx.sound.star(1); note('Golden scissors are down!'); } hud();
        await wait(ms * .92 + 20); if (!alive()) return; continue;
      }
      if (s.type === 'order') { note(s.more ? `Order ${s.n} done. ${s.more} more moves.` : 'Order done. Next customer!', 3200); fx.sound.star(2); sync(s.snap, 'swap'); hud(); continue; }
      if (s.type === 'gum') { const [x, y] = mid(s.i); sync(s.snap, 'swap'); fx.burst(x, y, '#f58fb8', 1); note('The gum is growing!'); hud(); await wait(140); continue; }
      if (s.type === 'walkout') { sync(s.snap, 'swap'); s.cells.forEach(i => fx.burst(...mid(i), '#b8432b', 3)); fx.sound.bad(); note('A customer walked out. 3 moves lost.', 3600); hud(); await wait(350); continue; }
      if (s.type === 'customer') { sync(s.snap, 'swap'); fx.sound.tick(); note('Someone is waiting. Watch the number.'); hud(); continue; }
      if (s.type === 'flip') { note('Upside down!'); fx.blast(350, 400, 420, 4); fx.sound.special('b'); sync(s.snap, 'swap'); await wait(260); continue; }
      if (s.type === 'trouble') { note(TROUBLE[s.what], 3600); sync(s.snap, 'swap'); fx.sound.tick(); hud(); await wait(200); continue; }
      if (s.type === 'gift') { const [x, y] = mid(s.i); sync(s.snap, 'swap'); fx.burst(x, y, '#f0c36a', 6); fx.sound.star(2); note('Quick hands! Free power piece.', 3200); await wait(160); continue; }
      if (s.type === 'shuffle') { note(s.auto ? 'No move left, so Kami mixed the board.' : 'Mixed.'); fx.sound.swap(); const ms = sync(s.snap, 'shuffle'); await wait(ms + 20); continue; }
      if (s.type === 'end') { hud(); await wait(260); if (alive()) finish(s.won); return; }
    }
    if (!alive()) return;
    if (links >= GIFT && !gifted && !g.over) { gifted = 1; return play(C.power(g, 'gift')); }
    busy = false; linkLeft = linkTime(); standing(); hud();
    if (queued) { const [a, b] = queued; queued = null; swap(a, b); }
  }

  async function clear(s) {
    links++; const pow = Math.min(8, links), hot = links >= 5;
    fx.heat(Math.min(1, (links - 1) / 7)); box.classList.toggle('hot', hot);
    fx.sound.match(links, s.cleared.length);
    let cxy = [0, 0], n = 0;
    (s.groups || []).forEach(gr => {
      const pts = gr.cells.map(mid); pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const m = [pts.reduce((v, p) => v + p[0], 0) / pts.length, pts.reduce((v, p) => v + p[1], 0) / pts.length];
      if (lastSpot && links > 1) fx.link([lastSpot, m], '#ffcf8a', pow);      // chain to chain
      fx.link(pts, TINT[gr.t], pow); lastSpot = m; cxy[0] += m[0]; cxy[1] += m[1]; n++;
    });
    // power pieces go off one after another
    let late = 0;
    for (const f of s.fx) {
      const [x, y] = mid(f.i), me = run, go = () => {
        if (me !== run) return;
        fx.sound.special(f.k === 'bb' ? 'b' : f.k);
        if (f.k === 'h' || f.k === 'v') fx.beam(f.k, x, y, pow + 1); else if (f.k === 'hat') fx.hat(x, y, f.targets.map(mid), pow + 2); else fx.blast(x, y, f.k === 'bb' ? 300 : 190, pow + 1);
      };
      if (late) wait(late).then(go); else go();
      late = Math.min(420, late + 70); if (!n) { cxy = [x, y]; lastSpot = [x, y]; }
    }
    const big = s.fx.length > 0, top = s.cleared.length > 24 ? 2 : 1;
    s.cleared.forEach((c, i) => { if (i % top === 0) fx.burst(...mid(c.i), TINT[c.t] || '#f0c36a', big ? Math.min(8, pow + 1) : pow); });
    s.broke.forEach(b => fx.burst(...mid(b.i), b.k === 'gum' ? '#f58fb8' : b.k === 'foam' ? '#fffaf0' : '#d4b68c', 2));
    if (shout > 1) { fx.shout(shout); fx.sound.shout(shout); if (navigator.vibrate && !calm) navigator.vibrate([20, 30, Math.min(70, 20 + shout * 8)]); }
    const loud = shout > 1; shout = 0;
    if (links > 1) { fx.combo(links, n ? cxy[0] / n : 350, n ? cxy[1] / n : 380); fx.sound.combo(links); if (!loud) if (navigator.vibrate && !calm) navigator.vibrate(Math.min(40, 8 + links * 4)); }
    if (s.made.length) note(`${POWERNAME[s.made[0].p]}!`, 1500);
    if (s.combo && s.combo.includes('+') && !s.combo.includes('one')) note('Power on power!', 2200);
    if (s.fx.some(f => f.k === 'hat')) { await wait(calm ? 120 : 300); }
    sync(s.snap, 'clear'); hud();
    await wait(Math.max(95, 170 - links * 8) + (big ? 90 : 0));
  }

  function swap(a, b) {
    if (state !== 'play') return;
    if (busy) { queued = [a, b]; return; }
    sel = -1; const steps = C.move(g, a, b);
    if (steps[0] && steps[0].type === 'bad') cool(); else shout = ++streak;      // quick moves by hand only, falling pieces do not count
    if (g.over === 'won') bank(true);
    play(steps);
  }

  /* ---------- finger, mouse and keys ---------- */
  let down = null;
  const cellAt = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * C.W), y = Math.floor((e.clientY - r.top) / r.height * C.H); return C.at(x, y); };
  function tapCell(i) {
    if (i < 0 || g.hole[i]) return;
    if (armed) { if (!busy) { armed = false; const steps = C.power(g, 'snip', i); if (steps.length) { kit.snip--; if (g.over === 'won') bank(true); play(steps); } hud(); standing(); } return; }
    if (sel >= 0 && C.near(sel).includes(i)) return swap(sel, i);
    sel = sel === i ? -1 : i; if (sel >= 0) fx.sound.tick();
  }
  cv.addEventListener('pointerdown', e => {
    if (state !== 'play' || (e.pointerType === 'mouse' && e.button)) return;
    fx.sound.unlock(); showCursor = false; idle = 0; hint = null;
    down = { i: cellAt(e), x: e.clientX, y: e.clientY, id: e.pointerId }; cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!down || down.id !== e.pointerId || state !== 'play' || armed) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y, far = cv.getBoundingClientRect().width / C.W * .34;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return;
    const [x, y] = C.xy(down.i), flat = Math.abs(dx) > Math.abs(dy), j = C.at(x + (flat ? Math.sign(dx) : 0), y + (flat ? 0 : Math.sign(dy))), i = down.i;
    down = null; if (i >= 0 && j >= 0) swap(i, j);
  });
  cv.addEventListener('pointerup', e => { if (down && down.id === e.pointerId) { const i = down.i; down = null; tapCell(i); } });
  cv.addEventListener('pointercancel', () => { down = null; });
  cv.addEventListener('keydown', e => {
    if (state !== 'play') return;
    if (e.key === 'Escape') { if (armed || sel >= 0) { armed = false; sel = -1; hud(); } else menu(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d && e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault(); fx.sound.unlock(); idle = 0; hint = null;
    if (cursor < 0) cursor = 24; else if (d) { const [x, y] = C.xy(cursor), j = C.at(x + d[0], y + d[1]); if (j >= 0) { if (sel === cursor) swap(cursor, j); cursor = j; } } else tapCell(cursor);
    showCursor = true;
  });
  q('#crushTools').addEventListener('click', e => {
    const b = e.target.closest('[data-power]'); if (!b || state !== 'play' || busy) return;
    const k = b.dataset.power; fx.sound.unlock();
    if (k === 'snip') { armed = !armed; sel = -1; noteT = 0; standing(); hud(); return; }
    if (!kit[k]) return; kit[k]--;
    if (k === 'shuffle') play(C.power(g, 'shuffle')); else { hint = best(); idle = 0; hud(); }
  });
  /* hint: look one move ahead and take the most useful of a few */
  function best() {
    const left = s => s.goals.reduce((n, v) => n + v.need - v.got, 0) + s.orders.slice(s.order).reduce((n, v) => n + v.need - v.got, 0);
    let top = -1e9, m = null;
    for (const [a, b] of C.moves(g).slice(0, 26)) { const t = structuredClone(g); t.quiet = true; const was = left(t), st = C.move(t, a, b), v = was - left(t) + st.reduce((n, s) => n + (s.made ? s.made.length * 2 : 0), 0); if (v > top) { top = v; m = [a, b]; } }
    return m;
  }

  /* ---------- panels ---------- */
  const PANELS = ['#crushMenu', '#crushLevels', '#crushIntro', '#crushOver'];
  const show = id => PANELS.forEach(p => { q(p).hidden = p !== id; });
  /* an unfinished level waits for you, also after the page was closed */
  function hold() { if (g && (state === 'play' || state === 'ending' || (state === 'intro' && resumed))) { prog.held = g.over ? null : { n: g.endless ? 'e' : level.n, g, kit, name: q('#crushLevel').textContent }; keep(); } }
  function menu() {
    hold(); run++; if (g && g.endless) record(); state = 'menu'; busy = false; queued = null; armed = false; fx.clear(); cool(); box.classList.remove('playing');
    const done = Object.keys(prog.stars).length;
    q('#crushPlay').textContent = prog.held ? `Continue ${prog.held.name.toLowerCase()}` : done >= 20 ? 'Play level 20 again' : `Play level ${Math.min(20, prog.open)}`; q('#crushNote').textContent = '';
    show('#crushMenu');
  }
  function levels() {
    q('#crushGrid').replaceChildren(...LEVELS.map(l => {
      const li = document.createElement('li'), b = document.createElement('button'), shut = l.n > prog.open, st = prog.stars[l.n] || 0;
      b.type = 'button'; b.className = 'level' + (shut ? ' locked' : l.n === prog.open ? ' now' : ''); b.disabled = shut; const no = document.createElement('span'); no.className = 'n'; no.textContent = l.n; b.append(no);
      b.setAttribute('aria-label', `Level ${l.n}${shut ? ', locked' : st ? `, ${st} of 3 stars` : ''}`);
      for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.className = i < st ? 's on' : 's'; b.append(s); }
      b.addEventListener('click', () => open(l, null, b)); li.append(b); return li;
    }));
    show('#crushLevels'); (q('#crushGrid .now') || q('#crushBack')).focus({ preventScroll: true });
  }
  let opening = false, resumed = false;
  async function open(l, held, tapped) {
    if (opening) return; opening = true; try { await enter(l, held, tapped); } finally { opening = false; }
  }
  async function enter(l, held, b = q('#crushPlay')) {
    const was = [...b.childNodes], back = () => b.replaceChildren(...was); fx.sound.unlock(); fx.sound.mute(!prog.sound);
    if (!small.hair) b.textContent = 'Loading';
    try { await load(); } catch (e) { back(); show('#crushMenu'); q('#crushNote').textContent = 'The pieces did not load. Check your internet and try again.'; return; }
    fx.sound.voices();
    back(); run++; level = l; state = 'intro'; resumed = !!held; busy = false; queued = null; armed = false; sel = cursor = -1; hint = null; waits = []; sprites.clear(); fx.clear(); cool();
    g = held ? held.g : C.create(l, Math.random() * 2 ** 31 | 0); prog.held = null; keep(); paintBack(); view = C.snap(g); sync(view, 'swap'); shown = held ? g.score : 0; clock += 1;
    kit = held ? held.kit : { snip: (prog.lost[l.n] || 0) > 2 ? 2 : 1, shuffle: 1, hint: 3 };
    q('#crushLevel').textContent = l.endless ? 'Endless' : `Level ${l.n}`; q('#crushScore').textContent = shown.toLocaleString('en-PK'); noteT = 0; q('#crushGoals').dataset.key = ''; hud(); standing(); draw();
    const t = l.endless ? ['Endless', 'Finish orders to win more moves. It keeps getting worse. How long can you last?', 'hat'] : TEACH[l.teach] || [`Level ${l.n}`, HARD[l.n], l.n === 20 ? 'hat' : null];
    q('#crushNewName').textContent = t[0]; q('#crushNewText').textContent = t[1];
    const art = q('#crushNewArt'), a = art.getContext('2d'); a.clearRect(0, 0, 200, 200); art.hidden = !t[2];
    if (t[2]) { const im = { run: small.clippersh, bomb: small.brushb, order: null, flip: null }[t[2]] || pic[t[2]] || (t[2] === 'timer' ? icon('timer', 200) : null) || (t[2] === 't0' ? pic.hair : null); if (im) a.drawImage(im, 0, 0, 200, 200); else if (t[2] === 'order') [0, 1, 3].forEach((k, i) => { a.globalAlpha = i ? .45 : 1; a.drawImage(pic[NAMES[k]], [0, 88, 144][i], [55, 78, 92][i], [92, 64, 50][i], [92, 64, 50][i]); }); else { a.fillStyle = CREAM; for (const [y, d] of [[84, -1], [116, 1]]) { a.beginPath(); a.moveTo(40, y); a.lineTo(100, y + 70 * d); a.lineTo(160, y); a.fill(); } } a.globalAlpha = 1; }
    const ul = q('#crushIntroGoals'); ul.dataset.key = ''; goals(ul, view, !l.endless);
    q('#crushStart').textContent = held ? 'Continue' : 'Start';
    box.classList.add('playing'); show('#crushIntro'); q('#crushStart').focus({ preventScroll: true });
    q('.crush-box').scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' });
  }
  function start() { fx.sound.unlock(); show(''); state = 'play'; idle = 0; busy = false; cv.focus({ preventScroll: true }); wake(); }

  function record() { const nu = g.score > prog.endless; if (nu) prog.endless = g.score; prog.orders = Math.max(prog.orders, g.order); keep(); return nu; }
  /* saved the moment the game is decided, so quitting during the show loses nothing */
  function bank(won) {
    if (level.endless) return 0;
    if (!won) { if (g.banked !== 2) prog.lost[level.n] = (prog.lost[level.n] || 0) + 1; g.banked = 2; keep(); return 0; }
    const m = g.moves, st = m >= Math.ceil(level.moves * .28) ? 3 : m >= Math.ceil(level.moves * .1) ? 2 : 1;
    prog.stars[level.n] = Math.max(prog.stars[level.n] || 0, st); prog.open = Math.max(prog.open, Math.min(20, level.n + 1)); prog.lost[level.n] = 0; g.banked = 1; keep(); return st;
  }
  async function finish(won) {
    const me = run; state = 'ending'; const st = bank(won); cool(); noteT = 0; q('#crushNote').textContent = '';
    if (won) {
      const m = g.moves;
      note(m ? 'Final cut!' : 'Done!', 4000);
      for (let i = 0; i < Math.min(m, 10); i++) { const c = Math.random() * C.N | 0; if (!g.hole[c]) fx.burst(...mid(c), TINT[i % 6], 4 + i / 3); fx.sound.match(i + 1, 3); q('#crushMoves').textContent = Math.max(0, m - i - 1); await wait(85); if (me !== run) return; }
      q('#crushMoves').textContent = 0;
      g.score += m * 150; view.score = g.score; fx.win(); fx.sound.win(); await wait(900); if (me !== run) return;
    } else { fx.sound.lose(); await wait(500); if (me !== run) return; }
    busy = false; const old = level.endless ? prog.endless : prog.best[level.n] || 0; if (level.endless) record(); else if (won) prog.best[level.n] = Math.max(old, g.score); keep();
    const left = [...g.goals, ...g.orders.slice(g.order)].filter(v => v.got < v.need), n = left.reduce((a, v) => a + v.need - v.got, 0);
    q('#crushStars').hidden = !!level.endless || !won;
    q('#crushOverTitle').textContent = level.endless ? g.score.toLocaleString('en-PK') : won ? (level.n === 20 ? 'All 20 done!' : ['', 'Done', 'Sharp', 'Perfect cut'][st]) : 'Out of moves';
    q('#crushOverText').textContent = level.endless ? (g.order === 1 ? '1 order finished.' : `${g.order} orders finished.`) : won ? `${g.score.toLocaleString('en-PK')} points.${level.n === 20 ? ' Now try endless.' : ''}` : n <= 6 && left.length === 1 ? `So close. Only ${n} ${word(left[0].k)} left.` : `Still to do: ${left.slice(0, 3).map(v => `${v.need - v.got} ${word(v.k)}`).join(', ')}.`;
    q('#crushBest').textContent = (won || level.endless) && g.score > old ? 'New best' : old ? `Your best is ${old.toLocaleString('en-PK')}` : '';
    q('#crushNext').hidden = !won; q('#crushNext').textContent = level.n === 20 ? 'Endless' : 'Next level'; q('#crushRetry').textContent = won ? 'Play again' : 'Try again';
    q('#crushRetry').className = won ? 'plain-button' : 'cut-button'; q('#crushBook').hidden = !won && !level.endless;
    [...q('#crushStars').children].forEach(s => s.classList.remove('on')); show('#crushOver'); (won ? q('#crushNext') : q('#crushRetry')).focus({ preventScroll: true });
    for (let i = 0; i < st; i++) { await wait(260); if (me !== run) return; q('#crushStars').children[i].classList.add('on'); fx.sound.star(i); }
    await wait(1800); if (me === run) state = 'over';
  }

  /* ---------- a picture to send to friends ---------- */
  async function card() {
    const cover = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'assets/crush/cover.webp'; });
    const c = paper(1080, 1350, b => {
      b.fillStyle = '#17240f'; b.fillRect(0, 0, 1080, 1350); if (cover) b.drawImage(cover, 0, 0, 700, 640, 0, 0, 1080, 987);
      const f = b.createLinearGradient(0, 640, 0, 990); f.addColorStop(0, 'rgba(23,36,15,0)'); f.addColorStop(1, '#17240f'); b.fillStyle = f; b.fillRect(0, 640, 1080, 360);
      b.textAlign = 'center'; b.fillStyle = CREAM; b.font = '700 60px Figtree, Arial, sans-serif'; b.fillText(level.endless ? 'Crush by Kami, endless' : `Crush by Kami, level ${level.n}`, 540, 940);
      b.fillStyle = '#f0c36a'; b.font = '700 170px Figtree, Arial, sans-serif'; b.fillText(g.score.toLocaleString('en-PK'), 540, 1110);
      b.fillStyle = CREAM; b.font = '600 52px Figtree, Arial, sans-serif'; b.fillText('Can you beat me?', 540, 1205); b.fillStyle = '#c9c0b0'; b.font = '400 36px Figtree, Arial, sans-serif'; b.fillText('Cutt by Kami, Defence View Phase 2, Karachi', 540, 1290);
    });
    return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
  q('#crushShare').addEventListener('click', async () => {
    const text = `${level.endless ? `I made ${g.score.toLocaleString('en-PK')} points in endless` : `I made ${g.score.toLocaleString('en-PK')} points on level ${level.n}`} of Crush by Kami. Can you beat me? ${location.origin + location.pathname}#crush`;
    try {
      const f = new File([await card()], 'crush-by-kami.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], text });
      if (navigator.share) return await navigator.share({ text });
    } catch (e) { if (e.name === 'AbortError') return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
  q('#crushBook').addEventListener('click', () => { selected.add('haircut'); save(); refresh(true); sheet.showModal(); });
  const on = (id, f) => q(id).addEventListener('click', f);
  on('#crushPlay', () => { const h = prog.held; if (h) open(h.n === 'e' ? window.CrushLevels.endless : LEVELS[h.n - 1], h); else open(LEVELS[Math.min(20, prog.open) - 1]); }); on('#crushEndless', () => open(window.CrushLevels.endless, null, q('#crushEndless'))); on('#crushEndless2', () => open(window.CrushLevels.endless, null, q('#crushEndless2')));
  on('#crushLevelsBtn', levels); on('#crushBack', menu); on('#crushStart', start); on('#crushToMenu', menu); on('#crushQuit', menu);
  on('#crushRetry', () => open(level)); on('#crushNext', () => open(level.n === 20 ? window.CrushLevels.endless : LEVELS[level.n]));
  const soundText = () => { const b = q('#crushSound'); b.setAttribute('aria-pressed', String(prog.sound)); b.textContent = prog.sound ? 'Sound on' : 'Sound off'; };
  on('#crushSound', () => { prog.sound = !prog.sound; fx.sound.unlock(); fx.sound.mute(!prog.sound); keep(); soundText(); });

  /* pause when out of sight, carry on when back */
  const halt = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  addEventListener('pagehide', () => { hold(); if (g && g.endless) record(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { halt(); hold(); } else { if (state !== 'menu') prog.held = null; wake(); } });   // phones often close a page without 'pagehide'
  new IntersectionObserver(([e]) => { const p = state !== 'menu'; if (e.isIntersecting) { if (p) box.classList.add('playing'); wake(); } else { halt(); box.classList.remove('playing'); } }).observe(cv);
  new IntersectionObserver(([e]) => document.body.classList.toggle('at-game', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe(q('#game'));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); load().catch(() => {}); } }, { rootMargin: '600px' }).observe(box);
  window.CrushGame = { leave: menu, get state() { return { state, busy, links, streak, game: g, sel }; }, open, start, swap };
  soundText(); menu();
})();
