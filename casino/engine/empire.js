// Motion (status), status buys, companies, credit and deals: the road from freedom to a trillion. No DOM.
import { reach } from './abroad.js';
import * as C from './config.js';
import { taxShare, incomeBoost, mingle } from './family.js';
import { liquidate, ruin } from './fate.js';
import { law } from './politics.js';
import { forecast, bizWeek, askMonday, dropFirm, unitCost, spent } from './biz.js';
import { boxMotion } from './box.js';
import { bureauMotion } from './bureau.js';
import { mod } from './self.js';
import { helped } from './kin.js';
import { washWeek } from './racket.js';
import { spend, r2, usd, rand, note, need, away, fail, feel, week } from './life.js';
import { homeOf } from './saga.js';

// ---- Motion: what your home, things and boxing career say about you, plus buzz from being seen
export const motionBase = (s) => homeOf(s).motion + s.things.reduce((t, id) => t + C.THINGS[id].motion, 0) + boxMotion(s) + bureauMotion(s) + (s.admin?.motion || 0);
export const motion = (s) => Math.floor(motionBase(s) * (1 + s.buzz) + 1e-9);
export const level = (s) => { const m = motion(s); let i = 0; while (C.MOTION[i + 1] && m >= C.MOTION[i + 1].need) i++; return i; };
export const perks = (s) => { const p = C.MOTION[level(s)]; return law(s, 'credit') ? { ...p, loan: p.loan / 2 } : p; };
export const priceOf = (s, x) => Math.round(x.cost * (1 - perks(s).discount) * (x.kind ? mod(s, 'price') : 1));
export function buyThing(s, id) {
  away(s);
  const t = C.THINGS[id] || fail('No such thing.'); if (s.things.includes(id)) fail('You already own it.');
  const cost = priceOf(s, t), before = level(s); need(s, cost);
  s.clean = r2(s.clean - cost); s.things.push(id); feel(s, 10); note(s, `Bought: ${t.name.toLowerCase()}. +${t.motion} Motion.`, -cost, 'asset'); rise(s, before);
}
export function sellThing(s, id) {
  away(s);
  if (!s.things.includes(id)) fail('You do not own that.');
  const back = Math.round(C.THINGS[id].cost * C.RESALE.thing); s.things = s.things.filter((x) => x !== id); s.clean = r2(s.clean + back);
  note(s, `Sold: ${C.THINGS[id].name.toLowerCase()}.`, back, 'asset');
}
export function rise(s, before) { const now = level(s); if (now > before) note(s, `Your Motion rose. People now call you: ${C.MOTION[now].name}.`, 0, 'good'); }
export const seenCost = (s) => perks(s).seen;
/** An evening in public: costs more the bigger you are, and lifts Motion for a few weeks. */
export function beSeen(s) {
  away(s);
  if (s.hours) fail('That takes the whole evening.'); const cost = seenCost(s), before = level(s); need(s, cost);
  s.clean = r2(s.clean - cost); spend(s, C.EVENING_HOURS); s.buzz = Math.min(C.BUZZ.max, r2(s.buzz + C.BUZZ.night)); feel(s, 8); note(s, 'The right table on the right night. People noticed.', -cost, 'home'); rise(s, before); s.social = s.day; mingle(s, 'seen');
}
export const upkeep = (s) => Math.round(s.things.reduce((t, id) => t + C.THINGS[id].cost, 0) * C.UPKEEP);

// ---- companies
export const firmCount = (s, id) => s.firms[id] || 0;
export const firmValue = (s) => Object.entries(s.firms).reduce((t, [id, n]) => t + C.FIRMS[id].cost * n + spent(s, id), 0);
/** An average week from every company, after tax and any marriage boost. */
export const firmNet = (s) => firmIncome(s) * flair(s) * incomeBoost(s) * (1 - firmTax(s) * taxShare(s));
/** What your traits, and a child in the business, add to company profit. */
export const flair = (s) => mod(s, 'biz') * helped(s, 'firm') * reach(s);
export const firmIncome = (s) => Object.keys(s.firms).reduce((t, id) => t + forecast(s, id).profit, 0);
export const firmTax = (s) => (law(s, 'tax') ? C.FIRM_TAX / 2 : C.FIRM_TAX);
export const firmMax = (s) => (law(s, 'trust') ? C.FIRM_MAX * 2 : C.FIRM_MAX);
/** The food truck is the one business you can run around a job, and only one of it. */
export const canOwn = (s, id) => s.quit || !!C.FIRMS[id].early;
export const roomFor = (s, id) => (s.quit ? firmMax(s) : C.FIRMS[id].early ? 1 : 0);
export function buyFirm(s, id) {
  away(s);
  const f = C.FIRMS[id] || fail('No such company.'); if (!canOwn(s, id)) fail('A company needs all of you. Quit first.'); if (firmCount(s, id) >= roomFor(s, id)) fail(s.quit ? `You own all ${firmMax(s)} there are.` : 'One truck is all you can run around a job.');
  if (level(s) < f.level) fail(`Nobody will sell you one until your Motion says ${C.MOTION[f.level].name}.`);
  const cost = priceOf(s, f); need(s, cost); s.clean = r2(s.clean - cost); s.firms[id] = firmCount(s, id) + 1; note(s, `Bought a company: ${f.name.toLowerCase()}.`, -cost, 'asset');
}
export function sellFirm(s, id) {
  away(s);
  if (!firmCount(s, id)) fail('You do not own that.');
  const f = C.FIRMS[id]; let got = Math.round(unitCost(s, id) * C.RESALE.firm); dropFirm(s, id);
  const over = Math.max(0, r2(s.credit - creditMax(s))), pay = Math.min(over, got); s.credit = r2(s.credit - pay); got = r2(got - pay); s.clean = r2(s.clean + got);
  note(s, `Sold a company: ${f.name.toLowerCase()}${pay ? `, with ${usd(pay)} going to the bank` : ''}.`, got, 'asset');
}

