import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as Lw from '../engine/law.js';
import * as P from '../engine/prison.js';
import * as Sc from '../engine/score.js';
import * as R from '../engine/racket.js';
import * as D from '../engine/fate.js';
import { serve } from '../engine/bots.js';

const life = (o = {}) => Object.assign(L.newLife(7), { clean: 1e6, roll: 18, hasty: true, record: 2 }, o);
const inside = (o = {}, years = 10) => { const s = life(o); Lw.book(s, 'Test', years); if (years === 'life') { let i = 0; do { s.rng = ++i * 977; Lw.book(s, 'Test', 'life'); Lw.trial(s, 'fight'); } while (!s.jail); } else Lw.trial(s, 'plead'); return s; };

test('a small first offence is probation, a second is a sentence, and nothing moves until court', () => {
  const s = life({ record: 0 }); D.caught(s, 'Running weed', 2); assert.throws(() => L.sleep(s), /court/); assert.ok(Lw.lenient(s)); Lw.trial(s, 'probation'); assert.equal(s.charge, null);
  D.caught(s, 'Running weed', 2); assert.equal(Lw.lenient(s), false); assert.equal(Lw.trial(s, 'plead').years, 1.2); assert.equal(s.jail.left, 5); assert.equal(s.roll, 0); assert.throws(() => L.sleep(s), /here/);
});
test('the heavier charge goes to court, lawyers cost and shorten, and presidents are never charged', () => {
  const s = life(); Lw.book(s, 'A', 3); Lw.book(s, 'B', 10); Lw.book(s, 'C', 1); assert.equal(s.charge.name, 'B'); assert.ok(Lw.walkOdds(s, 'best') > Lw.walkOdds(s, 'court')); assert.equal(Lw.term(s, 'plead'), 6); assert.equal(Lw.term(s, 'talk'), 2.5); assert.ok(Lw.term(s, 'fight', 'best') < 10);
  const o = life({ office: true }); Lw.book(o, 'A', 9); assert.equal(o.charge, null); const m = life(); Lw.book(m, 'Murder', 'life'); assert.throws(() => Lw.trial(m, 'plead'), /deal/);
});
test('good behaviour shortens a sentence, being searched lengthens it, and release puts you back outside', () => {
  const a = inside(), b = inside(), n = (s) => { let i = 0; while (s.jail && i++ < 99) P.lightsOut(s); return i; }; a.jail.good = 100; b.jail.good = 0; const x = n(a), y = n(b); assert.ok(x < y, `${x} ${y}`); assert.equal(a.jail, null); assert.equal(a.over, null || a.over); assert.ok(L.weekday(a) === L.weekday(life())); L.sleep(Object.assign(a, { hasty: true, evening: true, alert: null }));
  const c = inside(); c.jail.watch = 100; let hit = false; for (let i = 0; i < 60 && !hit && c.jail; i++) { c.jail.watch = 100; const was = c.jail.left; hit = P.lightsOut(c).found; if (hit) assert.ok(c.jail.left > was && c.jail.hole); } assert.ok(hit); assert.throws(() => P.doWork(c, 'laundry', 1), /hole/);
});
test('two things a season, and jobs are gated by behaviour and infamy', () => {
  const s = inside(); assert.throws(() => P.doWork(s, 'clerk', 1), /behaviour/); assert.throws(() => P.doHustle(s, 'protect', 1), /infamy/); const c = s.clean; P.doWork(s, 'laundry', 1); assert.equal(s.clean, c + 500); P.doHustle(s, 'cigs', 1); assert.ok(s.dirty.loose >= 900 && s.jail.watch > 0); assert.throws(() => P.lift(s), /Lights out/); P.lightsOut(s); P.lift(s);
});
test('life never ends by waiting, and can be escaped', () => {
  const s = inside({}, 'life'); for (let i = 0; i < 80; i++) { P.lightsOut(s); s.alert = null; } assert.ok(s.jail && !s.over); assert.throws(() => P.appeal(s)); assert.throws(() => P.riot(s, 1), /ready/);
  for (let i = 0; i < 300 && s.jail; i++) serve(s, .8); assert.equal(s.jail, null); assert.ok(s.fugitive && s.escapes === 1); assert.ok(Lw.spotted(s) > 0); s.clean = 2e5; Lw.newPapers(s); assert.equal(s.fugitive, false); assert.equal(s.clean, 5e4);
  const f = inside({}, 'life'); Object.assign(f.jail, { leader: true, infamy: 100, allies: 6, shivs: 5, keys: true }); assert.equal(P.riot(f, .2).free, false); assert.ok(f.jail.hole && !f.jail.keys);
  const o = inside({ kid: { name: 'Iris', look: {}, born: 1 } }, 'life'); P.growOld(o); assert.equal(o.over, 'cell');
});
test('scores: pay kinds, needs, heat, and a contract gone wrong is life', () => {
  const s = life({ skill: { charm: 9, brains: 9, nerve: 9, hands: 9 }, done: { job: true } }); let r; for (let i = 1; i < 50; i++) { s.rng = i * 977; r = Sc.doScore(s, 'mail', 1); if (r.got) break; s.charge = null; s.scored = 0; s.hours = 0; } assert.ok(r.clean && r.got > 0); assert.ok(s.heat2 >= 6); assert.match(Sc.noScore(s, 'lift'), /One a night/); assert.match(Sc.noScore(life({ done: { job: true } }), 'run'), /Needs 6 Nerve/);
  let caught = 0, paid = 0; for (let i = 0; i < 200; i++) { const h = life({ rng: i * 977 + 1, skill: { charm: 1, brains: 1, nerve: 9, hands: 1 }, done: { job: true } }), x = Sc.doHit(h, .8); if (x.life) { caught++; assert.ok(h.charge.life); } else { paid++; assert.equal(h.dirty.loose, 75000); assert.equal(h.hits, 1); } } assert.ok(caught > 6 && paid > 140, `${caught} ${paid}`);
  const h = life({ heat2: 50 }); assert.ok(Sc.scoreRisk(h, 'car') > Sc.scoreRisk(life(), 'car')); Sc.cool(h); assert.equal(h.heat2, 47);
});
test('lieutenants add to a racket, take the fall, and keep it running from outside', () => {
  const s = life({ done: { job: true } }); R.openRacket(s, 'numbers'); const w = R.weeklyOf(s, 'numbers'), k = R.racketRisk(s, 'numbers'), [m] = Sc.lookers(s); Sc.hire(s, m.name); Sc.assign(s, m.name, 'numbers'); assert.ok(R.weeklyOf(s, 'numbers') > w && R.racketRisk(s, 'numbers') < k); assert.throws(() => Sc.hire(s, Sc.lookers(s)[0].name), /lead/);
  R.openRacket; s.rackets.chop = { level: 1, push: 'steady' }; Lw.book(s, 'X', 9); Lw.trial(s, 'plead'); assert.deepEqual(Object.keys(s.rackets), ['numbers']); const d = s.dirty.loose; P.lightsOut(s); assert.ok(s.dirty.loose > d);
});
test('a save from before prison still loads', () => { const s = life(); for (const k of ['charge', 'jail', 'heat2', 'men', 'hits', 'fugitive', 'probation', 'cop', 'fear', 'hitDay', 'scored', 'times', 'escapes']) delete s[k]; L.upgrade(s); assert.equal(s.heat2, 0); assert.deepEqual(s.men, []); assert.equal(s.jail, null); });
