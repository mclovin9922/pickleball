// The underground, painted: rock in layers, rooms cut out of it, whoever is down there, and the light they work by. One canvas, one camera.
import * as B from '../engine/bunker.js';
import { at, box, cut, ink as pen, mix, on, oval, rng, wash, word } from './kit.js';
import { rect, path } from './cut.js';
import { PROPS, many } from './props.js';
import { HANG } from './decor.js';
import { pet } from './avatar.js';
import { sprite } from './cast.js';
import { who } from './trade.js';

const R = rect, D = path, LN = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, O = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
let folk = [];
const FL = 116; // the floor line inside a room, whose picture is 100 wide for every cell and 128 tall
const put = (k, x, z = .44) => `<g transform="translate(${x} ${FL}) scale(${z})">${PROPS[k]()}</g>`;
const man = (i, x, face = 1, k = .4) => { folk.push([i, x, face, k]); return ''; };
const dog = (x, f = 1) => `<g transform="translate(${x} ${FL + 3}) scale(${.95 * f} .95)">${pet('dog')}</g>`;
const screens = (x, y, n, c = '#7fc0c4') => many(n, (i) => R(x + (i % 3) * 25, y + (i / 3 | 0) * 21, 22, 18, '#17181d') + R(x + 2 + (i % 3) * 25, y + 2 + (i / 3 | 0) * 21, 18, 14, i % 4 === 2 ? '#c9b98a' : c, 'opacity=".85"') + D(`M${x + 4 + (i % 3) * 25} ${y + 14 + (i / 3 | 0) * 21}l5-6 4 3 6-7`, 'none', 'stroke="#17181d" stroke-width="1.4"'));
const pipes = (w, c = '#6a5a48') => LN(`M0 18H${w}M0 26H${w}`, c, 4) + many(w / 50 | 0, (i) => R(22 + i * 50, 13, 6, 18, '#4a3e32'));
/** What stands in each room, 100 wide for every cell and 128 tall. */
export const FURN = {
  lab: () => pipes(300) + put('boiler', 42) + put('workbench', 134) + put('barrels', 262, .42) + many(5, (i) => O(112 + i * 12, 70, 3.4, ['#a8c49a', '#c9b98a', '#7fc0c4'][i % 3])) + man(3, 196),
  still: () => pipes(200, '#8a6a3a') + put('boiler', 40, .46) + put('sink', 104, .44) + man(8, 164, -1),
  pack: () => put('sorting', 60, .44) + R(98, 88, 92, 7, '#3a3e42') + many(4, (i) => O(108 + i * 23, 98, 5, '#8b9296')) + many(3, (i) => R(104 + i * 28, 72, 19, 16, ['#b8905c', '#a9804e', '#c9a878'][i]) + LN(`M${113 + i * 28} 72v16`, '#6b4833', 1.5)) + man(11, 146, -1, .38),
  disp: () => put('lockers', 42, .44) + LN('M92 40h92v44h-92z', '#6b4833', 4) + R(94, 42, 88, 40, '#c9b98a') + LN('M100 74l18-16 20 8 14-18 24 10', '#a8323a', 2.4) + put('bags', 118, .4) + man(6, 164),
  arms: () => many(2, (i) => R(16 + i * 92, 36, 78, 70, '#4a3a2a') + many(5, (j) => LN(`M${26 + i * 92 + j * 14} 100V54l3-8`, '#17181d', 4) + R(23 + i * 92 + j * 14, 82, 7, 18, '#6b4030'))) + put('crates', 104, .32) + man(9, 188, -1, .38),
  plan: () => R(28, 26, 144, 52, '#c9b98a') + LN('M28 26h144v52H28z', '#4a2f22', 4) + LN('M40 66l26-26 30 18 28-24 34 30', '#a8323a', 1.8) + many(5, (i) => R(36 + i * 27, 34 + (i * 13) % 24, 16, 12, '#efe6d0', `transform="rotate(${i * 7 - 12} ${44 + i * 27} 44)"`)) + put('ktable', 100, .5) + man(2, 32, 1, .38) + man(14, 170, -1, .38),
  office: () => put('desks', 60, .42) + put('cabinet', 128, .44) + man(12, 164, -1),
  shop: () => pipes(300) + put('car', 78, .62) + put('workbench', 214, .46) + put('tyres', 276, .4) + man(5, 158),
  radio: () => screens(16, 34, 3) + R(12, 62, 88, 44, '#4a4e52') + many(8, (i) => O(24 + (i % 4) * 21, 74 + (i > 3) * 18, 6, i % 3 ? '#23282c' : '#e0b566')) + LN('M112 106V24M100 30l12-8 12 8M104 40l8-6 8 6', '#8b9296', 2.6) + man(7, 156, -1),
  count: () => put('safe', 44, .5) + R(88, 82, 96, 7, '#6b4833') + R(94, 89, 5, 27, '#4a2f22') + R(172, 89, 5, 27, '#4a2f22') + many(6, (i) => R(92 + (i % 4) * 22, 74 - (i > 3) * 8, 18, 8, '#7f9a6a') + R(99 + (i % 4) * 22, 74 - (i > 3) * 8, 4, 8, '#e6dabd')) + man(13, 150, 1, .36),
  ready: () => put('lockers', 44, .46) + put('board', 146, .42) + put('bench', 146, .42) + man(1, 224) + man(10, 266, -1),
  bench: () => put('medcab', 34, .44) + put('workbench', 116, .46) + many(4, (i) => D(`M${98 + i * 13} 72h7l3 10h-13z`, ['#7fc0c4', '#c9b98a', '#a8323a'][i % 3])) + man(15, 174, -1),
  kennel: () => many(2, (i) => LN(`M${14 + i * 90} 108V56h78v52`, '#6a7274', 3) + many(6, (j) => LN(`M${26 + i * 90 + j * 13} 58v50`, '#6a7274', 1.6))) + dog(52) + dog(142, -1),
  records: () => many(3, (i) => put('cabinet', 30 + i * 42, .44)) + man(4, 168, -1),
  server: () => many(3, (i) => R(14 + i * 44, 30, 38, 86, '#1b2228') + many(6, (j) => R(18 + i * 44, 36 + j * 13, 30, 9, '#2f3a42') + O(22 + i * 44, 40.500 + j * 13, 1.8, (i + j) % 3 ? '#7fd0a0' : '#e0b566'))) + man(0, 172, -1),
  cells: () => put('cell', 54, .52) + put('cell', 146, .52),
  gate: () => R(14, 22, 72, 94, '#3a3e42') + R(20, 28, 60, 88, '#6a7274') + O(50, 70, 19, '#4a4e52') + LN('M50 52v36M32 70h36M37 57l26 26M63 57l-26 26', '#c39a4e', 4) + O(50, 70, 5, '#c39a4e') + many(6, (i) => O(25 + (i % 2) * 50, 38 + (i / 2 | 0) * 32, 2.6, '#c9c4b4')),
  guard: () => put('lockers', 40, .44) + put('bench', 118, .4) + man(9, 104) + man(6, 160, -1),
  cams: () => screens(18, 34, 6) + R(12, 82, 90, 7, '#6b4833') + R(18, 89, 5, 27, '#4a2f22') + R(92, 89, 5, 27, '#4a2f22') + man(12, 140, -1),
  dogs: () => many(9, (i) => LN(`M${10 + i * 22.500} 116V62`, '#6b4833', 3)) + LN('M8 74h184M8 98h184', '#6b4833', 3) + dog(50) + dog(104) + dog(154, -1),
  gun: () => R(36, 12, 28, 12, '#3a3e42') + R(46, 24, 8, 14, '#4a4e52') + D('M34 38h32l6 18H28z', '#23282c') + LN('M50 56v24', '#17181d', 7) + O(50, 47, 4, '#d8604e') + D('M50 80l-26 36h52z', '#d8604e', 'opacity=".14"'),
  gas: () => many(3, (i) => R(16 + i * 25, 14, 9, 40, '#5a6a50') + R(13 + i * 25, 52, 15, 6, '#3a4634')) + many(7, (i) => O(16 + (i * 29) % 72, 78 + (i * 17) % 32, 13 - i % 3 * 2, '#a9b86a', 'opacity=".32"')),
  zap: () => R(0, FL - 5, 100, 7, '#c9a24b') + many(5, (i) => D(`M${i * 22} ${FL - 5}h11l-6 7h-11z`, '#23282c')) + LN('M16 108l8-20-6-3 12-18M58 108l-5-15 9-3-5-20M84 108l4-16-7-2 8-14', '#cfe8f0', 2.4) + R(38, 14, 24, 18, '#e0b566') + LN('M52 17l-5 6h6l-5 6', '#23282c', 2),
  decoy: () => put('safe', 58, .6) + put('safe', 130, .5) + many(3, (i) => R(158 + i * 3, 106 - i * 8, 30, 8, ['#c9b98a', '#a8323a', '#3a5674'][i])),
  power: () => pipes(200) + R(24, 60, 104, 52, '#7a4a3a') + R(32, 68, 40, 26, '#2a2c30') + many(4, (i) => LN(`M${36 + i * 10} 71v20`, '#6a7274', 2)) + O(100, 82, 17, '#3a3e42') + O(100, 82, 8, '#c39a4e') + LN('M42 60V36h22', '#4a4e52', 8) + R(142, 44, 42, 72, '#4a5a52') + many(3, (i) => O(163, 58 + i * 18, 5, ['#7fd0a0', '#e0b566', '#d8604e'][i])),
  air: () => many(2, (i) => O(54 + i * 92, 68, 38, '#3a3e42') + O(54 + i * 92, 68, 32, '#1b2228') + `<g class="fan">${many(5, (j) => D('M0 0q12-14 4-28-14 4-4 28z', '#8b9296', `transform="translate(${54 + i * 92} 68) rotate(${j * 72})"`))}</g>` + O(54 + i * 92, 68, 6, '#c39a4e')) + pipes(200),
  beds: () => many(2, (i) => many(2, (j) => R(14 + i * 94, 58 + j * 36, 78, 8, '#6b4833') + R(16 + i * 94, 49 + j * 36, 74, 10, ['#6d2430', '#24404a', '#5a7a50', '#8a6a44'][i * 2 + j]) + R(18 + i * 94, 45 + j * 36, 18, 9, '#efe6d0')) + LN(`M${14 + i * 94} 44v72M${92 + i * 94} 44v72`, '#4a2f22', 4)),
  vault: () => O(64, 68, 44, '#4a4e52') + O(64, 68, 37, '#8b9296') + O(64, 68, 28, '#6a7274') + LN('M64 46v44M42 68h44M49 53l30 30M79 53l-30 30', '#c39a4e', 4) + O(64, 68, 8, '#c39a4e') + many(3, (i) => many(3 - i, (j) => R(126 + j * 21 + i * 10, 106 - i * 11, 19, 10, '#d6b45c') + R(128 + j * 21 + i * 10, 108 - i * 11, 15, 2, '#f0dc9a'))),
  stock: () => put('shelvesw', 50, .5) + put('shelvesw', 142, .5) + put('crates', 98, .3),
  sick: () => put('hbed', 64, .5) + put('medcab', 140, .46) + LN('M172 116V46h12', '#8a989b', 3) + R(178, 46, 12, 22, '#c9d6d2'),
};

