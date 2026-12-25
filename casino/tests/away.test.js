import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as C from '../engine/config.js';
import * as A from '../engine/abroad.js';
import * as F from '../engine/fence.js';
import * as S from '../engine/saga.js';
import { dark } from '../engine/house.js';
import * as Plan from '../ui/plan.js';

const who = { name: 'Test', skin: '#c08a5e', hair: 'short', hairColor: '#222', build: 'average', top: '#444', extra: 'none' };
const life = (o = {}) => { const s = S.begin(L.newLife(5, { ...who })); s.saga.queue = []; s.clean = 1e9; s.clock = 700; s.done = { job: true, drug: true, gun: true }; return Object.assign(s, o); };
const flyer = (id) => { const s = life({ where: 'airport' }); s.saga.spec = 'arms'; A.fly(s, id); return s; };

test('nobody flies before a specialty, or without the fare', () => {
  const s = life({ where: 'airport' }); assert.ok(A.whyNot(s)); assert.throws(() => A.fly(s, 'bell')); s.saga.spec = 'arms'; s.clean = 1; assert.throws(() => A.fly(s, Object.keys(A.PLACES)[0])); assert.equal(s.where, 'airport');
});
test('every country can be flown to and home again, and home is free', () => {
  for (const id of Object.keys(A.PLACES)) { const s = flyer(id); assert.equal(s.where, id); assert.ok(A.abroad(s)); const c = s.clean; A.fly(s, 'home'); assert.equal(s.where, 'airport'); assert.equal(s.clean, c); }
  assert.deepEqual(Object.keys(A.PLACES).sort(), Object.keys(C.LANDS).sort());
});
test('villas are sold only where they stand', () => {
  const ids = Object.keys(A.PLACES), s = flyer(ids[0]), v = A.villa(ids[0]); assert.ok(A.listings(s).includes(v)); L.buyProp(s, v); assert.throws(() => L.buyProp(s, A.villa(ids[1]))); s.where = null; assert.ok(!A.listings(s).includes(A.villa(ids[1]))); assert.ok(A.listings(s).includes(v), 'you can still manage your own from home'); assert.throws(() => L.buyProp(s, v));
});
test('an office abroad lifts the companies, once per country', () => {
  const id = Object.keys(A.PLACES)[0], s = flyer(id); assert.ok(A.noTie(s, id, 0)); s.firms.truck = { level: 1 }; const before = A.reach(s); A.openTie(s, id, 5000); assert.ok(A.reach(s) > before); assert.throws(() => A.openTie(s, id, 5000));
});
test('prison runs open in order: met, called, then once a week', () => {
  const s = life(); assert.throws(() => F.meet(s)); s.where = 'prison'; F.meet(s); assert.ok(F.met(s)); assert.ok(!F.open(s)); F.call(s); s.where = null; assert.ok(F.open(s)); assert.equal(F.noRun(s, 'phone'), ''); for (const id of ['parcel', 'van', 'man']) assert.ok(F.noRun(s, id));
  F.begin(s, 'phone'); assert.ok(F.noRun(s, 'phone')); assert.equal(F.finish(s, 'phone', 1).how, 'clean'); s.day += 7; s.done.job = true; assert.equal(F.noRun(s, 'parcel'), '');
});
test('a bad run pays nothing, and a terrible one goes to prison', () => {
  for (const [play, how] of [[.8, 'good'], [.5, 'lost'], [.1, 'caught']]) { const s = life({ where: 'prison' }); F.meet(s); F.call(s); s.where = null; F.begin(s, 'phone'); const r = F.finish(s, 'phone', play); assert.equal(r.how, how); assert.equal(r.got > 0, play === .8); assert.equal(!!(s.jail || s.charge), play === .1); }
});
test('the sports book opens on big nights only, and only where the clock runs', () => {
  const open = []; for (let d = 1; d <= 20; d++) if (!dark(life({ day: d }))) open.push(d); assert.equal(open.length, 4); assert.ok(open.every((d, i) => !i || d - open[i - 1] === 5)); assert.equal(dark(life({ day: open[0] + 1, clock: null })), 0);
});
test('every door in every town and country can be reached on foot, and roads lead both ways', () => {
  for (const z of [0, 1, 2, 3, 4, 5, 'airport', 'prison', ...Object.keys(A.PLACES)]) { const P = Plan.plan(z); for (const [id, q] of Object.entries(P.spots)) { if (id === 'gaol') continue; const to = Plan.settle(P, { x: q.x, y: q.y + 30 }); assert.ok(Math.hypot(to.x - q.x, to.y - q.y) < 110, `${z} ${id}`); } }
  for (const n of [0, 1, 2, 3, 4, 5]) assert.deepEqual(Plan.plan(n).ways.map((w) => w.to).sort(), ['airport', 'prison']); for (const z of ['airport', 'prison']) assert.deepEqual(Plan.plan(z).ways.map((w) => w.to), ['town']);
});
