// One big job at a time: pick it, plan it over days, bring people you know, then do it by hand. No DOM.
import { until } from './clock.js';
import { r2, rand, note, need, away, fail, feel, usd, hoursLeft, hoursMax, spend, tasks } from './life.js';
import { caught } from './fate.js';
import { YEARS } from './law.js';
import { add, learn, odds, mod } from './self.js';
import { PEOPLE, trustOf, sway, known, rats } from './people.js';

const h = (name, line, take, nerve, kit, games) => ({ name, line, take, nerve, kit, games });
export const HEISTS = {
  pawn: h('The pawn shop', 'One old man, one old safe, and a dog that likes biscuits.', 9000, 2, 400, [['trace', 'key'], ['simon', 'alarm']]),
  jewel: h('Marchetti Jewellers', 'Glass cases in front. The good stones never leave the back room.', 55000, 3, 2500, [['timing', 'gate'], ['match', 'keys'], ['simon', 'alarm']]),
  van: h('The Thursday cash van', 'Same route for eleven years. Somebody should have told them.', 240000, 4, 12000, [['trace', 'road'], ['hold', 'drill'], ['route', 'drop']]),
  vault: h('Halloran Private Bank', 'Four hundred boxes, and nobody asks what is in them.', 1500000, 5.5, 70000, [['juggle', 'alarms'], ['hold', 'drill'], ['match', 'keys'], ['route', 'drop']]),
  cage: h('The Aurelia, New Year’s Eve', 'Every dollar in the city, in one room, for one night.', 9000000, 7, 400000, [['simon', 'alarm'], ['juggle', 'alarms'], ['trace', 'solder'], ['route', 'drop']]),
  mint: h('The mint', 'They print it. You would be saving them a step.', 80000000, 8.5, 4000000, [['trace', 'solder'], ['juggle', 'alarms'], ['hold', 'drill'], ['match', 'keys'], ['route', 'drop']]),
};
export const PREP = { scout: ['Watch the place', 'An hour across the street with a cold coffee.', .07, 3], kit: ['Buy the kit', 'Drills, plates, a van that starts.', .1, 1], inside: ['Turn an insider', 'Everyone wants something. Find out what.', .12, 1], drill: ['Walk it through', 'Chalk on a garage floor, until nobody has to ask.', .06, 2] };
export const CREW = { teddy: ['Driver', .07], rosa: ['Insider', .08], cricket: ['Muscle', .06], sam: ['Lookout', .07], okafor: ['Nobody suspects her', .06] };
export const RULE = { trust: 50, cut: .1, crew: 3, clean: .8, messy: .55, rest: 12, share: .6 };
export const canPlan = (s, id) => s.skill.nerve >= HEISTS[id].nerve - 1e-9;
export function plan(s, id) {
  away(s); if (!HEISTS[id]) fail('No such job.'); if (s.office) fail('Not in this job.'); if (s.heist) fail('One job at a time.'); if (s.day < (s.cool || 0)) fail('Let it go quiet first.'); if (!canPlan(s, id)) fail(`You need ${HEISTS[id].nerve} Nerve for that.`);
  s.heist = { id, did: { scout: s.lead || 0 }, crew: [], day: 0 }; s.lead = 0; note(s, `Started planning: ${HEISTS[id].name}.`, 0, 'crime');
}
export function dropPlan(s) { if (!s.heist) fail('Nothing planned.'); s.heist = null; note(s, 'Burned the plans. Another time.', 0, 'crime'); }
/** How ready you are, 0 to about .75. */
export const ready = (s) => { const j = s.heist; return !j ? 0 : r2(Object.entries(PREP).reduce((t, [k, [, , x]]) => t + x * Math.min(PREP[k][3], j.did[k] || 0), 0) + j.crew.reduce((t, k) => t + CREW[k][1] * (.5 + trustOf(s, k) / 160), 0) + add(s, 'heist')); };
export const insideOdds = (s) => odds(s, 'charm', HEISTS[s.heist.id].nerve * .8 + 1);
/** One piece of the plan a day. Returns false when an insider says no. */
export function prepare(s, k) {
  away(s); const j = s.heist || fail('Nothing planned.'), [name, , , max] = PREP[k] || fail('No such step.'), x = HEISTS[j.id];
  if (tasks(s).length) fail('After today’s work.'); if (j.day === s.day) fail('One step a day. Rushing is how people get caught.'); if ((j.did[k] || 0) >= max) fail('That part is done.'); if (s.evening || hoursLeft(s) < 1) fail('Too late tonight.');
  if (k === 'kit') { need(s, x.kit); s.clean = r2(s.clean - x.kit); } const ok = k !== 'inside' || rand(s) < insideOdds(s);
  spend(s, 1); j.day = s.day; if (ok) j.did[k] = (j.did[k] || 0) + 1; learn(s, k === 'inside' ? 'charm' : k === 'kit' ? 'hands' : k === 'scout' ? 'brains' : 'nerve', .15); note(s, ok ? `${name}: done.` : 'Your insider got cold feet. Try somebody else tomorrow.', k === 'kit' ? -x.kit : 0, 'crime'); return ok;
}
export function enlist(s, k) {
  const j = s.heist || fail('Nothing planned.'); if (!CREW[k]) fail('Not them.'); if (j.crew.includes(k)) { j.crew = j.crew.filter((x) => x !== k); return; }
  if (!known(s, k) || trustOf(s, k) < RULE.trust) fail(`${PEOPLE[k].name} does not trust you enough.`); if (j.crew.length >= RULE.crew) fail('Three is a crew. Four is a crowd.'); j.crew.push(k);
}
export const share = (s) => 1 - RULE.cut * s.heist.crew.length;
export const canGo = (s) => !!s.heist && (s.heist.did.scout || 0) > 0 && (s.heist.did.kit || 0) > 0 && !tasks(s).length && !s.evening;
/** How the night ends. `score` is the average of its games; planning makes up the rest. */
export const verdict = (s, score) => .55 * score + ready(s) - (s.heat2 || 0) / 1000;
export function pull(s, score) {
  away(s); if (!canGo(s)) fail('You are not ready.'); const j = s.heist, x = HEISTS[j.id], v = verdict(s, score), rat = j.crew.find((k) => rats(s, k)), end = v >= RULE.clean && !rat ? 'clean' : v >= RULE.messy ? 'messy' : 'caught';
  const got = end === 'caught' ? 0 : r2(x.take * share(s) * (end === 'clean' ? 1 : RULE.share)), fine = Math.round(x.take * .08);
  s.heist = null; s.cool = s.day + RULE.rest; s.evening = true; s.hours = hoursMax(s); until(s, 1470); learn(s, 'nerve', end === 'caught' ? .3 : .9); s.stats.heists = (s.stats.heists || 0) + (got ? 1 : 0);
  for (const k of j.crew) sway(s, k, end === 'caught' ? -25 : 10);
  if (got) { s.dirty.loose = r2(s.dirty.loose + got); feel(s, 20); if (end === 'messy') s.stress = Math.min(95, s.stress + 15 * mod(s, 'stress')); note(s, `${x.name}: ${end === 'clean' ? 'in and out, and nobody knows' : 'alarms, broken glass, and some of the money'}.`, got, 'dirty'); }
  else { s.court += fine; caught(s, x.name, YEARS[j.id]); note(s, () => `${x.name} went wrong. It is on your record, with a ${usd(fine)} fine on Sunday's bills.`, 0, 'bad'); }
  return { end, got, fine, rat, crew: j.crew };
}
