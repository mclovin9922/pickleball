// node --test "casino/tests/*.test.js" (one process per file, in parallel)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as E from '../engine/empire.js';
import * as K from '../engine/casino.js';
import * as P from '../engine/puzzles.js';
import { simulate, botDay } from '../engine/bots.js';

const life = (over = {}) => Object.assign(L.newLife(7), { clean: 0, roll: 18, market: null, log: [], seen: [] }, over); // a mail carrier
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) < tol, `${m}: ${a} vs ${b}`);
const R = (seed) => { const r = { rng: seed }; return () => L.rand(r); };

test('jobs: 36, rising pay, every roll reachable', () => {
  assert.equal(C.JOBS.length, 36); C.JOBS.forEach((j, i) => { assert.ok(!i || j.gross >= C.JOBS[i - 1].gross); assert.ok(j.play.length); });
  const seen = new Set(); for (let i = 0; i < 2000; i++) { const s = L.newLife(i * 7919); seen.add(s.roll); assert.equal(s.clean, s.roll ? 800 : 2000); assert.equal(s.market, null); } assert.equal(seen.size, 37);
});
test('a mail carrier keeps $200 to $300 of a solid week', () => {
  const s = life(); let kept = 0;
  for (let d = 0; d < 5; d++) { L.work(s, 1 - 0.0001 - 0.05); if (d < 4) { s.event = null; L.sleep(s); } }
  kept = s.clean - L.billsTotal(s); assert.ok(kept >= 200 && kept <= 300, String(kept));
  for (let roll = 1; roll <= 36; roll++) { const g = C.JOBS[roll - 1].gross; near(g * (1 - L.taxRate(g)) - L.billsTotal(life({ roll })), C.BILLS.left(roll), 4, 'roll ' + roll); }
});
test('no sleep until the shift and the run are done; weekends are off', () => {
  const s = life({ clean: 1200 }); L.startOp(s, 'weed'); assert.deepEqual(L.tasks(s), ['job', 'drug']); assert.throws(() => L.sleep(s));
  L.work(s, .5); assert.throws(() => L.sleep(s)); L.runOp(s, 'drug', 1); assert.equal(L.dirtyTotal(s), 60); assert.throws(() => L.work(s, 1)); L.sleep(s); assert.equal(s.day, 2);
  assert.deepEqual(L.tasks(life({ day: 6 })), []);
});
test('better work pays more, and pay lands on Friday after tax', () => {
  const pay = (x) => L.work(life(), x); assert.equal(pay(0), 138); assert.ok(pay(.5) < pay(.9)); assert.equal(pay(1), 253);
  const s = life({ day: 5, earned: 920 }); L.work(s, 0); assert.equal(s.clean, L.r2(1058 * .83)); assert.equal(s.earned, 0);
});
test('setup delay, sloppy heat, and a bust that hits one operation and the bills', () => {
  const s = life({ clean: 2500, day: 6 }); L.startOp(s, 'acid'); assert.deepEqual(L.tasks(s), []); L.sleep(s); assert.deepEqual(L.tasks(s), ['drug']);
  L.runOp(s, 'drug', .1); near(L.bustChance(s, 'drug'), .06, 1e-9, 'heat');
  s.paidWeek = 1; s.dirty.loose = 9; for (let i = 0; ; i++) if (L.rand({ rng: i }) < .06) { s.rng = i; break; }
  L.sleep(s); assert.equal(s.dirty.drug, 0); assert.equal(s.dirty.loose, 9); assert.ok(s.ops.drug); assert.ok(L.bills(s).some((b) => b.name === 'Court fine' && b.amount === 250));
});
test('bills: Sunday gate, late fee, eviction on the third notice, creep', () => {
  const s = life({ day: 7, clean: 100 }), due = L.billsTotal(s); assert.throws(() => L.sleep(s)); assert.throws(() => L.payBills(s));
  L.payPart(s); assert.equal(s.clean, 0); near(s.owed, (due - 100) * 1.1, .02, 'owed'); L.sleep(s);
  s.day = 14; s.clean = 9999; L.payBills(s); assert.equal(s.strikes, 0); assert.equal(s.owed, 0);
  const t = life(); for (const d of [7, 14, 21]) { t.day = d; assert.ok(!t.over); L.payPart(t); } assert.ok(t.over);
  const w = life(); assert.ok(L.bills(w, 20)[0].amount > L.bills(w, 1)[0].amount);
});
test('property: rent, breakage until repaired, loan interest and seizure', () => {
  const s = life({ clean: 15000 }); L.buyProp(s, 'studio'); assert.throws(() => L.borrow(s, 1, 9001)); L.borrow(s, 1, 9000);
  const go = () => { s.day = 7; s.paidWeek = 1; s.event = null; L.sleep(s); };
  go(); assert.equal(s.clean, 9000 - 180 + 280); s.props[0].broken = true; const c = s.clean; go(); assert.equal(s.clean, c - 180);
  L.repair(s, 1); assert.equal(s.clean, c - 180 - 800); s.clean = 100; go(); assert.equal(s.props.length, 0); assert.equal(s.clean, 100);
});
test('quitting needs $100,000 clean; then the market opens, shifts stop and a crew makes the runs', () => {
  const s = life({ clean: 99999, ops: { drug: { tier: 'weed', start: 1 }, gun: null } }); assert.throws(() => L.quitJob(s)); assert.throws(() => L.buyStock(s, 'GRID', 1)); assert.throws(() => L.sleep(s));
  s.clean = 100000; L.quitJob(s); assert.deepEqual(L.tasks(s), []); L.buyStock(s, 'GRID', 500); L.sellStock(s, 'GRID', Infinity); assert.equal(s.clean, 100000); L.sleep(s); assert.equal(s.dirty.drug, 48);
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
    for (const f of [() => K.roulette(s, { red: lim, n1: 1 }), () => K.bjDeal(s, over), () => K.baccarat(s, { player: lim, tie: 1 }), () => K.slots(s, over), () => K.war(s, over)]) assert.throws(f, /limit/); assert.equal(K.bankroll(s), 1e7); K.roulette(s, { red: lim }); });
});
test('evenings and events: one evening a day, choices change cash, mood and pets', () => {
  const s = life({ clean: 100, mood: 50 }); L.evening(s, 'out'); assert.equal(s.clean, 55); assert.equal(s.mood, 68); assert.throws(() => L.evening(s, 'rest'));
  s.event = 'cat'; L.answer(s, 'a'); assert.equal(s.pet, 'cat'); assert.ok(L.bills(s).some((b) => b.name === 'Cat food')); s.event = 'friend'; assert.throws(() => L.answer(s, 'a')); L.answer(s, 'b');
});
test('laundering: dirty first, only wagered money comes out clean', () => {
  const s = life({ clean: 100, dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(s); K.stake(s, 60); assert.equal(L.dirtyTotal(s), 0); assert.equal(s.clean, 90); s.casino.chips = 25; K.leave(s); assert.equal(s.clean, 115);
  const t = life({ dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(t); K.leave(t); assert.equal(L.dirtyTotal(t), 50);
});
test('roulette covers and pays every bet at a 1/37 edge; slots return 92.2%', () => {
  for (const k of ['n0', 'n17', 'red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3', 'c1', 'c2', 'c3']) { let h = 0; for (let n = 0; n < 37; n++) h += K.covers(k, n); near(h * (K.oddsOf(k) + 1) / 37, 36 / 37, 1e-9, k); }
  const y = C.SLOT.symbols; let rtp = 0; for (const a of y) for (const b of y) for (const c of y) rtp += a.weight * b.weight * c.weight / 8000 * K.slotMultiple([a.id, b.id, c.id]); near(rtp, .92175, 1e-9, 'rtp');
});
test('every puzzle can be solved', () => {
  for (let i = 0; i < 400; i++) {
    const t = P.town(R(i)); let at = t.start, n = 0; for (const x of t.best) while (at !== x) { const to = P.stepTowards(t, at, x); assert.ok(P.adjacent(t.n, at, to) && !t.walls.includes(to)); at = to; n++; } assert.equal(n, t.par);
    const h = P.heist(R(i)); { let c = h.cop, a = h.start; const left = new Set(h.stops); for (const x of h.path) { assert.ok((x === a || P.adjacent(5, a, x)) && !h.walls.includes(x)); a = x; c = P.patrolNext(h, c); assert.ok(!P.watched(h, c, a)); left.delete(x); } assert.equal(left.size, 0); }
    const p = P.pipes(R(i)); assert.ok(!P.flow(p).done); assert.ok(P.flow({ ...p, tiles: p.solved }).done); p.tiles.forEach((m, k) => assert.ok([0, 1, 2, 3].some((r) => { let x = m; while (r--) x = P.turn(x); return x === p.solved[k]; })));
    const w = P.weights(R(i)); assert.equal(w.use.reduce((a, k) => a + w.w[k], 0), w.target);
  }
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
  const s = life({ clean: 1e6, quit: false, things: ['suit', 'diver', 'coupe'] }); assert.throws(() => E.buyFirm(s, 'truck'), /Quit/); s.quit = true; assert.throws(() => E.buyFirm(s, 'club'), /Motion/);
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
