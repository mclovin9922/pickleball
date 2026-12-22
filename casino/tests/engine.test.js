// node --test "casino/tests/*.test.js" (one process per file, in parallel)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
import { simulate } from '../engine/bots.js';

const life = (over = {}) => Object.assign(L.newLife(7), { clean: 0, job: { roll: 1, title: 'x', wage: 100 }, log: [], gate: { from: 999, paid: 0 } }, over);
/** Finds a seed position whose next roll satisfies `ok`. */
const rig = (s, ok) => { for (let i = 0; ; i++) { if (ok(L.rand({ rng: i }))) { s.rng = i; return s; } } };
const toMonday = (s, pay) => { do L.advanceAuto(s, pay); while (L.weekday(s) !== 0); return s; };
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) < tol, `${m}: ${a} vs ${b}`);

test('job roll: linear wage, 0 is unemployed with $2,000', () => {
  assert.equal(L.wageFor(1), 100); assert.equal(L.wageFor(36), 700); assert.equal(L.wageFor(0), 0);
  const seen = new Set();
  for (let i = 0; i < 3000; i++) { const s = L.newLife(i * 7919); seen.add(s.job.roll); assert.equal(s.clean, s.job.roll === 0 ? 2000 : 0); }
  assert.equal(seen.size, 37);
});
test('payday: wage x 7 less $140, only on Monday', () => {
  const s = life(); for (let i = 0; i < 6; i++) L.advanceAuto(s); assert.equal(s.clean, 0);
  L.advanceAuto(s); assert.equal(s.day, 8); assert.equal(s.clean, 560);
});
test('apartment never pushes cash below zero', () => { const s = life({ quit: true, clean: 50 }); toMonday(s); assert.equal(s.clean, 0); });
test('turnaround: weed pays same day, acid next day, guns after 7', () => {
  let s = life({ clean: 1200 }); L.startOp(s, 'weed'); assert.equal(s.dirty.drug, 40); L.advanceAuto(s); assert.equal(s.dirty.drug, 80);
  s = life({ clean: 2500 }); L.startOp(s, 'acid'); assert.equal(s.dirty.drug, 0); L.advanceAuto(s); assert.equal(s.dirty.drug, 70);
  s = life({ clean: 35000, day: 2 }); L.startOp(s, 'guns'); for (let i = 0; i < 6; i++) L.advanceAuto(s); assert.equal(s.dirty.gun, 0); L.advanceAuto(s); assert.equal(s.dirty.gun, 350);
});
test('bust wipes only that operation, keeps it running, halves the next 7 days', () => {
  const s = life({ day: 7, dirty: { drug: 900, gun: 500, loose: 30 }, ops: { drug: { tier: 'weed', start: 1 }, gun: { tier: 'guns', start: 1 } } });
  for (let i = 0; ; i++) { const t = { rng: i }; if (L.rand(t) < 0.03 && L.rand(t) >= 0.12) { s.rng = i; break; } }
  L.advanceAuto(s);
  assert.equal(s.dirty.drug, 40); assert.equal(s.dirty.gun, 850); assert.equal(s.dirty.loose, 30); assert.ok(s.ops.drug && s.fine);
  assert.equal(s.clean, 560, 'the week already worked is paid in full');
  s.ops = { drug: null, gun: null }; toMonday(s);
  assert.equal(s.clean, 560 + 350 - 140); assert.equal(s.fine, null);
});
test('paying $5,000 on bust day lifts the fine completely', () => {
  const s = life({ day: 8, clean: 5000, fine: { until: 15 } }); L.payFine(s); toMonday(s); assert.equal(s.clean, 560);
});
test('loan: 60% cap, 8% weekly, seizure on a missed payment', () => {
  const s = life({ clean: 15000 }); L.buyProp(s, 'studio');
  assert.throws(() => L.borrow(s, 1, 9001)); L.borrow(s, 1, 9000);
  s.day = 7; rig(s, (r) => r > 0.5); L.advanceAuto(s); assert.equal(s.clean, 9000 - 720 + 280 + 560);
  s.clean = 719; s.day = 14; L.advanceAuto(s); assert.equal(s.props.length, 0); assert.equal(s.clean, 719 + 560);
});
test('selling returns 100% and clears the loan', () => { const s = life({ clean: 50000 }); L.buyProp(s, 'house'); L.borrow(s, 1, 30000); L.sellProp(s, 1); assert.equal(s.clean, 50000); });
test('bad renter: pay and collect, or skip and lose the rent', () => {
  for (const pay of [true, false]) {
    const s = rig(life({ clean: 1000, day: 7, props: [{ id: 1, type: 'studio', loan: 0 }] }), (r) => r < 0.15);
    L.advanceAuto(s, () => pay); assert.equal(s.clean, 1000 + 560 + (pay ? 280 - 800 : 0)); assert.equal(s.props.length, 1);
  }
});
test('maintenance comes out before rent', () => { const s = rig(life({ clean: 5000, day: 7, props: [{ id: 1, type: 'building', loan: 0 }] }), (r) => r > 0.5); L.advanceAuto(s); assert.equal(s.clean, 5000 - 3500 + 4550 + 560); });
test('market: locked until quitting; $100k of dividend stock pays $500-600 a day', () => {
  const s = life({ clean: 100000 }); assert.throws(() => L.buyStock(s, 'GRID', 1)); L.quitJob(s);
  for (let i = 0; i < 200; i++) {
    const t = structuredClone(s); t.rng = i * 104729; L.buyStock(t, 'GRID', 50000); L.buyStock(t, 'RENT', 50000); t.clean = 0; toMonday(t);
    const daily = (t.clean + 140) / 7; assert.ok(daily >= 500 && daily <= 600, String(daily));
  }
  for (const c of Object.values(C.STOCK_CLASSES)) near(c.table.reduce((t, [, p]) => t + p, 0), 1, 1e-9, 'probabilities');
  assert.throws(() => L.quitJob(life({ job: { roll: 0, title: 'Unemployed', wage: 0 } })));
});
test('laundering: dirty first, only wagered money comes out clean', () => {
  const s = life({ clean: 100, dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(s);
  K.stake(s, 60); assert.equal(L.dirtyTotal(s), 0); assert.equal(s.clean, 90); s.casino.chips = 25; K.leave(s); assert.equal(s.clean, 115);
  const t = life({ dirty: { drug: 50, gun: 0, loose: 0 } }); K.enter(t); K.leave(t); assert.equal(t.clean, 0); assert.equal(L.dirtyTotal(t), 50);
  assert.throws(() => L.startOp(Object.assign(life({ clean: 9e9 }), { casino: { inside: true } }), 'weed'));
});
test('roulette covers and pays every bet at a 1/37 edge', () => {
  for (const k of ['n0', 'n17', 'red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3', 'c1', 'c2', 'c3']) {
    let hits = 0; for (let n = 0; n < 37; n++) hits += K.covers(k, n); near(hits * (K.oddsOf(k) + 1) / 37, 36 / 37, 1e-9, k);
  }
  assert.equal(new Set(K.WHEEL).size, 37);
});
test('slots return 92.2%', () => {
  const y = C.SLOT.symbols; let rtp = 0;
  for (const a of y) for (const b of y) for (const c of y) rtp += a.weight * b.weight * c.weight / 8000 * K.slotMultiple([a.id, b.id, c.id]);
  near(rtp, 0.92175, 1e-9, 'rtp');
});
test('gate: week 1 free, then no Monday until the cut is paid in clean cash', () => {
  const s = life({ gate: { from: 1, paid: 0 } }); toMonday(s); assert.equal(s.clean, 560); // take-home at $100 a day
  while (!L.atGate(s)) L.advanceAuto(s);
  assert.equal(s.day, 14); assert.equal(L.gateOwed(s), 280); assert.throws(() => L.advanceAuto(s));
  const broke = structuredClone(s); broke.clean = 279; broke.dirty.drug = 9999; assert.throws(() => L.payGate(broke)); L.endLife(broke); assert.throws(() => L.payGate(broke));
  L.payGate(s); assert.equal(s.clean, 280); assert.throws(() => L.payGate(s)); L.advanceAuto(s); assert.equal(s.day, 15); assert.equal(L.gateOwed(s), 336);
  assert.equal(L.gatePrice(s, 500), 672);
  s.quit = true; assert.equal(L.gatePrice(s, 500), 672, 'quitting does not lower the cut');
});
test('gate: wages alone always fail by week 16, side income can last', () => {
  assert.equal(simulate('clock', 16, 300).at(-1).alive, 0);
  assert.ok(simulate('crime', 16, 300).at(-1).alive > 0.5);
});
test('same seed, same life', () => assert.deepEqual(simulate('hustler', 30, 5, 3), simulate('hustler', 30, 5, 3)));
