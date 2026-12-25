// node --test "casino/tests/*.test.js" (one process per file, in parallel)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as E from '../engine/empire.js';
import * as Pg from '../engine/page.js';
import * as F from '../engine/family.js';
import * as D from '../engine/fate.js';
import * as K from '../engine/casino.js';
import * as Q from '../engine/politics.js';
import * as W from '../engine/world.js';
import * as Er from '../engine/era.js';
import * as B from '../engine/trade.js';
import * as Tf from '../engine/turf.js';
import * as Z from '../engine/biz.js';
import * as X from '../engine/box.js';
import * as P from '../engine/puzzles.js';
import { simulate, botDay } from '../engine/bots.js';

const life = (over = {}) => Object.assign(L.newLife(7), { clean: 0, roll: 18, market: null, log: [], seen: [], hasty: true }, over); // a mail carrier, with no stories unless a test asks
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) < tol, `${m}: ${a} vs ${b}`);
const R = (seed) => { const r = { rng: seed }; return () => L.rand(r); };

test('jobs: 36, rising pay, every roll reachable', () => {
  assert.equal(C.JOBS.length, 36); C.JOBS.forEach((j, i) => { assert.ok(!i || j.gross >= C.JOBS[i - 1].gross); assert.ok(j.play.length); });
  const seen = new Set(); for (let i = 0; i < 2000; i++) { const s = L.newLife(i * 7919); seen.add(s.roll); assert.equal(s.clean, s.roll ? 800 : 2000); assert.equal(s.market, null); } assert.equal(seen.size, 37);
});
test('a mail carrier keeps $325 to $425 of a solid week', () => {
  const s = life(); let kept = 0;
  for (let d = 0; d < 5; d++) { L.work(s, 1 - 0.0001 - 0.05); if (d < 4) { s.event = null; L.sleep(s); } }
  kept = s.clean - L.billsTotal(s); assert.ok(kept >= 325 && kept <= 425, String(kept));
  for (let roll = 1; roll <= 36; roll++) { const g = C.JOBS[roll - 1].gross; near(g * (1 - L.taxRate(g)) - L.billsTotal(life({ roll })), C.BILLS.left(roll, g * (1 - L.taxRate(g))), 4, 'roll ' + roll); }
});
test('no sleep until the shift and the run are done; weekends are off', () => {
  const s = life({ clean: 1200 }); L.startOp(s, 'weed'); assert.deepEqual(L.tasks(s), ['job', 'drug']); assert.throws(() => L.sleep(s));
  L.work(s, .5); assert.throws(() => L.sleep(s)); L.runOp(s, 'drug', 1); assert.equal(L.dirtyTotal(s), 0); assert.equal(s.pot.drug, 120); assert.throws(() => L.work(s, 1)); L.sleep(s); assert.equal(s.day, 2);
  assert.deepEqual(L.tasks(life({ day: 6 })), []);
});
test('better work pays more, and pay lands on Friday after tax', () => {
  const pay = (x) => L.work(life(), x); assert.equal(pay(0), 154.8); assert.ok(pay(.5) < pay(.9)); assert.equal(pay(1), 283.8);
  const s = life({ day: 5, earned: 920 }); L.work(s, 0); assert.equal(s.clean, L.r2(1074.8 * .83)); assert.equal(s.earned, 0);
});
test('ready the same day, sloppy heat, and a bust that hits one operation and the bills', () => {
  const s = life({ clean: 2500, day: 6 }); L.startOp(s, 'acid'); s.day = 7; assert.deepEqual(L.tasks(s), ['drug']);
  L.runOp(s, 'drug', .1); near(L.bustChance(s, 'drug'), .06, 1e-9, 'heat');
  s.paidWeek = 1; s.dirty.loose = 9; for (let i = 0; ; i++) if (L.rand({ rng: i }) < .06) { s.rng = i; break; }
  L.sleep(s); assert.equal(s.dirty.drug + s.pot.drug, 0); assert.equal(s.dirty.loose, 9); assert.ok(s.ops.drug); assert.ok(L.bills(s).some((b) => b.name === 'Court fine' && b.amount === 250));
});
test('bills: Sunday gate, late fee, forced sale on the third notice, and no creep', () => {
  const s = life({ day: 7, clean: 100 }), due = L.billsTotal(s); assert.throws(() => L.sleep(s)); assert.throws(() => L.payBills(s));
  L.payPart(s); assert.equal(s.clean, 0); near(s.owed, (due - 100) * 1.1, .02, 'owed'); L.sleep(s);
  s.day = 14; s.clean = 9999; L.payBills(s); assert.equal(s.strikes, 0); assert.equal(s.owed, 0);
  const t = life(); for (const d of [7, 14, 21]) { t.day = d; assert.ok(!t.over); L.payPart(t); } assert.ok(t.sharkOffer > 0 && !t.over);
  const w = life(), first = L.bills(w); w.day = 7 * 60; assert.deepEqual(L.bills(w), first);
});
test('property: rent, breakage until repaired, loan interest and seizure', () => {
  const s = life({ clean: 15000 }); L.buyProp(s, 'studio'); assert.throws(() => L.borrow(s, 1, 9001)); L.borrow(s, 1, 9000);
  const go = () => { s.day = 7; s.paidWeek = 1; s.event = null; L.sleep(s); };
  go(); assert.equal(s.clean, 9000 - 180 + 280); s.props[0].broken = true; const c = s.clean; go(); assert.equal(s.clean, c - 180);
  L.repair(s, 1); assert.equal(s.clean, c - 180 - 800); s.clean = 100; go(); assert.equal(s.props.length, 0); assert.equal(s.clean, 100);
});
test('quitting needs $100,000 clean; then the market opens, shifts stop and a crew makes the runs', () => {
  const s = life({ clean: 99999, ops: { drug: { tier: 'weed', start: 1 }, gun: null } }); assert.throws(() => L.quitJob(s)); assert.throws(() => L.buyStock(s, 'GRID', 1)); assert.throws(() => L.sleep(s));
  s.clean = 100000; L.quitJob(s); assert.deepEqual(L.tasks(s), []); L.buyStock(s, 'GRID', 500); L.sellStock(s, 'GRID', Infinity); assert.equal(s.clean, 100000); L.sleep(s); assert.equal(s.pot.drug, 96);
  const u = life({ roll: 0, clean: 100000 }); assert.throws(() => L.buyStock(u, 'GRID', 1)); L.quitJob(u); L.buyStock(u, 'GRID', 1);
  for (const c of Object.values(C.STOCK_CLASSES)) near(c.table.reduce((t, [, p]) => t + p, 0), 1, 1e-9, 'odds');
});
test('homes: trade up, higher bills and limits, sell back, foreclosure instead of eviction', () => {
  const s = life({ clean: 30000 }), rent = L.bills(s)[0].amount; assert.throws(() => L.moveHome(s, 2)); L.moveHome(s, 1); assert.equal(s.clean, 10000); assert.equal(L.bills(s)[0].amount, rent + 60); assert.equal(L.netWorth(s), 30000);
  s.clean = 60000; L.moveHome(s, 2); assert.equal(s.clean, 0); L.moveHome(s, 0); assert.equal(s.clean, 80000);
  s.home = 1; s.clean = 0; for (const d of [7, 14, 21]) { s.day = d; L.payPart(s); } assert.ok(!s.over); assert.equal(s.home, 0); assert.equal(s.owed, 0);
});
test('house limit applies to every game, in every district', () => {
  C.HOMES.forEach((h, i) => { const s = life({ clean: 1e7, home: i, quiet: true }), lim = (s.home = i, K.maxBet(s)), over = lim + 1; assert.ok(lim >= h.max); K.enter(s);
    for (const f of [() => K.roulette(s, { red: lim, odd: 1 }), () => K.roulette(s, { n1: lim, n2: 1 }), () => K.bjDeal(s, over), () => K.baccarat(s, { player: lim, tie: 1 }), () => K.slots(s, over), () => K.war(s, over)]) assert.throws(f, /limit/); assert.equal(K.bankroll(s), 1e7); K.roulette(s, { red: lim, n1: lim }); });
});
test('evenings and events: three hours a night, choices change cash, mood and pets', () => {
  const s = life({ clean: 100, mood: 50 }); L.evening(s, 'out'); assert.equal(s.clean, 55); assert.equal(s.mood, 65); assert.throws(() => L.evening(s, 'rest'));
  s.event = 'cat'; L.answer(s, 'a'); assert.equal(s.pet, 'cat'); assert.ok(L.bills(s).some((b) => b.name === 'Cat food')); s.event = 'friend'; assert.throws(() => L.answer(s, 'a')); L.answer(s, 'b');
});
test('laundering: dirty first, only wagered money comes out clean', () => {
  const s = life({ clean: 100, dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(s); K.stake(s, 60); assert.equal(L.dirtyTotal(s), 0); assert.equal(s.clean, 90); s.casino.chips = 25; K.leave(s); assert.equal(s.clean, 115);
  const t = life({ dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(t); K.leave(t); assert.equal(L.dirtyTotal(t), 50);
});
test('roulette covers and pays every bet at even or better; slots return 102.6% and win 51% of spins', () => {
  for (const k of ['n0', 'n17', 'red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3', 'c1', 'c2', 'c3']) { let h = 0; for (let n = 0; n < 37; n++) h += K.returns(k, n); near(h / 37, (k[0] === 'n' ? 49 : 38) / 37, 1e-9, k); }
  for (let k = 0; k < 37; k++) { let h = 0; for (let n = 0; n < 37; n++) h += K.returns('n' + k, n) > 0; assert.equal(h, 1); } assert.equal(K.returns('n17', 17), 49); assert.equal(K.returns('n17', 25), 0); assert.equal(K.returns('n17', 18), 0); assert.equal(K.returns('n17', 0), 0);
  const y = C.SLOT.symbols; let rtp = 0, hit = 0; for (const a of y) for (const b of y) for (const c of y) { const p = a.weight * b.weight * c.weight / 8000, m = K.slotMultiple([a.id, b.id, c.id]); rtp += p * m; if (m) { hit += p; assert.ok(m > 1); } } near(rtp, 1.026, .002, 'rtp'); near(hit, .5125, .002, 'hits');
  assert.equal(K.slotMultiple(['seven', 'lemon', 'seven']), 5); assert.equal(K.slotMultiple(['lemon', 'lemon', 'bar']), 1.2); assert.equal(K.slotMultiple(['bar', 'bar', 'bar']), 75);
});
test('every puzzle can be solved', () => {
  for (let i = 0; i < 400; i++) {
    const t = P.town(R(i)); let at = t.start, n = 0; for (const x of t.best) while (at !== x) { const to = P.stepTowards(t, at, x); assert.ok(P.adjacent(t.n, at, to) && !t.walls.includes(to)); at = to; n++; } assert.equal(n, t.par);
    const h = P.heist(R(i)); { let c = h.cop, a = h.start; const left = new Set(h.stops); for (const x of h.path) { assert.ok((x === a || P.adjacent(5, a, x)) && !h.walls.includes(x)); a = x; c = P.patrolNext(h, c); assert.ok(!P.watched(h, c, a)); left.delete(x); } assert.equal(left.size, 0); }
    const p = P.pipes(R(i)); assert.ok(!P.flow(p).done); assert.ok(P.flow({ ...p, tiles: p.solved }).done); p.tiles.forEach((m, k) => assert.ok([0, 1, 2, 3].some((r) => { let x = m; while (r--) x = P.turn(x); return x === p.solved[k]; })));
    const w = P.weights(R(i)); assert.equal(w.use.reduce((a, k) => a + w.w[k], 0), w.target);
  }
});
test('every job has eight different games, and no working week repeats one', () => {
  for (let roll = 1; roll <= 36; roll++) { const s = life({ roll }), week = (w) => [0, 1, 2, 3, 4].map((d) => { s.day = w * 7 + d + 1; return L.gameFor(s, 'job')[0]; }); assert.equal(C.JOBS[roll - 1].play.length, 8); for (let w = 0; w < 8; w++) assert.equal(new Set(week(w)).size, 5, C.JOBS[roll - 1].title); }
  for (let i = 0; i < 300; i++) for (const h of [0, 1, 2]) for (const [x, y] of P.squiggle(R(i), h)) assert.ok(x >= 20 && x <= 280 && y > 12 && y < 188, `${x} ${y}`);
});
test('every job and crime names a game, and lives replay from their seed', () => {
  for (let roll = 0; roll <= 36; roll++) { const s = life({ roll }); s.quiet = true; for (let d = 0; d < 60 && !s.over; d++) botDay(s, 'crime', .8); }
  assert.deepEqual(simulate('both', 20, 5, 3), simulate('both', 20, 5, 3));
});
test('job alone stalls, crime grows', () => {
  const a = simulate('clock', 40, 60).at(-1), b = simulate('crime', 40, 60).at(-1); assert.ok(b.mid > 3 * a.mid, `${a.mid} ${b.mid}`);
});

test('Motion: things raise it, levels bring cheaper loans, higher limits and discounts, selling never profits', () => {
  const s = life({ clean: 1e13, quit: true }), base = K.maxBet(s); assert.equal(E.level(s), 0);
  for (const id in C.THINGS) { const cost = E.priceOf(s, C.THINGS[id]); assert.ok(cost > C.THINGS[id].cost * C.RESALE.thing, id); const m = E.motion(s); E.buyThing(s, id); assert.ok(E.motion(s) > m); assert.throws(() => E.buyThing(s, id)); }
  s.home = 4; assert.equal(E.level(s), 9); assert.ok(K.maxBet(s) > base * 1e6); assert.equal(L.loanRate(s), .005); assert.ok(L.bills(s).some((b) => b.amount === E.upkeep(s)));
  C.MOTION.forEach((m, i) => { const p = C.MOTION[i - 1]; if (p) assert.ok(m.need > p.need && m.loan < p.loan && m.limit > p.limit && m.discount > p.discount); });
  assert.ok(C.RESALE.firm < 1 - C.MOTION[9].discount);
  E.sellThing(s, 'cure'); E.beSeen(s); assert.ok(s.buzz > 0 && s.evening);
});
test('every company tier can be reached with only the Motion on sale before it', () => {
  const max = C.HOMES.at(-1).motion, things = Object.values(C.THINGS).sort((a, b) => a.cost - b.cost);
  for (const f of Object.values(C.FIRMS)) { let m = max, i = 0; while (m < C.MOTION[f.level].need) { assert.ok(things[i], f.name); m += things[i++].motion; } assert.ok(!i || things[i - 1].cost <= f.cost * 6, `${f.name} needs ${things[i - 1]?.name}`); }
  assert.ok(Object.values(C.FIRMS).reduce((t, f) => t + f.cost, 0) * C.FIRM_MAX > 1e12);
  near(C.FIRM_WEEKS.reduce((t, w) => t + w.p, 0), 1, 1e-9, 'weeks'); near(C.DEAL.ends.reduce((t, w) => t + w.p, 0), 1, 1e-9, 'deals');
});
test('companies, credit and deals settle to the dollar', () => {
  const s = life({ clean: 1e6, quit: false, things: ['suit', 'diver', 'coupe'] }); assert.throws(() => E.buyFirm(s, 'barber'), /Quit/); s.quit = true; assert.throws(() => E.buyFirm(s, 'club'), /Motion/);
  const w = L.netWorth(s), pay = E.priceOf(s, C.FIRMS.truck); for (let i = 0; i < 5; i++) E.buyFirm(s, 'truck'); assert.throws(() => E.buyFirm(s, 'truck')); assert.equal(L.netWorth(s), w + 5 * (C.FIRMS.truck.cost - pay));
  assert.equal(E.creditRoom(s), 40000); assert.throws(() => E.takeCredit(s, 40001)); E.takeCredit(s, 40000); const c = s.clean; E.sellFirm(s, 'truck'); assert.equal(s.credit, 32000); assert.equal(s.clean, c + 6000); E.payCredit(s, 1e9); assert.equal(s.credit, 0);
  s.offer = { name: 'a test', stake: 5000 }; const n = L.netWorth(s); E.answerDeal(s, true); assert.equal(L.netWorth(s), n); assert.equal(s.offer, null); s.day = s.deals[0].due; E.empireMonday(s); assert.equal(s.deals.length, 0);
  s.credit = 1e6; s.clean = 0; E.empireMonday(s); assert.ok(!Object.keys(s.firms).length); // unpayable credit takes the companies, never a crash
});
test('milestones fire once each, up to a trillion, and big money reads short', () => {
  const s = life({ clean: 5e6 }); assert.equal(L.milestone(s)[1], 'Millionaire'); assert.equal(L.milestone(s), null); s.clean = 1.5e12; assert.equal(L.milestone(s)[1], 'Trillionaire'); assert.equal(L.milestone(s), null);
  assert.equal(L.usd(9999999), '$9,999,999'); assert.equal(L.usd(12500000), '$12.5M'); assert.equal(L.usd(-3.42e9), '-$3.42B'); assert.equal(L.usd(999999999999), '$999.99B'); assert.equal(L.usd(1e12), '$1T');
});
test('a life saved before homes and Motion still loads and plays on', () => {
  const s = life({}); for (const k of ['home', 'things', 'buzz', 'firms', 'credit', 'offer', 'deals', 'mark']) delete s[k]; L.upgrade(s); assert.equal(typeof L.netWorth(s), 'number'); for (const t of L.tasks(s)) t === 'job' ? L.work(s, 1) : L.runOp(s, t, 1); L.sleep(s); assert.equal(s.day, 2);
});

const someone = (o = {}) => ({ name: 'Vera', sex: 'f', look: { skin: '#d9a47c', hair: 'bob', hairColor: '#15110f', top: '#23282c', build: 'lean', extra: 'none' }, since: 1, level: 1, floor: 1, bond: 60, married: false, said: -1, ...o });
const known = ['suit', 'diver', 'coupe']; // 12 Motion: Local face
test('meeting someone is chance, needs Local face and a decent mood, and happens at most once a day', () => {
  const go = (o, where = 'out') => { let n = 0; for (let i = 0; i < 2000; i++) { const s = life({ rng: i * 977, quiet: true, things: known, mood: 60, ...o }); if (F.mingle(s, where)) n++; assert.equal(F.mingle(s, where), null); } return n / 2000; };
  near(go({}), C.FAMILY.chance.out, .04, 'out'); near(go({}, 'stroll'), C.FAMILY.chance.stroll, .04, 'stroll'); assert.equal(go({ things: [] }), 0); assert.equal(go({ mood: 39 }), 0); assert.equal(go({ partner: someone() }), 0);
  const s = life({ things: known, mood: 60, into: 'm' }); while (!s.meet) { s.metDay = 0; F.mingle(s, 'out'); } assert.equal(s.meet.sex, 'm'); F.answerMeet(s, true); assert.equal(s.partner.bond, 50); assert.equal(F.nextStep(s), null);
});
test('marriage waits for the next level and a strong bond, then halves tax and lifts income; a child cuts tax again', () => {
  const pay = (o) => { const s = life({ roll: 18, day: 5, earned: 0, mood: 50, ...o }), c = s.clean; L.work(s, .8); return s.clean - c; }, g = 1290 / 5 * .92, tax = g * L.taxRate(g);
  near(pay({}), g - tax, .02, 'single'); near(pay({ partner: someone({ married: true }) }), g * 1.1 - g * 1.1 * L.taxRate(g) * .5, .02, 'married'); near(pay({ partner: someone({ married: true }), kid: {} }), g * 1.1 - g * 1.1 * L.taxRate(g) * .4, .02, 'kid');
  const s = life({ things: known, partner: someone() }); assert.equal(F.nextStep(s), null); s.things = [...known, 'chrono', 'saloon']; assert.equal(F.nextStep(s), 'marry'); s.partner.bond = 49; assert.equal(F.nextStep(s), null); s.partner.bond = 60;
  F.marry(s, false); assert.equal(F.wantsAsking(s), null); assert.equal(F.nextStep(s), 'marry'); F.marry(s, true); assert.ok(s.partner.married); assert.equal(F.nextStep(s), null);
  s.things.push('canvas', 'super'); assert.equal(F.nextStep(s), 'kid'); F.haveKid(s, 'Iris'); assert.equal(s.kid.name, 'Iris'); assert.equal(F.nextStep(s), null);
  const e = life({ quit: true, firms: { truck: 5 } }), one = E.firmNet(e); e.partner = someone({ married: true }); near(E.firmNet(e) / one, 1.1 * .9 / .8, 1e-9, 'company tax');
});
test('neglect ends it; divorce takes half of clean money and assets and leaves dirty money alone', () => {
  const s = life({ clean: 1000001, dirty: { drug: 500, gun: 0, loose: 7 }, home: 1, things: ['suit', 'diver', 'coupe', 'chrono'], firms: { truck: 4, club: 1 }, props: [{ id: 1, type: 'studio', loan: 0 }, { id: 2, type: 'house', loan: 0 }], partner: someone({ married: true, bond: 2 }), mood: 60, day: 2, ops: { drug: null, gun: null }, quiet: false });
  F.familyNight(s); assert.equal(s.partner, null); assert.equal(s.alert.kind, 'divorce'); assert.equal(s.clean, 500000.5); assert.equal(L.dirtyTotal(s), 507); assert.deepEqual(s.things.sort(), ['chrono', 'diver']); assert.equal(Object.values(s.firms).reduce((a, b) => a + b), 3); assert.equal(s.props.length, 2); assert.equal(s.home, 0); assert.equal(s.mood, 25); // house kept, condo gone, studio kept
  const d = life({ clean: 900, partner: someone({ bond: 1 }) }); F.familyNight(d); assert.equal(d.alert.kind, 'breakup'); assert.equal(d.clean, 900);
});
test('low mood builds stress, stress kills, good mood heals it', () => {
  const s = life({ mood: 0, quiet: true }); let n = 0; while (!s.over && n < 99) { s.mood = 0; D.stressNight(s); n++; } assert.equal(s.over, 'stress'); assert.ok(n >= 12 && n <= 15, String(n)); assert.throws(() => L.sleep(s));
  const c = life({ mood: 80, stress: 50 }); D.stressNight(c); assert.equal(c.stress, 46);
  const l = life({ mood: 60 }); D.tableMood(l, -500, 1000); assert.equal(l.mood, 42); D.tableMood(l, -5, 1000); assert.equal(l.mood, 42);
  const w = life({ day: 20, social: 1, credit: 0 }); assert.deepEqual(D.strains(w).map((x) => x[1]), [-4]);
});
test('ruin: assets are sold first, one shark loan is offered, and defaulting on it is fatal', () => {
  const rich = life({ clean: 0, day: 21, strikes: 2, owed: 500, home: 1 }); L.payPart(rich); assert.ok(!rich.over && !rich.sharkOffer); assert.equal(rich.home, 0); assert.ok(rich.clean > 10000);
  const s = life({ clean: 5, day: 21, strikes: 2, owed: 500, quiet: true }); L.payPart(s); const owed = s.sharkOffer; assert.ok(owed > 500 && !s.over); assert.throws(() => L.sleep(s), /answer/); D.answerShark(s, true); const t = D.sharkTerms(owed); assert.equal(s.shark.owe, t.owe); assert.equal(s.clean, L.r2(t.loan - owed)); assert.equal(s.shark.due, 50); assert.equal((s.shark.due - 1) % 7, 0);
  const p = structuredClone(s); p.clean = 1e5; D.payShark(p, 1e9); assert.equal(p.shark, null);
  s.day = s.shark.due; s.clean = 1; D.sharkMonday(s); assert.equal(s.over, 'sharks');
  const no = life({ sharkOffer: 900 }); D.answerShark(no, false); assert.equal(no.over, 'evicted'); const twice = life({ shark: { owe: 10, due: 99 } }); D.ruin(twice, 50); assert.equal(twice.over, 'sharks');
});
test('a child inherits the estate, less 40% of the cash, and starts clean', () => {
  const s = life({ clean: 1000, home: 2, quit: true, things: known, firms: { truck: 2 }, dirty: { drug: 9, gun: 0, loose: 0 }, kid: { name: 'Iris', born: 1, look: someone().look }, over: 'stress', shark: { owe: 5, due: 9 }, mark: 1 }); const n = D.inherit(s, 5);
  assert.equal(n.who.name, 'Iris'); assert.equal(n.gen, 2); assert.equal(n.home, 2); assert.ok(n.quit && !n.over && !n.shark && !n.kid); assert.equal(L.dirtyTotal(n), 0); assert.equal(n.clean, 600 + (n.roll ? C.START.employed : C.START.unemployed)); assert.equal(n.line[0].cause, 'stress'); L.sleep(n);
  assert.throws(() => D.inherit(life({ over: 'stress' }), 1));
});

const at = (rank, suit) => suit * 13 + rank;
test('blackjack side bets: what pays, their own limit, and the house edge', () => {
  assert.equal(K.pairPays([at(4, 0), at(4, 0)])[0], 27); assert.equal(K.pairPays([at(4, 0), at(4, 2)])[0], 13); assert.equal(K.pairPays([at(4, 0), at(4, 1)])[0], 7); assert.equal(K.pairPays([at(10, 0), at(11, 0)])[0], 0);
  for (const [r, w] of [[[0, 1, 2], 30], [[12, 0, 11], 30], [[12, 0, 1], 0], [[5, 3, 4], 30], [[3, 3, 4], 0]]) assert.equal(K.straightPays(r.map((x, i) => at(x, i)))[0], w, String(r));
  const s = life({ clean: 1e6 }), max = K.maxBet(s), side = K.sideMax(s); K.enter(s); assert.equal(side, max / 2);
  assert.throws(() => K.bjDeal(s, max, { pair: side + 1 }), /limit/); assert.throws(() => K.bjDeal(s, 0, { pair: 5 }), /main bet/); assert.equal(K.bankroll(s), 1e6);
  const g = K.bjDeal(s, max, { pair: side, straight: side }); assert.equal(g.staked, max); assert.equal(K.bankroll(s), L.r2(1e6 - 2 * max + g.side.pair.back + g.side.straight.back + g.back));
  const N = 400000, sum = { pair: 0, straight: 0 }, q = life({ clean: 1e12, quiet: true, cheat: true }); K.enter(q);
  for (let i = 0; i < N; i++) { q.casino.bj = null; const h = K.bjDeal(q, 1, { pair: 100, straight: 100 }); sum.pair += h.side.pair.back; sum.straight += h.side.straight.back; }
  near(1 - sum.pair / N / 100, -.029, .03, 'pairs'); near(1 - sum.straight / N / 100, -.025, .03, 'straight');
});
test('posting: once a day, the right gains, viral odds, a bust, and a fine that lasts two Sundays', () => {
  const s = life({ clean: 0 }); const r = Pg.post(s, false); assert.ok(r.gain >= 3 && r.gain <= 8); assert.throws(() => Pg.post(s, false), /One post/); assert.throws(() => Pg.post(life(), true), /nothing risky/);
  let viral = 0, bust = 0; const N = 20000;
  for (let i = 0; i < N; i++) {
    const q = life({ rng: i * 977, quiet: true, clean: 0, ops: { drug: { tier: 'weed', start: 1 }, gun: null }, dirty: { drug: 40, gun: 0, loose: 9 } }), x = Pg.post(q, true);
    if (x.busted) { bust++; assert.equal(q.ops.drug, null); assert.equal(L.dirtyTotal(q), 9); assert.equal(q.page.followers, 0); assert.equal(q.alert.kind, 'raid'); }
    else { assert.ok(q.ops.drug); assert.ok(x.viral ? x.gain >= 500 && x.gain <= 1000 : x.gain >= 15 && x.gain <= 25); } if (x.viral) viral++;
  }
  near(viral / N, .1, .01, 'viral'); near(bust / viral, .5, .04, 'caught');
  const f = life({ clean: 1e5, day: 7, fines: { amount: 150, weeks: 2 } }), base = L.billsTotal({ ...f, fines: null }); assert.equal(L.billsTotal(f), base + 150);
  L.payBills(f); assert.equal(f.fines.weeks, 1); f.day = 14; L.payBills(f); assert.equal(f.fines, null);
});
test('sponsors sign at each milestone, pay a bonus once, and the weekly fee steps up', () => {
  for (const [from, bonus, weekly] of [[99, 1000, 100], [999, 5000, 200], [2499, 10000, 300], [4999, 10000, 400], [9999, 10000, 500], [99999, 1e6, 50000], [999999, 5e7, 2e6]]) {
    const deal = C.PAGE.deals.findIndex((d) => d.at === from + 1), s = life({ clean: 0, page: { followers: from, last: 0, deal, posts: [] } }); Pg.post(s, false);
    assert.equal(s.pot.clean, bonus); assert.equal(s.alert.weekly, weekly); Pg.pageMonday(s); assert.equal(s.clean, weekly); s.day++; Pg.post(s, false); assert.equal(s.pot.clean, bonus);
  }
  const s = life({ clean: 0, page: { followers: 2499, last: 0, deal: 0, posts: [] } }); Pg.post(s, false); assert.equal(s.pot.clean, 16000); assert.equal(s.page.deal, 3);
  assert.deepEqual(Pg.reach(life(), 'safe'), [3, 8]); const big = life({ page: { followers: 50000, last: 0, deal: 5, posts: [] } }); assert.deepEqual(Pg.reach(big, 'risky'), [265, 425]); assert.deepEqual(Pg.reach(big, 'safe'), [153, 308]);
  const old = life(); delete old.page; delete old.fines; L.upgrade(old); Pg.post(old, false);
});

test('evenings: hours add up, nightly things repeat every night, weekly ones once a week and hit harder', () => {
  const s = life({ clean: 5000, mood: 40, stress: 60 }); L.evening(s, 'read'); assert.equal(s.stress, 57); assert.throws(() => L.evening(s, 'read'), /already/); assert.throws(() => L.evening(s, 'out'), /3 hours/); assert.ok(!s.evening);
  L.evening(s, 'film'); L.evening(s, 'call'); assert.ok(s.evening); assert.throws(() => L.evening(s, 'bath'), /over/);
  s.done.job = true; L.sleep(s); s.event = null; assert.equal(L.hoursLeft(s), 3); L.evening(s, 'read'); assert.throws(() => L.evening(s, 'call'), /Once a week/); L.evening(s, 'rest'); assert.ok(s.evening);
  s.day = 8; s.hours = 0; s.did = []; s.evening = false; L.evening(s, 'call'); assert.throws(() => L.evening(s, 'pool'), /home/); assert.throws(() => L.evening(s, 'away'), /weekend|hours/);
  const all = Object.values(C.EVENINGS), per = (w, k) => { const x = all.filter((e) => !!e.weekly === w && e.hours); return x.reduce((t, e) => t + e[k], 0) / x.reduce((t, e) => t + e.hours, 0); };
  assert.ok(per(true, 'mood') > 2 * per(false, 'mood')); assert.ok(per(true, 'stress') > 3 * per(false, 'stress')); assert.ok(all.filter((e) => !e.weekly).length >= 14);
});
test('running crime costs no mood; getting caught costs a lot of mood and stress, but cannot kill on the spot', () => {
  const s = life({ mood: 60, ops: { drug: { tier: 'weed', start: 1 }, gun: null } }); L.runOp(s, 'drug', .9); assert.equal(s.mood, 60); assert.equal(s.stress, 0);
  D.caught(s); assert.equal(s.mood, 35); assert.equal(s.stress, 30); D.caught(s); D.caught(s); D.caught(s); assert.equal(s.stress, 90); s.stress = 95; D.caught(s); assert.equal(s.stress, 95);
  let hit = 0; for (let i = 0; i < 400 && !hit; i++) { const q = life({ rng: i * 977, day: 7, paidWeek: 1, mood: 60, clean: 100, dirty: { drug: 0, gun: 500, loose: 0 }, ops: { drug: null, gun: { tier: 'guns', start: 1 } }, done: { gun: true } }); L.sleep(q); if (q.alert?.kind === 'caught') { hit = 1; assert.equal(q.alert.lost, 500); assert.ok(q.stress > 25); assert.equal(q.court, C.OPS.guns.fine); } } assert.ok(hit);
  const a = life(); D.tell(a, { kind: 'caught' }); D.tell(a, { kind: 'cold' }); D.tell(a, { kind: 'stress' }); assert.equal(a.alert.then.then.kind, 'stress');
});

const rich = (over = {}) => life({ quit: true, home: 4, clean: 1e11, mood: 90, day: 2, paidWeek: 99, pol: { influence: 100, laws: [], bill: null, acts: {}, gift: 0, run: null }, ...over });
const elect = (over = {}) => { const s = rich(over); W.takeOffice(s); s.alert = null; return s; };
test('politics opens at a billion with the right Motion, and never before', () => {
  const things = ['suit', 'diver', 'coupe', 'chrono', 'saloon', 'canvas', 'super', 'skeleton', 'yacht', 'stable', 'heli', 'jet', 'master', 'club'];
  for (const [o, open] of [[{ clean: 5e8, things: things.slice(0, 13) }, false], [{ clean: 9e9, things: [] }, false], [{ clean: 9e9, things }, true]]) { const s = rich({ pol: null, ...o }); Q.checkPolitics(s); assert.equal(!!s.pol, open); assert.equal(!!s.alert, open); }
});
test('influence: once a day each, and laws need enough of it', () => {
  const s = rich(); s.pol.influence = 0; Q.donate(s); Q.gala(s); assert.equal(s.pol.influence, C.POLITICS.donate.gain + C.POLITICS.gala.gain); assert.ok(s.evening); assert.throws(() => Q.donate(s), /today/); s.day += 7; Q.donate(s);
  assert.throws(() => Q.lobby(s, 'boom'), /influence/); Q.lobby(s, 'credit'); assert.throws(() => Q.lobby(s, 'gaming'), /One bill/); const a = Q.voteOdds(s); Q.push(s); near(Q.voteOdds(s) - a, .15, 1e-9, 'push'); assert.throws(() => Q.push(s));
  let yes = 0; const N = 2000; for (let i = 0; i < N; i++) { const q = rich({ rng: i * 7717, day: 22 }); q.pol.influence = 50; q.pol.bill = { id: 'tax', due: 22, push: false }; Q.politicsMonday(q); if (Q.law(q, 'tax')) yes++; assert.equal(q.pol.bill, null); } near(yes / N, .65, .035, 'vote');
});
test('every law does what it says', () => {
  const s = rich({ firms: { truck: 5 } }), before = { inc: E.firmIncome(s), net: E.firmNet(s), max: E.firmMax(s), loan: L.loanRate(s), bet: K.maxBet(s) }; s.pol.laws = Object.keys(C.LAWS);
  near(E.firmIncome(s), before.inc * 1.4, .01, 'boom'); near(E.firmNet(s), before.net * 1.4 * .9 / .8, .01, 'tax'); assert.equal(E.firmMax(s), 10); near(L.loanRate(s), before.loan / 2, 1e-9, 'loan'); assert.equal(K.maxBet(s), before.bet * 5); E.buyFirm(s, 'truck');
  for (let i = 0; i < 300; i++) { const q = rich({ rng: i, firms: { space: 1 }, clean: 0 }); q.pol.laws = ['contracts']; E.empireMonday(q); assert.ok(q.clean >= 28e9 * .8 * .99); }
  const h = rich({ kid: { name: 'Micah', look: {} }, over: 'stress' }); h.pol.laws = ['estate']; const n = D.inherit(h, 1); assert.ok(n.clean >= 1e11); assert.equal(n.pol.influence, 50);
});
test('the record: busts count, expunging clears it, and the race gets dearer and harder', () => {
  const s = rich(); s.pol.laws = ['tax', 'boom', 'trust']; const cost = {}, polls = {}, go = (q, k) => { cost[k] = Q.raceCost(q); const c = structuredClone(q); Q.run(c); polls[k] = c.pol.run.polls; };
  go(s, 'clean'); D.caught(s); assert.equal(s.record, 1); assert.equal(Q.standing(s), 'open'); go(s, 'open'); Q.expunge(s); assert.equal(Q.standing(s), 'expunged'); s.clean = 1e11; go(s, 'expunged'); assert.throws(() => Q.expunge(s));
  assert.ok(cost.clean * 2 < cost.expunged && cost.expunged * 2 < cost.open); assert.ok(polls.clean > polls.expunged && polls.expunged > polls.open);
  const few = rich(); few.pol.laws = ['tax', 'boom']; assert.throws(() => Q.run(few), /3 laws/); few.pol.laws.push('trust'); few.pol.influence = 99; assert.throws(() => Q.run(few), /influence/);
  const win = (o, active) => { let w = 0; const N = 600; for (let i = 0; i < N; i++) { const q = rich({ rng: i * 977, ...o }); q.pol.laws = ['tax', 'boom', 'trust']; Q.run(q); for (let k = 0; k < 4; k++) { if (active) { for (let r = 0; r < 3; r++) { q.hours = 0; Q.rally(q); } Q.ads(q); } q.day += 7; Q.politicsMonday(q); if (q.matter) Q.answerMatter(q, q.matter.kind === 'accuse'); } if (q.office) w++; } return w / N; };
  assert.ok(win({}, true) > .94); assert.ok(win({}, false) > .8); const ex = win({ past: true }, true), op = win({ record: 2 }, true); assert.ok(ex > .7 && ex < .95, String(ex)); assert.ok(op < .65, String(op)); assert.ok(win({ record: 2 }, false) < .1);
  let acc = 0; for (let i = 0; i < 2000; i++) { const q = rich({ rng: i * 31 }); Q.politicsMonday(q); if (q.matter) acc++; } assert.equal(acc, 0); for (let i = 0; i < 2000; i++) { const q = rich({ rng: i * 31, past: true }); Q.politicsMonday(q); if (q.matter?.kind === 'accuse') acc++; } near(acc / 2000, .16, .03, 'accusers');
});
test('gifts arrive now and then, and are really yours', () => {
  let n = 0; for (let i = 0; i < 1000; i++) { const s = rich({ rng: i * 7, day: 36 }), a = L.netWorth(s); Q.politicsMonday(s); if (s.alert) { n++; assert.ok(L.netWorth(s) > a); assert.equal(s.pol.gift, 6); } } near(n / 1000, .22, .04, 'gifts');
});
test('office: no bills, a few orders a week, each country once', () => {
  const s = elect({ day: 7, court: 500, paidWeek: 0 }); assert.equal(L.billsTotal(s), 0); assert.equal(s.world.orders, 3); assert.equal(W.power(s), 0); assert.equal(W.titleOf(s), 'President');
  W.build(s); assert.throws(() => W.build(s), /this week/); W.court(s, 'bell'); assert.throws(() => W.court(s, 'bell'), /this week/); W.speak(s); assert.throws(() => W.court(s, 'eska'), /No orders/); L.sleep(s); assert.equal(s.world.orders, 3); assert.equal(s.world.weeks, 1);
  const q = elect(); assert.throws(() => W.invade(q, 'aste'), /reach/); assert.throws(() => W.ally(q, 'bell'), /like you/); assert.throws(() => W.buy(q, 'aste')); q.world.lands.aste.rel = 90; assert.throws(() => W.buy(q, 'aste'), /weaker/);
  for (const [id, x] of Object.entries(C.LANDS)) for (const n of x.by) assert.ok(n === 'home' || C.LANDS[n], id);
});
test('war: strength decides it, winners hold the land, losers pay, and high alarm brings one to you', () => {
  const fight = (army, id) => { let w = 0; for (let i = 0; i < 300; i++) { const s = elect({ rng: i * 131 }); s.world.army = army; s.world.lands[id].tie = 'free'; s.world.war = { id, front: 50, theirs: false, extra: 0, weeks: 0 }; for (let k = 0; k < 11 && s.world?.war && s.office; k++) { s.world.approval = 80; s.world.alarm = 0; W.worldMonday(s); s.matter = null; } if (s.world.lands[id].tie === 'held') w++; } return w / 300; };
  const strong = fight(80, 'doru'), even = fight(32, 'doru'), weak = fight(14, 'doru'); assert.ok(strong > .95, String(strong)); assert.ok(even > .15 && even < .85, String(even)); assert.ok(weak < .16, String(weak));
  let hit = 0; for (let i = 0; i < 400; i++) { const s = elect({ rng: i * 53 }); s.world.alarm = 90; W.worldMonday(s); if (s.world.war) { hit++; assert.ok(s.world.war.theirs); } } near(hit / 400, C.WORLD.coalition.p, .08, 'attacks');
});
test('taking every country makes you ruler; zero approval throws you out; an heir keeps the chair', () => {
  const s = elect(); for (const id in C.LANDS) s.world.lands[id].tie = 'held'; s.world.lands.bell = { str: 16, rel: 90, tie: 'free' }; W.buy(s, 'bell'); assert.equal(W.power(s), 1); assert.ok(s.world.won); assert.equal(s.alert.title, 'Ruler of the world');
  s.alert = null; const h = structuredClone(s); h.over = 'stress'; h.kid = { name: 'Micah', look: {} }; const n = D.inherit(h, 3); assert.ok(n.office); assert.equal(n.world.approval, 40); assert.equal(n.record, 0);
  s.world.approval = .5; W.worldMonday(s); assert.equal(s.office, false); assert.equal(s.pol.influence, 40); assert.ok(W.power(s) > .3 && W.power(s) < .7); L.sleep(s);
  const old = life(); for (const k of ['pol', 'world', 'office', 'matter', 'record', 'past']) delete old[k]; old.log = [{ day: 1, text: 'Busted. The weed money is gone', amount: 0 }]; L.upgrade(old); assert.equal(old.record, 1); L.work(old, 1); L.sleep(old);
});

const dealer = (trade = {}, over = {}) => life({ clean: 2e6, mood: 60, ops: { drug: { tier: 'weed', start: 1 }, gun: null }, trade: { ...B.newTrade(), ...trade }, ...over });
test('trade: size and quality multiply the take, runners take a cut, guns only pay the cut', () => {
  const take = (t, slot = 'drug') => { const s = dealer(t, { day: 1, done: { job: true }, ops: { drug: { tier: 'weed', start: 1 }, gun: { tier: 'guns', start: -9 } } }); return L.runOp(s, slot, 1); };
  assert.equal(take({}), 120); assert.equal(take({ size: 2, grade: 1 }), 120 * 3 * 1.3); assert.equal(take({ run: 1 }), 102); assert.equal(take({ size: 5, grade: 4 }, 'gun'), 800);
  const s = dealer(); for (const k of ['size', 'grade', 'auto', 'run']) { const had = s.clean, c = B.nextStep(s, k).cost; B.improve(s, k); assert.equal(s.clean, had - c); } while (B.nextStep(s, 'grade')) B.improve(s, 'grade'); assert.throws(() => B.improve(s, 'grade'), /better/); assert.throws(() => B.improve(life({ clean: 1e6 }), 'size'), /side job/);
  for (const v of Object.values(C.TRADE)) v.steps?.slice(2).forEach((x, i) => assert.ok(x.cost > v.steps[i + 1].cost));
});
test('trade: machines pack, runners deliver, and together the business runs itself', () => {
  const todo = (t, day) => L.tasks(dealer(t, { day, done: { job: true } })).includes('drug'); // weed packs on odd days and delivers on even ones
  assert.deepEqual([todo({}, 1), todo({}, 2)], [true, true]); assert.deepEqual([todo({ auto: 1 }, 1), todo({ auto: 1 }, 2)], [false, true]); assert.deepEqual([todo({ run: 1 }, 1), todo({ run: 1 }, 2)], [true, false]); assert.deepEqual([todo({ auto: 1, run: 1 }, 1), todo({ auto: 1, run: 1 }, 2)], [false, false]);
  const s = dealer({ auto: 3, run: 3 }, { done: { job: true } }); L.sleep(s); assert.equal(s.pot.drug, 108); // full skill, less 10%
  const d = dealer({ auto: 0 }, { day: 1, done: { job: true } }); L.runOp(d, 'drug', 1); B.improve(d, 'auto'); L.sleep(d); assert.equal(d.pot.drug, 120); // never paid twice in a day
  const old = life(); delete old.trade; L.upgrade(old); assert.equal(old.trade.size, 0);
});
test('trade: size draws the police, runners keep every bust off you', () => {
  near(L.bustChance(dealer({ size: 5 }), 'drug'), .08, 1e-9, 'heat'); near(L.bustChance(dealer({ size: 5, run: 3 }), 'drug'), .02, 1e-9, 'cover');
  const go = (t) => { let n = 0; for (let i = 0; i < 1500; i++) { const s = dealer(t, { rng: i * 977, day: 7, paidWeek: 1, clean: 1000, dirty: { drug: 5000, gun: 0, loose: 0 }, done: { drug: true }, ops: { drug: { tier: 'meth', start: -9 }, gun: null } }); L.sleep(s); if (s.dirty.drug) continue; n++;
    if (t.run) { assert.deepEqual([s.record, s.court, s.stress, s.jailed.length], [0, 0, 0, 1]); s.done = { job: true, drug: true }; assert.throws(() => L.sleep(s), /cell/); } else { assert.equal(s.record, 1); assert.equal(s.court, 1200 * (1 + (t.size || 0))); assert.ok(s.stress > 20); } } return n / 1500; };
  near(go({}), .09, .025, 'alone'); near(go({ size: 2 }), .11, .025, 'bigger'); near(go({ run: 1 }), .09, .025, 'runner'); near(go({ run: 2 }), .045, .02, 'network');
});

const ruler = (over = {}) => { const s = elect({ day: 7, paidWeek: 1, ...over }); for (const id in C.LANDS) s.world.lands[id].tie = 'client'; s.world.won = s.crown = true; s.kid = { name: 'Micah', look: {} }; return s; };
const monday = (s) => { s.alert = s.matter = s.event = s.offer = null; s.evening = true; s.day = L.week(s) * 7; s.paidWeek = L.week(s); s.mood = 80; s.stress = 0; L.sleep(s); };
test('the choice opens only with every country, and old saves that rule are asked', () => {
  const s = ruler(); assert.ok(Er.canChoose(s)); s.world.lands.bell.tie = 'free'; assert.equal(Er.canChoose(s), false); assert.throws(() => Er.newOrder(s), /every country/); assert.throws(() => Er.enslave(s), /every country/); assert.equal(Er.canChoose(life()), false);
  const old = ruler(); delete old.crown; delete old.era; L.upgrade(old); assert.equal(old.crown, true); assert.equal(old.era, null);
});
test('chains: rich for a few weeks, then a revolt that kills you and banishes the heir', () => {
  const ends = new Set(); for (let i = 0; i < 40; i++) {
    const s = ruler({ rng: i * 977 }); Er.enslave(s); const had = s.clean; let n = 0; assert.throws(() => W.build(s), /No orders/);
    while (!s.over && n < 9) { monday(s); n++; assert.ok(Er.unrest(s) > 0); if (!s.over) assert.ok(s.clean > had); } assert.equal(s.over, 'revolt'); ends.add(n); assert.throws(() => D.inherit(s, 1), /banished/); }
  assert.deepEqual([...ends].sort(), [3, 4, 5]);
});
test('new order: the fortune goes, the countries go free, and half a percent of their earnings comes in', () => {
  const s = ruler({ clean: 3e11, firms: { pharma: 3 }, things: ['suit'] }), given = Er.gift(s); assert.ok(given > 2.9e11); Er.newOrder(s);
  assert.equal(s.clean, C.ERA.keep); assert.deepEqual([s.firms, s.props, s.office, s.things.length, s.era.given], [{}, [], false, 1, given]); assert.equal(W.power(s), 0); assert.equal(Q.canRun(s), false);
  near(Er.cutTotal(s), Object.values(s.era.out).reduce((a, b) => a + b) * .005, 1, 'share'); assert.ok(Er.cutTotal(s) > 9e9 && Er.cutTotal(s) < 12e9);
  const was = s.clean; monday(s); assert.ok(s.clean - was > 9e9); assert.ok(L.billsTotal(s) < 1e9);
  const out = s.era.out.bell, c = s.clean, cost = Er.fundCost(s, 'bell'); Er.fund(s, 'bell'); near(s.era.out.bell, out + 1.6e9, 1, 'grown'); near(s.clean, c - cost, 1, 'paid'); assert.throws(() => Er.fund(s, 'bell'), /this week/); monday(s); Er.fund(s, 'bell');
});
test('new order: old age comes in the end, and the heir takes everything untaxed with a clean name', () => {
  const s = ruler({ record: 2 }); Er.newOrder(s); let n = 0; while (!s.over && n < 900) { monday(s); n++; } assert.equal(s.over, 'age'); assert.ok(n > C.ERA.age.from, String(n));
  const h = D.inherit(s, 5); assert.ok(h.clean >= s.clean); assert.deepEqual([h.era.kind, h.era.weeks, h.record, h.office, h.over], ['order', 0, 0, false, false]); assert.equal(Er.cutTotal(h), Er.cutTotal(s)); const w = h.clean; monday(h); assert.ok(h.clean > w);
});

test('runners: a lawyer keeps them quiet, and without one a few talk', () => {
  const held = (run, i = 1) => { const s = dealer({ run, size: 2 }, { rng: i * 977 }); s.dirty.drug = 900; B.arrest(s, 'drug'); return s; };
  const p = held(1), had = p.clean; assert.equal(p.dirty.drug, 0); B.answerRunner(p, true); assert.deepEqual([p.record, p.jailed.length, had - p.clean], [0, 0, C.LAWYER]); assert.throws(() => B.answerRunner(p, true), /cell/);
  const poor = held(1); poor.clean = 5; assert.throws(() => B.answerRunner(poor, true)); assert.equal(poor.jailed.length, 1);
  for (const [run, want] of [[1, .3], [2, .2], [3, .12]]) { let n = 0; for (let i = 0; i < 2000; i++) { const s = held(run, i); if (B.answerRunner(s, false)) { n++; assert.equal(s.record, 1); assert.ok(s.court > 0 && s.stress > 20); } else assert.equal(s.record, 0); } near(n / 2000, want, .035, 'flip ' + run); }
});
test('rivals: districts lift the take, raids come only to a real operation, and defence decides them', () => {
  const s = dealer({ size: 2, guard: 3 }); const was = B.topDay(s, 'drug'); let n = 0; while (!Tf.takeTurf(s, 'flats')) { s.day += 7; n++; assert.ok(n < 20); } near(B.topDay(s, 'drug'), was * 1.15, 1, 'take'); assert.throws(() => Tf.takeTurf(s, 'mid'), /day/); assert.throws(() => Tf.takeTurf(dealer(), 'flats'), /guards/); assert.throws(() => Tf.takeTurf(life({ clean: 1e6 }), 'flats'), /sell/);
  assert.equal(Tf.raidChance(dealer({ size: 1 })), 0); assert.ok(Tf.raidChance(s) > .3); assert.ok(Tf.raidChance(dealer({ size: 2, eyes: 3 })) < .04);
  const go = (t, score) => { let held = 0; for (let i = 0; i < 800; i++) { const r = dealer({ size: 3, ...t }, { rng: i * 977 }); r.dirty.drug = 500; r.raid = { who: 'X', str: 32 }; const x = Tf.settleRaid(r, score); assert.equal(r.raid, null); if (x.held) { held++; assert.ok(r.dirty.drug > 500); } else { assert.equal(r.dirty.drug, 0); assert.equal(r.trade.size, 2); } } return held / 800; };
  assert.ok(go({}) < .06); near(go({ guard: 2 }), .55, .06, 'even'); assert.ok(go({ guard: 3, wall: 3 }) > .93); assert.equal(go({}, .9), 1); assert.equal(go({ guard: 5 }, .2), 0);
  const o = dealer({ size: 3 }); o.turf.own = ['flats', 'mid']; o.raid = { who: 'X', str: 32 }; const x = Tf.settleRaid(o, 0); assert.deepEqual([x.gone, o.turf.own, o.trade.size], ['Midtown', ['flats'], 3]);
  let raids = 0; for (let i = 0; i < 700; i++) { const r = dealer({ size: 3 }, { rng: i * 977 }); for (r.day = 2; r.day <= 7; r.day++) Tf.turfNight(r); if (r.raid) { raids++; assert.throws(() => L.sleep(Object.assign(r, { day: 2, done: { job: true, drug: true } })), /gate/); } } near(raids / 700, .07, .03, 'weekly raids');
});
test('war: one battle a week, and its score moves the front', () => {
  const s = elect(); assert.equal(W.canFight(s), false); assert.throws(() => W.battle(s, 1), /no war/); s.world.war = { id: 'doru', front: 50, theirs: false, extra: 0, weeks: 0 }; const orders = s.world.orders;
  assert.equal(W.battle(s, 1), 16); assert.equal(s.world.war.front, 66); assert.equal(s.world.orders, orders); assert.throws(() => W.battle(s, 1), /this week/); s.world.did = {}; assert.equal(W.battle(s, 0), -10);
});
test('office closes the drug business for good, but not the casino', () => {
  const s = rich({ ops: { drug: { tier: 'meth', start: 1 }, gun: { tier: 'guns', start: 1 } } }); s.trade.size = 3; s.turf.own = ['mid']; s.dirty.drug = 700; W.takeOffice(s);
  assert.deepEqual([s.ops, s.trade.size, s.turf.own], [{ drug: null, gun: null }, 0, []]); assert.throws(() => L.startOp(s, 'weed'), /this job/); assert.equal(L.dirtyTotal(s), 700); K.enter?.(s);
  const old = rich({ ops: { drug: { tier: 'meth', start: 1 }, gun: null } }); for (const k of ['turf', 'jailed', 'raid']) delete old[k]; old.trade = { size: 2, grade: 0, auto: 1, run: 1 }; L.upgrade(old); assert.deepEqual([old.trade.size, old.trade.wall, old.turf.own.length], [2, 0, 0]); old.office = true; L.upgrade(old); assert.equal(old.ops.drug, null);
});

test('rakeback: a losing week pays 20% back on Monday, a winning one nothing, and visits net out', () => {
  const visit = (s, d) => { K.enter(s); if (d < 0) K.stake(s, -d); else s.casino.chips = d; K.leave(s); };
  const go = (...ds) => { const s = life({ day: 7, clean: 5000, paidWeek: 1, quiet: true }); for (const d of ds) visit(s, d); const c = s.clean; L.sleep(s); assert.equal(s.table, 0); return L.r2(s.clean - c); };
  const base = go(); assert.equal(L.r2(go(-1000) - base), 200); assert.equal(L.r2(go(-1000, 400) - base), 120); assert.equal(go(-300, 900), base);
  const s = life({ clean: 500 }); delete s.table; L.upgrade(s); visit(s, -100); assert.equal(s.table, -100);
});

const owner = (id = 'truck', n = 1, over = {}) => life({ quit: true, clean: 1e14, firms: { [id]: n }, ...over });
test('companies: a new one makes its plain profit, and careful settings and every upgrade beat it', () => {
  const long = (s, id, set) => { let rep = 50, f; for (let i = 0; i < 30; i++) { f = Z.forecast(s, id, set, rep, 1); rep = (rep + f.goal) / 2; } return f.profit; };
  for (const id in C.FIRMS) {
    const s = owner(id, 2), b = Z.bizOf(s, id), W = 2 * C.FIRMS[id].weekly; near(Z.forecast(s, id).profit / W, 1, 1e-6, id);
    const f = Z.forecast(s, id); near(f.sales - f.goods - f.wages - f.ads - f.rent, f.profit, W * 1e-6 + .1, 'adds up'); assert.ok(long(s, id, Z.tuned(s, id)) >= W * .995, id + ' tuned');
    const base = long(s, id, Z.tuned(s, id)); for (const k of ['reach', 'grade', 'kit', 'crew']) { b.up[k] = 1; assert.ok(long(s, id, Z.tuned(s, id)) > base * 1.01, `${id} ${k}`); b.up[k] = 0; }
    b.up.reach = 3; const tight = long(s, id, Z.tuned(s, id)); b.up.cap = 2; assert.ok(long(s, id, Z.tuned(s, id)) > tight * 1.01, id + ' capacity follows demand');
    for (const k in b.up) b.up[k] = 5; const full = long(s, id, Z.tuned(s, id)) / W; assert.ok(full > 5 && full < 9, `${id} ${full}`); assert.ok(full > 1.4 * long(s, id, { price: 1, make: 1, ads: 1, pay: 1 }) / W);
  }
});
test('companies: price, output, marketing and pay each pull the way you would expect', () => {
  const s = owner(), f = (o, rep = 50) => Z.forecast(s, 'truck', { ...{ price: 1, make: 1, ads: 1, pay: 1 }, ...o }, (Z.bizOf(s, 'truck'), rep), 1), x = f({});
  assert.ok(f({ price: 1.3 }).demand < x.demand && f({ price: 1.3 }).goal < x.goal); assert.ok(f({ make: 1.4 }).waste > .2 && f({ make: 1.4 }).profit < x.profit); assert.ok(f({ make: .6 }).unmet > .3 && f({ make: .6 }).goal < x.goal);
  assert.ok(f({ ads: 2 }).demand > x.demand && f({ ads: 2 }).ads === 2 * x.ads); assert.ok(f({ pay: 1.3 }).goal > x.goal && f({ pay: 1.3 }).wages > x.wages); assert.ok(f({}, 80).demand > x.demand);
  Z.slide(s, 'truck', 'price', 99); assert.equal(s.biz.truck.set.price, C.BIZ.sliders.price[1]); assert.throws(() => Z.slide(s, 'truck', 'price', 'x')); assert.throws(() => Z.slide(s, 'truck', 'luck', 1)); assert.throws(() => Z.slide(s, 'club', 'price', 1), /own/);
});
test('companies: upgrades cost what they say, count in your worth, and leave with the last location', () => {
  const s = owner('barber', 2), w = L.netWorth(s), c = s.clean; for (const k in s.biz.barber?.up || Z.bizOf(s, 'barber').up) for (let i = 0; i < 5; i++) Z.improveBiz(s, 'barber', k);
  assert.throws(() => Z.improveBiz(s, 'barber', 'cap'), /better/); near(c - s.clean, 6 * 12 * 75000, 1, 'cost'); near(L.netWorth(s), w, .01, 'worth'); const sp = Z.spent(s, 'barber');
  assert.ok(s.biz.barber.auto); assert.throws(() => Z.slide(s, 'barber', 'price', 1), /manager/); Z.setAuto(s, 'barber', false); Z.slide(s, 'barber', 'price', 1);
  let b = s.clean; E.sellFirm(s, 'barber'); assert.equal(s.clean - b, 52500); assert.equal(Z.spent(s, 'barber'), sp); b = s.clean; E.sellFirm(s, 'barber'); assert.equal(s.clean - b, Math.round((75000 + sp) * .7)); assert.deepEqual([s.firms, s.biz], [{}, {}]);
  assert.throws(() => Z.improveBiz(owner('truck', 1, { clean: 5 }), 'truck', 'cap')); assert.throws(() => Z.setAuto(owner(), 'truck', true), /manager/);
});
test('companies: Mondays pay the forecast, move the market, and ask for decisions', () => {
  let good = 0, asks = 0; for (let i = 0; i < 400; i++) { const s = owner('hotel', 1, { rng: i * 977 }); const f = Z.forecast(s, 'hotel').profit, [p] = Z.bizWeek(s, 'hotel'); if (p === f) good++; assert.ok(s.biz.hotel.trend >= .6 && s.biz.hotel.trend <= 1.4); assert.equal(s.biz.hotel.last.profit, p); Z.askMonday(s); if (s.bizq) { asks++; if (s.bizq.key === 'bulk') { const c = s.clean; Z.answerBiz(s, 'a'); assert.ok(s.clean > c); } else Z.answerBiz(s, i % 2 ? 'a' : 'b'); assert.equal(s.bizq, null); } }
  near(good / 400, .7, .07, 'plain weeks'); near(asks / 400, C.BIZ.ask, .07, 'asks');
  const s = owner(); s.bizq = { id: 'truck', key: 'rival' }; s.rng = 5; Z.askMonday(s); assert.ok(s.biz.truck.trend < .8); for (const q of Object.values(C.BIZ.asks)) assert.equal(q.b[1], 0);
  const old = owner(); delete old.biz; delete old.bizq; L.upgrade(old); assert.ok(L.netWorth(old) > 0); E.empireMonday(old); assert.ok(old.biz.truck.last); old.bizq = { id: 'truck', key: 'critic' }; Z.dropFirm(old, 'truck'); assert.equal(old.bizq, null);
});

const boxer = (over = {}, b = {}) => { const s = life(over); Object.assign(s.box, { joined: true }, b); return s; };
test('the food truck is the one business you can run around a job, and only one of it', () => {
  const s = life({ clean: 1e6 }); E.buyFirm(s, 'truck'); assert.equal(s.clean, 980000); assert.throws(() => E.buyFirm(s, 'truck'), /around a job/); assert.throws(() => E.buyFirm(s, 'barber'), /Quit first/);
  const c = s.clean; E.empireMonday(s); assert.ok(s.clean > c); Z.improveBiz(s, 'truck', 'cap'); L.quitJob(s); E.buyFirm(s, 'truck'); assert.equal(s.firms.truck, 2);
});
test('boxing: one drill a night, better work adds more, and it slows near the top', () => {
  const s = life(); assert.equal(E.motion(s), 0); const g = X.drill(s, 'speed', 1); assert.ok(g > 1 && s.box.joined && s.hours === 1); assert.equal(E.motion(s), 1); assert.throws(() => X.drill(s, 'power', 1), /night/); s.day++; assert.throws(() => X.drill(s, 'luck', 1));
  assert.ok(X.gain(s, 'speed', 0) > 0 && X.gain(s, 'speed', 0) < X.gain(s, 'speed', 1) / 2); s.box.speed = 99.9; assert.ok(X.gain(s, 'speed', 1) <= .1); s.hours = 3; assert.throws(() => X.drill(s, 'power', 1), /late/);
});
test('boxing: a contract every fifth day once you train, never before, and it must be answered', () => {
  const s = life({ roll: 0, clean: 1e4, day: 4 }); L.sleep(s); assert.equal(s.box.card, null);
  const b = boxer({ roll: 0, clean: 1e4, day: 4 }); L.sleep(b); assert.ok(b.box.card); b.event = null; assert.throws(() => L.sleep(b), /contract/); X.decline(b); L.sleep(b); assert.equal(b.box.card, null);
  const h = boxer({ day: 5 }, { hurt: 9 }); X.fightDay(h); assert.equal(h.box.card, null); const o = boxer({ day: 5, office: true }); X.fightDay(o); assert.equal(o.box.card, null);
  const old = life({ day: 5 }); delete old.box; L.upgrade(old); X.fightDay(old); assert.equal(old.box.card, null); assert.equal(E.motion(old), 0);
});
test('boxing: wins climb to the belt, defences pay more, and a loss takes it back', () => {
  const s = boxer({ day: 5 }); let n = 0, purse = 0, motion = 0;
  const bout = (score) => { X.fightDay(s); const p = s.box.card.purse, r = X.settleFight(s, score); s.day += 5; n++; return [p, r]; };
  while (!s.box.belt) { const [p, r] = bout(.7); assert.ok(r.win && p >= purse * .99, 'purse'); purse = p; assert.ok(E.motionBase(s) >= motion); motion = E.motionBase(s); assert.ok(n < 40); }
  assert.equal(n, C.BOX.tiers.reduce((t, x) => t + x.wins, 0)); assert.equal(s.box.w, n); assert.ok(s.page.followers > 4e4 && s.page.deal >= 5);
  const [a] = bout(.95), [b, r] = bout(.7); assert.ok(b > a); assert.ok(r.motion > 0); assert.equal(s.box.def, 2); assert.equal(s.box.ko, 1);
  const c = s.pot.clean, m = E.motionBase(s), [p, l] = bout(.05); assert.ok(l.lost && l.ko && !s.box.belt); assert.equal(s.pot.clean - c, Math.round(p / 2)); assert.ok(E.motionBase(s) < m); X.fightDay(s); assert.equal(s.box.card, null, 'hurt'); s.day += 5; X.fightDay(s); assert.ok(s.box.card);
});
test('boxing: the odds are the odds', () => {
  assert.ok(Math.abs(X.winOdds(boxer({}, { speed: 40, power: 40, guard: 40 }), 40) - .5) < 1e-9); let w = 0; const N = 4000, s = boxer({ quiet: true }, { speed: 40, power: 40, guard: 40 });
  for (let i = 0; i < N; i++) { s.box.card = { name: 'x', face: 1, str: 45, purse: 1, last: false }; s.over = false; w += X.settleFight(s).win; s.alert = null; } near(w / N, X.winOdds(s, 45), .03, 'odds');
});
test('boxing: a fixer pays dirty cash to lose, and sometimes the commission notices', () => {
  let offers = 0, seen = 0; const N = 3000; for (let i = 0; i < N; i++) { const s = boxer({ day: 5, rng: i * 991, clean: 10, page: { followers: 0, last: 0, deal: 7, posts: [] } }, { tier: 3, up: 2 }); X.fightDay(s); const c = s.box.card; if (!c.fix) { assert.throws(() => X.throwFight(s)); continue; }
    offers++; assert.equal(c.fix, c.purse * 3); const r = X.throwFight(s); assert.ok(!r.win && !r.ko); assert.equal(L.dirtyTotal(s), c.fix); assert.equal(s.pot.clean, Math.round(c.purse / 2)); assert.equal(s.box.up, 1); assert.equal(s.record, r.caught ? 1 : 0); assert.equal(s.court, r.caught ? Math.round(c.fix / 2) : 0);
    s.day = 30; X.fightDay(s); assert.equal(!!s.box.card, !r.caught); s.day = 35; X.fightDay(s); assert.ok(s.box.card); seen += r.caught; }
  near(offers / N, .2, .03, 'offers'); near(seen / offers, .12, .05, 'caught');
  const s = boxer({ day: 5 }, { tier: 1 }); for (let i = 0; i < 100; i++) { X.fightDay(s); assert.ok(!s.box.card.fix); } s.box.card.fix = 5; X.refuseFix(s); assert.ok(s.box.card && !s.box.card.fix); assert.equal(L.dirtyTotal(s), 0);
});
const card = (o = {}) => ({ name: 'x', face: 1, str: 30, purse: 1000, last: false, ...o });
test('boxing: a trainer costs $15,000 once and trains you every night', () => {
  const s = life({ clean: 15000, roll: 0, evening: true, hours: 3 }); X.hireTrainer(s); assert.equal(s.clean, 0); assert.throws(() => X.hireTrainer(s), /already/); assert.throws(() => X.hireTrainer(life({ clean: 14999 })));
  for (let d = 0; d < 3; d++) { const r = X.rating(s); L.sleep(s); s.event = null; assert.ok(X.rating(s) > r); } near(s.box.speed, s.box.guard, .001, 'evenly'); assert.equal(s.clean, 0);
  X.drill(s, 'speed', 1); const r = X.rating(s); X.trainerNight(s); assert.equal(X.rating(s), r, 'once a night'); s.day++; s.office = true; X.trainerNight(s); assert.equal(X.rating(s), r);
  const old = life(); old.box = { ...old.box, camp: true }; delete old.box.trainer; delete old.box.burnt; L.upgrade(old); assert.equal(old.box.trainer, true); assert.equal(old.box.burnt, 0); assert.ok(!('camp' in old.box));
});
test('boxing: take the bribe and win, and they come for it', () => {
  const take = (o = {}, c = {}) => { const s = boxer({ day: 5, clean: 100, page: { followers: 0, last: 0, deal: 7, posts: [] }, ...o }, { tier: 3, card: card({ fix: 3000, ...c }) }); X.doubleCross(s); assert.equal(s.dirty.loose, 3000); assert.throws(() => X.decline(s), /took the money/); assert.throws(() => X.throwFight(s)); return s; };
  const l = take(); X.settleFight(l, .3); assert.equal(l.box.hunt, null); assert.equal(l.dirty.loose, 3000); assert.equal(l.record, 0);
  const s = take(); s.roll = 0; assert.equal(X.settleFight(s, .7).crossed, 3000); assert.equal(s.pot.clean, 1000); L.settlePot(s); assert.equal(X.hunted(s), false); s.day = s.box.hunt.day; assert.ok(X.hunted(s) && s.day >= 7 && s.day <= 9); s.paidWeek = 9; assert.throws(() => L.sleep(s), /door/);
  const pay = structuredClone(s), win = structuredClone(s), lose = structuredClone(s), broke = Object.assign(structuredClone(s), { clean: 0, dirty: { drug: 0, gun: 0, loose: 5 } });
  X.payHunt(pay); assert.equal(pay.dirty.loose, 0); assert.equal(pay.clean, 1100); assert.equal(pay.box.hunt, null);
  assert.ok(X.settleHunt(win, .8).held); assert.equal(win.dirty.loose, 3000); assert.equal(X.settleHunt(lose, .2).lost, 4100); assert.equal(lose.clean, 0); assert.equal(L.dirtyTotal(lose), 0); assert.ok(lose.stress <= 90 && !lose.over);
  assert.throws(() => X.payHunt(broke), /have/); assert.equal(X.settleHunt(broke, 0).lost, 5);
  win.box.tier = 5; win.day = 10; for (let i = 0; i < 200; i++) { X.fightDay(win); assert.ok(!win.box.card.fix); } win.day = 100; let n = 0; for (let i = 0; i < 200; i++) { X.fightDay(win); n += !!win.box.card.fix; } assert.ok(n > 15);
});
