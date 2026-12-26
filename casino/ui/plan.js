// One street in every town, from one end to the other: buildings side by side along a pavement, a road in front of them, and
// whatever the place looks at on the far side of it. The towns and districts are one long line, left to right.
// Nothing here draws, so the tests can walk every street.
import { zone } from './zones.js';
/** The road through your life, from marble to concrete. Walking off one end of a street puts you on the next. */
export const LINE = ['capital', 'airport', 'town', 'harbour', 'prison'];
const rng = (n) => () => { n |= 0; n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* What stands where, left to right. B is a big plot, h a house, G a green (G* a paved one), ~ a river, _ a gap. More plots join on
   at both ends until there are `big` of them. It is one city for the whole game: every chapter the same street, longer and grander. */
const STREET = 'church B police B doctor G B media B property B store _ bank B work home _ casino diner B box hq B pawn _ B crime ~ laundry B pell';
const age = (name, tint, big, swap = (x) => x) => ({ name, sort: 'river', tint, big, row: STREET.split(' ').map(swap).filter(Boolean).join(' ') });
export const TOWNS = [
  age('The Flats', '#8a8060', 19, (x) => (x === 'crime' ? '' : x)), age('New Flats', '#86866e', 21), age('Flats City', '#7f8a63', 23, (x) => (x === 'G' ? 'G*' : x)),
  age('Grand Flats', '#7a8a5c', 24, (x) => (x === 'G' ? 'G*' : x)), age('Royal Flats', '#7a8f5a', 25, (x) => (x === 'G' ? 'G*' : x)), age('Imperial Flats', '#6f8f58', 26, (x) => (x === 'G' ? 'G*' : x)),
];
const WIDE = { home: 224, casino: 290, work: 212, hq: 256, lot: 212, bank: 236, crime: 194, box: 226, property: 200, police: 206, church: 172, pell: 220, diner: 206, laundry: 178, pawn: 186, doctor: 186, store: 226, media: 226, terminal: 420, hangar: 250, canteen: 200, visitors: 210, bail: 190, hotel: 230, freight: 240, hall: 230, villas: 200, tavern: 210, market: 210, cityhall: 330, courthouse: 300, gala: 280, precinct: 250, club: 230, docks: 300, blackmkt: 250, fishmkt: 270, marina: 280, lighthouse: 170, gaol: 760 };

/** A bent line through the points, one point about every 22 units. */
export function bend(p) {
  const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 22)); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } }
  out.push(p.at(-1)); return out;
}
/** Buckets of points, so "how far is the nearest road" is quick to ask thousands of times. */
const near = (lines, S = 160) => { const m = new Map(); for (const l of lines) for (const [x, y] of l.line) { const k = Math.floor(x / S) + ',' + Math.floor(y / S); (m.get(k) || m.set(k, []).get(k)).push([x, y, l]); } return (x, y, pad) => { const a = Math.floor(x / S), b = Math.floor(y / S); let best = null, d = 1e9; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const [u, v, l] of m.get(i + ',' + j) || []) { const q = Math.hypot(u - x, v - y) - l.w / 2; if (q < d) { d = q; best = l; } } return d < pad ? best : null; }; };

