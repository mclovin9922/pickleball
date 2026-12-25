// The slower side of family: what someone loves, dates, gifts, a second income, children growing up, and who comes after you. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd, week, weekday, hoursLeft, spend } from './life.js';
import { dateCost, kidLook } from './family.js';
import { learn } from './self.js';
import { kidWeeks } from './tales.js';

const d = (name, cost, line, good, bad) => ({ name, cost, line, good, bad });
export const DATES = {
  dinner: d('A long dinner', 1, 'White cloths, no prices on one of the menus.', 'Neither of you checked the time.', 'You both studied the bread.'),
  gig: d('Live music', .6, 'A basement, a trumpet, and nowhere to sit.', 'You danced badly and nobody cared.', '“What?” you both said, all night.'),
  walk: d('Walk by the river', 0, 'Three bridges there, three bridges back.', 'You ended up telling each other things.', 'It rained, and there was a silence.'),
  fights: d('Ringside seats', .9, 'Close enough to hear the gloves.', 'You were both on your feet by the third.', 'One of you watched through your fingers.'),
  museum: d('The museum, late', .4, 'Open until ten, and empty by eight.', 'You made up lives for all the portraits.', 'You read every single label.'),
  drive: d('Drive out of the city', .5, 'Windows down, no plan, half a tank.', 'You found a beach that was not on the map.', 'You found traffic.'),
  cook: d('Cook for two', .2, 'Your kitchen, one good knife, too much garlic.', 'It burned. You ate it anyway, laughing.', 'It burned.'),
};
export const WORK = ['nurse', 'architect', 'pastry chef', 'session drummer', 'translator', 'paramedic', 'tailor', 'math teacher', 'pilot', 'florist', 'reporter', 'carpenter'];
const pick = (s, a) => a[Math.floor(rand(s) * a.length)];
/** Gives a partner tastes and a living. Older saves get theirs the first time this runs. */
export function flesh(s) { const p = s.partner; if (!p || p.likes) return; const all = Object.keys(DATES); p.likes = []; while (p.likes.length < 2) { const k = pick(s, all); if (!p.likes.includes(k)) p.likes.push(k); } do p.hates = pick(s, all); while (p.likes.includes(p.hates)); p.known = []; p.work = pick(s, WORK); p.wage ||= 0; p.talked = 0; p.gift = 0; p.dates = 0; }
export const datePrice = (s, k) => Math.round(dateCost(s) * DATES[k].cost);
export function goOut(s, k) {
  away(s); flesh(s); const p = s.partner || fail('You are not seeing anyone.'), x = DATES[k] || fail('No such date.'), cost = datePrice(s, k); if (s.evening || hoursLeft(s) < C.EVENING_HOURS) fail('That takes the whole evening.'); if (cost) need(s, cost);
  const loves = p.likes.includes(k), hates = p.hates === k, bond = loves ? 22 : hates ? 2 : 12, first = !p.known.includes(k); s.clean = r2(s.clean - cost); spend(s, C.EVENING_HOURS); s.did.push('date'); p.dates++; if (first) p.known.push(k);
  p.bond = Math.min(100, p.bond + bond); feel(s, loves ? 18 : hates ? 2 : 11); s.stress = Math.max(0, s.stress - 5); s.social = s.day; learn(s, 'charm', .08);
  note(s, `${x.name} with ${p.name}. ${hates ? x.bad : x.good}`, -cost, 'home'); return { loves, hates, first, bond, text: hates ? x.bad : x.good };
}
/** Asking about their day. Once a day, free, and it adds up. */
export function talk(s) { away(s); flesh(s); const p = s.partner || fail('There is nobody here.'); if (p.talked === s.day) fail('You already asked today.'); p.talked = s.day; p.bond = Math.min(100, p.bond + 2); feel(s, 1); const left = p.likes.find((k) => !p.known.includes(k)); if (left && rand(s) < .3) { p.known.push(left); return `${p.name} mentions, twice, how much they would love this: ${DATES[left].name.toLowerCase()}.`; } return pick(s, [`${p.name} tells you about the ${p.work}’s life. You remember most of it.`, 'You talk until the tea goes cold.', `“You never ask that,” says ${p.name}, smiling.`]); }
export const giftCost = (s) => Math.max(40, Math.round(dateCost(s) * 1.5));
export function gift(s) { away(s); flesh(s); const p = s.partner || fail('There is nobody here.'); if (p.gift === week(s)) fail('One a week. Any more looks like guilt.'); const cost = giftCost(s); need(s, cost); s.clean = r2(s.clean - cost); p.gift = week(s); p.bond = Math.min(100, p.bond + 9); note(s, `A gift for ${p.name}.`, -cost, 'home'); }
/** Backs a spouse's career: their pay lands every Monday, and grows with what you put in. */
export const backCost = (s) => Math.round(1500 * 2.2 ** (s.partner?.backed || 0));
export function back(s) { away(s); flesh(s); const p = s.partner; if (!p?.married) fail('That is for married people.'); if ((p.backed || 0) >= 6) fail('They do not need your help any more.'); const cost = backCost(s); need(s, cost); s.clean = r2(s.clean - cost); p.backed = (p.backed || 0) + 1; p.wage = Math.round((p.wage || 180) * 1.7); p.bond = Math.min(100, p.bond + 6); note(s, `Backed ${p.name}’s career as a ${p.work}.`, -cost, 'home'); return p.wage; }