// ---- credit against the companies
export const creditMax = (s) => r2(firmValue(s) * C.CREDIT);
export const creditRoom = (s) => Math.max(0, Math.floor(creditMax(s) - s.credit));
export function takeCredit(s, amount) { away(s); amount = r2(amount); if (!(amount > 0) || amount > creditRoom(s)) fail(`The bank will lend up to ${usd(creditRoom(s))}.`); s.credit = r2(s.credit + amount); s.clean = r2(s.clean + amount); note(s, 'Drew on your credit line.', amount, 'loan'); }
export function payCredit(s, amount) { away(s); amount = r2(Math.min(amount, s.credit)); need(s, amount); s.credit = r2(s.credit - amount); s.clean = r2(s.clean - amount); note(s, 'Paid down your credit line.', -amount, 'loan'); }

// ---- deals: an offer some Mondays, settled a week later
export function answerDeal(s, yes) {
  const d = s.offer || fail('No offer on the table.');
  if (yes) { need(s, d.stake); s.clean = r2(s.clean - d.stake); s.deals.push({ ...d, due: s.day + 7 }); note(s, `Backed ${d.name}.`, -d.stake, 'asset'); } else note(s, `Passed on ${d.name}.`);
  s.offer = null;
}
export const dealValue = (s) => s.deals.reduce((t, d) => t + d.stake, 0);

export function empireMonday(s) {
  s.buzz = Math.max(0, r2(s.buzz - C.BUZZ.fade));
  let sum = 0; const news = [];
  for (const id of Object.keys(s.firms)) { const [got, say] = bizWeek(s, id); sum += got; if (say) news.push(say); }
  if (sum > 0) { sum = r2(sum * flair(s) * incomeBoost(s)); const tax = r2(sum * firmTax(s) * taxShare(s)); sum = r2(sum - tax); }
  if (sum) { s.clean = r2(s.clean + sum); if (s.clean < 0) { s.credit = r2(s.credit - s.clean); s.clean = 0; } note(s, `Company profits, after tax. ${news.slice(0, 3).join(' ')}`.trim(), sum, sum > 0 ? 'good' : 'bad'); }
  for (const id of Object.keys(s.firms)) washWeek(s, id, s.biz[id].last?.sales || 0);
  if (s.credit) {
    const due = r2(s.credit * perks(s).loan);
    if (s.clean >= due) { s.clean = r2(s.clean - due); note(s, 'Interest on your credit line.', -due, 'loan'); }
    else { s.credit = r2(s.credit + due); note(s, 'Missed the credit interest, so it was added to the balance.', 0, 'bad'); }
    while (s.credit > firmValue(s) * C.RESALE.firm && Object.keys(s.firms).length) { const id = Object.keys(s.firms).sort((a, b) => C.FIRMS[a].cost - C.FIRMS[b].cost)[0]; const worth = unitCost(s, id); dropFirm(s, id); s.credit = r2(Math.max(0, s.credit - worth * C.RESALE.firm)); note(s, `The bank seized a company: ${C.FIRMS[id].name.toLowerCase()}.`, 0, 'bad'); }
  }
  if (s.credit && !Object.keys(s.firms).length) { liquidate(s, s.credit); const pay = Math.min(s.clean, s.credit), left = r2(s.credit - pay); s.clean = r2(s.clean - pay); s.credit = 0; if (left) ruin(s, left); }
  askMonday(s);
  for (const d of s.deals.filter((x) => x.due <= s.day)) {
    const x = rand(s); let acc = 0, end = C.DEAL.ends.at(-1); for (const e of C.DEAL.ends) { acc += e.p; if (x < acc) { end = e; break; } }
    const back = r2(d.stake * end.x); s.clean = r2(s.clean + back); note(s, `${d.name[0].toUpperCase() + d.name.slice(1)}: ${end.say}`, back, end.x > 1 ? 'good' : 'bad');
  }
  s.deals = s.deals.filter((x) => x.due > s.day);
  const stake = +(s.clean * C.DEAL.share).toPrecision(2);
  if (s.quit && stake >= C.DEAL.min && rand(s) < C.DEAL.chance) { const names = C.DEAL.names[Math.min(C.DEAL.names.length - 1, Math.floor(level(s) / 2))]; s.offer = { name: names[Math.floor(rand(s) * names.length)], stake: Math.round(stake) }; }
}
