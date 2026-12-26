// Rival crews: the districts they hold, the raids they make, and what defends the compound. No DOM.
import { hand } from './folk.js';
import * as C from './config.js';
import { barred, seize, r2, rand, note, need, away, fail, feel, usd, week, weekday } from './life.js';
import { stepOf } from './trade.js';
import { mod } from './self.js';

const U = C.TURF, ALL = Object.keys(U.districts);
export const newTurf = () => ({ own: [], moved: 0, grudge: false });
const odds = (a, b) => Math.max(.03, Math.min(.97, .5 + (a - b) / (a + b || 1) * U.edge));
/** Guards fight anywhere. Walls only help at home. */
export const muscle = (s) => Math.round(stepOf(s, 'guard').x * mod(s, 'raid'));
export const defence = (s) => stepOf(s, 'wall').x + muscle(s);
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
export const raidChance = (s) => (!s.ops.drug || s.day < s.fear || s.trade.size < U.from ? 0 : Math.min(.9, (U.raid.base + U.raid.each * s.turf.own.length + (s.turf.grudge ? U.raid.grudge : 0)) * stepOf(s, 'eyes').raid * (hand(s, 'guard') || 1)));
export const holdOdds = (s) => odds(defence(s), s.raid.str);
export function turfNight(s) {
  if (s.raid || !weekday(s) || rand(s) >= raidChance(s) / 6) return;
  const left = ALL.filter((id) => !mine(s, id)), who = left.length ? U.districts[left[Math.floor(rand(s) * left.length)]].crew : U.outsiders, str = Math.round(U.raid.str[s.trade.size] * (.7 + rand(s) * .6));
  s.turf.grudge = false;
  if (defence(s) >= str * U.raid.walkover) { note(s, `${who} looked at your gate and went home.`, 0, 'good'); return; }
  s.raid = { who, str };
}
/** Settles a raid: with a score if you fought it yourself, or by the odds if the guards did. */
export function settleRaid(s, score = null) {
  const r = s.raid || fail('Nobody is at the gate.'), held = score === null ? rand(s) < holdOdds(s) : score >= U.raid.hold; s.raid = null;
  if (held) { const got = r.str * U.raid.loot; s.dirty.drug = r2(s.dirty.drug + got); feel(s, 8); note(s, `Held off ${r.who}. They left in a hurry.`, got, 'dirty'); return { held, got }; }
  const lost = seize(s, 'drug'); feel(s, -12); let gone = null;
  const id = s.turf.own.pop(); if (id) gone = U.districts[id].name; else if (s.trade.size > 1) { gone = stepOf(s, 'size').name; s.trade.size--; }
  note(s, () => `${r.who} hit the compound${lost ? ` and took ${usd(lost)}` : ''}. You lost ${id ? gone : `the ${gone.toLowerCase()}`}.`, -lost, 'bad'); return { held, lost, gone, turf: !!id };
}
