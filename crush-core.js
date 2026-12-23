/* Crush by Kami, the rules. No drawing here, so the same file runs in the page and in the level tests.
   Board 7 x 8. A move returns a list of steps, each with a snapshot, and crush.js plays them back.
   Map letters: . piece  # hole  1 2 foam  k K X knot (1, 2, 3 hits)  g gum  c clipped piece  f clip on foam  G golden scissors */
(root => {
  const W = 7, H = 8, N = W * H, HAT = -1, GOLD = 9;
  const xy = i => [i % W, i / W | 0], at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
  const rnd = s => { s.r = s.r + 0x6D2B79F5 | 0; let t = Math.imul(s.r ^ s.r >>> 15, 1 | s.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (s, a) => a[rnd(s) * a.length | 0];
  const near = i => { const [x, y] = xy(i); return [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].filter(j => j >= 0); };
  const plain = p => p && p.t >= 0 && p.t < 6 && !p.p && !p.clip && !p.n;
  const free = (s, i) => i >= 0 && !s.hole[i] && !s.block[i] && s.pc[i] && !s.pc[i].clip;
  const piece = (s, t) => ({ id: s.ids++, t, p: '' });

  function create(level, seed) {
    const s = { r: seed | 0, ids: 1, types: level.types, moves: level.moves, score: 0, dir: 1, turn: 0, best: 0, over: '', endless: !!level.endless,
      flip: level.flip || 0, timer: level.timer || null, hole: [], foam: [], block: [], pc: [], goals: [], orders: [], order: 0 };
    const map = (level.map || Array(H).fill('.'.repeat(W))).join('');
    for (let i = 0; i < N; i++) {
      const c = map[i];
      s.hole.push(c === '#'); s.foam.push(c === '1' || c === 'f' ? 1 : c === '2' ? 2 : 0);
      s.block.push('kKX'.includes(c) ? { k: 'knot', n: 'kKX'.indexOf(c) + 1 } : c === 'g' ? { k: 'gum', n: 1 } : null);
      let p = null;
      if (c !== '#' && !s.block[i]) {
        p = piece(s, c === 'G' ? GOLD : 0);
        if (c !== 'G') {
          const [x, y] = xy(i), bad = [];
          if (x > 1 && s.pc[i - 1] && s.pc[i - 2] && s.pc[i - 1].t === s.pc[i - 2].t) bad.push(s.pc[i - 1].t);
          if (y > 1 && s.pc[i - W] && s.pc[i - 2 * W] && s.pc[i - W].t === s.pc[i - 2 * W].t) bad.push(s.pc[i - W].t);
          do p.t = rnd(s) * s.types | 0; while (bad.includes(p.t));
          if (c === 'c' || c === 'f') p.clip = true;
        }
      }
      s.pc.push(p);
    }
    const g = level.goals || {}, sum = a => a.reduce((n, v) => n + v, 0);
    for (const k in g) {
      const need = g[k] === 'all' ? (k === 'foam' ? sum(s.foam) : k === 'gold' ? s.pc.filter(p => p && p.t === GOLD).length : s.block.filter(b => b && b.k === k).length) : g[k];
      s.goals.push({ k, need, got: 0 });
    }
    s.orders = (level.orders || []).map(([t, need]) => ({ k: 't' + t, need, got: 0 }));
    if (s.endless) while (s.orders.length < 3) s.orders.push(nextOrder(s, s.orders.length));
    if (!moves(s).length) shuffle(s);
    return s;
  }
  function nextOrder(s, n) {
    const last = s.orders.slice(-2).map(o => o.k);
    let t; do t = rnd(s) * s.types | 0; while (last.includes('t' + t));
    return { k: 't' + t, need: Math.min(26, 9 + Math.floor(n * .8)), got: 0 };
  }

  const snap = s => s.quiet ? null : ({ foam: s.foam.slice(), block: s.block.map(b => b && { ...b }), pc: s.pc.map(p => p && { ...p }), goals: s.goals.map(g => ({ ...g })), orders: s.orders.map(o => ({ ...o })), order: s.order, moves: Math.max(0, s.moves), score: s.score, dir: s.dir });
  function count(s, k, n = 1) {
    for (const g of s.goals) if (g.k === k && g.got < g.need) g.got = Math.min(g.need, g.got + n);
    const o = s.orders[s.order];
    if (o && o.k === k) o.got = Math.min(o.need, o.got + n);
  }

  /* runs of three or more, crossing runs of one kind joined */
  function matches(s) {
    const runs = [], t = i => i >= 0 && !s.block[i] && s.pc[i] && s.pc[i].t >= 0 && s.pc[i].t < 6 ? s.pc[i].t : -5;
    for (const [dx, dy] of [[1, 0], [0, 1]]) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = at(x, y), k = t(i);
      if (k < 0 || t(at(x - dx, y - dy)) === k) continue;
      const c = [i]; let n = 1;
      while (t(at(x + dx * n, y + dy * n)) === k) c.push(at(x + dx * n++, y + dy * (n - 1)));
      if (c.length > 2) runs.push({ t: k, cells: c, axis: dx ? 'h' : 'v', long: c.length, cross: -1 });
    }
    const out = [];
    for (const r of runs) {
      const o = out.find(g => g.t === r.t && r.cells.some(c => g.cells.includes(c)));
      if (!o) { out.push(r); continue; }
      o.cross = r.cells.find(c => o.cells.includes(c));
      o.cells = [...new Set([...o.cells, ...r.cells])]; o.long = Math.max(o.long, r.long);
    }
    return out;
  }

  /* one wave of clearing. seeds: [cell, 'match' | 'blast'] */
  function wave(s, seeds, chain, extra) {
    const out = { type: 'clear', chain, cleared: [], fx: [], made: [], broke: [], points: 0 }, done = new Set(), hurt = new Set(), q = seeds.slice();
    const damage = i => {
      if (hurt.has(i) || !s.block[i]) return; hurt.add(i);
      const b = s.block[i]; b.n--; out.broke.push({ i, k: b.k, left: b.n });
      if (b.n <= 0) { s.block[i] = null; count(s, b.k); out.points += 60; if (b.k === 'gum') s.gumCut = true; }
    };
    const fire = (p, i) => {
      const [x, y] = xy(i), f = { k: p.p, i, t: p.t, targets: [] };
      if (p.p === 'h') for (let a = 0; a < W; a++) f.targets.push(at(a, y));
      if (p.p === 'v') for (let a = 0; a < H; a++) f.targets.push(at(x, a));
      if (p.p === 'b') for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) f.targets.push(at(x + a, y + b));
      if (p.p === 'hat') {
        const c = Array(6).fill(0); s.pc.forEach((v, j) => { if (v && v.t >= 0 && v.t < 6 && !s.block[j]) c[v.t]++; });
        const best = c.indexOf(Math.max(...c)); s.pc.forEach((v, j) => { if (v && v.t === best && !s.block[j]) f.targets.push(j); });
      }
      f.targets = f.targets.filter(j => j >= 0 && !s.hole[j]); out.fx.push(f); f.targets.forEach(j => q.push([j, 'blast']));
      out.points += 80;
    };
    if (extra) extra(out, q, fire);
    while (q.length) {
      const [i, why] = q.shift();
      if (i < 0 || s.hole[i]) continue;
      if (s.block[i]) { if (why === 'blast') damage(i); continue; }
      const p = s.pc[i];
      if (why === 'match' && !done.has(i)) near(i).forEach(damage);
      if (!p || p.t === GOLD || done.has(i)) continue;
      done.add(i);
      if (s.foam[i]) { s.foam[i]--; count(s, 'foam'); out.points += 20; out.broke.push({ i, k: 'foam', left: s.foam[i] }); }
      if (p.clip) { p.clip = false; count(s, 'clip'); out.broke.push({ i, k: 'clip', left: 0 }); continue; }
      s.pc[i] = null; out.cleared.push({ i, t: p.t, p: p.p }); out.points += 10;
      if (p.t >= 0) count(s, 't' + p.t);
      if (p.n) { count(s, 'timer'); out.points += 100; }
      if (p.p) fire(p, i);
    }
    out.points *= Math.min(8, chain); s.score += out.points; count(s, 'score', out.points);
    return out;
  }

  /* everything falls along s.dir, slides past knots, and new pieces come in */
  function fall(s) {
    const spawn = {}, tall = Array(W).fill(0), d = s.dir; let got = 0, again = true;
    const up = i => { let [x, y] = xy(i), j; do { y -= d; j = at(x, y); } while (j >= 0 && s.hole[j]); return j; };
    const open = i => !s.hole[i] && !s.block[i] && !s.pc[i];
    while (again) {
      again = false;
      for (let r = 0; r < H; r++) for (let x = 0; x < W; x++) {
        const i = at(x, d > 0 ? H - 1 - r : r);
        if (!open(i)) continue;
        const u = up(i);
        if (u < 0) { const p = piece(s, rnd(s) * s.types | 0); s.pc[i] = p; spawn[p.id] = ++tall[x]; again = true; }
        else if (free(s, u)) { s.pc[i] = s.pc[u]; s.pc[u] = null; again = true; }
      }
      if (again) continue;
      for (let r = 0; r < H && !again; r++) for (let x = 0; x < W && !again; x++) {
        const y = d > 0 ? H - 1 - r : r, i = at(x, y);
        if (!open(i)) continue;
        const u = up(i);
        if (u < 0) continue;
        const side = [at(x - 1, y - d), at(x + 1, y - d)].filter(j => free(s, j));
        if (side.length) { const j = pick(s, side); s.pc[i] = s.pc[j]; s.pc[j] = null; again = true; }
      }
      if (again) continue;
      for (let x = 0; x < W; x++) for (let y = d > 0 ? H - 1 : 0; y >= 0 && y < H; y -= d) {
        const i = at(x, y);
        if (s.hole[i]) continue;
        if (s.pc[i] && s.pc[i].t === GOLD) { s.pc[i] = null; got++; count(s, 'gold'); s.score += 500; again = true; }
        break;
      }
    }
    return { type: 'fall', spawn, gold: got, snap: snap(s) };
  }

  function specials(s, groups, moved) {
    const out = [];
    for (const g of groups) {
      const p = g.long >= 5 ? 'hat' : g.cross >= 0 ? 'b' : g.long === 4 ? (moved ? moved.axis : g.axis === 'h' ? 'v' : 'h') : '';
      if (p) out.push({ p, t: p === 'hat' ? HAT : g.t, cells: g.cells, i: (moved && moved.cells.find(c => g.cells.includes(c))) ?? (g.cross >= 0 ? g.cross : g.cells[g.cells.length >> 1]) });
    }
    return out;
  }
  function settle(s, steps, moved, first) {
    let chain = 0;
    if (first) { steps.push(first); first.snap = snap(s); steps.push(fall(s)); chain = 1; }
    for (let guard = 0; guard < 60; guard++) {
      const groups = matches(s);
      if (!groups.length) break;
      chain++;
      const plan = specials(s, groups, chain === 1 ? moved : null);
      const w = wave(s, groups.flatMap(g => g.cells.map(c => [c, 'match'])), chain);
      w.groups = groups.map(g => ({ t: g.t, cells: g.cells }));
      for (const m of plan) {
        const i = !s.pc[m.i] && !s.block[m.i] ? m.i : m.cells.find(c => !s.pc[c] && !s.block[c]);
        if (i === undefined) continue;
        s.pc[i] = { id: s.ids++, t: m.t, p: m.p }; w.made.push({ i, p: m.p }); s.score += 50;
      }
      w.snap = snap(s); steps.push(w); steps.push(fall(s));
    }
    s.best = Math.max(s.best, chain);
    return chain;
  }

  function orders(s, steps) {
    while (s.orders[s.order] && s.orders[s.order].got >= s.orders[s.order].need) {
      s.order++; s.score += 250;
      if (s.endless) {
        const more = Math.max(6, 9 - Math.floor(s.order / 5)); s.moves += more;
        s.orders.push(nextOrder(s, s.orders.length));
        steps.push({ type: 'order', n: s.order, more, snap: snap(s) });
        trouble(s, steps);
      } else steps.push({ type: 'order', n: s.order, more: 0, snap: snap(s) });
    }
  }
  /* endless mode turns nastier with every order */
  function trouble(s, steps) {
    const n = s.order, spots = () => s.pc.map((p, i) => plain(p) ? i : -1).filter(i => i >= 0);
    const put = (k, c) => { for (let a = 0; a < c; a++) { const o = spots(); if (o.length < 24) return; const i = pick(s, o); if (k === 'clip') s.pc[i].clip = true; else { s.block[i] = { k, n: k === 'knot' ? Math.min(3, 1 + (n / 8 | 0)) : 1 }; s.pc[i] = null; } } };
    let what = '';
    if (n === 4) { s.types = 6; }
    if (n >= 2 && n % 3 === 2) { put('knot', 2 + (n > 8)); what = 'knot'; }
    if (n >= 3 && n % 3 === 0) { put('clip', 3); what = 'clip'; }
    if (n >= 7 && n % 6 === 1) { put('gum', 1); what = 'gum'; }
    if (n >= 5 && !s.timer) { s.timer = { every: 9, n: 9 }; what = 'timer'; }
    if (n >= 10 && !s.flip) { s.flip = 8; what = 'flip'; }
    if (what) steps.push({ type: 'trouble', what, snap: snap(s) });
  }

  const won = s => !s.endless && s.goals.every(g => g.got >= g.need) && s.order >= s.orders.length;

  function endTurn(s, steps) {
    orders(s, steps);
    if (won(s)) { s.over = 'won'; steps.push({ type: 'end', won: true, snap: snap(s) }); return steps; }
    s.turn++;
    // gum creeps when nobody cut any
    const gum = s.block.map((b, i) => b && b.k === 'gum' ? i : -1).filter(i => i >= 0);
    if (gum.length && !s.gumCut && (!s.endless || s.turn % 2 === 0)) {
      const to = gum.flatMap(i => near(i).filter(j => plain(s.pc[j]) && !s.block[j]));
      if (to.length) {
        const i = pick(s, to); s.pc[i] = null; s.block[i] = { k: 'gum', n: 1 };
        const g = s.goals.find(v => v.k === 'gum'); if (g) g.need++;
        steps.push({ type: 'gum', i, snap: snap(s) });
      }
    }
    s.gumCut = false;
    // waiting customers lose patience
    let gone = null;
    s.pc.forEach((p, i) => { if (p && p.n && --p.n <= 0) (gone = gone || []).push(i); });
    if (gone) { for (const i of gone) { s.pc[i] = null; s.block[i] = { k: 'knot', n: 2 }; const g = s.goals.find(v => v.k === 'knot'); if (g) g.need++; s.moves -= 3; s.owed = (s.owed || 0) + 1; } steps.push({ type: 'walkout', cells: gone, snap: snap(s) }); }
    if (s.timer && (s.turn % s.timer.every === 0 || s.owed)) {      // whoever walked out is replaced
      s.owed = 0;
      const o = s.pc.map((p, i) => plain(p) ? i : -1).filter(i => i >= 0);
      if (o.length) { const i = pick(s, o); s.pc[i].n = s.timer.n; steps.push({ type: 'customer', i, snap: snap(s) }); }
    }
    if (s.flip && s.turn % s.flip === 0) {
      s.dir = -s.dir; steps.push({ type: 'flip', dir: s.dir, snap: snap(s) });
      steps.push(fall(s)); settle(s, steps, null, null); orders(s, steps);
      if (won(s)) { s.over = 'won'; steps.push({ type: 'end', won: true, snap: snap(s) }); return steps; }
    }
    if (s.moves <= 0) { s.moves = 0; s.over = 'lost'; steps.push({ type: 'end', won: false, snap: snap(s) }); return steps; }
    unstick(s, steps);
    return steps;
  }
  /* no move left: mix, and if even that cannot help, the game is over */
  function unstick(s, steps) {
    if (moves(s).length) return;
    shuffle(s); steps.push({ type: 'shuffle', auto: true, snap: snap(s) });
    if (!moves(s).length) { s.over = 'lost'; steps.push({ type: 'end', won: false, snap: snap(s) }); }
  }

  function legal(s, a, b) {
    if (!free(s, a) || !free(s, b) || !near(a).includes(b)) return false;
    const p = s.pc[a], q = s.pc[b];
    if (p.p === 'hat' || q.p === 'hat') return p.t !== GOLD && q.t !== GOLD;
    if (p.p && q.p) return true;
    if (p.t === q.t) return false;
    s.pc[a] = q; s.pc[b] = p;
    const line = i => {
      const [x, y] = xy(i), t = s.pc[i].t; if (t < 0 || t > 5) return false;
      const run = (dx, dy) => { let n = 0; for (let k = 1; ; k++) { const j = at(x + dx * k, y + dy * k); if (j < 0 || s.block[j] || !s.pc[j] || s.pc[j].t !== t) return n; n++; } };
      return run(1, 0) + run(-1, 0) > 1 || run(0, 1) + run(0, -1) > 1;
    };
    const ok = line(a) || line(b);
    s.pc[a] = p; s.pc[b] = q;
    return ok;
  }
  function moves(s) {
    const out = [];
    for (let i = 0; i < N; i++) { const [x, y] = xy(i); for (const j of [at(x + 1, y), at(x, y + 1)]) if (j >= 0 && legal(s, i, j)) out.push([i, j]); }
    return out;
  }
  function shuffle(s) {
    const spots = s.pc.map((p, i) => plain(p) ? i : -1).filter(i => i >= 0);
    for (let k = 0; k < 3000; k++) {
      const ps = spots.map(i => s.pc[i]);
      for (let a = ps.length - 1; a > 0; a--) { const b = rnd(s) * (a + 1) | 0; [ps[a], ps[b]] = [ps[b], ps[a]]; }
      if (k > 200) ps.forEach(p => { p.t = rnd(s) * s.types | 0; });
      spots.forEach((i, n) => { s.pc[i] = ps[n]; });
      if (!matches(s).length && moves(s).length) return true;
    }
    return false;
  }

  function move(s, a, b) {
    if (s.over) return [];
    if (!legal(s, a, b)) return [{ type: 'bad', a, b }];
    const p = s.pc[a], q = s.pc[b], steps = [];
    s.moves--;
    s.pc[a] = q; s.pc[b] = p;
    steps.push({ type: 'swap', a, b, snap: snap(s) });
    const axis = Math.abs(a - b) === 1 ? 'h' : 'v';
    let first = null;
    if (p.p === 'hat' || q.p === 'hat' || (p.p && q.p)) first = wave(s, [], 1, (out, queue, fire) => {
      const [x, y] = xy(b), gone = i => { const v = s.pc[i]; s.pc[i] = null; out.cleared.push({ i, t: v.t, p: v.p }); if (v.t >= 0) count(s, 't' + v.t); if (s.foam[i]) { s.foam[i]--; count(s, 'foam'); } };
      const f = (k, targets, i = b) => { targets = targets.filter(j => j >= 0 && !s.hole[j]); out.fx.push({ k, i, t: p.t, targets }); targets.forEach(j => queue.push([j, 'blast'])); };
      const row = r => [...Array(W).keys()].map(v => at(v, r)), col = c => [...Array(H).keys()].map(v => at(c, v)), all = [...Array(N).keys()];
      out.combo = [p.p, q.p].map(v => v || 'one').sort().join('+');
      if (p.p === 'hat' && q.p === 'hat') { gone(a); gone(b); f('hat', all); out.points += 1000; }
      else if (p.p === 'hat' || q.p === 'hat') {
        const other = p.p === 'hat' ? q : p; gone(p.p === 'hat' ? b : a);
        const cells = all.filter(i => s.pc[i] && !s.block[i] && s.pc[i].t === other.t);
        if (other.p) cells.forEach(i => { if (!s.pc[i].p && !s.pc[i].clip) s.pc[i].p = other.p === 'b' ? 'b' : rnd(s) < .5 ? 'h' : 'v'; });
        f('hat', cells); out.points += 200;
      } else {
        const kinds = p.p + q.p; gone(a); gone(b); out.points += 300;
        if (kinds === 'bb') { const c = []; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) c.push(at(x + i, y + j)); f('bb', c); }
        else if (kinds.includes('b')) for (let k = -1; k < 2; k++) { if (y + k >= 0 && y + k < H) f('h', row(y + k), at(x, y + k)); if (x + k >= 0 && x + k < W) f('v', col(x + k), at(x + k, y)); }
        else { f('h', row(y)); f('v', col(x)); }
      }
    });
    const chain = settle(s, steps, { axis, cells: [b, a] }, first);
    steps.chain = chain;
    return endTurn(s, steps);
  }

  /* helpers a player may use, none costs a move */
  function power(s, kind, i) {
    if (s.over) return [];
    const steps = [];
    if (kind === 'shuffle') { shuffle(s); steps.push({ type: 'shuffle', snap: snap(s) }); return steps; }
    if (kind === 'gift') {      // a power piece for a long quick combo
      const o = s.pc.map((p, j) => plain(p) ? j : -1).filter(j => j >= 0);
      if (!o.length) return [];
      const j = pick(s, o); s.pc[j].p = rnd(s) < .4 ? 'b' : rnd(s) < .5 ? 'h' : 'v';
      steps.push({ type: 'gift', i: j, snap: snap(s) }); return steps;
    }
    if (i < 0 || s.hole[i] || (!s.block[i] && (!s.pc[i] || s.pc[i].t === GOLD))) return [];
    settle(s, steps, null, wave(s, [[i, 'blast']], 1)); orders(s, steps);
    if (won(s)) { s.over = 'won'; steps.push({ type: 'end', won: true, snap: snap(s) }); }
    else unstick(s, steps);
    return steps;
  }

  root.CrushCore = { W, H, N, HAT, GOLD, xy, at, near, create, move, moves, legal, matches, power, snap, won };
  if (typeof module !== 'undefined') module.exports = root.CrushCore;
})(typeof window === 'undefined' ? globalThis : window);
