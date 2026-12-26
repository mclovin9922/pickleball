// The drug business: size, quality, automation and runners. Upgrades belong to you, not to one product. No DOM.
import * as C from './config.js';
import { seize, r2, rand, note, need, away, fail, gameFor, usd } from './life.js';
import { caught, tell } from './fate.js';
import { newTurf } from './turf.js';
import { LINE } from './racket.js';
import { helped } from './kin.js';
import { mod } from './self.js';
import { opYears } from './law.js';
export { opYears };
import { on } from './clock.js';
import { hand } from './folk.js';
import { ROOMS, noRoom, lift, settle, roomsDay } from './bunker.js';

const T = { ...C.TRADE, ...C.COMPOUND };
export const newTrade = () => ({ size: 0, grade: 0, auto: 0, run: 0, wall: 0, guard: 0, eyes: 0 });
/** Closes everything illegal for good: jobs, upgrades and districts. Cash already made stays dirty. */
export function shutDown(s) { Object.assign(s, { ops: { drug: null, gun: null }, heat: { drug: 0, gun: 0 }, trade: s.bunk ? { ...newTrade(), wall: s.trade.wall, guard: s.trade.guard, eyes: s.trade.eyes } : newTrade(), turf: newTurf(), jailed: [], raid: null, rackets: {}, lines: [], heist: null, men: [], cop: false, where: null }); s.abroad.routes = {}; s.stash = { drug: 0, gun: 0 }; if (s.bunk) settle(s); }
/** A bust that reaches you: everything the operation was built from is seized. The compound is only walls, so it stays. */
export function strip(s) { const t = s.trade, had = t.size + t.grade + t.auto + t.run + s.lines.length > 0; Object.assign(s.trade, { size: 0, grade: 0, auto: 0, run: 0 }); s.lines = []; return had; }
export const stepOf = (s, k) => T[k].steps[s.trade[k]];
export const nextStep = (s, k) => T[k].steps[s.trade[k] + 1];
export const shielded = (s) => s.trade.run > 0;
/** The most a day can bring before the runners' cut. Size and quality are for drugs only. */
export const topDay = (s, slot, tier = s.ops[slot].tier) => Math.round((C.OPS[tier].daily + (slot === 'drug' ? LINE.share * s.lines.reduce((t, k) => t + C.OPS[k].daily, 0) : 0)) * mod(s, 'crime') * helped(s, 'crew') * (s.rush ? 1.3 : 1) * (slot === 'drug' ? stepOf(s, 'size').x * stepOf(s, 'grade').x * (1 + C.TURF.gain * s.turf.own.length) : 1) * lift(s, slot, slot === 'drug' ? 'lab' : 'arms', slot === 'drug' ? 0 : .1));
/** Everything a day adds to the shelf: your own work, and the rooms that run themselves. */
export const flow = (s, slot) => topDay(s, slot) + roomsDay(s, slot);
export const cut = (s) => stepOf(s, 'run').cut;
export const extraRisk = (s, slot) => (slot === 'drug' ? s.trade.size * T.heat + s.lines.length * LINE.heat : 0);
export const cover = (s) => stepOf(s, 'run').risk * stepOf(s, 'eyes').bust;
export const fineFor = (s, slot) => Math.round(C.OPS[s.ops[slot].tier].fine * (slot === 'drug' ? 1 + s.trade.size : 1));
/** Who does today's part: runners deliver, machines make. Returns how well, 0 to 1, or null if it is on you. */
export function hands(s, slot) {
  if (hand(s, 'stock')) return hand(s, 'stock');
  const key = on(s) ? 'auto' : ['route', 'drive'].includes(gameFor(s, slot)[0]) ? 'run' : slot === 'drug' ? 'auto' : null; // with stock on a shelf, machines make and runners only sell
  return key && s.trade[key] ? stepOf(s, key).does : null;
}
export const handsFree = (s) => s.trade.auto > 0 && s.trade.run > 0;
export function improve(s, k) {
  away(s); if (!T[k]) fail('No such upgrade.'); if (!s.ops.drug && !s.ops.gun && !(s.bunk && C.COMPOUND[k])) fail('Set up a side job first.'); { const no = noRoom(s, Object.keys(ROOMS).find((r) => ROOMS[r].key === k)); if (no) fail(no); }
  const n = nextStep(s, k) || fail('There is nothing better.'); need(s, n.cost); s.clean = r2(s.clean - n.cost); s.trade[k]++; note(s, `${T[k].name}: ${n.name.toLowerCase()}.`, -n.cost, 'crime');
}

// ---- a runner in a cell. Pay the lawyer and they keep quiet; do not, and they may talk.
export function arrest(s, slot) { s.jailed.push({ slot, op: C.OPS[s.ops[slot].tier].name, lost: seize(s, slot), cost: Math.max(C.LAWYER, topDay(s, slot)), fine: fineFor(s, slot), flip: stepOf(s, 'run').flip, years: opYears(s, slot) }); s.dirty[slot] = 0; if (slot === 'drug' && s.trade.size) { s.trade.size--; s.lines = s.lines.slice(0, Math.max(0, s.trade.size - LINE.from + 1)); } }
export function answerRunner(s, pay) {
  const j = s.jailed[0] || fail('Nobody is in a cell.'); if (pay) need(s, j.cost); s.jailed.shift();
  if (pay) { s.clean = r2(s.clean - j.cost); note(s, 'Paid for your runner’s lawyer. They said nothing.', -j.cost, 'crime'); return false; }
  if (rand(s) >= j.flip) { note(s, 'Your runner sat in a cell and kept quiet anyway.', 0, 'good'); return false; }
  s.court += j.fine; const gone = strip(s); caught(s, `Running ${j.op.toLowerCase()}`, j.years || 3); note(s, () => `Your runner talked. It goes on your record, and a ${usd(j.fine)} fine lands on Sunday's bills.`, 0, 'bad'); tell(s, { kind: 'flip', op: j.op, fine: j.fine, gone }); return true;
}
