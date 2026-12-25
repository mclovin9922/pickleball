// The paper town: three streets, two roads between them, and you walking in any direction. The places you use most stand
// in the middle of Main Street. Everything is laid out in units: a person is about 118 tall and a door 104.
import * as C from '../engine/config.js';
import { rect, path, mix, rnd } from './cut.js';
import { pieces } from './street.js';
import { PEOPLE, known } from '../engine/people.js';
import { avatar } from './avatar.js';
import { who } from './trade.js';
import { quarter, hqName } from '../engine/saga.js';
import { spotName } from '../engine/story.js';

export const W = 2400, H = 1690;
const BASE = [420, 950, 1480], ROADS = [690, 1710], HALF = 54; // the foot of each row of buildings, and the middle of each cross street
const many = (n, f) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i)).join('');
/** The town is mirrored in every other district, so moving house means learning the streets again. */
const flip = (s) => (s.saga?.ch || s.home + 1) % 2 === 0, X = (s, x) => (flip(s) ? W - x : x);
const LOT = { studio: 150, house: 214, duplex: 226, building: 224 };

/** Everything standing in town: { id, row, x, w, name, act, v }. */
export function sites(s) {
  const out = [], add = (id, row, x, w, name, act, v, o = {}) => out.push({ id, row, x: X(s, x), y: BASE[row], w, name, act, v, ...o });
  add('home', 1, 850, 176, 'Home', 'go', 'home', { main: 1 }); add('casino', 1, 1170, 300, quarter(s).casino, 'go', 'casino', { main: 1 }); add('work', 1, 1510, 220, s.quit ? 'Your office' : 'Work', 'go', s.quit ? 'firms' : 'work', { main: 1 });
  if (s.saga?.ch > 1) add('hq', 1, 470, 220, hqName(s), 'go', 'hq', { main: 1 }); else add('lot', 1, 470, 190, 'Empty lot', 'sign', 'lot');
  add('bank', 1, 1910, 176, 'The exchange', 'go', 'stocks', { main: 1 }); add('crime', 2, 440, 136, 'Unit 9', 'go', 'crime', { main: 1 }); add('box', 2, 1130, 184, 'Boxing gym', 'go', 'box', { main: 1 }); add('property', 0, 1500, 190, 'Property office', 'go', 'property', { main: 1 });
  add('police', 0, 900, 190, 'Police', 'sign', 'police'); add('church', 0, 1200, 150, 'St. Jude’s', 'sign', 'church'); add('diner', 2, 860, 180, 'Rosa’s bar', 'sign', 'diner'); add('laundry', 2, 1480, 180, 'Laundry', 'sign', 'laundry'); add('pawn', 1, 2140, 170, 'Pawn shop', 'sign', 'pawn'); add('doctor', 1, 210, 170, 'Doctor', 'sign', 'doctor');
  // what you own fills the outer lots: companies along the top, rentals along the bottom and wherever there is room
  const firms = Object.entries(s.firms).filter(([, n]) => n), slots = [[0, 150], [0, 350], [0, 550], [0, 1870], [0, 2070], [0, 2260]];
  firms.slice(-6).forEach(([k], i) => add('firm-' + k, ...slots[i], 176, C.FIRMS[k].name, 'go', 'firms', { firm: k }));
  const lets = s.props.filter((p) => LOT[p.type]).slice(-3), low = [[2, 190], [2, 1890], [2, 2140]];
  lets.forEach((p, i) => add('let-' + p.id, ...low[i], LOT[p.type] - 16, C.PROPS[p.type].name, 'go', 'property', { let: p }));
  const free = [...slots.slice(firms.length), ...low.slice(Math.min(3, lets.length))]; free.forEach(([r, x], i) => add('house-' + i, r, x, 120, '', '', '', { house: i }));
  return out;
}
/** Where you stand to use a place. */
export const spotFor = (s, id) => { const q = sites(s).find((x) => x.id === ({ stocks: 'bank', politics: 'bank', firms: 'work' }[id] || id)) || sites(s).find((x) => x.id === 'home'); return { x: q.x, y: q.y + 36 }; };
/** The person waiting for you somewhere in town today. */
export const strangerAt = (s) => (s.spot ? { x: X(s, s.spot.x + 420), y: BASE[s.day % 3] + 62 } : null);
/** The people you know who are out today, each with a place they keep coming back to. */
export function locals(s) {
  const seat = { boss: [1, 1640], teddy: [1, 1395], okafor: [1, 750], rosa: [2, 975], voss: [0, 1010], cricket: [2, 330], sam: [1, 990], crane: [1, 1815] };
  return Object.keys(PEOPLE).filter((k, i) => seat[k] && known(s, k) && !s.saga?.behind.includes(k) && (s.day * 3 + i * 5) % 4).map((k) => ({ k, x: X(s, seat[k][1]), y: BASE[seat[k][0]] + 24 }));
}
const inRow = (y) => BASE.findIndex((b) => y >= b + 14 && y <= b + 128);
const onRoad = (x) => ROADS.some((c) => Math.abs(x - c) < HALF - 8);
export const canStand = (x, y) => x > 40 && x < W - 40 && y >= BASE[0] + 14 && y <= BASE[2] + 128 && (inRow(y) >= 0 || onRoad(x));
/** Pulls any point to the nearest place a person can stand. */
export function settle(p) {
  const x = Math.max(44, Math.min(W - 44, p.x)); if (canStand(x, p.y)) return { x, y: p.y };
  const b = [...BASE].sort((a, c) => Math.abs(p.y - a - 70) - Math.abs(p.y - c - 70))[0]; return { x, y: Math.max(b + 16, Math.min(b + 126, p.y)) };
}
/** The corners to turn on the way from one place to another. */
export function route(a, b) {
  const r = inRow(a.y), q = inRow(b.y); if (r >= 0 && r === q) return [b];
  if (r < 0 && q < 0 && Math.abs(a.x - b.x) < HALF * 2) return [b];
  const cost = (c) => Math.abs(a.x - c) + Math.abs(b.x - c), c = r < 0 ? [...ROADS].sort((m, n) => Math.abs(a.x - m) - Math.abs(a.x - n))[0] : q < 0 ? [...ROADS].sort((m, n) => Math.abs(b.x - m) - Math.abs(b.x - n))[0] : [...ROADS].sort((m, n) => cost(m) - cost(n))[0];
  return [{ x: c, y: a.y }, { x: c, y: b.y }, b].filter((p, i, l) => { const o = i ? l[i - 1] : a; return Math.hypot(p.x - o.x, p.y - o.y) > 3; });
}
/** The door you are standing at, if any. */
export function near(s, p) {
  const w = strangerAt(s); if (w && Math.hypot(w.x - p.x, w.y - p.y) < 70) return { act: 'spot', v: '', name: spotName(s) };
  const who = locals(s).find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 48); if (who) return { act: 'local', v: who.k, name: `Talk to ${PEOPLE[who.k].name.split(' ')[0].replace('Det.', 'Voss').replace('Mrs.', 'Mrs. Okafor')}` };
  const q = sites(s).filter((x) => x.name && inRow(p.y) === x.row).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  return q && Math.abs(q.x - p.x) < q.w / 2 ? { act: q.act, v: q.v, name: q.act === 'go' ? `Go in: ${q.name}` : `Look at: ${q.name}` } : null;
}

