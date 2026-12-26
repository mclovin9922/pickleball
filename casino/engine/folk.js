// The people of every town: who is where this week, what they think of you, who buys, and the few who end up running your life. No DOM.
import * as C from './config.js';
import { r2, rand, note, away, fail, feel, usd, week, weekday, billsNight, billsTotal, payBills } from './life.js';
import { FOLK } from './cast.js';
import { PEOPLE, known as oldKnown, trustOf } from './people.js';
import { areaOf, AREAS } from './saga.js';
import { PLACES, trouble, troubled, fee, settle } from './abroad.js';
import { mod, learn } from './self.js';
import { pass } from './clock.js';
import { post, posted } from './page.js';
import { has } from './apps.js';
import { tell } from './fate.js';

export { FOLK };
/** The old friends who could be more than that. Not the boss, the detective or the rival. */
export const OLD = { sam: 'home', okafor: 'rent', teddy: 'firms', rosa: 'books', cricket: 'stock' };
export const newFolk = () => ({ met: {}, fav: null, come: true, team: [] });
/** Anybody by their id, whichever list they are from. */
export const person = (id) => (FOLK[id] ? FOLK[id] : PEOPLE[id] && { id, name: PEOPLE[id].name, role: PEOPLE[id].role, look: PEOPLE[id].look, good: OLD[id], buys: '', says: [] });
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const IDS = Object.keys(FOLK);
export const townOf = (at) => (at === 'airport' ? 'the airport' : at[0] === 't' && AREAS[+at[1]] && at.length === 2 ? AREAS[+at[1]].area.replace(/^The /, 'the ') : C.LANDS[at]?.name || PLACES[at]?.city);
export const AWAY = .2;
/** Where somebody is this week. Most are at home; one in five is somewhere else, and often that is wherever you live. */
export function whereIs(s, id) {
  if (trustee(s, id)) return 't' + areaOf(s); const p = FOLK[id], n = IDS.indexOf(id), w = week(s); if (hash(n, w) >= AWAY) return p.at;
  const k = hash(n + 500, w), to = k < .45 ? 't' + areaOf(s) : k < .6 ? 'airport' : Object.keys(PLACES)[Math.floor(hash(n + 900, w) * Object.keys(PLACES).length)]; return to;
}
export const standing = (s) => s.where || 't' + areaOf(s);
export const around = (s) => (s.clock == null || s.office || s.jail ? [] : IDS.filter((id) => whereIs(s, id) === standing(s)));

// ---- knowing them
export const TALK = { right: 14, wrong: 5, call: 4, number: 12, turn: 50, fav: 40, sale: [3, 5, 8, 12] };
export const TONES = { k: ['Ask how they are', 'Take your time'], w: ['Talk business', 'Straight to it'], j: ['Make them laugh', 'Or try to'] };
const met = (s, id) => s.folk.met[id];
export const bond = (s, id) => (FOLK[id] ? met(s, id)?.bond || 0 : PEOPLE[id] ? trustOf(s, id) : 0);
export const hasNumber = (s, id) => !!met(s, id)?.num;
export const contacts = (s) => Object.keys(s.folk.met).filter((id) => FOLK[id] && met(s, id).num);
export const spokeToday = (s, id) => met(s, id)?.day === s.day;
const warm = (s, id, d) => { const q = met(s, id); q.bond = Math.min(100, r2(q.bond + d * mod(s, 'trust'))); };
/** Face to face, once a day. The right approach goes a long way, and a good start gets you their number. */
export function talk(s, id, tone) {
  away(s); const p = FOLK[id] || fail('Nobody by that name.'); if (whereIs(s, id) !== standing(s)) fail('They are not here.'); if (!TONES[tone]) fail('Say something.'); if (spokeToday(s, id)) fail('You have talked today.');
  const q = (s.folk.met[id] ||= { bond: 0, day: 0, num: false, n: 0 }), right = p.tone === tone, had = q.num; warm(s, id, right ? TALK.right : TALK.wrong); q.day = s.day; q.n++; pass(s, 15); learn(s, 'charm', .08); feel(s, right ? 3 : 1); s.social = s.day;
  if (q.bond >= TALK.number) q.num = true; let turned = false; if (p.cop && !q.turned && !q.burnt && q.bond >= TALK.turn) turned = q.turned = true;
  if (!had && q.num) note(s, `${p.name} gave you a number.`, 0, 'good'); return { right, number: !had && q.num, turned, line: p.says[(q.n - 1) % 2] };
}
export function call(s, id) { away(s); if (!hasNumber(s, id)) fail('You do not have their number.'); if (spokeToday(s, id)) fail('You have talked today.'); const q = met(s, id); warm(s, id, TALK.call); q.day = s.day; s.social = s.day; feel(s, 1); }

