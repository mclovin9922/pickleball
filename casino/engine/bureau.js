// The federal police, as a whole career: duty by day, cases and missions by night, a task force that grows by itself,
// a name at the top of the board, and a way to go bad. No DOM.
// A case has evidence, which you want, and nerves, which you do not: at 100 they pack up and go. Evidence comes in three
// kinds (seen, said, on paper), and charges stick far better with all three.
import { lift as roomLift, roomsWeek, running, noRoom, roomFor, settle as fitOut } from './bunker.js';
import { r2, rand, note, away, fail, need, feel, usd, owe, spend, hoursLeft, tasks, dirtyTotal, barred, payday } from './life.js';
import { newMarket } from './market.js';
import { FREEDOM } from './config.js';
import { lose } from './career.js';
import { learn, odds } from './self.js';
import { SIZE } from './ops.js';

export const SHARE = .15, READY = 60, PASS = .4;
/** name, standing needed, what it brings, what it pays against a new agent. */
export const RANKS = [['Probationary agent', 0, '', 1], ['Field agent', 6, 'Wiretaps, false names, and harder missions.', 1.3], ['Special agent', 20, 'Traps, 5 evidence every night, and one shift a week covered.', 1.7], ['Senior agent', 45, 'Your share goes up to 20%, and two shifts are covered.', 2.2], ['Supervisor', 85, 'A team: raids go better, and three shifts are covered.', 2.9], ['Deputy director', 140, 'New cases start as crews. Your share is 25%.', 3.8], ['Director', 220, 'The whole building. Nobody asks you to work a shift again.', 5]];
export const COVER = [0, 0, 1, 2, 3, 4, 5], WAGE = 2600;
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
/** What is awkward about this one. ev and wind multiply, worth is what is inside, hold is how the charges stick, hard is the raid. */
const tr = (name, line, o = {}) => ({ name, line, ev: 1, wind: 1, worth: 1, hold: 0, hard: 0, xp: 0, ...o });
export const TRAITS = [
  tr('Ordinary', 'Nothing unusual. That is unusual.'), tr('Careful', 'They burn everything, twice.', { ev: .8, worth: 1.3 }), tr('Jumpy', 'They notice parked cars.', { wind: 1.5, worth: 1.25 }),
  tr('Armed', 'The raid is harder, and it counts for more.', { hard: 1, xp: 1 }), tr('Well advised', 'Their lawyer has a lawyer.', { hold: -.15, worth: 1.35 }), tr('Sloppy', 'They keep receipts.', { ev: 1.3, worth: .85 }),
];
export const KINDS = { seen: 'Seen', said: 'Said', paper: 'On paper' }, ENOUGH = 12, STICK = [.55, .65, .85, 1];
export const SIZES = ['A corner', 'A crew', 'A ring'], WORTH = [2, 6, 20], GROW = [1, .82, .66];
const way = (name, line, game, hours, ev, wind, o = {}) => ({ name, line, game, hours, ev, wind, ...o });
/** What you can do about it of an evening, each once a night. */
export const WAYS = {
  watch: way('Stakeout', 'Sit in a cold car', ['spot', 'cams'], 1, 17, 5, { skill: 'nerve', kind: 'seen' }),
  tail: way('Follow them', 'Two cars back', ['drive', 'tail'], 1, 21, 11, { skill: 'hands', kind: 'seen' }),
  ask: way('Question a witness', 'Somebody always saw', ['sort', 'talk'], 1, 23, 16, { skill: 'charm', kind: 'said' }),
  money: way('Follow the money', 'It always goes somewhere', ['match', 'cases'], 1, 20, 6, { skill: 'brains', kind: 'paper' }),
  rest: way('Lie low', 'Let them calm down', null, 1, 0, -30, { skill: 'nerve' }),
  wire: way('Wiretap', 'Listen to a lot of nothing', ['simon', 'wire'], 1, 28, 4, { skill: 'brains', kind: 'said', rank: 1, cost: .08 }),
  under: way('Go undercover', 'Be one of them', ['sneak', 'under'], 2, 46, 10, { skill: 'nerve', kind: 'said', rank: 1 }),
  trap: way('Set a trap', 'Sell them something of ours', ['timing', 'gate'], 1, 38, 20, { skill: 'charm', kind: 'paper', rank: 2, cost: .15 }),
};
/** The raid, by size: one game, two, or three. */
export const RAID = [[['defend', 'bust']], [['defend', 'bust'], ['drive', 'chase']], [['defend', 'bust'], ['drive', 'chase'], ['grab', 'proof']]];
/** One-night work for Amory. tier sets the pay and the danger. */
const ms = (name, line, rank, tier, ...games) => ({ name, line, rank, tier, games });
export const MISSIONS = [
  ms('Move a witness', 'He has packed eleven bags. You have one car.', 0, 0, ['drive', 'getaway']), ms('The left luggage', 'It is ticking. It may be a clock.', 0, 0, ['pipes', 'wire']),
  ms('Eyes on the gala', 'One of the waiters is not a waiter.', 0, 0, ['match', 'faces']), ms('A quiet search', 'You have until his bath is finished.', 0, 0, ['grab', 'proof']),
  ms('Eleven people in a bank', 'Twelve, if you count him.', 1, 1, ['sort', 'talk'], ['defend', 'bust']), ms('The night boat', 'It is not on any list, and it is on time.', 1, 1, ['sneak', 'quay'], ['defend', 'bust']),
  ms('Forty lockers', 'One of them is humming.', 2, 1, ['code', 'locks'], ['pipes', 'wire']), ms('The mail train', 'Four men got on. Nobody got off.', 2, 2, ['drive', 'chase'], ['defend', 'bust'], ['pipes', 'wire']),
  ms('One of ours', 'She missed two calls. She never misses calls.', 3, 2, ['simon', 'wire'], ['sneak', 'yard'], ['drive', 'getaway']), ms('The ambassador’s other phone', 'He has diplomatic immunity. The phone does not.', 4, 2, ['match', 'faces'], ['sneak', 'under'], ['code', 'phone']),
];
export const MPAY = [.2, .45, 1], MXP = [.5, 1, 2], TIERS = ['Easy', 'Hard', 'Dangerous'];
/** The task force. What a unit seizes each week goes into its own budget, and your share of it to you. */
const un = (name, line, cost, weekly, rank, perk = '') => ({ name, line, cost, weekly, rank, perk });
export const UNITS = {
  street: un('Street team', 'Two officers and a van that says FLOWERS.', 5000, 2000, 0, '3 evidence every night'),
  lab: un('The lab', 'They can tell you what he had for lunch.', 18000, 5500, 1, 'Paper evidence comes 30% faster'),
  dogs: un('The dogs', 'Nobody has ever lied to them successfully.', 45000, 14000, 1, 'Raids go better'),
  fraud: un('Fraud desk', 'Six accountants. They are the frightening ones.', 130000, 42000, 2, 'Every case is worth 15% more'),
  narc: un('Narcotics', 'They know every kitchen in the city.', 400000, 125000, 3), ports: un('Ports', 'They have opened a great many boxes.', 1400000, 420000, 3),
  cyber: un('The basement', 'Somebody down there is reading this.', 5000000, 1500000, 4, 'They notice half as much of what you do'), crime: un('Organised crime', 'They are better organised.', 18000000, 5200000, 5), treasury: un('Treasury', 'They print it, so they can tell.', 70000000, 20000000, 6),
};
export const LEVELS = [1, 1.9, 3.4, 6], PUSH = { quiet: ['By the book', .75, -2], steady: ['Steady', 1, 0], hard: ['No questions', 1.4, 4] };
/** Yours to keep, bought with your own money. */
export const GEAR = { vest: ['A better vest', 'Bad nights hurt half as much.', .75], camera: ['Long lens', '20% more of what is seen.', 1], wire: ['A good wire', '20% more of what is said.', 1], siren: ['A bigger engine', 'The moped goes 15% faster still.', 1.5] };
/** The name at the top of the board. One falls, and there is another. */
export const WANTED = [['The Harbourmaster', 'He has never been seen near a harbour.'], ['Mrs. Fell', 'She runs a knitting circle. It has nine hundred members.'], ['The Dentist', 'He is not one.'], ['Uncle', 'Nobody will say whose.'], ['The Quiet Partner', 'He owns a third of everything, and none of it is written down.'], ['Number Eleven', 'Nobody has ever found one to ten.']];
export const BIG = { games: [['sneak', 'under'], ['defend', 'bust'], ['drive', 'chase'], ['grab', 'proof']], pay: 7, motion: 12, hours: 2 };
/** Work for the other side. Dirty money, and the mole hunt gets closer each time. */
const bd = (name, line, pay, ia, game, needs) => ({ name, line, pay, ia, game, needs });
export const BENT = {
  call: bd('Make a phone call', 'Tell them which night to be out.', 1.2, 8, ['code', 'phone']), room: bd('Empty a shelf', 'Things go missing from evidence. It is a big room.', 2.4, 13, ['sneak', 'yard']),
  ride: bd('Ride along', 'Nobody stops a van with one of us in it.', 3.6, 17, ['drive', 'getaway']), file: bd('Sell him the file', 'Your case walks, and you are paid what it is worth.', 0, 15, null, 'case'), plant: bd('Plant something', '60 evidence on the case you have. None of it is real.', 0, 18, ['grab', 'proof'], 'case'),
};
export const YEARS = 15;
export const roll = (s) => rand(s);
const X = (s) => SIZE[s.saga?.ch || 1], b1 = (s) => s.bureau || fail('You do not carry a badge.');
export const rank = (s) => Math.max(0, RANKS.reduce((n, r, i) => (s.bureau.xp >= r[1] ? i : n), 0) - (s.bureau.down || 0));
export const nextRank = (s) => RANKS[rank(s) + 1] && { name: RANKS[rank(s) + 1][0], need: RANKS[rank(s) + 1 + (s.bureau.down || 0)]?.[1] ?? 99, gives: RANKS[rank(s) + 1][2] };
/** A week's pay before tax, by rank and by how far you have come. */
export const salary = (s) => Math.round(WAGE * (X(s) / SIZE[1]) ** .6 * RANKS[s.bureau ? rank(s) : 0][3] / 10) * 10;
export const shareOf = (s) => (rank(s) >= 5 ? .25 : rank(s) >= 3 ? .2 : SHARE);
const ia = (s, d) => { const b = s.bureau; b.ia = Math.max(0, Math.min(100, b.ia + (d > 0 && b.units.cyber ? d / 2 : d))); };
const blank = () => ({ budget: 5000, units: {}, gear: [], men: 0, jobs: [], jobbed: 0, trail: 0, fallen: 0, cell: null, bent: null, bentDay: 0, asked: false });
/** Fills in whatever an older badge does not have, and takes the old job away: this is the job now. */
export function settleIn(s) { const b = s.bureau; if (!b) return; if (!b.units) b.xp *= 2.5; for (const [k, v] of Object.entries(blank())) b[k] ??= v; if (b.on) { b.on.mix ||= { seen: Math.round(b.on.ev / 3), said: Math.round(b.on.ev / 3), paper: Math.round(b.on.ev / 3) }; b.on.t ??= 0; } for (const l of b.leads) l.t ??= 0; if (!b.jobs.length) offer(s); s.roll = 0; }