/** What the town says back. Nothing here does anything, which is also true of the town. */
export const SIGNS = {
  lot: ['A sign: “Luxury units, coming soon.” The sign is nine years old.', 'Somebody will put their name on this lot. It might as well be you.'],
  police: ['A notice: “Report crimes here, 10 to 11:15. Not Wednesdays.”', 'The desk sergeant is asleep with his eyes open. It is a skill.', 'Your photograph is not on the wall. You check twice.'],
  church: ['“God sees everything.” Somebody has written “so does Mrs. Okafor” underneath.', 'The collection box has a lock. The door does not.', 'The priest nods at you the way a banker does.'],
  diner: ['Rosa’s closes when the last person stops crying.', 'Special today: soup. Special yesterday: that soup.'],
  laundry: ['“We clean anything.” The man folding shirts looks at your pockets.', 'Six machines. Two work. One hums a tune you almost know.'],
  pawn: ['A window full of wedding rings, sorted by regret.', '“No questions.” It is the only sign in town that is true.'],
  doctor: ['“The doctor will see you now” is painted on the door. It has been closed since noon.', 'Cash only. That is the first thing it says about your health.'],
};
export const BARKS = ['I am not lost. I live here. It feels the same.', 'My landlord sent me a card. It was a bill, but it had a robin on it.', 'I quit smoking. Now I just stand outside.', 'You have the walk of somebody who owes money.', 'They fixed the streetlight. Now I can see the street.', 'I had a dream once. Then the rent went up.', 'My cousin made it out. He sends pictures of parking.', 'Do not look at the van. There is no van.', 'If you see my wife, you have not seen me.', 'The bus is coming. It has been coming since Tuesday.', 'I voted. It did not take.', 'Eleven years on the same job. They gave me a pen.', 'Nice coat. Whose was it?', 'My horoscope just said “no”.', 'I used to be somebody. The paperwork fell through.', 'I put everything on red. My wife was on the other one.'];

