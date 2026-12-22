// The drug business: size, quality, automation and runners. Upgrades belong to you, not to one product. No DOM.
import * as C from './config.js';
import { r2, note, need, away, fail, gameFor } from './life.js';

const T = C.TRADE;
export const newTrade = () => ({ size: 0, grade: 0, auto: 0, run: 0 });
export const stepOf = (s, k) => T[k].steps[s.trade[k]];
export const nextStep = (s, k) => T[k].steps[s.trade[k] + 1];
export const shielded = (s) => s.trade.run > 0;
/** The most a day can bring before the runners' cut. Size and quality are for drugs only. */
export const topDay = (s, slot, tier = s.ops[slot].tier) => Math.round(C.OPS[tier].daily * (slot === 'drug' ? stepOf(s, 'size').x * stepOf(s, 'grade').x : 1));
export const cut = (s) => stepOf(s, 'run').cut;
export const extraRisk = (s, slot) => (slot === 'drug' ? s.trade.size * T.heat : 0);
export const cover = (s) => stepOf(s, 'run').risk;
export const fineFor = (s, slot) => Math.round(C.OPS[s.ops[slot].tier].fine * (slot === 'drug' ? 1 + s.trade.size : 1));
/** Who does today's part: runners deliver, machines make. Returns how well, 0 to 1, or null if it is on you. */
export function hands(s, slot) {
  const key = gameFor(s, slot)[0] === 'route' ? 'run' : slot === 'drug' ? 'auto' : null;
  return key && s.trade[key] ? stepOf(s, key).does : null;
}
export const handsFree = (s) => s.trade.auto > 0 && s.trade.run > 0;
export function improve(s, k) {
  away(s); if (!T[k]) fail('No such upgrade.'); if (!s.ops.drug && !s.ops.gun) fail('Set up a side job first.');
  const n = nextStep(s, k) || fail('There is nothing better.'); need(s, n.cost); s.clean = r2(s.clean - n.cost); s.trade[k]++; note(s, `${T[k].name}: ${n.name.toLowerCase()}.`, -n.cost, 'crime');
}
