// The casino floor in the walk-about town: every game has its own table or machine, all in one room, and a card opens the door at the back.
import { dark } from '../engine/house.js';
import { rect as R, path as D } from './cut.js';
import { avatar } from './avatar.js';
import { who } from './trade.js';
import { ART } from './places.js';
import { PROPS, HALF, many, text } from './props.js';
import { icon } from './house.js';
import * as K from '../engine/casino.js';
import { usd, dirtyTotal } from '../engine/life.js';
import { light } from '../engine/clock.js';

const EL = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`, LN = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const card = (x, y, a, t, red) => `<g transform="translate(${x} ${y}) rotate(${a})">${R(-7, -10, 14, 20, '#f6eedb')}${text(0, 5, 13, red ? '#a3281e' : '#231a16', t)}</g>`;
const stack = (x, y, n, c) => many(n, (i) => EL(x, y - i * 4, 9, 3.5, i % 2 ? '#f0e2c0' : c, 'stroke="#0005"'));
const dealer = (n, dy = -14) => `<g transform="translate(0 ${dy}) scale(.72)">${avatar({ ...who(n), hat: 'none' }, { mood: 58, suit: true })}</g>`;
const table = (felt, rail, w = 78) => EL(0, 0, w, 8, '#0006') + D(`M${-w}-52q${w}-24 ${w * 2} 0l-10 30q${-w + 10} 22 ${-w * 2 + 20} 0z`, rail) + D(`M${-w + 7}-52q${w - 7}-20 ${w * 2 - 14} 0l-7 21q${-w + 14} 17 ${-w * 2 + 28} 0z`, felt) + R(-w + 24, -14, 12, 14, '#2a1a14') + R(w - 36, -14, 12, 14, '#2a1a14');
const pic = (k, x, y, w) => icon(k).replace('<svg', `<svg x="${x}" y="${y}" width="${w}" height="${w}" color="#ffe2a0"`);
const machine = (k, body, top, h = 128) => EL(0, 0, 48, 7, '#0006') + R(-40, -h, 80, h, body) + D(`M-40 ${-h}q40-26 80 0z`, top) + R(-33, -h + 8, 66, 56, '#0b1012') + pic(k, -24, -h + 12, 48) + D(`M-40 ${-h + 72}h80l8 14h-96z`, top) + many(4, (i) => EL(-24 + i * 16, -h + 79, 5, 3, ['#d6392e', '#e2b04f', '#7fc0a8', '#e8dcc0'][i])) + R(-26, -26, 52, 5, '#0005') + R(34, -h + 4, 4, h - 6, '#fff2') + R(-22, -30, 44, 30, '#0004');
/** The man at the rope. */
export const HOST = { ...who(77), hat: 'none', hair: 'bald', beard: 'none', glasses: 'shades', build: 'broad' };
const DRAW = {
  roulette: () => dealer(44, -18) + ART.roulette(),
  blackjack: () => dealer(12) + table('#1f5a3c', '#5a3626') + card(-34, -44, -14, 'A', true) + card(-18, -42, 6, 'J') + card(20, -46, -4, '9') + stack(46, -36, 4, '#a3281e') + stack(-56, -38, 2, '#2f4a5a'),
  baccarat: () => dealer(27) + table('#6b2030', '#3a2418', 92) + card(-44, -44, -6, '4') + card(-28, -44, 6, '5', true) + card(26, -44, -6, 'K') + card(42, -44, 6, '7', true) + LN('M0-62v32', '#d8b566', 2) + stack(66, -36, 5, '#d8b566'),
  war: () => dealer(63) + table('#2b4a62', '#4a2f22', 62) + card(-20, -42, -10, 'Q', true) + card(20, -42, 10, '3') + LN('M-5-47l10 9M5-47l-10 9', '#f0e2c0', 3),
  hilo: () => dealer(8) + table('#4a3a62', '#4a2f22', 58) + card(0, -43, 0, '8') + D('M-34-36l9-13 9 13z', '#8fcf9f') + D('M16-49l9 13 9-13z', '#d6655a'),
  dice: () => dealer(35, -20) + EL(0, 0, 92, 8, '#0006') + R(-88, -62, 176, 46, '#4a2f22') + R(-82, -58, 164, 26, '#1f5a3c') + R(-88, -66, 176, 8, '#7a5239') + R(-74, -16, 12, 16, '#2a1a14') + R(62, -16, 12, 16, '#2a1a14') + `<g transform="rotate(12 -14 -45)">${R(-22, -52, 15, 15, '#f6eedb')}${EL(-18, -48, 1.8, 1.8, '#231a16')}${EL(-11, -41, 1.8, 1.8, '#231a16')}</g>` + R(4, -54, 15, 15, '#a3281e') + EL(11.5, -46.5, 2, 2, '#f6eedb') + stack(56, -40, 3, '#e2b04f'),
  slots: () => ART.slots(), crash: () => machine('crash', '#22303a', '#c9a24b'), mines: () => machine('mines', '#5a3a22', '#8f2f28'), towers: () => machine('towers', '#2f4a44', '#e2b04f', 152),
  plinko: () => EL(0, 0, 58, 7, '#0006') + R(-52, -164, 104, 164, '#4a2a4a') + R(-45, -156, 90, 122, '#17131a') + many(6, (j) => many(j + 2, (i) => EL((i - (j + 1) / 2) * 13, -142 + j * 16, 2.4, 2.4, '#e8dcc0'))) + EL(6, -122, 4.5, 4.5, '#e2b04f') + many(7, (i) => R(-43 + i * 12.6, -46, 10, 11, ['#d6392e', '#e2b04f', '#7fc0a8', '#5a6466', '#7fc0a8', '#e2b04f', '#d6392e'][i])) + R(-52, -34, 104, 6, '#d8b566') + text(0, -12, 17, '#ffe2a0', 'PLINKO'),
  keno: () => EL(0, 0, 80, 7, '#0006') + R(-70, -34, 8, 34, '#2a1a14') + R(62, -34, 8, 34, '#2a1a14') + R(-78, -150, 156, 118, '#3a2418') + R(-71, -143, 142, 104, '#101719') + many(40, (i) => text(-60 + (i % 10) * 13.4, -122 + (i / 10 | 0) * 24, 11, i * 7 % 9 < 2 ? '#ffb347' : '#5f7478', i + 1)),
  horses: () => R(-90, -168, 180, 108, '#241a16') + R(-83, -161, 166, 94, '#35543f') + many(3, (i) => LN(`M-83 ${-138 + i * 26}h166`, '#f0e2c066', 1.5)) + many(4, (i) => `<g transform="translate(${-50 + i * 32} ${-146 + i * 22 % 66}) scale(.9)">${D('M-13-2q4-10 16-7l7-9 5 3-3 8q0 8-6 9l3 9h-3l-6-8h-7l-5 8h-3z', ['#6b4030', '#c9b48c', '#2a1a14', '#8a4a2c'][i])}</g>`) + R(-90, -58, 180, 9, '#7a5239') + PROPS.desk(),
  sports: () => R(-90, -168, 180, 108, '#241a16') + many(2, (i) => R(-83 + i * 85, -161, 81, 94, ['#2f5a68', '#6b4a3a'][i])) + EL(-42, -114, 17, 17, 'none', 'stroke="#f0e2c0" stroke-width="2"') + LN('M-42-161v94', '#f0e2c0', 2) + EL(43, -114, 15, 15, '#d98a3c') + LN('M43-129v30M28-114h30', '#4a2a1c', 2) + R(-90, -58, 180, 9, '#7a5239') + PROPS.desk(),
  rope1: () => many(2, (i) => EL(-34 + i * 68, 0, 13, 4, '#0006') + R(-36 + i * 68, -56, 4, 56, '#d8b566') + EL(-34 + i * 68, -58, 6, 6, '#e8cd8a')) + LN('M-34-50q34 30 68 0', '#8f2f28', 7),
  host: () => `<g transform="scale(.8)">${avatar(HOST, { mood: 40, suit: true })}</g>`,
};
/** Games on the floor: name, how wide it stands, how high its button reaches. */
export const GAMES = { roulette: ['Roulette', 66, 120], blackjack: ['Blackjack', 78, 130], baccarat: ['Baccarat', 92, 130], war: ['War', 62, 130], hilo: ['Hi-lo', 58, 130], dice: ['Dice', 92, 130], slots: ['Slots', 60, 112], crash: ['Crash', 46, 138], mines: ['Mines', 46, 138], towers: ['Towers', 46, 164], plinko: ['Plinko', 54, 166], keno: ['Keno', 80, 152], horses: ['Horse races', 86, 168], sports: ['Sports', 86, 168] };
export const HIGH = ['roulette', 'blackjack', 'baccarat', 'war', 'slots'];
/** Everything in the building that does something. */
export const things = (s) => { const d = Math.floor(dirtyTotal(s)); return [{ id: 'door', label: 'Street', art: 'door' }, { id: 'cage', label: 'Cashier', sub: d ? `${usd(d)} dirty` : '', hot: d > 0, art: 'cage' }, { id: 'host', label: 'Doorman', sub: K.isHigh(s) ? 'You are on the list' : K.canJoin(s) ? 'He is nodding at you' : 'Members only', hot: K.canJoin(s), draw: DRAW.host, half: 20, up: 140 }, ...Object.entries(GAMES).map(([id, [label, half, up]]) => ({ id, label, sub: (id === 'horses' || id === 'sports') && dark(s) ? `In ${dark(s)} day${dark(s) > 1 ? 's' : ''}` : '', draw: DRAW[id], half, up }))]; };
export const rope = DRAW.rope1;
export const seatsAt = (s) => (s.clock != null && light(s) === 'night' ? 7 : 4);
