// The life sim: a plain JSON state plus functions that change it. No DOM, no Math.random.
import * as C from './config.js';

export const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
export const usd = (x) => (x < 0 ? '-$' : '$') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (x) => +(x * 100).toFixed(1) + '%';

/** Seeded generator (mulberry32). Its position is saved in the state, so a life replays exactly from its seed. */
export function rand(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const wageFor = (roll) => (roll === 0 ? 0 : r2(C.WAGE_MIN + (roll - 1) * (C.WAGE_MAX - C.WAGE_MIN) / 35));

export function newLife(seed) {
  const s = {
    v: 1, seed: seed >>> 0, rng: seed | 0, day: 1, clean: 0,
    job: null, quit: false,
    dirty: { drug: 0, gun: 0, loose: 0 }, // tracked per operation because a bust wipes only that operation's money
    ops: { drug: null, gun: null },
    fine: null, fineDays: 0,
    gate: { from: 1, paid: 0 }, over: false, // `from`: the free week; `paid`: last week whose cut is settled
    props: [], nextId: 1,
    market: null,
    casino: { inside: false, chips: 0, bj: null, war: null },
    log: [], quiet: false,
  };
  const roll = Math.floor(rand(s) * 37);
  s.job = { roll, title: roll ? C.JOBS[roll - 1] : 'Unemployed', wage: wageFor(roll) };
  if (roll === 0) s.clean = C.UNEMPLOYED_CASH;
  note(s, 0, roll ? `Job roll: ${roll}. ${s.job.title}, ${usd(s.job.wage)} a day.` : `Job roll: 0. Unemployed, with ${usd(s.clean)} to your name.`);
  return s;
}

export function note(s, step, text, amount = 0, kind = '') {
  if (s.quiet) return;
  s.log.push({ day: s.day, step, text: typeof text === 'function' ? text() : text, amount: r2(amount), kind });
  if (s.log.length > 1500) s.log.splice(0, s.log.length - 1500);
}

// ---- reading the state
export const weekday = (s) => (s.day - 1) % 7; // day 1 is a Monday
export const week = (s) => Math.floor((s.day - 1) / 7) + 1;
export const wage = (s) => (s.quit ? 0 : s.job.wage);
export const dirtyTotal = (s) => r2(s.dirty.drug + s.dirty.gun + s.dirty.loose);
export const debt = (s) => r2(s.props.reduce((t, p) => t + p.loan, 0));
export const propValue = (s) => s.props.reduce((t, p) => t + C.PROPS[p.type].price, 0);
export const stockValue = (s) => (s.market ? r2(Object.entries(s.market.pos).reduce((t, [k, p]) => t + p.shares * s.market.price[k], 0)) : 0);
export const netWorth = (s) => r2(s.clean + s.casino.chips + propValue(s) + stockValue(s) - debt(s)); // dirty money not counted
export const maxLoan = (p) => C.PROPS[p.type].price * C.LOAN.ltv;
export const opReady = (s, op) => s.day >= op.start + C.OPS[op.tier].delay;

const gateBase = (s) => (s.job.wage || C.WAGE_MIN) * 7 - C.APARTMENT_PER_DAY * 7; // unemployed pay like the lowest job
export const gateShare = (s, w = week(s)) => (w <= s.gate.from ? 0 : Math.min(C.GATE.cap, C.GATE.first + C.GATE.step * (w - s.gate.from - 1)));
export const gatePrice = (s, w = week(s)) => Math.round(gateBase(s) * gateShare(s, w));
export const gateOwed = (s) => (s.gate.paid >= week(s) ? 0 : gatePrice(s));
export const atGate = (s) => weekday(s) === 6 && gateOwed(s) > 0;
/** Everything that could still be turned into the cut, dirty cash included since it can be gambled. */
export const canRaise = (s) => r2(s.clean + s.casino.chips + dirtyTotal(s) + stockValue(s) + propValue(s) - debt(s));

const fail = (msg) => { throw new Error(msg); };
const need = (s, amount) => { if (!(amount > 0)) fail('Enter an amount above zero.'); if (amount > s.clean) fail(`That needs ${usd(amount)} in clean cash.`); };
const away = (s) => { if (s.over) fail('This life is over.'); if (s.casino.inside) fail('Leave the casino first.'); };

// ---- things the player can do on any day
export function startOp(s, tier) {
  away(s);
  const o = C.OPS[tier];
  if (s.ops[o.slot]?.tier === tier) fail('You already run that one.');
  need(s, o.cost);
  if (s.ops[o.slot]) abandonOp(s, o.slot);
  s.clean = r2(s.clean - o.cost);
  s.ops[o.slot] = { tier, start: s.day };
  note(s, 0, () => `Set up ${o.name}.`, -o.cost, 'crime');
  if (o.delay === 0) crimeIncome(s, o.slot);
}
export function abandonOp(s, slot) {
  away(s);
  const op = s.ops[slot] || fail('Nothing to abandon.');
  // Cash already earned stays yours and stays dirty, but no operation is left for a bust to hit it through.
  s.dirty.loose = r2(s.dirty.loose + s.dirty[slot]); s.dirty[slot] = 0;
  s.ops[slot] = null;
  note(s, 0, () => `Walked away from ${C.OPS[op.tier].name}. No refund.`, 0, 'crime');
}
function crimeIncome(s, slot) {
  const op = s.ops[slot];
  if (!op || !opReady(s, op)) return;
  const o = C.OPS[op.tier];
  s.dirty[slot] = r2(s.dirty[slot] + o.daily);
  note(s, 0, () => `${o.name} brought in dirty cash.`, o.daily, 'dirty');
}
export function payGate(s) {
  away(s);
  const due = gateOwed(s);
  if (!due) fail('Nothing is owed this week.');
  need(s, due);
  s.clean = r2(s.clean - due); s.gate.paid = week(s);
  note(s, 0, `Paid the Boss his cut for week ${week(s)}.`, -due, 'gate');
}
export function endLife(s) {
  away(s);
  s.over = true;
  note(s, 0, `Could not pay the Boss ${usd(gateOwed(s))}. This life ends in week ${week(s)}.`, 0, 'bad');
}
export function payFine(s) {
  away(s);
  if (!s.fine) fail('No fine to pay.');
  need(s, C.FINE.buyout);
  s.clean = r2(s.clean - C.FINE.buyout); s.fine = null;
  note(s, 0, 'Paid the fine in full. Income is back to normal from today.', -C.FINE.buyout, 'bad');
}
export function buyProp(s, type) {
  away(s);
  const p = C.PROPS[type]; need(s, p.price);
  s.clean = r2(s.clean - p.price);
  s.props.push({ id: s.nextId++, type, loan: 0 });
  note(s, 0, () => `Bought a ${p.name}.`, -p.price, 'asset');
}
const findProp = (s, id) => s.props.find((p) => p.id === id) || fail('You do not own that.');
export function sellProp(s, id) {
  away(s);
  const p = findProp(s, id), d = C.PROPS[p.type], net = r2(d.price - p.loan);
  s.clean = r2(s.clean + net);
  s.props = s.props.filter((x) => x !== p);
  note(s, 0, () => `Sold the ${d.name}${p.loan ? ` and cleared its ${usd(p.loan)} loan` : ''}.`, net, 'asset');
}
export function borrow(s, id, amount) {
  away(s);
  const p = findProp(s, id); amount = r2(amount);
  if (!(amount > 0)) fail('Enter an amount above zero.');
  if (r2(p.loan + amount) > maxLoan(p)) fail(`The most this ${C.PROPS[p.type].name} can carry is ${usd(maxLoan(p))}.`);
  p.loan = r2(p.loan + amount); s.clean = r2(s.clean + amount);
  note(s, 0, () => `Borrowed against the ${C.PROPS[p.type].name}.`, amount, 'loan');
}
export function repay(s, id, amount) {
  away(s);
  const p = findProp(s, id); amount = r2(Math.min(amount, p.loan)); need(s, amount);
  p.loan = r2(p.loan - amount); s.clean = r2(s.clean - amount);
  note(s, 0, () => `Paid down the ${C.PROPS[p.type].name} loan.`, -amount, 'loan');
}
export function quitJob(s) {
  away(s);
  if (s.quit) fail('You already quit.');
  if (!s.job.wage) fail('You have no job to quit.');
  s.quit = true;
  const price = {}; for (const k in C.STOCKS) price[k] = C.STOCKS[k].start;
  s.market = { price, last: {}, pos: {} };
  note(s, 0, () => `Quit as ${s.job.title}. No wage from here on. The stock market is open to you.`, 0, 'stock');
}
const market = (s) => s.market || fail('The market opens to you only once you quit your job.');
export function buyStock(s, k, amount) {
  away(s);
  const m = market(s); amount = r2(amount); need(s, amount);
  const pos = m.pos[k] ||= { shares: 0, cost: 0 };
  pos.shares += amount / m.price[k]; pos.cost = r2(pos.cost + amount);
  s.clean = r2(s.clean - amount);
  note(s, 0, () => `Bought ${k} at ${usd(m.price[k])}.`, -amount, 'stock');
}
export function sellStock(s, k, amount) {
  away(s);
  const m = market(s), pos = m.pos[k] || fail('You hold none of that.');
  const value = r2(pos.shares * m.price[k]); amount = r2(Math.min(amount, value));
  if (!(amount > 0)) fail('Enter an amount above zero.');
  const part = amount / value;
  if (amount === value) delete m.pos[k]; else { pos.shares *= 1 - part; pos.cost = r2(pos.cost * (1 - part)); }
  s.clean = r2(s.clean + amount);
  note(s, 0, () => `Sold ${k} at ${usd(m.price[k])}.`, amount, 'stock');
}

// ---- time
/**
 * Moves to the next day. A generator because Monday can stop to ask about a repair: it yields
 * { prop, cost, rent, canPay } and expects true (pay) or false (skip).
 */
export function* advance(s) {
  away(s);
  if (atGate(s)) fail(`The Boss wants ${usd(gateOwed(s))} before Monday.`);
  if (s.fine) s.fineDays++;
  s.day++;
  if (s.fine && s.day >= s.fine.until) s.fine = null;
  if (weekday(s) === 0) yield* monday(s);
  crimeIncome(s, 'drug'); crimeIncome(s, 'gun');
}
/** Advances without stopping; `payRepair(question)` answers any repair. */
export function advanceAuto(s, payRepair = () => false) {
  const run = advance(s); let r = run.next();
  while (!r.done) r = run.next(!!payRepair(r.value));
}

function* monday(s) {
  // 1. Busts: one roll per operation at its listed chance
  let any = false;
  for (const slot of ['drug', 'gun']) {
    const op = s.ops[slot]; if (!op) continue;
    any = true;
    const o = C.OPS[op.tier], roll = rand(s), hit = roll < o.bust;
    if (hit) {
      note(s, 1, () => `${o.name} bust check: rolled ${(roll * 100).toFixed(1)}, needed ${pct(o.bust)} or more. Busted, its dirty cash is gone.`, -s.dirty[slot], 'bad');
      s.dirty[slot] = 0;
      s.fine = { until: s.day + C.FINE.days };
    } else note(s, 1, () => `${o.name} bust check: rolled ${(roll * 100).toFixed(1)}, needed ${pct(o.bust)} or more. Clear.`);
  }
  if (!any) note(s, 1, 'No operations to check.');
  else if (s.fine) note(s, 1, () => `You are fined: wages and rent earned over the next ${C.FINE.days} days are halved, unless you pay ${usd(C.FINE.buyout)}.`, 0, 'bad');

  // 2. Loan interest
  if (!s.props.some((p) => p.loan)) note(s, 2, 'No loans outstanding.');
  for (const p of [...s.props]) {
    if (!p.loan) continue;
    const d = C.PROPS[p.type], due = r2(p.loan * C.LOAN.weekly);
    if (s.clean >= due) { s.clean = r2(s.clean - due); note(s, 2, () => `Interest on the ${d.name} loan (${pct(C.LOAN.weekly)} of ${usd(p.loan)}).`, -due, 'loan'); }
    else {
      s.props = s.props.filter((x) => x !== p);
      note(s, 2, () => `Could not cover ${usd(due)} interest. The ${d.name} is seized and its ${usd(p.loan)} loan is cleared.`, 0, 'bad');
    }
  }

  // 3. Property events, upkeep and rent
  let rents = 0;
  if (!s.props.length) note(s, 3, 'No properties.');
  for (const p of s.props) {
    const d = C.PROPS[p.type], roll = rand(s);
    let earns = true;
    if (roll < d.badRenter) {
      const pay = (yield { prop: p, cost: d.repair, rent: d.rent * 7, canPay: s.clean >= d.repair }) && s.clean >= d.repair;
      if (pay) { s.clean = r2(s.clean - d.repair); note(s, 3, () => `${d.name}: rolled ${(roll * 100).toFixed(1)} against ${pct(d.badRenter)}. Bad renter, repair paid.`, -d.repair, 'bad'); }
      else { earns = false; note(s, 3, () => `${d.name}: rolled ${(roll * 100).toFixed(1)} against ${pct(d.badRenter)}. Bad renter, ${usd(d.repair)} repair left unpaid. No rent this week.`, 0, 'bad'); }
    } else note(s, 3, () => `${d.name}: rolled ${(roll * 100).toFixed(1)} against ${pct(d.badRenter)}. Good renter.`);
    const rent = earns ? d.rent * 7 : 0;
    if (d.upkeep) {
      const charged = Math.min(d.upkeep, r2(s.clean + rent)); // a shortfall comes out of this week's rent, never below zero
      s.clean = r2(s.clean - charged);
      note(s, 3, () => `${d.name} maintenance${charged < d.upkeep ? `, all you had of ${usd(d.upkeep)}` : ''}.`, -charged, 'asset');
    }
    if (rent) { s.clean = r2(s.clean + rent); rents += rent; note(s, 3, () => `${d.name} rent, 7 days.`, rent, 'good'); }
  }

  // 4. Market
  if (!s.market) note(s, 4, 'Market locked while you have not quit a job.');
  else for (const k in C.STOCKS) {
    const m = s.market, cls = C.STOCK_CLASSES[C.STOCKS[k].cls], roll = rand(s);
    let acc = 0, change = cls.table.at(-1)[0];
    for (const [c, p] of cls.table) { acc += p; if (roll < acc) { change = c; break; } }
    m.price[k] = Math.max(0.01, r2(m.price[k] * (1 + change))); m.last[k] = change;
    const pos = m.pos[k];
    note(s, 4, () => `${k} ${change >= 0 ? '+' : ''}${pct(change)} to ${usd(m.price[k])}${pos ? `. You hold ${usd(r2(pos.shares * m.price[k]))}` : ''}.`, 0, pos ? 'stock' : '');
    const div = pos ? r2(pos.shares * m.price[k] * cls.divDaily * 7) : 0;
    if (div) { s.clean = r2(s.clean + div); note(s, 4, () => `${k} dividend, 7 days.`, div, 'good'); }
  }

  // 5. Payday
  const pay = r2(wage(s) * 7), home = C.APARTMENT_PER_DAY * 7;
  if (pay) { s.clean = r2(s.clean + pay); note(s, 5, () => `Wages, 7 days as ${s.job.title}.`, pay, 'good'); }
  else note(s, 5, 'No job, no wages.');
  const cut = r2((pay + rents) * C.FINE.cut * Math.min(s.fineDays, 7) / 7);
  if (cut) { s.clean = r2(s.clean - cut); note(s, 5, () => `Fine: half of wages and rent for ${s.fineDays} day${s.fineDays > 1 ? 's' : ''}.`, -cut, 'bad'); }
  s.fineDays = 0;
  const paid = Math.min(home, s.clean);
  s.clean = r2(s.clean - paid);
  note(s, 5, () => paid < home ? `Base apartment: ${usd(home)} due, you paid all you had. They can never evict you.` : 'Base apartment, 7 days.', -paid, 'bill');
}
