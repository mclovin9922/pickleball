// Your page: one post a day, followers, sponsors, and what happens when the wrong post goes viral. No DOM.
import * as C from './config.js';
import { r2, rand, note, away, fail, week, seize, owe } from './life.js';
import { opYears } from './law.js';
import { caught, tell } from './fate.js';
import { incomeBoost } from './family.js';
import { strip } from './trade.js';
import { mod } from './self.js';

const P = C.PAGE, between = (s, [a, b]) => a + Math.floor(rand(s) * (b - a + 1));
export const running = (s) => ['drug', 'gun'].filter((k) => s.ops[k]);
export const posted = (s) => s.page.last === s.day;
export const sponsor = (s) => P.deals[s.page.deal - 1] || null;
export const nextDeal = (s) => P.deals[s.page.deal] || null;
/** What a kind of post ('safe', 'risky' or 'boom') can gain right now, as [least, most]. */
export const reach = (s, kind) => P[kind].map((x, i) => Math.round((x + s.page.followers * P.share[kind][i]) * mod(s, 'fans')));
/** Posts once a day. Returns { gain, viral, busted }. A risky post needs a crime running, and shows it. */
export function post(s, risky) {
  away(s); const g = s.page, ops = running(s);
  if (posted(s)) fail('One post a day. People get bored.');
  if (risky && !ops.length) fail('You have nothing risky to show.');
  const viral = risky && rand(s) < P.viral, busted = viral && rand(s) < P.caught;
  const gain = busted ? 0 : between(s, reach(s, viral ? 'boom' : risky ? 'risky' : 'safe')), lines = P.lines[risky ? 'risky' : 'safe'];
  const text = lines[Math.floor(rand(s) * lines.length)];
  g.last = s.day; g.posts = [{ day: s.day, text, gain, viral, busted, likes: Math.round((g.followers + 2 * gain) * (.2 + rand(s) * .5) * (viral ? 9 : 1)) + 1 }, ...g.posts].slice(0, 12);
  if (busted) {
    const slot = ops[Math.floor(rand(s) * ops.length)], o = C.OPS[s.ops[slot].tier], lost = seize(s, slot), years = opYears(s, slot);
    s.ops[slot] = null; s.heat[slot] = 0; const gone = strip(s); s.fines = { amount: (s.fines?.amount || 0) + o.fine, weeks: P.fineWeeks }; caught(s, `Running ${o.name.toLowerCase()}`, years);
    note(s, `Your post went viral, and the police saw it. The ${o.name.toLowerCase()} operation is shut down.`, -lost, 'bad');
    tell(s, { kind: 'raid', op: o.name, lost, fine: o.fine, gone });
  } else note(s, `${viral ? 'Your post went viral' : 'Posted to your page'}. ${gain.toLocaleString('en-US')} new followers.`, 0, viral ? 'good' : 'home');
  follow(s, gain, viral && !busted);
  return { gain, viral, busted };
}
/** New followers from anywhere, a post or a fight. Signs every sponsor they are enough for. */
export function follow(s, gain, viral = false) {
  const g = s.page, deals = []; g.followers = Math.min(P.max, g.followers + gain);
  while (nextDeal(s) && g.followers >= nextDeal(s).at) {
    const d = nextDeal(s); g.deal++; deals.push(d); owe(s, 'clean', d.bonus); note(s, `${d.brand} signed you: ${d.at.toLocaleString('en-US')} followers. Paid on Monday.`, d.bonus, 'good');
  }
  if (viral || deals.length) tell(s, { kind: 'page', gain: viral ? gain : 0, bonus: deals.reduce((t, d) => t + d.bonus, 0), brand: deals.at(-1)?.brand, weekly: deals.at(-1)?.weekly });
}
export function pageMonday(s) { const d = sponsor(s); if (!d) return; const x = r2(d.weekly * incomeBoost(s)); s.clean = r2(s.clean + x); note(s, `Sponsorship from ${d.brand}.`, x, 'good'); }
/** A paid week takes one off a viral bust's fine; after the last it is cleared. */
export const fineWeek = (s) => { if (s.fines && !--s.fines.weeks) s.fines = null; };
