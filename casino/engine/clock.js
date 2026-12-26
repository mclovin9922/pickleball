// The turning day. s.clock is minutes since midnight and runs past 24:00 into the small hours. Only lives that have a clock use any of this:
// without one a day still waits for you, as it does in the older pages. No DOM. The page moves the clock while you are on your feet.
import { r2, rand, note, need, feel, usd, week, weekday, job, tasks, payday } from './life.js';
import { sway } from './people.js';
import { areaOf } from './saga.js';

/** Up at 7, on your face at 3. A shift is 8 hours: on time by 10, docked after that, and gone by 2 in the afternoon. */
export const DAY = { wake: 420, opens: 540, late: 600, shut: 840, shift: 480, end: 1620, warn: 1500, danger: 1380 };
/** When dusk and night fall in spring, summer, fall and winter. */
export const LIGHT = [[1080, 1260], [1200, 1350], [1050, 1230], [960, 1140]];
const seasonAt = (s) => (s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0);
export const on = (s) => s.clock != null && !s.jail && !s.office && !s.over;
export const falls = (s) => LIGHT[seasonAt(s)];
export const light = (s) => { const [d, n] = falls(s); return s.clock < d ? 'day' : s.clock < n ? 'dusk' : 'night'; };
/** How dark it is, 0 to 1, for the sky. Dusk goes to .5, and an hour into the night it is as dark as it gets. */
export const dim = (s) => { const [d, n] = falls(s), t = s.clock; return t < d ? 0 : t < n ? .5 * (t - d) / (n - d) : Math.min(1, .5 + (t - n) / 120); };
export const clockOf = (t) => { const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const pass = (s, min) => { if (s.clock != null) s.clock = Math.min(DAY.end, s.clock + min); };
export const until = (s, t) => { if (s.clock != null) s.clock = Math.max(s.clock, Math.min(DAY.end, t)); };
/** The share of today's pay you have lost by not being there yet. */
export const lateBy = (s) => (on(s) ? Math.max(0, Math.min(.5, (s.clock - DAY.late) / DAY.shift)) : 0);
export const missedWork = (s) => on(s) && s.clock > DAY.shut;
/** Clocks you in and out: the day jumps to the end of the shift. Called by life.js. */
export function workday(s) { if (on(s)) s.clock = Math.min(DAY.end, Math.max(s.clock, DAY.opens) + DAY.shift); }
/** Nobody skips a day: bed opens at 6 in the evening, or once you have used up your free hours. */
export const canBed = (s) => !on(s) || s.evening || s.clock >= 1080;
/** Settles what you slept through. Called by sleep() once nothing else is in the way. */
export function tally(s, due) {
  if (!on(s)) return;
  for (const k of due) if (k !== 'job') { s.done[k] = true; note(s, 'Nobody made the drop, so nobody paid for it.', 0, 'bad'); }
  if (due.includes('job')) { sway(s, 'boss', -5); note(s, 'You never turned up for work. No pay today, and Marge wrote it down.', 0, 'bad'); }
  if (weekday(s) === 4 && s.earned) payday(s);
}
/** Opening hours. Anywhere not listed never shuts. */
export const HOURS = { florist: [8, 19], tvs: [9, 20], hardware: [8, 19], shoes: [9, 19], fish: [7, 17], tailor: [9, 19], keys: [9, 18], dentist: [9, 18], doctor: [7, 20], pell: [9, 20], diner: [11, 27], liquor: [10, 27], bingo: [13, 26], fortunes: [11, 27] };
export const isOpen = (s, key) => { const h = HOURS[key]; return !h || !on(s) || (s.clock >= h[0] * 60 && s.clock < h[1] * 60); };
export const opensAt = (key) => clockOf(HOURS[key][0] * 60);

/** After 11, on foot, in the first three towns: at most one a night. */
export const MUG = { odds: .1, areas: 3, share: .06, floor: 15, cap: [90, 250, 700], run: .45 };
export const prowler = (s) => { const a = areaOf(s); return on(s) && !s.bureau && light(s) === 'night' && s.clock >= DAY.danger && a < MUG.areas && s.mugged !== s.day && s.clean >= MUG.floor && rand(s) < MUG.odds; };
export const wants = (s) => Math.round(Math.max(MUG.floor, Math.min(MUG.cap[areaOf(s)] || 90, s.clean * MUG.share)));
export const runOdds = (s) => Math.min(.85, MUG.run + s.skill.hands * .04 + (s.flags.kicks ? .15 : 0) + (s.box?.joined ? .08 : 0));
export function handOver(s) { const x = wants(s); s.mugged = s.day; need(s, x); s.clean = r2(s.clean - x); feel(s, -3); note(s, 'Someone wanted your wallet more than you did.', -x, 'bad'); return x; }
export function legIt(s) { const ok = rand(s) < runOdds(s), x = Math.min(Math.floor(s.clean), wants(s) * 2); s.mugged = s.day; if (ok) { feel(s, 3); note(s, 'You outran a man with a knife.', 0, 'home'); return { ok, x: 0 }; } s.clean = r2(s.clean - x); feel(s, -7); s.stress = Math.min(95, s.stress + 4); note(s, 'You ran. They were faster.', -x, 'bad'); return { ok, x }; }
/** What it costs to be found asleep on the pavement at 3 in the morning. Called after sleep(). */
export function rough(s, outside) {
  if (s.clock == null || s.over) return 0; s.clock = 570; feel(s, -7); s.stress = Math.min(95, s.stress + 3); const x = outside ? Math.floor(Math.min(MUG.cap[Math.min(2, areaOf(s))], s.clean * .04)) : 0;
  if (x) s.clean = r2(s.clean - x); note(s, outside ? 'You woke up on a bench, with a pigeon and without some of your money.' : 'You fell asleep in your shoes, and slept late.', -x, 'bad'); return x;
}