// ---- buyers
const SIZES = ['corner', 'regular', 'bulk', 'ship'];
/** Will this person take a load of this size? They have a usual, and will stretch down to the one below it. */
export const buys = (s, id, k) => { const p = FOLK[id], q = met(s, id), n = SIZES.indexOf(p.buys), m = SIZES.indexOf(k); return !!p.buys && !!q?.num && !q.burnt && q.sold !== s.day && !trustee(s, id) && (m === n || m === n - 1); };
export const buyers = (s, k) => contacts(s).filter((id) => buys(s, id, k)).sort((a, b) => priceOf(s, b) - priceOf(s, a));
const police = (s, id) => FOLK[id].cop && !met(s, id).turned;
/** What they pay against anybody else: a little for a contact, a fifth more for a friend. Some pay suspiciously well. */
export const priceOf = (s, id) => 1.02 + bond(s, id) * .0018 + (police(s, id) ? .15 : 0);
/** What the deal looks like it risks. */
export const riskOf = (s, id) => 1 - Math.min(100, bond(s, id)) * .006;
export const STING = .5;
export const sting = (s, id) => !s.admin?.safe && police(s, id) && rand(s) < STING;
export function sold(s, id, k, ok) { const q = met(s, id); q.sold = s.day; if (ok) warm(s, id, TALK.sale[SIZES.indexOf(k)]); }
export function burn(s, id) { met(s, id).burnt = true; if (s.folk.fav === id) s.folk.fav = null; note(s, `${FOLK[id].name} was police the whole time.`, 0, 'bad'); }

