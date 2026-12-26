import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as C from '../engine/config.js';
import * as A from '../engine/abroad.js';
import * as F from '../engine/fence.js';
import { topDay } from '../engine/trade.js';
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
  const s = life(); assert.throws(() => F.meet(s)); s.where = 'prison'; F.meet(s); assert.ok(F.met(s)); assert.ok(!F.open(s)); F.call(s); s.where = null; assert.ok(F.open(s)); assert.equal(F.noRun(s, 'phone'), ''); for (const id of ['parcel', 'van', 'load', ...F.contracts(s)]) assert.ok(F.noRun(s, id));
  F.begin(s, 'phone'); assert.ok(F.noRun(s, 'phone')); assert.equal(F.finish(s, 'phone', 1).how, 'clean'); s.day += 7; s.done.job = true; assert.equal(F.noRun(s, 'parcel'), '');
});
test('a bad run pays nothing, and a terrible one goes to prison', () => {
  for (const [play, how] of [[.8, 'good'], [.5, 'lost'], [.1, 'caught']]) { const s = life({ where: 'prison' }); F.meet(s); F.call(s); s.where = null; F.begin(s, 'phone'); const r = F.finish(s, 'phone', play); assert.equal(r.how, how); assert.equal(r.got > 0, play === .8); assert.equal(!!(s.jail || s.charge), play === .1); }
});
test('the sports book opens on big nights only, and only where the clock runs', () => {
  const open = []; for (let d = 1; d <= 20; d++) if (!dark(life({ day: d }))) open.push(d); assert.equal(open.length, 4); assert.ok(open.every((d, i) => !i || d - open[i - 1] === 5)); assert.equal(dark(life({ day: open[0] + 1, clock: null })), 0);
});
test('every door in every town and country can be reached on foot, and roads lead both ways', () => {
  for (const z of [0, 1, 2, 3, 4, 5, 'airport', 'prison', 'capital', 'harbour', ...Object.keys(A.PLACES)]) { const P = Plan.plan(z); for (const [id, q] of Object.entries(P.spots)) { if (id === 'gaol') continue; const to = Plan.settle(P, { x: q.x, y: q.y + 30 }); assert.ok(Math.hypot(to.x - q.x, to.y - q.y) < 110, `${z} ${id}`); } }
  for (const n of [0, 1, 2, 3, 4, 5]) assert.deepEqual(Plan.plan(n).ways.map((w) => w.to).sort(), ['airport', 'harbour']);
  const seen = ['town']; for (const [z, to] of [['airport', ['capital', 'town']], ['capital', ['airport']], ['harbour', ['prison', 'town']], ['prison', ['harbour']]]) { assert.deepEqual(Plan.plan(z).ways.map((w) => w.to).sort(), to); seen.push(z); } assert.deepEqual(seen.sort(), [...Plan.LINE].sort());
});
const crook = (o = {}) => { const s = life(o); Object.assign(s.fence, { met: 1, called: 1, trust: 100 }); s.ops.drug = { tier: 'weed' }; s.trade.size = 3; return s; };
test('the prison shipment sells up to a week of what is on the shelf', () => {
  const s = crook(); assert.ok(F.noRun(s, 'load')); for (let i = 0; i < 9; i++) { s.done = { job: true }; s.clock = 700; L.runOp(s, 'drug', 1); } s.done = { job: true, drug: true, gun: true }; const all = s.stash.drug, week = topDay(s, 'drug') * 7;
  assert.equal(F.noRun(s, 'load'), ''); const pay = F.runPay(s, 'load'); assert.ok(pay > F.runPay(s, 'van')); assert.equal(F.begin(s, 'load'), pay); assert.ok(Math.abs(s.stash.drug - (all - week)) < 1); assert.equal(F.finish(s, 'load', .8).got, pay, 'paid for what went in');
});
test('contracts need trust, pay in order of risk, and the worst is life', () => {
  const s = crook(), c = F.contracts(s); assert.equal(c.length, 3); assert.equal(F.job(s, c[2]).years, 'life'); const pays = [...['phone', 'parcel', 'van'], ...c].map((k) => F.runPay(s, k)); assert.deepEqual(pays, [...pays].sort((a, b) => a - b)); s.fence.trust = 40; assert.equal(F.noRun(s, c[0]), ''); assert.ok(F.noRun(s, c[1])); assert.ok(F.noRun(s, c[2]));
  s.fence.trust = 100; F.begin(s, c[2]); assert.equal(F.finish(s, c[2], .1).how, 'caught'); assert.ok(s.jail || s.charge); assert.equal(F.trust(s), 80);
  const t = crook(); F.begin(t, c[0]); const r = F.finish(t, c[0], .95); assert.ok(r.got > 0 && r.after); assert.ok(F.contracts(t).every((k) => k !== c[0]) || Object.values(F.INMATES).filter((x) => x.tier === 0).length < 2);
});
test('an old save without trust or stock still opens the plan', () => { const s = crook(); s.fence = { met: 1, called: 1, ran: -1, done: 3 }; for (const id of F.jobs(s)) assert.equal(typeof F.noRun(s, id), 'string'); assert.equal(F.trust(s), 24); });
const owner = () => { const s = crook(), id = 'khar'; s.saga.spec = 'arms'; s.where = id; s.abroad.seen = { [id]: s.day }; A.openRoute(s, id, 1); s.firms.truck = 1; A.openTie(s, id, 0); L.buyProp(s, A.villa(id)); s.where = null; return [s, id]; };
test('trouble only comes to a country you own things in and have stopped visiting', () => {
  const [s, id] = owner(); assert.equal(A.troubleOdds(s, id), 0); s.day += 7 * 5; assert.ok(A.troubleOdds(s, id) > 0); assert.equal(A.troubleOdds(s, 'bell'), 0); for (let i = 0; i < 60 && !A.trouble(s, id); i++) A.troubleMonday(s); assert.ok(A.trouble(s, id)); assert.equal(s.alert.land, id); assert.equal(A.weeklyIn(s), 0); assert.equal(A.reach(s), 1);
  for (let i = 0; i < 12; i++) A.troubleMonday(s); assert.ok(!s.abroad.routes[id] && !s.abroad.ties.includes(id) && s.props[0].broken, 'left alone, it takes the lot');
});
test('trouble can be paid off, talked down or dealt with by hand, once a day', () => {
  const start = () => { const [s, id] = owner(); s.abroad.trouble = { [id]: { since: s.day, weeks: 0 } }; return [s, id]; };
  let [s, id] = start(); const wire = A.fee(s, id, true); assert.equal(wire, A.fee(s, id, false) * 2); const c = s.clean; A.payOff(s, id); assert.equal(s.clean, c - wire); assert.ok(!A.trouble(s, id)); s.day += 30; assert.equal(A.troubleOdds(s, id), 0, 'peace holds for a while');
  [s, id] = start(); assert.throws(() => A.byHand(s, id, 1)); s.where = id; assert.equal(A.byHand(s, id, .2), false); assert.throws(() => A.byHand(s, id, 1)); s.day++; assert.equal(A.byHand(s, id, .9), true); assert.ok(A.weeklyIn(s) > 0); assert.deepEqual(Object.keys(A.TROUBLES).sort(), Object.keys(A.PLACES).sort());
});
