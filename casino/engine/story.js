// Picks what happens to you, applies what you chose, and brings it back later. No DOM.
import { r2, rand, note, away, fail, feel, usd, weekday, week, netWorth, tasks, work, spend, hoursLeft, dirtyTotal, job } from './life.js';
import { TALES } from './tales.js';
import { PEOPLE, sway, trustOf } from './people.js';
import { learn, odds, mod } from './self.js';
import { caught } from './fate.js';
import { follow } from './page.js';
import { BUZZ } from './config.js';

/** Story money grows with you, and slower than you do. */
export const scale = (s) => Math.max(1, Math.min(200, Math.sqrt(Math.max(0, netWorth(s)) / 6000)));
export const cashOf = (s, n) => { const x = n * scale(s), p = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(x) || 1)) - 1); return Math.round(x / p) * p; };
export const tell = (s, text) => text.replace(/\{(\d+)\}/g, (_, n) => usd(cashOf(s, +n))).replaceAll('{p}', s.partner?.name || 'Someone').replaceAll('{k}', s.kid?.name || 'Your child');
const about = (id) => TALES[id].who, person = (id) => (PEOPLE[about(id)] ? about(id) : null);
const free = (s, id) => { const t = TALES[id], w = person(id); return (!w || !s.people[w].gone) && (!w || w !== 'boss' || (!!job(s) && !s.bureau)) && t.when(s); };
const fresh = (s, id) => { const t = TALES[id], d = s.told[id]; return !d || (!!t.again && s.day - d >= t.again); };
const pick = (s, list) => { if (!list.length) return null; const w = list.map((id) => (s.told[id] ? 1 : 2.2)), all = w.reduce((a, b) => a + b, 0); let x = rand(s) * all; for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i]; return list.at(-1); };
/** Every morning: what comes back first, then maybe something new, and maybe something waiting on the street. */
export function taleMorning(s) {
  s.tale = null; s.spot = null; if (s.office || s.over) return;
  const i = s.later.findIndex((x) => x.day <= s.day); if (i >= 0 && !s.event) { const { id } = s.later.splice(i, 1)[0]; if (free(s, id)) s.tale = id; }
  const ids = Object.keys(TALES).filter((id) => !TALES[id].later && fresh(s, id) && free(s, id));
  if (!s.tale && !s.event && s.day > 1 && rand(s) < .62) s.tale = pick(s, ids.filter((id) => !TALES[id].street));
  if (rand(s) < .75) { const id = pick(s, ids.filter((x) => TALES[x].street)); if (id) s.spot = { id, x: [440, 830, 1110, 1330][Math.floor(rand(s) * 4)] }; }
}
export const spotName = (s) => about(s.spot.id).slice(3);
const cost = (s, e) => (e?.cash < 0 ? -cashOf(s, e.cash) : 0);
/** The choices as { label, off, chance }. A choice you cannot pay for is off; the last one is always free. */
export function choices(s, id) {
  return TALES[id].c.map(([label, a, ok]) => { const roll = Array.isArray(a), e = roll ? ok : a, pay = /\{\d+\}/.test(label) && !roll ? cost(s, a) : 0, no = roll ? cost(s, TALES[id].c.find((c) => c[0] === label)[3]) : 0;
    return { label: tell(s, label), off: (/\{\d+\}/.test(label) && Math.max(pay, no) > s.clean) || (e.need === 'straight' && !!(s.ops.drug || s.ops.gun || dirtyTotal(s) > 100)) || (!!e.off && !tasks(s).includes('job')), chance: roll ? odds(s, a[0], a[1], a[2] ? trustOf(s, a[2]) : 50) : null, skill: roll ? a[0] : null }; });
}
function apply(s, id, e) {
  const w = person(id);
  if (e.cash) { const x = cashOf(s, e.cash); s.clean = Math.max(0, r2(s.clean + x)); }
  if (e.dirty) s.dirty.loose = r2(s.dirty.loose + cashOf(s, e.dirty));
  if (e.pay && job(s)) s.earned = Math.max(0, r2(s.earned + e.pay)); if (e.marks) s.career.marks = Math.max(0, r2(s.career.marks + e.marks));
  if (e.mood) feel(s, e.mood); if (e.stress) s.stress = Math.max(0, Math.min(95, s.stress + e.stress * (e.stress > 0 ? mod(s, 'stress') : 1)));
  for (const [k, d] of Object.entries(e.trust || {})) sway(s, k, d); for (const [k, d] of Object.entries(e.skill || {})) learn(s, k, d * 1.3);
  if (e.bond && s.partner) s.partner.bond = Math.max(1, Math.min(100, s.partner.bond + e.bond)); if (e.wage && s.partner) s.partner.wage = (s.partner.wage || 0) + e.wage;
  if (e.kid && s.kid) { s.kid.skill ||= { charm: 1, brains: 1, nerve: 1, hands: 1 }; for (const [k, d] of Object.entries(e.kid)) s.kid.skill[k] = Math.min(10, r2(s.kid.skill[k] + d)); }
  if (e.buzz) s.buzz = Math.min(BUZZ.max, r2(s.buzz + e.buzz)); if (e.fans) follow(s, Math.round(e.fans + s.page.followers * .002 * e.fans / 10));
  if (e.flag) s.flags[e.flag] = s.day; if (e.un) delete s.flags[e.un]; if (e.later) s.later.push({ id: e.later[0], day: s.day + e.later[1] });
  if (e.lead) s.lead = Math.min(2, (s.lead || 0) + e.lead); if (e.shade) s.shade = week(s); if (e.heat && s.ops.drug) s.heat.drug += e.heat; if (e.drugLoss) { s.dirty.drug = r2(s.dirty.drug * (1 - e.drugLoss)); s.pot.drug = r2(s.pot.drug * (1 - e.drugLoss)); s.stash.drug = r2(s.stash.drug * (1 - e.drugLoss)); }
  if (e.hours) spend(s, Math.min(e.hours, Math.max(0, hoursLeft(s)))); if (e.gone) s.people[e.gone].gone = true;
  if (e.caught) { s.court += cashOf(s, e.fine || 300); caught(s, 'Being in the wrong place', 1); } if (e.off) work(s, .75); if (w) s.social = s.day;
}
/** Makes choice i of a tale. Returns { text, ok } to show next; ok is null when nothing was at stake. */
export function choose(s, id, i, spot = false) {
  away(s); const t = TALES[id], c = t?.c[i] || fail('No such choice.'), had = s.clean, o = choices(s, id)[i]; if (o.off) fail('You cannot do that now.');
  if (spot) s.spot = null; else s.tale = null; s.told[id] = s.day;
  let e = c[1], ok = null; if (Array.isArray(e)) { ok = rand(s) < o.chance; learn(s, e[0], ok ? .2 : .3); e = ok ? c[2] : c[3]; }
  const dirt = dirtyTotal(s), text = tell(s, e.say); apply(s, id, e); // read the text first: it may name someone who is about to go
  const w = person(id), name = w ? PEOPLE[w].name : spot ? about(id).slice(3) : id.startsWith('kid') ? s.kid?.name : s.partner?.name; note(s, `${name || 'Someone'}: ${tell(s, c[0]).replace(/, \$[\d.,MBT]+$/, '').toLowerCase()}. ${ok === null ? '' : ok ? 'It worked.' : 'It did not go well.'}`.trim(), r2(s.clean - had) || r2(dirtyTotal(s) - dirt), s.clean !== had ? 'home' : 'dirty');
  return { text, ok, cash: r2(s.clean - had), dirty: r2(dirtyTotal(s) - dirt) };
}
export { weekday };