// ---- measures, in card units: a person is about 72 tall down here
export const CW = 112, FH = 156, RH = 128, MX = 6, TOP = 230, DEEP = 18;
const DPR = Math.min(2, globalThis.devicePixelRatio || 1), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = (k) => (k === 'shaft' ? 1 : B.ROOMS[k].w) * CW - 14;
export const cellX = (x) => (x + MX) * CW + 7, cellY = (y) => TOP + y * FH;
const INK = '#17100c', CREAM = '#e8dcc2', BRASS = '#c39a4e';
const made = new Map(), hold = (key, w, h, k, draw) => { let v = made.get(key); if (v) return v; v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k); const c = v.getContext('2d'); c.scale(k, k); at(k, () => draw(c)); made.set(key, v); return v; };

// ---- the rock
const TW = 672, layerH = FH * 3;
function rock(i) {
  return hold('rock' + i, TW, layerH, 1.5, (c) => {
    const q = B.ROCK[i][1], r = rng(i * 31 + 9); c.fillStyle = mix(q, INK, .12); c.fillRect(0, 0, TW, layerH);
    // torn sheets of card, one over the other, that meet themselves at the edge
    for (let n = 0; n < 9; n++) { const y = n * 54 + r() * 14, p = [], a = r() * 6; for (let x = 0; x <= TW; x += 28) p.push([x, y + Math.sin(x / TW * 6.283 * (1 + n % 3) + a) * (6 + n % 4 * 3) + (x === 0 || x === TW ? 0 : (r() - .5) * 6)]); p[p.length - 1][1] = p[0][1]; cut(c, [[-20, p[0][1]], ...p, [TW + 20, p[0][1]], [TW + 20, layerH + 20], [-20, layerH + 20]], mix(q, n % 2 ? INK : '#e0cfa8', .05 + r() * .13), { neat: 1, lift: 1.3 }); }
    const put = (f) => { const x = r() * TW, y = 14 + r() * (layerH - 30), k = r(); for (const d of [-TW, 0, TW]) f(x + d, y, k); };
    for (let n = 0; n < 46; n++) put((x, y, k) => { const a = 5 + k * (i ? 26 : 15), m = i === 0 ? oval(x, y, a, a * .62, 11) : [[x - a, y], [x - a * .4, y - a * .6], [x + a * .5, y - a * .5], [x + a, y + a * .1], [x + a * .3, y + a * .6], [x - a * .6, y + a * .5]]; if (x > -40 && x < TW + 40) { const p = cut(c, m, mix(q, k > .5 ? INK : '#e6dcc4', .1 + k * .2), { lift: .9 }); on(c, p, () => wash(c, [[x - a, y - a], [x + a, y - a], [x + a * .2, y - a * .1], [x - a, y]], 'rgba(255,244,214,.08)')); } });
    if (i === 0) for (let n = 0; n < 12; n++) put((x, y) => { pen(c, [[[x, y - 20], [x + 7, y], [x + 1, y + 24], [x + 11, y + 46]], [[x + 4, y + 10], [x - 9, y + 26]], [[x + 2, y + 24], [x - 5, y + 40]]], '#4a3020', 2.4); });
    if (i === 1) for (let n = 0; n < 16; n++) put((x, y, k) => pen(c, [[x, y], [x + 20 + k * 30, y + 8 - k * 20], [x + 46 + k * 30, y + 2]], 'rgba(10,8,10,.55)', 1.8));
    if (i === 2) for (let n = 0; n < 26; n++) put((x, y, k) => { pen(c, [[x, y], [x + 1, y + 18 + k * 34]], 'rgba(190,220,222,.5)', 2); wash(c, oval(x + 1, y + 20 + k * 34, 2.2, 3), 'rgba(210,236,236,.7)'); });
    if (i === 3) { for (let n = 0; n < 120; n++) put((x, y, k) => wash(c, oval(x, y, 1.4 + k * 2, 1.4 + k, 6), k > .5 ? 'rgba(236,190,170,.45)' : 'rgba(30,16,14,.5)')); for (let n = 0; n < 4; n++) put((x, y) => pen(c, [[x, y], [x + 26, y + 14], [x + 40, y + 6], [x + 72, y + 30]], '#c9a24b', 3)); }
    if (i === 4) for (let x = 0; x < TW; x += 42) for (let y = -20; y < layerH; y += 150) { const o = (x / 42 % 2) * 70, p = cut(c, [[x, y + o + 8], [x + 21, y + o], [x + 42, y + o + 8], [x + 42, y + o + 148], [x, y + o + 148]], mix(q, r() < .5 ? '#8a8c98' : INK, .08 + r() * .12), { lift: 1 }); on(c, p, () => wash(c, [[x, y + o + 8], [x + 21, y + o], [x + 42, y + o + 8], [x + 21, y + o + 16]], 'rgba(220,220,240,.12)')); }
    if (i === 5) for (let n = 0; n < 30; n++) put((x, y, k) => { const a = 5 + k * 13, m = k < .6 ? '#9a7ac0' : '#c9a24b'; cut(c, [[x - a * .4, y + a], [x - a * .5, y - a * .3], [x, y - a * 1.3], [x + a * .4, y - a * .2], [x + a * .4, y + a]], m, { lift: .7 }); wash(c, [[x - a * .4, y + a], [x - a * .5, y - a * .3], [x, y - a * 1.3], [x - a * .1, y + a]], 'rgba(255,255,255,.18)'); });
  });
}
/** Where one rock gives way to the next: a torn edge laid over it. */
const edge = (i) => hold('edge' + i, TW, 46, 1.5, (c) => { const r = rng(i * 13 + 4), p = []; for (let x = 0; x <= TW; x += 24) p.push([x, 22 + r() * 16]); p[p.length - 1][1] = p[0][1]; cut(c, [[-30, -30], [TW + 30, -30], [TW + 30, p[0][1]], ...p.reverse(), [-30, p.at(-1)[1]]], mix(B.ROCK[i][1], INK, .3), { neat: 1, lift: 2 }); });
/** Things other people left in the ground. [cells from the ladder, floor, width, height, how] */
const bone = '#ddd0b0', LOST = [
  [-6.3, -.55, 1500, 60, (c) => { cut(c, box(0, 10, 1500, 34), '#6a6458', { lift: 1.6 }); pen(c, [[4, 18], [1496, 18]], 'rgba(255,244,214,.3)', 3); for (let x = 60; x < 1500; x += 190) cut(c, box(x, 5, 16, 44), '#4a453c', { lift: 1 }); word(c, 'CITY WATER. DO NOT TOUCH.', 420, 28, 18, '#2a241e'); word(c, 'CITY WATER. WE MEAN IT.', 1000, 28, 18, '#2a241e'); }],
  [9.4, .4, 96, 70, (c) => { cut(c, box(10, 26, 74, 36), '#7a3a2a', { lift: 1.4 }); cut(c, [[10, 26], [16, 8], [78, 8], [84, 26]], '#8f4a34', { lift: 1.2 }); for (const x of [22, 66]) cut(c, box(x, 8, 7, 54), BRASS, { lift: .6 }); cut(c, box(41, 24, 12, 14), BRASS, { lift: .7 }); word(c, 'EMPTY', 47, 51, 11, CREAM); }],
  [-4.4, 1.5, 120, 64, (c) => { cut(c, oval(60, 34, 34, 22), '#8a5a44', { lift: 1.3 }); cut(c, [[90, 28], [116, 12], [118, 22], [94, 42]], '#8a5a44', { lift: .8 }); pen(c, [[28, 22], [10, 26], [12, 44], [30, 46]], '#8a5a44', 6); cut(c, oval(60, 13, 14, 5), '#6a4030', { lift: .6 }); }],
  [8.2, 3.6, 190, 84, (c) => { for (const [i, x] of [2, 66, 130].entries()) { cut(c, [[x + 8, 14], [x + 42, 14], [x + 52, 32], [x + 38, 78], [x + 12, 78], [x, 32]], ['#4a3426', '#5a4030', '#3f2c22'][i], { print: 'boards', lift: 1.4 }); word(c, ['BOB', 'BOB', 'SPARE'][i], x + 26, 42, 14, CREAM); } }],
  [-5.2, 4.3, 150, 90, (c) => { pen(c, [[30, 60], [70, 56], [104, 62]], bone, 5); for (let i = 0; i < 6; i++) pen(c, [[42 + i * 9, 57], [38 + i * 9, 38], [46 + i * 9, 32]], bone, 3.4); cut(c, oval(18, 54, 15, 13), bone, { lift: 1 }); wash(c, oval(12, 53, 3.6, 4.4), INK); wash(c, oval(22, 53, 3.6, 4.4), INK); pen(c, [[104, 62], [126, 50], [142, 62]], bone, 5); cut(c, box(96, 60, 34, 24), '#5a3426', { lift: 1 }); cut(c, box(108, 56, 10, 6), BRASS, { lift: .5 }); word(c, 'STILL LATE', 113, 73, 8, CREAM); }],
  [8.6, 6.1, 420, 250, (c) => cave(c, 420, 250, () => { cut(c, [[-10, 196], [120, 188], [260, 198], [430, 188], [430, 260], [-10, 260]], '#3f7480', { lift: 1 }); for (let i = 0; i < 9; i++) pen(c, [[30 + i * 42, 206 + i * 7 % 24], [62 + i * 42, 206 + i * 7 % 24]], 'rgba(220,244,240,.5)', 2.4); cut(c, [[170, 196], [270, 196], [256, 214], [184, 214]], '#6b4833', { lift: 1.2 }); pen(c, [[220, 196], [220, 150]], '#4a3426', 4); cut(c, [[223, 152], [262, 188], [223, 188]], CREAM, { lift: .9 }); }, '#8a8468')],
  [-5.9, 7.7, 260, 170, (c) => cave(c, 260, 170, () => { for (let i = 0; i < 5; i++) cut(c, [[20 + i * 48, 170], [32 + i * 48, 100 + i % 2 * 26], [46 + i * 48, 170]], '#a8a084', { lift: 1 }); }, '#8a8468')],
  [8.7, 9.9, 330, 150, (c) => cave(c, 330, 150, () => { for (const x of [40, 160, 280]) { cut(c, box(x, 20, 12, 130), '#5a4030', { lift: 1 }); cut(c, box(x - 24, 16, 60, 11), '#6b4833', { lift: 1 }); } pen(c, [[[0, 138], [330, 138]], [[0, 146], [330, 146]]], '#5a5a58', 4); cut(c, [[92, 92], [150, 92], [142, 128], [100, 128]], '#6a7274', { lift: 1.4 }); for (const x of [106, 136]) cut(c, oval(x, 132, 9, 9), '#33383a', { lift: .8 }); for (let i = 0; i < 6; i++) cut(c, oval(100 + i * 9, 90 - i % 2 * 5, 7, 6, 7), BRASS, { lift: .7 }); }, '#74463c')],
  [-5, 12.4, 170, 170, (c) => { let p = []; for (let i = 0; i < 74; i++) { const a = i * .3, d = 6 + i * .98; p.push([85 + Math.cos(a) * d, 85 + Math.sin(a) * d]); } cut(c, oval(85, 85, 80, 80, 26), '#8a8478', { lift: 2 }); pen(c, p, '#4a463e', 5); for (let i = 20; i < 74; i += 2) { const a = i * .3, d = 6 + i * .98; pen(c, [[85 + Math.cos(a) * (d - 9), 85 + Math.sin(a) * (d - 9)], [85 + Math.cos(a) * d, 85 + Math.sin(a) * d]], '#5a554a', 2); } }],
  [8.4, 13.2, 150, 130, (c) => { cut(c, box(20, 0, 86, 128), '#a8323a', { lift: 1.8 }); cut(c, box(30, 26, 66, 90), '#2a3a40', { flat: 1 }); for (const y of [46, 68, 92]) pen(c, [[30, y], [96, y]], '#a8323a', 4); pen(c, [[63, 26], [63, 116]], '#a8323a', 4); word(c, 'TELEPHONE', 63, 13, 14, CREAM); }],
  [-6, 14.7, 560, 300, (c) => { pen(c, [[20, 250], [140, 200], [300, 190], [430, 214]], bone, 17); for (let i = 0; i < 9; i++) pen(c, [[120 + i * 32, 200 - Math.sin(i / 8 * 3) * 6], [96 + i * 33, 128 - Math.sin(i / 8 * 3.1) * 70], [140 + i * 31, 70 - Math.sin(i / 8 * 3.1) * 46]], bone, 9); const p = cut(c, [[420, 196], [450, 160], [520, 168], [556, 206], [548, 236], [470, 246], [430, 238]], bone, { lift: 2 }); on(c, p, () => { wash(c, oval(470, 196, 11, 13), INK); wash(c, [[498, 246], [556, 222], [556, 226], [500, 252]], INK); }); for (let i = 0; i < 6; i++) cut(c, [[482 + i * 12, 240 - i * 3], [488 + i * 12, 254 - i * 3], [493 + i * 12, 238 - i * 3]], '#f0e6cc', { lift: .5 }); }],
  [9, 16.4, 200, 190, (c) => { cut(c, box(10, 0, 160, 188), '#241c30', { lift: 2 }); cut(c, box(24, 14, 132, 174), '#4a3a5a', { print: 'boards', lift: 1 }); wash(c, box(28, 180, 124, 8), '#ffe6a0'); cut(c, oval(138, 104, 7, 7), BRASS, { lift: .7 }); cut(c, box(48, 44, 84, 34), CREAM, { lift: .8 }); word(c, 'OCCUPIED', 90, 62, 17, '#8f2f28'); }],
];
function cave(c, w, h, inside, col) { const p = cut(c, [[10, h * .5], [w * .1, h * .16], [w * .34, 6], [w * .66, 12], [w * .92, h * .2], [w - 8, h * .62], [w * .9, h - 8], [w * .5, h - 3], [w * .08, h - 9]], mix(col, INK, .72), { amt: 5, lift: .4 }); on(c, p, () => { for (let i = 0; i < 9; i++) cut(c, [[i * w / 8 - 14, -4], [i * w / 8 + 16, -4], [i * w / 8 + 2, h * .2 + (i * 37) % (h * .24)]], mix(col, INK, .3), { lift: 1 }); inside(); }); pen(c, [...p, p[0]], 'rgba(0,0,0,.45)', 5); }

