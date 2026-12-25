// Puzzle makers for the shift games. Pure, so tests can prove every puzzle has a solution. `R` returns 0..1.
export const pick = (R, a) => a[Math.floor(R() * a.length)];
export const shuffle = (R, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const near = (n, c) => [c % n ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1, c - n, c + n].filter((x) => x >= 0 && x < n * n);
export const adjacent = (n, a, b) => near(n, a).includes(b);
function dist(n, walls, from) { const d = { [from]: 0 }, q = [from]; for (const c of q) for (const x of near(n, c)) if (!(x in d) && !walls.includes(x)) { d[x] = d[c] + 1; q.push(x); } return d; }
/** An n by n town with walls and stops. par: fewest moves to visit every stop from `start`; best: one such order. */
export function town(R, n = 5, stops = 4, walls = 6) {
  for (;;) {
    const c = shuffle(R, [...Array(n * n).keys()]), t = { n, start: c[0], stops: c.slice(1, 1 + stops), walls: c.slice(1 + stops, 1 + stops + walls) };
    const all = dist(n, t.walls, t.start); if (t.stops.some((x) => !(x in all))) continue;
    t.par = Infinity;
    const go = (at, left, sum, order) => { if (sum >= t.par) return; if (!left.length) { t.par = sum; t.best = order; return; } const d = dist(n, t.walls, at); for (const x of left) go(x, left.filter((y) => y !== x), sum + d[x], [...order, x]); };
    go(t.start, t.stops, 0, []);
    return t;
  }
}
export function stepTowards(t, from, to) { const d = dist(t.n, t.walls, to); return near(t.n, from).filter((x) => x in d).sort((a, b) => d[a] - d[b])[0]; }

// Pipe tiles are 4-bit masks: up 1, right 2, down 4, left 8.
export const turn = (m) => ((m << 1) | (m >> 3)) & 15;
/** n by n pipes, water enters at the left of row `inRow` and must leave at the right of row `outRow`. */
export function pipes(R, n = 4, most = 11) {
  const inRow = Math.floor(R() * n), outRow = Math.floor(R() * n);
  let path; do { path = [inRow * n]; while (path.at(-1) !== outRow * n + n - 1) { const o = near(n, path.at(-1)).filter((x) => !path.includes(x)); if (!o.length) break; path.push(pick(R, o)); } } while (path.at(-1) !== outRow * n + n - 1 || path.length > most);
  const solved = Array.from({ length: n * n }, () => pick(R, [5, 3, 3]));
  const dir = (a, b) => (b === a - n ? 1 : b === a + 1 ? 2 : b === a + n ? 4 : 8);
  path.forEach((c, i) => { solved[c] = (i ? dir(c, path[i - 1]) : 8) | (i < path.length - 1 ? dir(c, path[i + 1]) : 2); });
  const p = { n, inRow, outRow, solved, path };
  do p.tiles = solved.map((m) => { for (let i = Math.floor(R() * 4); i--;) m = turn(m); return m; }); while (flow(p).done);
  return p;
}
export function flow({ n, inRow, outRow, tiles }) {
  const wet = new Set(), q = []; if (tiles[inRow * n] & 8) q.push(inRow * n), wet.add(inRow * n);
  for (const c of q) for (const [bit, step, back, ok] of [[1, -n, 4, c >= n], [2, 1, 8, c % n < n - 1], [4, n, 1, c < n * (n - 1)], [8, -1, 2, c % n > 0]])
    if (ok && tiles[c] & bit && tiles[c + step] & back && !wet.has(c + step)) { wet.add(c + step); q.push(c + step); }
  const end = outRow * n + n - 1;
  return { wet, done: wet.has(end) && !!(tiles[end] & 2) };
}
/** Pieces of which some subset hits the target exactly. */
export function weights(R, count = 7, lo = 2, hi = 13, least = 3) {
  const w = Array.from({ length: count }, () => lo + Math.floor(R() * (hi - lo + 1))), use = shuffle(R, w.map((_, i) => i)).slice(0, least + Math.floor(R() * 2));
  return { w, use, target: use.reduce((t, i) => t + w[i], 0) };
}

/** Where a patrol walking back and forth goes next. */
export function patrolNext(t, { at, dir }) {
  for (const d of [dir, -dir]) { const c = at + d; if (c >= 0 && c < t.n * t.n && adjacent(t.n, at, c) && !t.walls.includes(c)) return { at: c, dir: d }; }
  return { at, dir };
}
export const watched = (t, cop, c) => c === cop.at || adjacent(t.n, cop.at, c);
/** Shortest list of squares (staying put allowed) that makes every stop without ever being watched, or null. */
export function cleanRoute(t, cop, most) {
  const key = (x) => `${x.at},${x.got},${x.cop.at},${x.cop.dir}`, all = (1 << t.stops.length) - 1, first = { at: t.start, got: 0, cop, path: [] }, seen = new Set([key(first)]), q = [first];
  for (const x of q) {
    if (x.got === all) return x.path;
    if (x.path.length >= most) continue;
    const next = patrolNext(t, x.cop);
    for (const to of [...near(t.n, x.at), x.at]) {
      if (t.walls.includes(to) || watched(t, next, to)) continue;
      const i = t.stops.indexOf(to), y = { at: to, got: i < 0 ? x.got : x.got | (1 << i), cop: next, path: [...x.path, to] }, k = key(y);
      if (!seen.has(k)) { seen.add(k); q.push(y); }
    }
  }
  return null;
}
/** A town with a patrol that can always be avoided. par and best describe the clean route. */
export function heist(R, stops = 4) {
  for (;;) {
    const t = town(R, 5, stops, 5), spots = shuffle(R, [...Array(25).keys()]).filter((c) => !t.walls.includes(c) && c !== t.start && !adjacent(5, c, t.start));
    for (const at of spots.slice(0, 4)) { const cop = { at, dir: 1 }; if (patrolNext(t, cop).at === at) continue; const path = cleanRoute(t, cop, t.par + 4); if (path) return { ...t, cop, path, par: path.length }; }
  }
}
/** A wavy line across a 300 by 200 sheet, as points. Later ones bend more. */
export function squiggle(R, hard = 0) {
  const a = 34 + hard * 9 + R() * 10, f = 1.1 + hard * .35 + R() * .3, p = R() * 6.28, b = 12 + R() * 8, n = 72;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [22 + t * 256, 100 + a * Math.sin(p + t * f * 6.28) + b * Math.sin(p * 2 + t * 9)]; });
}
