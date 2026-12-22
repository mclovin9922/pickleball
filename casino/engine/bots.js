// Scripted players for economy testing. They finish every shift at a fixed skill, then act by strategy.
import * as C from './config.js';
import * as L from './life.js';
import * as K from './casino.js';

/** Bets every dirty dollar once on baccarat banker, in 20 equal hands. */
export function launder(s) {
  let left = L.dirtyTotal(s); if (left < 1) return;
  K.enter(s); const unit = L.r2(left / 20);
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
  trader: { name: 'Quits with $15,000, steady stocks', day(s) { if (L.job(s) && s.clean >= 15000) L.quitJob(s); if (s.market && spare(s) > 50) L.buyStock(s, 'RENT', L.r2(spare(s))); } },
};
/** One day for a bot: work, live, act, settle up, sleep. Returns false once the life is over. */
export function botDay(s, bot, skill) {
  if (s.event) L.answer(s, s.clean > 400 || C.EVENTS[s.event].a[1] >= 0 ? /* can afford it */ 'a' : 'b');
  const task = () => { for (const t of L.tasks(s)) t === 'job' ? L.work(s, skill) : L.runOp(s, t, skill); };
  task(); BOTS[bot].day(s); task();
  if (!s.evening) L.evening(s, s.called !== L.week(s) ? 'call' : s.pet ? 'pet' : spare(s) > 100 ? 'gym' : 'rest');
  if (L.billsNight(s)) {
    const due = L.billsTotal(s);
    if (s.market) for (const k of Object.keys(s.market.pos)) if (s.clean < due) L.sellStock(s, k, due - s.clean);
    for (const p of [...s.props]) if (s.clean < due) L.sellProp(s, p.id);
    L.payPart(s); if (s.over) return false;
  }
  L.sleep(s); return true;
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