// ---- the rooms
const PAINT = { ops: ['#7c4a3c', '#5a4030', 'boards'], def: ['#4c5a5e', '#33383a', 'slate'], util: ['#77725a', '#4e4a3c', 'tile'], law: ['#4a6078', '#2f3f50', 'stripe'] };
const TWEAK = { lab: ['#8a5a44', 'brick'], still: ['#7a5238', 'brick'], count: ['#5a6b48', 'damask'], office: ['#7a4a4a', 'damask'], plan: ['#6a4a5a', 'damask'], beds: ['#8a7a5c', 'damask'], vault: ['#5f5c50', 'slate'], sick: ['#9aa89c', 'check'], power: ['#75604a', 'brick'], air: ['#66705e', 'slate'], cells: ['#5a6470', 'brick'] };
const DECK = { still: [['clock', 78]], pack: [['calendar', 20]], office: [['gran', 26], ['graph', 74]], lab: [['clock', 100], ['poster', 226]], arms: [['flag', 128]], shop: [['tools', 184], ['calendar', 266]], ready: [['clock', 98], ['cards', 210]], bench: [['clock', 66]], records: [['gran', 150]], beds: [['calendar', 88]], stock: [['clock', 90]], sick: [['clock', 104]], guard: [['poster', 96]], disp: [['clock', 78]], kennel: [['gran', 90]] };
const art = new Map(); let wake = () => {};
/** The furniture is drawn in SVG, like every room upstairs, and arrives as a picture. */
function furniture(k) {
  let q = art.get(k); if (q) return q; folk = []; const w = B.ROOMS[k].w * 100, body = FURN[k](), img = new Image(); q = { img, folk, ok: false }; art.set(k, q);
  img.onload = () => { q.ok = true; for (const x of [...made.keys()]) if (x.startsWith('room' + k + ',')) made.delete(x); wake(); }; img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="384" viewBox="0 0 ${w} 128">${body}</svg>`); return q;
}
const lamp = (c, x) => { pen(c, [[x, 0], [x, 13]], INK, 1.6); cut(c, [[x - 9, 21], [x - 4, 12], [x + 4, 12], [x + 9, 21]], '#33383a', { lift: .7 }); wash(c, oval(x, 22, 4.500, 3), '#ffe9b0'); const g = c.createLinearGradient(0, 20, 0, 118); g.addColorStop(0, 'rgba(255,220,140,.34)'); g.addColorStop(1, 'rgba(255,214,130,.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 8, 22); c.lineTo(x + 8, 22); c.lineTo(x + 44, 118); c.lineTo(x - 44, 118); c.fill(); };
/** The hole, with its ragged edge of rock. */
const hole = (c, w, h) => { cut(c, [[-7, -8], [w + 7, -8], [w + 8, h + 8], [-8, h + 8]], '#120c0a', { amt: 4, step: 26, lift: .2 }); };
export function room(k, lv = 1, hurt = false) {
  const f = furniture(k), w = wide(k), P = B.ROOMS[k], [a, b, print0] = PAINT[P.side === 'law' ? 'law' : P.cat], [wall, print] = TWEAK[k] || [a, print0];
  return hold(`room${k},${lv},${hurt}`, w + 24, RH + 24, 2.5, (c) => {
    c.translate(12, 12); hole(c, w, RH); const r = rng(k.length * 71 + k.charCodeAt(0)), p = cut(c, box(0, 0, w, 110), wall, { print, lift: .4 });
    on(c, p, () => { for (let i = 0; i < 5; i++) wash(c, oval(r() * w, r() * 100, 14 + r() * 26, 8 + r() * 16, 11), 'rgba(16,8,4,.13)'); let x = r() * w, y = 6; const l = [[x, y]]; for (let i = 0; i < 7; i++) l.push([x += (r() - .4) * 12, y += 6 + r() * 7]); pen(c, l, 'rgba(12,8,8,.45)', 1); const g = c.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, 40); });
    cut(c, box(0, 96, w, 9), mix(b, INK, .15), { lift: .7 }); const fl = cut(c, [[0, 104], [w, 104], [w, 120], [0, 120]], mix(b, '#b98a5a', .2), { flat: 1 }); on(c, fl, () => { for (let x = 0; x < w + 20; x += 21) pen(c, [[x, 104], [x + (x - w / 2) * .06, 120]], 'rgba(10,6,4,.45)', 1); wash(c, box(0, 104, w, 5), 'rgba(0,0,0,.3)'); });
    for (const [n, x] of DECK[k] || []) { const [u, v, how] = HANG[n], z = .74; c.save(); c.translate(x * w / (P.w * 100), 27 + (44 - v) * .3); c.scale(z, z); how(c, -u / 2, 0); c.restore(); }
    const steel = P.cat === 'def' || P.side === 'law', post = steel ? '#596468' : '#6b4833'; for (let i = 1; i < P.w; i++) { cut(c, box(i * CW - 13, 8, 9, 97), mix(post, INK, .2), { lift: .8 }); }
    for (let i = 0; i < P.w; i++) if (!hurt || i) lamp(c, i * CW + CW / 2 - 6);
    if (f.ok) { c.save(); c.shadowColor = 'rgba(8,5,4,.55)'; c.shadowBlur = 8; c.shadowOffsetX = 4; c.shadowOffsetY = 6; c.drawImage(f.img, 0, 0, w, RH); c.restore(); }
    cut(c, box(-5, 114, w + 10, 13), mix(b, INK, .3), { print: steel ? 0 : 'boards', lift: 1 }); pen(c, [[-3, 116], [w + 3, 116]], 'rgba(255,240,205,.3)', 1.3);
    for (const x of [-5, w - 5]) { cut(c, box(x, -2, 10, 118), post, { lift: 1 }); if (lv > 2) for (const y of [4, 104]) cut(c, box(x - 1, y, 12, 6), BRASS, { lift: .4 }); } cut(c, box(-8, -6, w + 16, 11), mix(post, INK, .12), { lift: 1.2 }); if (steel) for (let x = 4; x < w; x += 22) wash(c, oval(x, 0, 1.5, 1.5), '#a8b0ae');
    c.font = '400 13px "Londrina Solid", sans-serif'; const nw = c.measureText(P.name).width + 16 + (lv > 0 ? 4 + lv * 6 : 0); cut(c, box(7, -8, nw, 18), '#231815', { lift: 1 }); pen(c, [[9, -6], [5 + nw, -6]], TAG[P.cat], 2); word(c, P.name, 14, 2, 13, CREAM, { a: 'left' }); for (let i = 0; i < lv; i++) wash(c, oval(nw - 1 - (lv - 1 - i) * 6, 1.5, 2, 2, 8), BRASS);
    if (hurt) { wash(c, box(0, 8, w, 108), 'rgba(12,7,6,.5)'); pen(c, [[[w * .3, 8], [w * .36, 34], [w * .27, 54], [w * .4, 82], [w * .33, 112]], [[w * .36, 34], [w * .5, 46]]], '#0a0605', 3.4); for (let i = 0; i < 9; i++) { const x = 12 + i * (w - 20) / 9, h = 6 + (i * 7) % 15; cut(c, [[x, 118], [x + 6, 118 - h], [x + 17, 114 - h * .5], [x + 20, 118]], '#6a5a4c', { lift: 1 }); } cut(c, [[w * .5, 20], [w * .5 + 9, 18], [w * .62 + 8, 112], [w * .62, 114]], '#5a4030', { lift: 1.6 }); c.save(); c.translate(w / 2, 62); c.rotate(-.08); cut(c, box(-36, -13, 72, 25), '#a8323a', { lift: 1.5 }); word(c, 'BROKEN', 0, 0, 20, CREAM); c.restore(); }
  });
}
const TAG = { ops: '#c0473c', def: '#6f9aa8', util: BRASS };
const shaft = (up, down) => hold(`shaft${up}${down}`, wide('shaft') + 24, FH + 26, 2, (c) => {
  const w = wide('shaft'), y0 = up ? -FH + RH - 6 : -8, h = RH + 8 - y0; c.translate(12, 12 + (up ? FH - RH : 0)); cut(c, box(-7, y0, w + 14, h + (down ? 4 : 0)), '#120c0a', { amt: up || down ? 2 : 4, lift: .2 });
  const p = cut(c, box(6, y0, w - 12, h - 6), '#3d322b', { print: 'brick', flat: 1 }); on(c, p, () => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.35, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, y0, w, h); });
  for (const x of [30, 62]) cut(c, box(x, y0, 6, h), '#8a6a44', { lift: 1.1, amt: .5 }); for (let y = y0 + 8; y < y0 + h - 4; y += 15.6) cut(c, box(28, y, 42, 5), '#a9804e', { lift: .9, amt: .5 });
  pen(c, [[86, y0], [86, y0 + h]], '#1a1512', 3); pen(c, [[12, y0], [15, y0 + h]], '#5a6466', 4); cut(c, box(80, 30, 12, 15), '#33383a', { lift: .7 }); wash(c, oval(86, 38, 3.500, 4.500), '#ffe0a0');
  if (!down) { cut(c, box(-5, 114, w + 10, 13), '#4a3a30', { print: 'boards', lift: 1 }); }
});
/** An opening between two neighbours. */
const door = () => hold('door', 34, 86, 2.5, (c) => { cut(c, box(3, 6, 28, 74), '#120c0a', { flat: 1 }); const g = c.createLinearGradient(4, 0, 30, 0); g.addColorStop(0, 'rgba(255,214,130,.34)'); g.addColorStop(.5, 'rgba(255,214,130,.05)'); g.addColorStop(1, 'rgba(255,214,130,.34)'); c.fillStyle = g; c.fillRect(6, 9, 22, 70); wash(c, box(6, 70, 22, 9), '#6a4c36'); for (const x of [1, 28]) cut(c, box(x, 4, 5, 75), '#7a5239', { lift: .8 }); cut(c, box(-1, 1, 36, 7), '#8a5f42', { lift: 1 }); });
const hatch = () => hold('hatch', 260, 130, 2, (c) => { cut(c, box(0, 0, 260, 60), '#77716a', { lift: 2 }); for (let x = 16; x < 260; x += 46) wash(c, oval(x, 18 + x % 9, 3, 3), '#4f4a45'); pen(c, [[8, 30], [60, 38], [90, 26]], '#4f4a45', 1.6); cut(c, box(76, 44, 108, 86), '#120c0a', { lift: .3 }); cut(c, box(84, 60, 92, 70), '#3d322b', { print: 'brick', flat: 1 }); wash(c, [[92, 44], [168, 44], [184, 130], [76, 130]], 'rgba(255,226,150,.2)'); cut(c, oval(130, 46, 44, 13), '#8b9296', { lift: 1 }); wash(c, oval(130, 46, 36, 9), '#ffe9b0'); for (const x of [105, 137]) cut(c, box(x, 48, 6, 90), '#8a6a44', { lift: 1 }); for (let y = 62; y < 130; y += 15.6) cut(c, box(103, y, 42, 5), '#a9804e', { lift: .9 }); cut(c, box(188, 22, 62, 24), '#a8323a', { lift: 1 }); word(c, 'WAY OUT', 219, 34, 15, CREAM); });
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
const post = (i) => hold('post' + i, 300, 96, 2, (c) => { for (const x of [40, 250]) cut(c, box(x, 20, 10, 76), '#6b4833', { lift: 1.2 }); cut(c, box(8, 8, 284, 58), '#8a5f42', { print: 'boards', lift: 1.8 }); word(c, B.ROCK[i][0].toUpperCase(), 150, 28, 24, '#1e1512', { max: 260 }); word(c, `Nobody digs here before chapter ${NUM[i + 1]}.`, 150, 50, 15, '#1e1512', { max: 262 }); });

/** One underground and the camera on it. */
export class Deep {
  constructor(s) { this.s = s; this.cv = document.createElement('canvas'); this.c = this.cv.getContext('2d'); this.z = innerWidth < 700 ? 1.02 : 1.35; this.x = (MX + B.SHAFT + .5) * CW; this.y = TOP + FH * .86; this.me = { x: B.SHAFT, y: 0, path: [], face: 1 }; this.ghosts = []; this.on = 0; this.foes = null; this.look = {}; this.dark = document.createElement('canvas'); this.old = 0; this.t = 0; }
  get W() { return (this.s.bunk.w + MX * 2) * CW; } get H() { return TOP + DEEP * FH + 90; }
  fit() { const b = this.cv.parentElement; this.w = b.clientWidth; this.h = b.clientHeight; const W = Math.round(this.w * DPR), H = Math.round(this.h * DPR); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.min = Math.max(this.w / this.W, Math.min(this.w / (13 * CW), this.h / (5 * FH))); this.clamp(); }
  clamp() { this.z = Math.min(2.6, Math.max(this.min || .3, this.z)); const a = this.w / 2 / this.z, b = this.h / 2 / this.z; this.x = this.W < a * 2 ? this.W / 2 : Math.min(this.W - a, Math.max(a, this.x)); this.y = Math.min(this.H - b, Math.max(b, this.y)); }
  zoom(k, px = this.w / 2, py = this.h / 2) { const wx = this.x + (px - this.w / 2) / this.z, wy = this.y + (py - this.h / 2) / this.z; this.z *= k; this.clamp(); this.x = wx - (px - this.w / 2) / this.z; this.y = wy - (py - this.h / 2) / this.z; this.clamp(); this.to = null; this.last = 0; this.go(); }
  pan(dx, dy) { this.x -= dx / this.z; this.y -= dy / this.z; this.to = null; this.last = 0; this.clamp(); this.go(); }
  aim(x, y, now) { if (now || calm()) { this.x = x; this.y = y; this.clamp(); this.to = null; } else this.to = [x, y]; this.go(); }
  /** Your own way down there: along the floors and up or down the ladders. */
  walk(tx, ty) {
    const s = this.s, m = this.me, a = [Math.round(m.x), Math.round(m.y)], from = new Map([[a + '', null]]), q = [a]; let end = null; if (!B.cellAt(s, ...a)) { m.x = B.SHAFT; m.y = 0; a[0] = B.SHAFT; a[1] = 0; from.clear(); from.set(a + '', null); }
    while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) { end = [x, y]; break; } const c = B.cellAt(s, x, y), n = [[x - 1, y], [x + 1, y]]; if (c?.k === 'shaft') n.push([x, y - 1], [x, y + 1]); for (const p of n) { const d = B.cellAt(s, ...p); if (!d || from.has(p + '') || (p[1] !== y && d.k !== 'shaft')) continue; from.set(p + '', [x, y]); q.push(p); } }
    const out = []; for (let p = end; p; p = from.get(p + '')) out.unshift(p); if (calm() && end) { m.x = tx; m.y = ty; m.path = []; } else m.path = out.slice(1); this.go();
  }
  foot(x, y) { return [cellX(x) + CW / 2 - 7, cellY(y) + 119]; }
  go() { if (this.busy) return; this.busy = true; requestAnimationFrame((t) => { this.busy = false; if (this.cv.isConnected) this.frame(t); }); }
  frame(t) {
    const dt = this.old ? Math.min(.05, (t - this.old) / 1000) : 0; this.old = t; this.t += dt; this.tick?.(dt); if (this.stop) return;
    const m = this.me; if (m.path.length) { const [x, y] = m.path[0], v = dt * 3.4, dx = x - m.x, dy = y - m.y; if (Math.abs(dx) > .01) m.face = Math.sign(dx); m.climb = Math.abs(dy) > .01; if (Math.hypot(dx, dy) <= v) { m.x = x; m.y = y; m.path.shift(); } else { m.x += Math.sign(dx) * Math.min(v, Math.abs(dx)); m.y += Math.sign(dy) * Math.min(v, Math.abs(dy)); } } else m.climb = false;
    if (this.to) { const k = 1 - .002 ** dt, dx = this.to[0] - this.x, dy = this.to[1] - this.y, was = [this.x, this.y]; this.x += dx * k; this.y += dy * k; this.clamp(); if (dt && Math.hypot(this.x - was[0], this.y - was[1]) < .04) this.to = null; }
    // when nothing much moves, half the frames are enough, and kinder to a phone
    if (m.path.length || this.to || this.foes || !dt || t - (this.last || 0) > 30) { this.last = t; this.paint(); this.after?.(); } if (!calm() || m.path.length || this.to || this.foes) this.go();
  }
  paint() {
    const { c, s, z } = this, d = B.depth(s), G = s.saga.ch, L = this.x - this.w / 2 / z, T = this.y - this.h / 2 / z, RR = L + this.w / z, BB = T + this.h / z, see = (x, y, w, h) => x < RR && x + w > L && y < BB && y + h > T;
    c.setTransform(DPR * z, 0, 0, DPR * z, -L * z * DPR, -T * z * DPR); c.imageSmoothingQuality = 'high'; c.fillStyle = '#1a1310'; c.fillRect(L, T, RR - L, BB - T);
    const from = Math.floor(L / TW), to = Math.floor(RR / TW), y0 = (i) => TOP - 14 + i * layerH;
    for (let i = -1; i < 7; i++) if (y0(i) < BB && y0(i + 1) > T) for (let k = from; k <= to; k++) c.drawImage(rock(Math.min(5, Math.max(0, i))), k * TW, y0(i), TW + .5, layerH + .5);
    for (let i = 1; i < 6; i++) if (y0(i) - 12 < BB && y0(i) + 34 > T) for (let k = from; k <= to; k++) c.drawImage(edge(i - 1), k * TW, y0(i) - 12, TW + .5, 46);
    LOST.forEach(([x, y, w, h, how], i) => { const X = (MX + B.SHAFT + x + (x > 0 ? s.bunk.w - 12 : 0)) * CW, Y = TOP + y * FH; if (see(X, Y, w, h)) c.drawImage(hold('lost' + i, w + 10, h + 10, 1.6, (g) => how(g)), X, Y, w + 10, h + 10); });
    const has = (x, y) => B.cellAt(s, x, y), hx = (MX + B.SHAFT) * CW; c.drawImage(hatch(), hx - 74, TOP - 126, 260, 130);
    if (d < DEEP && see(hx - 100, TOP + d * FH, 300, 100)) c.drawImage(post(d / 3), hx - 94, TOP + d * FH + 34, 300, 96);
    for (const [x, y] of s.bunk.shafts) { const up = y === 0 || has(x, y - 1)?.k === 'shaft' ? 1 : 0, dn = has(x, y + 1)?.k === 'shaft' ? 1 : 0, X = cellX(x), Y = cellY(y); if (see(X, Y - 40, CW, FH + 40)) c.drawImage(shaft(up, dn), X - 12, Y - 12 - (up ? FH - RH : 0), wide('shaft') + 24, FH + 26); }
    for (const r of s.bunk.rooms) { const X = cellX(r.x), Y = cellY(r.y), w = wide(r.k); if (see(X, Y, w, RH)) c.drawImage(room(r.k, B.levelOf(s, r), r.hurt), X - 12, Y - 12, w + 24, RH + 24); }
    for (let y = 0; y < d; y++) for (let x = 0; x < s.bunk.w - 1; x++) { const a = has(x, y), b = has(x + 1, y); if (a && b && a !== b && !(a.k === b.k && a.x === b.x) && see(cellX(x), cellY(y), CW * 2, RH)) c.drawImage(door(), cellX(x + 1) - 24, cellY(y) + 38, 34, 86); }
    const stand = (img, x, y, k, face) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, 44 * k, 7 * k, 0, 0, 7); c.fill(); c.scale(face * k, k); c.drawImage(img, -64, -216, 156, 226); c.restore(); }, step = (go, t) => (go ? [null, 1.57, null, -1.57][Math.floor(t * 8.7) % 4] : null);
    if (z > .42) for (const r of s.bunk.rooms) { if (r.hurt || !see(cellX(r.x), cellY(r.y), wide(r.k), RH)) continue; const f = furniture(r.k), q = wide(r.k) / (B.ROOMS[r.k].w * 100); f.folk.forEach(([n, x, face, k], i) => { const p = this.t * .5 + r.id * 2.3 + i * 1.7, w = Math.sin(p), go = !calm() && !this.foes && Math.abs(Math.cos(p)) > .75 && Math.sin(p * .37) > .1, X = cellX(r.x) + x * q + (calm() ? 0 : Math.max(0, Math.sin(p * .37) - .1) * w * 12); stand(sprite(who(n), { mood: 55 }, step(go, this.t + i)), X, cellY(r.y) + 119, k * 1.04, go ? Math.sign(Math.cos(p)) || 1 : face); }); }
    if (!this.foes && this.look.who) { const [X, Y] = this.foot(this.me.x, this.me.y); stand(sprite(this.look.who, this.look.o, step(this.me.path.length, this.t)), X, Y, .42, this.me.face); }
    // whatever the lamps do not reach
    const q = 7, dk = this.dark, g = dk.getContext('2d'), W = Math.ceil(this.w / q) + 1, H = Math.ceil(this.h / q) + 1; if (dk.width !== W || dk.height !== H) { dk.width = W; dk.height = H; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.fillStyle = 'rgba(9,6,8,.5)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.setTransform(z / q, 0, 0, z / q, -L * z / q, -T * z / q);
    const low = TOP + d * FH, sh = g.createLinearGradient(0, low - 30, 0, low + FH * 3); sh.addColorStop(0, 'rgba(7,5,8,0)'); sh.addColorStop(.35, 'rgba(7,5,8,.3)'); sh.addColorStop(1, 'rgba(7,5,8,.52)'); g.fillStyle = sh; g.fillRect(L, low - 30, RR - L + 9, BB - low + 40);
    g.globalCompositeOperation = 'destination-out'; const glow = (x, y, r, a) => { if (!see(x - r, y - r, r * 2, r * 2)) return; const w = g.createRadialGradient(x, y, r * .15, x, y, r); w.addColorStop(0, `rgba(0,0,0,${a})`); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const r of s.bunk.rooms) { const w = wide(r.k), X = cellX(r.x), Y = cellY(r.y), n = r.hurt ? .35 + (calm() ? 0 : Math.max(0, Math.sin(this.t * 13 + r.id) * Math.sin(this.t * 3.1)) * .3) : 1; if (!see(X - 200, Y - 200, w + 400, RH + 400)) continue; g.fillStyle = `rgba(0,0,0,${n})`; g.fillRect(X - 2, Y - 2, w + 4, RH + 2); for (let i = 0; i < B.ROOMS[r.k].w; i++) glow(X + i * CW + CW / 2, Y + 56, 185, .62 * n); }
    for (const [x, y] of s.bunk.shafts) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(cellX(x), cellY(y) - 28, wide('shaft'), FH); glow(cellX(x) + 80, cellY(y) + 40, 120, .6); } glow(hx + 56, TOP - 70, 170, .95); if (d < DEEP) glow(hx + 56, low + 72, 210, .62); for (const f of this.ghosts) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(cellX(f.x), cellY(f.y), wide(f.k), RH); }
    c.imageSmoothingEnabled = true; c.drawImage(dk, L, T, W * q / z, H * q / z);
    // marks that have to be seen whatever the light
    for (const f of this.ghosts) { const X = cellX(f.x), Y = cellY(f.y), w = wide(f.k), a = calm() ? .5 : .42 + Math.sin(this.t * 3.4) * .12; c.save(); if (!f.can) c.filter = 'grayscale(1)'; c.fillStyle = `rgba(224,181,102,${a})`; c.fillRect(X, Y, w, RH); c.strokeStyle = '#f3d58a'; c.lineWidth = 3; c.setLineDash([11, 7]); c.strokeRect(X + 2, Y + 2, w - 4, RH - 4); c.restore(); const n = Math.max(20, 16 / z), y = Y + RH / 2; c.font = `400 ${n}px "Londrina Solid", sans-serif`; const tw = c.measureText(f.text).width + 18; c.fillStyle = '#231815'; c.fillRect(X + w / 2 - tw / 2, y - n * .8, tw, n * 1.6); word(c, f.text, X + w / 2, y + 1, n, f.can ? '#f3d58a' : '#c9b9a0'); }
    const sel = s.bunk.rooms.find((r) => r.id === this.on); if (sel) { c.strokeStyle = '#f0c566'; c.lineWidth = Math.max(4, 3 / z); c.strokeRect(cellX(sel.x) - 7, cellY(sel.y) - 9, wide(sel.k) + 14, RH + 19); }
    if (z < .82 && !this.foes) for (const r of s.bunk.rooms) { const Y = cellY(r.y) + 5, n = Math.min(12.500 / z, 40), nm = B.ROOMS[r.k].name; if (!see(cellX(r.x), Y - 20, wide(r.k), 40)) continue; c.font = `400 ${n}px "Londrina Solid", sans-serif`; const tw = Math.min(wide(r.k) - 4, c.measureText(nm).width + n * .7), X = cellX(r.x) + tw / 2 + 2; c.fillStyle = r.hurt ? '#a8323a' : 'rgba(26,18,15,.92)'; c.fillRect(X - tw / 2, Y - n * .7, tw, n * 1.4); word(c, nm, X, Y + 1, n, CREAM, { max: tw - 6 }); }
    if (this.foes) this.foes(c, stand, step);
  }
}
/** A room on its own, for a list. */
export function thumb(v) { const k = v.dataset.room, f = () => { if (!v.isConnected) return; const sh = k === 'shaft', q = sh ? shaft(1, 1) : room(k, 0), c = v.getContext('2d'), w = q.width, h = q.height, z = Math.max(v.width / (w * (sh ? .8 : .94)), v.height / (h * (sh ? .5 : .84))); c.clearRect(0, 0, v.width, v.height); c.imageSmoothingQuality = 'high'; c.drawImage(q, (v.width - w * z) / 2, (v.height - h * z) / 2, w * z, h * z); if (!sh && z) for (const [n, x, face, s] of furniture(k).folk) { const u = z * 2.5, X = (v.width - w * z) / 2 + (12 + x * wide(k) / (B.ROOMS[k].w * 100)) * u, Y = (v.height - h * z) / 2 + 131 * u; c.save(); c.translate(X, Y); c.scale(face * s * u, s * u); c.drawImage(sprite(who(n), { mood: 55 }), -64, -216, 156, 226); c.restore(); } }; f(); return f; }
export const onArt = (f) => { wake = f; };
