// The bunker on screen: a cut through the ground under your headquarters, room by room, and the raid that comes down the ladder.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as B from '../engine/bunker.js';
import * as U from '../engine/turf.js';
import { at, box, cut, ink as pen, mix, oval, rng } from './kit.js';
import { PROPS, many } from './props.js';
import { avatar, pet } from './avatar.js';
import { who } from './trade.js';
import { nice } from './crew.js';
import { rig } from './games.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const { usd } = L, pc = (x) => Math.round(x * 100) + '%', low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const R = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`, D = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`, LN = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, O = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const FL = 116; // the floor line inside a room, whose picture is 100 wide for every cell and 128 tall
const put = (k, x, z = .44) => `<g transform="translate(${x} ${FL}) scale(${z})">${PROPS[k]()}</g>`;
const man = (i, x, face = 1, k = .4) => `<g transform="translate(${x} ${FL + 5}) scale(${k * face} ${k})">${avatar(who(i), { mood: 55 })}</g>`;
const dog = (x, f = 1) => `<g transform="translate(${x} ${FL + 3}) scale(${.95 * f} .95)">${pet('dog')}</g>`;
const screens = (x, y, n, c = '#7fc0c4') => many(n, (i) => R(x + (i % 3) * 25, y + (i / 3 | 0) * 21, 22, 18, '#17181d') + R(x + 2 + (i % 3) * 25, y + 2 + (i / 3 | 0) * 21, 18, 14, i % 4 === 2 ? '#c9b98a' : c, 'opacity=".85"') + D(`M${x + 4 + (i % 3) * 25} ${y + 14 + (i / 3 | 0) * 21}l5-6 4 3 6-7`, 'none', 'stroke="#17181d" stroke-width="1.4"'));
const pipes = (w, c = '#6a5a48') => LN(`M0 18H${w}M0 26H${w}`, c, 4) + many(w / 50 | 0, (i) => R(22 + i * 50, 13, 6, 18, '#4a3e32'));
/** What stands in each room. w is its width in the picture. */
const FURN = {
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
const WALL = { ops: ['#5a4a3e', '#3a302a'], def: ['#4a545a', '#2b3136'], util: ['#5e5a4a', '#36332a'] }, BLUE = ['#46586a', '#29343f'], TAG = { ops: '#a8323a', def: '#3f6474', util: '#c39a4e' };
const wallOf = (k) => (B.ROOMS[k].side === 'law' ? BLUE : k === 'vault' ? ['#5a5648', '#38352b'] : WALL[B.ROOMS[k].cat]);
const pics = new Map();
/** A room as a picture, the same one until something about it changes. */
function pic(k) {
  if (pics.has(k)) return pics.get(k); const w = B.ROOMS[k].w * 100, [a, b] = wallOf(k);
  const x = `<svg viewBox="0 0 ${w} 128" preserveAspectRatio="none" aria-hidden="true">${R(0, 0, w, 128, a)}${many(w / 50, (i) => LN(`M${25 + i * 50} 0V${FL}`, b, 1.2))}${R(0, 0, w, 7, b)}${R(0, FL - 9, w, 9, b, 'opacity=".55"')}${R(0, FL, w, 12, '#231d1b')}${many(B.ROOMS[k].w, (i) => D(`M${36 + i * 100} 7l-22 ${FL - 7}h72L${64 + i * 100} 7z`, '#f3cf86', 'opacity=".09"') + LN(`M${50 + i * 100} 0v9`, '#17181d', 2) + O(50 + i * 100, 12, 4.500, '#f3cf86'))}${FURN[k]()}</svg>`; pics.set(k, x); return x;
}
const crack = (w) => `<svg class="crack" viewBox="0 0 ${w * 100} 128" preserveAspectRatio="none" aria-hidden="true">${R(0, 0, w * 100, 128, '#17100c', 'opacity=".5"')}${LN(`M${w * 30} 0l12 34-20 22 26 30-14 42M${w * 74} 128l-10-36 22-20-14-40`, '#0c0808', 4)}${many(6, (i) => D(`M${10 + i * w * 16} 118l9-13 12 13z`, '#6a5a4c'))}</svg>`;
const LADDER = `<svg viewBox="0 0 100 128" preserveAspectRatio="none" aria-hidden="true">${R(0, 0, 100, 128, '#2f2924')}${R(8, 0, 84, 128, '#3a332c')}${LN('M34 0v128M66 0v128', '#8a6a44', 6)}${many(6, (i) => LN(`M34 ${12 + i * 21}h32`, '#a9804e', 5))}</svg>`;
const urls = new Map();
/** A sheet of one kind of rock, cut from paper. */
function rock(i) {
  if (urls.has(i)) return urls.get(i); const [, q] = B.ROCK[i], v = document.createElement('canvas'), W = 560, H = 300, K = Math.min(2, globalThis.devicePixelRatio || 1); v.width = W * K; v.height = H * K; const c = v.getContext('2d'), r = rng(i * 17 + 3); c.scale(K, K);
  at(K, () => {
    c.fillStyle = q; c.fillRect(0, 0, W, H); for (let n = 0; n < 5; n++) { const y = 20 + n * 62 + r() * 20, p = [[-20, y]]; for (let x = 0; x <= W + 20; x += 56) p.push([x, y + r() * 16 - 8]); p.push([W + 20, y + 40], [-20, y + 40]); cut(c, p, mix(q, n % 2 ? '#17100c' : '#d8c8a8', .07 + r() * .05), { lift: .7 }); }
    for (let n = 0; n < (i < 1 ? 26 : 40); n++) { const x = r() * W, y = r() * H, a = 4 + r() * (i ? 20 : 11), m = i ? [[x, y - a * .5], [x + a, y - a * .3], [x + a * .9, y + a * .4], [x + a * .2, y + a * .6], [x - a * .3, y + a * .2]] : oval(x, y, a, a * .6, 9); cut(c, m, mix(q, r() < .5 ? '#1a1410' : '#e6dcc4', .12 + r() * .14), { lift: .5 }); }
    if (i === 0) for (let n = 0; n < 9; n++) { const x = r() * W, y = r() * 120; pen(c, [[x, y], [x + 8, y + 22], [x + 2, y + 44], [x + 12, y + 66]], '#4a3020', 2); }
    if (i === 2) for (let n = 0; n < 14; n++) { const x = r() * W, y = r() * H; pen(c, [[x, y], [x, y + 14 + r() * 22]], '#a9cdd0', 1.6); } if (i === 3) for (let n = 0; n < 50; n++) cut(c, oval(r() * W, r() * H, 2, 2, 6), '#e0b0a0', { flat: 1 });
    if (i === 4) for (let n = 0; n < 12; n++) { const x = n * 50; pen(c, [[x, 0], [x + r() * 8 - 4, H]], '#1a1a20', 2); } if (i === 5) for (let n = 0; n < 26; n++) { const x = r() * W, y = r() * H; cut(c, [[x, y - 9], [x + 5, y], [x, y + 7], [x - 5, y]], n % 3 ? '#b8924a' : '#8a6ab0', { lift: .4 }); }
  });
  const u = v.toDataURL('image/jpeg', .85); urls.set(i, u); return u;
}

// ---- the picture
const name = (k) => B.ROOMS[k].name, act = (a, v, t, off, cls = '') => `<button class="${cls}" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
const box3 = (x, y, w) => `left:calc(var(--ox) + var(--cw)*${x});top:calc(var(--ch)*${y} + var(--sky));width:calc(var(--cw)*${w});height:var(--ch)`;
function ground(s, inner, cls = '') {
  const d = B.depth(s), last = Math.min(5, d / 3), all = d + (last < 6 && d < 18 ? 1.2 : .25), G = s.saga.ch;
  return `<div class="under ${cls}" tabindex="0"><div class="cut" style="--n:${s.bunk.w};height:calc(var(--ch)*${all} + var(--sky))"><div class="above"><u style="left:calc(var(--ox) + var(--cw)*${B.SHAFT + .5} - 63px)"></u><span>${s.saga.ch > 1 ? 'Your headquarters' : 'Your garage'}</span></div>
    ${many(Math.min(6, G + 1), (i) => `<i class="rock" style="top:calc(var(--ch)*${i * 3} + var(--sky));height:calc(var(--ch)*${i < G ? 3 : 1.2});background-image:url(${rock(i)})"><b>${B.ROCK[i][0]}</b></i>`)}
    ${d < 18 ? `<div class="floor0" style="top:calc(var(--ch)*${d} + var(--sky))">Chapter ${['', 'one', 'two', 'three', 'four', 'five', 'six'][G + 1]} starts here</div>` : ''}
    ${s.bunk.shafts.map(([x, y]) => `<div class="cell" style="${box3(x, y, 1)}">${LADDER}</div>`).join('')}${inner}</div></div>`;
}
const rooms = (s, on, tag = 'button') => s.bunk.rooms.map((r) => { const R0 = B.ROOMS[r.k], lv = B.levelOf(s, r); return `<${tag} class="cell ${r.id === on ? 'on' : ''}" style="${box3(r.x, r.y, R0.w)}" ${tag === 'button' ? `data-act="bkpick" data-v="r:${r.id}" aria-label="${R0.name}${r.hurt ? ', broken' : ''}"` : ''}>${pic(r.k)}${r.hurt ? crack(R0.w) : ''}<em><s style="background:${TAG[R0.cat]}"></s>${R0.name}</em>${r.hurt ? '<strong>Broken</strong>' : lv ? `<small>${lv}</small>` : ''}</${tag}>`; }).join('');

const OPEN = { lab: ['jobs', 'See today’s work'], arms: ['jobs', 'See today’s work'], plan: ['heist', 'Plan a heist'], office: ['rackets', 'See the rackets'], shop: ['rackets', 'See the rackets'], radio: ['rackets', 'See the rackets'], ready: ['force', 'Your units'], bench: ['force', 'Your units'], kennel: ['force', 'Your units'], records: ['force', 'Your units'], server: ['force', 'Your units'], cells: ['case', 'The case'] };
const WHY = { gate: 'Raiders stop here and work on the door.', guard: 'They shoot at anybody within three rooms. They also take districts for you.', cams: 'Fewer raids find you, and fewer busts.', dogs: 'They go for anybody within three rooms.', gun: 'It fires at anybody within three rooms.', gas: 'Raiders walk through it at half speed, and it hurts all the way.', zap: 'One large shock for everybody who crosses it.', decoy: 'Raiders stop to rob it. It takes them a while to read the covers.' };
function what(s, r) {
  const R0 = B.ROOMS[r.k], on = B.route(s).some((c) => c[2] === r), f = B.force(s, r); if (r.hurt) return R0.cat === 'ops' ? 'Broken. Whatever runs in here makes half until it is mended.' : R0.cat === 'def' ? 'Broken. It does nothing until it is mended.' : 'Broken. It does half its job until it is mended.';
  if (R0.gives) { const u = B.supply(s)[R0.gives]; return `Gives ${u.got} ${{ power: 'power', air: 'air', crew: 'crew' }[R0.gives]}, and ${u.used} is in use.`; }
  if (r.k === 'vault') return `If raiders reach it, ${pc(B.kept(s))} of what they came for stays put.`; if (r.k === 'count') return `Washes up to ${usd(B.washes(s))} of dirty cash every Monday and keeps ${pc(B.FEE)}.`; if (r.k === 'stock') return `You can hold ${pc(.25 * r.lv)} more product before the police start to notice.`;
  if (R0.cat === 'def' && r.k !== 'cams') return `${WHY[r.k]} <b>Worth ${Math.round(f * (on ? 1 : B.OFF))} strength${on ? ', on the way to the vault' : `. It would be ${f} on the way to the vault`}.</b>`;
  return WHY[r.k] || R0.line;
}
const bars = (s) => { const u = B.supply(s); return `<div class="supply">${[['power', 'Power'], ['air', 'Air'], ['crew', 'Crew']].map(([k, n]) => `<div class="${u[k].used >= u[k].got ? 'full' : ''}"><b>${n}</b><span>${u[k].used} of ${u[k].got}</span><i><u style="width:${Math.min(100, u[k].used / Math.max(1, u[k].got) * 100)}%"></u></i></div>`).join('')}<div><b>Defense</b><span>${U.defence(s)}</span></div></div>`; };
/** sel.bk says what the sheet under the picture is about: '' nothing, r:id a room, b:cat what to build, p:key where to put it, m:id where to move it. */
export function bunker(s, sel) {
  let [m, v] = String(sel.bk || '').split(':'); let r = 'rm'.includes(m) && m ? s.bunk.rooms.find((q) => q.id === +v) : null; if ((m === 'r' || m === 'm') && !r) m = ''; const cash = B.purse(s), pocket = s.bureau ? ` You have ${nice(s.bureau.budget)} of the bureau’s money to spend first.` : '';
  let ghosts = '', body, foot;
  if (m === 'p' || m === 'm') {
    const k = m === 'p' ? v : r.k, w = k === 'shaft' ? 1 : B.ROOMS[k].w, list = B.spots(s, k, m === 'm' ? r : undefined).filter(([x, y]) => !r || x !== r.x || y !== r.y), n = k === 'shaft' ? 'ladder' : name(k).toLowerCase();
    ghosts = list.map(([x, y]) => { const c = m === 'p' ? B.digCost(s, k, y) : B.moveCost(s, r, y); return `<button class="cell ghost" style="${box3(x, y, w)}" data-act="${m === 'p' ? 'bkbuild' : 'bkplace'}" data-v="${m === 'p' ? k : r.id}:${x}:${y}" ${cash < c ? 'disabled' : ''} aria-label="Here, ${usd(c)}"><b>${nice(c)}</b></button>`; }).join('');
    body = `<div class="detail"><h3>${m === 'p' ? 'Where does the ' + n + ' go' : 'Move the ' + n}?</h3><p>${list.length ? `Tap a marked space. Deeper rock costs more to dig.${k === 'shaft' ? ' Rooms on a new floor need a ladder beside them.' : ''}` : 'Nowhere fits it now. Dig a ladder down, or widen the bunker.'}</p></div>`; foot = act('bkpick', m === 'p' ? 'b:' + (k === 'shaft' ? 'util' : B.ROOMS[k].cat) : 'r:' + r.id, 'Back', false, 'pale') + (list.length || k === 'shaft' ? '' : act('bkpick', 'p:shaft', 'Dig a ladder', !!B.noBuild(s, 'shaft'), 'main'));
  } else if (m === 'b') {
    const cat = B.CATS[v] ? v : 'ops', list = [...B.offered(s, cat), ...(cat === 'util' ? ['shaft'] : [])];
    body = `<div class="tabs2 three">${Object.entries(B.CATS).map(([k, n]) => `<button data-act="bkpick" data-v="b:${k}" aria-pressed="${k === cat}">${n}<small>${s.bunk.rooms.filter((q) => B.ROOMS[q.k].cat === k).length} of ${B.offered(s, k).length}</small></button>`).join('')}</div><div class="picks bk">${list.map((k) => { const sh = k === 'shaft', no = B.noBuild(s, k), y = sh ? 0 : 3 * (B.ROOMS[k].min || 0), c = B.digCost(s, k, y), u = sh ? null : B.ROOMS[k].use; return `<button data-act="bkpick" data-v="p:${k}" ${no ? 'disabled' : ''}><b>${sh ? 'Ladder' : name(k)}<i>${no === 'You have one.' ? 'Built' : `from ${nice(c)}`}</i></b><small>${no && no !== 'You have one.' ? no : sh ? 'Down to the next floor, or up from it.' : B.ROOMS[k].line}${!no && u && (u[0] || u[1]) ? ` Uses ${[u[0] && `${u[0]} power`, u[1] && `${u[1]} crew`].filter(Boolean).join(', ')}.` : ''}</small></button>`; }).join('')}</div>`; foot = act('bkpick', '', 'Back', false, 'pale');
  } else if (m === 'r') {
    const R0 = B.ROOMS[r.k], lv = B.levelOf(s, r), c = B.upCost(s, r), use = B.inUse(s, r), o = OPEN[r.k], next = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv + 1] : null, now = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv].name : `Level ${lv}`;
    body = `<div class="detail"><h3>${R0.name}<i>${now}</i></h3><p>${what(s, r)}</p>${!r.hurt && c ? `<p class="soft">Next: ${next ? low(next.name) : R0.more ? `level ${lv + 1}, ${R0.more}` : `level ${lv + 1}`}, ${usd(c)}.</p>` : ''}<div class="acts">${r.hurt ? '' : act('bkpick', 'm:' + r.id, 'Move it', false, 'pale')}${use ? '' : act('bkfill', r.id, `Fill it in, get ${nice(B.worth(s, r))}`, false, 'pale')}${r.k === 'gate' || r.k === 'guard' ? act('bkopen', 'turf', 'Turf', !!s.bureau, 'pale') : ''}</div></div>`;
    foot = act('bkpick', '', 'Back', false, 'pale') + (o && !r.hurt ? act('bkopen', o[0], r.k === 'lab' && !s.ops.drug ? 'Choose a product' : r.k === 'arms' && !s.ops.gun ? 'Start dealing' : o[1], false, c ? 'pale' : 'main') : '') + (r.hurt ? act('bkmend', r.id, `Mend it, ${nice(B.mendCost(s, r))}`, cash < B.mendCost(s, r), 'main') : c ? act('bkraise', r.id, `Improve, ${nice(c)}`, cash < c || (r.k === 'lab' && !s.ops.drug), 'main') : '');
  } else {
    const p = U.raidChance(s), wide = B.wideCost(s), broke = s.bunk.rooms.filter((q) => q.hurt).length, path = B.route(s).length - 1;
    body = `${bars(s)}<div class="detail">${s.bunk.seen ? `<p>${p ? `<b>About a ${pc(p)} chance of a raid each week.</b> ` : 'Nobody has a reason to come down here yet. '}Raiders walk ${path} step${path > 1 ? 's' : ''} from the hatch to the vault, so put the defenses between the two.${broke ? ` <b class="red-t">${broke} room${broke > 1 ? 's are' : ' is'} broken.</b>` : ''}</p>` : `<p><b>${s.bureau ? 'The bureau' : 'Everything crooked'} works down here now.</b> Every kind of operation needs its own room, and a room has to touch a ladder or another room.</p><p>Raiders come down the hatch and walk to the vault. Put the vault deep, and defenses in the way.${pocket}</p>`}</div>`;
    foot = act('bkpick', 'b:ops', 'Build', false, 'main') + (wide ? act('bkwide', '', `Dig wider, ${nice(wide)}`, cash < wide, 'pale') : '') + (s.saga.ch < 6 ? act('bkdeep', '', 'Dig deeper', false, 'pale') : '');
  }
  return ['Underground', `${ground(s, rooms(s, r?.id) + ghosts, ghosts ? 'placing' : '')}<div class="under-low">${body}</div>`, foot];
}

// ---- where you were looking, kept from one drawing to the next
let pos = null;
export function mounted(root, s, sel) {
  const v = root.querySelector('.under:not(.raid)'); if (!v) { pos = null; return; } const g = v.querySelector('.ghost'), on = v.querySelector('.cell.on'), show = (e) => { v.scrollLeft = Math.max(0, e.offsetLeft + e.offsetWidth / 2 - v.clientWidth / 2); v.scrollTop = Math.max(0, e.offsetTop + e.offsetHeight / 2 - v.clientHeight / 2); };
  if (pos) { v.scrollLeft = pos[0]; v.scrollTop = pos[1]; } else { const q = v.querySelector('.cell'); v.scrollLeft = q.offsetLeft + q.offsetWidth / 2 - v.clientWidth / 2; v.scrollTop = 0; }
  const seen = (e) => { const a = e.getBoundingClientRect(), b = v.getBoundingClientRect(); return a.left > b.left - 8 && a.right < b.right + 8 && a.top > b.top - 8 && a.bottom < b.bottom + 8; }; if (g && ![...v.querySelectorAll('.ghost')].some(seen)) show(g); else if (on && !seen(on)) show(on);
  pos = [v.scrollLeft, v.scrollTop]; v.onscroll = () => { pos = [v.scrollLeft, v.scrollTop]; };
  let from = null, far = 0; v.onpointerdown = (e) => { if (e.pointerType !== 'mouse') return; from = [e.clientX, e.clientY, v.scrollLeft, v.scrollTop]; far = 0; }; v.onpointermove = (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; far = Math.max(far, Math.hypot(dx, dy)); if (far > 6) { v.scrollLeft = from[2] - dx; v.scrollTop = from[3] - dy; } }; v.onpointerup = v.onpointerleave = () => { from = null; };
  v.addEventListener('click', (e) => { if (far > 6) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true);
}

// ---- a raid, played: they come down the ladder, and every tap is a shot
export function raidView(app, s, str, theirs) {
  if (rig.on) return Promise.resolve(1); const g = B.startRaid(s, str), n = g.foes.length;
  app.innerHTML = `<div class="game raidgame"><header><div><h2>${theirs}</h2><p>Tap them before they reach the vault.</p></div><b class="tally2">${n} left</b></header>${ground(s, rooms(s, 0, 'div') + g.foes.map((f, i) => `<div class="foe" data-i="${i}" hidden><svg viewBox="-50 -200 100 206" aria-hidden="true"><g class="turn">${avatar({ ...who(i * 3 + 2), hat: 'beanie' }, { mood: 8 })}</g></svg><u><s></s></u></div>`).join(''), 'raid')}</div>`;
  const v = app.querySelector('.under'), els = [...app.querySelectorAll('.foe')], left = app.querySelector('.tally2'), first = v.querySelector('.cell'), cw = first.offsetWidth, ox = first.offsetLeft - B.SHAFT * cw, rowH = v.querySelector('.cell').offsetHeight, sky = v.querySelector('.above').offsetHeight, xy = (a) => { if (a < 0) return [ox + (B.SHAFT + .5) * cw, sky + a * rowH * .5 + rowH * .4]; const i = Math.min(g.path.length - 1, Math.floor(a)), p = g.path[i], q = g.path[Math.min(g.path.length - 1, i + 1)], f = a - i; return [ox + (p[0] + (q[0] - p[0]) * f + .5) * cw, sky + (p[1] + (q[1] - p[1]) * f + .92) * rowH]; };
  const spark = (x, y, c = '') => { const e = document.createElement('i'); e.className = 'spark ' + c; e.style.left = x + 'px'; e.style.top = y + 'px'; v.querySelector('.cut').append(e); setTimeout(() => e.remove(), 300); };
  return new Promise((ok) => {
    let last = 0, zapT = 0; const tap = (e) => { const b = v.querySelector('.cut').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = -1, d = 74; g.foes.forEach((f, i) => { if (f.gone || f.at < -.6) return; const [a, c] = xy(f.at), q = Math.hypot(a - x, c - rowH * .4 - y); if (q < d) { d = q; best = i; } }); spark(x, y, best < 0 ? 'miss' : ''); if (best >= 0) { B.hit(g, best); els[best].classList.remove('hit'); void els[best].offsetWidth; els[best].classList.add('hit'); } };
    v.addEventListener('pointerdown', tap); v.style.touchAction = 'none'; v.style.overflow = 'hidden';
    const step = (now) => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; const was = g.foes.map((f) => f.hp); B.stepRaid(g, dt); let lead = null;
      g.foes.forEach((f, i) => { const e = els[i]; e.hidden = !!f.gone || f.at < -1; if (e.hidden) return; const [x, y] = xy(f.at), nx = xy(f.at + .1)[0]; e.style.transform = `translate(${x}px,${y}px)`; if (Math.abs(nx - x) > .5) e.classList.toggle('left', nx < x); e.classList.toggle('held', f.held > 0); e.querySelector('s').style.width = Math.max(0, f.hp / f.max * 100) + '%'; if (was[i] - f.hp > .01 && now - zapT > 130) { zapT = now; spark(x + (i % 3) * 6 - 6, y - rowH * .45, 'gun'); } if (!lead || f.at > lead.at) lead = f; });
      if (lead) { const [x, y] = xy(Math.max(0, lead.at)), gx = x - v.clientWidth / 2, gy = y - v.clientHeight * .6, k = calm() ? 1 : .12; v.scrollLeft += (gx - v.scrollLeft) * k; v.scrollTop += (gy - v.scrollTop) * k; } left.textContent = g.through ? `${g.through} got in` : `${n - g.dead} left`;
      if (g.over) { v.removeEventListener('pointerdown', tap); setTimeout(() => ok(g.score), 500); } else requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  });
}
