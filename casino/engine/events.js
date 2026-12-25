// The big sporting nights: every fifth day there is a fight card for boxers, and a main event anybody can watch or bet on. No DOM.
import { r2, rand, note, usd, away, need, feel, spend, hoursLeft, tasks } from './life.js';
import { enter, leave, stake, pay, floorMax, shownOut } from './casino.js';
import { EDGE } from './house.js';
import { EVERY } from './config.js';

const fail = (m) => { throw new Error(m); };
export const isEvent = (s) => s.day % EVERY === 0;
export const daysTo = (s, day = s.day) => (EVERY - day % EVERY) % EVERY;
export const BIG = 5, HOURS = 2; // the most on a main event, in table limits; what watching it costs of your evening
const NAMES = ['Harbor', 'Ironvale', 'Calder', 'Northgate', 'Saltmarsh', 'Vantor', 'Redcliff', 'Millbrook'], NICK = ['Foxes', 'Anchors', 'Royals', 'Hammers', 'Saints', 'Pilots', 'Ravens', 'Hornets'];
const FIGHTERS = ['“Tin” Molloy', 'Costa Varga', 'Big Lyle Ames', '“Sunday” Pike', 'Rook Danner', 'Ansel Krol', '“The Clerk” Webb', 'Ike Marsh'], HORSES = ['Dusty Ledger', 'Second Mortgage', 'Lady Alibi', 'Quiet Uncle', 'Tuesday Again', 'Borrowed Suit', 'No Comment', 'Good Intentions'];
const KINDS = [
  { id: 'fight', name: 'The title fight', pick: FIGHTERS, n: 2, beats: ['Neither of them wants to go first.', 'A cut opens. The front row leans back.', 'Somebody’s corner is throwing things, and not towels.', 'The bell goes, and one of them does not hear it.'] },
  { id: 'cup', name: 'The cup final', pick: null, n: 2, beats: ['Ten minutes in, and the grass has done most of the running.', 'It hits the post. A man near you takes off his hat for good.', 'Level, with everything still to play for.', 'A corner in the last minute. Nobody breathes.'] },
  { id: 'derby', name: 'The Harbor Derby', pick: HORSES, n: 4, beats: ['They are off. One of them is off in the wrong direction.', 'Four across at the far turn.', 'The favorite looks over its shoulder, which horses do not do.', 'Down the straight, and the whole stand is on its feet.'] },
  { id: 'game', name: 'The big game', pick: null, n: 2, beats: ['The home side starts fast and tired.', 'Half time. The band plays something nobody asked for.', 'Three lead changes in a minute.', 'One shot left, and nobody wants it.'] },
];
const hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; const x = h ^ (h >>> 13); return (x >>> 0) / 4294967296; }; };
const mix = (list, r) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** The main event on a day, or on the next event day. The same day always gives the same card. */
export function fixture(s, day = s.day + daysTo(s)) {
  const r = hash(`${s.id}:${day}`), k = KINDS[(day / EVERY + 3) % KINDS.length | 0], a = mix(k.pick || NAMES, r), b = mix(NICK, r), w = Array.from({ length: k.n }, () => .55 + r()), t = w.reduce((x, y) => x + y, 0);
  return { day, id: k.id, name: k.name, beats: k.beats, sides: w.map((x, i) => ({ name: k.pick ? a[i] : `${a[i]} ${b[i]}`, p: x / t, pays: Math.floor(EDGE / (x / t) * 100) / 100 })) };
}
const mine = (s) => (s.sport?.day === s.day ? s.sport : null);
export const betOn = (s) => mine(s)?.side ?? null;
export const wasThere = (s) => !!mine(s)?.watched;
export const topBet = (s) => floorMax(s) * BIG;
export const ticket = (s) => Math.max(20, Math.round(floorMax(s) * .08 / 5) * 5);
export const over = (s) => !!mine(s)?.won;
/** Watches it, bets on it, or both. `side` null is just watching. Settled there and then. */
export function attend(s, { side = null, amount = 0, seat = false } = {}) {
  away(s); if (!isEvent(s)) fail('There is nothing on tonight.'); if (mine(s)) fail('It is over. The floor is being swept.'); if (side === null && !seat) fail('Pick a side, or a seat.');
  const f = fixture(s, s.day); amount = r2(amount);
  if (seat) { if (tasks(s).length) fail('You have work to finish first.'); if (s.evening || hoursLeft(s) < HOURS) fail(`Going takes ${HOURS} free hours.`); }
  if (side !== null) { if (!f.sides[side]) fail('Nobody by that name tonight.'); if (!(amount > 0)) fail('Place a bet first.'); if (amount > topBet(s)) fail(`The most they take on this is ${usd(topBet(s))}.`); if (shownOut(s)) fail('They will not take your bet tonight.'); }
  if (seat) need(s, ticket(s));
  let back = 0, u = rand(s), won = f.sides.findIndex((x) => (u -= x.p) < 0); if (won < 0) won = f.sides.length - 1;
  if (side !== null) { enter(s); try { stake(s, amount); } catch (e) { leave(s); throw e; } back = side === won ? r2(amount * f.sides[side].pays) : 0; if (back) pay(s, back); leave(s); if (/^Stepped|^Left/.test(s.log.at(-1)?.text)) s.log.pop(); }
  if (seat) { const c = ticket(s), x = Math.min(c, s.clean); s.clean = r2(s.clean - x); feel(s, 14); s.stress = Math.max(0, s.stress - 12); s.social = s.day; spend(s, HOURS); note(s, `A seat at ${f.name.toLowerCase()}.`, -x, 'home'); }
  s.sport = { day: s.day, side, amount, won: f.sides[won].name, watched: seat };
  note(s, `${f.name}: ${f.sides[won].name} won.${side === null ? '' : back ? ' So did you.' : ' You had the other one.'}`, side === null ? 0 : r2(back - amount), 'casino'); return { f, won, back, amount, side, net: r2(back - amount) };
}