// ---- children
export const STAGES = [[0, 'Baby'], [8, 'Child'], [24, 'Teenager'], [42, 'Grown up']];
export const weeksOld = (s, k) => Math.floor((s.day - k.born) / (s.saga ? 28 : 7)) + (k.head || 0);
export const stage = (s, k) => STAGES.filter(([n]) => weeksOld(s, k) >= n).length - 1;
export const kids = (s) => [s.kid, ...(s.kids || [])].filter(Boolean);
export const SCHOOL = [['Public school', 0, .05], ['Tutors', 150, .12], ['Private academy', 2500, .22]];
export const kidSkill = (k) => (k.skill ||= { charm: 1, brains: 1, nerve: 1, hands: 1 });
export const bent = (k) => Object.entries(kidSkill(k)).sort((a, b) => b[1] - a[1])[0][0];
export const canHaveMore = (s) => !!s.partner?.married && !!s.kid && kids(s).length < 3 && s.partner.bond >= 60 && s.day - Math.max(...kids(s).map((k) => k.born)) >= 56;
export function another(s, name) { away(s); if (!canHaveMore(s)) fail('Not yet.'); s.kids.push({ name, born: s.day, look: kidLook(s) }); feel(s, 20); note(s, `${name} was born.`, 0, 'good'); }
export function setSchool(s, i, n) { const k = kids(s)[i] || fail('Nobody there.'); if (!SCHOOL[n]) fail('No such school.'); k.school = n; }
export const OUTINGS = { story: ['Read together', 'brains', 'You did all the voices.'], park: ['Take them out', 'charm', 'Everyone in the park knows your name now.'], fix: ['Fix something together', 'hands', 'Four screws left over. It still works.'], dare: ['Teach them to be brave', 'nerve', 'The highest board. They went twice.'] };
export function outing(s, i, what) { away(s); const k = kids(s)[i] || fail('Nobody there.'), x = OUTINGS[what] || fail('No such plan.'); if (stage(s, k) === 0) fail(`${k.name} is still a baby.`); if (k.out === s.day) fail('Once a day is plenty.'); if (s.evening || hoursLeft(s) < 1) fail('Too late tonight.'); k.out = s.day; spend(s, 1); const q = kidSkill(k); q[x[1]] = Math.min(10, r2(q[x[1]] + .35)); feel(s, 5); s.stress = Math.max(0, s.stress - 2); s.social = s.day; note(s, `${x[0]}, with ${k.name}. ${x[2]}`, 0, 'home'); }
/** A grown child can work with you. The company job adds profit, the crew job adds crime pay. */
export const ROLES = { none: 'Living their own life', firm: 'Works in the companies', crew: 'Works in the crew' };
export function setRole(s, i, r) { const k = kids(s)[i] || fail('Nobody there.'); if (stage(s, k) < 3) fail(`${k.name} is too young.`); if (!ROLES[r]) fail('No such role.'); k.role = r; }
export const helped = (s, r) => 1 + kids(s).filter((k) => k.role === r).reduce((t, k) => t + .01 * (kidSkill(k)[r === 'firm' ? 'brains' : 'nerve'] + 2), 0);
export function setHeir(s, i) { const all = kids(s), k = all[i] || fail('Nobody there.'); s.kid = k; s.kids = all.filter((x) => x !== k); note(s, `${k.name} will carry on after you.`, 0, 'home'); }
export function kinMonday(s) {
  flesh(s); const p = s.partner; if (p?.wage && p.married) { s.clean = r2(s.clean + p.wage); note(s, `${p.name}’s pay as a ${p.work}.`, p.wage, 'good'); } else if (p?.wage && s.flags.stayed === undefined) { const x = Math.round(p.wage / 2); s.clean = r2(s.clean + x); note(s, `${p.name} sent some money home.`, x, 'good'); }
  for (const k of kids(s)) { const [name, cost, gain] = SCHOOL[k.school || 0], at = stage(s, k); if (at === 0 || at === 3) continue; if (cost && s.clean < cost) { k.school = 0; note(s, `Could not cover ${k.name}’s ${name.toLowerCase()}.`, 0, 'bad'); continue; } if (cost) { s.clean = r2(s.clean - cost); note(s, `${name} for ${k.name}.`, -cost, 'home'); } const q = kidSkill(k); q.brains = Math.min(10, r2(q.brains + gain)); }
}
export { weekday, usd, kidWeeks };
