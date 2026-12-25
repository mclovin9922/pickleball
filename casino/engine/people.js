// Eight people who remember what you did: trust, favours, and the rival who keeps score. No DOM.
import { r2, rand, note, away, fail, feel, usd, week, tasks, work, hoursLeft, spend, job, netWorth } from './life.js';
import { mod, learn } from './self.js';
import { lived } from './saga.js';

const p = (name, role, about, look, favour, gives) => ({ name, role, about, look, favour, gives });
const L = (build, skin, hair, hairColor, extra, top) => ({ build, skin, hair, hairColor, extra, top });
export const PEOPLE = {
  boss: p('Marge Delacroix', 'Your boss', 'Counts minutes. Never forgets one.', L('curvy', '#d9a47c', 'updo', '#7c2f1d', 'glasses', '#5a1c1a'), 'Ask for a paid day off', 'Your next shift is done and paid.'),
  teddy: p('Teddy Marsh', 'Works beside you', 'Good company, bad with money.', L('broad', '#e8c3a6', 'crop', '#94693a', 'stubble', '#26354a'), 'Ask to borrow some cash', 'A loan he never asks back.'),
  okafor: p('Mrs. Okafor', 'Next door', 'Sees everything from the second-floor window.', L('curvy', '#452a1c', 'afro', '#15110f', 'earrings', '#2b3f38'), 'Eat at her table', 'A big lift to mood and stress.'),
  rosa: p('Rosa Linden', 'Runs the bar at the corner', 'Pours heavy, listens harder.', L('lean', '#bd8257', 'waves', '#15110f', 'earrings', '#23282c'), 'Ask what she has heard', 'A head start on your next heist.'),
  voss: p('Det. Harlan Voss', 'Police, fourteenth precinct', 'Tired, patient, and not yet bought.', L('broad', '#94603b', 'slick', '#33211a', 'moustache', '#8a7a5f'), 'Ask for a quiet week', 'Bust chances halved until Monday.'),
  cricket: p('Cricket', 'Knows where to get it', 'Talks fast, disappears faster.', L('lean', '#e8c3a6', 'buzz', '#94693a', 'none', '#6a4a2f'), 'Ask for the good stuff', 'Crime pays 30% more until Monday.'),
  sam: p('Sam Bellamy', 'Your oldest friend', 'Knew you before any of this.', L('lean', '#6b4229', 'locs', '#15110f', 'beard', '#33608f'), 'Talk until it is light', 'Takes 25 off your stress.'),
  crane: p('Julian Crane', 'Your rival', 'Started the same week as you, and lets everyone know it.', L('broad', '#e8c3a6', 'slick', '#33211a', 'none', '#15110f'), 'Trade a stock tip', 'You see next week’s market early.'),
};
// what each of them is known by, on the paper page
for (const [k, head, wear] of [['boss', 'long', 'turtleneck'], ['teddy', 'pear', 'hoodie'], ['okafor', 'round', 'shawl'], ['rosa', 'heart', 'fur'], ['voss', 'block', 'braces'], ['cricket', 'egg', 'scarf'], ['sam', 'long', 'turtleneck'], ['crane', 'heart', 'overcoat']]) Object.assign(PEOPLE[k].look, { head, wear });
export const newPeople = () => Object.fromEntries(Object.keys(PEOPLE).map((k) => [k, { trust: k === 'crane' ? 25 : k === 'voss' ? 30 : k === 'sam' ? 65 : 45, rang: 0, asked: 0, gone: false }]));
export const trustOf = (s, k) => s.people[k].trust;
/** Moves someone's opinion of you. Traits make it climb faster or slower; it always falls at full speed. */
export function sway(s, k, d) { const q = s.people[k]; if (!q || q.gone) return; q.trust = Math.max(0, Math.min(100, r2(q.trust + (d > 0 ? d * mod(s, 'trust') : d)))); }
export const known = (s, k) => !s.people[k].gone && !(k === 'boss' && !job(s)) && !(k === 'teddy' && !job(s) && !s.quit);
export const FAVOUR = { need: 60, cost: 18, call: 7 };
export function ring(s, k) {
  away(s); const q = s.people[k]; if (!known(s, k)) fail('They do not pick up.'); if (q.rang === week(s)) fail('You already caught up this week.'); if (tasks(s).length) fail('After work.'); if (s.evening || hoursLeft(s) < 1) fail('Too late to call.');
  q.rang = week(s); spend(s, 1); sway(s, k, FAVOUR.call); learn(s, 'charm', .12); feel(s, 4); s.social = s.day; note(s, `Caught up with ${PEOPLE[k].name}.`, 0, 'home');
}
/** Why a favour is not on offer, or ''. */
export const noFavour = (s, k) => { const q = s.people[k]; return !known(s, k) ? 'Gone.' : q.asked === week(s) ? 'Once a week is enough.' : q.trust < FAVOUR.need ? `Needs ${FAVOUR.need} trust.` : k === 'boss' && !tasks(s).includes('job') ? 'Only on a working day, before your shift.' : k === 'crane' && !s.market ? 'Only once you trade.' : ''; };
export function askFavour(s, k) {
  away(s); const no = noFavour(s, k); if (no) fail(no); const q = s.people[k]; q.asked = week(s); q.trust = r2(q.trust - FAVOUR.cost);
  if (k === 'boss') { work(s, .8); return 'Paid, and nobody clocked you in.'; }
  if (k === 'teddy') { const x = Math.round(Math.max(200, Math.min(20000, netWorth(s) * .04)) / 50) * 50; s.clean = r2(s.clean + x); note(s, 'Teddy lent you some money.', x, 'good'); return `${usd(x)}, no questions.`; }
  if (k === 'okafor') { feel(s, 22); s.stress = Math.max(0, s.stress - 15); s.social = s.day; note(s, 'Dinner at Mrs. Okafor’s table. Seconds were not optional.', 0, 'home'); return 'Seconds were not optional.'; }
  if (k === 'rosa') { s.lead = Math.min(2, (s.lead || 0) + 1); note(s, 'Rosa told you which doors do not lock properly.', 0, 'crime'); return 'Your next heist starts with a head start.'; }
  if (k === 'voss') { s.shade = week(s); note(s, 'Voss owes you a quiet week.', 0, 'crime'); return 'Bust chances are halved until Monday.'; }
  if (k === 'cricket') { s.rush = week(s); note(s, 'Cricket came through with the good stuff.', 0, 'crime'); return 'Crime pays 30% more until Monday.'; }
  if (k === 'sam') { s.stress = Math.max(0, s.stress - 25); feel(s, 10); s.social = s.day; note(s, 'Sat on the step with Sam until it got light.', 0, 'home'); return 'You feel lighter.'; }
  s.market.tip = week(s); note(s, 'Crane showed you his hand, for once.', 0, 'stock'); return 'Look at the market. You can see Monday.';
}
/** What the rival is worth. He never sleeps, and he never has a bad month. */
export const craneWorth = (s) => Math.round(4000 * 1.075 ** Math.min(260, lived(s)));
/** People drift towards forgetting you, slowly, and what you do is noticed. */
export function peopleMonday(s) {
  for (const k in s.people) { const q = s.people[k]; if (!q.gone && q.rang < week(s) - 3 && q.trust > 40) q.trust = r2(q.trust - 1); }
  const ahead = netWorth(s) > craneWorth(s); if (ahead !== s.ahead) { if (s.ahead !== null && week(s) > 2) note(s, ahead ? 'You passed Julian Crane. He has already heard.' : 'Julian Crane is worth more than you again. He made sure you know.', 0, ahead ? 'good' : 'bad'); if (ahead && s.ahead !== null) feel(s, 8); s.ahead = ahead; }
}
/** Someone who trusts you badly enough talks. Used by heists. */
export const rats = (s, k) => { const q = s.people[k]; return q.trust < 55 && rand(s) < .1; };
