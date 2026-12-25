// The paper town: three streets, two roads between them, and you walking in any direction. The places you use most stand
// in the middle of Main Street. Everything is laid out in units: a person is about 118 tall and a door 104.
import * as C from '../engine/config.js';
import { rnd } from './cut.js';
import { facade, board, sheets, thing } from './facades.js';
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
const LOT = { studio: 160, house: 208, duplex: 208, building: 222 }, SC = .69;

/** Everything standing in town: { id, row, x, w, name, act, v }. */
export function sites(s) {
  const out = [], add = (id, row, x, w, name, act, v, o = {}) => out.push({ id, row, x: X(s, x), y: BASE[row], w, name, act, v, ...o });
  add('home', 1, 884, 216, 'Home', 'go', 'home', { main: 1 }); add('casino', 1, 1144, 276, quarter(s).casino, 'go', 'casino', { main: 1 }); add('work', 1, 1402, 207, s.quit ? 'Your office' : 'Work', 'go', s.quit ? 'firms' : 'work', { main: 1 });
  if (s.saga?.ch > 1) add('hq', 1, 470, 248, hqName(s), 'go', 'hq', { main: 1 }); else add('lot', 1, 470, 207, 'Empty lot', 'sign', 'lot');
  add('bank', 1, 1900, 228, 'The exchange', 'go', 'stocks', { main: 1 }); add('crime', 2, 500, 186, 'Unit 9', 'go', 'crime', { main: 1 }); add('box', 2, 1296, 220, 'Boxing gym', 'go', 'box', { main: 1 }); add('property', 0, 1512, 193, 'Property office', 'go', 'property', { main: 1 });
  add('police', 0, 880, 200, 'Police', 'sign', 'police'); add('church', 0, 1080, 166, 'St. Jude’s', 'sign', 'church'); add('pell', 0, 1288, 214, 'Pell & Daughters', 'sign', 'pell'); add('diner', 2, 878, 200, 'Rosa’s bar', 'sign', 'diner'); add('laundry', 2, 1080, 172, 'Laundry', 'sign', 'laundry'); add('pawn', 1, 2116, 180, 'Pawn shop', 'sign', 'pawn'); add('doctor', 1, 120, 180, 'Doctor', 'sign', 'doctor');
  // what you own fills the outer lots: companies along the top, rentals along the bottom
  const slots = [[0, 1860], [0, 2060], [0, 540], [0, 340], [0, 2264], [0, 140]], low = [[2, 1900], [2, 2126], [2, 160], [2, 1524]], firms = Object.entries(s.firms).filter(([, n]) => n).slice(-6), lets = s.props.filter((p) => LOT[p.type]).slice(-4);
  firms.forEach(([k], i) => add('firm-' + k, ...slots[i], 180, C.FIRMS[k].name, 'go', 'firms', { firm: k })); lets.forEach((p, i) => add('let-' + p.id, ...low[i], LOT[p.type] - 16, C.PROPS[p.type].name, 'go', 'property', { let: p }));
  [...slots.slice(firms.length), ...low.slice(lets.length), [1, 1568], [1, 294], [1, 2284], [2, 330], [2, 2300]].forEach(([r, x], i) => add('house-' + r + x, r, x, 125, '', '', '', { house: Math.round(x / 10) + r }));
  return out;
}
/** Where you stand to use a place. */
export const spotFor = (s, id) => { const q = sites(s).find((x) => x.id === ({ stocks: 'bank', politics: 'bank', firms: 'work' }[id] || id)) || sites(s).find((x) => x.id === 'home'); return { x: q.x, y: q.y + 36 }; };
/** The person waiting for you somewhere in town today. */
export const strangerAt = (s) => (s.spot ? { x: X(s, s.spot.x + 420), y: BASE[s.day % 3] + 62 } : null);
/** The people you know who are out today, each with a place they keep coming back to. */
export function locals(s) {
  const seat = { boss: [1, 1500], teddy: [1, 1330], okafor: [1, 780], rosa: [2, 960], voss: [0, 985], cricket: [2, 390], sam: [1, 1016], crane: [1, 1790] };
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
  pell: ['“Coffins in Economy, Respectable and Guilty.” Guilty is the best seller.', 'Mrs. Pell waves from the window. She is measuring you.'],
  church: ['“God sees everything.” Somebody has written “so does Mrs. Okafor” underneath.', 'The collection box has a lock. The door does not.', 'The priest nods at you the way a banker does.'],
  diner: ['Rosa’s closes when the last person stops crying.', 'Special today: soup. Special yesterday: that soup.'],
  laundry: ['“We clean anything.” The man folding shirts looks at your pockets.', 'Six machines. Two work. One hums a tune you almost know.'],
  pawn: ['A window full of wedding rings, sorted by regret.', '“No questions.” It is the only sign in town that is true.'],
  doctor: ['“The doctor will see you now” is painted on the door. It has been closed since noon.', 'Cash only. That is the first thing it says about your health.'],
};
export const BARKS = ['I am not lost. I live here. It feels the same.', 'My landlord sent me a card. It was a bill, but it had a robin on it.', 'I quit smoking. Now I just stand outside.', 'You have the walk of somebody who owes money.', 'They fixed the streetlight. Now I can see the street.', 'I had a dream once. Then the rent went up.', 'My cousin made it out. He sends pictures of parking.', 'Do not look at the van. There is no van.', 'If you see my wife, you have not seen me.', 'The bus is coming. It has been coming since Tuesday.', 'I voted. It did not take.', 'Eleven years on the same job. They gave me a pen.', 'Nice coat. Whose was it?', 'My horoscope just said “no”.', 'I used to be somebody. The paperwork fell through.', 'I put everything on red. My wife was on the other one.'];

