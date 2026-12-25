// After the last country: chains, which end in a revolt, or a new order that pays a share for good. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd, week, netWorth, stockValue, propValue } from './life.js';
import { firmValue, dealValue } from './empire.js';
import { tell } from './fate.js';
import { power } from './world.js';

const A = C.ERA, ALL = ['home', ...Object.keys(C.LANDS)];
const tidy = (n) => +n.toPrecision(2);
export const nameOf = (id) => (id === 'home' ? C.HOMELAND : C.LANDS[id].name);
const base = (id) => (id === 'home' ? A.home : C.LANDS[id].str) * A.earns;
/** What a project adds to a country's week: a share of what it earned at the start, so the first ones matter most. */
export const fundGain = (id) => base(id) * A.fund.gain;
export const canChoose = (s) => !!s.office && !s.era && power(s) >= 1 - 1e-9;
export const chained = (s) => s.era?.kind === 'chains';
export const ordered = (s) => s.era?.kind === 'order';
/** What would be given away: everything but the homes, the status buys and some pocket money. */
export const gift = (s) => Math.max(0, r2(Math.max(0, s.clean - A.keep) + firmValue(s) + stockValue(s) + propValue(s) + dealValue(s) - s.credit));
function begin(s, kind) { away(s); if (!canChoose(s)) fail('You have to rule every country first.'); s.crown = false; s.matter = null; s.world.war = null; s.world.orders = 0; s.world.did = {}; s.era = { kind, weeks: 0 }; }

// ---- chains
export function enslave(s) {
  begin(s, 'chains'); s.era.left = A.chains.weeks[0] + Math.floor(rand(s) * (A.chains.weeks[1] - A.chains.weeks[0] + 1)); s.world.approval = 5; feel(s, -15);
  for (const id of Object.keys(C.LANDS)) s.world.lands[id].tie = 'held';
  note(s, 'You put the whole world in chains.', 0, 'bad');
}
export const chainPay = (s) => tidy(Object.values(C.LANDS).reduce((t, l) => t + l.str, 0) * C.WORLD.tribute * A.chains.pay * s.world.scale);
export const unrest = (s) => Math.min(1, (s.era.weeks + 1) / (s.era.left + 1));

// ---- the new order
export function newOrder(s) {
  const given = gift(s); begin(s, 'order');
  Object.assign(s, { clean: Math.min(s.clean, A.keep), firms: {}, biz: {}, bizq: null, props: [], deals: [], credit: 0, offer: null, office: false, stress: 0, paidWeek: week(s) }); if (s.market) { s.market.pos = {}; s.market.short = {}; }
  for (const l of Object.values(s.world.lands)) Object.assign(l, { tie: 'free', rel: 100 });
  Object.assign(s.era, { given, paid: 0, did: {}, out: Object.fromEntries(ALL.map((id) => [id, base(id)])) }); feel(s, 60);
  note(s, () => `Gave the countries back, and ${usd(given)} with them.`, 0, 'good');
  tell(s, { kind: 'say', good: true, title: 'A new world order', text: `Thirteen flags went back up this morning. ${usd(given)} of yours is going to the people under them.`, more: `By treaty, ${A.share * 100}% of what every country earns is yours, every Monday, for as long as your family lasts.` });
}
export const cutOf = (s, id) => r2(s.era.out[id] * A.share);
export const cutTotal = (s) => r2(ALL.reduce((t, id) => t + cutOf(s, id), 0));
export const fundCost = (s, id) => tidy(cutOf(s, id) * A.fund.weeks);
/** Pays for something a country needs. It earns more from then on, and so do you. */
export function fund(s, id) {
  away(s); if (!ordered(s)) fail('There is no order to build on.'); if (!(id in s.era.out)) fail('No such country.'); if (s.era.did[id]) fail('You funded something there this week.');
  const cost = fundCost(s, id), what = A.fund.what[Math.floor(rand(s) * A.fund.what.length)]; need(s, cost); s.clean = r2(s.clean - cost);
  s.era.out[id] = r2(s.era.out[id] + fundGain(id)); s.era.did[id] = true; feel(s, 2); note(s, `Paid for ${what} in ${nameOf(id)}.`, -cost, 'home'); return what;
}

// ---- time
export function eraMonday(s) {
  const e = s.era; if (!e) return; e.weeks++;
  if (e.kind === 'chains') {
    if (e.weeks >= e.left) { s.over = 'revolt'; note(s, 'The palace gates did not hold.', 0, 'bad'); return; }
    const got = chainPay(s); s.clean = r2(s.clean + got); note(s, 'Taken from the whole world.', got, 'bad'); feel(s, -5);
    const [title, text] = A.chains.signs[Math.min(e.weeks, A.chains.signs.length) - 1]; note(s, `${title}.`, 0, 'bad'); tell(s, { kind: 'say', title, text, more: '' }); return;
  }
  for (const id of ALL) e.out[id] = r2(e.out[id] * (1 + A.grow + (rand(s) - .5) * A.swing));
  const got = cutTotal(s); s.clean = r2(s.clean + got); e.paid = r2(e.paid + got); e.did = {}; note(s, 'Your share of what the world earned.', got, 'good');
  if (e.weeks === A.age.warn) { note(s, 'The doctor used the word "comfortable".', 0, 'bad'); tell(s, { kind: 'say', title: 'Getting old', text: 'The doctor took a long time over the results, then asked about your family.', more: s.kid ? `Nothing to be done, and no hurry. ${s.kid.name} will have all of it when you go.` : 'Nothing to be done, and no hurry. But there is nobody to leave it to.' }); }
  if (!s.admin?.god && e.weeks > A.age.from && rand(s) < A.age.p) { s.over = 'age'; note(s, 'Went in your sleep, at home.', 0, ''); }
}
