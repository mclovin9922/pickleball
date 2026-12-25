import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
import * as Ev from '../engine/events.js';
import * as C from '../engine/config.js';
import { fixture, wasThere } from '../engine/events.js';
const life = (o = {}, seed = 7) => Object.assign(L.newLife(seed), { roll: 0, clean: 1e6 }, o);

test('high limits: the card is earned by betting often and enough, and opens one bigger room', () => {
  const s = life(), top = K.maxBet(s), line = K.watchLine(s); assert.throws(() => K.enter(s, true), /members/); K.enter(s);
  for (let i = 0; i < C.HIGH.rounds; i++) { K.stake(s, 1); } assert.ok(!K.canJoin(s), 'small change is not enough'); while (s.high.w < C.HIGH.limits) K.stake(s, top); assert.ok(K.canJoin(s)); K.leave(s); K.join(s);
  assert.equal(K.watchLine(s), line * C.HIGH.watch); assert.equal(K.maxBet(s), top); s.tonight = null; K.enter(s, true); assert.equal(K.maxBet(s), top * C.HIGH.bet); K.limit(s, top * C.HIGH.bet); assert.throws(() => K.limit(s, top * C.HIGH.bet + 1)); K.leave(s); assert.equal(K.maxBet(s), top);
  const old = life(); delete old.high; L.upgrade(old); assert.equal(old.high.card, false);
});
test('events: every fifth day, the same card all day, one bet, honest odds', () => {
  const s = life({ day: 3 }); assert.equal(Ev.daysTo(s), 2); assert.throws(() => Ev.attend(s, { side: 0, amount: 5 }), /nothing on/); s.day = 5; assert.ok(Ev.isEvent(s)); assert.deepEqual(fixture(s), fixture(s));
  const kinds = new Set(); for (let d = 5; d <= 40; d += 5) { const f = fixture(s, d); kinds.add(f.id); assert.ok(Math.abs(f.sides.reduce((t, x) => t + x.p, 0) - 1) < 1e-9); assert.equal(new Set(f.sides.map((x) => x.name)).size, f.sides.length); for (const x of f.sides) assert.ok(x.p * x.pays > 1 && x.p * x.pays <= 1.03); } assert.equal(kinds.size, 4);
  assert.throws(() => Ev.attend(s, { side: 0, amount: Ev.topBet(s) + 1 }), /most/); const c = s.clean, r = Ev.attend(s, { side: 0, amount: 100 }); assert.equal(L.r2(s.clean - c), r.net); assert.ok(!s.casino.inside); assert.throws(() => Ev.attend(s, { side: 0, amount: 100 }), /over/);
  let wins = 0; const N = 4000, p = fixture(life({ day: 5 })).sides[0].p; for (let i = 0; i < N; i++) wins += Ev.attend(life({ day: 5, rng: i * 991 }), { side: 0, amount: 1 }).net > 0; assert.ok(Math.abs(wins / N - p) < .03, `${wins / N} ${p}`);
});
test('events: a seat costs a ticket and two hours, and does you good', () => {
  const s = life({ day: 5, mood: 40, stress: 30 }), c = s.clean; Ev.attend(s, { seat: true }); assert.equal(s.clean, c - Ev.ticket(s)); assert.equal(s.mood, 54); assert.equal(s.stress, 18); assert.equal(s.hours, 2); assert.ok(wasThere(s));
  const w = life({ day: 5, roll: 5 }); assert.throws(() => Ev.attend(w, { seat: true }), /work/); const b = life({ day: 5, clean: 10 }); assert.throws(() => Ev.attend(b, { side: 0, amount: 50 })); assert.ok(!b.casino.inside && !b.sport);
});
