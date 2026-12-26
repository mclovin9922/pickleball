// Rival crews: the districts they hold, the raids they make, and what defends the compound. No DOM.
import { hand } from './folk.js';
import * as C from './config.js';
import { barred, seize, r2, rand, note, need, away, fail, feel, usd, week, weekday } from './life.js';
import { stepOf } from './trade.js';
import { mod } from './self.js';
import { guardUp, hold, kindsFor, lawRaid, wreck, kept, running } from './bunker.js';

const U = C.TURF, ALL = Object.keys(U.districts);
export const newTurf = () => ({ own: [], moved: 0, grudge: false });
const odds = (a, b) => Math.max(.03, Math.min(.97, .5 + (a - b) / (a + b || 1) * U.edge));
/** Guards fight anywhere. Walls only help at home. */
export const muscle = (s) => Math.round(stepOf(s, 'guard').x * mod(s, 'raid'));
export const defence = (s) => (s.bunk ? guardUp(s) : stepOf(s, 'wall').x + muscle(s));
export const mine = (s, id) => s.turf.own.includes(id);

// ---- taking a district
export const takeCost = (id) => U.districts[id].str * U.cost;
export const takeOdds = (s, id) => odds(muscle(s), U.districts[id].str);
/** Why the crew cannot move on a district, or ''. */
export const noMove = (s, id) => (mine(s, id) ? 'It is yours.' : !s.ops.drug ? 'You need something to sell there first.' : !s.trade.guard ? 'You need guards first.' : s.turf.moved === s.day ? 'One move a day.' : '');
export function takeTurf(s, id) {
  away(s); const d = U.districts[id] || fail('No such district.'), no = barred(s) || noMove(s, id); if (no) fail(no);
  const cost = takeCost(id), p = takeOdds(s, id); need(s, cost); s.clean = r2(s.clean - cost); s.turf.moved = s.day; s.turf.grudge = true;
  const won = rand(s) < p; if (won) { s.turf.own.push(id); feel(s, 8); } else feel(s, -6);
  note(s, won ? `Ran ${d.crew} out of ${d.name}. It is yours.` : `${d.crew} held on to ${d.name}.`, -cost, won ? 'good' : 'bad'); return won;
}

// ---- raids on the compound
/** The chance of a raid in a week. Nobody bothers with a small operation. */
export const raidChance = (s) => (s.bunk && s.day < (s.bunk.calm || 0) ? 0 : s.bunk && s.bureau ? (squads(s) < lawRaid.from || s.day < s.fear ? 0 : Math.min(.5, lawRaid.base + lawRaid.each * squads(s)) * stepOf(s, 'eyes').raid) : !s.ops.drug || s.day < s.fear || s.trade.size < U.from && running(s).length < 3 ? 0 : Math.min(.9, (U.raid.base + U.raid.each * s.turf.own.length + .015 * running(s).length + (s.turf.grudge ? U.raid.grudge : 0)) * stepOf(s, 'eyes').raid * (hand(s, 'guard') || 1)));
const squads = (s) => Object.keys(s.bureau.units).length + running(s).length;
/** In the bunker, more rooms and deeper rock bring bigger people. */
export const DEEPER = [1, 1.7, 3, 6, 13, 30], MORE = .07;
/** How strong the next raid is likely to be. */
export const expected = (s) => Math.round((s.bunk && s.bureau ? lawRaid.str[Math.min(9, Math.max(1, Object.keys(s.bureau.units).length))] : U.raid.str[Math.max(U.from, s.trade.size)]) * (s.bunk ? DEEPER[(s.saga?.ch || 1) - 1] * (1 + MORE * running(s).length) : 1));
export const holdOdds = (s) => odds(defence(s), s.raid.str);
export function turfNight(s) {
  if (s.raid || !weekday(s) || rand(s) >= raidChance(s) / 6) return;
  const left = ALL.filter((id) => !mine(s, id)), who = left.length ? U.districts[left[Math.floor(rand(s) * left.length)]].crew : U.outsiders, str = Math.round(expected(s) * (.7 + rand(s) * .6)), kinds = s.bunk ? kindsFor(s) : [], kind = s.bunk ? s.bunk.next2 || kinds[Math.floor(rand(s) * kinds.length)] : null;
  if (s.bunk) s.bunk.next2 = kinds[Math.floor(rand(s) * kinds.length)];
  s.turf.grudge = false;
  if ((s.bunk ? hold(s, kind) : defence(s)) >= str * U.raid.walkover) { note(s, `${who} looked at your gate and went home.`, 0, 'good'); return; }
  s.raid = s.bunk ? { who, str, kind } : { who, str };
}
/** Settles a raid: with a score if you fought it yourself, or by the odds if the guards did. */
export function settleRaid(s, score = null) {
  const r = s.raid || fail('Nobody is at the gate.'), held = score === null ? rand(s) < holdOdds(s) : score >= U.raid.hold; s.raid = null;
  if (held) { const got = r.str * U.raid.loot; if (s.bureau) s.bureau.budget = r2(s.bureau.budget + got); else s.dirty.drug = r2(s.dirty.drug + got); if (s.bunk) s.bunk.held++; feel(s, 8); note(s, `Held off ${r.who}. They left in a hurry.`, got, s.bureau ? 'good' : 'dirty'); return { held, got }; }
  if (s.bunk && s.bureau) { const lost = Math.round(s.bureau.budget * .3 * (1 - kept(s))); s.bureau.budget = r2(s.bureau.budget - lost); feel(s, -12); const broke = wreck(s, 2, r.kind); note(s, `${r.who} got into the bunker${lost ? ` and took ${usd(lost)} of the budget` : ''}.`, -lost, 'bad'); return { held, lost, broke }; }
  const hid = s.bunk ? [r2(s.dirty.drug * kept(s)), r2((s.stash?.drug || 0) * kept(s))] : null; let lost = seize(s, 'drug'); if (hid) { s.dirty.drug = r2(s.dirty.drug + hid[0]); s.stash.drug = r2(s.stash.drug + hid[1]); lost = Math.max(0, r2(lost - hid[0] - hid[1])); } feel(s, -12); let gone = null;
  if (s.bunk) { const broke = wreck(s, 2, r.kind), id = s.turf.own.pop(); note(s, `${r.who} got into the bunker${lost ? ` and took ${usd(lost)}` : ''}.${id ? ` ${U.districts[id].name} went with them.` : ''}`, -lost, 'bad'); return { held, lost, gone: id ? U.districts[id].name : null, turf: !!id, broke }; }
  const id = s.turf.own.pop(); if (id) gone = U.districts[id].name; else if (s.trade.size > 1) { gone = stepOf(s, 'size').name; s.trade.size--; }
  note(s, () => `${r.who} hit the compound${lost ? ` and took ${usd(lost)}` : ''}. You lost ${id ? gone : `the ${gone.toLowerCase()}`}.`, -lost, 'bad'); return { held, lost, gone, turf: !!id };
}
