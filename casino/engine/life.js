// The life sim: a plain JSON state plus functions that change it. No DOM, no Math.random.
import { noRoom, bunkMonday, stockUp, roomsDay } from './bunker.js';
import { rakebackMonday } from './casino.js';
import { mod, add, drift, newSkill, learn } from './self.js';
import { newPeople, peopleMonday, sway } from './people.js';
import { newCareer, wageOf, clocked, firing, payBonus, shiftsAWeek } from './career.js';
import { taleMorning } from './story.js';
import { racketMonday } from './racket.js';
import { abroadMonday, newAbroad } from './abroad.js';
import { newFolk, hand, folkEvening, folkMorning, folkMonday } from './folk.js';
import { newFence } from './fence.js';
import { newBay, bayMonday } from './harbour.js';
import { newHill } from './capital.js';
import { heatX, cool, crewMonday } from './score.js';
import { opYears, fugitiveMonday } from './law.js';
import { AGENT } from './jobs.js';
import { settleIn } from './bureau.js';
import { newMarket, marketMonday, shortsValue, mend } from './market.js';
import { worth, rentMonday, priceNow } from './estate.js';
import { kinMonday, flesh } from './kin.js';
import * as C from './config.js';
import { taxShare, incomeBoost, familyNight, mingle, dateCost } from './family.js';
import { pageMonday, fineWeek } from './page.js';
import { caught, tell, stressNight, sharkMonday, liquidate, ruin } from './fate.js';
import { newTrade, shutDown, flow, topDay, cut, hands, shielded, cover, extraRisk, fineFor, arrest, strip } from './trade.js';
import { newBox, hunted, trainerNight, fightDay } from './box.js';
import { newTurf, turfNight } from './turf.js';
import { checkPolitics, politicsMonday } from './politics.js';
import { worldMonday } from './world.js';
import { eraMonday } from './era.js';
import { homeOf, sagaMonday, sagaMorning, upgradeSaga } from './saga.js';
import { pawnNight } from './shops.js';
import { stuffNight, filmBonus } from './goods.js';
import { already } from './apps.js';
import { DAY, on as clockOn, lateBy, missedWork, workday, tally, pass, light, canBed } from './clock.js';
import { firmValue, dealValue, empireMonday, upkeep, level, perks } from './empire.js';

export const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const BIG = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']];
/** Exact dollars up to ten million, then three or four figures: $12.5M, $3.42B. */
export const usd = (x) => Math.abs(x) >= 1e7 ? (x < 0 ? '-$' : '$') + BIG.filter(([n]) => Math.abs(x) >= n).map(([n, u]) => (Math.floor(Math.abs(x) / n * 100 + 1e-8) / 100).toLocaleString('en-US') + u)[0] : (x < 0 ? '-$' : '$') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (x) => +(x * 100).toFixed(1) + '%';

