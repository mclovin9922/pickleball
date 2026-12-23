// Rentals in depth: renovations, what you ask in rent, and an agent who picks up the phone. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd } from './life.js';
import { incomeBoost } from './family.js';
import { mod } from './self.js';

export const ASK = { low: ['Low', .85, .5, 0, 'They stay for years and fix things themselves.'], fair: ['Fair', 1, 1, 0, 'What everyone else asks.'], high: ['High', 1.25, 1.4, .1, 'One week in ten it stands empty.'] };
export const REDO = { max: 3, cost: .15, rent: .2, keeps: .7, names: ['As you found it', 'New kitchens', 'New everything', 'Showpiece'] };
export const AGENT = .08;
/** What a rental would sell for, before any loan or repair. */
export const worth = (p) => C.PROPS[p.type].down * (1 + (p.redo || 0) * REDO.cost * REDO.keeps);
export const redoCost = (p) => ((p.redo || 0) < REDO.max ? Math.round(C.PROPS[p.type].down * REDO.cost) : 0);
/** A normal week's rent after upkeep and the agent, with your traits and marriage counted. */
export const rentOf = (s, p) => { const d = C.PROPS[p.type]; return r2((d.rent * (1 + REDO.rent * (p.redo || 0)) * ASK[p.ask || 'fair'][1] - d.upkeep) * (s.agent ? 1 - AGENT : 1) * mod(s, 'rent') * incomeBoost(s)); };
const own = (s, id) => s.props.find((p) => p.id === id) || fail('You do not own that.');
export function redo(s, id) { away(s); const p = own(s, id), cost = redoCost(p) || fail('There is nothing left to improve.'); need(s, cost); s.clean = r2(s.clean - cost); p.redo = (p.redo || 0) + 1; note(s, `${C.PROPS[p.type].name}: ${REDO.names[p.redo].toLowerCase()}.`, -cost, 'asset'); }
export function setAsk(s, id, how) { if (!ASK[how]) fail('No such rent.'); own(s, id).ask = how; }
export function setAgent(s, on) { s.agent = !!on; note(s, on ? 'Hired an agent for your rentals.' : 'Let the agent go.', 0, 'asset'); }
export function rentMonday(s) {
  let sum = 0, n = 0; const wear = [];
  for (const p of s.props) {
    const d = C.PROPS[p.type], name = d.name.toLowerCase(), [, , wearX, empty] = ASK[p.ask || 'fair'];
    if (p.broken) { if (s.agent && s.clean + sum >= d.repair) { p.broken = false; sum -= d.repair; note(s, `Your agent had the ${name} fixed.`, -d.repair, 'asset'); } else { note(s, `The ${name} is still broken, so no rent.`, 0, 'bad'); continue; } }
    if (empty && rand(s) < empty) { note(s, `The ${name} stood empty this week.`, 0, 'bad'); continue; }
    sum += rentOf(s, p); n++; if (rand(s) < d.breaks * wearX) { p.broken = true; wear.push([name, d.repair]); }
  }
  s.clean = r2(s.clean + sum); if (n) note(s, `Rent from ${n === 1 ? 'your rental' : `${n} rentals`}, after upkeep.`, r2(sum), 'good');
  for (const [name, fix] of wear) note(s, () => `Something broke at the ${name}. No rent until you pay ${usd(fix)}.`, 0, 'bad');
}
export { feel };
