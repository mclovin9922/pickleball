// The job as a ladder: a boss with an opinion, promotions, being fired, and looking for work. No DOM.
import { JOBS } from './jobs.js';
import { r2, rand, note, away, fail, feel, job, hoursLeft, spend, tasks, week, payday, work } from './life.js';
import { mod, learn, odds } from './self.js';
import { sway, trustOf } from './people.js';
import { duty, salary, rank as badge, COVER } from './bureau.js';

export const RANKS = [{ name: 'New hire', pay: 1 }, { name: 'Trusted hand', pay: 1.12, marks: 8, trust: 48 }, { name: 'Senior', pay: 1.28, marks: 22, trust: 54 }, { name: 'Supervisor', pay: 1.48, marks: 42, trust: 60 }, { name: 'Manager', pay: 1.8, marks: 62, trust: 64 }, { name: 'Director', pay: 2.5, marks: 88, trust: 68 }, { name: 'Partner', pay: 3.6, marks: 120, trust: 72 }];
/** From Senior up you choose what kind of professional you are. `mod` counts while you hold the job. */
export const TRACKS = {
  star: { name: 'High flyer', line: 'Paid 25% more. The boss expects it, and trust comes slower.', mod: { wage: 1.25 } },
  own: { name: 'Own hours', line: 'Full pay for four shifts. Wednesdays are yours.', mod: {} },
  inside: { name: 'Inside track', line: 'The job hides the other one: 15% more from crime, 25% fewer busts.', mod: { crime: 1.15, bust: .75 } },
};
/** Shifts a week your team can work for you, by rank, and the bonus for a week averaging 80% or better. */
export const TEAM = [0, 0, 0, 1, 2, 3, 5], BONUS = [0, 0, .05, .1, .15, .2, .3], TARGET = .8, LEGACY = .02, RAISE = { step: .06, max: 5, shifts: 10 };
export const careerMods = (s) => (!s.career ? null : s.quit ? { mod: { biz: 1 + LEGACY * (s.legacy || 0) }, add: {} } : s.career.track && s.roll ? { mod: TRACKS[s.career.track].mod, add: {} } : null);
export const newCareer = () => ({ rank: 0, marks: 0, hunted: 0, offer: 0, track: null, raises: 0, sent: 0, sentWeek: 0, sum: 0, count: 0 });
export const rankOf = (s) => RANKS[s.career.rank];
export const nextRank = (s) => RANKS[s.career.rank + 1] || null;
export const wageOf = (s) => (s.bureau ? salary(s) * mod(s, 'wage') : job(s) ? job(s).gross * rankOf(s).pay * (1 + RAISE.step * (s.career.raises || 0)) * mod(s, 'wage') : 0);
/** Called after every shift: the boss sees it, and good work adds up. */
export function clocked(s, score) {
  if (s.bureau) return duty(s, score);
  s.career.sum = r2((s.career.sum || 0) + score); s.career.count = (s.career.count || 0) + 1;
  s.career.marks = r2(s.career.marks + score * mod(s, 'career')); learn(s, 'hands', .05 + .1 * score); sway(s, 'boss', (score >= .95 ? 1.5 : score >= .6 ? .7 : score < .4 ? -4 : 0) * (s.career.track === 'star' && score >= .4 ? .6 : 1));
}
export const canRise = (s) => { const n = nextRank(s); return !!n && !!job(s) && !s.bureau && s.career.marks >= n.marks && trustOf(s, 'boss') >= n.trust; };
export function promote(s) { away(s); if (!canRise(s)) fail('Not yet.'); s.career.rank++; feel(s, 18); note(s, `Promoted: ${rankOf(s).name.toLowerCase()}.`, 0, 'good'); return rankOf(s); }
export function chooseTrack(s, k) { away(s); if (!TRACKS[k]) fail('No such path.'); if (s.career.rank < 2 || !job(s)) fail('That comes with Senior.'); if (s.career.track) fail('You chose already.'); s.career.track = k; note(s, `${TRACKS[k].name}. ${TRACKS[k].line}`, 0, 'good'); }
export const shiftsAWeek = (s) => (s.career.track === 'own' ? 4 : 5);
/** The average so far this week, and what it would pay on Friday. */
export const average = (s) => (s.career.count ? s.career.sum / s.career.count : 0);
export const bonusRate = (s) => (average(s) >= TARGET ? BONUS[s.career.rank] : 0);
export function payBonus(s) { const c = s.career, x = r2(s.earned * bonusRate(s)); c.sum = c.count = 0; if (x) { s.earned = r2(s.earned + x); note(s, 'Bonus for a strong week, before tax.', x, 'good'); } }
export const teamLeft = (s) => (job(s) ? Math.max(0, (s.bureau ? COVER[badge(s)] : TEAM[s.career.rank]) - (s.career.sentWeek === week(s) ? s.career.sent : 0)) : 0);
/** Your people do the shift. Returns the pay. */
export function sendTeam(s) { away(s); if (!tasks(s).includes('job')) fail('No shift to hand over.'); if (!teamLeft(s)) fail(s.bureau ? 'They have covered all they can this week.' : s.career.rank < 3 ? 'That comes with Supervisor.' : 'They have done their share this week.'); if (s.career.sentWeek !== week(s)) { s.career.sentWeek = week(s); s.career.sent = 0; } s.career.sent++; return work(s, .8); }
export const raiseOdds = (s) => Math.min(.9, odds(s, 'charm', 3 + (s.career.raises || 0), trustOf(s, 'boss')) - (average(s) && average(s) < .6 ? .2 : 0));
export const noRaise = (s) => (!job(s) ? 'No job.' : (s.career.raises || 0) >= RAISE.max ? 'As high as this job goes.' : s.career.askedAt != null && s.career.marks - s.career.askedAt < RAISE.shifts ? `Work ${Math.ceil(RAISE.shifts - (s.career.marks - s.career.askedAt))} more good shifts first.` : '');
export function askRaise(s) { away(s); const no = noRaise(s); if (no) fail(no); const ok = rand(s) < raiseOdds(s); s.career.askedAt = s.career.marks; learn(s, 'charm', .2); if (ok) { s.career.raises = (s.career.raises || 0) + 1; feel(s, 10); note(s, `A raise: ${Math.round(RAISE.step * 100)}% more, every week.`, 0, 'good'); } else { sway(s, 'boss', -5); feel(s, -4); note(s, 'You asked for a raise. She looked at the clock.', 0, 'bad'); } return ok; }
/** The boss has had enough. Checked every night. */
export function firing(s) { if (!job(s) || s.bureau || trustOf(s, 'boss') > 3) return false; const t = job(s).title.toLowerCase(); lose(s); feel(s, -20); note(s, `Fired from the ${t} job.`, 0, 'bad'); return t; }
export function lose(s) { payday(s); s.roll = 0; s.career = { ...newCareer(), hunted: s.career.hunted }; s.people.boss.trust = 45; }
/** An evening hour of asking around. Brains and what you have done before decide how good the offer is. */
export function lookForWork(s) {
  away(s); if (s.bureau) fail('You have a job. It has a badge.'); if (s.quit || s.office) fail('You are done with bosses.'); if (tasks(s).length) fail('After today’s work.'); if (s.career.hunted === s.day) fail('You asked everywhere today.'); if (s.evening || hoursLeft(s) < 1) fail('Everything is shut.');
  spend(s, 1); s.career.hunted = s.day; learn(s, 'brains', .1); s.career.offer = Math.max(1, Math.min(36, Math.round(1 + rand(s) * 16 + s.skill.brains * 1.5 + s.career.marks / 8 + s.career.rank * 2))); return s.career.offer;
}
export function takeJob(s, yes) { const n = s.career.offer || fail('No offer.'); s.career.offer = 0; if (!yes) return; payday(s); s.roll = n; s.career = { ...newCareer(), hunted: s.career.hunted }; s.people.boss.trust = 45; s.done.job = true; feel(s, 6); note(s, `New job: ${JOBS[n - 1].title.toLowerCase()}. You start tomorrow.`, 0, 'good'); }