/** Seeded generator (mulberry32). Its position is saved in the state. */
export function rand(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Everything added since the first saves. New lives and old ones both start from here. */
const newBits = () => ({ tonight: null, id: '', arch: null, traits: [], skill: newSkill(), aim: null, aims: [], aimed: 0, people: newPeople(), career: newCareer(), tale: null, spot: null, later: [], told: {}, flags: {}, lead: 0, shade: 0, rush: 0, heist: null, cool: 0, ahead: null, rackets: {}, lines: [], agent: false, kids: [], cheat: false, known: {}, charge: null, probation: 0, heat2: 0, cop: false, hits: 0, hitDay: 0, fear: 0, men: [], jail: null, fugitive: false, times: 0, escapes: 0, scored: 0, legacy: 0, land: { index: 1, was: 1, lot: null }, saga: null, fork: null, bureau: null, city: null, bunk: null });
export function newLife(seed, who = {}) {
  const s = {
    v: 2, seed: seed >>> 0, rng: seed | 0, day: 1, who, clean: 0, roll: 0, quit: false, earned: 0,
    mood: C.MOOD.start, apps: [], sport: null, high: { n: 0, w: 0, card: false }, pet: null, evening: false, hours: 0, did: [], weekly: {}, event: null, seen: [],
    done: {}, dirty: { drug: 0, gun: 0, loose: 0 }, ops: { drug: null, gun: null }, trade: newTrade(), turf: newTurf(), jailed: [], raid: null, pot: newPot(), era: null, crown: false, heat: { drug: 0, gun: 0 }, court: 0,
    home: 0, stuff: [], paidWeek: 0, owed: 0, strikes: 0, over: false,
    things: [], buzz: 0, firms: {}, biz: {}, bizq: null, credit: 0, offer: null, deals: [], mark: 0, props: [], nextId: 1, market: null, partner: null, kid: null, into: null, meet: null, metDay: 0, walked: 0, social: 1, stress: 0, shark: null, sharkOffer: 0, alert: null, gen: 1, line: [], page: newPage(), box: newBox(), fines: null, record: 0, past: false, pol: null, matter: null, office: false, world: null, table: 0, casino: { inside: false, chips: 0, bj: null, war: null },
    stats: { shifts: 0, perfect: 0, best: 0 }, log: [], quiet: false, where: null, abroad: newAbroad(), fence: newFence(), bay: newBay(), hill: newHill(), stash: { drug: 0, gun: 0 }, folk: newFolk(), ...newBits(),
  };
  s.roll = Math.floor(rand(s) * 37);
  s.clean = s.roll ? C.START.employed : C.START.unemployed;
  note(s, s.roll ? `First day as ${/^[AEIOU]/.test(job(s).title) ? 'an' : 'a'} ${job(s).title.toLowerCase()}. ${usd(s.clean)} in the bank.` : `No job, ${usd(s.clean)} in the bank, and a plan forming.`);
  return s;
}
export function note(s, text, amount = 0, kind = '') {
  if (s.quiet) return;
  s.log.push({ day: s.day, text: typeof text === 'function' ? text() : text, amount: r2(amount), kind });
  if (s.log.length > 400) s.log.splice(0, s.log.length - 400);
}

const newPage = () => ({ followers: 0, last: 0, deal: 0, posts: [] });

// ---- reading the state
export const weekday = (s) => (s.day - 1) % 7; // day 1 is a Monday
export const week = (s) => Math.floor((s.day - 1) / 7) + 1;
export const job = (s) => (s.bureau ? AGENT : s.roll && !s.quit ? C.JOBS[s.roll - 1] : null);
export const dirtyTotal = (s) => r2(s.dirty.drug + s.dirty.gun + s.dirty.loose);
export const debt = (s) => r2(s.props.reduce((t, p) => t + p.loan, 0));
export const propValue = (s) => r2(s.props.reduce((t, p) => t + worth(p), 0));
export const stockValue = (s) => (s.market ? r2(Object.entries(s.market.pos).reduce((t, [k, p]) => t + p.shares * s.market.price[k], shortsValue(s))) : 0);
export const netWorth = (s) => r2(s.clean + (s.bay?.hid.clean || 0) + s.casino.chips + propValue(s) + homeOf(s).down + stockValue(s) + firmValue(s) + thingValue(s) + dealValue(s) - s.credit - debt(s) - s.owed - (s.shark?.owe || 0) - s.sharkOffer - (s.saga?.owe?.amount || 0));
const thingValue = (s) => s.things.reduce((t, id) => t + C.THINGS[id].cost * C.RESALE.thing, 0);
export const loanRate = (s) => perks(s).loan;
export const maxLoan = (p) => Math.floor(worth(p) * C.LOAN.ltv);
export const taxRate = (gross) => C.TAX.find(([top]) => gross <= top)[1];
/** What the police already think of you, on anything illegal. */
export const bustOf = (s) => (s.admin?.safe ? 0 : 1) * heatX(s) * mod(s, 'bust') * (s.shade ? .5 : 1) * (s.bay?.gear.includes('scanner') ? .88 : 1) * (hand(s, 'guard') ? .6 + hand(s, 'guard') / 2 : 1);
/** Monday's raid. Where stock is kept, near-empty shelves are hardly worth the trip and a week's worth is worth all of it. */
export const bustChance = (s, slot) => (C.OPS[s.ops[slot].tier].bust + s.heat[slot] * C.SLOPPY.heat + extraRisk(s, slot)) * cover(s) * bustOf(s) * (clockOn(s) ? .25 + .75 * Math.min(1, (s.stash?.[slot] || 0) / (7 * flow(s, slot) * stockUp(s))) : 1);

/** What still has to be done before bed: any of 'job', 'drug', 'gun'. */
export function tasks(s) {
  if ((s.quit && !s.bureau) || s.jail) return []; // free: no shifts, and a crew makes the runs
  const t = [];
  if (job(s) && weekday(s) < 5 && !(s.career?.track === 'own' && weekday(s) === 2) && !s.done.job && !missedWork(s)) t.push('job');
  for (const slot of ['drug', 'gun']) if (s.ops[slot] && !s.done[slot] && hands(s, slot) === null) t.push(slot);
  return t;
}
/** Where stock is kept, a day's work is making it. Moving it is a sale. */
const MAKE = Object.fromEntries(Object.entries(C.OPS).map(([k, o]) => { const l = o.play.filter((g) => !['route', 'drive'].includes(g[0])); return [k, l.length > 1 ? l : [...l, ['weigh', 'weed']]]; }));
/** Today's game for a task, as [game, theme]. */
export const gameFor = (s, task) => { const list = task === 'job' ? job(s).play : clockOn(s) ? MAKE[s.ops[task].tier] : C.OPS[s.ops[task].tier].play; return list[(s.day - 1) % list.length]; };

/** This week's bills, itemised. Tax is taken from wages on payday, not here. */
export function bills(s) {
  const roll = s.quit || !s.roll ? 1 : s.roll, gross = C.JOBS[roll - 1].gross; // out of work, you live as cheaply as the lowest job
  const base = gross * (1 - taxRate(gross)) - C.BILLS.left(roll, gross * (1 - taxRate(gross)));
  const home = homeOf(s), degree = roll === 23 || (roll >= 26 && roll !== 29);
  const parts = [[s.home ? 'Mortgage and upkeep' : roll < 10 ? 'Rent, shared flat' : 'Rent', .46], ['Groceries', .16], [roll < 10 ? 'Bus pass' : 'Car and fuel', .14], ['Power and water', .08], ['Phone and internet', .05], [degree ? 'Student loan' : 'Health insurance', .11]];
  const out = parts.map(([name, share]) => ({ name, amount: Math.round(base * share * mod(s, 'bills')) }));
  out[0].amount += home.extra;
  if (s.things.length) out.push({ name: 'Garage, insurance, staff', amount: upkeep(s) });
  if (s.pet) out.push({ name: s.pet === 'cat' ? 'Cat food' : 'Dog food', amount: C.PET_COST });
  if (s.court) out.push({ name: 'Court fine', amount: s.court });
  if (s.fines) out.push({ name: `Viral post fine, ${s.fines.weeks} ${s.fines.weeks > 1 ? 'weeks' : 'week'} left`, amount: s.fines.amount });
  if (s.owed) out.push({ name: 'Past due, with late fee', amount: s.owed });
  return out;
}
export const billsTotal = (s) => (s.office || s.jail || s.paidWeek >= week(s) ? 0 : r2(bills(s).reduce((t, b) => t + b.amount, 0)));
export const billsNight = (s) => weekday(s) === 6 && billsTotal(s) > 0;

export const fail = (msg) => { throw new Error(msg); };
export const need = (s, amount) => { if (!(amount > 0)) fail('Enter an amount above zero.'); if (amount > s.clean) fail(`That needs ${usd(amount)} in clean cash.`); };
/** Why nothing crooked is open to you, or ''. */
export const barred = (s) => (s.office ? 'Not in this job.' : s.bureau ? 'Not with a badge.' : '');
export const away = (s) => { if (s.over) fail('This life is over.'); if (s.casino.inside) fail('Leave the casino first.'); if (s.jail) fail('Not from in here.'); if (s.charge) fail('You are due in court.'); };
export const feel = (s, d) => { s.mood = Math.max(0, Math.min(100, s.mood + d)); };

// ---- money that is owed to you
/** Wages come on Friday. Everything else you earn waits for Monday: crime by where it came from, and what is already clean. */
export const newPot = () => ({ drug: 0, gun: 0, loose: 0, clean: 0 });
export const owe = (s, k, x) => { s.pot[k] = r2(s.pot[k] + x); };
export const owedDirty = (s) => r2(s.pot.drug + s.pot.gun + s.pot.loose);
/** What a bust or a raid can still reach of one trade: this week's takings and any of it you are holding. Takes the lot. */
export const atRisk = (s, slot) => r2(s.dirty[slot] + s.pot[slot] + (s.stash?.[slot] || 0));
export function seize(s, slot) { const x = atRisk(s, slot); s.dirty[slot] = s.pot[slot] = 0; if (s.stash) s.stash[slot] = 0; return x; }
/** A day of an operation, done this well: onto the shelf, or owed for Monday in a life without one. Returns what it is worth. */
function produce(s, slot, score) { const x = r2(topDay(s, slot) * quality(score) * (clockOn(s) ? 1 : 1 - cut(s))); if (clockOn(s)) s.stash[slot] = r2(s.stash[slot] + x); else owe(s, slot, x); return x; }
/** Monday: whatever the police did not get is in your hands. */
export function settlePot(s) {
  const d = owedDirty(s), c = s.pot.clean; for (const k of ['drug', 'gun', 'loose']) s.dirty[k] = r2(s.dirty[k] + s.pot[k]); s.clean = r2(s.clean + c); s.pot = newPot();
  if (d) note(s, 'Last week’s side of the business paid out.', d, 'dirty'); if (c) note(s, 'Everybody else who owed you paid up.', c, 'good');
}

// ---- work
export const quality = (score) => C.PAY.floor + (1 - C.PAY.floor) * Math.max(0, Math.min(1, score));
export function work(s, score) {
  away(s);
  if (!tasks(s).includes('job')) fail('No shift to work.');
  const j = job(s), perfect = score >= C.PAY.perfect;
  const m = s.mood >= C.MOOD.high ? 1 + C.MOOD.bonus : s.mood < C.MOOD.low ? 1 - C.MOOD.penalty : 1;
  const late = lateBy(s), pay = r2(wageOf(s) / shiftsAWeek(s) * quality(score) * m * (perfect ? 1 + C.PAY.tip : 1) * (1 - late)); if (late > .02) sway(s, 'boss', -2);
  s.earned = r2(s.earned + pay); s.done.job = true; s.stats.shifts++; workday(s);
  if (perfect) s.stats.perfect++;
  feel(s, perfect ? 4 : score < 0.4 ? -5 : 1);
  note(s, perfect ? 'A perfect shift, tip included. Paid on Friday.' : score < 0.4 ? 'A rough shift. Paid on Friday.' : 'Shift done. Paid on Friday.', pay, 'soon');
  clocked(s, score); if (weekday(s) === 4) { payBonus(s); payday(s); }
  return pay;
}
export function payday(s) {
  if (!s.earned) return;
  const gross = r2(s.earned * incomeBoost(s)), tax = r2(gross * taxRate(s.earned) * taxShare(s)), net = r2(gross - tax);
  s.clean = r2(s.clean + net); s.earned = 0;
  note(s, () => `Payday. ${usd(tax)} went to tax.`, net, 'good');
}
export function runOp(s, slot, score) {
  away(s);
  if (!tasks(s).includes(slot)) fail('Nothing to run.');
  const o = C.OPS[s.ops[slot].tier], pay = produce(s, slot, score); s.done[slot] = true; pass(s, 60);
  const sloppy = score < C.SLOPPY.below; if (sloppy) s.heat[slot]++;
  if (sloppy) feel(s, -1); learn(s, 'nerve', .05);
  note(s, `${o.name} run ${sloppy ? 'went badly. People noticed.' : 'done.'} ${clockOn(s) ? `${usd(pay)} more on the shelf.` : 'Paid on Monday.'}`, clockOn(s) ? 0 : pay, 'dirty');
  return pay;
}
export const canQuit = (s) => !s.quit && !s.bureau && s.clean >= C.FREEDOM.cash;
export function quitJob(s) {
  away(s);
  if (s.bureau) fail('Hand in the badge first.'); if (s.quit) fail('You are already free.');
  if (!canQuit(s)) fail(`You need ${usd(C.FREEDOM.cash)} clean in the bank first.`);
  const j = job(s); payday(s); s.quit = true; s.legacy = s.roll ? s.career.rank : 0; feel(s, 25); newMarket(s);
  note(s, `${j ? `Walked out on the ${j.title.toLowerCase()} job for good.` : 'No boss, and now no need of one.'} The market is open and the days are yours.`, 0, 'stock');
}

/** Move to a better or cheaper home. The current one's down payment goes towards it. */
export function moveHome(s, to) {
  away(s);
  const from = C.HOMES[s.home], h = C.HOMES[to] || fail('No such home.'); if (to === s.home) fail('You already live there.');
  const cost = h.down - from.down; if (cost > 0) need(s, cost);
  s.clean = r2(s.clean - cost); feel(s, to > s.home ? 20 : -15); s.home = to;
  note(s, `Moved to ${h.area}. ${h.line}`, -cost, 'home');
}

export function startOp(s, tier) {
  away(s);
  const o = C.OPS[tier]; if (barred(s)) fail(barred(s)); { const no = noRoom(s, o.slot === 'gun' ? 'arms' : 'lab'); if (no) fail(no); }
  if (s.ops[o.slot]?.tier === tier) fail('You already run that one.');
  need(s, o.cost);
  const kept = s.stash[o.slot]; s.stash[o.slot] = 0; if (s.ops[o.slot]) abandonOp(s, o.slot); s.stash[o.slot] = kept; // the shelf stays when the product changes
  s.clean = r2(s.clean - o.cost); s.ops[o.slot] = { tier, start: s.day }; s.heat[o.slot] = 0; s.done[o.slot] = false;
  note(s, `Set up ${o.name}.`, -o.cost, 'crime');
}
export function abandonOp(s, slot) {
  away(s);
  const op = s.ops[slot] || fail('Nothing to abandon.');
  s.dirty.loose = r2(s.dirty.loose + s.dirty[slot] + s.stash[slot] * .5); s.stash[slot] = 0; owe(s, 'loose', s.pot[slot]); s.dirty[slot] = s.pot[slot] = 0; s.ops[slot] = null; s.heat[slot] = 0;
  note(s, `Walked away from ${C.OPS[op.tier].name}.`, 0, 'crime');
}

// ---- home life
export const eveningCost = (s, e) => (e.cost === 'date' ? dateCost(s) : e.cost);
/** A walk in your free time: a little mood once a day, and a chance of meeting someone. */
export function stroll(s) { away(s); if (tasks(s).length || s.walked === s.day) return null; s.walked = s.day; feel(s, 3); return mingle(s, 'stroll'); }
export const hoursMax = (s) => C.EVENING_HOURS + add(s, 'hours');
export const hoursLeft = (s) => Math.min(hoursMax(s) - s.hours, clockOn(s) ? Math.max(0, Math.floor((DAY.end - s.clock) / 60)) : 99);
export const spend = (s, n) => { s.hours += n; s.evening = s.hours >= hoursMax(s); pass(s, n * 60); };
export function evening(s, id) {
  away(s);
  const e = C.EVENINGS[id];
  if (!e) fail('No such evening.'); if (s.evening) fail('The evening is over.');
  if (s.did.includes(id)) fail('You already did that tonight.');
  if (!e.hours && !canBed(s)) fail('It is too early to call it a day.');
  if (e.hours > hoursLeft(s)) fail(`That takes ${e.hours} hours, and you have ${hoursLeft(s)}.`);
  if (e.pet && !s.pet) fail('You have no pet.');
  if (e.partner && !s.partner) fail('You are not seeing anyone.');
  if (e.kid && !s.kid) fail('You have no child.');
  if (s.home < (e.home || 0)) fail('You need a better home for that.');
  if (e.weekend && weekday(s) < 5) fail('That needs a weekend.');
  if (e.weekly && s.weekly[id] === week(s)) fail('Once a week is enough for that.');
  const cost = eveningCost(s, e); if (cost) need(s, cost);
  s.clean = r2(s.clean - cost); spend(s, e.hours || hoursLeft(s)); s.did.push(id); if (e.weekly) s.weekly[id] = week(s);
  if (e.social) s.social = s.day; if (e.bond && s.partner) s.partner.bond = Math.min(100, s.partner.bond + e.bond); if (e.stress) s.stress = Math.max(0, s.stress - e.stress);
  feel(s, e.mood + (id === 'film' ? filmBonus(s) : 0)); note(s, e.line, -cost, 'home'); if (id === 'out' || id === 'gym') mingle(s, id); if (id === 'read') learn(s, 'brains', .12); if (id === 'out' || id === 'cards') learn(s, 'charm', .1);
}
export function answer(s, side) {
  const e = C.EVENTS[s.event] || fail('Nothing to answer.'), [label, cash, mood, extra] = e[side];
  if (side === 'a' && -cash > s.clean) fail(`You don't have ${usd(-cash)}.`);
  s.clean = Math.max(0, r2(s.clean + cash)); // b is always possible, so being broke never blocks the day
 feel(s, mood); if (extra?.pet) s.pet = extra.pet; if (extra?.buzz) s.buzz = Math.min(C.BUZZ.max, r2(s.buzz + extra.buzz)); if (extra?.bond && s.partner) s.partner.bond = Math.max(1, Math.min(100, s.partner.bond + extra.bond));
  note(s, `${label}.`, cash, 'home'); s.event = null;
}

// ---- bills, due Sunday night
export function payBills(s) {
  away(s);
  const due = billsTotal(s) || fail('Nothing is due.'); need(s, due);
  s.clean = r2(s.clean - due); s.paidWeek = week(s); s.owed = 0; s.court = 0; s.strikes = 0; fineWeek(s);
  note(s, `Bills paid for week ${week(s)}.`, -due, 'bill');
}
export function payPart(s) {
  away(s);
  const due = billsTotal(s) || fail('Nothing is due.');
  if (s.clean >= due) return payBills(s);
  const paid = s.clean, rest = r2((due - paid) * (1 + C.BILLS.lateFee));
  s.clean = 0; s.paidWeek = week(s); s.owed = rest; s.court = 0; s.strikes++; fineWeek(s); feel(s, -15);
  if (s.strikes >= C.BILLS.strikes) { // third week: everything goes, then the shark
    note(s, 'Third week behind on the bills. Whatever you own is being sold.', -paid, 'bad'); liquidate(s, s.owed);
    const pay = Math.min(s.clean, s.owed), left = r2(s.owed - pay); s.clean = r2(s.clean - pay); s.owed = 0; s.strikes = 0; if (left) ruin(s, left);
  }
  else note(s, () => `Short on bills. ${usd(rest)} rolls into next week. Notice ${s.strikes} of ${C.BILLS.strikes}.`, -paid, 'bad');
}

// ---- property and stocks
export function buyProp(s, type) {
  away(s);
  const p = C.PROPS[type], cost = priceNow(s, type); if (p.land && s.where !== p.land) fail(`You have to be in ${C.LANDS[p.land].name} to sign for it.`); need(s, cost);
  s.clean = r2(s.clean - cost); s.props.push({ id: s.nextId++, type, loan: 0, broken: false, mkt: s.land.index }); feel(s, 8);
  note(s, `Bought a place to let: ${p.name.toLowerCase()}.`, -cost, 'asset');
}
const findProp = (s, id) => s.props.find((p) => p.id === id) || fail('You do not own that.');
export function sellProp(s, id) {
  away(s);
  const p = findProp(s, id), d = C.PROPS[p.type], net = r2(worth(p) - p.loan - (p.broken ? d.repair : 0));
  s.clean = r2(s.clean + net); s.props = s.props.filter((x) => x !== p);
  note(s, `Sold the ${d.name.toLowerCase()}${p.loan ? ', loan cleared' : ''}${p.broken ? ', repair deducted' : ''}.`, net, 'asset');
}
export function repair(s, id) {
  away(s);
  const p = findProp(s, id), d = C.PROPS[p.type]; if (!p.broken) fail('Nothing is broken.'); need(s, d.repair);
  s.clean = r2(s.clean - d.repair); p.broken = false; note(s, `Fixed the ${d.name.toLowerCase()}.`, -d.repair, 'asset');
}
export function borrow(s, id, amount) {
  away(s);
  const p = findProp(s, id); amount = r2(amount);
  if (!(amount > 0)) fail('Enter an amount above zero.');
  if (r2(p.loan + amount) > maxLoan(p)) fail(`The most it can carry is ${usd(maxLoan(p))}.`);
  p.loan = r2(p.loan + amount); s.clean = r2(s.clean + amount); note(s, `Borrowed against the ${C.PROPS[p.type].name.toLowerCase()}.`, amount, 'loan');
}
export function repay(s, id, amount) {
  away(s);
  const p = findProp(s, id); amount = r2(Math.min(amount, p.loan)); need(s, amount);
  p.loan = r2(p.loan - amount); s.clean = r2(s.clean - amount); note(s, `Paid down the ${C.PROPS[p.type].name.toLowerCase()} loan.`, -amount, 'loan');
}
const market = (s) => s.market || fail(`The market opens once you quit, with ${usd(C.FREEDOM.cash)} in the bank.`);
export function buyStock(s, k, amount) {
  away(s);
  const m = market(s); amount = r2(amount); need(s, amount);
  const pos = m.pos[k] ||= { shares: 0, cost: 0 };
  pos.shares += amount / m.price[k]; pos.cost = r2(pos.cost + amount); s.clean = r2(s.clean - amount);
  note(s, `Bought ${k} at ${usd(m.price[k])}.`, -amount, 'stock');
}
export function sellStock(s, k, amount) {
  away(s);
  const m = market(s), pos = m.pos[k] || fail('You hold none of that.'), value = r2(pos.shares * m.price[k]); amount = r2(Math.min(amount, value));
  if (!(amount > 0)) fail('Enter an amount above zero.');
  const part = amount / value;
  if (amount === value) delete m.pos[k]; else { pos.shares *= 1 - part; pos.cost = r2(pos.cost * (1 - part)); }
  s.clean = r2(s.clean + amount); note(s, `Sold ${k} at ${usd(m.price[k])}.`, amount, 'stock');
}

// ---- time
export function sleep(s) {
  away(s);
  if (tasks(s).length && !clockOn(s)) fail('There is still work to do today.'); if (!canBed(s)) fail('You are wide awake. Bed is for after 6, or once your free hours are gone.');
  if (s.event || s.tale) fail('Something is waiting for an answer.');
  if (s.sharkOffer) fail('Someone is waiting for your answer.');
  if (s.offer) fail('There is an offer to answer.');
  if (s.matter) fail('Something is on your desk.'); if (s.jailed.length) fail('One of your runners is in a cell.'); if (s.raid) fail('There are people at the gate.'); if (s.box.card) fail('There is a contract to answer.'); if (hunted(s)) fail('Someone is at the door.');
  if (billsNight(s)) fail('The bills are due tonight.'); if (s.saga?.queue.length || s.saga?.jump) fail('Somebody is waiting for you.');
  for (const slot of ['drug', 'gun']) if (s.ops[slot] && !s.done[slot] && (s.quit || hands(s, slot) !== null)) {
    const o = C.OPS[s.ops[slot].tier], pay = produce(s, slot, Math.max(s.quit ? C.FREEDOM.crew : 0, hands(s, slot) || 0)); note(s, `Your people ${clockOn(s) ? `made ${usd(pay)} of` : 'handled the'} ${o.name.toLowerCase()}.`, clockOn(s) ? 0 : pay, 'dirty');
  }
  for (const slot of ['drug', 'gun']) { const x = clockOn(s) ? roomsDay(s, slot) : 0; if (x) { s.stash[slot] = r2(s.stash[slot] + x); note(s, `The rooms downstairs made ${usd(x)} of stock.`, 0, 'dirty'); } }
  if (clockOn(s)) { const due = tasks(s), slack = missedWork(s) && job(s) && weekday(s) < 5 && !s.done.job && !(s.career?.track === 'own' && weekday(s) === 2); if (light(s) !== 'day' && s.clock < DAY.danger) feel(s, 2); tally(s, slack ? [...due, 'job'] : due); }
  if (s.clock != null) s.clock = DAY.wake;
  folkEvening(s); trainerNight(s); cool(s); s.meet = null; s.day++; s.done = {}; s.evening = false; s.hours = 0; s.did = []; feel(s, C.HOMES[s.home].mood - drift(s));
  s.stats.best = Math.max(s.stats.best, netWorth(s)); checkPolitics(s);
  if (weekday(s) === 0) monday(s);
  if (!s.over && !s.jail && !s.charge) folkMorning(s); if (!s.over) { familyNight(s); stressNight(s); turfNight(s); }
  if (s.over || s.jail) return; fightDay(s); pawnNight(s); stuffNight(s); { const t = firing(s); if (t) tell(s, { kind: 'say', title: 'Fired', text: `Marge put your things in a box herself. You are not a ${t} any more.`, more: 'Look for work from the Work screen, any evening.' }); }
  if (s.office ? weekday(s) === 5 && rand(s) < 0.3 : (weekday(s) === 2 || weekday(s) === 5) && rand(s) < 0.4) {
    const ids = Object.keys(C.EVENTS).filter((k) => { const e = C.EVENTS[k]; return !(e.once && s.seen.includes(k)) && !(e.noPet && s.pet) && !(e.partner && !s.partner) && level(s) >= (e.min || 0) && level(s) <= (e.max ?? 99) && s.seen.at(-1) !== k; });
    s.event = ids[Math.floor(rand(s) * ids.length)] || null; if (s.event) s.seen.push(s.event); if (s.seen.length > 40) s.seen = [...new Set(s.seen)];
  }
  sagaMorning(s);
  if (!s.hasty) taleMorning(s); else { s.tale = null; s.spot = null; } // tests set hasty to keep stories out of the way
}
/** The next net worth milestone reached, if any, as its name. Call after money moves; each is reported once. */
export function milestone(s) { let hit = null; const n = netWorth(s); while (C.MARKS[s.mark] && n >= C.MARKS[s.mark][0]) hit = C.MARKS[s.mark++]; if (hit) note(s, `Worth ${usd(hit[0])}. ${hit[1]}.`, 0, 'good'); return hit; }
/** Brings a saved life from an older version up to date. */
export function upgrade(s) {
  upgradeSaga(s); settleIn(s); s.city ??= null; s.bunk ??= null;
  s.record ??= s.log.filter((l) => /^Busted\.|the police saw it/.test(l.text)).length; // older saves kept no count, so read it from the feed
  for (const [k, v] of Object.entries({ where: null, abroad: newAbroad(), fence: newFence(), bay: newBay(), hill: newHill(), stash: { drug: 0, gun: 0 }, folk: newFolk(), home: 0, stuff: [], things: [], buzz: 0, firms: {}, biz: {}, bizq: null, credit: 0, offer: null, deals: [], mark: 0, partner: null, kid: null, into: null, meet: null, metDay: 0, walked: 0, social: s.day, stress: 0, shark: null, sharkOffer: 0, alert: null, gen: 1, line: [], page: newPage(), box: newBox(), fines: null, hours: s.evening ? C.EVENING_HOURS : 0, did: [], weekly: {}, past: false, pol: null, matter: null, office: false, world: null, table: 0, trade: newTrade(), turf: newTurf(), jailed: [], raid: null, pot: newPot(), era: null, crown: !!s.world?.won, ...newBits() })) s[k] ??= v; s.id ||= `${s.day}-${s.rng}`; s.trade = { ...newTrade(), ...s.trade }; s.apps ??= already(s); s.high ??= { n: 0, w: 0, card: false }; if (s.box.camp) s.box.trainer = true; delete s.box.camp; for (const [k, v] of Object.entries(newBox())) s.box[k] ??= v; if (s.office && (s.ops.drug || s.ops.gun)) shutDown(s); mend(s); flesh(s); return s; }
function monday(s) {
  rakebackMonday(s); sagaMonday(s);
  eraMonday(s); if (s.over) return; worldMonday(s); politicsMonday(s); pageMonday(s); empireMonday(s); bunkMonday(s); sharkMonday(s); if (s.over) return;
  for (const slot of ['drug', 'gun']) {
    const op = s.ops[slot]; if (!op) continue;
    const o = C.OPS[op.tier], chance = bustChance(s, slot), hit = rand(s) < chance;
    if (hit && shielded(s)) {
      note(s, () => `The police took one of your runners, and ${clockOn(s) ? `all the ${o.name.toLowerCase()} on the shelf` : `this week's ${o.name.toLowerCase()} money`}.`, -atRisk(s, slot), 'bad');
      arrest(s, slot); feel(s, -4);
    } else if (hit) {
      const fine = fineFor(s, slot);
      note(s, () => `Busted. The ${o.name.toLowerCase()} ${clockOn(s) ? 'stock and money are' : 'money is'} gone and a ${usd(fine)} fine lands on Sunday's bills.`, -atRisk(s, slot), 'bad');
      const years = opYears(s, slot); tell(s, { kind: 'caught', op: o.name, lost: seize(s, slot), fine, gone: strip(s) }); s.court += fine; caught(s, `Running ${o.name.toLowerCase()}`, years);
    } else note(s, () => `The police passed over your ${o.name.toLowerCase()} this week. The odds were ${pct(chance)}.`);
    s.heat[slot] = 0;
  }
  for (const p of [...s.props]) {
    const d = C.PROPS[p.type], due = r2(p.loan * loanRate(s));
    if (!due) continue;
    if (s.clean >= due) { s.clean = r2(s.clean - due); note(s, `Interest on the ${d.name.toLowerCase()} loan.`, -due, 'loan'); }
    else { s.props = s.props.filter((x) => x !== p); feel(s, -15); note(s, `Missed the interest. The bank took the ${d.name.toLowerCase()}.`, 0, 'bad'); }
  }
  rentMonday(s); marketMonday(s); racketMonday(s); abroadMonday(s); bayMonday(s); settlePot(s); folkMonday(s); crewMonday(s); kinMonday(s); peopleMonday(s); fugitiveMonday(s); s.shade = 0; s.rush = 0; // favours run out on Monday, after its takings and raids are settled
}