// ---- the one you would take with you
export const trustee = (s, id) => s.folk?.team.find((t) => t.id === id);
/** Why somebody cannot be this chapter's favorite, or ''. */
export const noFav = (s, id) => (trustee(s, id) ? 'Already with you for good.' : FOLK[id] ? (!hasNumber(s, id) ? 'Get their number first.' : met(s, id).burnt ? 'Police.' : bond(s, id) < TALK.fav ? `Needs ${TALK.fav} trust.` : '') : !OLD[id] ? 'Not this one.' : !oldKnown(s, id) ? 'Gone.' : bond(s, id) < TALK.fav ? `Needs ${TALK.fav} trust.` : '');
export function setFav(s, id) { const no = noFav(s, id); if (no) fail(no); s.folk.fav = s.folk.fav === id ? null : id; s.folk.come = true; if (s.saga && s.folk.fav) s.saga.with = s.saga.with.filter((x) => x !== id); }
export const coming = (s) => (s.folk?.fav && s.folk.come && !noFav(s, s.folk.fav) ? s.folk.fav : null);
/** What a trustee can look after. plain and good are how well, the second when it is what they were born to do. */
export const JOBS = {
  home: ['The house', 'Pays the bills on time and keeps love from fading as fast.', .5, .3],
  rent: ['The rentals', 'Fixes whatever breaks at half price, and gets more rent.', .1, .15],
  firms: ['The companies', 'Every company you own makes more.', .08, .12],
  stock: ['The product', 'Makes every day’s batch, and sells any load for you with no cut.', .85, 1],
  abroad: ['The countries', 'Settles trouble abroad the day it starts, at half the price.', .5, .35],
  books: ['The laundry', 'Washes part of your dirty cash every Monday.', .25, .35],
  guard: ['Security', 'Fewer raids on the compound, and fewer visits from the police.', .4, .25],
  page: ['Your page', 'Posts for you every day, whether you remember or not.', 1, 1.5],
};
export const jobOf = (s, id) => trustee(s, id)?.job;
/** How well a job is looked after, or 0 if nobody has it. */
export const hand = (s, job) => { const t = s.folk?.team.find((x) => x.job === job); return t ? JOBS[job][person(t.id).good === job ? 3 : 2] : 0; };
const free = (s, first) => [first, ...Object.keys(JOBS)].find((k) => k && !s.folk.team.some((t) => t.job === k)) || null;
export function assign(s, id, job) { const t = trustee(s, id) || fail('Not one of yours.'); if (!JOBS[job]) fail('No such job.'); const was = s.folk.team.find((x) => x.job === job); if (was && was !== t) was.job = t.job; t.job = job; }
/** You dig deeper, and they come down with you. */
export function promote(s) { const id = coming(s); if (id) { s.folk.team.push({ id, job: free(s, person(id).good), ch: s.saga.ch }); const j = JOBS[jobOf(s, id)]; note(s, `${person(id).name} works for you now.`, 0, 'good'); tell(s, { kind: 'say', good: true, folk: id, title: `${person(id).name} works for you now`, text: `Their work from now on is ${j[0].toLowerCase()}. ${j[1]}`, more: 'They will never sell you out. Change what they do from Contacts, under Your people.' }); } s.folk.fav = null; s.folk.come = true; return id; }
/** They never break your trust, whatever else the world does to people. */
export function keepFaith(s) { for (const { id } of s.folk.team) { if (FOLK[id]) (s.folk.met[id] ||= { day: 0, num: true, n: 1 }).bond = 100; else if (s.people[id]) Object.assign(s.people[id], { gone: false, trust: 100 }); } }
/** Just before the day turns over. */
export function folkEvening(s) { keepFaith(s); if (hand(s, 'page') && !posted(s) && has(s, 'social') && !s.office) { const n = post(s, false); if (hand(s, 'page') > 1 && n.gain) s.page.followers += Math.round(n.gain / 2); } }
const nameOn = (s, job) => person(s.folk.team.find((x) => x.job === job).id).name.split(' ')[0];
/** In the morning, before you are up. */
export function folkMorning(s) { keepFaith(s); if (hand(s, 'home') && billsNight(s) && s.clean >= billsTotal(s)) payBills(s);
  if (hand(s, 'rent')) for (const p of s.props) { const c = Math.round(C.PROPS[p.type].repair / 2); if (p.broken && s.clean >= c) { p.broken = false; s.clean = r2(s.clean - c); note(s, `${nameOn(s, 'rent')} had the ${C.PROPS[p.type].name.toLowerCase()} fixed.`, -c, 'asset'); } }
  const k = hand(s, 'abroad'); if (k) for (const id of troubled(s)) { if (!trouble(s, id)) continue; const c = Math.round(fee(s, id, false) * k); if (s.clean >= c) { s.clean = r2(s.clean - c); settle(s, id, `${nameOn(s, 'abroad')} settled ${C.LANDS[id].name} before breakfast.`, c); } } }
export const WASH = .1;
export function folkMonday(s) { const k = hand(s, 'books'); if (!k) return; let x = 0; for (const q of Object.keys(s.dirty)) { const n = r2(s.dirty[q] * k); s.dirty[q] = r2(s.dirty[q] - n); x += n; } if (x < 1) return; const got = r2(x * (1 - WASH)); s.clean = r2(s.clean + got); note(s, `${nameOn(s, 'books')} washed ${usd(Math.round(x))}. It came back ${usd(Math.round(got))}.`, got, 'good'); }
