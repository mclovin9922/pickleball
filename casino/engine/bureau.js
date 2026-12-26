// The federal police: cases you build an hour at a time in the evening, then kick the door in. No DOM.
// A case has evidence, which you want, and nerves, which you do not: at 100 they pack up and go.
import { r2, rand, note, away, fail, need, feel, usd, owe, spend, hoursLeft, tasks, dirtyTotal, barred } from './life.js';
import { learn } from './self.js';
import { SIZE } from './ops.js';

export const SHARE = .15, READY = 60, PASS = .4;
export const RANKS = [['Probationary agent', 0, ''], ['Field agent', 3, 'Wiretaps, and work under a false name.'], ['Special agent', 8, 'An informant: 5 evidence every night.'], ['Senior agent', 16, 'Your share goes up to 20%.'], ['Supervisor', 28, 'A team: raids go better.'], ['Deputy director', 45, 'New cases start as crews.']];
const cs = (name, a, b, c) => ({ name, at: [a, b, c] });
/** Six kinds of trouble, each at three sizes: a corner, a crew, and a ring. */
export const CASES = [
  cs('The bakery', 'He sells bread at the front. At the back he sells something that also rises.', 'Four bakeries, one oven.', 'A flour company that has never bought any flour.'),
  cs('The locksmiths', 'Two brothers who only ever visit when you are out.', 'They have a van, and a list, and the list is alphabetical.', 'They are the city’s largest supplier of locks.'),
  cs('The pill man', 'Aspirin, he says. It is always aspirin.', 'A pharmacy with eleven customers and nine hundred orders.', 'They have a building named after them, at a hospital.'),
  cs('The printers', 'His twenties are perfect, except that everybody on them is smiling.', 'A greetings card shop with an armed guard.', 'Three presses, a papermaker, and a man at the mint.'),
  cs('The removal men', 'They move furniture. The furniture belongs to other people.', 'Six lorries leave the docks full and arrive empty.', 'They own the road.'),
  cs('The insurance', 'For ten a week, nothing happens to your window.', 'For a hundred a week, nothing happens to your street.', 'They insure the police station.'),
];
export const SIZES = ['A corner', 'A crew', 'A ring'], WORTH = [2, 6, 20], GROW = [1, .82, .66];
const way = (name, line, game, hours, ev, wind, o = {}) => ({ name, line, game, hours, ev, wind, ...o });
/** What you can do about it of an evening, each once a night. */
export const WAYS = {
  watch: way('Stakeout', 'Sit in a cold car', ['spot', 'cams'], 1, 17, 5, { skill: 'nerve' }),
  tail: way('Follow them', 'Two cars back', ['drive', 'tail'], 1, 21, 11, { skill: 'hands' }),
  ask: way('Question a witness', 'Somebody always saw', ['sort', 'talk'], 1, 23, 16, { skill: 'charm' }),
  wire: way('Wiretap', 'Listen to a lot of nothing', ['simon', 'wire'], 1, 28, 4, { skill: 'brains', rank: 1, cost: .08 }),
  under: way('Go undercover', 'Be one of them', ['sneak', 'under'], 2, 46, 10, { skill: 'nerve', rank: 1 }),
};
/** The raid, by size: one game, two, or three. */
export const RAID = [[['defend', 'bust']], [['defend', 'bust'], ['drive', 'chase']], [['defend', 'bust'], ['drive', 'chase'], ['grab', 'proof']]];
export const roll = (s) => rand(s);
const X = (s) => SIZE[s.saga?.ch || 1], b1 = (s) => s.bureau || fail('You do not carry a badge.');
export const rank = (s) => Math.max(0, RANKS.reduce((n, r, i) => (s.bureau.xp >= r[1] ? i : n), 0) - (s.bureau.down || 0));
export const nextRank = (s) => RANKS[rank(s) + 1] && { name: RANKS[rank(s) + 1][0], need: RANKS[rank(s) + 1 + (s.bureau.down || 0)]?.[1] ?? 99, gives: RANKS[rank(s) + 1][2] };
export const retainer = (s) => Math.round(X(s) * .2 * (1 + (s.bureau ? rank(s) : 0) * .3));
export const shareOf = (s) => (rank(s) >= 3 ? .2 : SHARE);
export const dirtyHands = (s) => !!(s.ops.drug || s.ops.gun || Object.keys(s.rackets).length || s.lines.length || s.heist || s.turf.own.length || dirtyTotal(s) >= 1 || Object.keys(s.abroad?.routes || {}).length || s.bay?.crates);
/** Takes the badge. Everything crooked is handed over; half the dirty cash comes back clean, and the file is burned. */
export function join(s) {
  if (s.bureau) fail('You already carry one.'); if (s.office) fail(barred(s)); const cash = r2((dirtyTotal(s) + s.pot.drug + s.pot.gun + s.pot.loose) / 2);
  Object.assign(s, { ops: { drug: null, gun: null }, stash: { drug: 0, gun: 0 }, rackets: {}, lines: [], heist: null, men: [], cop: false, jailed: [], raid: null, record: 0, heat2: 0, heat: { drug: 0, gun: 0 }, probation: 0, fugitive: false, dirty: { drug: 0, gun: 0, loose: 0 } });
  s.pot = { ...s.pot, drug: 0, gun: 0, loose: 0 }; s.turf.own = []; if (s.abroad?.routes) s.abroad.routes = {}; if (s.bay) s.bay.crates = 0; for (const f of Object.values(s.biz)) f.wash = 0;
  s.bureau = { since: s.day, xp: 0, ia: 0, closed: 0, rings: 0, seized: 0, on: null, leads: [], did: {}, tip: 0, juno: false, table: null }; if (s.fork) { s.fork.done = true; s.fork.asked = true; } deal(s); const k = s.saga?.knock; if (k && ['kingpin', 'thief'].includes(k.path)) Object.assign(k, { path: null, test: null });
  if (cash >= 1) { s.clean = r2(s.clean + cash); note(s, 'Handed it all in. Half came back clean.', cash, 'good'); } if (!s.apps.includes('crime')) s.apps.push('crime'); feel(s, 8); note(s, 'Sworn in, in your own kitchen.', 0, 'good');
}
export function resign(s, why = 'Handed in the badge.') { b1(s); s.bureau = null; note(s, why, 0, 'bad'); }
export function demote(s) { const b = b1(s); if (rank(s) > 0) b.down = (b.down || 0) + 1; b.ia = 25; feel(s, -10); note(s, 'Lost a rank. It was a short meeting.', 0, 'bad'); }

