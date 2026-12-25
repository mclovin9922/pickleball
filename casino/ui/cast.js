// The company of paper puppets, in profile, pinned at the shoulder. Everyone is drawn facing right, feet at 0,0, about 175 tall.
import { cut, box, oval, pin, mix, sheet, at } from './kit.js';
const HB = [-54, -74, 52, 56];
function head(c, l, m) {
  const S = l.skin, dk = mix(S, '#3a1c14', .24), H = l.hair, j = l.jaw || 0, back = (p) => cut(c, p, H);
  if (l.style === 'long') back([[-22, -22], [4, -34], [16, -26], [6, 0], [-4, 34], [-26, 36], [-29, 6]]);
  if (l.style === 'bun') { back(oval(-24, -22, 10, 10)); } if (l.style === 'curls') for (const [x, y, r] of [[-22, -6, 10], [-21, -22, 11], [-24, 8, 8]]) back(oval(x, y, r, r));
  if (l.style === 'afro') back(oval(-4, -22, 36, 34, 16)); if (l.style === 'locs') for (let i = 0; i < 6; i++) back([[-30 + i * 6, -16], [-24 + i * 6, -18], [-23 + i * 5, 30 - (i % 2) * 7], [-29 + i * 5, 33 - (i % 2) * 7]]); if (l.style === 'bob') back([[-26, -20], [-8, -36], [10, -30], [2, 14], [-12, 21], [-29, 17]]);
  cut(c, box(-8, 14, 14, 20), dk, { lift: .3 });
  cut(c, [[-20, -14], [-13, -28], [6, -31], [18, -23], [20, -8], [21, 8], [18 + j, 18 + j], [9, 26 + j], [-7, 24 + j], [-19, 9]], S);
  cut(c, oval(-13, 1, 5, 7, 10), mix(S, '#3a1c14', .1), { lift: .4 });
  if (l.stub) { c.save(); c.globalAlpha = .34; cut(c, [[-14, 6], [-2, 12], [12, 11], [19, 10], [19, 18], [9, 25 + j], [-7, 23 + j]], H, { flat: 1 }); c.restore(); } if (l.ring) cut(c, oval(-13, 11, 3, 4, 8), '#e0b03c', { lift: .4, amt: .2 });
  // eyes: small, tired and grown up
  const shut = m === 'blink' || m === 'hurt'; for (const [x, w] of [[5, 5.4], [16.500, 4]]) { if (shut) { cut(c, box(x - w, -6, w * 2, 2.4), '#2a1a16', { flat: 1, amt: .3 }); continue; } cut(c, oval(x, -5, w, 4.6, 12), '#f3ecdc', { flat: 1, amt: .2 }); c.fillStyle = '#1d1512'; c.beginPath(); c.arc(x + 1.4, -4.4, 1.9, 0, 7); c.fill(); const d = { tired: 1.6, flat: 2.2, smile: -1 }[l.eye] ?? 0; cut(c, box(x - w - 1, -11, w * 2 + 2, 4.6 + d), dk, { flat: 1, amt: .2 }); if (l.eye === 'smile') cut(c, box(x - w - .5, -2.4, w * 2 + 1, 3), S, { flat: 1, amt: .2 }); }
  const brow = m === 'angry' ? 3 : 0; for (const [x, w] of [[5, 6.500], [16.500, 4.6]]) cut(c, [[x - w, -14.500 - brow * .4], [x + w, -14 + brow], [x + w, -11.500 + brow], [x - w, -12 - brow * .4]], l.style === 'bald' ? '#3a2a22' : mix(H, '#1a1210', .25), { flat: 1, amt: .3 });
  cut(c, NOSE[l.nose || 0], mix(S, '#8a3a28', .13), { lift: .5, amt: .4 });
  if (l.beard) cut(c, [[-15, 4], [-4, 11], [12, 12], [21, 12], [20, 24], [8, 33], [-8, 29]], H);
  if (m === 'open') { cut(c, oval(12, 17 + j * .5, 6, 4.6, 10), '#2a1212', { flat: 1, amt: .3 }); cut(c, box(8, 13.500 + j * .5, 8, 2), '#efe6d2', { flat: 1, amt: .2 }); } else if (m === 'hurt') cut(c, [[6, 20], [10, 15], [14, 19], [18, 15], [18, 18], [14, 22], [10, 18], [7, 22]], '#2a1212', { flat: 1, amt: .2 }); else cut(c, l.eye === 'smile' ? [[4, 14], [11, 17], [19, 13], [18, 16], [11, 20], [5, 17]] : [[6, 16 + j * .5], [18, 15.500 + j * .5], [18, 17.600 + j * .5], [6, 18.200 + j * .5]], '#4a1f1a', { flat: 1, amt: .3 });
  if (l.tash) cut(c, [[6, 13], [13, 10], [24, 12], [23, 15], [14, 14], [7, 16]], H, { lift: .4 });
  if (l.glasses) { c.strokeStyle = '#1d1a1c'; c.lineWidth = 2; for (const [x, r] of [[5, 7], [17, 5.500]]) { c.beginPath(); c.arc(x, -5, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-2, -6); c.lineTo(-14, -4); c.stroke(); }
  const s = l.style; if (s === 'short') cut(c, [[-22, -8], [-22, -26], [-8, -38], [12, -37], [21, -25], [10, -22], [-6, -20], [-13, -6]], H); if (s === 'slick') cut(c, [[-22, 2], [-24, -22], [-10, -36], [14, -36], [22, -22], [6, -25], [-10, -16], [-15, 2]], H); if (s === 'buzz') cut(c, [[-20, -8], [-20, -24], [-8, -34], [11, -34], [19, -24], [6, -24], [-9, -18], [-14, -6]], H, { lift: .4 }); if (s === 'afro') cut(c, [[-24, -4], [-28, -26], [-10, -44], [14, -42], [24, -24], [8, -22], [-8, -16], [-16, -2]], H); if (s === 'long' || s === 'bun' || s === 'locs' || s === 'bob') cut(c, [[-22, -4], [-23, -24], [-8, -38], [12, -36], [21, -20], [8, -24], [-8, -18], [-16, 0]], H); if (s === 'curls') for (const [x, y, r] of [[-14, -29, 11], [0, -34, 11], [13, -29, 9]]) cut(c, oval(x, y, r, r), H);
  if (l.hat === 'cap') { cut(c, [[-26, -20], [-20, -37], [2, -42], [20, -32], [23, -21]], l.hatC || '#5a5244', l.hatC ? {} : { print: 'check' }); cut(c, [[6, -24], [36, -20], [35, -16], [6, -18]], mix(l.hatC || '#5a5244', '#17110e', .25)); }
  if (l.hat === 'hard') { cut(c, [[-25, -20], [-22, -38], [-6, -48], [12, -45], [22, -32], [24, -20]], '#e0a92e'); cut(c, box(-29, -23, 62, 6), '#b98420'); } if (l.hat === 'chef') { cut(c, [[-24, -28], [-34, -48], [-22, -64], [-2, -62], [16, -68], [30, -52], [22, -28]], '#f1e9d6'); cut(c, box(-24, -32, 46, 12), '#ddd2ba'); } if (l.hat === 'pilot') { cut(c, [[-32, -34], [-18, -50], [14, -50], [30, -34], [22, -26], [-24, -26]], '#2c3d52'); cut(c, [[-24, -28], [22, -28], [38, -20], [34, -16], [-24, -20]], '#17181c'); pin(c, 8, -37, 4); } if (l.hat === 'scrub') cut(c, [[-25, -12], [-23, -34], [-4, -43], [16, -36], [22, -20], [4, -22]], '#5f9f97'); if (l.hat === 'paper') cut(c, [[-24, -22], [-16, -46], [18, -46], [22, -24]], '#f1e9d6'); if (l.hat === 'fedora') { cut(c, [[-20, -24], [-17, -50], [-2, -46], [14, -51], [20, -24]], '#3b3431'); cut(c, box(-20, -31, 40, 7), '#7a2a28', { flat: 1 }); cut(c, [[-36, -25], [36, -22], [34, -17], [-34, -19]], '#332d2a'); } if (l.hat === 'wool') { cut(c, [[-23, -14], [-20, -36], [0, -45], [18, -34], [22, -17]], '#7a3a30'); cut(c, box(-24, -22, 47, 9), '#8f4a3c'); }
}
const NOSE = [[[12, -6], [20, -5], [30, 5], [28, 9], [14, 8]], [[13, -6], [19, -7], [27, 7], [24, 10], [14, 8]], [[12, -8], [21, -6], [35, 8], [30, 11], [14, 8]], [[13, -4], [21, -3], [28, 0], [28, 8], [14, 9]]];
const BB = [-50, -112, 50, 26];
/** The coat, origin at the hips. */
function body(c, l) {
  if (l.box) { const w = l.wide || 0; cut(c, [[-15 - w, -86], [14 + w, -87], [19 + w, -50], [16 + w, -18], [-17 - w, -18], [-20 - w, -48]], l.skin); cut(c, [[-18 - w, -24], [18 + w, -24], [22 + w, 16], [3, 17], [0, 4], [-4, 17], [-24 - w, 16]], l.box); cut(c, box(-19 - w, -28, 38 + w * 2, 7), '#efe6d2'); return; }
  const w = l.wide || 0, C = l.coat, lo = l.dress ? 6 : 0, dk = mix(C, '#120d0c', .22);
  cut(c, [[-17 - w, -86], [15 + w, -87], [21 + w, -50], [24 + w + lo, 4], [-25 - w - lo, 5], [-22 - w, -48]], C, { print: l.print });
  cut(c, [[-2, -87], [15, -87], [9, -52]], l.tie === '#efe6d2' ? C : '#e8dcc2', { lift: .3 }); cut(c, l.tie === '#efe6d2' ? box(0, -88, 13, 6) : [[5, -86], [10, -86], [12, -60], [8.500, -52], [5, -60]], l.tie, { lift: .3 });
  cut(c, [[-10, -87], [0, -88], [9, -48], [-3, -58]], dk, { lift: .5 }); cut(c, [[13, -87], [17 + w * .5, -86], [18, -62], [9, -48]], dk, { lift: .5 });
  for (const y of [-38, -22]) cut(c, oval(11, y, 2.2, 2.2, 8), '#1c1614', { lift: .3, amt: .1 }); if (l.flower) cut(c, oval(-3, -70, 4.500, 4.500, 7), '#a8323a', { lift: .4 }); cut(c, box(-16 - w, -28, 13, 4), dk, { flat: 1 });
}
const limb = (c, l, prop) => { if (l.box) { cut(c, [[-6.500, -4], [6.500, -4], [6, 36], [-6, 36]], l.skin); cut(c, oval(0, 44, 12, 13, 10), l.box); return; } cut(c, [[-6.500, -4], [6.500, -4], [6, 40], [-6, 40]], mix(l.coat, '#120d0c', .1), { print: l.print }); cut(c, oval(0, 45, 6.500, 7, 9), l.skin); if (prop) cut(c, [[-13, 50], [13, 50], [17, 74], [-17, 74]], '#4f2a2c'); if (prop) { c.strokeStyle = '#4f2a2c'; c.lineWidth = 2.500; c.beginPath(); c.arc(0, 51, 9, Math.PI, 0); c.stroke(); } };
const leg = (c, l) => { cut(c, [[-7, -4], [7, -4], [6, 36], [-6, 36]], l.box ? l.skin : '#26232a'); cut(c, [[-7, 34], [8, 33], [17, 40], [17, 44], [-8, 44]], '#17130f'); };
/** p: { step (radians) or null, mood, talk, arm, back, lean, flat, t } */
function puppet(c, l, p = {}) {
  const id = l.id, T = l.tall || 0, w = l.wide || 0, s = p.step, sw = s == null ? 0 : Math.sin(s), L = l.dress ? 34 : 42;
  c.save(); if (p.flat) { c.translate(0, -3 * p.flat); c.rotate(-p.flat * 1.5); c.scale(1 - p.flat * .04, 1); } c.rotate((p.lean || 0) + sw * .035); c.translate(0, -Math.abs(sw) * 3); c.fillStyle = '#000';
  for (const [x, a] of [[-9 - w * .4, sw], [9 + w * .4, -sw]]) { c.save(); c.translate(x, -44 - T * .5); c.scale(1, 1 + T / 88); c.rotate(a * .42); sheet(c, (l.box ? l.skin : '') + 'leg', [-16, -10, 26, 54], (g) => leg(g, l)); c.restore(); }
  const arm = (x, a, bag) => { c.save(); c.translate(x, -118 - T * .5); c.rotate(a); sheet(c, id + 'arm' + bag, [-24, -12, 24, 84], (g) => { limb(g, l, bag); pin(g, 0, 1); }); c.restore(); };
  arm(13 + w, p.back ?? (-.25 + sw * .35), false); c.save(); c.translate(0, -L - T * .5); sheet(c, id + 'body', BB, (g) => body(g, l)); c.restore();
  c.save(); c.translate(2, -146 - T * .5 + (p.talk ? Math.sin(p.t * 17) * 1.2 : 0)); c.rotate((p.nod || 0) + (p.talk ? Math.sin(p.t * 9) * .035 : 0)); const m = p.mood || (p.talk && Math.sin(p.t * 21) > -.2 ? 'open' : Math.sin(p.t * .9 + id.length) > .985 ? 'blink' : 'shut'); sheet(c, id + 'head' + m, HB, (g) => head(g, l, m)); c.restore();
  arm(-13 - w, p.arm ?? (.12 - sw * .4), !!l.bag);
  c.restore();
}

const COAT = { '#23282c': '#3b4650', '#5a1c1a': '#8a3029', '#2b3f38': '#3f6350', '#26354a': '#3a5674', '#6a4a2f': '#b07a2f', '#55585a': '#6d6a78', '#8a7a5f': '#8c7a48', '#15110f': '#2e2b2d', '#33608f': '#3a5f86' };
const STYLE = { crop: 'short', slick: 'slick', waves: 'curls', long: 'long', bob: 'bob', updo: 'bun', afro: 'afro', locs: 'locs', buzz: 'buzz', bald: 'bald' }, PRINTS = [0, 0, 'check', 0, 'stripe', 0];
/** Turns the game's description of somebody into a paper puppet. */
function cast(w, o) {
  let h = 7; for (const x of `${w.skin}${w.hair}${w.top}${w.build}${w.extra}`) h = (h * 31 + x.charCodeAt(0)) >>> 0; h ^= h >>> 9; h >>>= 0;
  const j = o.job, m = o.mood ?? 60, suit = o.suit && !j && !o.box, coat = suit ? '#2b2932' : j ? (j.top === '#ffffff' ? '#e9e1cd' : mix(j.top, '#6a4a30', .22)) : COAT[w.top] || w.top;
  const l = { skin: mix(w.skin, '#c08a5a', .12), hair: mix(w.hairColor, '#6a4a30', .14), coat, style: STYLE[w.hair] || 'short', wide: { lean: -4, broad: 10, curvy: 1 }[w.build] || 0, tall: (h % 5) * 3 - 6, dress: w.build === 'curvy' && !j && !suit ? 1 : 0, print: suit || j ? 0 : PRINTS[h % 6], nose: (h >>> 3) % 4, jaw: w.build === 'broad' ? 4 : (h >>> 5) % 3, tie: suit ? '#8f2f28' : ['#8f2f28', '#c39a4e', '#3d5a50', '#efe6d2', '#4a3f52'][(h >>> 7) % 5], tash: w.extra === 'moustache', beard: w.extra === 'beard', stub: w.extra === 'stubble', glasses: w.extra === 'glasses', ring: w.extra === 'earrings', flower: suit, hat: j?.hat, hatC: j ? mix(coat, '#17110e', .1) : 0, box: o.box ? mix(o.box, '#6a4a30', .12) : 0, eye: m >= 75 ? 'smile' : m < 45 ? 'tired' : 'flat' };
  l.id = Object.values(l).join(); return l;
}
const shots = new Map();
/** One photograph of a puppet, as a picture an SVG can hold. Feet at 0,0, looking right. */
function shot(l, p, k, name) {
  const key = l.id + name + k; let q = shots.get(key); if (q) return q; const [a, b, x, y] = [-64, -216, 92, 10], v = document.createElement('canvas'), c = v.getContext('2d'); v.width = (x - a) * k; v.height = (y - b) * k; c.scale(k, k); c.translate(-a, -b); at(k, () => puppet(c, l, p));
  q = `<image href="${v.toDataURL('image/webp', .92)}" x="${a}" y="${b}" width="${x - a}" height="${y - b}"/>`; shots.set(key, q); if (shots.size > 260) shots.delete(shots.keys().next().value); return q;
}
/** The same call as the drawn avatar. o.walk adds the frames for walking, o.near is for close-ups. */
export function paperAvatar(w, o = {}) {
  const l = cast(w, o), m = o.mood ?? 60, k = o.near ? 4 : 2, still = { t: 0, mood: m < 22 ? 'angry' : m > 84 ? 'open' : 'shut', ...(o.box ? { arm: -1.9, back: -1.6 } : {}) }, f = (s, n) => shot(l, { ...still, step: s }, k, n + still.mood);
  return `<g class="av cutout"${o.child ? ' transform="scale(.94)"' : ''}>${o.walk ? `<g class="f0">${f(null, 's')}</g><g class="fa">${f(1.57, 'a')}</g><g class="fb">${f(-1.57, 'b')}</g>` : f(null, 's')}</g>`;
}
