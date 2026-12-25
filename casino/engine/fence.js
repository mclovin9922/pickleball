// The prison at the end of the road, seen from the outside: a man at the fence, a number, and one run a week. No DOM.
import { r2, note, away, fail, feel, week, owe, usd, tasks } from './life.js';
import { caught } from './fate.js';
import { mod, learn } from './self.js';
import { areaOf } from './saga.js';

export const QUILL = { name: 'Marlow Quill', look: { build: 'lean', skin: '#a86f48', hair: 'buzz', hairColor: '#77736e', extra: 'none', beard: 'stubble', eyes: 'droopy', mark: 'scar', top: '#a4622c' } };
export const newFence = () => ({ met: 0, called: 0, ran: -1, done: 0 });
/** What one honest run is worth in each part of town. */
const PAY = [2200, 11000, 60000, 350000, 2.5e6, 2e7], KIT = .1;
const r = (name, line, x, years, needs, games) => ({ name, line, x, years, needs, games });
export const RUNS = {
  phone: r('A phone over the wall', 'One phone, one drone, one window with a towel in it.', 1, 2, 0, [['drone', 'phone']]),
  parcel: r('The heavy parcel', 'Tobacco, batteries, and something wrapped in foil. The drone does not like it.', 2.2, 4, 1, [['drone', 'parcel']]),
  van: r('The laundry van', 'You walk it in through the yard, inside the clean sheets.', 3.6, 6, 3, [['sneak', 'yard']]),
  man: r('Somebody comes out', 'Under the lights, over the yard, into the car. Then drive.', 9, 14, 5, [['sneak', 'out'], ['drive', 'getaway']]),
};
export const met = (s) => s.fence.met > 0, open = (s) => s.fence.called > 0;
export function meet(s) { away(s); if (s.where !== 'prison') fail('He is at the fence, out at the prison.'); if (!s.fence.met) { s.fence.met = s.day; note(s, 'A man behind the prison fence gave you a number.', 0, 'crime'); } }
export function call(s) { away(s); if (!met(s)) fail('You do not have the number.'); if (open(s)) fail('He said not to call twice.'); s.fence.called = s.day; note(s, 'Called the number. There is work at headquarters now.', 0, 'crime'); }
export const runPay = (s, id) => Math.round(PAY[areaOf(s)] * RUNS[id].x * mod(s, 'crime') / 50) * 50;
export const kit = (s, id) => Math.round(runPay(s, id) * KIT / 10) * 10;
export const noRun = (s, id) => { const x = RUNS[id]; return !open(s) ? 'Call the number first.' : s.office ? 'Not in this job.' : s.fence.ran === week(s) ? 'One run a week. The guards count.' : s.fence.done < x.needs ? `After ${x.needs} good run${x.needs > 1 ? 's' : ''}. You have ${s.fence.done}.` : tasks(s).length ? 'After today’s work.' : s.clean < kit(s, id) ? `The kit costs ${usd(kit(s, id))}.` : ''; };
/** Commits to this week's run, so there is no walking out of one that is going badly. */
export function begin(s, id) { away(s); const no = noRun(s, id); if (no) fail(no); const c = kit(s, id); s.fence.ran = week(s); s.clean = r2(s.clean - c); note(s, `${RUNS[id].name}: the kit.`, -c, 'crime'); }
export const MARK = { good: .6, lost: .35 };
/** play is 0 to 1. Good pays in full, a poor run loses the goods, and a bad one loses you. */
export function finish(s, id, play) {
  const x = RUNS[id], full = runPay(s, id); learn(s, 'nerve', .25); learn(s, 'hands', .1);
  if (play >= MARK.good) { const got = Math.round(full * (play > .92 ? 1.2 : 1)); s.fence.done++; owe(s, 'loose', got); feel(s, 3); note(s, `${x.name}: done. Paid on Monday.`, got, 'dirty'); return { how: play > .92 ? 'clean' : 'good', got }; }
  if (play >= MARK.lost) { feel(s, -3); note(s, `${x.name}: it never got there, and you did not stay to look.`, 0, 'crime'); return { how: 'lost', got: 0 }; }
  note(s, `${x.name}: the lights stopped on you.`, 0, 'bad'); caught(s, x.name, x.years); return { how: 'caught', got: 0, years: x.years };
}
