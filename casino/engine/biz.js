// Running a company: four sliders, six upgrade tracks, a reputation, a market that moves, and decisions. No DOM.
// Everything is counted in W, a company's plain weekly profit. At the starting settings one location makes exactly 1 W:
// sales 4, goods 1.6, wages .8, rent .4, marketing .2.
import * as C from './config.js';
import { r2, usd, rand, note, need, away, fail } from './life.js';
import { law } from './politics.js';

const Z = C.BIZ, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const newBiz = () => ({ set: { price: 1, make: 1, ads: 1, pay: 1 }, up: { cap: 0, reach: 0, grade: 0, kit: 0, crew: 0, boss: 0 }, rep: 50, trend: 1, spent: 0, auto: false, last: null, best: 0 });
export const bizOf = (s, id) => (s.biz[id] ||= newBiz());
export const spent = (s, id) => s.biz[id]?.spent || 0;
const boom = (s) => (law(s, 'boom') ? 1.4 : 1);

/** Where reputation is heading at these settings. `unmet` is the share of customers turned away. */
const repGoal = (b, k, set, unmet) => clamp(50 + k.care * (set.pay - 1) + 5 * b.up.grade - 35 * (set.price - 1) - 40 * unmet - 30 * Math.max(0, set.make - 1), 5, 95);
/** Next week's books, before tax, for every location. `rep` and `trend` default to what they are now. */
export function forecast(s, id, set = bizOf(s, id).set, rep = s.biz[id].rep, trend = s.biz[id].trend) {
  const b = s.biz[id], u = b.up, k = Z.kinds[id], n = s.firms[id] || 0, W = C.FIRMS[id].weekly * n;
  const demand = (set.price / (1 + Z.up.grade * u.grade)) ** -k.elastic * (1 + Z.up.reach * u.reach) * (1 - k.buzz + k.buzz * Math.sqrt(set.ads)) * (.5 + rep / 100) * trend;
  const made = set.make * (1 + Z.up.cap * u.cap), sold = Math.min(demand, made), over = Math.max(0, set.make - 1);
  const sales = 4 * set.price * sold, goods = 1.6 * made * (1 - Z.up.kit * u.kit), wages = .8 * set.pay * made * (1 - Z.up.crew * u.crew) * (1 + 1.6 * over), ads = .2 * set.ads, rent = .4;
  const plain = sales - goods - wages - ads - rent, unmet = demand > made ? 1 - made / demand : 0, V = 4 * W / k.price;
  const m = (x) => r2(x * W);
  return { sales: m(sales), goods: m(goods), wages: m(wages), ads: m(ads), rent: m(rent), profit: m(plain > 0 ? plain * boom(s) : plain), demand: demand * V, made: made * V, sold: sold * V, unmet, waste: made > demand ? 1 - demand / made : 0, goal: repGoal(b, k, set, unmet) };
}
/** Settings a good manager would pick, looking at the long run and an ordinary market. */
export function tuned(s, id) {
  const b = bizOf(s, id); let set = { ...b.set }, top = -Infinity;
  const worth = (x) => { let rep = b.rep, f; for (let i = 0; i < 9; i++) { f = forecast(s, id, x, rep, 1); rep = (rep + f.goal) / 2; } return f.profit; };
  const [least, most] = Z.sliders.make, match = (x) => { let y = x, rep = b.rep; for (let i = 0; i < 4; i++) { const f = forecast(s, id, y, rep, 1); y = { ...x, make: Math.round(clamp(y.make * f.demand / f.made, least, most) * 20) / 20 }; rep = (rep + f.goal) / 2; } return y; };
  const consider = (x) => { const w = worth(x); if (w > top + 1e-9) { top = w; set = x; } }; // output follows demand, or stays where it is
  consider(set);
  for (const price of [.9, 1.05, 1.2, 1.4]) for (const ads of [.4, 1.2, 2, 2.9]) for (const pay of [.7, 1, 1.25, 1.5]) consider(match({ ...set, price, ads, pay })); // a rough look everywhere first
  for (let round = 0; round < 2; round++) for (const k of ['price', 'ads', 'pay', 'make']) { const [lo, hi] = Z.sliders[k], at = set[k]; for (let v = Math.max(lo, at - .4); v <= Math.min(hi, at + .4) + 1e-9; v += .1) { const x = { ...set, [k]: Math.round(v * 20) / 20 }; if (k !== 'make') consider(match(x)); else consider(x); } }
  return set;
}
const owned = (s, id) => s.firms[id] || fail('You do not own that.');
export function slide(s, id, k, v) {
  owned(s, id); const [lo, hi] = Z.sliders[k] || fail('No such setting.'), b = bizOf(s, id); if (b.auto) fail('Your manager is setting these.');
  if (!Number.isFinite(+v)) fail('Not a number.'); b.set[k] = Math.round(clamp(+v, lo, hi) * 100) / 100;
}
export const stepCost = (s, id, k) => { const l = bizOf(s, id).up[k]; return l >= Z.steps.length ? 0 : Math.round(C.FIRMS[id].cost * Z.steps[l]); };
export function improveBiz(s, id, k) {
  away(s); owned(s, id); const b = bizOf(s, id), cost = stepCost(s, id, k) || fail('Nothing better to buy.'); need(s, cost);
  s.clean = r2(s.clean - cost); b.spent += cost; b.up[k]++; note(s, `${C.FIRMS[id].name}: ${Z.kinds[id].up[k].toLowerCase()}, step ${b.up[k]}.`, -cost, 'asset');
  if (k === 'boss' && b.up.boss === Z.auto) setAuto(s, id, true);
}
export const canAuto = (s, id) => bizOf(s, id).up.boss >= Z.auto;
export function setAuto(s, id, on) { owned(s, id); if (on && !canAuto(s, id)) fail('Hire a better manager first.'); const b = bizOf(s, id); b.auto = !!on; if (on) b.set = tuned(s, id); }

