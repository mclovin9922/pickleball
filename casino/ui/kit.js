// Everything on screen is cut from paper: a shape, its grain, a pale cut edge and a soft shadow on the sheet behind.
export const rng = (n) => () => { n |= 0; n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let K = 1, grain; const store = new Map();
/** Draws f at k pixels to the unit. */
export const at = (k, f) => { const was = K; K = k; try { return f(); } finally { K = was; } };
const paper = () => { if (grain) return grain; const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(7); c.width = c.height = 256; for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? `rgba(255,250,235,${r() * .11})` : `rgba(20,12,4,${r() * .12})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.3; g.strokeStyle = r() < .5 ? 'rgba(255,250,235,.1)' : 'rgba(20,12,4,.09)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); } return grain = c; };
export const mix = (a, b, f) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
/** Draw once at the right size, then reuse. box is [left, top, right, bottom] in paper units. */
export function sheet(c, key, box, draw) {
  key += K; let q = store.get(key); if (!q) { const [a, b, x, y] = box; q = document.createElement('canvas'); q.width = Math.ceil((x - a) * K); q.height = Math.ceil((y - b) * K); const g = q.getContext('2d'); g.scale(K, K); g.translate(-a, -b); draw(g); store.set(key, q); }
  c.drawImage(q, box[0], box[1], box[2] - box[0], box[3] - box[1]);
}
const seedOf = (p) => Math.round(p.reduce((n, [x, y]) => n * 1.7 + x * 3 + y * 7, 11)) | 0;
/** Scissors never cut quite straight. */
export function rough(p, amt = 1.1, step = 34) { const r = rng(seedOf(p)), out = []; p.forEach(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(X - x, Y - y) / step)); for (let k = 0; k < n; k++) { const f = k / n; out.push([x + (X - x) * f + (r() - .5) * amt * 2, y + (Y - y) * f + (r() - .5) * amt * 2]); } }); return out; }
const trace = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
export function cut(c, pts, col, o = {}) {
  const p = o.neat ? pts : rough(pts, o.amt ?? 1.1, o.step), B = bounds(p);
  if (!o.print && !o.edge && B[2] - B[0] < 15 && B[3] - B[1] < 15) { // scraps: too small for grain or a soft shadow, and there are thousands of them
    if (!o.flat) { const d = o.lift ?? 1; c.save(); c.translate(1.2 * d, 1.9 * d); trace(c, p); c.fillStyle = 'rgba(12,9,8,.32)'; c.fill(); c.restore(); } trace(c, p); c.fillStyle = col; c.fill(); if (!o.flat) { c.strokeStyle = 'rgba(255,248,232,.16)'; c.lineWidth = .8; c.stroke(); } return p;
  }
  c.save();
  if (!o.flat) { const d = o.lift ?? 1; c.shadowColor = 'rgba(12,9,8,.5)'; c.shadowBlur = 5 * d * K; c.shadowOffsetX = 1.6 * d * K; c.shadowOffsetY = 2.8 * d * K; }
  trace(c, p); c.fillStyle = col; c.fill(); c.restore(); c.save(); trace(c, p); c.clip(); if (o.print) PRINT[o.print](c, bounds(p), col, o); const g = c.createPattern(paper(), 'repeat'); c.scale(.55, .55); c.fillStyle = g; const [a, b, x, y] = bounds(p); c.fillRect(a / .55, b / .55, (x - a) / .55, (y - b) / .55); c.restore();
  if (!o.flat || o.edge) { trace(c, p); c.strokeStyle = 'rgba(255,248,232,.2)'; c.lineWidth = .9; c.stroke(); } return p;
}
const bounds = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const oval = (x, y, a, b = a, n = 14, t = .2) => Array.from({ length: n }, (_, i) => [x + Math.cos(t + i / n * 6.283) * a, y + Math.sin(t + i / n * 6.283) * b]);
export const word = (c, t, x, y, size, col, o = {}) => { c.save(); c.translate(x, y); c.rotate(o.r || 0); c.font = `${o.w || 400} ${size}px "Londrina Solid", Impact, sans-serif`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; if (o.max && c.measureText(t).width > o.max) c.scale(o.max / c.measureText(t).width, 1); c.fillText(t, 0, 0); c.restore(); };
/** A brass fastener, the thing that lets a paper arm move. */
export const pin = (c, x, y, r = 2.6) => { cut(c, oval(x, y, r, r, 9), '#b8924a', { lift: .4, amt: .2 }); c.fillStyle = '#f0d89a'; c.fillRect(x - r * .5, y - r * .6, r * .6, r * .5); };
const lines = (c, col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); f(c); c.stroke(); };
const PRINT = {
  brick: (c, [a, b, x, y], col) => { const r = rng(a * 3 + x), m = mix(col, '#1c1512', .3); for (let v = b, n = 0; v < y; v += 11, n++) for (let u = a - (n % 2) * 13; u < x; u += 26) if (r() < .22) { c.fillStyle = mix(col, r() < .5 ? '#1c1512' : '#e8d8c0', .13); c.fillRect(u + 1, v + 1, 24, 9); } lines(c, m, 1.1, (g) => { for (let v = b, n = 0; v < y; v += 11, n++) { g.moveTo(a, v); g.lineTo(x, v); for (let u = a - (n % 2) * 13; u < x; u += 26) { g.moveTo(u, v); g.lineTo(u, v + 11); } } }); },
  boards: (c, [a, b, x, y], col) => lines(c, mix(col, '#17110e', .3), 1.2, (g) => { for (let v = b + 12; v < y; v += 13) { g.moveTo(a, v); g.lineTo(x, v + .6); } }),
  ledger: (c, [a, b, x, y]) => { lines(c, 'rgba(60,90,120,.35)', .9, (g) => { for (let v = b + 9; v < y; v += 11) { g.moveTo(a, v); g.lineTo(x, v); } }); lines(c, 'rgba(170,50,45,.4)', 1.1, (g) => { for (const u of [a + 24, a + (x - a) * .72, a + (x - a) * .84]) { g.moveTo(u, b); g.lineTo(u, y); } }); const r = rng(a + b); lines(c, 'rgba(40,36,50,.42)', 1.3, (g) => { for (let v = b + 16; v < y; v += 11) if (r() < .7) { g.moveTo(a + 30, v); g.lineTo(a + 34 + r() * (x - a) * .4, v); g.moveTo(a + (x - a) * .87, v); g.lineTo(a + (x - a) * (.89 + r() * .08), v); } }); },
  news: (c, [a, b, x, y]) => { const r = rng(a + y), w = 58; for (let u = a + 5; u < x; u += w + 7) for (let v = b + 6; v < y;) { if (r() < .13) { c.fillStyle = 'rgba(30,26,24,.4)'; c.fillRect(u, v, w, 26); v += 31; } else if (r() < .14) { c.fillStyle = 'rgba(30,26,24,.55)'; c.fillRect(u, v, w * (.6 + r() * .4), 5); v += 10; } else { c.fillStyle = 'rgba(30,26,24,.26)'; c.fillRect(u, v, w * (r() < .15 ? .5 : 1), 1.7); v += 4.4; } } },
  stripe: (c, [a, b, x, y], col) => { c.fillStyle = mix(col, '#17110e', .16); for (let u = a + 6; u < x; u += 26) c.fillRect(u, b, 12, y - b); },
  damask: (c, [a, b, x, y], col) => { c.fillStyle = mix(col, '#f0dcb0', .13); for (let v = b + 20, n = 0; v < y; v += 34, n++) for (let u = a + (n % 2) * 19 + 10; u < x; u += 38) { c.beginPath(); c.ellipse(u, v, 4, 9, 0, 0, 7); c.ellipse(u - 6, v + 3, 3, 6, .6, 0, 7); c.ellipse(u + 6, v + 3, 3, 6, -.6, 0, 7); c.fill(); } },
  tile: (c, [a, b, x, y], col) => lines(c, mix(col, '#17110e', .26), 1.2, (g) => { for (let u = a - 200; u < x + 200; u += 46) { g.moveTo(u, b); g.lineTo(a + (u - a) * 1.25 - (x - a) * .125, y); } for (let v = b + 8, s = 14; v < y; v += s, s *= 1.22) { g.moveTo(a, v); g.lineTo(x, v); } }),
  slate: (c, [a, b, x, y], col) => lines(c, mix(col, '#0c0e12', .35), 1.1, (g) => { for (let v = b, n = 0; v < y; v += 12, n++) { g.moveTo(a, v); g.lineTo(x, v); for (let u = a + (n % 2) * 9; u < x; u += 18) { g.moveTo(u, v); g.lineTo(u, v + 12); } } }),
  check: (c, [a, b, x, y], col) => lines(c, mix(col, '#e8dcc0', .2), 1, (g) => { for (let u = a; u < x; u += 9) { g.moveTo(u, b); g.lineTo(u, y); } for (let v = b; v < y; v += 9) { g.moveTo(a, v); g.lineTo(x, v); } }),
};

/** A pen line. pts is a list of points, or several lists. */
export const ink = (c, pts, col, w = 1, o = {}) => { c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = o.cap || 'round'; c.lineJoin = 'round'; if (o.dash) c.setLineDash(o.dash); c.beginPath(); for (const l of Array.isArray(pts[0][0]) ? pts : [pts]) l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore(); };
/** Draw only on a piece that is already cut. */
export const on = (c, p, f) => { c.save(); trace(c, p); c.clip(); f(c); c.restore(); };
/** A flat shape with no paper of its own: shade, light, a stain. */
export const wash = (c, p, col) => { c.fillStyle = col; trace(c, p); c.fill(); };
