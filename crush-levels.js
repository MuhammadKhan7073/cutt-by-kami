/* The 20 levels and what each one teaches. Pieces: 0 hair, 1 scissors, 2 comb, 3 blade, 4 clippers, 5 brush.
   Tuned with a computer player, see tests/crush-bot.js. stars: moves left for 2 and 3 stars. */
(root => {
  const L = [
    { moves: 14, types: 4, goals: { t0: 30 }, teach: 'swap' },
    { moves: 22, types: 5, goals: { t1: 24, t2: 24 }, teach: 'run' },
    { moves: 16, types: 5, goals: { foam: 'all' }, teach: 'foam', map: ['.......', '.......', '..111..', '.11111.', '.11111.', '..111..', '.......', '.......'] },
    { moves: 18, types: 5, goals: { knot: 'all', t4: 24 }, teach: 'knot', map: ['.......', '.......', '.......', 'k.k.k.k', '.......', '.k.k.k.', '.......', '.......'] },
    { moves: 26, types: 5, orders: [[0, 14], [1, 14], [3, 14]], teach: 'order' },
    { moves: 22, types: 5, goals: { gold: 'all' }, teach: 'gold', map: ['#.G.G.#', '.......', '.......', '..kkk..', '.......', '.......', '.......', '#.....#'] },
    { moves: 20, types: 5, goals: { clip: 'all', t2: 28 }, teach: 'clip', map: ['.......', '.c...c.', '..c.c..', '.......', '..c.c..', '.c...c.', '.......', '.......'] },
    { moves: 28, types: 6, goals: { foam: 'all', t0: 20 }, teach: 'blast', map: ['#.....#', '.......', '1111111', '1111111', '.......', '1111111', '.......', '#.....#'] },
    { moves: 28, types: 5, goals: { gum: 'all' }, teach: 'gum', map: ['.......', '.......', '.......', '.......', '.......', 'g.....g', 'gg...gg', 'ggg.ggg'] },
    { moves: 23, types: 5, goals: { timer: 3, t4: 30 }, timer: { every: 5, n: 8 }, teach: 'timer' },
    { moves: 21, types: 5, goals: { t0: 34, t3: 34 }, flip: 4, teach: 'flip' },
    { moves: 20, types: 5, goals: { foam: 'all', knot: 'all' }, teach: 'hat', map: ['.......', '.2...2.', '..KkK..', '.k212k.', '.k212k.', '..KkK..', '.2...2.', '.......'] },
    { moves: 31, types: 6, orders: [[2, 11], [5, 11], [0, 11], [4, 11]], map: ['.......', '.......', 'k.....k', 'kk...kk', '.......', '.......', '.......', '.......'] },
    { moves: 30, types: 5, goals: { gold: 'all', clip: 'all' }, map: ['G..G..G', '.......', 'cc...cc', '.kK.Kk.', '.......', '#.....#', '##...##', '##...##'] },
    { moves: 27, types: 6, goals: { gum: 'all', foam: 'all' }, map: ['.......', '.......', '..111..', '..111..', '..111..', '.......', 'g.....g', 'gg.g.gg'] },
    { moves: 26, types: 5, goals: { timer: 4, knot: 'all' }, timer: { every: 5, n: 8 }, map: ['.......', '.......', 'K..k..K', '.......', '..K.K..', '.......', 'K..k..K', '.......'] },
    { moves: 29, types: 5, orders: [[1, 16], [3, 16], [1, 16], [0, 16]], flip: 5, map: ['.......', '..c.c..', '.......', '#..k..#', '#..k..#', '.......', '..c.c..', '.......'] },
    { moves: 30, types: 5, goals: { foam: 'all', clip: 'all' }, map: ['2.....2', '.f...f.', '..f.f..', '...X...', '..f.f..', '.f...f.', '2.....2', '.......'] },
    { moves: 24, types: 5, goals: { gold: 'all', gum: 'all' }, timer: { every: 7, n: 8 }, map: ['.G...G.', '.......', 'kk.X.kk', '.......', '.K...K.', '.......', 'gg.g.gg', 'ggggggg'] },
    { moves: 33, types: 6, orders: [[0, 16], [4, 16]], goals: { knot: 'all', foam: 'all' }, flip: 6, timer: { every: 8, n: 9 }, map: ['1.....1', '.K...K.', '..222..', '..2X2..', '..222..', '.K...K.', '1.....1', '.......'] }
  ];
  L.forEach((l, i) => { l.n = i + 1; if (l.goals && l.goals.clip === 'all') l.goals = { ...l.goals, clip: l.map.join('').replace(/[^cf]/g, '').length }; });
  root.CrushLevels = { list: L, endless: { endless: true, moves: 20, types: 5 } };
  if (typeof module !== 'undefined') module.exports = root.CrushLevels;
})(typeof window === 'undefined' ? globalThis : window);