export const dirtyHands = (s) => !!(s.ops.drug || s.ops.gun || Object.keys(s.rackets).length || s.lines.length || s.heist || s.turf.own.length || dirtyTotal(s) >= 1 || Object.keys(s.abroad?.routes || {}).length || s.bay?.crates);
/** Takes the badge. Everything crooked is handed over; half the dirty cash comes back clean, and the file is burned. */
export function join(s) {
  if (s.bureau) fail('You already carry one.'); if (s.office) fail(barred(s)); const cash = r2((dirtyTotal(s) + s.pot.drug + s.pot.gun + s.pot.loose) / 2);
  Object.assign(s, { ops: { drug: null, gun: null }, stash: { drug: 0, gun: 0 }, rackets: {}, lines: [], heist: null, men: [], cop: false, jailed: [], raid: null, record: 0, heat2: 0, heat: { drug: 0, gun: 0 }, probation: 0, fugitive: false, dirty: { drug: 0, gun: 0, loose: 0 } });
  s.pot = { ...s.pot, drug: 0, gun: 0, loose: 0 }; s.turf.own = []; if (s.abroad?.routes) s.abroad.routes = {}; if (s.bay) s.bay.crates = 0; for (const f of Object.values(s.biz)) f.wash = 0;
  if (s.roll && !s.quit) lose(s); s.roll = 0; s.done.job = true; if (s.bunk) Object.assign(s.trade, { size: 0, grade: 0, auto: 0, run: 0 });
  s.bureau = { since: s.day, xp: 0, ia: 0, closed: 0, rings: 0, seized: 0, on: null, leads: [], did: {}, tip: 0, juno: false, table: null, ...blank() }; offer(s); if (s.fork) { s.fork.done = true; s.fork.asked = true; } deal(s); const k = s.saga?.knock; if (k && ['kingpin', 'thief'].includes(k.path)) Object.assign(k, { path: null, test: null });
  if (cash >= 1) { s.clean = r2(s.clean + cash); note(s, 'Handed it all in. Half came back clean.', cash, 'good'); } for (const k of ['crime', 'work']) if (!s.apps.includes(k)) s.apps.push(k); feel(s, 8); note(s, 'Sworn in, in your own kitchen.', 0, 'good'); if (s.bunk) fitOut(s);
}
export function resign(s, why = 'Handed in the badge.') { b1(s); payday(s); s.bureau = null; s.done.job = true; if (s.bunk) fitOut(s); note(s, why, 0, 'bad'); }
export function demote(s) { const b = b1(s); if (rank(s) > 0) b.down = (b.down || 0) + 1; b.ia = 25; feel(s, -10); note(s, 'Lost a rank. It was a short meeting.', 0, 'bad'); }