const GREEN = ['#7f8a63', '#96905c', '#9a7a4c', '#d3d3c8']; // open ground, spring to winter
const put = (key, x, y, b, draw, z, k = SC) => { key = encodeURIComponent(key); board(key, b, draw); return `<i data-board="${key}" style="left:calc(${(x + b[0] * k).toFixed(1)}px*var(--z));top:calc(${(y + b[1] * k).toFixed(1)}px*var(--z));width:calc(${((b[2] - b[0]) * k).toFixed(1)}px*var(--z));height:calc(${((b[3] - b[1]) * k).toFixed(1)}px*var(--z));z-index:${z}"></i>`; };
const slab = (bg, x, y, w, h, tw, th, z, e = '') => `<i class="slab" style="left:calc(${x}px*var(--z));top:calc(${y}px*var(--z));width:calc(${w}px*var(--z));height:calc(${h}px*var(--z));background:url(${bg}) 0 0/calc(${tw}px*var(--z)) calc(${th}px*var(--z));z-index:${z};${e}"></i>`;
/** Swaps every placeholder in the town for its drawing. */
export function hang(box) { for (const i of box.querySelectorAll('i[data-board]')) { const v = board(i.dataset.board), same = v.isConnected ? Object.assign(document.createElement('canvas'), { width: v.width, height: v.height }) : v; if (same !== v) same.getContext('2d').drawImage(v, 0, 0); i.append(same); } }
/** The whole town as sheets of card on a table. Positions are in town units, times --z. */
export function town(s, light, ready) {
  const se = s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0, P = sheets(GREEN[se]), list = sites(s), px = (v) => `calc(${v.toFixed(1)}px*var(--z))`, homeAt = list[0], out = [];
  out.push(slab(P.grass, 0, 0, W, H, 480, 480, 0), slab(P.sky, 0, 0, W, 300, 828, 290, 0));
  BASE.forEach((b, r) => out.push(slab(P.back(r), 0, b - 286, W, 290, 828, 290, 1)));
  for (const x of ROADS) out.push(slab(P.road, x - 74, BASE[0], 148, H - BASE[0], 148, 207, 1)); BASE.forEach((b) => out.push(slab(P.street, 0, b - 2, W, 149, 276, 149, 1))); for (const x of ROADS) BASE.forEach((b, r) => out.push(slab(P.cross, x - 74, b - (r ? 2 : -40), 148, r ? 149 : 107, 148, 149, 1)));
  for (let i = 0; i < 26; i++) { const r = i % 2, x = 50 + rnd(i, 21) * (W - 100), y = BASE[r] + 196 + rnd(i, 22) * 26; if (ROADS.every((q) => Math.abs(q - x) > 120)) { const k = se === 3 ? 'bare' : 'tree', [b, d] = thing(k, i); out.push(put(k + i % 3, x, y, b, d, 1, .5)); } }
  for (const q of list) { const [w, h, key, draw] = facade(s, q), art = put(key, q.x - w * SC / 2, q.y, [-24, -h - 24, w + 24, 12], draw, 2); out.push(q.act ? `<a class="hot" data-act="${q.act}" data-v="${q.v}" ${q.firm ? `data-firm="${q.firm}"` : ''} role="button" tabindex="0" aria-label="${q.name.replace(/[<>&"]/g, '')}">${art}</a>` : art); }
  BASE.forEach((b, r) => [330, 604, 768, 1012, 1290, 1620, 2010, 2210].forEach((x, i) => { if ((i + r) % 2) return; const [q, d] = thing('lamp'); out.push(put('lamp', x, b + 34, q, d, 3)); })); { const [q, d] = thing('bench'); out.push(put('bench', X(s, 1640 - 90), BASE[1] + 24, q, d, 3), put('bench', X(s, 1180), BASE[2] + 24, q, d, 3)); }
  const mine = s.things.includes('super') ? 1 : s.things.includes('saloon') ? 3 : s.things.includes('coupe') ? 2 : -1, cars = [[mine, homeAt.x + 60, BASE[1] + 62], [0, X(s, 1990), BASE[0] + 62], [3, X(s, 330), BASE[2] + 62]]; for (const [n, x, y] of cars) if (n >= 0) { const [q, d] = thing('car', n); out.push(put('car' + n, x, y, q, d, 3, .62)); }
  if (light !== 'day') { out.push(`<i class="dark ${light}"></i>`); for (const q of list.filter((q) => q.main)) out.push(`<i class="glow" style="left:${px(q.x - q.w * .8)};top:${px(q.y - 190)};width:${px(q.w * 1.6)};height:${px(270)}"></i>`); }
  const stand = (x, y, w, o, act, v, name, d) => `<a class="hot townie" data-act="${act}" data-v="${v}" role="button" tabindex="0" aria-label="${name}" style="left:${px(x - 41)};top:${px(y - 138)};width:${px(83)};height:${px(145)}"><svg viewBox="-60 -200 120 210"><ellipse rx="27" ry="5" opacity=".28"/><g ${d < 0 ? 'transform="scale(-1 1)"' : ''}>${avatar(w, o)}</g></svg></a>`;
  for (const q of locals(s)) out.push(stand(q.x, q.y, PEOPLE[q.k].look, { mood: 20 + s.people[q.k].trust * .7 }, 'local', q.k, PEOPLE[q.k].name, q.x % 2 ? 1 : -1));
  for (let i = 0; i < 8; i++) { const x = 160 + rnd(s.day, i) * (W - 320), r = i % 3; out.push(stand(x, BASE[r] + (i % 2 ? 30 : 134), who((s.day + i * 3) % 12), { mood: 26 + (i * 17) % 60 }, 'bark', i, 'Somebody passing', i % 4 < 2 ? 1 : -1)); }
  for (const id of ready) { const q = list.find((x) => x.id === (id === 'job' ? 'work' : 'crime')); out.push(`<svg class="pinned" viewBox="-24 -60 48 62" style="left:${px(q.x - 24)};top:${px(q.y - 186)};width:${px(48)};height:${px(62)}"><path d="M0 0L-15-19A21 21 0 1 1 15-19Z" fill="#e0b03c" stroke="#fff3d8" stroke-width="2"/><path d="M-3-49H4L2-31H-2ZM-3-26H3V-20H-3Z" fill="#241813"/></svg>`); }
  return `<div id="world" role="group" aria-label="The town. Tap a building or a person to go to them.">${out.join('')}</div>`;
}
/** Rain for about one day in three, more in spring and autumn, never in winter. */
export const raining = (s) => { const se = s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0; return s.day > 1 ? rnd(s.day, 77) < [.45, .15, .5, 0][se] : true; };
/** The names that float over the map when you look at all of it. */
export const labels = (s, k) => sites(s).filter((q) => q.main || q.firm || q.let).map((q) => `<button class="place${q.main ? ' main1' : ''}" data-act="${q.act}" data-v="${q.v}" ${q.firm ? `data-firm="${q.firm}"` : ''} style="left:${(q.x * k).toFixed(0)}px;top:${((q.y - 60) * k).toFixed(0)}px">${q.name}</button>`).join('');
