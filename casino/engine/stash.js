// The stock: what your operation makes piles up at headquarters until you sell it. Bigger loads pay better, and more people notice. No DOM.
import * as C from './config.js';
import { r2, rand, note, away, fail, feel, usd, quality, bustOf } from './life.js';
import { topDay, cut, stepOf, shielded, fineFor } from './trade.js';
import { caught } from './fate.js';
import { learn } from './self.js';
import { opYears } from './law.js';
import { on, pass } from './clock.js';

/** Only lives with a running clock keep stock; older ones are still paid by the run. */
export const stocked = (s) => on(s);
/** days: how much product it takes. x: what they pay against the street price. risk: police turning up. share: of the full sentence. */
const d = (name, line, days, x, risk, share, plays) => ({ name, line, days, x, risk, share, plays });
export const DEALS = {
  corner: d('The corner', 'A few bags, a few faces, nobody writes anything down.', 1, 1, .01, .2, [[['drive', 'getaway']], [['route', 'drop']]]),
  regular: d('A regular', 'Somebody who sells to somebodies. Brings their own bag.', 3, 1.15, .03, .4, [[['drive', 'getaway']], [['sneak', 'yard']]]),
  bulk: d('A bulk buyer', 'One van, one car park, one very quiet man counting.', 7, 1.35, .06, .8, [[['code', 'locks'], ['drive', 'getaway']], [['sneak', 'yard'], ['drive', 'getaway']]]),
  ship: d('The whole shipment', 'Everything on the shelves, in one night. They are sending a boat.', 14, 1.6, .1, 1.3, [[['code', 'locks'], ['sneak', 'yard'], ['drive', 'getaway']]]),
};
export const SELL = { fail: .35, spoil: .5, full: 7, idle: .25, dump: .5, hour: 60, warm: 40 };
export const pile = (s, slot) => s.stash?.[slot] || 0;
/** How many perfect days of work the pile is worth. */
export const daysOf = (s, slot) => (s.ops[slot] ? pile(s, slot) / topDay(s, slot) : 0);
/** What a deal takes off the shelf, at street value. The smallest takes what there is, the largest takes everything. */
export const load = (s, slot, k) => (k === 'ship' ? pile(s, slot) : Math.min(pile(s, slot), DEALS[k].days * topDay(s, slot)));
export const noDeal = (s, slot, k) => (s.office ? 'Not in this job.' : s.where ? 'The stock is at home.' : !s.ops[slot] || pile(s, slot) < 1 ? 'Nothing to sell.' : k !== 'corner' && daysOf(s, slot) < DEALS[k].days - .001 ? `Needs ${usd(Math.ceil(DEALS[k].days * topDay(s, slot)))} of stock` : '');
export const levelOf = (k) => Object.keys(DEALS).indexOf(k);
/** Tonight's games for a deal. */
export const gamesOf = (s, k) => DEALS[k].plays[(s.day + (s.sold || 0)) % DEALS[k].plays.length];
export const dealPays = (s, slot, k, runner = false) => r2(load(s, slot, k) * DEALS[k].x * (runner ? 1 - cut(s) : 1));
/** The chance of police at the meeting, before how well you play it. */
export const dealRisk = (s, slot, k, runner = false) => Math.min(.6, DEALS[k].risk * (.5 + C.OPS[s.ops[slot].tier].bust * 10) * stepOf(s, 'eyes').bust * (runner ? stepOf(s, 'run').risk : 1) * bustOf(s));
/** A clean game more than halves it, a clumsy one makes it half as bad again. */
export const riskAfter = (risk, play) => risk * (1.5 - 1.1 * play);
/** Makes the deal. play is 0 to 1, or null to send a runner: no game, their cut, and they take the fall. */
export function sell(s, slot, k, play = null) {
  away(s); const no = noDeal(s, slot, k); if (no) fail(no); const runner = play === null; if (runner && !shielded(s)) fail('You have no runners.');
  const x = DEALS[k], o = C.OPS[s.ops[slot].tier], goods = load(s, slot, k), score = runner ? stepOf(s, 'run').does : play, pay = r2(dealPays(s, slot, k, runner) * quality(score)), risk = riskAfter(dealRisk(s, slot, k, runner), score), take = (n) => { s.stash[slot] = Math.max(0, r2(pile(s, slot) - n)); };
  s.sold = (s.sold || 0) + 1; pass(s, SELL.hour); s.heat2 = Math.min(100, r2(s.heat2 + x.risk * SELL.warm * (s.cop ? .5 : 1))); if (!runner) learn(s, 'nerve', .05 + .05 * levelOf(k));
  if (rand(s) < risk) {
    take(goods); const fine = fineFor(s, slot), years = Math.max(1, Math.round(opYears(s, slot) * x.share));
    if (runner) { s.jailed.push({ slot, op: o.name, lost: goods, cost: Math.max(C.LAWYER, topDay(s, slot)), fine, flip: stepOf(s, 'run').flip, years }); note(s, `The police were at the ${o.name.toLowerCase()} sale. They have your runner.`, -goods, 'bad'); feel(s, -4); return { how: 'runner', got: 0, goods }; }
    s.court += fine; note(s, () => `The police were at the ${o.name.toLowerCase()} sale. ${usd(goods)} of stock is gone.`, -goods, 'bad'); caught(s, `Selling ${o.name.toLowerCase()}`, years); return { how: 'caught', got: 0, goods, fine, years };
  }
  if (score < SELL.fail) { const lost = r2(goods * SELL.spoil); take(lost); feel(s, -3); note(s, `The ${o.name.toLowerCase()} sale fell apart. You dropped half of it running.`, 0, 'crime'); return { how: 'spoiled', got: 0, goods: lost }; }
  take(goods); s.dirty[slot] = r2(s.dirty[slot] + pay); if (k === 'ship') feel(s, 6); else if (k === 'bulk') feel(s, 3);
  note(s, `${o.name}: ${{ corner: 'a few sales on the corner', regular: 'sold to a regular', bulk: 'sold in bulk', ship: 'the whole shipment, gone in a night' }[k]}.`, pay, 'dirty'); return { how: 'sold', got: pay, goods };
}
