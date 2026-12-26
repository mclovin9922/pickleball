// Rentals in depth: renovations, what you ask in rent, and an agent who picks up the phone. No DOM.
import { lift as cityLift } from './city.js';
import { hand } from './folk.js';
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd } from './life.js';
import { incomeBoost } from './family.js';
import { mod } from './self.js';

export const ASK = { low: ['Low', .85, .5, 0, 'They stay for years and fix things themselves.'], fair: ['Fair', 1, 1, 0, 'What everyone else asks.'], high: ['High', 1.25, 1.4, .1, 'One week in ten it stands empty.'] };
export const REDO = { max: 3, cost: .15, rent: .2, keeps: .7, names: ['As you found it', 'New kitchens', 'New everything', 'Showpiece'] };
export const AGENT = .08;
/** Permanent work on one property. `cost` is a share of its price. */
export const BUILD = {
  pipes: { name: 'New plumbing', line: 'Half as much breaks.', cost: .06 },
  solar: { name: 'Solar roof', line: '10% more reaches you.', cost: .1 },
  desk: { name: 'Front desk', line: 'Never empty, 6% more rent.', cost: .12 },
};
/** Who signs. pay and wear multiply; late is the chance of a week without rent; heat is what the police make of them. */
export const TENANTS = {
  teacher: { name: 'The quiet one', line: 'Pays on the first, waters the plants.', pay: 1, wear: .5, late: 0, heat: 0 },
  family: { name: 'A big family', line: 'Loud, late now and then, and here for years.', pay: 1.12, wear: 1.2, late: .04, heat: 0 },
  band: { name: 'The musicians', line: 'They pay well when they pay.', pay: 1.3, wear: 1.8, late: .12, heat: 0 },
  cash: { name: 'A man who pays cash', line: 'No questions, no name on the bell. The police notice.', pay: 1.45, wear: 1, late: 0, heat: 2 },
  startup: { name: 'A young company', line: 'Overpays today. May not exist in the spring.', pay: 1.35, wear: .8, late: .15, heat: 0 },
};
export const LEASE = 84, SETS = [[6, .15], [3, .08]], MARKET = { low: .78, high: 1.32, step: .035 }, LOT = { chance: .16, off: .25 };
export const priceNow = (s, type) => Math.round(C.PROPS[type].down * s.land.index);
export const setBonus = (s, type) => { const n = s.props.filter((p) => p.type === type).length; return SETS.find(([k]) => n >= k)?.[1] || 0; };
export const tenantOf = (s, p) => (p.who && p.until > s.day ? TENANTS[p.who] : null);
/** Two people want the place this week. */
export const applicants = (s, p) => { const k = Object.keys(TENANTS), n = Math.floor((s.day - 1) / 7) * 3 + p.id * 2; return [k[n % 5], k[(n + 1 + n % 3) % 5]]; };
export function lease(s, id, k) { away(s); const p = own(s, id); if (tenantOf(s, p)) fail('The lease is still running.'); if (!applicants(s, p).includes(k)) fail('They found somewhere else.'); p.who = k; p.until = s.day + LEASE; note(s, `${TENANTS[k].name} moved in: ${C.PROPS[p.type].name.toLowerCase()}.`, 0, 'asset'); }
export const buildCost = (p, k) => Math.round(C.PROPS[p.type].down * BUILD[k].cost);
export function build(s, id, k) { away(s); const p = own(s, id), x = BUILD[k] || fail('No such work.'); if (p.add?.includes(k)) fail('That is done.'); const cost = buildCost(p, k); need(s, cost); s.clean = r2(s.clean - cost); p.add = [...(p.add || []), k]; note(s, `${x.name}: ${C.PROPS[p.type].name.toLowerCase()}.`, -cost, 'asset'); }
/** A repossessed place: cheap, broken, and gone on Monday. */
export const lotPrice = (s) => (s.land.lot ? Math.round(priceNow(s, s.land.lot) * (1 - LOT.off) * (s.bureau ? .8 : 1)) : 0);
export function takeLot(s) { away(s); const t = s.land.lot || fail('Sold already.'), cost = lotPrice(s); need(s, cost); s.clean = r2(s.clean - cost); s.props.push({ id: s.nextId++, type: t, loan: 0, broken: true, mkt: s.land.index }); s.land.lot = null; note(s, `Won the auction: ${C.PROPS[t].name.toLowerCase()}, as seen.`, -cost, 'asset'); }
/** Prices drift, and are pulled back towards normal. */
function marketMove(s) {
  const L = s.land; L.was = L.index; L.index = Math.max(MARKET.low, Math.min(MARKET.high, Math.round((L.index + (rand(s) - .5) * 2 * MARKET.step + (1 - L.index) * .05) * 1000) / 1000)); for (const p of s.props) p.mkt = L.index;
  const can = Object.keys(C.PROPS).filter((k) => !C.PROPS[k].land && C.PROPS[k].down >= 5000 && priceNow(s, k) <= Math.max(6000, s.clean * 1.5)); L.lot = rand(s) < LOT.chance && can.length ? can[Math.max(0, can.length - 1 - Math.floor(rand(s) * 3))] : null;
}
/** What a rental would sell for, before any loan or repair. */
export const worth = (p) => Math.round(C.PROPS[p.type].down * (p.mkt || 1) * (1 + ((p.redo || 0) * REDO.cost + (p.add || []).reduce((t, k) => t + BUILD[k].cost, 0)) * REDO.keeps));
export const redoCost = (p) => ((p.redo || 0) < REDO.max ? Math.round(C.PROPS[p.type].down * REDO.cost) : 0);
/** A normal week's rent after upkeep and the agent, with your traits and marriage counted. */
export const rentOf = (s, p) => { const d = C.PROPS[p.type]; const t = tenantOf(s, p), add = p.add || []; return r2((d.rent * (1 + REDO.rent * (p.redo || 0)) * ASK[p.ask || 'fair'][1] * (t ? t.pay : 1) * (1 + (add.includes('solar') ? .1 : 0) + (add.includes('desk') ? .06 : 0) + setBonus(s, p.type)) - d.upkeep) * (s.agent ? 1 - AGENT : 1) * cityLift(s) * mod(s, 'rent') * (1 + hand(s, 'rent')) * incomeBoost(s) * (d.land && s.abroad?.trouble?.[d.land] ? 0 : 1)); };
const own = (s, id) => s.props.find((p) => p.id === id) || fail('You do not own that.');
export function redo(s, id) { away(s); const p = own(s, id), cost = redoCost(p) || fail('There is nothing left to improve.'); need(s, cost); s.clean = r2(s.clean - cost); p.redo = (p.redo || 0) + 1; note(s, `${C.PROPS[p.type].name}: ${REDO.names[p.redo].toLowerCase()}.`, -cost, 'asset'); }
export function setAsk(s, id, how) { if (!ASK[how]) fail('No such rent.'); own(s, id).ask = how; }
export function setAgent(s, on) { s.agent = !!on; note(s, on ? 'Hired an agent for your rentals.' : 'Let the agent go.', 0, 'asset'); }
export function rentMonday(s) {
  let sum = 0, n = 0; const wear = [];
  for (const p of s.props) {
    const d = C.PROPS[p.type], name = d.name.toLowerCase(), [, , wearX, void1] = ASK[p.ask || 'fair'], t = tenantOf(s, p), add = p.add || [], empty = add.includes('desk') ? 0 : void1; if (p.who && !t) { note(s, `${TENANTS[p.who].name} moved out of the ${name}.`, 0, 'asset'); p.who = null; }
    if (p.broken) { if (s.agent && s.clean + sum >= d.repair) { p.broken = false; sum -= d.repair; note(s, `Your agent had the ${name} fixed.`, -d.repair, 'asset'); } else { note(s, `The ${name} is still broken, so no rent.`, 0, 'bad'); continue; } }
    if (empty && rand(s) < empty) { note(s, `The ${name} stood empty this week.`, 0, 'bad'); continue; }
    if (t?.late && rand(s) < t.late) { note(s, `${t.name} at the ${name} had nothing for you this week.`, 0, 'bad'); continue; } if (t?.heat) s.heat2 = Math.min(100, r2(s.heat2 + t.heat));
    sum += rentOf(s, p); n++; if (rand(s) < d.breaks * wearX * (t ? t.wear : 1) * (add.includes('pipes') ? .5 : 1)) { p.broken = true; wear.push([name, d.repair]); }
  }
  s.clean = r2(s.clean + sum); if (n) note(s, `Rent from ${n === 1 ? 'your rental' : `${n} rentals`}, after upkeep.`, r2(sum), 'good');
  marketMove(s); for (const [name, fix] of wear) note(s, () => `Something broke at the ${name}. No rent until you pay ${usd(fix)}.`, 0, 'bad');
}
export { feel };
