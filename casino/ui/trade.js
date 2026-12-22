// The operation: a room that fills up as the business grows, and the upgrades panel.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as B from '../engine/trade.js';
import { avatar, LOOK } from './avatar.js';

const { usd } = L, pc = (x) => +(x * 100).toFixed(1) + '%';
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const rect = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
export const who = (i) => Object.fromEntries(Object.entries(LOOK).map(([k, v], j) => [k, v[(i * 5 + j * 3 + 1) % v.length]]));
const TINT = ['#8d7a5c', '#6f8f86', '#4f86a0', '#8a6db0', '#d8b25a'];
/** Crates for size, their colour for quality, a belt for automation, people for runners. */
export function room(s, look) {
  const t = s.trade, tint = TINT[t.grade], F = 188, stacks = [1, 3, 5, 8, 11, 14][t.size];
  const crate = (x, y) => rect(x, y, 34, 26, '#6b4a2c') + rect(x, y, 34, 5, '#83603b') + rect(x + 8, y + 9, 18, 11, tint) + rect(x, y + 25, 34, 1.5, '#0005');
  const person = (i, x, k = .62, w = who(i), o = { mood: 60 }) => `<g transform="translate(${x} ${F + 6}) scale(${k})"><ellipse rx="26" ry="5" opacity=".3"/>${avatar(w, o)}</g>`;
  const lamps = [1, 1, 2, 3, 4, 5][t.size];
  return `<svg class="op" viewBox="0 0 640 210" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${B.stepOf(s, 'size').name}, ${B.stepOf(s, 'auto').name.toLowerCase()}, ${B.stepOf(s, 'run').name.toLowerCase()}"><defs><linearGradient id="opl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f2c777" stop-opacity=".42"/><stop offset="1" stop-color="#f2c777" stop-opacity="0"/></linearGradient></defs>
    ${rect(0, 0, 640, F, t.size < 2 ? '#3a2d29' : '#27343a')}${many(t.size < 2 ? 0 : 11, (i) => rect(i * 64, 0, 3, F, '#1b262b'))}${many(4, (i) => rect(0, 40 + i * 40, 640, 1.5, '#0002'))}${rect(0, F, 640, 22, '#14191c')}
    ${many(stacks, (i) => { const col = i < 5 ? i : i < 9 ? i - 5 : i < 12 ? i - 9 : i - 12, row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3; return crate(432 + col * 38 + row * 19, F - 26 - row * 27); })}
    ${t.auto ? rect(196, F - 44, 190, 9, '#4b5a60') + many(7, (i) => `<circle cx="${206 + i * 28}" cy="${F - 32}" r="5" fill="#88979a"/>`) + many(5, (i) => rect(202 + i * 38, F - 56, 20, 12, tint)) + rect(204, F - 27, 6, 27, '#39464b') + rect(372, F - 27, 6, 27, '#39464b') + (t.auto > 1 ? rect(262, F - 108, 58, 62, '#5d6e74') + rect(270, F - 100, 42, 20, '#0d1518') + rect(274, F - 95, 26, 4, '#7ccf9a') + rect(284, F - 46, 14, 6, '#2b363a') : '') + (t.auto > 2 ? rect(330, F - 132, 26, 86, '#6d7f85') + rect(336, F - 170, 14, 40, '#4b5a60') + rect(300, F - 172, 50, 10, '#4b5a60') : '') : rect(230, F - 52, 116, 7, '#6b4a2c') + rect(238, F - 45, 6, 45, '#4a321d') + rect(332, F - 45, 6, 45, '#4a321d') + rect(250, F - 64, 22, 12, tint) + rect(282, F - 60, 14, 8, '#c9c0ac') + rect(304, F - 70, 4, 18, '#a7adad')}
    ${t.auto === 1 || t.auto === 2 ? person(9, 172, .6) : ''}${many(t.run && t.run + 1, (i) => person(i + 2, 28 + i * 40, .6))}${person(0, t.auto ? 404 : 210, .66, s.who, look)}
    ${many(lamps, (i) => { const x = 640 / (lamps + 1) * (i + 1); return `<path d="M${x - 11} 26L${x - 70} ${F}H${x + 70}L${x + 11} 26Z" fill="url(#opl)"/>${rect(x - 1, 0, 2, 20, '#0c1012')}<path d="M${x - 14} 28q14-18 28 0z" fill="#11181b"/>`; })}</svg>`;
}
const EFFECT = {
  size: (n, s) => [`${n.x}x what you started with`, `+${pc(C.TRADE.heat * B.cover(s))} bust chance`], grade: (n) => [`Sells for ${n.x}x the street price`],
  auto: (n) => [`Works at ${Math.round(n.does * 100)}% skill`], run: (n) => [n.risk === 1 ? 'They take the fall' : n.risk === .5 ? 'Half the bust chance' : 'Quarter the bust chance', `They keep ${pc(n.cut)}`],
};
const WHY = {
  size: 'More product, more cash, more attention from the police.', grade: 'Better product sells for more, and nobody arrests you for it.',
  auto: 'No more packing shifts. Better kit does better work, so you earn more.', run: 'They make every drop, drugs or guns. In a bust a runner goes down, not you. Pay their lawyer, or they might talk.',
};
/** A row of upgrade tracks with their steps. */
export const tracks = (s, list, key, k) => { const all = Object.entries(list).filter(([, v]) => v.steps); return `<div class="tiles two n${all.length}">${all.map(([q, v]) => `<button data-act="pick" data-v="${key}:${q}" aria-pressed="${q === k}"><b>${v.name}</b><span>${B.stepOf(s, q).name}</span><i class="pips">${v.steps.slice(1).map((_, i) => `<u class="${i < s.trade[q] ? 'got' : ''}"></u>`).join('')}</i></button>`).join('')}</div>`; };
/** The upgrades tab, as [body, foot]. */
export function upgrades(s, sel, look) {
  const k = C.TRADE[sel.up] ? sel.up : 'size', now = B.stepOf(s, k), n = B.nextStep(s, k), any = s.ops.drug || s.ops.gun, d = s.ops.drug;
  return [`${room(s, look)}${tracks(s, C.TRADE, 'up', k)}
    <div class="detail"><p>${WHY[k]}</p>${n ? `<p><b>Next, ${n.name.toLowerCase()}:</b> ${EFFECT[k](n, s).join('. ')}.</p>` : `<p><b>${now.name}: as good as it gets.</b></p>`}${d ? `<p class="soft">${C.OPS[d.tier].name} now brings up to ${usd(Math.round(B.topDay(s, 'drug') * (1 - B.cut(s))))} a day.${B.handsFree(s) ? ' It runs without you.' : ''}</p>` : ''}</div>`,
  `<button class="main" data-act="improve" data-v="${k}" ${!n || !any || s.clean < n.cost ? 'disabled' : ''}>${!n ? 'Nothing better to buy' : !any ? 'Set up a side job first' : `Upgrade for ${usd(n.cost)}`}</button>`];
}
