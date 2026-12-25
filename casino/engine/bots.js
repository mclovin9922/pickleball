// Scripted players for economy testing. They finish every shift at a fixed skill, then act by strategy.
import * as Bx from './box.js';
import * as C from './config.js';
import * as L from './life.js';
import * as P from './page.js';
import * as F from './family.js';
import * as D from './fate.js';
import * as E from './empire.js';
import * as K from './casino.js';
import * as Z from './biz.js';
import * as Q from './politics.js';
import * as W from './world.js';
import * as B from './trade.js';
import * as Er from './era.js';
import * as Tf from './turf.js';
import * as Rk from './racket.js';
import * as St from './story.js';
import * as Es from './estate.js';
import * as Cr from './career.js';
import * as Lw from './law.js';
import * as Pr from './prison.js';
import * as Sc from './score.js';

/** Bets every dirty dollar once on baccarat banker, in equal hands within the house limit. */
export function launder(s) {
  let left = L.dirtyTotal(s); if (left < 1) return;
  if (K.shownOut(s)) return; K.enter(s); const unit = Math.min(K.maxBet(s), Math.max(1, L.r2(left / 20)));
  while ((left = L.dirtyTotal(s)) > 0 && !K.shownOut(s)) K.baccarat(s, { banker: Math.min(unit, left) });
  K.leave(s);
}
const spare = (s) => s.clean - L.billsTotal(s) - 150;
/** Which upgrades the bots buy, in order: [upgrade, up to step, once the product pays this much a day]. */
export const PLAN = [['size', 1, 120], ['run', 1, 220], ['size', 2, 400], ['grade', 1, 400], ['auto', 1, 680], ['guard', 1, 680], ['size', 3, 1000]];
const crime = (s) => {
  if (L.weekday(s) === 6) launder(s);
  const best = Object.keys(C.OPS).filter((k) => C.OPS[k].slot === 'drug' && C.OPS[k].cost <= spare(s)).at(-1), have = s.ops.drug ? C.OPS[s.ops.drug.tier].cost : 0;
  if (best && C.OPS[best].cost > have) L.startOp(s, best);
  if (s.ops.drug) for (const [k, to, from] of PLAN) { const n = B.nextStep(s, k), daily = C.OPS[s.ops.drug.tier].daily; if (n && s.trade[k] < to && daily >= from && spare(s) > n.cost) B.improve(s, k); }
  if (!s.ops.gun && spare(s) >= C.OPS.guns.cost) L.startOp(s, 'guns');
  for (const id of Object.keys(Rk.RACKETS)) if (!Rk.noRacket(s, id) && spare(s) > Rk.RACKETS[id].cost * 1.5) Rk.openRacket(s, id);
  for (const id of Rk.running(s)) { const c = Rk.levelCost(s, id); if (c && spare(s) > c * 2) Rk.growRacket(s, id); }
};
const property = (s) => { for (const p of s.props) if (p.broken && spare(s) >= C.PROPS[p.type].repair) L.repair(s, p.id); for (const t of ['building', 'duplex', 'house', 'studio']) while (spare(s) >= Es.priceNow(s, t)) L.buyProp(s, t); };
/** Buys influence and laws, clears the record, then runs. */
const politician = (s) => {
  if (!s.pol || s.office || s.era) return; const ok = (c) => spare(s) > c * 1.5;
  if (!Q.acted(s, 'donate') && ok(Q.donateCost(s))) Q.donate(s); if (!Q.acted(s, 'gala') && !s.hours && ok(Q.galaCost(s))) Q.gala(s);
  const next = ['contracts', 'boom', 'trust', 'tax', 'credit', 'press', 'estate', 'gaming'].find((id) => !Q.law(s, id) && C.LAWS[id].need <= s.pol.influence);
  if (!s.pol.bill && next && ok(Q.lawCost(s))) Q.lobby(s, next); if (s.pol.bill && !s.pol.bill.push && ok(Q.pushCost(s))) Q.push(s);
  if (Q.canRun(s)) { if (s.record && ok(Q.expungeCost(s))) Q.expunge(s); if (!s.record && spare(s) > Q.raceCost(s)) Q.run(s); }
  const r = s.pol.run; if (r) { if (r.rallies < C.RACE.rally.max && L.hoursLeft(s) >= 2) Q.rally(s); if (!r.ads && spare(s) > Q.adsCost(s)) Q.ads(s); }
};
/** Keeps approval up, then allies and buys where it can and invades where it is stronger. */
const president = (s) => {
  if (Er.canChoose(s)) return Er.newOrder(s);
  if (Er.ordered(s)) { for (const id in s.era.out) if (!s.era.did[id] && spare(s) > Er.fundCost(s, id) * 1.5) Er.fund(s, id); return; }
  if (!s.office || s.era) return; const w = s.world, all = Object.keys(C.LANDS); if (W.canFight(s)) W.battle(s, .75);
  for (let i = 0; w.orders > 0 && s.office && i < 12; i++) {
    const might = W.might(s), open = all.filter((id) => !W.mine(s, id) && !W.used(s, id) && w.war?.id !== id).sort((a, b) => w.lands[a].str - w.lands[b].str), can = (c) => spare(s) > c;
    const easy = open.find((id) => w.lands[id].tie === 'free' && W.reach(s, id) && w.lands[id].str < might * .75), sale = open.find((id) => !W.noSale(s, id) && can(W.buyCost(s, id)));
    if (w.approval < 50 && !W.used(s, 'speak')) W.speak(s); else if (w.approval < 40 && !W.used(s, 'works') && can(W.cost(s, C.WORLD.works.cost))) W.works(s);
    else if (sale && w.alarm < 50) W.buy(s, sale);
    else if (!w.war && easy && w.alarm < 45 && w.approval > 45) W.invade(s, easy); else if (!W.used(s, 'build') && can(W.cost(s, C.WORLD.build.cost))) W.build(s);
    else if (open.length && can(W.cost(s, C.WORLD.court.cost))) { const id = open.filter((x) => w.lands[x].tie === 'free').sort((a, b) => w.lands[b].rel - w.lands[a].rel)[0]; if (!id) break; w.lands[id].rel >= C.WORLD.ally.rel ? W.ally(s, id) : W.court(s, id); } else break;
  }
};
export const BOTS = {
  clock: { name: 'Job only', day() {} },
  crime: { name: 'Job plus crime', day: crime },
  landlord: { name: 'Job plus property', day: property },
  both: { name: 'Crime, then property', day(s) { crime(s); if (s.ops.drug?.tier === 'cocaine' || s.ops.drug?.tier === 'meth') property(s); } },
  mogul: { name: 'Crime, quits, then Motion and companies', day(s) {
    if (!s.quit) { crime(s); if (L.canQuit(s)) L.quitJob(s); return; }
    if (L.weekday(s) === 6) launder(s); politician(s); president(s);
    if (L.weekday(s) !== 0) return;
    const can = Object.entries(C.FIRMS).filter(([id, f]) => f.level <= E.level(s) && E.firmCount(s, id) < E.firmMax(s));
    const things = Object.entries(C.THINGS).filter(([id]) => !s.things.includes(id)), cheap = things[0], grown = (id) => E.firmCount(s, id) >= E.firmMax(s);
    // status first when it is small change, or when there is no company left worth buying
    while (things.length && spare(s) > E.priceOf(s, things[0][1]) && (E.priceOf(s, things[0][1]) < L.netWorth(s) * .12 || can.every(([id]) => grown(id)))) E.buyThing(s, things.shift()[0]);
    for (const [id, f] of can.reverse()) while (!grown(id) && spare(s) >= E.priceOf(s, f)) E.buyFirm(s, id);
    if (s.bizq) Z.answerBiz(s, spare(s) > Z.askCost(s, 'a') ? 'a' : 'b');
    for (const id of Object.keys(s.firms)) { const b = Z.bizOf(s, id); // the cheapest step anywhere, while it is small change
      for (let go = true; go;) { const k = Object.keys(b.up).sort((x, y) => (Z.stepCost(s, id, x) || Infinity) - (Z.stepCost(s, id, y) || Infinity))[0], c = Z.stepCost(s, id, k); go = c > 0 && c < spare(s) * .25; if (go) Z.improveBiz(s, id, k); }
      if (!b.auto) b.set = Z.tuned(s, id); }
    for (let h = C.HOMES.length - 1; h > s.home; h--) if (spare(s) > (C.HOMES[h].down) * 5) L.moveHome(s, h);
  } },
  free: { name: 'Crime, quits at $100,000, steady stocks', day(s) { crime(s); if (L.canQuit(s)) L.quitJob(s); if (s.market && spare(s) > 50) L.buyStock(s, 'RENT', L.r2(spare(s))); } },
};
/** Takes the deal, or fights when there is no deal. */
const court = (s) => { if (Lw.lenient(s)) return Lw.trial(s, 'probation'); const k = ['best', 'sharp', 'court'].find((x) => s.clean >= Lw.lawyerCost(s, x)); return s.charge.life || Lw.walkOdds(s, k) > .4 ? Lw.trial(s, 'fight', k) : Lw.trial(s, 'plead'); };
/** One season inside: quiet when there is a date to leave, up the ladder and out through the wall when there is not. */
export function serve(s, skill) {
  const j = s.jail, best = (t, ok) => Object.keys(t).filter(ok).at(-1); s.alert = null; if (!j.life) { Pr.quietYear(s); return; }
  while (s.jail && j.acts && !j.hole) {
    if (Pr.riotReady(s)) Pr.riot(s, skill); else if (j.watch > 45) Pr.behave(s); else if (Pr.canLead(s)) Pr.settleBoss(s, skill);
    else if (j.leader && j.shivs < Pr.PLAN.shivs) Pr.doHustle(s, 'shiv', skill); else if (j.allies < Pr.PLAN.allies) Pr.befriend(s); else if (Pr.foeOf(s) && Pr.strength(s) >= Pr.foeOf(s)[1]) Pr.settleBrawl(s, skill);
    else Pr.doHustle(s, best(Pr.HUSTLE, (k) => j.infamy >= Pr.HUSTLE[k].fame), skill);
    if (s.jail && j.leader && !j.keys && Sc.cash(s) >= Pr.PLAN.keys) Pr.buyKeys(s);
  }
  if (s.jail) Pr.lightsOut(s);
}
/** One day for a bot: work, live, act, settle up, sleep. Returns false once the life is over. */
export function botDay(s, bot, skill) {
  if (s.sharkOffer) D.answerShark(s, true); if (s.over) return false; s.alert = null;
  const law = () => { if (s.charge) court(s); return !!s.jail; }; if (law()) { serve(s, skill); return !s.over; } if (s.fugitive && spare(s) > Lw.PAPERS) Lw.newPapers(s);
  while (s.jailed.length) B.answerRunner(s, spare(s) > s.jailed[0].cost); if (s.raid) Tf.settleRaid(s); if (law()) return true;
  if (s.shark && spare(s) > s.shark.owe) D.payShark(s, s.shark.owe);
  if (s.offer) E.answerDeal(s, true); if (s.matter) { const q = Q.matterText(s); Q.answerMatter(s, !q.a[1] || spare(s) > q.a[1]); }
  if (s.box.card) Bx.settleFight(s); if (Bx.hunted(s)) Bx.settleHunt(s, .8);
  const step = F.wantsAsking(s); if (step === 'marry') F.marry(s, true); else if (step) F.haveKid(s, 'Micah');
  if (s.tale) { const all = St.choices(s, s.tale), i = all.findIndex((c) => !c.off); St.choose(s, s.tale, i < 0 ? all.length - 1 : i); }
  if (law()) return true; if (Cr.canRise(s)) Cr.promote(s);
  if (s.event) L.answer(s, s.clean > 400 - C.EVENTS[s.event].a[1] || C.EVENTS[s.event].a[1] >= 0 ? /* can afford it */ 'a' : 'b');
  const task = () => { for (const t of L.tasks(s)) t === 'job' ? L.work(s, skill) : L.runOp(s, t, skill); };
  task(); BOTS[bot].day(s); if (law()) return true; task();
  P.post(s, false);
  const p = s.partner, idle = s.day - s.social;
  const can = (id) => { const e = C.EVENINGS[id], c = L.eveningCost(s, e); return !(s.evening || s.did.includes(id) || e.hours > L.hoursLeft(s) || (e.partner && !p) || (e.pet && !s.pet) || (e.kid && !s.kid) || s.home < (e.home || 0) || (e.weekly && s.weekly[id] === L.week(s)) || (e.weekend && L.weekday(s) < 5) || (c && c * 4 > spare(s))); };
  const want = [s.stress > 25 && 'doctor', p && p.bond < 80 && 'date', (s.mood < 60 || s.stress > 20) && 'spa', (s.mood < 60 || idle > 4) && 'call', idle > 4 && 'gym', !p && E.level(s) && s.mood < 80 && 'out', p && 'stay', 'pet', 'kid', 'cook', 'record', 'film', 'read', 'rest'];
  for (const id of want) if (id && can(id)) L.evening(s, id);
  if (s.meet) F.answerMeet(s, true);
  if (L.billsNight(s)) {
    const due = L.billsTotal(s);
    if (s.market) for (const k of Object.keys(s.market.pos)) if (s.clean < due) L.sellStock(s, k, due - s.clean);
    for (const p of [...s.props]) if (s.clean < due) L.sellProp(s, p.id);
    L.payPart(s); if (s.sharkOffer) D.answerShark(s, true); if (s.over) return false;
  }
  L.sleep(s); return !s.over;
}
export function simulate(bot, weeks, lives, seed = 1, skill = 0.85, roll = null) {
  const byWeek = Array.from({ length: weeks + 1 }, () => []), alive = Array(weeks + 1).fill(0);
  for (let i = 0; i < lives; i++) {
    let s, k = 0; do s = L.newLife(Math.imul(seed + i + 7919 * k++, 2654435761)); while (roll !== null && s.roll !== roll);
    s.quiet = true; byWeek[0].push(L.netWorth(s)); alive[0]++;
    for (let w = 1; w <= weeks; w++) { for (let d = 0; d < 7 && !s.over; d++) botDay(s, bot, skill); byWeek[w].push(s.over ? 0 : L.netWorth(s)); if (!s.over) alive[w]++; }
  }
  const at = (a, q) => a[Math.round((a.length - 1) * q)];
  return byWeek.map((a, w) => { a.sort((x, y) => x - y); return { lo: at(a, .1), mid: at(a, .5), hi: at(a, .9), alive: alive[w] / lives }; });
}
