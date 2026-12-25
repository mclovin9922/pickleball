// Meeting someone, keeping them, marriage, a child, and what each does to your money. No DOM.
import { hand } from './folk.js';
import * as C from './config.js';
import { r2, rand, note, away, fail, feel, usd } from './life.js';
import { tell } from './fate.js';
import { level, motionBase, firmValue } from './empire.js';
import { dropFirm } from './biz.js';
import { mod } from './self.js';
import { worth } from './estate.js';
import { homeOf } from './saga.js';

const F = C.FAMILY, pick = (s, a) => a[Math.floor(rand(s) * a.length)];
/** Share of normal tax you pay, and what your weekly income is multiplied by. */
export const taxShare = (s) => (s.partner?.married ? F.tax : 1) - (s.kid ? F.kidTax : 0);
export const incomeBoost = (s) => (s.partner?.married ? 1 + F.income : 1);
export const spouse = (s) => (s.partner.sex === 'f' ? 'wife' : 'husband');
/** The Motion level your home and things hold on their own, without buzz. */
const held = (s) => { const m = motionBase(s); let i = 0; while (C.MOTION[i + 1] && m >= C.MOTION[i + 1].need) i++; return i; };

const single = (s) => !s.partner && !s.meet && level(s) >= F.level && s.mood >= F.mood;
/** Being out somewhere: 'out', 'gym', 'seen' or 'stroll'. At most one chance a day, and it may leave someone in s.meet. */
export function mingle(s, where) {
  if (!single(s) || s.metDay === s.day) return null;
  s.metDay = s.day; if (rand(s) >= F.chance[where] * mod(s, 'meet')) return null;
  const sex = s.into === 'f' || s.into === 'm' ? s.into : rand(s) < .5 ? 'f' : 'm', L = F.looks, look = {};
  for (const k of ['skin', 'hairColor', 'top']) look[k] = pick(s, L[k]);
  Object.assign(look, { build: pick(s, L.build[sex]), hair: pick(s, L.hair[sex]), extra: pick(s, L.extra[sex]) });
  return (s.meet = { sex, look, where, name: pick(s, F.names[sex].filter((n) => n !== s.who.name)), line: pick(s, F.lines[where]) });
}
/** Who you hope to meet: 'f', 'm' or 'any'. Asked once; whoever is standing there now is swapped to match. */
export function hopeFor(s, into) { s.into = into; const w = s.meet?.where; if (w && into !== 'any' && s.meet.sex !== into) { s.meet = null; for (let i = 0; i < 500 && !s.meet; i++) { s.metDay = 0; mingle(s, w); } } }
export function answerMeet(s, yes) {
  away(s); const m = s.meet || fail('Nobody is there.'); s.meet = null;
  if (!yes) return note(s, `Left it at hello with ${m.name}.`, 0, 'home');
  const at = level(s); s.partner = { name: m.name, sex: m.sex, look: m.look, since: s.day, level: at, floor: Math.min(at, held(s)), bond: F.start, married: false, said: -1 }; feel(s, 12);
  note(s, `You and ${m.name} are seeing each other.`, 0, 'good');
}
const higher = (s) => { const p = s.partner, at = level(s); return at > p.level || (at === C.MOTION.length - 1 && s.day - p.since >= 28); };
/** 'marry' or 'kid' when the next status level has opened that step, else null. */
export function nextStep(s) {
  const p = s.partner; if (!p || s.over || p.bond < F.ready || !higher(s)) return null;
  return p.married ? (s.kid ? null : 'kid') : 'marry';
}
export const wantsAsking = (s) => { const n = nextStep(s); return n === 'marry' && s.partner.said === level(s) ? null : n; };
export function marry(s, yes) {
  away(s); if (nextStep(s) !== 'marry') fail('Not yet.'); const p = s.partner; p.said = level(s);
  if (!yes) return note(s, `Told ${p.name} you are not ready to marry.`, 0, 'home');
  Object.assign(p, { married: true, since: s.day, level: level(s), floor: Math.min(level(s), held(s)), bond: Math.min(100, p.bond + 15) }); feel(s, 25);
  note(s, `Married ${p.name}.`, 0, 'good');
}
export const kidLook = (s) => { const a = s.who, b = s.partner.look, of = (k) => (rand(s) < .5 ? a : b)[k]; return { build: 'lean', skin: of('skin'), hairColor: rand(s) < .5 ? s.saga?.hair || a.hairColor : b.hairColor, hair: of('hair'), top: of('top'), extra: 'none' }; };
export function haveKid(s, name) {
  away(s); if (nextStep(s) !== 'kid') fail('Not yet.');
  s.kid = { name, born: s.day, look: kidLook(s) }; s.partner.level = level(s); s.partner.floor = Math.min(level(s), held(s)); feel(s, 25); note(s, `${name} was born.`, 0, 'good');
}
/** Ending it, by choice or neglect. A divorce halves clean money, stocks, credit, and every pile of assets. */
export function part(s, why = 'You ended it') {
  const p = s.partner || fail('There is nobody to leave.'); s.partner = null;
  if (!p.married) { feel(s, -F.breakup); note(s, `${why}. You and ${p.name} are over.`, 0, 'bad'); return null; }
  const half = r2(s.clean / 2), lost = []; s.clean = r2(s.clean - half);
  const other = (list) => list.filter((_, i) => i % 2); // dearest first: you keep one, they take the next
  const firms = Object.keys(s.firms).flatMap((id) => Array(s.firms[id]).fill(id)).sort((a, b) => C.FIRMS[b].cost - C.FIRMS[a].cost);
  for (const id of other(firms)) { dropFirm(s, id); lost.push(C.FIRMS[id].name); }
  const things = other([...s.things].sort((a, b) => C.THINGS[b].cost - C.THINGS[a].cost)); s.things = s.things.filter((t) => !things.includes(t)); lost.push(...things.map((t) => C.THINGS[t].name));
  const places = other([...s.props, ...(s.home ? [null] : [])].sort((a, b) => val(s, b) - val(s, a)));
  for (const x of places) { if (x) { s.props = s.props.filter((q) => q !== x); lost.push(C.PROPS[x.type].name); } else { lost.push(homeOf(s).name); s.home = 0; } }
  if (s.market) for (const x of Object.values(s.market.pos)) { x.shares /= 2; x.cost = r2(x.cost / 2); }
  if (s.market) for (const x of Object.values(s.market.short || {})) { x.shares /= 2; x.stake = r2(x.stake / 2); }
  for (const d of s.deals) d.stake = r2(d.stake / 2);
  s.credit = r2(Math.min(s.credit / 2, firmValue(s) * C.RESALE.firm)); feel(s, -F.divorce);
  note(s, `${why}. ${p.name} divorced you and took half of everything.`, -half, 'bad');
  return { name: p.name, cash: half, lost };
}
const val = (s, x) => (x ? worth(x) - x.loan : homeOf(s).down);
/** Each night: the bond fades, faster when you are low or have slipped below the status they met you at. */
export function familyNight(s) {
  const p = s.partner; if (!p) return; const was = p.bond;
  p.bond = Math.max(0, p.bond - F.fade * mod(s, 'fade') * (hand(s, 'home') || 1) - (s.mood < F.mood ? F.low : 0) - (level(s) < p.floor ? F.slipped : 0));
  if (p.bond <= 0) { const married = p.married, r = part(s, 'It had been cold for weeks'); tell(s, { kind: married ? 'divorce' : 'breakup', name: p.name, ...r }); }
  else if (was >= F.warn && p.bond < F.warn) { tell(s, { kind: 'cold', name: p.name }); note(s, `${p.name} is pulling away. Make time, or it ends.`, 0, 'bad'); }
}
export const dateCost = (s) => Math.max(60, Math.round(C.MOTION[level(s)].seen * .2));