/** Takes one location away, however it was lost. The last one takes the upgrades with it. */
export function dropFirm(s, id) { if (--s.firms[id] > 0) return; delete s.firms[id]; delete s.biz[id]; if (s.bizq?.id === id) s.bizq = null; }
/** What one location is worth at cost. Upgrades count with the last one. */
export const unitCost = (s, id) => C.FIRMS[id].cost + (s.firms[id] === 1 ? spent(s, id) : 0);

/** One Monday for one company. Returns [profit before tax, news or '']. */
export function bizWeek(s, id) {
  const b = bizOf(s, id), f = forecast(s, id), x = rand(s); let acc = 0, w = C.FIRM_WEEKS.at(-1); for (const q of C.FIRM_WEEKS) { acc += q.p; if (x < acc) { w = q; break; } }
  const saved = rand(s) < Z.up.boss * b.up.boss; if (w.x < 1 && (saved || law(s, 'contracts') || (w.x < 0 && b.set.pay >= 1.1))) w = { x: 1 };
  const profit = r2(f.profit > 0 ? f.profit * w.x : f.profit);
  b.last = { ...f, luck: r2(profit - f.profit), say: w.say || '', profit }; b.best = Math.max(b.best, profit);
  b.rep = r2(b.rep + (f.goal - b.rep) * .3); b.trend = r2(clamp(1 + .7 * (b.trend - 1) + (rand(s) - .5) * .3, .6, 1.4));
  if (b.auto) b.set = tuned(s, id);
  return [profit, w.say ? `${C.FIRMS[id].name}: ${w.say}.` : ''];
}

// ---- decisions: one at a time, waiting until the next Monday
export const askCost = (s, side) => { const q = s.bizq; return q ? Math.round(C.FIRMS[q.id].weekly * (s.firms[q.id] || 0) * (1 + Z.up.cap * bizOf(s, q.id).up.cap) * Z.asks[q.key][side][1]) : 0; };
export function answerBiz(s, side) {
  const q = s.bizq || fail('Nothing to decide.'), [, , e, said] = Z.asks[q.key][side], cost = askCost(s, side), b = bizOf(s, q.id); if (cost > 0) need(s, cost);
  s.clean = r2(s.clean - cost); b.rep = clamp(b.rep + (e.rep || 0), 0, 100); b.trend = r2(clamp(b.trend + (e.trend || 0), .6, 1.4)); if (e.pay && !b.auto) b.set.pay = Math.min(Z.sliders.pay[1], r2(b.set.pay + e.pay));
  s.bizq = null; note(s, `${C.FIRMS[q.id].name}: ${said}`, -cost, 'asset'); return said;
}
export function askMonday(s) {
  if (s.bizq) answerBiz(s, 'b');
  const ids = Object.keys(s.firms); if (!ids.length || rand(s) >= Z.ask) return;
  const id = ids[Math.floor(rand(s) * ids.length)], keys = Object.keys(Z.asks).filter((k) => k !== 'strike' || bizOf(s, id).set.pay < 1.1); s.bizq = { id, key: keys[Math.floor(rand(s) * keys.length)] };
  note(s, () => `${C.FIRMS[id].name}: ${Z.asks[s.bizq.key].title.toLowerCase()}. They need an answer this week.`);
}
