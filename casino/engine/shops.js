// The Motion store's neighbours: the pawn shop (money tonight, and one bargain a week) and the media agency (a paid push a week).
import * as C from './config.js';
import { r2, rand, note, away, fail, need, feel, week } from './life.js';
import { level, rise, priceOf } from './empire.js';
import { follow, reach } from './page.js';

const P = C.PAWN, A = C.AGENCY;
export const lendOn = (id) => Math.round(C.THINGS[id].cost * P.lend), oweOn = (id) => Math.round(C.THINGS[id].cost * P.owe);
/** Leaves something at the counter for cash. You lose its Motion until you come back. */
export function pledge(s, id) {
  away(s); if (s.pawn) fail('One thing at a time. That is his rule.'); if (!s.things.includes(id)) fail('You do not own that.');
  const cash = lendOn(id); s.things = s.things.filter((x) => x !== id); s.pawn = { id, owe: oweOn(id), due: s.day + P.days }; s.clean = r2(s.clean + cash); note(s, `Pawned: ${C.THINGS[id].name.toLowerCase()}.`, cash, 'asset'); return cash;
}
export function redeem(s) {
  away(s); const p = s.pawn || fail('There is nothing of yours here.'), before = level(s); need(s, p.owe);
  s.clean = r2(s.clean - p.owe); if (!s.things.includes(p.id)) s.things.push(p.id); s.pawn = null; feel(s, 4); note(s, `Got it back from the pawn shop: ${C.THINGS[p.id].name.toLowerCase()}.`, -p.owe, 'asset'); rise(s, before);
}
/** Checked every night. After the last day it goes in the window. */
export function pawnNight(s) { if (!s.pawn || s.day <= s.pawn.due) return; const n = C.THINGS[s.pawn.id].name.toLowerCase(); s.pawn = null; feel(s, -8); note(s, `The pawn shop sold your ${n}.`, 0, 'bad'); }
/** Somebody else's bad week: one status item, well under the shop price. The same one until Monday. */
export function bargain(s) {
  if (s.bargained === week(s)) return null; const all = Object.keys(C.THINGS).filter((id) => !s.things.includes(id) && s.pawn?.id !== id && C.THINGS[id].cost <= P.top).slice(0, 3); if (!all.length) return null;
  const id = all[(week(s) * 7 + 3) % all.length]; return { id, cost: Math.min(Math.round(C.THINGS[id].cost * P.bargain), priceOf(s, C.THINGS[id])) };
}
export function buyBargain(s) { away(s); const b = bargain(s) || fail('Nothing in the window you would want.'), t = C.THINGS[b.id], before = level(s); need(s, b.cost); s.clean = r2(s.clean - b.cost); s.things.push(b.id); s.bargained = week(s); feel(s, 8); note(s, `Bought second-hand: ${t.name.toLowerCase()}. +${t.motion} Motion.`, -b.cost, 'asset'); rise(s, before); return b.id; }

export const pushCost = (s) => Math.round(A.cost + s.page.followers * A.per), pushGain = (s) => reach(s, 'safe').map((x) => x * A.posts), pushed = (s) => s.page.push === week(s);
/** The agency puts your face in front of people, once a week. It does not use up the day's post. */
export function push(s) { away(s); if (pushed(s)) fail('One campaign a week.'); const cost = pushCost(s), [a, b] = pushGain(s); need(s, cost); s.clean = r2(s.clean - cost); s.page.push = week(s); const gain = a + Math.floor(rand(s) * (b - a + 1)); note(s, `The agency ran your campaign. ${gain.toLocaleString('en-US')} new followers.`, -cost, 'home'); follow(s, gain); return gain; }