// ---- cases
const start = (s) => (rank(s) >= 5 ? 1 : 0);
function deal(s) { const b = s.bureau, ids = CASES.map((_, i) => i).filter((i) => i !== b.on?.k); b.leads = []; while (b.leads.length < 3) b.leads.push({ k: ids.splice(Math.floor(rand(s) * ids.length), 1)[0], size: start(s), x: r2(.8 + rand(s) * .5), t: Math.floor(rand(s) * TRAITS.length) }); }
export const traitOf = (c) => TRAITS[c.t || 0];
export const worth = (s, c) => Math.round(X(s) * WORTH[c.size] * c.x * traitOf(c).worth * (s.bureau.units?.fraud ? 1.15 : 1) * (s.bunk?.rooms.some((r) => r.k === 'cells') ? roomLift(s, 'cells', 'cells', .05) * 1.05 : 1) / 100) * 100;
export function take(s, i) { away(s); const b = b1(s), l = b.leads[i] || fail('No such case.'); if (b.on) fail('One case at a time.'); b.on = { ...l, ev: 0, wind: 0, mix: { seen: 0, said: 0, paper: 0 } }; add(b.on, 'said', b.tip); b.tip = 0; b.did = {}; deal(s); note(s, `Opened a file: ${CASES[l.k].name.toLowerCase()}.`, 0, 'home'); }
export function drop(s) { const b = b1(s); if (!b.on) fail('Nothing is open.'); note(s, `Closed the file on ${CASES[b.on.k].name.toLowerCase()}. For now.`, 0, ''); b.on = null; deal(s); }
/** Puts evidence on a case. Past 100 the extra still counts towards its kind. */
function add(c, kind, n) { c.mix[kind] = Math.min(100, c.mix[kind] + n); c.ev = Math.min(100, c.ev + n); }
export const kinds = (c) => Object.values(c.mix).filter((n) => n >= ENOUGH).length;
/** A head start on the case you have, or on the next one. */
export function tip(s, n, kind = 'said') { const b = b1(s); if (b.on) add(b.on, kind, n); else b.tip = Math.min(90, b.tip + n); }
export const wayCost = (s, w) => Math.round(X(s) * (WAYS[w].cost || 0));
export const noWay = (s, w) => { const q = WAYS[w], b = s.bureau; return !b?.on ? 'Open a case first.' : rank(s) < (q.rank || 0) ? RANKS[q.rank][0] : b.did[w] === s.day ? 'Done tonight' : tasks(s).length ? 'After work' : s.evening || hoursLeft(s) < q.hours ? 'No hours left' : w === 'rest' ? (b.on.wind < 1 ? 'They are calm' : '') : b.on.ev >= 100 && b.on.mix[q.kind] >= ENOUGH ? 'You have enough' : s.clean < wayCost(s, w) ? `Needs ${usd(wayCost(s, w))}` : ''; };
/** About how much evidence a good and a bad go would find. */
export const finds = (s, w) => { const q = WAYS[w], c = s.bureau.on, g = s.bureau.gear, m = q.ev * GROW[c.size] * traitOf(c).ev * (s.bureau.juno ? 1.2 : 1) * (1 + s.skill[q.skill] * .02) * (q.kind === 'seen' && g.includes('camera') || q.kind === 'said' && g.includes('wire') ? 1.2 : 1) * (q.kind === 'paper' && s.bureau.units.lab ? 1.3 : 1); return [Math.round(m * .35), Math.round(m * 1.15)]; };
/** An hour's work, played at `score`. Returns what it found, and whether they ran or saw through you. */
export function workCase(s, w, score) {
  away(s); const q = WAYS[w] || fail('No such thing.'), no = noWay(s, w); if (no) fail(no); const b = s.bureau, c = b.on, [lo, hi] = finds(s, w), x = Math.max(0, Math.min(1, score)), cost = wayCost(s, w); if (cost) { s.clean = r2(s.clean - cost); note(s, 'Technicians.', -cost, 'bill'); }
  spend(s, q.hours); b.did[w] = s.day; if (w === 'rest') { c.wind = Math.max(0, c.wind + q.wind); note(s, 'You did nothing, on purpose, where they could see it.', 0, 'home'); return { got: 0, blown: false, ran: false, rest: true }; } const got = Math.round(lo + (hi - lo) * x), blown = w === 'under' && x < .35; if (!blown) add(c, q.kind, got); c.wind = Math.min(100, Math.round(c.wind + q.wind * traitOf(c).wind * (1.6 - x) + (blown ? 35 : 0))); learn(s, q.skill, .12);
  if (blown) { feel(s, -10); s.stress = Math.min(95, s.stress + (b.gear.includes('vest') ? 2 : 5)); } if (c.wind >= 100) { b.on = null; deal(s); note(s, `${CASES[c.k].name} packed up overnight. They left the kettle on.`, 0, 'bad'); feel(s, -6); return { got: 0, blown, ran: true }; } return { got: blown ? 0 : got, blown, ran: false };
}
export const canRaid = (s) => !!s.bureau?.on && s.bureau.on.ev >= READY, canGrow = (s) => canRaid(s) && s.bureau.on.size < 2;
/** Leaves them where they are, and follows them to somebody bigger. */
export function follow(s) { away(s); if (!canGrow(s)) fail(s.bureau?.on?.size === 2 ? 'There is nobody above them.' : `You need ${READY} evidence.`); const c = s.bureau.on; c.size++; c.ev = Math.round(c.ev * .3); for (const k in c.mix) c.mix[k] = Math.round(c.mix[k] * .3); note(s, `Let them walk, and followed. ${SIZES[c.size]} now.`, 0, 'home'); }
export const holds = (s) => { const c = s.bureau.on; return Math.max(.1, Math.min(.98, c.ev / 100 * STICK[kinds(c)] + rank(s) * .02 + traitOf(c).hold)); };
export const noRaid = (s) => (!s.bureau?.on ? 'Open a case first.' : !canRaid(s) ? `A warrant needs ${READY} evidence.` : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 1 ? 'Not tonight. Your evening is gone.' : '');
/** Through the door. Below PASS they get out of the back, and most of the case goes with them. */
export function raid(s, score) {
  away(s); const no = noRaid(s); if (no) fail(no); const b = s.bureau, c = b.on, x = Math.min(1, score + (rank(s) >= 4 ? .12 : 0) + (b.units.dogs ? .08 : 0)); spend(s, 1); learn(s, 'nerve', .3);
  if (x < PASS) { c.ev = 30; for (const k in c.mix) c.mix[k] = Math.min(c.mix[k], 10); c.wind = Math.min(90, c.wind + 25); feel(s, b.gear.includes('vest') ? -3 : -7); note(s, 'The warrant was good. The back door was better.', 0, 'bad'); return { how: 'fled', name: CASES[c.k].name }; }
  const stuck = rand(s) < holds(s), took = Math.round(worth(s, c) * (.6 + .5 * x) / 10) * 10, mine = Math.round(took * shareOf(s)), r0 = rank(s); owe(s, 'clean', mine); b.seized = r2(b.seized + took); b.closed++; b.budget = r2(b.budget + took); b.xp += stuck ? c.size + 1 + traitOf(c).xp : 1; follow1(s, (c.size + 1) * (stuck ? 4 : 2)); if (stuck && c.size === 2) b.rings++; b.cell = stuck ? { size: c.size, mine } : null;
  s.page.followers += 5 * (c.size + 1) ** 2; feel(s, stuck ? 8 + c.size * 4 : 1); note(s, () => `${CASES[c.k].name}: ${stuck ? 'all of them, in one van' : 'the charges did not stick'}. ${usd(took)} seized, and ${usd(mine)} of it is yours on Monday.`, 0, stuck ? 'good' : 'home');
  b.table = { cash: Math.round(took * .25), size: c.size }; b.on = null; deal(s); return { how: stuck ? 'held' : 'slipped', name: CASES[c.k].name, size: c.size, took, mine, rank: rank(s) > r0 ? RANKS[rank(s)] : null };
}
/** What was lying on the table when nobody was looking. */
export function pocket(s, yes) { const b = b1(s), t = b.table || fail('There is nothing on the table.'); b.table = null; if (yes) { s.dirty.loose = r2(s.dirty.loose + t.cash); ia(s, 16 + 6 * t.size); note(s, 'Some of it never reached the form.', t.cash, 'dirty'); } else ia(s, -6); }

