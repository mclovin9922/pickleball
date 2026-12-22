// Scripted players for economy testing. They finish every shift at a fixed skill, then act by strategy.
import * as C from './config.js';
import * as L from './life.js';
import * as P from './page.js';
import * as F from './family.js';
import * as D from './fate.js';
import * as E from './empire.js';
import * as K from './casino.js';

/** Bets every dirty dollar once on baccarat banker, in equal hands within the house limit. */
export function launder(s) {
  let left = L.dirtyTotal(s); if (left < 1) return;
  K.enter(s); const unit = Math.min(K.maxBet(s), Math.max(1, L.r2(left / 20)));
  while ((left = L.dirtyTotal(s)) > 0) K.baccarat(s, { banker: Math.min(unit, left) });
  K.leave(s);
}
const spare = (s) => s.clean - L.billsTotal(s) - 150;
const crime = (s) => {
  if (L.weekday(s) === 6) launder(s);
  const best = Object.keys(C.OPS).filter((k) => C.OPS[k].slot === 'drug' && C.OPS[k].cost <= spare(s)).at(-1), have = s.ops.drug ? C.OPS[s.ops.drug.tier].cost : 0;
  if (best && C.OPS[best].cost > have) L.startOp(s, best);
  if (!s.ops.gun && spare(s) >= C.OPS.guns.cost) L.startOp(s, 'guns');
};
const property = (s) => { for (const p of s.props) if (p.broken && spare(s) >= C.PROPS[p.type].repair) L.repair(s, p.id); for (const t of ['building', 'duplex', 'house', 'studio']) while (spare(s) >= C.PROPS[t].down) L.buyProp(s, t); };
export const BOTS = {
  clock: { name: 'Job only', day() {} },
  crime: { name: 'Job plus crime', day: crime },
  landlord: { name: 'Job plus property', day: property },
  both: { name: 'Crime, then property', day(s) { crime(s); if (s.ops.drug?.tier === 'cocaine' || s.ops.drug?.tier === 'meth') property(s); } },
  mogul: { name: 'Crime, quits, then Motion and companies', day(s) {
    if (!s.quit) { crime(s); if (L.canQuit(s)) L.quitJob(s); return; }
    if (L.weekday(s) === 6) launder(s);
    if (L.weekday(s) !== 0) return;
    const can = Object.entries(C.FIRMS).filter(([id, f]) => f.level <= E.level(s) && E.firmCount(s, id) < C.FIRM_MAX);
    const things = Object.entries(C.THINGS).filter(([id]) => !s.things.includes(id)), cheap = things[0], grown = (id) => E.firmCount(s, id) >= C.FIRM_MAX;
    // status first when it is small change, or when there is no company left worth buying
    while (things.length && spare(s) > E.priceOf(s, things[0][1]) && (E.priceOf(s, things[0][1]) < L.netWorth(s) * .12 || can.every(([id]) => grown(id)))) E.buyThing(s, things.shift()[0]);
    for (const [id, f] of can.reverse()) while (!grown(id) && spare(s) >= E.priceOf(s, f)) E.buyFirm(s, id);
    for (let h = C.HOMES.length - 1; h > s.home; h--) if (spare(s) > (C.HOMES[h].down) * 5) L.moveHome(s, h);
  } },
  free: { name: 'Crime, quits at $100,000, steady stocks', day(s) { crime(s); if (L.canQuit(s)) L.quitJob(s); if (s.market && spare(s) > 50) L.buyStock(s, 'RENT', L.r2(spare(s))); } },
};
/** One day for a bot: work, live, act, settle up, sleep. Returns false once the life is over. */
export function botDay(s, bot, skill) {
  if (s.sharkOffer) D.answerShark(s, true); if (s.over) return false;
  if (s.shark && spare(s) > s.shark.owe) D.payShark(s, s.shark.owe);
  if (s.offer) E.answerDeal(s, true);
  const step = F.wantsAsking(s); if (step === 'marry') F.marry(s, true); else if (step) F.haveKid(s, 'Micah');
  if (s.event) L.answer(s, s.clean > 400 - C.EVENTS[s.event].a[1] || C.EVENTS[s.event].a[1] >= 0 ? /* can afford it */ 'a' : 'b');
  const task = () => { for (const t of L.tasks(s)) t === 'job' ? L.work(s, skill) : L.runOp(s, t, skill); };
  task(); BOTS[bot].day(s); task();
  P.post(s, false);
  const p = s.partner, idle = s.day - s.social;
  const can = (id) => { const e = C.EVENINGS[id], c = L.eveningCost(s, e); return !(s.evening || s.did.includes(id) || e.hours > L.hoursLeft(s) || (e.partner && !p) || (e.pet && !s.pet) || (e.kid && !s.kid) || s.home < (e.home || 0) || (e.weekly && s.weekly[id] === L.week(s)) || (e.weekend && L.weekday(s) < 5) || (c && c * 4 > spare(s))); };
  const want = [s.stress > 25 && 'doctor', p && p.bond < 80 && 'date', (s.mood < 60 || s.stress > 20) && 'spa', (s.mood < 60 || idle > 4) && 'call', idle > 4 && 'gym', !p && E.level(s) && s.mood < 80 && 'out', p && 'stay', 'pet', 'kid', 'cook', 'record', 'film', 'read', 'rest'];
  for (const id of want) if (id && can(id)) L.evening(s, id);
  if (s.meet) F.answerMeet(s, true);
  if (L.billsNight(s)) {
    const due = L.billsTotal(s);
    if (s.market) for (const k of Object.keys(s.market.pos)) if (s.clean < due) L.sellStock(s, k, due - s.clean);
    for (const p of [...s.props]) if (s.clean < due) L.sellProp(s, p.id);
    L.payPart(s); if (s.sharkOffer) D.answerShark(s, true); if (s.over) return false;
  }
  L.sleep(s); return !s.over;
}
export function simulate(bot, weeks, lives, seed = 1, skill = 0.85, roll = null) {
  const byWeek = Array.from({ length: weeks + 1 }, () => []), alive = Array(weeks + 1).fill(0);
  for (let i = 0; i < lives; i++) {
    let s, k = 0; do s = L.newLife(Math.imul(seed + i + 7919 * k++, 2654435761)); while (roll !== null && s.roll !== roll);
    s.quiet = true; byWeek[0].push(L.netWorth(s)); alive[0]++;
    for (let w = 1; w <= weeks; w++) { for (let d = 0; d < 7 && !s.over; d++) botDay(s, bot, skill); byWeek[w].push(s.over ? 0 : L.netWorth(s)); if (!s.over) alive[w]++; }
  }
  const at = (a, q) => a[Math.round((a.length - 1) * q)];
  return byWeek.map((a, w) => { a.sort((x, y) => x - y); return { lo: at(a, .1), mid: at(a, .5), hi: at(a, .9), alive: alive[w] / lives }; });
}
