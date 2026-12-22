// The compound from outside, the city map, and their panels.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as B from '../engine/trade.js';
import * as U from '../engine/turf.js';
import { rect, many, who, tracks } from './trade.js';
import { avatar } from './avatar.js';

const { usd } = L, pct = (x) => Math.round(x * 100) + '%';
/** Buildings for size, then whatever walls, guards and lookouts have been bought. */
export function compound(s, look) {
  const t = s.trade, F = 186, wall = t.wall, tall = [0, 34, 44, 58, 74][wall], n = [0, 2, 4, 6, 8, 10][t.guard];
  const man = (i, x, y, k, o = { mood: 45 }, w = { ...who(i), top: '#23282c' }) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="26" ry="5" opacity=".35"/>${avatar(w, o)}</g>`;
  const shed = (x, w, h, lit) => rect(x, F - h, w, h, '#33444b') + `<path d="M${x - 6} ${F - h}L${x + w / 2} ${F - h - 18}L${x + w + 6} ${F - h}z" fill="#24333a"/>` + many(Math.floor(w / 30), (i) => rect(x + 10 + i * 30, F - h + 14, 14, 10, (i + lit) % 3 ? '#dba94f' : '#1b272c')) + rect(x + w / 2 - 15, F - 34, 30, 34, '#1b272c');
  const sheds = [[270, 100, 62, 0], [160, 92, 74, 1], [388, 92, 74, 2], [74, 76, 58, 1], [490, 76, 58, 0]].slice(0, [1, 1, 2, 3, 4, 5][t.size]).map((a) => shed(...a)).join('');
  const tower = (x) => rect(x - 4, F - 132, 5, 132, '#1f2a2f') + rect(x + 23, F - 132, 5, 132, '#1f2a2f') + `<path d="M${x - 4} ${F - 20}L${x + 28} ${F - 70}M${x + 28} ${F - 20}L${x - 4} ${F - 70}" stroke="#1f2a2f" stroke-width="3"/>` + man(x, x + 12, F - 128, .3) + rect(x - 10, F - 140, 44, 20, '#3a4a50') + `<path d="M${x - 14} ${F - 178}h52l-8-12h-36z" fill="#24333a"/>` + rect(x - 8, F - 178, 3, 40, '#1f2a2f') + rect(x + 29, F - 178, 3, 40, '#1f2a2f');
  const side = (x, w) => (wall === 1 ? many(Math.floor(w / 9) + 1, (i) => `<path d="M${x + i * 9} ${F}V${F - tall}" stroke="#7d8d90" stroke-width="1.2"/>`) + `<path d="M${x} ${F - tall}h${w}M${x} ${F - tall / 2}h${w}" stroke="#93a3a5" stroke-width="2"/>` : wall ? rect(x, F - tall, w, tall, wall === 2 ? '#74473a' : '#6d777a') + many(wall === 2 ? 4 : 2, (i) => rect(x, F - tall + 10 + i * (wall === 2 ? 11 : 24), w, 1.5, '#0003')) + rect(x, F - tall - 4, w, 5, wall === 2 ? '#8d5a49' : '#879296') + (wall > 2 ? `<path d="M${x} ${F - tall - 9}${many(Math.floor(w / 12), () => 'q3-9 6 0t6 0')}" fill="none" stroke="#aab5b7" stroke-width="1.5"/>` : '') : '');
  const lamp = (x) => `<path d="M${x} ${F - 118}L${x - 54} ${F}H${x + 54}z" fill="url(#cpl)"/>` + rect(x - 1.5, F - 118, 3, 118, '#11191c') + rect(x - 9, F - 122, 18, 5, '#e9d9a8');
  const cam = (x) => rect(x - 1.5, F - tall - 34, 3, 34, '#11191c') + `<path d="M${x - 2} ${F - tall - 38}h16l6 4-6 5h-16z" fill="#c9d2d2"/><circle cx="${x + 1}" cy="${F - tall - 33}" r="2" fill="#e05a4a"/>`;
  return `<svg class="op city" viewBox="0 0 640 210" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${B.stepOf(s, 'wall').name}, ${B.stepOf(s, 'guard').name.toLowerCase()}, ${B.stepOf(s, 'eyes').name.toLowerCase()}"><defs><linearGradient id="cpl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f5dfa6" stop-opacity=".4"/><stop offset="1" stop-color="#f5dfa6" stop-opacity="0"/></linearGradient><linearGradient id="cps" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d171c"/><stop offset="1" stop-color="#2c4049"/></linearGradient></defs>
    ${rect(0, 0, 640, F, 'url(#cps)')}<circle cx="560" cy="34" r="13" fill="#d9d4c0"/><path d="M0 ${F}V130l70-34 90 26 110-44 120 40 90-26 160 38v${F - 130}z" fill="#18252b"/>${rect(0, F - 2, 640, 26, '#12191c')}
    ${wall > 3 ? tower(22) + tower(590) : ''}${sheds}${wall > 1 || t.eyes ? lamp(120) + lamp(520) : ''}
    ${side(20, 220)}${side(400, 220)}${wall ? many(2, (i) => rect(i ? 396 : 236, F - tall - 10, 9, tall + 10, wall > 2 ? '#879296' : '#4e3027')) + (wall > 1 ? `<path d="M245 ${F}V${F - tall + 8}M395 ${F}V${F - tall + 8}" stroke="#11191c" stroke-width="3"/>` + many(5, (i) => rect(247 + i * 9, F - tall + 8, 3, tall - 8, '#11191c') + rect(353 + i * 9, F - tall + 8, 3, tall - 8, '#11191c')) : '') : ''}
    ${t.eyes ? cam(60) + cam(566) : ''}${t.eyes > 1 ? cam(200) + cam(426) : ''}${t.eyes > 2 ? many(2, (i) => { const x = i ? 470 : 170, y = i ? 38 : 52; return `<path d="M${x} ${y + 4}l-26 60h52z" fill="url(#cpl)"/>${rect(x - 8, y - 3, 16, 6, '#c9d2d2')}<path d="M${x - 17} ${y - 5}h12M${x + 5} ${y - 5}h12" stroke="#c9d2d2" stroke-width="2"/>`; }) : ''}
    ${many(n, (i) => man(i + 3, i % 2 ? 372 + (i >> 1) * 48 : 262 - (i >> 1) * 48, F + 14, .5))}${man(0, 318, F + 16, .56, look, s.who)}</svg>`;
}
const WHY = {
  wall: 'Walls only fight at home, but they never sleep and never leave.', guard: 'Guards hold the compound and take districts from other crews.', eyes: 'Lookouts see the police and the rivals coming, so fewer of both get to you.',
};
const EFFECT = {
  wall: (n, now) => `Defence +${n.x - now.x}`, guard: (n, now) => `Defence and attack +${n.x - now.x}`, eyes: (n) => `${pct(1 - n.bust)} fewer busts and ${pct(1 - n.raid)} fewer raids than with no lookouts`,
};
export function defences(s, sel, look) {
  const k = C.COMPOUND[sel.fort] ? sel.fort : 'wall', now = B.stepOf(s, k), n = B.nextStep(s, k), any = s.ops.drug || s.ops.gun, p = U.raidChance(s);
  return [`${compound(s, look)}${tracks(s, C.COMPOUND, 'fort', k)}
    <div class="detail"><p>${WHY[k]}</p>${n ? `<p><b>Next, ${n.name.toLowerCase()}:</b> ${EFFECT[k](n, now)}.</p>` : `<p><b>${now.name}: as good as it gets.</b></p>`}<p class="soft">Defence ${U.defence(s)}. ${p ? `About a ${pct(p)} chance of a raid each week.` : 'Rivals leave you alone until you have a lock-up.'}</p></div>`,
  `<button class="main" data-act="improve" data-v="${k}" ${!n || !any || s.clean < n.cost ? 'disabled' : ''}>${!n ? 'Nothing better to buy' : !any ? 'Set up a side job first' : `Build it for ${usd(n.cost)}`}</button>`];
}

const ZONE = { flats: ['14,14 214,14 196,100 14,112', 106, 60], mid: ['226,14 430,14 420,92 208,100', 322, 54], heights: ['442,14 626,14 626,112 432,92', 532, 58], river: ['14,124 252,108 300,196 14,196', 146, 158], crown: ['264,107 420,103 626,124 626,196 314,196', 466, 154] };
const short = (c) => c.replace(/^The /, '');
export function turf(s, sel) {
  const T = C.TURF, id = T.districts[sel.turf] ? sel.turf : 'flats', d = T.districts[id], own = U.mine(s, id), no = U.noMove(s, id), cost = U.takeCost(id), n = s.turf.own.length;
  return [`<svg class="op city" viewBox="0 0 640 210" role="group" aria-label="The city">${rect(0, 0, 640, 210, '#12242b')}${Object.entries(ZONE).map(([z, [pts, x, y]]) => `<a class="land ${U.mine(s, z) ? 'home' : 'rival'} ${z === id ? 'on' : ''}" data-act="pick" data-v="turf:${z}" role="button" tabindex="0" aria-pressed="${z === id}" aria-label="${T.districts[z].name}, ${U.mine(s, z) ? 'yours' : T.districts[z].crew}"><path d="M${pts.replaceAll(' ', 'L')}z"/><text x="${x}" y="${y}">${T.districts[z].name}</text><text class="n" x="${x}" y="${y + 26}">${U.mine(s, z) ? 'Yours' : short(T.districts[z].crew)}</text></a>`).join('')}</svg>
    <div class="detail"><h3>${d.name}</h3><p>${own ? 'Your corners, your prices. Lose a raid and a district goes back.' : `${d.crew} run it. ${d.about}`}</p>${own ? '' : `<p><b>Their strength is ${d.str}, your crew’s is ${U.muscle(s)}.</b> ${s.trade.guard ? `The odds are ${pct(U.takeOdds(s, id))}. ` : 'Hire guards on the Compound tab first. '}Win or lose, expect them at your gate.</p>`}
    <p class="soft">Each district sells ${pct(T.gain)} more product.${n ? ` Yours add ${pct(T.gain * n)} now.` : ''}</p></div>`,
  `<button class="main" data-act="taketurf" data-v="${id}" ${no || s.clean < cost ? 'disabled' : ''}>${own ? 'Already yours' : no && s.trade.guard ? no.replace(/\.$/, '') : `Send the crew, ${usd(cost)}`}</button>`];
}
