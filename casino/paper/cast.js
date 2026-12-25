// The company of paper puppets. Everyone is drawn facing right, feet at 0,0, about 175 tall.
import { cut, box, oval, pin, mix, sheet } from './kit.js';
export const SKINS = ['#e9c3a0', '#d3a27c', '#a9744f', '#7a4e35', '#523426'], HAIRS = ['#2a211d', '#5c3b26', '#9a6a3a', '#8f8a82', '#7c2f22'], COATS = ['#3b4650', '#6b2f2a', '#5a5138', '#2e2b2d', '#7a5a34', '#3f5548'], STYLES = ['short', 'slick', 'long', 'bun', 'curls', 'bald'], HATS = ['none', 'cap', 'fedora', 'wool'];
export const ME = { skin: 1, hair: 0, coat: 0, style: 0, hat: 0, wide: 0 };
export const look = (m) => ({ skin: SKINS[m.skin], hair: HAIRS[m.hair], coat: COATS[m.coat], style: STYLES[m.style], hat: HATS[m.hat], wide: [0, 5, -4][m.wide] || 0, tie: '#8f2f28' });
export const CAST = {
  lenny: { name: 'Lenny', skin: SKINS[0], hair: '#8a5a30', coat: '#7d6a3c', print: 'check', style: 'slick', tash: 1, wide: -3, tie: '#3d5a50', eye: 'tired' },
  sal: { name: 'Sal', skin: SKINS[1], hair: '#2a211d', coat: '#35302f', style: 'bald', wide: 17, tall: 14, jaw: 5, tie: '#2a2524', eye: 'flat' },
  pell: { name: 'Mrs. Pell', skin: SKINS[3], hair: '#b9b3a8', coat: '#26242a', style: 'bun', wide: -2, dress: 1, glasses: 1, tie: '#26242a', eye: 'tired' },
  dot: { name: 'Dot', skin: SKINS[0], hair: '#d8d2c6', coat: '#8c5148', style: 'curls', wide: 4, dress: 1, tall: -14, glasses: 1, bag: 1, tie: '#d9cba8' },
  hale: { name: 'Dominic Hale', skin: SKINS[0], hair: '#c9c2b4', coat: '#d6c9a9', style: 'slick', wide: 7, tall: 5, tie: '#7a2a28', flower: 1, eye: 'smile' },
  priest: { name: 'Father Amis', skin: SKINS[2], hair: '#2a211d', coat: '#1f1d20', style: 'short', wide: 2, tie: '#efe6d2', dress: 1 },
  seller: { name: 'Umbrella man', skin: SKINS[1], hair: '#3a2a20', coat: '#46563f', style: 'short', hat: 'wool', beard: 1, tie: '#46563f', brolly: 1 },
  poet: { name: 'Protester', skin: SKINS[4], hair: '#1c1614', coat: '#a35c36', style: 'long', hat: 'none', wide: -4, tie: '#d9cba8', placard: 1 },
  clerk: { name: 'Croupier', skin: SKINS[3], hair: '#1c1614', coat: '#6d2430', style: 'slick', tie: '#17110e', eye: 'tired' },
  drunk: { name: 'Regular', skin: SKINS[0], hair: '#8f8a82', coat: '#4c4a44', style: 'short', hat: 'cap', beard: 1, wide: 6, tie: '#4c4a44', eye: 'tired' },
};
const HB = [-46, -62, 52, 40];
function head(c, l, m) {
  const S = l.skin, dk = mix(S, '#3a1c14', .24), H = l.hair, j = l.jaw || 0, back = (p) => cut(c, p, H);
  if (l.style === 'long') back([[-22, -22], [4, -34], [16, -26], [6, 0], [-4, 34], [-26, 36], [-29, 6]]);
  if (l.style === 'bun') { back(oval(-24, -22, 10, 10)); } if (l.style === 'curls') for (const [x, y, r] of [[-22, -6, 10], [-21, -22, 11], [-24, 8, 8]]) back(oval(x, y, r, r));
  cut(c, box(-8, 14, 14, 20), dk, { lift: .3 });
  cut(c, [[-20, -14], [-13, -28], [6, -31], [18, -23], [20, -8], [21, 8], [18 + j, 18 + j], [9, 26 + j], [-7, 24 + j], [-19, 9]], S);
  cut(c, oval(-13, 1, 5, 7, 10), mix(S, '#3a1c14', .1), { lift: .4 });
  // eyes: small, tired and grown up
  const shut = m === 'blink' || m === 'hurt'; for (const [x, w] of [[5, 5.4], [16.500, 4]]) { if (shut) { cut(c, box(x - w, -6, w * 2, 2.4), '#2a1a16', { flat: 1, amt: .3 }); continue; } cut(c, oval(x, -5, w, 4.6, 12), '#f3ecdc', { flat: 1, amt: .2 }); c.fillStyle = '#1d1512'; c.beginPath(); c.arc(x + 1.4, -4.4, 1.9, 0, 7); c.fill(); const d = { tired: 1.6, flat: 2.2, smile: -1 }[l.eye] ?? 0; cut(c, box(x - w - 1, -11, w * 2 + 2, 4.6 + d), dk, { flat: 1, amt: .2 }); if (l.eye === 'smile') cut(c, box(x - w - .5, -2.4, w * 2 + 1, 3), S, { flat: 1, amt: .2 }); }
  const brow = m === 'angry' ? 3 : 0; for (const [x, w] of [[5, 6.500], [16.500, 4.6]]) cut(c, [[x - w, -14.500 - brow * .4], [x + w, -14 + brow], [x + w, -11.500 + brow], [x - w, -12 - brow * .4]], l.style === 'bald' ? '#3a2a22' : mix(H, '#1a1210', .25), { flat: 1, amt: .3 });
  cut(c, [[12, -6], [20, -5], [30, 5], [28, 9], [14, 8]], mix(S, '#8a3a28', .13), { lift: .5, amt: .4 });
  if (l.beard) cut(c, [[-15, 4], [-4, 11], [12, 12], [21, 12], [20, 24], [8, 33], [-8, 29]], H);
  if (m === 'open') { cut(c, oval(12, 17 + j * .5, 6, 4.6, 10), '#2a1212', { flat: 1, amt: .3 }); cut(c, box(8, 13.500 + j * .5, 8, 2), '#efe6d2', { flat: 1, amt: .2 }); } else if (m === 'hurt') cut(c, [[6, 20], [10, 15], [14, 19], [18, 15], [18, 18], [14, 22], [10, 18], [7, 22]], '#2a1212', { flat: 1, amt: .2 }); else cut(c, l.eye === 'smile' ? [[4, 14], [11, 17], [19, 13], [18, 16], [11, 20], [5, 17]] : [[6, 16 + j * .5], [18, 15.500 + j * .5], [18, 17.600 + j * .5], [6, 18.200 + j * .5]], '#4a1f1a', { flat: 1, amt: .3 });
  if (l.tash) cut(c, [[6, 13], [13, 10], [24, 12], [23, 15], [14, 14], [7, 16]], H, { lift: .4 });
  if (l.glasses) { c.strokeStyle = '#1d1a1c'; c.lineWidth = 2; for (const [x, r] of [[5, 7], [17, 5.500]]) { c.beginPath(); c.arc(x, -5, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-2, -6); c.lineTo(-14, -4); c.stroke(); }
  const s = l.style; if (s === 'short') cut(c, [[-22, -8], [-22, -26], [-8, -38], [12, -37], [21, -25], [10, -22], [-6, -20], [-13, -6]], H); if (s === 'slick') cut(c, [[-22, 2], [-24, -22], [-10, -36], [14, -36], [22, -22], [6, -25], [-10, -16], [-15, 2]], H); if (s === 'long' || s === 'bun') cut(c, [[-22, -4], [-23, -24], [-8, -38], [12, -36], [21, -20], [8, -24], [-8, -18], [-16, 0]], H); if (s === 'curls') for (const [x, y, r] of [[-14, -29, 11], [0, -34, 11], [13, -29, 9]]) cut(c, oval(x, y, r, r), H);
  if (l.hat === 'cap') { cut(c, [[-26, -20], [-20, -37], [2, -42], [20, -32], [23, -21]], '#5a5244', { print: 'check' }); cut(c, [[6, -24], [36, -20], [35, -16], [6, -18]], '#474036'); } if (l.hat === 'fedora') { cut(c, [[-20, -24], [-17, -50], [-2, -46], [14, -51], [20, -24]], '#3b3431'); cut(c, box(-20, -31, 40, 7), '#7a2a28', { flat: 1 }); cut(c, [[-36, -25], [36, -22], [34, -17], [-34, -19]], '#332d2a'); } if (l.hat === 'wool') { cut(c, [[-23, -14], [-20, -36], [0, -45], [18, -34], [22, -17]], '#7a3a30'); cut(c, box(-24, -22, 47, 9), '#8f4a3c'); }
}
const BB = [-50, -112, 50, 12];
/** The coat, origin at the hips. */
function body(c, l) {
  const w = l.wide || 0, C = l.coat, lo = l.dress ? 6 : 0, dk = mix(C, '#120d0c', .22);
  cut(c, [[-17 - w, -86], [15 + w, -87], [21 + w, -50], [24 + w + lo, 4], [-25 - w - lo, 5], [-22 - w, -48]], C, { print: l.print });
  cut(c, [[-2, -87], [15, -87], [9, -52]], l.tie === '#efe6d2' ? C : '#e8dcc2', { lift: .3 }); cut(c, l.tie === '#efe6d2' ? box(0, -88, 13, 6) : [[5, -86], [10, -86], [12, -60], [8.500, -52], [5, -60]], l.tie, { lift: .3 });
  cut(c, [[-10, -87], [0, -88], [9, -48], [-3, -58]], dk, { lift: .5 }); cut(c, [[13, -87], [17 + w * .5, -86], [18, -62], [9, -48]], dk, { lift: .5 });
  for (const y of [-38, -22]) cut(c, oval(11, y, 2.2, 2.2, 8), '#1c1614', { lift: .3, amt: .1 }); if (l.flower) cut(c, oval(-3, -70, 4.500, 4.500, 7), '#a8323a', { lift: .4 }); cut(c, box(-16 - w, -28, 13, 4), dk, { flat: 1 });
}
const limb = (c, l, prop) => { cut(c, [[-6.500, -4], [6.500, -4], [6, 40], [-6, 40]], mix(l.coat, '#120d0c', .1), { print: l.print }); cut(c, oval(0, 45, 6.500, 7, 9), l.skin); if (prop) cut(c, [[-13, 50], [13, 50], [17, 74], [-17, 74]], '#4f2a2c'); if (prop) { c.strokeStyle = '#4f2a2c'; c.lineWidth = 2.500; c.beginPath(); c.arc(0, 51, 9, Math.PI, 0); c.stroke(); } };
const leg = (c, l) => { cut(c, [[-7, -4], [7, -4], [6, 36], [-6, 36]], '#26232a'); cut(c, [[-7, 34], [8, 33], [17, 40], [17, 44], [-8, 44]], '#17130f'); };
/** p: { step (radians) or null, mood, talk, arm, back, lean, flat, t } */
export function puppet(c, l, p = {}) {
  const id = l.name || [l.skin, l.hair, l.coat, l.style, l.hat, l.wide].join(), T = l.tall || 0, w = l.wide || 0, s = p.step, sw = s == null ? 0 : Math.sin(s), L = l.dress ? 34 : 42;
  c.save(); if (p.flat) { c.translate(0, -3 * p.flat); c.rotate(-p.flat * 1.5); c.scale(1 - p.flat * .04, 1); } c.rotate((p.lean || 0) + sw * .035); c.translate(0, -Math.abs(sw) * 3); c.fillStyle = '#000';
  for (const [x, a] of [[-9 - w * .4, sw], [9 + w * .4, -sw]]) { c.save(); c.translate(x, -44 - T * .5); c.scale(1, 1 + T / 88); c.rotate(a * .42); sheet(c, 'leg', [-16, -10, 26, 54], (g) => leg(g, l)); c.restore(); }
  const arm = (x, a, bag) => { c.save(); c.translate(x, -118 - T * .5); c.rotate(a); sheet(c, id + 'arm' + bag, [-24, -12, 24, 84], (g) => { limb(g, l, bag); pin(g, 0, 1); }); c.restore(); };
  arm(13 + w, p.back ?? (-.25 + sw * .35), false); c.save(); c.translate(0, -L - T * .5); sheet(c, id + 'body', BB, (g) => body(g, l)); c.restore();
  c.save(); c.translate(2, -146 - T * .5 + (p.talk ? Math.sin(p.t * 17) * 1.2 : 0)); c.rotate((p.nod || 0) + (p.talk ? Math.sin(p.t * 9) * .035 : 0)); const m = p.mood || (p.talk && Math.sin(p.t * 21) > -.2 ? 'open' : Math.sin(p.t * .9 + id.length) > .985 ? 'blink' : 'shut'); sheet(c, id + 'head' + m, HB, (g) => head(g, l, m)); c.restore();
  arm(-13 - w, p.arm ?? (.12 - sw * .4), !!l.bag);
  if (l.placard) { c.save(); c.translate(-13, -80); c.scale(p.flip ? -1 : 1, 1); sheet(c, 'placard', [-60, -130, 60, 60], (g) => { cut(g, box(-3, -60, 6, 110), '#8a6a44'); cut(g, box(-50, -118, 100, 62), '#efe4c8'); g.fillStyle = '#7a2a28'; g.font = '19px "Londrina Solid"'; g.textAlign = 'center'; ['THINGS COULD', 'BE BETTER', '(ask me how)'].forEach((x, i) => g.fillText(x, 0, -98 + i * 18, 92)); }); c.restore(); }
  if (l.brolly) { c.save(); c.translate(-13, -76); sheet(c, 'brolly', [-90, -190, 90, 40], (g) => { cut(g, box(-2.500, -160, 5, 190), '#3a2a20'); cut(g, [[-80, -112], [-52, -152], [0, -172], [52, -152], [80, -112], [53, -122], [27, -112], [0, -122], [-27, -112], [-53, -122]], '#8f2f28', { lift: 1.2 }); cut(g, [[-27, -112], [0, -172], [27, -112], [0, -122]], '#a8432f', { lift: .5 }); }); c.restore(); }
  c.restore();
}
