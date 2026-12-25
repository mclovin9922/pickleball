// Being charged, the trial, probation, and life on the run. What happens after a conviction is in prison.js. No DOM.
import { isLand } from './abroad.js';
import { r2, rand, note, need, fail, feel } from './life.js';
import { sway } from './people.js';
import { jail } from './prison.js';

/** Years for each kind of crime. Bigger drug operations get more. */
export const YEARS = { weed: 2, acid: 3, ecstasy: 5, cocaine: 8, meth: 10, guns: 12, chop: 2, numbers: 1, cards: 2, protect: 5, fakes: 3, skim: 4, print: 8, docks: 7, book: 5, planes: 14, arms: 18, pawn: 4, jewel: 7, van: 12, vault: 18, cage: 22, mint: 30, wash: 5 };
export const COUNSEL = { court: ['Court lawyer', 0, .06, 0], sharp: ['A sharp lawyer', 1500, .25, .15], best: ['The best there is', 12000, .45, .3] };
export const PLEA = .6, TALK = .25, PROBATION = { years: 3, days: 56 }, PAPERS = 150000;
export const opYears = (s, slot) => Math.round(YEARS[s.ops[slot].tier] * (slot === 'drug' ? 1 + .1 * s.trade.size : 1));
/** Puts a charge to the player. With two at once, the heavier one goes to court. Presidents are never charged. */
export function book(s, name, years) {
  if (s.office || s.jail || s.over) return; const c = { name, years: years === 'life' ? 99 : years, life: years === 'life' };
  if (!s.charge || c.years > s.charge.years) s.charge = c;
}
export const lawyerCost = (s, k) => COUNSEL[k][1] * Math.min(30, s.charge.years);
export const walkOdds = (s, k) => Math.max(.02, Math.min(.75, (COUNSEL[k][2] + (s.hill?.retainer ? .15 : 0) + .01 * (s.skill.charm - 3) - .03 * Math.min(6, Math.max(0, s.record - 1))) * (s.charge.life ? .7 : 1)));
export const term = (s, how, k = 'court') => r2(how === 'talk' ? s.charge.years * TALK : how === 'plead' ? s.charge.years * PLEA : s.charge.years * (1 - COUNSEL[k][3]));
/** A first small offence never sees the inside of a cell. */
export const lenient = (s) => !s.charge.life && s.charge.years <= PROBATION.years && s.record <= 1 && s.day >= s.probation;
/** how: 'fight' with a lawyer, 'plead', 'talk' (name names), or 'probation'. Returns what the judge said. */
export function trial(s, how, k = 'court') {
  const c = s.charge || fail('There is no case.');
  if (how === 'probation') { if (!lenient(s)) fail('Not this time.'); s.charge = null; s.probation = s.day + PROBATION.days; note(s, `Eight weeks’ probation for ${c.name.toLowerCase()}. Next time it is prison.`, 0, 'bad'); return { free: true, probation: true }; }
  if (c.life && how !== 'fight') fail('Nobody offers a deal on this one.');
  if (how === 'fight') {
    const cost = lawyerCost(s, k); if (cost) { need(s, cost); s.clean = r2(s.clean - cost); }
    const odds = walkOdds(s, k); if (s.hill) s.hill.retainer = 0; if (rand(s) < odds) { s.charge = null; feel(s, 25); note(s, `Not guilty: ${c.name.toLowerCase()}.`, -cost, 'good'); return { free: true, cost }; }
    if (cost) note(s, 'Paid the lawyer. It was not enough.', -cost, 'bad');
  }
  const years = c.life ? Infinity : term(s, how, k); if (how === 'talk') { sway(s, 'cricket', -40); s.men = []; }
  s.charge = null; jail(s, c, years, how === 'talk'); return { free: false, years, life: c.life };
}

// ---- on the run
/** Each week out there, somebody may know the face from the news. */
export const spotted = (s) => (s.fugitive && !isLand(s.where) ? .04 + s.heat2 / 100 * .06 : 0);
export function fugitiveMonday(s) { if (!s.fugitive || s.charge || rand(s) >= spotted(s)) return; note(s, 'Someone at a petrol station knew your face from the news.', 0, 'bad'); s.fugitive = false; s.record++; feel(s, -20); jail(s, { name: 'Escape', years: 99, life: true }, Infinity, false); }
export function newPapers(s) { if (!s.fugitive) fail('Nobody is looking for you.'); need(s, PAPERS); s.clean = r2(s.clean - PAPERS); s.fugitive = false; feel(s, 20); note(s, 'New papers, new prints, and an old friend at the county office. The escape never happened.', -PAPERS, 'good'); }
