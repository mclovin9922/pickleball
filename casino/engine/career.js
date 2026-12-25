// The job as a ladder: a boss with an opinion, promotions, being fired, and looking for work. No DOM.
import { JOBS } from './jobs.js';
import { r2, rand, note, away, fail, feel, job, hoursLeft, spend, tasks, week, payday } from './life.js';
import { mod, learn } from './self.js';
import { sway, trustOf } from './people.js';

export const RANKS = [{ name: 'New hire', pay: 1 }, { name: 'Trusted hand', pay: 1.12, marks: 8, trust: 48 }, { name: 'Senior', pay: 1.28, marks: 22, trust: 54 }, { name: 'Supervisor', pay: 1.48, marks: 42, trust: 60 }, { name: 'Manager', pay: 1.75, marks: 68, trust: 66 }];
export const newCareer = () => ({ rank: 0, marks: 0, hunted: 0, offer: 0 });
export const rankOf = (s) => RANKS[s.career.rank];
export const nextRank = (s) => RANKS[s.career.rank + 1] || null;
export const wageOf = (s) => (job(s) ? job(s).gross * rankOf(s).pay * mod(s, 'wage') : 0);
/** Called after every shift: the boss sees it, and good work adds up. */
export function clocked(s, score) {
  s.career.marks = r2(s.career.marks + score * mod(s, 'career')); learn(s, 'hands', .05 + .1 * score); sway(s, 'boss', score >= .95 ? 1.5 : score >= .6 ? .7 : score < .4 ? -4 : 0);
}
export const canRise = (s) => { const n = nextRank(s); return !!n && !!job(s) && s.career.marks >= n.marks && trustOf(s, 'boss') >= n.trust; };
export function promote(s) { away(s); if (!canRise(s)) fail('Not yet.'); s.career.rank++; feel(s, 18); note(s, `Promoted: ${rankOf(s).name.toLowerCase()}.`, 0, 'good'); return rankOf(s); }
/** The boss has had enough. Checked every night. */
export function firing(s) { if (!job(s) || trustOf(s, 'boss') > 3) return false; const t = job(s).title.toLowerCase(); lose(s); feel(s, -20); note(s, `Fired from the ${t} job.`, 0, 'bad'); return t; }
export function lose(s) { payday(s); s.roll = 0; s.career = { ...newCareer(), hunted: s.career.hunted }; s.people.boss.trust = 45; }
/** An evening hour of asking around. Brains and what you have done before decide how good the offer is. */
export function lookForWork(s) {
  away(s); if (s.quit || s.office) fail('You are done with bosses.'); if (tasks(s).length) fail('After today’s work.'); if (s.career.hunted === week(s)) fail('You asked everywhere this week.'); if (s.evening || hoursLeft(s) < 1) fail('Everything is shut.');
  spend(s, 1); s.career.hunted = week(s); learn(s, 'brains', .1); s.career.offer = Math.max(1, Math.min(36, Math.round(1 + rand(s) * 16 + s.skill.brains * 1.5 + s.career.marks / 8 + s.career.rank * 2))); return s.career.offer;
}
export function takeJob(s, yes) { const n = s.career.offer || fail('No offer.'); s.career.offer = 0; if (!yes) return; payday(s); s.roll = n; s.career = { ...newCareer(), hunted: s.career.hunted }; s.people.boss.trust = 45; s.done.job = true; feel(s, 6); note(s, `New job: ${JOBS[n - 1].title.toLowerCase()}. You start tomorrow.`, 0, 'good'); }
