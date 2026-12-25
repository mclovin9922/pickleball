// Where things stand. Roads wander, houses follow the roads, and the land rises behind the town. No grid anywhere.
import { rng, CITIES } from './city.js';
export const MID = [8, 8], MAP = [-14, -14, 44, 44], SITES = 15;

// Control points for each country's old town. Every city bends them its own way.
const SHAPE = {
  bell: { roads: [[[-14, 13.5], [-4, 14.3], [4, 14], [11, 14.8], [20, 14], [31, 15]], [[4, 14], [4.4, 10.5], [6.5, 6.8], [5.8, 2], [8, -4], [6, -14]], [[-14, 5], [-4, 7.5], [1.500, 6], [6.5, 6.8], [11, 8], [17, 6], [31, 8]], [[11, 14.8], [12.8, 11.5], [11, 8], [13, 3.5], [10.5, -.5], [5.8, 2]]], sea: [[-20, 17.6], [-6, 18.4], [4, 17.4], [12, 18.6], [22, 17.6], [40, 19], [40, 60], [-20, 60]] },
  khar: { roads: [[[2.600, 8], [4, 3.8], [8.5, 2.4], [13.4, 4.2], [14.4, 9], [11.8, 13.4], [7, 14], [3.4, 12], [2.600, 8]], [[2.600, 8], [-4, 7], [-14, 9.5]], [[13.4, 4.2], [18, 1], [31, -2]], [[11.8, 13.4], [14, 18], [13, 31]], [[8.5, 2.4], [7.5, -4], [10, -14]], [[4, 3.8], [8, 8.2], [11.8, 13.4]]] },
  tama: { roads: [[[-14, 10], [-3, 11], [3, 13], [9, 12.5], [12.8, 9.300], [13.2, 4], [10, 0], [11, -6], [9, -14]], [[3, 13], [1.600, 7.5], [4.5, 3], [10, 0]], [[1.600, 7.5], [7.300, 7.7], [12.8, 9.300]], [[9, 12.5], [8, 18], [10, 31]]], sea: [[17.4, -20], [16.8, 0], [16.300, 7], [17.6, 12], [14.6, 16.5], [16, 24], [13.500, 60], [60, 60], [60, -20]] },
  aste: { roads: [[[-14, 4.5], [0, 6.8], [6, 5.6], [13, 7], [31, 4]], [[-14, 14], [0, 14.4], [7, 13], [14, 14.4], [31, 12.5]], [[2.700, 6.4], [3.200, 10], [2.700, 14], [2, 20], [3, 31]], [[11.5, 6.8], [11, 10], [11.5, 13.9]], [[6, 5.6], [4.6, 1.5], [8, -2], [12.2, .5], [13, 7]], [[8, -2], [7, -14]]], river: [[-20, 9.500], [-2, 10.4], [6, 9.300], [14, 10.6], [40, 8]], wide: 1.05 },
};
const spline = (P, step = .4) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } } out.push(P.at(-1)); return out; };
const near = (pts, x, z) => { let m = 1e9; for (const [a, b] of pts) { const d = (a - x) ** 2 + (b - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
const inPoly = (P, x, y) => { let hit = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit; return hit; };
const hash = (x, y) => { const v = Math.sin(x * 41.3 + y * 289.1) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), m = (a, b, k) => a + (b - a) * k; return m(m(hash(i, j), hash(i + 1, j), u), m(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PEAK = { bell: 5, khar: 5.5, tama: 7, aste: 10 };
/** Turn a direction into a rotation that keeps the two dressed walls towards the camera. */
const face = (dx, dz) => { const f = Math.atan2(dx, dz); return f > Math.PI / 4 ? f - Math.PI / 2 : f; };

const cache = new Map();
export function layout(land, idx) {
  const id = land + idx; if (cache.has(id)) return cache.get(id);
  const r = rng(idx * 919 + land.charCodeAt(0) * 31), K = SHAPE[land], a = r() * 6, b = r() * 6, amp = idx ? 1 : .35, flip = idx % 2 === 1;
  const warp = ([x, z]) => { const q = [x + Math.sin(z * .43 + a) * amp, z + Math.sin(x * .39 + b) * amp]; return flip ? [q[1], q[0]] : q; }, line = (P) => spline(P.map(warp));
  const roads = K.roads.map(line), all = roads.flat(), sea = K.sea ? spline(K.sea.map(warp), 1) : null, river = K.river ? line(K.river) : null, wide = K.wide || 0;
  const wet = (x, z) => { let d = 99; if (river) d = near(river, x, z) - wide; if (sea) d = Math.min(d, inPoly(sea, x, z) ? -1 : near(sea, x, z)); return d; }; // how far from water
  const height = (x, z) => {
    const back = (16 - x - z) * .7071, far = Math.hypot(x - 8, z - 8), e = Math.max(0, back - 9.5) + Math.max(0, far - 15) * .22; if (e <= 0) return 0; let h = PEAK[land] * (1 - Math.exp(-e / 7)) * (.45 + 1.1 * noise(x * .13 + idx * 9, z * .13)); if (land === 'khar') { const s = 1.5, k = h / s, f = Math.floor(k); h = (f + smooth(.35, .8, k - f)) * s; } else h += noise(x * .5, z * .5) * Math.min(1, e / 4) * .7; return h * smooth(1, 5, wet(x, z));
  };
  // ---- places you can own or enter: beside a road, facing it
  const seats = []; for (const line of roads) line.forEach((p, i) => { if (Math.hypot(p[0] - 8, p[1] - 8) > 10.4) return; const q = line[i + 1] || line[i - 1], s = line[i + 1] ? 1 : -1, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = [(q[0] - p[0]) / L * s, (q[1] - p[1]) / L * s]; for (const k of [-1, 1]) { const n = [-t[1] * k, t[0] * k], x = p[0] + n[0] * 1.72, z = p[1] + n[1] * 1.72; const f = -(n[0] + n[1]) > .1 ? 1 : -1; if (Math.hypot(x - 8, z - 8) > 10 || near(all, x, z) < 1.46 || wet(x, z) < 1.5) continue; seats.push({ x, z, r: face(-n[0] * f, -n[1] * f), door: [p[0] + n[0] * .3, p[1] + n[1] * .3], o: r() + (f < 0 ? .8 : 0) }); } });
  seats.sort((p, q) => p.o - q.o); let sites = []; for (let gap = 3.3; sites.length < SITES && gap > 1.900; gap -= .15) for (const s of seats) { if (sites.length >= SITES) break; if (sites.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > Math.max(2.350, gap))) sites.push(s); }
  // ---- everybody else's houses
  const houses = [], tall = CITIES[idx][1], fits = (x, z, R) => near(all, x, z) > R * .8 + .42 && wet(x, z) > R + .2 && sites.every((q) => Math.hypot(q.x - x, q.z - z) > R + 1.250) && houses.every((q) => Math.hypot(q.x - x, q.z - z) > (R + q.R) * .9);
  const add = (x, z, t) => { const c = Math.hypot(x - 8, z - 8), w = .85 + r() * .6, d = .8 + r() * .45, R = Math.hypot(w, d) / 2 * .88; if (!fits(x, z, R) || c > 25) return; const y = height(x, z), core = 1 - smooth(4, 15, c), steep = Math.abs(height(x + .6, z + .6) - y); if (steep > .55) return; houses.push({ x, z, y, w, d, R, r: t, h: (.5 + r() * .5) * (1 + (tall - 1) * core * (.6 + r())) + core * r() * .4, v: r(), far: c > 14 }); };
  for (const line of roads) for (let i = 1; i < line.length - 1; i += 2) { const p = line[i], q = line[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; for (const k of [-1, 1]) { if (r() < .3) continue; const n = [-t[1] * k, t[0] * k], o = 1.02 + r() * .12, s = n[0] + n[1] > 0 ? 1 : -1; add(p[0] + n[0] * o, p[1] + n[1] * o, face(n[0] * s, n[1] * s)); } }
  for (let i = 0; i < 520 && houses.length < 165; i++) { const x = -8 + r() * 32, z = -8 + r() * 32, o = near(all, x, z); if (o > 4.2) continue; let bi = 0, bd = 1e9; all.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = k; } }); const dx = x - all[bi][0], dz = z - all[bi][1], s = dx + dz > 0 ? 1 : -1; add(x, z, face(dx * s, dz * s)); }
  const trees = []; for (let i = 0; i < 1500 && trees.length < 230; i++) { const x = -13 + r() * 42, z = -13 + r() * 42, g = noise(x * .3 + 5, z * .3); if (g < .42 || near(all, x, z) < .75 || wet(x, z) < .5 || sites.some((q) => Math.hypot(q.x - x, q.z - z) < 1.5) || houses.some((q) => Math.hypot(q.x - x, q.z - z) < q.R + .22)) continue; trees.push([x, height(x, z), z, .7 + r() * .7]); }
  const lamps = []; for (const line of roads) for (let i = 4; i < line.length - 2; i += 11) { const p = line[i], q = line[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = p[0] - (q[1] - p[1]) / L * .5, z = p[1] + (q[0] - p[0]) / L * .5; if (Math.hypot(x - 8, z - 8) < 11 && wet(x, z) > .2 && near(all, x, z) > .38) lamps.push([x, z]); }
  const bridges = []; roads.forEach((l) => l.forEach((p, i) => { const q = l[i + 1]; if (q && wet(...p) < .25 && Math.hypot(p[0] - 8, p[1] - 8) < 22) bridges.push([p, q]); }));
  // ---- the way from one door to another
  const nodes = [], link = []; for (const l of roads) { let was = -1; for (const p of l) { if (Math.hypot(p[0] - 8, p[1] - 8) > 12) { was = -1; continue; } const n = nodes.push(p) - 1; link.push([]); if (was >= 0) { link[n].push(was); link[was].push(n); } was = n; } } nodes.forEach((p, i) => nodes.forEach((q, j) => { if (j > i && !link[i].includes(j) && Math.hypot(p[0] - q[0], p[1] - q[1]) < .5) { link[i].push(j); link[j].push(i); } }));
  const nearest = (x, z) => { let k = 0, m = 1e9; nodes.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } }); return [k, m]; };
  const path = (from, to) => { const s = nearest(...from)[0], e = nearest(...to)[0], cost = Array(nodes.length).fill(1e9), prev = {}, open = new Set([s]); cost[s] = 0; while (open.size) { let k = -1; for (const i of open) if (k < 0 || cost[i] < cost[k]) k = i; open.delete(k); if (k === e) break; for (const n of link[k]) { const c = cost[k] + Math.hypot(nodes[n][0] - nodes[k][0], nodes[n][1] - nodes[k][1]); if (c < cost[n]) { cost[n] = c; prev[n] = k; open.add(n); } } } if (cost[e] > 1e8) return [to]; const out = [to]; for (let k = e; k !== undefined; k = prev[k]) out.unshift(nodes[k]); if (out.length > 2) out.shift(); return out; };
  const o = { roads, sea, river, wide, wet, height, sites, houses, trees, lamps, bridges, nodes, nearest, path }; cache.set(id, o); return o;
}