// ---- the interview room
export const room = (s) => Math.min(4, 1 + Math.floor(rank(s) / 2));
/** What each question gets you out of the one in charge. */
export const ANSWERS = {
  charge: ['Charge him with everything', () => 'Two more standing'], turn: ['Turn him', (s) => (s.bureau.men >= room(s) ? 'You have all the informants you can run' : '2 evidence every night, for as long as nobody finds out')],
  boss: ['Ask who he works for', (s) => `${WANTED[s.bureau.fallen % WANTED.length][0]}, 10% closer`], deal: ['Take his house instead', (s) => `${usd(Math.round(s.bureau.cell.mine * .5))} more for you on Monday`],
};
export const noAnswer = (s, k) => (k === 'turn' && s.bureau.men >= room(s) ? 'full' : '');
export function interview(s, k) {
  const b = b1(s), c = b.cell || fail('There is nobody in the room.'); if (!ANSWERS[k]) fail('Ask something else.'); if (noAnswer(s, k)) fail('You have all you can run.'); b.cell = null;
  if (k === 'charge') { b.xp += 2; note(s, 'Charged him with all of it. It took four forms.', 0, 'good'); } if (k === 'turn') { b.men++; note(s, 'He works for you now. He does not look happy about it.', 0, 'home'); }
  if (k === 'boss') { follow1(s, 10); note(s, 'He told you a name, and then asked for water.', 0, 'home'); } if (k === 'deal') { owe(s, 'clean', Math.round(c.mine * .5)); note(s, 'He kept his freedom. You kept his house.', 0, 'home'); }
}

