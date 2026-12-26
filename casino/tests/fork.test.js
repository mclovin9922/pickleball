import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import * as F from '../engine/fork.js';
import * as B from '../engine/bureau.js';
import * as A from '../engine/admin.js';
import { PATHS } from '../engine/paths.js';

const life = (seed = 7) => { const s = L.newLife(seed, { name: 'T', hairColor: '#33211a' }); S.begin(s); while (S.scene(s)) S.answerScene(s, 0); Object.assign(s, { clock: 420, hasty: true, clean: 20000 }); return s; };
const late = (s, day = 7) => { s.day = day; s.clock = 1270; s.done = { job: true, drug: true, gun: true }; return s; };
const tomorrow = (s) => { s.paidWeek = L.week(s); s.done = { job: true, drug: true, gun: true }; s.event = s.matter = null; s.box.card = null; if (s.clock < 1100) s.clock = 1100; L.sleep(s); };
const agent = (seed) => { const s = late(life(seed)); F.decide(s, 'save'); tomorrow(s); S.answerScene(s, 0); s.done = { job: true, drug: true, gun: true }; return s; };

test('the walk home waits for the end of the first week, and happens once', () => {
  const s = life(); s.clock = 1300; assert.ok(!F.due(s)); late(s); assert.ok(F.now(s)); s.clock = 1100; assert.ok(F.due(s) && !F.now(s));
  F.decide(late(s), 'steal'); assert.ok(!F.due(s)); assert.equal(F.side(s), 'crime'); const k = late(life()); k.saga.path = 'kingpin'; assert.ok(!F.due(k)); const o = late(life()); delete o.saga; assert.ok(!F.due(o));
});
test('saving them brings the federal police the next day, who can be asked, put off or refused', () => {
  const s = late(life()); F.decide(s, 'save'); assert.equal(S.scene(s), null); tomorrow(s); assert.equal(S.scene(s).who, 'fed');
  S.answerScene(s, 1); assert.equal(S.scene(s).title, 'The catch'); S.answerScene(s, 0); assert.equal(S.scene(s).title, 'Somebody at your door');
  S.answerScene(s, 2); assert.equal(S.scene(s), null); tomorrow(s); assert.equal(S.scene(s).who, 'fed'); S.answerScene(s, 3); tomorrow(s); assert.equal(S.scene(s), null); assert.ok(!s.bureau && F.canAsk(s));
});
test('the scooter brings the mugger instead, and crime pays more with him', () => {
  const s = late(life()); F.decide(s, 'steal'); tomorrow(s); assert.equal(S.scene(s).who, 'latch'); assert.equal(s.flags.scoot, 1); const d = L.dirtyTotal(s); S.answerScene(s, 0); assert.equal(L.dirtyTotal(s), d + 500);
  assert.equal(F.forkMods(s).mod.crime, 1.1); assert.ok(!S.fits(s).includes('cop')); s.saga.knock = { path: null, test: null }; assert.throws(() => S.choosePath(s, 'cop'));
});
test('the badge takes everything crooked, returns half the cash clean, and closes that door', () => {
  const s = late(life()); L.startOp(s, 'weed'); s.dirty.loose = 1000; s.record = 2; s.heat2 = 50; F.decide(s, 'save'); s.done.drug = true; tomorrow(s); const c = s.clean, all = L.dirtyTotal(s) + s.pot.drug + s.pot.loose; S.answerScene(s, 0);
  assert.ok(s.bureau && !s.ops.drug && s.record === 0 && s.heat2 === 0 && L.dirtyTotal(s) === 0); assert.ok(Math.abs(s.clean - c - all / 2) < 1); assert.throws(() => L.startOp(s, 'weed'), /badge/);
  assert.ok(S.fits(s).includes('cop') && !S.fits(s).includes('kingpin')); assert.ok(S.goalIds(s).includes('ring') && !S.goalIds(s).includes('racket')); B.resign(s); L.startOp(s, 'weed'); assert.ok(!F.canAsk(s));
});
test('a case is built by the hour, once a night each, and a raid needs a warrant', () => {
  const s = agent(); B.take(s, 0); assert.ok(B.noRaid(s)); const [lo, hi] = B.finds(s, 'watch'), r = B.workCase(s, 'watch', 1); assert.equal(r.got, hi); assert.ok(hi > lo); assert.equal(B.noWay(s, 'watch'), 'Done tonight'); assert.equal(B.noWay(s, 'wire'), 'Field agent');
  s.bureau.on.ev = 100; s.hours = 0; s.evening = false; const p = s.pot.clean, x = B.raid(s, 1); assert.ok(x.took > 0 && s.pot.clean > p); assert.equal(s.bureau.closed, 1); assert.equal(s.bureau.on, null); assert.equal(s.bureau.leads.length, 3);
  const d = L.dirtyTotal(s); B.pocket(s, true); assert.ok(L.dirtyTotal(s) > d && s.bureau.ia > 0); assert.throws(() => B.pocket(s, true));
});
test('letting them walk leads to a crew and then a ring, worth far more', () => {
  const s = agent(); B.take(s, 0); const w = B.worth(s, s.bureau.on); assert.throws(() => B.follow(s)); for (const n of [1, 2]) { s.bureau.on.ev = 60; B.follow(s); assert.equal(s.bureau.on.size, n); } assert.ok(B.worth(s, s.bureau.on) > w * 8);
  s.bureau.on.ev = 100; assert.throws(() => B.follow(s)); s.admin = {}; let n = 0; while (!s.bureau.rings && n++ < 40) { s.hours = 0; s.evening = false; if (!s.bureau.on) B.take(s, 0); s.bureau.on.size = 2; s.bureau.on.ev = 100; B.raid(s, 1); } assert.equal(s.bureau.rings, 1); S.check(s); assert.ok(s.saga.done.includes('ring'));
});
test('a bad raid keeps the case, too much noise loses it, and being caught costs the badge', () => {
  const s = agent(); B.take(s, 0); s.bureau.on.ev = 80; assert.equal(B.raid(s, .1).how, 'fled'); assert.equal(s.bureau.on.ev, 30); s.hours = 0; s.evening = false; s.bureau.on.wind = 95; assert.ok(B.workCase(s, 'ask', 0).ran); assert.equal(s.bureau.on, null);
  return import('../engine/fate.js').then((f) => { f.caught(s, 'Test', 0); assert.equal(s.bureau, null); });
});
test('the bureau pays on Monday, promotes, and asks about light envelopes', () => {
  const s = agent(3), c = s.clean; B.bureauMonday(s); assert.equal(s.clean, c + B.retainer(s)); s.bureau.xp = 16; assert.equal(B.shareOf(s), .2); B.demote(s); assert.equal(B.rank(s), 2); s.bureau.ia = 100; let n = 0; while (!s.saga.queue.includes('fk:ia') && n++ < 50) B.bureauMonday(s); assert.equal(S.scene(s).title, 'Internal affairs'); S.answerScene(s, 0); assert.equal(s.bureau.ia, 10);
});
test('every chapter opens with somebody from that night, on both sides, and every answer works', () => {
  for (const pick of ['save', 'steal']) for (let i = 0; i < 2; i++) {
    const s = late(life(11 + i)); F.decide(s, pick); tomorrow(s); while (S.scene(s)) S.answerScene(s, 0); s.admin = { god: true };
    for (let ch = 2; ch <= 6; ch++) { const road = ch === 2 ? 'explorer' : Object.keys(PATHS.explorer.specs)[0]; assert.match(A.nextChapter(s, road), /CHAPTER/); s.clean = 1e12; const k = s.saga.queue.find((x) => x.startsWith('fk:')); assert.equal(k, `fk:${pick === 'save' ? 'law' : 'crime'}:${ch}`); s.saga.queue = [k]; assert.ok(S.answerScene(s, i).length > 20); assert.ok(s.heat2 >= 0 && s.heat2 <= 100); }
    assert.ok(pick === 'steal' || s.bureau);
  }
});
test('an older save gets the new fields', () => { const s = late(life()); delete s.fork; delete s.bureau; L.upgrade(s); assert.equal(s.fork, null); assert.equal(s.bureau, null); });
