import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import * as H from '../engine/harbour.js';
import * as K from '../engine/capital.js';
import * as Ab from '../engine/abroad.js';
import { jail } from '../engine/prison.js';
import { inherit } from '../engine/fate.js';
import { scoreRisk } from '../engine/score.js';
import { spotted, walkOdds, book, trial } from '../engine/law.js';
import { mod } from '../engine/self.js';

const who = { name: 'Test', skin: '#c08a5e', hair: 'short', hairColor: '#222', build: 'average', top: '#444', extra: 'none' };
const life = (o = {}, seed = 5) => { const s = S.begin(L.newLife(seed, { ...who })); s.saga.queue = []; s.clean = 1e6; s.clock = 700; s.done = { job: true, drug: true, gun: true }; return Object.assign(s, o); };
const night = (o = {}) => life({ clock: 1300, day: 8, ...o });

test('a boat a night: goods come in worth more than they cost, but only with papers', () => {
  let landed = 0, caught = 0; for (let i = 0; i < 400; i++) { const s = life({}, i + 1), r = H.land(s, 'crate', .9); if (r.how === 'landed') { landed++; assert.ok(s.bay.crates > H.SHIPS.crate.cost && s.bay.runs === 1); assert.throws(() => H.land(s, 'crate', 1), /One boat/); } else caught++; }
  assert.ok(landed > 370 && caught > 0, `${landed}`);
  const s = life(); assert.throws(() => H.land(s, 'hold', 1), /do not know you/); s.bay.runs = 9; for (const k in H.SHIPS) assert.equal(H.noShip(s, k), '');
  assert.ok(H.shipRisk(s, 'hold', 1) < H.shipRisk(s, 'hold', 0)); const was = H.shipRisk(s, 'hold'); s.bay.boat = 2; s.bay.gear = ['lamp']; assert.ok(H.shipRisk(s, 'hold') < was * .5);
});
test('goods arrive in the south and get made legal in the north', () => {
  const s = life(); s.bay.crates = 1000; const had = s.clean; assert.equal(K.stampGoods(s), 920); assert.equal(s.clean, had + 920); assert.equal(s.bay.crates, 0); assert.throws(() => K.stampGoods(s), /no goods/);
  s.bay.crates = 1000; s.hill.stamp = 1; assert.equal(K.stampGoods(s), 1000); assert.equal(s.hill.stamp, 0);
  const n = night(); n.bay.crates = 1000; assert.equal(H.sellCrates(n), 720); assert.equal(n.dirty.loose, 720);
});
test('the night market is only there on some nights, and after dark', () => {
  const s = night(); assert.ok(H.marketOn(s)); assert.ok(!H.marketOn({ ...s, clock: 700 })); assert.ok(!H.marketOn({ ...s, day: 9 })); for (let d = 1; d < 30; d++) assert.ok(H.nextMarket({ day: d }) <= 2);
  const a = scoreRisk(s, 'car'), b = L.bustOf(s); H.buyGear(s, 'picks'); H.buyGear(s, 'scanner'); assert.ok(scoreRisk(s, 'car') < a && L.bustOf(s) < b); assert.throws(() => H.buyGear(s, 'picks'), /have one/);
  assert.equal(H.table(s).length, 3); const n = s.stuff.length; H.buyHot(s, 0); assert.equal(s.stuff.length, n + 1); assert.ok(H.table(s)[0].gone); assert.throws(() => H.buyHot(s, 0), /gone/); s.clock = 600; assert.throws(() => H.buyFake(s), /nobody here/);
});
test('a fish stall washes a little, and the woman there is never wrong', () => {
  const s = life(); H.buyStall(s); s.dirty.loose = 2000; const had = s.clean; H.bayMonday(s); assert.equal(s.dirty.loose, 1500); assert.equal(s.clean, had + 450 + H.STALL.earn);
  const t = life(); t.folk.met = {}; assert.ok(H.rumour(t).text); assert.throws(() => H.rumour(t), /all she knows/);
});
test('a boat needs no passport, and brings you back', () => {
  const s = life(); assert.ok(!Ab.canFly(s)); assert.deepEqual(H.reachable(s), []); H.buyBoat(s, 1); const [to] = H.reachable(s); assert.equal(H.reachable(s).length, 2); H.sail(s, to); assert.equal(s.where, to); H.sail(s, 'home'); assert.equal(s.where, 'harbour'); assert.throws(() => H.sail(s, 'aste'), /not make it/);
  assert.match(H.noParty(s), /yacht/); H.buyBoat(s, 3); H.party(s); assert.ok(H.noParty(s)); assert.throws(() => H.buyBoat(s, 2), /better/);
});
test('what is under the lighthouse survives prison and death', () => {
  const s = life({ kid: { name: 'Ada', look: { ...who }, born: 1 } }); s.dirty.loose = 500; s.ops.drug = { tier: 'weed' }; s.stash.drug = 300; const worth = L.netWorth(s); H.hide(s, 'clean', .5); H.hide(s, 'dirty'); H.hide(s, 'drug'); assert.ok(Math.abs(L.netWorth(s) - worth) < 1); assert.equal(H.keeps(s), 500000 + 800);
  jail(s, { name: 'Test' }, 4); assert.equal(H.keeps(s), 500800); s.jail = null; assert.throws(() => H.dig(s, 'drug'), /nowhere to sell/); assert.equal(H.dig(s, 'dirty'), 500); s.over = 'stress'; const n = inherit(s, 9); assert.equal(n.bay.hid.clean, 500000);
});
test('somebody is at the lighthouse every night', () => {
  const s = night({ heat2: 80 }); assert.throws(() => H.meetUp(Object.assign(life(), { clock: 700 })), /before dark/);
  for (let d = 8; d < 11; d++) { s.day = d; s.clock = 1300; H.meetUp(s); assert.throws(() => H.meetUp(s), /gone/); } assert.equal(s.heat2, 50); assert.equal(s.hill.stamp, 1); assert.equal(s.bay.runs, 1);
});
test('the council votes once a week, and the law it passes works for four', () => {
  const s = life(), was = mod(s, 'rent'); let k = 0; while (!K.vote(s, 'rents', 'lot')) { s.hill.voted = -1; k++; } assert.ok(k < 9); assert.ok(mod(s, 'rent') > was); assert.throws(() => K.vote(s, 'trade', 'none'), /once a week/); s.day += K.TERM; assert.equal(mod(s, 'rent'), was);
  const a = K.voteOdds(s, 'bit'); s.hill.donors = 5; assert.ok(K.voteOdds(s, 'bit') > a);
});
test('the courthouse clears a record, and a lawyer paid early is a better lawyer', () => {
  const s = life({ record: 2 }); const c = K.clearCost(s), had = s.clean; K.clearRecord(s); assert.equal(s.record, 0); assert.ok(s.past && s.clean === L.r2(had - c)); assert.throws(() => K.clearRecord(s), /clean/);
  K.retain(s); assert.throws(() => K.retain(s), /already/); book(s, 'Guns', 8); const a = walkOdds({ ...s, hill: null }, 'court'); assert.ok(walkOdds(s, 'court') > a + .1); trial(s, 'fight', 'court'); assert.equal(s.hill.retainer, 0);
});
test('the gala needs a name, and three good nights open the club', () => {
  const s = night(); assert.match(K.noGala(s), /not on the list/); s.admin = { motion: 12 }; assert.equal(K.noGala(s), ''); assert.ok(!K.isIn(s));
  for (let i = 0; i < 30 && !s.hill.club; i++) { s.day++; s.hours = 0; s.clock = 1300; K.gala(s, 'donor', 1); } assert.ok(s.hill.club && s.hill.donors > 0); s.court = 900; K.word(s, 'fines'); assert.equal(s.court, 0); assert.throws(() => K.word(s, 'heat'), /One favor/);
});
test('a file can be lost', () => { let ok = 0; for (let i = 1; i < 200; i++) { const s = life({ heat2: 60 }, i); if (K.loseFile(s)) { ok++; assert.equal(s.heat2, 15); } else assert.equal(s.heat2, 85); } assert.ok(ok > 170 && ok < 199); });
test('out of the riot: west is quick and checks your name, south is slow and does not', () => {
  const run = () => life({ fugitive: true, heat2: 80 }); const s = run(); assert.match(Ab.whyNot(s), /passport/); assert.ok(H.runSouth(s, 1) < 30); assert.equal(s.where, 'harbour'); assert.ok(s.fugitive);
  const w = run(); w.bay.fake = true; assert.ok(H.runWest(w, 'bell', 0)); assert.equal(w.where, 'bell'); assert.ok(!w.bay.fake); assert.equal(spotted(w), 0); let ok = 0; for (let i = 1; i < 300; i++) { const q = life({ fugitive: true }, i); if (H.runWest(q, 'bell', .8)) ok++; else assert.ok(q.fugitive && q.where === 'airport'); } assert.ok(ok > 130 && ok < 200, `${ok}`);
});
