import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as K from '../engine/clock.js';
import * as V from '../engine/venues.js';
import { trustOf } from '../engine/people.js';

const life = (seed = 5) => { let s; do s = L.newLife(seed++, { name: 'V' }); while (!s.roll); s.clean = 5000; s.clock = K.DAY.wake; return s; };
const clear = (s) => { s.event = s.tale = s.offer = s.matter = s.raid = null; s.sharkOffer = 0; s.box.card = null; s.alert = null; s.jailed = []; };

test('clock: a shift takes the working day, evenings take hours, and bed puts you back at seven', () => {
  const s = life(); L.work(s, .9); assert.equal(s.clock, 1020); assert.equal(L.hoursLeft(s), 3); L.evening(s, 'cook'); assert.ok(s.clock >= 1080); s.clock = 1560; assert.ok(L.hoursLeft(s) <= 1); L.sleep(s); assert.equal(s.clock, 420); assert.equal(s.day, 2);
});
test('clock: late costs pay, too late costs the day and the boss’s good will', () => {
  const a = life(), b = life(); b.clock = 780; const x = L.work(a, .8), y = L.work(b, .8); assert.ok(Math.abs(y / x - (1 - 180 / 480)) < .01);
  const c = life(), t = trustOf(c, 'boss'); c.clock = 900; assert.deepEqual(L.tasks(c), []); assert.throws(() => L.work(c, 1)); assert.throws(() => L.sleep(c), /wide awake/); assert.throws(() => L.evening(c, 'rest'), /too early/); c.clock = 1100; L.sleep(c); assert.ok(trustOf(c, 'boss') < t); assert.equal(c.earned, 0); assert.ok(c.log.some((l) => /never turned up/.test(l.text)));
  const d = life(); d.clock = 1620; L.sleep(d); assert.ok(d.log.some((l) => /never turned up/.test(l.text)), 'sleeping through it counts too');
});
test('clock: a missed Friday still pays out the rest of the week', () => {
  const s = life(); for (let i = 0; i < 4; i++) { L.work(s, .8); clear(s); s.clock = 1100; L.sleep(s); clear(s); } assert.ok(s.earned > 0); const c = s.clean; s.clock = 1100; L.sleep(s); assert.equal(s.earned, 0); assert.ok(s.clean > c);
});
test('clock: lives without one are untouched', () => {
  const s = life(); delete s.clock; assert.throws(() => L.sleep(s), /work to do/); L.work(s, 1); assert.equal(s.clock, undefined); assert.equal(L.hoursLeft(s), L.hoursMax(s)); L.sleep(s); assert.equal(s.clock, undefined);
});
test('clock: seasons move the dusk, and it only gets darker', () => {
  const s = life(); let last = -1; for (let t = 420; t <= K.DAY.end; t += 10) { s.clock = t; assert.ok(K.dim(s) >= last); last = K.dim(s); } assert.equal(last, 1); s.saga = {}; const w = [1, 15, 29, 43].map((d) => { s.day = d; return K.falls(s)[0]; }); assert.ok(w[1] > w[0] && w[3] < w[2]);
});
test('clock: shops shut, the bar does not until three, and being found asleep costs a little', () => {
  const s = life(); s.clock = 1300; assert.equal(K.isOpen(s, 'florist'), false); assert.equal(K.isOpen(s, 'diner'), true); assert.equal(K.isOpen(s, 'police'), true); for (const k in K.HOURS) assert.ok(V.VENUES[k], k); assert.equal(K.clockOf(1500), '1:00 AM');
  L.work(Object.assign(s, { clock: 420 }), .8); clear(s); s.clock = 1620; L.sleep(s); const c = s.clean, x = K.rough(s, true); assert.ok(x > 0 && x <= 90); assert.equal(s.clean, L.r2(c - x)); assert.equal(s.clock, 570);
});
test('clock: thieves come at most once a night, late, and never take everything', () => {
  let hit = 0; for (let i = 0; i < 400; i++) { const s = life(i * 7 + 1); s.clock = 1000; assert.equal(K.prowler(s), false); s.clock = 1440; if (K.prowler(s)) { hit++; const c = s.clean; i % 2 ? K.handOver(s) : K.legIt(s); assert.ok(s.clean > c * .8); assert.equal(K.prowler(s), false); } } assert.ok(hit > 15 && hit < 75, `${hit}`);
});
