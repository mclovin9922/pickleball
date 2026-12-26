// How a life goes wrong: stress, forced sales, the loan shark, and what an heir is left. No DOM.
import { resign } from './bureau.js';
import { dropFirm, spent } from './biz.js';
import * as C from './config.js';
import { law } from './politics.js';
import { scandal } from './world.js';
import { mod } from './self.js';
import { book } from './law.js';
import { worth } from './estate.js';
import { shortValue } from './market.js';
import { kidSkill } from './kin.js';
import { r2, rand, note, away, need, fail, feel, usd, week, debt, netWorth, newLife, stockValue, weekday } from './life.js';
import { homeOf } from './saga.js';

const X = C.STRESS;
/** What wears you down each night, as [reason, mood]. The home screen lists the same reasons. */
export function strains(s) {
  const out = [], owing = s.credit + debt(s) + s.owed, idle = s.day - s.social;
  if (owing > 0 && owing > X.debtShare * (netWorth(s) + owing)) out.push(['Heavy debt', -2]);
  if (s.shark) out.push(['The loan shark', -3]);
  if (idle > X.idle * 2) out.push(['Weeks without company', -4]); else if (idle > X.idle) out.push(['No life outside work', -2]);
  return out;
}
/** Queues something the player must see. Several in one night are shown in turn. */
export function tell(s, a) { if (!s.alert) { s.alert = a; return; } let x = s.alert; while (x.then) x = x.then; x.then = a; }
/** Being busted: a hard knock to mood, and stress that takes real rest to clear. */
export function caught(s, name, years) { if (s.admin?.safe) return; if (years) book(s, name, years); const c = X.caught; s.record++; if (s.office) scandal(s, 15); if (s.bureau) resign(s, 'They took the badge back. It was on the desk before you were.'); feel(s, -c.mood); s.stress = Math.max(s.stress, Math.min(c.cap, s.stress + c.stress * mod(s, 'stress'))); }
export function stressNight(s) {
  for (const [, d] of strains(s)) feel(s, d);
  if (s.admin?.god) { s.stress = Math.min(s.stress, 60); return; } const was = s.stress;
  s.stress = Math.max(0, Math.min(100, s.stress + (s.mood < X.below ? (X.base + (X.below - s.mood) / X.below * X.more) * mod(s, 'stress') : s.mood >= X.calm ? -X.heal : -1)));
  if (s.stress >= 100) { s.over = 'stress'; note(s, 'Your heart gave out.', 0, 'bad'); }
  else for (const n of X.warn) if (was < n && s.stress >= n) { tell(s, { kind: 'stress', at: n }); note(s, n > 60 ? 'Chest pains. Lift your mood soon, or this kills you.' : 'Your hands shake in the mornings. The stress is building.', 0, 'bad'); }
}
/** A night's result at the tables: losses hurt by how much of what you walked in with they were. */
export function tableMood(s, diff, had) { if (diff < 0) feel(s, -Math.min(X.gamble, Math.round(60 * -diff / Math.max(1, had)))); else if (diff > 0 && s.cheered !== s.day) { feel(s, 3); s.cheered = s.day; } }

