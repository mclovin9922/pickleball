// The empire beyond drugs: rackets that run side by side, extra product lines, and washing money through your own companies. No DOM.
import * as C from './config.js';
import { barred, r2, rand, note, need, away, fail, feel, usd } from './life.js';
import { shielded, stepOf, cover } from './trade.js';
import { caught, tell } from './fate.js';
import { mod } from './self.js';
import { YEARS } from './law.js';
import { heatX, manTake, manRisk, manOf } from './score.js';
import { lift as roomLift, noRoom, roomFor } from './bunker.js';

const q = (name, line, cost, weekly, risk, pts, fine) => ({ name, line, cost, weekly, risk, pts, fine });
export const RACKETS = {
  numbers: q('Numbers game', 'Pick three digits. Nobody ever picks the right three.', 900, 230, .015, 0, 100),
  chop: q('Chop shop', 'Cars go in whole. They leave in crates.', 2500, 650, .02, 1, 300),
  cards: q('Card room', 'Six tables above a bakery, open until the bread is.', 7000, 1800, .02, 3, 700),
  protect: q('Protection', 'Nothing ever happens to your customers. That is what they pay for.', 18000, 4600, .03, 5, 1500),
  fakes: q('Fake luxury', 'The stitching is better than the real ones.', 45000, 11500, .03, 7, 3500),
  skim: q('Card skimmers', 'A small plastic thing on a lot of cash machines.', 120000, 30000, .04, 10, 9000),
  print: q('Printing press', 'The twenties are perfect. The tens need work.', 220000, 54000, .045, 11, 14000),
  docks: q('Night docks', 'One crane works after midnight, and it is yours.', 400000, 95000, .045, 13, 25000),
  book: q('The book', 'Every bet in the city that is not placed in a casino.', 1500000, 340000, .04, 16, 90000),
  planes: q('Night flights', 'A grass strip, two propellers, no lights.', 6000000, 1250000, .05, 18, 300000),
  arms: q('Arms broker', 'You have never touched one. You only make introductions.', 30000000, 5800000, .055, 20, 1500000),
};
export const PUSH = { quiet: ['Quiet', .6, .35], steady: ['Steady', 1, 1], hard: ['Hard', 1.5, 2.4] };
export const LEVELS = [1, 1.9, 3.4, 6], TITLES = [[0, 'Nobody'], [1, 'Corner kid'], [4, 'Crew chief'], [8, 'Lieutenant'], [13, 'Underboss'], [19, 'Kingpin']];
/** How big you are: every upgrade step counts, and every district counts double. */
export const points = (s) => ['size', 'grade', 'auto', 'run', 'wall', 'guard', 'eyes'].reduce((t, k) => t + s.trade[k], 0) + 2 * s.turf.own.length;
export const title = (s) => TITLES.filter(([n]) => points(s) >= n).at(-1)[1];
export const slots = (s) => Math.min(11, 1 + Math.floor(points(s) / 2.5));
export const running = (s) => Object.keys(s.rackets);
export const levelCost = (s, id) => { const l = s.rackets[id].level; return LEVELS[l] ? Math.round(RACKETS[id].cost * 1.5 * l) : 0; };
const lift = (s) => mod(s, 'crime') * (s.rush ? 1.3 : 1);
export const weeklyOf = (s, id, x = s.rackets[id]) => Math.round(RACKETS[id].weekly * LEVELS[(x?.level || 1) - 1] * PUSH[x?.push || 'steady'][1] * lift(s) * manTake(s, id) * roomLift(s, id) * (1 + .1 * s.turf.own.length));
export const weeklyTake = (s) => running(s).reduce((t, id) => t + weeklyOf(s, id), 0);
export const racketRisk = (s, id, x = s.rackets[id]) => Math.min(.6, RACKETS[id].risk * PUSH[x?.push || 'steady'][2] * cover(s) * manRisk(s, id) * heatX(s) * mod(s, 'bust') * (s.shade ? .5 : 1));
/** Why a racket cannot be started, or ''. */
export const noRacket = (s, id) => (barred(s) ? barred(s) : s.rackets[id] ? 'It is running.' : noRoom(s, roomFor(id)) ? noRoom(s, roomFor(id)) : points(s) < RACKETS[id].pts ? `Needs an operation of ${RACKETS[id].pts} steps. You have ${points(s)}.` : running(s).length >= slots(s) ? `You can only watch ${slots(s)} at once. Grow the operation.` : '');
export function openRacket(s, id) { away(s); if (!RACKETS[id]) fail('No such racket.'); const no = noRacket(s, id); if (no) fail(no); need(s, RACKETS[id].cost); s.clean = r2(s.clean - RACKETS[id].cost); s.rackets[id] = { level: 1, push: 'steady', since: s.day }; note(s, `Opened: ${RACKETS[id].name.toLowerCase()}.`, -RACKETS[id].cost, 'crime'); }
export function growRacket(s, id) { away(s); const x = s.rackets[id] || fail('It is not running.'), cost = levelCost(s, id) || fail('It is as big as it gets.'); need(s, cost); s.clean = r2(s.clean - cost); x.level++; note(s, `${RACKETS[id].name}: now at size ${x.level}.`, -cost, 'crime'); }
export function pushRacket(s, id, how) { if (!s.rackets[id] || !PUSH[how]) fail('No such setting.'); s.rackets[id].push = how; }
export function closeRacket(s, id) { away(s); if (!s.rackets[id]) fail('It is not running.'); delete s.rackets[id]; note(s, `Closed: ${RACKETS[id].name.toLowerCase()}.`, 0, 'crime'); }
export function racketMonday(s) {
  for (const id of running(s)) {
    const x = RACKETS[id], got = weeklyOf(s, id);
    if (rand(s) >= racketRisk(s, id)) { s.dirty.loose = r2(s.dirty.loose + got); note(s, `${x.name}: the week’s takings.`, got, 'dirty'); continue; }
    const fine = x.fine * s.rackets[id].level; s.court += fine;
    const man = manOf(s, id); if (man && man.loyal >= 25) { s.men = s.men.filter((m) => m !== man); if (--s.rackets[id].level < 1) delete s.rackets[id]; note(s, () => `Police raided the ${x.name.toLowerCase()}. ${man.name} took the fall for you, with a ${usd(fine)} fine.`, 0, 'bad'); }
    else if (shielded(s)) { if (--s.rackets[id].level < 1) delete s.rackets[id]; feel(s, -5); note(s, () => `Police raided the ${x.name.toLowerCase()}. Your people took it, but it is a size smaller${s.rackets[id] ? '' : ' and closed'}, with a ${usd(fine)} fine.`, 0, 'bad'); }
    else { delete s.rackets[id]; caught(s, x.name, YEARS[id]); note(s, () => `Police shut down the ${x.name.toLowerCase()} and found your name on the lease.`, 0, 'bad'); tell(s, { kind: 'caught', op: x.name, lost: got, fine }); }
  }
}