// ---- cases
const start = (s) => (rank(s) >= 5 ? 1 : 0);
function deal(s) { const b = s.bureau, ids = CASES.map((_, i) => i).filter((i) => i !== b.on?.k); b.leads = []; while (b.leads.length < 3) b.leads.push({ k: ids.splice(Math.floor(rand(s) * ids.length), 1)[0], size: start(s), x: r2(.8 + rand(s) * .5) }); }
export const worth = (s, c) => Math.round(X(s) * WORTH[c.size] * c.x / 100) * 100;
export function take(s, i) { away(s); const b = b1(s), l = b.leads[i] || fail('No such case.'); if (b.on) fail('One case at a time.'); b.on = { ...l, ev: b.tip, wind: 0 }; b.tip = 0; b.did = {}; deal(s); note(s, `Opened a file: ${CASES[l.k].name.toLowerCase()}.`, 0, 'home'); }
export function drop(s) { const b = b1(s); if (!b.on) fail('Nothing is open.'); note(s, `Closed the file on ${CASES[b.on.k].name.toLowerCase()}. For now.`, 0, ''); b.on = null; deal(s); }
/** A head start on the case you have, or on the next one. */
export function tip(s, n) { const b = b1(s); if (b.on) b.on.ev = Math.min(100, b.on.ev + n); else b.tip = Math.min(90, b.tip + n); }
export const wayCost = (s, w) => Math.round(X(s) * (WAYS[w].cost || 0));
export const noWay = (s, w) => { const q = WAYS[w], b = s.bureau; return !b?.on ? 'Open a case first.' : rank(s) < (q.rank || 0) ? RANKS[q.rank][0] : b.did[w] === s.day ? 'Done tonight' : tasks(s).length ? 'After work' : s.evening || hoursLeft(s) < q.hours ? 'No hours left' : b.on.ev >= 100 ? 'You have everything' : s.clean < wayCost(s, w) ? `Needs ${usd(wayCost(s, w))}` : ''; };
/** About how much evidence a good and a bad go would find. */
export const finds = (s, w) => { const q = WAYS[w], c = s.bureau.on, m = q.ev * GROW[c.size] * (s.bureau.juno ? 1.2 : 1) * (1 + s.skill[q.skill] * .02); return [Math.round(m * .35), Math.round(m * 1.15)]; };
/** An hour's work, played at `score`. Returns what it found, and whether they ran or saw through you. */
export function workCase(s, w, score) {
  away(s); const q = WAYS[w] || fail('No such thing.'), no = noWay(s, w); if (no) fail(no); const b = s.bureau, c = b.on, [lo, hi] = finds(s, w), x = Math.max(0, Math.min(1, score)), cost = wayCost(s, w); if (cost) { s.clean = r2(s.clean - cost); note(s, 'Technicians.', -cost, 'bill'); }
  spend(s, q.hours); b.did[w] = s.day; const got = Math.round(lo + (hi - lo) * x), blown = w === 'under' && x < .35; c.ev = Math.min(100, c.ev + (blown ? 0 : got)); c.wind = Math.min(100, Math.round(c.wind + q.wind * (1.6 - x) + (blown ? 35 : 0))); learn(s, q.skill, .12);
  if (blown) { feel(s, -10); s.stress = Math.min(95, s.stress + 5); } if (c.wind >= 100) { b.on = null; deal(s); note(s, `${CASES[c.k].name} packed up overnight. They left the kettle on.`, 0, 'bad'); feel(s, -6); return { got: 0, blown, ran: true }; } return { got: blown ? 0 : got, blown, ran: false };
}
export const canRaid = (s) => !!s.bureau?.on && s.bureau.on.ev >= READY, canGrow = (s) => canRaid(s) && s.bureau.on.size < 2;
/** Leaves them where they are, and follows them to somebody bigger. */
export function follow(s) { away(s); if (!canGrow(s)) fail(s.bureau?.on?.size === 2 ? 'There is nobody above them.' : `You need ${READY} evidence.`); const c = s.bureau.on; c.size++; c.ev = Math.round(c.ev * .3); note(s, `Let them walk, and followed. ${SIZES[c.size]} now.`, 0, 'home'); }
export const holds = (s) => Math.min(.98, s.bureau.on.ev / 100 + rank(s) * .02);
export const noRaid = (s) => (!s.bureau?.on ? 'Open a case first.' : !canRaid(s) ? `A warrant needs ${READY} evidence.` : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 1 ? 'Not tonight. Your evening is gone.' : '');
/** Through the door. Below PASS they get out of the back, and most of the case goes with them. */
export function raid(s, score) {
  away(s); const no = noRaid(s); if (no) fail(no); const b = s.bureau, c = b.on, x = Math.min(1, score + (rank(s) >= 4 ? .15 : 0)); spend(s, 1); learn(s, 'nerve', .3);
  if (x < PASS) { c.ev = 30; c.wind = Math.min(90, c.wind + 25); feel(s, -7); note(s, 'The warrant was good. The back door was better.', 0, 'bad'); return { how: 'fled', name: CASES[c.k].name }; }
  const stuck = rand(s) < holds(s), took = Math.round(worth(s, c) * (.6 + .5 * x) / 10) * 10, mine = Math.round(took * shareOf(s)), r0 = rank(s); owe(s, 'clean', mine); b.seized = r2(b.seized + took); b.closed++; b.xp += stuck ? c.size + 1 : 1; if (stuck && c.size === 2) b.rings++;
  s.page.followers += 5 * (c.size + 1) ** 2; feel(s, stuck ? 8 + c.size * 4 : 1); note(s, () => `${CASES[c.k].name}: ${stuck ? 'all of them, in one van' : 'the charges did not stick'}. ${usd(took)} seized, and ${usd(mine)} of it is yours on Monday.`, 0, stuck ? 'good' : 'home');
  b.table = { cash: Math.round(took * .25), size: c.size }; b.on = null; deal(s); return { how: stuck ? 'held' : 'slipped', name: CASES[c.k].name, size: c.size, took, mine, rank: rank(s) > r0 ? RANKS[rank(s)] : null };
}
/** What was lying on the table when nobody was looking. */
export function pocket(s, yes) { const b = b1(s), t = b.table || fail('There is nothing on the table.'); b.table = null; if (yes) { s.dirty.loose = r2(s.dirty.loose + t.cash); b.ia = Math.min(100, b.ia + 16 + 6 * t.size); note(s, 'Some of it never reached the form.', t.cash, 'dirty'); } else b.ia = Math.max(0, b.ia - 6); }

// ---- time
export function bureauMorning(s) { const b = s.bureau; if (!b) return; if (b.table) b.table = null; const c = b.on; if (c) { c.wind = Math.max(0, c.wind - 7); if (rank(s) >= 2) c.ev = Math.min(100, c.ev + 5); } }
export function bureauMonday(s) { const b = s.bureau; if (!b) return; const p = retainer(s); s.clean = r2(s.clean + p); note(s, 'The bureau, by plain envelope.', p, 'good'); if (rand(s) < b.ia / 220) s.saga.queue.push('fk:ia'); }
/** The years between chapters close whatever was open. */
export function bureauLand(s) { const b = s.bureau; if (!b) return; b.on = null; b.table = null; b.did = {}; b.ia = Math.round(b.ia / 2); deal(s); }