/** Sells what you own, cheapest first, until clean cash reaches `target`. */
export function liquidate(s, target) {
  const lots = [];
  if (s.market) for (const k of Object.keys(s.market.pos)) lots.push([r2(s.market.pos[k].shares * s.market.price[k]), k, () => delete s.market.pos[k]]);
  if (s.market) for (const k of Object.keys(s.market.short || {})) lots.push([shortValue(s, k), `the bet on ${k}`, () => delete s.market.short[k]]);
  for (const id of s.things) lots.push([C.THINGS[id].cost * C.RESALE.thing, C.THINGS[id].name, () => { s.things = s.things.filter((t) => t !== id); }]);
  for (const p of s.props) lots.push([Math.max(0, r2(worth(p) - p.loan - (p.broken ? C.PROPS[p.type].repair : 0))), C.PROPS[p.type].name, () => { s.props = s.props.filter((q) => q !== p); }]);
  if (!s.credit) for (const id of Object.keys(s.firms)) for (let i = 0; i < s.firms[id]; i++) lots.push([(C.FIRMS[id].cost + (i === s.firms[id] - 1 ? spent(s, id) : 0)) * C.RESALE.firm, C.FIRMS[id].name, () => dropFirm(s, id)]);
  if (s.home) lots.push([homeOf(s).down, homeOf(s).name, () => { s.home = 0; }]);
  lots.sort((a, b) => a[0] - b[0]); const sold = [];
  for (const [v, name, go] of lots) { if (s.clean >= target) break; go(); s.clean = r2(s.clean + v); sold.push(name); }
  if (sold.length) { feel(s, -15); note(s, `Sold to cover your debts: ${sold.slice(0, 4).join(', ').toLowerCase()}${sold.length > 4 ? ` and ${sold.length - 4} more` : ''}.`, 0, 'bad'); }
  return sold;
}
/** Everything is sold and `owed` is still open. One shark offer; with a shark already waiting, there is no second. */
export function ruin(s, owed) {
  if (s.admin?.god) { s.shark = null; s.owed = 0; s.strikes = 0; return; } if (s.shark) { s.over = 'sharks'; note(s, 'Broke again, with a shark still to pay. They came that night.', 0, 'bad'); return; }
  s.sharkOffer = r2(s.sharkOffer + owed); note(s, () => `Nothing left to sell, and ${usd(s.sharkOffer)} still owed. Someone knows a man.`, 0, 'bad');
}
export const sharkTerms = (owed) => { const loan = Math.ceil(owed * C.SHARK.lend + C.SHARK.float); return { loan, owe: Math.ceil(loan * C.SHARK.back) }; };
export function answerShark(s, yes) {
  away(s); const owed = s.sharkOffer || fail('Nobody is offering.'), t = sharkTerms(owed); s.sharkOffer = 0;
  if (!yes) { s.over = 'evicted'; note(s, `Turned down the loan. Evicted in week ${week(s)}.`, 0, 'bad'); return; }
  s.clean = r2(s.clean + t.loan - owed); s.strikes = 0; s.owed = 0; s.shark = { owe: t.owe, due: s.day - weekday(s) + 7 * (C.SHARK.weeks + 1) };
  note(s, `Took ${usd(t.loan)} from a loan shark. ${usd(t.owe)} is due in ${C.SHARK.weeks} weeks.`, r2(t.loan - owed), 'loan');
}
export function payShark(s, amount) {
  away(s); const k = s.shark || fail('You owe no shark.'); amount = r2(Math.min(amount, k.owe)); need(s, amount);
  s.clean = r2(s.clean - amount); k.owe = r2(k.owe - amount); if (!k.owe) { s.shark = null; feel(s, 15); } note(s, s.shark ? 'Paid the shark some of it.' : 'Paid the shark off. You are done with him.', -amount, 'loan');
}
export function sharkMonday(s) {
  if (!s.shark || s.day < s.shark.due) return;
  if (s.clean < s.shark.owe) liquidate(s, s.shark.owe);
  if (s.clean >= s.shark.owe) return payShark(s, s.shark.owe);
  if (s.admin?.god) { s.shark = null; return; } s.over = 'sharks'; note(s, 'The loan was due. You did not have it. They did not ask twice.', 0, 'bad');
}

/** The child takes over: the estate passes on, less estate tax on the cash. Crime, dirty money and debts to sharks die with you. */
export function inherit(s, seed, who = {}) {
  if (!s.over || !s.kid) fail('There is nobody to carry on.'); if (s.era?.kind === 'chains') fail('Your family was banished.');
  const n = newLife(seed, { name: s.kid.name, ...s.kid.look, ...who }), cash = r2(Math.max(0, s.clean) * (1 - (s.era || law(s, 'estate') ? 0 : C.FAMILY.estate)));
  Object.assign(n, { gen: s.gen + 1, line: [...s.line, { name: s.who.name, weeks: week(s), best: s.stats.best, cause: s.over }], into: null, home: s.home, things: s.things, firms: s.firms, biz: s.biz, credit: s.credit, props: s.props, nextId: s.nextId, market: s.market, deals: s.deals.map((d) => ({ ...d, due: Math.max(1, d.due - s.day) + 1 })), mark: s.mark, quit: s.quit, pet: s.pet, log: [], pol: s.pol && { ...s.pol, influence: Math.round(s.pol.influence / 2), run: null, bill: null, acts: {}, gift: 0 }, world: s.world, office: s.office, era: s.era && { ...s.era, weeks: 0, heir: true } });
  const up = kidSkill(s.kid); for (const k in n.skill) n.skill[k] = Math.max(n.skill[k], Math.min(9, r2(1 + up[k]))); n.agent = s.agent; n.land = s.land; n.legacy = s.legacy; for (const p of n.props) p.until = p.until ? Math.max(1, p.until - s.day + 1) : 0; n.cheat = s.cheat; n.abroad.ties = s.abroad.ties; n.abroad.been = s.abroad.been; n.bay = { ...s.bay, fake: false, sailed: false, day: 0, party: 0, met: 0, tip: 0 }; n.hill.club = s.hill.club; n.hill.donors = s.hill.donors; n.folk = { ...s.folk, fav: null, met: Object.fromEntries(Object.entries(s.folk.met).map(([k, q]) => [k, { ...q, day: 0, sold: 0 }])) };
  if (n.office) { n.world.approval = Math.max(15, n.world.approval - 20); n.world.war = null; }
  n.clean = r2(n.clean + cash); n.stats.best = netWorth(n);
  if (s.fork) n.fork = { pick: 'none', ch: 1, day: 0, asked: true, latch: null, done: true }; // the alley was their parent's night
  note(n, `${s.who.name} left you ${usd(cash)}${stockValue(n) || Object.keys(n.firms).length || n.props.length ? ' and everything they built' : ' and their name'}.`, cash, 'good');
  return n;
}