const door = { lot: '#7a5a3a', police: '#2f4a63', diner: '#7f2f28', laundry: '#3f6f78', pawn: '#8a6426', doctor: '#4d6a4c' };
function build(p, q, s) {
  if (q.house !== undefined) return p.home2(q.house);
  if (q.firm) return p.shop(172, 196 + (q.firm.length * 23) % 70, q.name.toUpperCase(), '#6d2620', q.firm.length);
  if (q.let) return p.rental(q.let, q.let.id);
  if (q.id === 'property') return p.shop(190, 214, 'LETTINGS', '#4d3a5e', 5);
  if (q.id === 'lot') return many(16, (i) => rect(-95 + i * 12, -58 - (i % 3) * 3, 10, 58, i % 2 ? '#8a6a48' : '#7a5c3e')) + rect(-70, -128, 140, 62, '#efe6d2') + `<text y="-104" text-anchor="middle" font-family="Londrina Solid,sans-serif" font-size="20" fill="#8f2f28">COMING SOON</text><text y="-82" text-anchor="middle" font-family="Londrina Solid,sans-serif" font-size="15" fill="#3a2a1e">SINCE 2017</text>`;
  if (q.id === 'church') return rect(-62, -150, 124, 150, '#a89880') + path('M-72-148L0-226 72-148z', '#5a4038') + rect(-17, -250, 34, 74, '#a89880') + path('M-24-248L0-306 24-248z', '#5a4038') + rect(-2.500, -340, 6, 36, '#d2a24c') + rect(-12, -330, 25, 6, '#d2a24c') + path('M-20 0V-62L0-88 20-62V0Z', '#3a2418') + path('M-10-112L0-134 10-112 0-98Z', '#c98f35') + path('M-48-40V-88L-38-104-28-88V-40Z', '#8f2f28') + path('M28-40V-88L38-104 48-88V-40Z', '#3f6f78');
  if (door[q.id]) return p.shop(q.w, 176 + (q.w * 7 + q.id.length * 31) % 76, { police: 'POLICE', diner: 'ROSA’S BAR', laundry: 'WE CLEAN', pawn: 'PAWN', doctor: 'DOCTOR' }[q.id], door[q.id], q.id.length);
  return p[q.id] || '';
}
const SEASON = [['#8d9a6c', '#6f8054'], ['#a3995f', '#7f7a48'], ['#a9834f', '#8a6238'], ['#dfe0da', '#c2c8c6']]; // spring to winter: open ground, and the trees' shade on it
/** The whole town as one picture, W by H, with a link over every building. */
export function town(s, light, ready) {
  const p = pieces(s, light), se = s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0, [green, shade] = SEASON[se], road = mix('#5b524a', p.pave, .12), pave = mix(p.pave, '#cdbb99', .35), list = sites(s), snow = se === 3;
  const card = (x, y, w, h, f) => rect(x, y, w, h, f), walkers = [...Array(7).keys()].map((i) => ({ i, x: 160 + rnd(s.day, i) * (W - 320), y: BASE[i % 3] + 96 + (i % 2) * 18 }));
  const bits = many(46, (i) => { const x = rnd(i, 3) * W, y = 60 + rnd(i, 9) * (H - 120), r = 40 + rnd(i, 4) * 90; return `<path d="M${x - r} ${y}L${x - r * .4} ${y - r * .35} ${x + r * .5} ${y - r * .3} ${x + r} ${y + 4} ${x + r * .3} ${y + r * .3} ${x - r * .6} ${y + r * .26}Z" fill="${shade}" opacity=".32"/>`; });
  const streets = ROADS.map((x) => card(x - HALF - 20, BASE[0] - 440, HALF * 2 + 40, H, pave) + card(x - HALF, BASE[0] - 440, HALF * 2, H, road)).join('') + BASE.map((b) => card(-10, b - 4, W + 20, 148, pave) + card(-10, b + 40, W + 20, 82, road)).join('') + ROADS.map((x) => `<rect x="${x - HALF + 1}" y="0" width="${HALF * 2 - 2}" height="${H}" fill="${road}"/>`).join('');
  const paint = BASE.map((b) => many(27, (i) => (ROADS.some((x) => Math.abs(i * 90 + 45 - x) < 110) ? '' : rect(24 + i * 90, b + 78, 42, 5, '#d9c79a')))).join('') + ROADS.map((x) => BASE.map((b) => many(6, (i) => rect(x - 45 + i * 16, b + 14, 9, 22, '#e6dcc4') + rect(x - 45 + i * 16, b + 124, 9, 18, '#e6dcc4'))).join('')).join('') + BASE.slice(0, 2).map((b) => ROADS.map((x) => many(3, (i) => rect(x - 2.5, b + 176 + i * 70, 5, 38, '#d9c79a'))).join('')).join('');
  const yard = many(26, (i) => { const row = 1 + (i % 2), x = 60 + rnd(i, 21) * (W - 120), y = BASE[row] - 330 + rnd(i, 22) * 50; return ROADS.some((r) => Math.abs(r - x) < 120) ? '' : `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(.62)">${p.tree('plane')}</g>`; });
  const one = (q) => { const art = `<g transform="translate(${q.x} ${q.y})">${build(p, q, s)}</g>`; return q.act ? `<a data-act="${q.act}" data-v="${q.v}" ${q.firm ? `data-firm="${q.firm}"` : ''} role="button" tabindex="0" aria-label="${q.name.replace(/[<>&"]/g, '')}"><g class="hot">${art}</g></a>` : art; };
  const mark = ready.map((id) => { const q = list.find((x) => x.id === (id === 'job' ? 'work' : 'crime')); return `<g class="pin"><path d="M${q.x} ${q.y - 128}l-15-20a19 19 0 1 1 30 0z" fill="#e0b03c" stroke="#fff3d8" stroke-width="2"/><path d="M${q.x - 3} ${q.y - 172}h6v16h-6zM${q.x - 3} ${q.y - 152}h6v6h-6z" fill="#241813"/></g>`; }).join('');
  const lamps = BASE.map((b, r) => [330, 590, 800, 1340, 1600, 2010].map((x, i) => ((i + r) % 2 ? '' : `<g transform="translate(${x} ${b + 24})" pointer-events="none">${p.lamp()}</g>`)).join('')).join('');
  const car = s.things.includes('super') ? 'super' : s.things.includes('saloon') ? 'saloon' : s.things.includes('coupe') ? 'coupe' : '', homeAt = list[0];
  const stand = (x, y, w, o, act, v, name) => `<a data-act="${act}" data-v="${v}" role="button" tabindex="0" aria-label="${name}"><g class="hot" transform="translate(${x} ${y}) scale(.69)"><ellipse rx="28" ry="5" opacity=".25"/>${avatar(w, o)}</g></a>`;
  return `<svg id="world" viewBox="0 0 ${W} ${H}" role="group" aria-label="The town. Tap a building or a person to go to them."><defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe2a0" stop-opacity=".4"/><stop offset="1" stop-color="#ffd894" stop-opacity="0"/></linearGradient><radialGradient id="warm"><stop stop-color="#ffcf87" stop-opacity=".5"/><stop offset="1" stop-color="#ffb45e" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="${green}"/>${bits}${streets}${paint}${yard}
    ${BASE.map((b, r) => list.filter((q) => q.row === r).map(one).join('')).join('')}${lamps}${snow ? many(60, (i) => `<circle cx="${(rnd(i, 1) * W).toFixed(0)}" cy="${(rnd(i, 2) * H).toFixed(0)}" r="${(3 + rnd(i, 5) * 6).toFixed(0)}" fill="#f4f1e6" opacity=".8"/>`) : ''}
    ${car ? `<g transform="translate(${homeAt.x + 120} ${homeAt.y + 74})" pointer-events="none">${p.car(car)}</g>` : ''}
    ${light === 'day' ? '' : `<rect width="${W}" height="${H}" fill="${light === 'night' ? '#141a30' : '#5a3324'}" opacity="${light === 'night' ? .5 : .16}" pointer-events="none"/>`}
    ${light === 'night' ? list.filter((q) => q.main).map((q) => `<ellipse cx="${q.x}" cy="${q.y - 30}" rx="${q.w * .8}" ry="110" fill="url(#warm)" pointer-events="none"/>`).join('') : ''}
    ${locals(s).map((q) => stand(q.x, q.y, PEOPLE[q.k].look, { mood: 20 + s.people[q.k].trust * .7 }, 'local', q.k, PEOPLE[q.k].name)).join('')}
    ${walkers.map((q) => stand(q.x, q.y, who(s.day * 7 + q.i * 13), { mood: 20 + (q.i * 17) % 60 }, 'bark', q.i, 'Somebody passing')).join('')}${mark}</svg>`;
}
/** The names that float over the map when you look at all of it. */
export const labels = (s, k) => sites(s).filter((q) => q.main || q.firm || q.let).map((q) => `<button class="place${q.main ? ' main1' : ''}" data-act="${q.act}" data-v="${q.v}" ${q.firm ? `data-firm="${q.firm}"` : ''} style="left:${(q.x * k).toFixed(0)}px;top:${((q.y - 60) * k).toFixed(0)}px">${q.name}</button>`).join('');