// ---- product lines: older products kept running next to the main one
export const LINE = { share: .6, heat: .008, from: 2 };
export const lineRoom = (s) => Math.max(0, s.trade.size - LINE.from + 1);
export const canLine = (s, tier) => !!s.ops.drug && s.ops.drug.tier !== tier && C.OPS[tier].slot === 'drug' && !s.lines.includes(tier) && s.lines.length < lineRoom(s);
export function addLine(s, tier) { away(s); if (barred(s)) fail(barred(s)); if (!canLine(s, tier)) fail(lineRoom(s) ? 'No room for another line.' : 'A second product needs a lock-up.'); need(s, C.OPS[tier].cost); s.clean = r2(s.clean - C.OPS[tier].cost); s.lines.push(tier); note(s, `Added ${C.OPS[tier].name.toLowerCase()} as a second line.`, -C.OPS[tier].cost, 'crime'); }
export function dropLine(s, tier) { s.lines = s.lines.filter((x) => x !== tier); }

// ---- washing money through companies
export const WASH = [['Off', 0, 0], ['A little', .1, .002], ['Plenty', .22, .008], ['All they can', .4, .025]], WASH_FEE = .12;
export const washCap = (s, id, sales) => Math.round(sales * WASH[s.biz[id]?.wash || 0][1]);
/** Mixes dirty cash into a company's takings. Returns what came out clean. */
export function washWeek(s, id, sales) {
  const w = s.biz[id]?.wash || 0, cap = washCap(s, id, sales), had = r2(s.dirty.loose + s.dirty.gun + s.dirty.drug); if (!w || cap < 1 || had < 1) return 0;
  let left = Math.min(cap, had); const total = left; for (const k of ['loose', 'gun', 'drug']) { const x = Math.min(left, s.dirty[k]); s.dirty[k] = r2(s.dirty[k] - x); left = r2(left - x); }
  if (rand(s) < WASH[w][2] * mod(s, 'bust')) { const fine = Math.round(total * .3); s.court += fine; caught(s, 'Money laundering', YEARS.wash); s.biz[id].wash = 0; note(s, `Auditors at ${C.FIRMS[id].name.toLowerCase()}. The money is gone.`, 0, 'bad'); tell(s, { kind: 'audit', op: C.FIRMS[id].name, lost: total, fine }); return 0; }
  const out = r2(total * (1 - WASH_FEE)); s.clean = r2(s.clean + out); note(s, `${C.FIRMS[id].name} washed ${usd(total)}.`, out, 'good'); return out;
}
export { stepOf, manOf };