const made = [];
/** Longer rows get their extra plots at both ends in turn, with a house now and then. */
const fill = (T, n) => { const row = T.row.split(' '), r = rng(n * 31 + 7); let i = 0; for (let k = row.filter((x) => x === 'B').length; k < T.big; k++, i++) { const add = i % 3 === 2 ? ['h', 'B'] : ['B']; if (i % 2) row.push(...add); else row.unshift(...add.reverse()); } if (r() < 2 && !T.bare) { row.push('h'); row.unshift('h'); } return row; };
/** One street, worked out once: { roads, water, spots, slots, gaps, ... }. A person is about 118 tall. */
export function plan(n) {
  const Z = typeof n === 'string' ? zone(n) : null, key = Z ? n : Math.max(0, Math.min(5, n | 0)); if (made[key]) return made[key];
  const T = Z || TOWNS[key], no = Z ? Z.n : key, r = rng(no * 97 + 5), sea = !!T.sea && T.shore !== 0, H = 668, TOP = T.TOP || 360, B = T.B || (sea ? 420 : 450), w = sea ? 76 : 100, RY = B + 44 + w / 2;
  const spots = {}, slots = [], taken = [], greens = [], gaps = [], rivers = [], row = fill(T, no); let x = (T.exits ? T.exits.left : 1) ? 250 : 120;
  for (const k of row) {
    if (k === '_') { gaps.push({ x: x + 95, w: 190 }); x += 190; continue; } if (k === '~') { rivers.push(x + 120); x += 240; continue; }
    if (k[0] === 'G') { greens.push([x + 205, B - 34, 176, 42, ...(k[1] ? ['fountain'] : [])]); x += 410; continue; }
    const id = WIDE[k] ? k : null, big = k === 'B', wide = id ? WIDE[k] : big ? [226, 190, 176][Math.floor(r() * 3)] : 140, q = { x: Math.round(x + wide / 2), y: k === 'gaol' ? B - 62 : B, w: wide }; x += wide + 14 + Math.round(r() * 16);
    if (id) { spots[id] = q; taken.push({ ...q, h: 250, id }); } else { const t = { ...q, h: big ? 245 : 225, big: big ? 1 : 0 }; slots.push(t); taken.push(t); }
  }
  const W = Math.round(x + ((T.exits ? T.exits.right : 1) ? 230 : 100)), line = (y, k) => bend([[-60, y], [W * .33, y], [W * .66, y], [W + 60, y]]).map(([u, v]) => [u, v + (k ? Math.sin(u / 260) * k : 0)]);
  const roads = [{ id: 'main', kind: 'road', w, line: line(RY) }, ...(T.runway ? [{ id: 'runway', kind: 'lane', quiet: true, w: 58, line: line(T.runway) }] : [])];
  const water = rivers.map((u, i) => ({ w: 150 + i, p: [], line: bend([[u - 14, TOP - 40], [u + 12, B], [u - 8, RY], [u + 10, H + 50]]) })); if (sea) { const Y = B + w + 100, area = []; for (let u = -80; u <= W + 80; u += 90) area.push([u, Y + Math.sin(u / 170) * 5]); water.push({ area: [...area, [W + 80, H + 80], [-80, H + 80]], y: Y }); }
  if (T.home && T.home !== 'home') spots.home = spots[T.home]; const mid = spots.home, far = (a) => Math.abs(a.x - mid.x); slots.sort((a, b) => b.big - a.big || far(a) - far(b));
  const onRoad = near(roads), wet = (u, v, pad = 0) => water.some((q) => (q.area ? v - 5 > q.y - pad : q.line.some(([a, b]) => Math.abs(a - u) < q.w / 2 + pad && Math.abs(b - v) < 16)));
  const greenAt = (u, v, pad = 0) => greens.find(([a, b, c, d]) => ((u - a) / (c + pad)) ** 2 + ((v - b) / (d + pad)) ** 2 < 1);
  // ground nobody built on, all of it between the backs of the houses and the pavement
  const open = (u, v, pad = 30) => u > 40 && u < W - 40 && v > TOP + 6 && v < B + 4 && !wet(u, v, pad) && !(T.fence && v < T.fence + 40) && !taken.some((t) => Math.abs(t.x - u) < t.w / 2 + pad);
  const seen = (u, v) => !taken.some((t) => Math.abs(t.x - u) < t.w / 2 - 6 && v < t.y && v > t.y - t.h * .8);
  // S: how fine the ground is felt. The pavement is the only place to stand, and it is all one piece
  const S = 20, cols = Math.ceil(W / S), rows = Math.ceil(H / S), grid = new Uint8Array(cols * rows); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u = i * S + 10, v = j * S + 10; if (u > 24 && u < W - 24 && v >= B + 30 && v < B + 70) grid[j * cols + i] = 1; }
  const P = { ...T, n: no, W, H, TOP, B, RY, roads, water, rail: T.rail && !sea ? line(TOP + 34, 6) : null, greens, gaps, spots, slots, taken, onRoad, wet, open, seen, onGreen: greenAt, grid, cols, rows, S, r }; P.ways = ways(P); return made[key] = P;
}
/** What is past each end of a street. The districts name their own. */
export const OUT = { left: 'airport', right: 'harbour' };
/** Where the street runs out: { side, to, x, y, w }. */
function ways(P) { return Object.entries(P.exits || OUT).map(([side, to]) => ({ side, to, w: P.roads[0].w, ...settle(P, { x: side === 'left' ? 40 : P.W - 40, y: P.B + 50 }), edge: true })); }
/** The streets between here and there, in order. */
export function way(from, to) { const a = LINE.indexOf(from || 'town'), b = LINE.indexOf(to || 'town'); if (a < 0 || b < 0) return []; const out = []; for (let i = a; i !== b;) out.push(LINE[i += Math.sign(b - a)]); return out; }
/** A few steps in from the end of a road. */
export const INWARD = { left: [90, 0], right: [-90, 0] };
const cell = (P, x, y) => { const i = Math.floor(x / P.S), j = Math.floor(y / P.S); return i < 0 || j < 0 || i >= P.cols || j >= P.rows ? 0 : P.grid[j * P.cols + i]; };
export const canStand = (P, x, y) => cell(P, x, y) > 0;
/** Pulls any point to the nearest place a person can stand. */
export function settle(P, p) {
  if (canStand(P, p.x, p.y)) return { x: p.x, y: p.y }; const S = P.S, a = Math.floor(p.x / S), b = Math.floor(p.y / S); let best = null, d = 1e9;
  for (let r = 1; r < 170 && (!best || r * S < d + S); r++) for (let i = -r; i <= r; i++) for (const j of Math.abs(i) === r ? Array.from({ length: 2 * r + 1 }, (_, k) => k - r) : [-r, r]) { const x = (a + i) * S + S / 2, y = (b + j) * S + S / 2; if (cell(P, x, y)) { const q = Math.hypot(x - p.x, y - p.y); if (q < d) { d = q; best = { x, y }; } } }
  return best || { x: P.spots.home.x, y: P.spots.home.y + 34 };
}
const COST = [0, 1, 1.9];
/** The corners to turn on the way from a to b. Roads are quicker than grass, so people keep to them. */
export function route(P, a, b) {
  const { S, cols, rows, grid } = P, id = (p) => Math.floor(p.y / S) * cols + Math.floor(p.x / S), A = id(a), B = id(b), at = (c) => ({ x: (c % cols) * S + S / 2, y: Math.floor(c / cols) * S + S / 2 }); if (A === B) return [b];
  const g = new Float32Array(grid.length).fill(1e9), was = new Int32Array(grid.length).fill(-1), heap = [], bx = B % cols, by = Math.floor(B / cols), push = (f, c) => { let i = heap.push([f, c]) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const k = (i - 1) >> 1; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } }, pop = () => { const top = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= heap[i][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
  g[A] = 0; push(0, A); while (heap.length) { const [f, c] = pop(), i = c % cols, j = Math.floor(c / cols); if (c === B) break; if (f - Math.hypot(i - bx, j - by) > g[c] + .01) continue; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { if (!u && !v || i + u < 0 || i + u >= cols || j + v < 0 || j + v >= rows) continue; const m = c + v * cols + u; if (!grid[m] || (u && v && (!grid[c + u] || !grid[c + v * cols]))) continue; const q = g[c] + (u && v ? 1.414 : 1) * COST[grid[m]]; if (q < g[m] - 1e-4) { g[m] = q; was[m] = c; push(q + Math.hypot(i + u - bx, j + v - by), m); } } }
  if (was[B] < 0) return [b]; const all = []; for (let c = B; c >= 0; c = was[c]) all.unshift(c); const pts = all.map(at); pts[0] = a; pts[pts.length - 1] = b;
  // pull the string tight wherever a straight line is no worse than the steps it replaces
  const line = (p, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(d / 5); let t = 0; for (let k = 1; k < n; k++) { const c = cell(P, p.x + (q.x - p.x) * k / n, p.y + (q.y - p.y) * k / n); if (!c) return 1e9; t += COST[c]; } return t / Math.max(1, n - 1) * d / S; };
  const out = []; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 90); while (j > i + 1 && line(pts[i], pts[j]) > g[all[j]] - g[all[i]] + .6) j--; if (!i && line(a, pts[j]) >= 1e9) out.push(at(A)); if (j === pts.length - 1 && line(i ? pts[i] : a, b) >= 1e9) out.push(at(B)); out.push(pts[j]); i = j; } return out;
}