// ---- duty: the job, five days a week
/** After every shift: standing, and something for the case. */
export function duty(s, score) { const b = b1(s); b.xp = r2(b.xp + .25 * score); if (b.on) add(b.on, 'paper', Math.round(3 * score)); }
/** With enough put away, the bureau lets you hold stocks and companies and keep the badge. */
export const canInvest = (s) => !!s.bureau && !s.quit && rank(s) >= 1 && s.clean >= FREEDOM.cash;
export function invest(s) { away(s); if (!canInvest(s)) fail(`Field agent, and ${usd(FREEDOM.cash)} clean.`); s.quit = true; s.legacy = rank(s); newMarket(s); feel(s, 12); note(s, 'Amory signed a form that says your money is somebody else’s problem. Stocks and companies are open to you.', 0, 'stock'); }

// ---- missions
function offer(s) { const b = s.bureau, r = rank(s), all = MISSIONS.map((_, i) => i).filter((i) => MISSIONS[i].rank <= r); b.jobs = []; const top = all.filter((i) => MISSIONS[i].tier === Math.max(...all.map((k) => MISSIONS[k].tier))); b.jobs.push(top[Math.floor(rand(s) * top.length)]); while (b.jobs.length < 3) { const i = all[Math.floor(rand(s) * all.length)]; if (!b.jobs.includes(i)) b.jobs.push(i); } }
export const missionPay = (s, m) => Math.round(X(s) * MPAY[m.tier] * (1 + rank(s) * .1) / 10) * 10;
export const missionHours = (m) => (m.tier ? 2 : 1);
export const noMission = (s, i) => { const b = s.bureau, m = MISSIONS[b.jobs[i]]; return !m ? 'No such mission.' : b.jobbed === s.day ? 'One a night.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < missionHours(m) ? `Needs ${missionHours(m)} free hour${missionHours(m) > 1 ? 's' : ''}.` : ''; };
export function mission(s, i, score) {
  away(s); const no = noMission(s, i); if (no) fail(no); const b = s.bureau, m = MISSIONS[b.jobs[i]], x = Math.max(0, Math.min(1, score)), vest = b.gear.includes('vest') ? .5 : 1; spend(s, missionHours(m)); b.jobbed = s.day; learn(s, 'nerve', .2 + .15 * m.tier);
  if (x < PASS) { feel(s, -(5 + 4 * m.tier) * vest); s.stress = Math.min(95, s.stress + (3 + 4 * m.tier) * vest); note(s, `${m.name}: it went wrong. Everybody is alive, and nobody is speaking.`, 0, 'bad'); return { ok: false, m }; }
  const r0 = rank(s), pay = Math.round(missionPay(s, m) * (.6 + .4 * x)); s.clean = r2(s.clean + pay); b.budget = r2(b.budget + pay * 2); b.xp = r2(b.xp + MXP[m.tier] + (x >= .9 ? .5 : 0)); follow1(s, 1 + m.tier * 2); s.page.followers += 10 * (m.tier + 1); feel(s, 4 + 3 * m.tier); note(s, `${m.name}: done.`, pay, 'good');
  return { ok: true, m, pay, rank: rank(s) > r0 ? RANKS[rank(s)] : null };
}

// ---- the task force
export const unitWeekly = (s, k, u = s.bureau.units[k]) => Math.round(UNITS[k].weekly * LEVELS[(u?.level || 1) - 1] * PUSH[u?.push || 'steady'][1] * roomLift(s, k));
export const forceWeekly = (s) => Object.keys(s.bureau.units).reduce((t, k) => t + unitWeekly(s, k), 0) + roomsWeek(s);
export const unitCost = (s, k) => { const u = s.bureau.units[k]; return !u ? UNITS[k].cost : LEVELS[u.level] ? Math.round(UNITS[k].cost * 1.5 * u.level) : 0; };
export const noUnit = (s, k) => (!UNITS[k] ? 'No such unit.' : noRoom(s, roomFor(k)) ? noRoom(s, roomFor(k)) : rank(s) < UNITS[k].rank ? `For a ${RANKS[UNITS[k].rank][0].toLowerCase()}.` : !unitCost(s, k) ? 'As big as it gets.' : s.bureau.budget < unitCost(s, k) ? `The budget is ${usd(unitCost(s, k) - s.bureau.budget)} short.` : '');
export function fund(s, k) { away(s); b1(s); const no = noUnit(s, k); if (no) fail(no); const b = s.bureau, c = unitCost(s, k); b.budget = r2(b.budget - c); if (b.units[k]) b.units[k].level++; else b.units[k] = { level: 1, push: 'steady' }; note(s, `${UNITS[k].name}: ${b.units[k].level > 1 ? 'more people, and a second kettle' : 'open for business'}.`, 0, 'asset'); }
export function pushUnit(s, k, p) { b1(s); if (!s.bureau.units[k] || !PUSH[p]) fail('No.'); s.bureau.units[k].push = p; }

// ---- what you carry
export const gearCost = (s, k) => Math.round(X(s) * GEAR[k][2] / 10) * 10;
export function buyGear(s, k) { away(s); const b = b1(s); if (!GEAR[k]) fail('No such thing.'); if (b.gear.includes(k)) fail('You have one.'); const c = gearCost(s, k); need(s, c); s.clean = r2(s.clean - c); b.gear.push(k); note(s, `Bought: ${GEAR[k][0].toLowerCase()}.`, -c, 'bill'); }
/** The bureau's answer to a stolen scooter. */
export const moped = (s) => (!s.bureau ? 1 : s.bureau.gear.includes('siren') ? 1.4 : 1.25);
export const bureauMotion = (s) => (s.bureau ? rank(s) * 4 + (s.bureau.fallen || 0) * BIG.motion : 0);

// ---- the top of the board
export const wanted = (s) => WANTED[s.bureau.fallen % WANTED.length];
function follow1(s, n) { const b = s.bureau; b.trail = Math.min(100, b.trail + n); }
export const bigPay = (s) => Math.round(X(s) * BIG.pay * shareOf(s) / SHARE / 100) * 100;
export const noBig = (s) => { const b = s.bureau; return b.trail < 100 ? `${Math.floor(b.trail)}% of the way there.` : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < BIG.hours ? `Needs ${BIG.hours} free hours.` : ''; };
export function takeDown(s, score) {
  away(s); const no = noBig(s); if (no) fail(no); const b = s.bureau, [name] = wanted(s), r0 = rank(s); spend(s, BIG.hours); learn(s, 'nerve', .6);
  if (score + (rank(s) >= 4 ? .1 : 0) < .5) { b.trail = 60; feel(s, -10); note(s, `${name} left by a door that is not on the plans.`, 0, 'bad'); return { ok: false, name }; }
  const pay = Math.round(bigPay(s) * (.7 + .3 * score)); owe(s, 'clean', pay); b.budget = r2(b.budget + pay * 4); b.xp += 8; b.fallen++; b.trail = 0; b.seized = r2(b.seized + pay * 5); s.page.followers += 400; feel(s, 25); note(s, `${name} is in custody. +${BIG.motion} Motion.`, 0, 'good'); return { ok: true, name, pay, rank: rank(s) > r0 ? RANKS[rank(s)] : null };
}

// ---- going bad
/** Nico pays by the week as well, whether or not you do anything for it. */
export const envelope = (s) => Math.round(X(s) * (.6 + rank(s) * .35) / 10) * 10;
export const bendPay = (s, k) => (k === 'file' ? (s.bureau.on ? Math.round(worth(s, s.bureau.on) * .6) : 0) : Math.round(X(s) * BENT[k].pay * (1 + rank(s) * .2) / 10) * 10);
export function bend(s) { const b = b1(s); if (b.bent) fail('You are already his.'); b.bent = { since: s.day, made: 0 }; b.asked = true; feel(s, -8); note(s, 'You took Nico’s number, and then you called it.', 0, 'crime'); }
export const noBend = (s, k) => { const b = s.bureau, q = BENT[k]; return !b?.bent ? 'He has not called.' : b.bentDay === s.day ? 'One a night.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 1 ? 'No hours left.' : q.needs && !b.on ? 'Open a case first.' : ''; };
export function bendWork(s, k, score = 1) {
  away(s); const q = BENT[k] || fail('Not even Nico does that.'), no = noBend(s, k); if (no) fail(no); const b = s.bureau, x = Math.max(0, Math.min(1, score)), pay = Math.round(bendPay(s, k) * (k === 'file' ? 1 : .4 + .6 * x)), heat = bendHeat(s, k); spend(s, 1); b.bentDay = s.day; ia(s, Math.round(heat * (1.5 - .7 * x)));
  if (k === 'file') { b.on = null; deal(s); } if (k === 'plant') { if (x < PASS) { note(s, 'Somebody saw you carrying it in.', 0, 'bad'); return { pay: 0, ok: false }; } add(b.on, 'paper', 60); note(s, 'It fits perfectly. That is what worries you.', 0, 'crime'); return { pay: 0, ok: true }; }
  s.dirty.loose = r2(s.dirty.loose + pay); b.bent.made = r2(b.bent.made + pay); feel(s, -2); note(s, `${q.name}, for Nico.`, pay, 'dirty'); return { pay, ok: x >= PASS };
}
/** Nights since the last favour. Leaving gaps is what keeps a mole alive: the first after four nights costs half of what one a night does. */
export const gap = (s) => (s.bureau.bentDay ? s.day - s.bureau.bentDay : 9);
export const GAPS = [1.3, 1.3, 1, .8, .6], COOL = 1.5, SAFE = 25;
export const bendHeat = (s, k) => BENT[k].ia * GAPS[Math.min(4, Math.max(0, gap(s)))];
export const outCost = (s) => Math.round(X(s) * 3);
/** He lets you go, for a price. What you did stays on the shelf where you left it. */
export function straighten(s) { away(s); const b = b1(s), c = outCost(s); if (!b.bent) fail('You are clean.'); need(s, c); s.clean = r2(s.clean - c); b.bent = null; b.bentDay = 0; feel(s, 6); note(s, 'Paid Nico to forget your number. He has a very good memory.', -c, 'bill'); }
/** The chance on a Monday that somebody comes to ask. */
export const huntOdds = (s) => { const b = s.bureau; return !b.bent ? (b.ia >= 100 ? 1 : b.ia / 220) : b.ia <= SAFE ? 0 : ((b.ia - SAFE) / (100 - SAFE)) ** 1.5; };

// ---- time
export function bureauMorning(s) {
  const b = s.bureau; if (!b) return; if (b.table) b.table = null; b.cell = null; offer(s); if (b.bent && b.bentDay !== s.day - 1) ia(s, -COOL); const c = b.on, n = (rank(s) >= 2 ? 5 : 0) + (b.units.street ? 3 : 0) + b.men * 2; if (c) { c.wind = Math.max(0, c.wind - 7); if (n) add(c, 'said', n); }
  if (!b.asked && !b.bent && s.saga && b.closed >= 2 && s.day - b.since >= 6) { b.asked = true; s.saga.queue.push('fk:bend'); }
}
export function bureauMonday(s) {
  const b = s.bureau; if (!b) return; const all = Object.keys(b.units), take = forceWeekly(s), mine = Math.round(take * shareOf(s));
  if (take) { b.budget = r2(b.budget + take); b.seized = r2(b.seized + take); s.clean = r2(s.clean + mine); b.xp = r2(b.xp + (.15 * all.length + .08 * running(s).length)); note(s, `Your task force seized ${usd(take)}. Your share.`, mine, 'good'); for (const k of all) ia(s, PUSH[b.units[k].push][2]); }
  if (b.men && rand(s) < .06 * b.men) { b.men--; feel(s, -6); note(s, 'One of your informants has stopped answering.', 0, 'bad'); }
  if (b.bent) { const e = envelope(s); s.dirty.loose = r2(s.dirty.loose + e); b.bent.made = r2(b.bent.made + e); ia(s, 3); note(s, 'An envelope from Nico, under the mat.', e, 'dirty'); }
  if (s.saga && !s.admin?.safe && rand(s) < huntOdds(s)) s.saga.queue.push(b.bent ? 'fk:hunt' : 'fk:ia');
}
/** The years between chapters close whatever was open, and carry you up. */
/** New rock, new names on the board. A case you have open stays open. */
export const bureauDeal = (s) => { deal(s); offer(s); };
export function bureauLand(s) { const b = s.bureau; if (!b) return; b.on = null; b.table = null; b.cell = null; b.did = {}; b.jobbed = b.bentDay = 0; b.xp += 5; b.ia = Math.round(b.ia / 2); deal(s); offer(s); }
export const talk = (s, d) => odds(s, 'charm', d);
