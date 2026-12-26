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
test('the badge is the job: the old one goes, shifts pay a salary on Friday, and ranks raise it', () => {
  const s = late(life(2)); F.decide(s, 'save'); s.roll = 20; tomorrow(s); assert.ok(L.job(s).title !== 'Federal agent'); S.answerScene(s, 0); assert.equal(L.job(s).title, 'Federal agent'); assert.equal(s.roll, 0); assert.ok(!L.tasks(s).includes('job'));
  while (L.weekday(s) !== 1) tomorrow(s); s.done = {}; s.clock = 480; assert.ok(L.tasks(s).includes('job')); const pay = L.work(s, 1); assert.ok(pay > B.salary(s) / 5 * .9); assert.ok(s.bureau.xp > 0); const w = B.salary(s); s.bureau.xp = 45; assert.ok(B.salary(s) > w * 2);
  s.clean = 100000; assert.throws(() => L.quitJob(s), /badge/); B.invest(s); assert.ok(s.quit && s.market && s.bureau); s.done = {}; s.clock = 480; assert.ok(L.tasks(s).includes('job')); assert.throws(() => L.quitJob(s)); B.resign(s); assert.equal(L.job(s), null);
});
test('evidence comes in three kinds, and charges stick better with all of them', () => {
  const s = agent(); B.take(s, 0); const c = s.bureau.on; c.t = 0; c.ev = 80; c.mix = { seen: 80, said: 0, paper: 0 }; const one = B.holds(s); c.mix = { seen: 30, said: 30, paper: 20 }; assert.ok(B.holds(s) > one + .2);
  c.wind = 50; assert.ok(B.workCase(s, 'rest', 1).rest); assert.equal(c.wind, 20); assert.equal(B.noWay(s, 'trap'), 'Special agent');
});
test('an arrest ends in the interview room, and every question gets something', () => {
  for (const k of Object.keys(B.ANSWERS)) { const s = agent(); s.bureau.cell = { size: 1, mine: 1000 }; const b = JSON.stringify([s.bureau.xp, s.bureau.men, s.bureau.trail, s.pot.clean]); B.interview(s, k); assert.notEqual(JSON.stringify([s.bureau.xp, s.bureau.men, s.bureau.trail, s.pot.clean]), b); assert.throws(() => B.interview(s, k)); }
});
test('missions are one a night, pay at once, and go wrong', () => {
  const s = agent(); assert.equal(new Set(s.bureau.jobs).size, 3); const c = s.clean, r = B.mission(s, 0, 1); assert.ok(r.ok && s.clean === c + r.pay); assert.ok(B.noMission(s, 1)); s.bureau.jobbed = 0; s.hours = 0; s.evening = false; assert.ok(!B.mission(s, 1, 0).ok);
});
test('the task force grows out of what it seizes', () => {
  const s = agent(); assert.ok(B.noUnit(s, 'narc')); B.fund(s, 'street'); assert.equal(s.bureau.budget, 0); const c = s.clean; B.bureauMonday(s); assert.equal(s.clean, c + Math.round(B.unitWeekly(s, 'street') * .15)); assert.equal(s.bureau.budget, B.unitWeekly(s, 'street'));
  const w = B.unitWeekly(s, 'street'); B.pushUnit(s, 'street', 'hard'); assert.ok(B.unitWeekly(s, 'street') > w); s.bureau.budget = 1e9; for (let i = 0; i < 3; i++) B.fund(s, 'street'); assert.throws(() => B.fund(s, 'street'));
});
test('the name at the top of the board falls once the trail is complete', () => {
  const s = agent(), E = B.wanted(s)[0]; assert.throws(() => B.takeDown(s, 1)); s.bureau.trail = 100; assert.ok(!B.takeDown(s, .2).ok); assert.equal(s.bureau.trail, 60); s.bureau.trail = 100; s.hours = 0; s.evening = false; const m = B.bureauMotion(s); assert.ok(B.takeDown(s, 1).ok); assert.ok(B.bureauMotion(s) >= m + 12 && B.wanted(s)[0] !== E);
});
test('an agent can go bad: dirty money, a mole hunt, and fifteen years', () => {
  const s = agent(); s.bureau.closed = 2; s.bureau.since = s.day - 9; B.bureauMorning(s); assert.equal(S.scene(s).title, 'A number you do not know'); assert.throws(() => B.bendWork(s, 'call')); S.answerScene(s, 0); assert.ok(s.bureau.bent);
  const d = L.dirtyTotal(s), i = s.bureau.ia; B.bendWork(s, 'call', 1); assert.ok(L.dirtyTotal(s) > d && s.bureau.ia > i); assert.ok(B.noBend(s, 'room')); s.bureau.ia = 100; assert.equal(B.huntOdds(s), 1); s.saga.queue = []; B.bureauMonday(s); assert.equal(S.scene(s).title, 'The mole hunt');
  const z = structuredClone(s), y = structuredClone(s); S.answerScene(s, 1); assert.ok(s.bureau && s.bureau.ia === 5 && s.mood < 80); S.answerScene(z, 2); assert.ok(!z.bureau && z.fugitive); let n = 0, w; do { w = structuredClone(y); w.seed = (y.seed || 0) + n; for (let k = 0; k < n; k++) B.roll(w); S.answerScene(w, 0); } while (w.bureau && n++ < 60); assert.ok(!w.bureau && w.charge?.years === 15 && L.dirtyTotal(w) === 0);
  y.clean = 1e6; B.straighten(y); assert.equal(y.bureau.bent, null);
});
test('a careful mole lasts and a greedy one does not', () => {
  const weeks = (every, seed) => { const s = agent(seed); B.bend(s); for (let d = 1; d <= 170; d++) { s.day++; s.clock = 1080; B.bureauMorning(s); s.hours = 0; s.evening = false; s.done = { job: true }; if (d % every === 0) B.bendWork(s, 'call', .85); if (d % 7 === 0) { s.saga.queue = []; B.bureauMonday(s); if (s.saga.queue.includes('fk:hunt')) return d / 7; } } return 25; };
  const mean = (e) => [1, 2, 3, 4, 5, 6, 7, 8].reduce((t, x) => t + weeks(e, x), 0) / 8, a = mean(4), z = mean(1); assert.ok(a > 12, `careful ${a}`); assert.ok(z < 5, `greedy ${z}`);
});
test('a badge from before all this is brought up to date', () => {
  const s = agent(); s.bureau = { since: 1, xp: 5, ia: 0, closed: 1, rings: 0, seized: 0, on: { k: 1, size: 0, x: 1, ev: 60, wind: 10 }, leads: [{ k: 0, size: 0, x: 1 }, { k: 2, size: 0, x: 1 }, { k: 3, size: 0, x: 1 }], did: {}, tip: 0, juno: false, table: null }; s.roll = 12; L.upgrade(s); assert.equal(s.roll, 0); assert.ok(B.canRaid(s) && B.holds(s) > .4); assert.equal(s.bureau.jobs.length, 3); B.bureauMonday(s); B.bureauMorning(s); L.work;
});
test('internal affairs asks about light envelopes', () => {
  const s = agent(3); s.bureau.xp = 45; assert.equal(B.shareOf(s), .2); B.demote(s); assert.equal(B.rank(s), 2); s.bureau.ia = 100; B.bureauMonday(s); assert.equal(S.scene(s).title, 'Internal affairs'); S.answerScene(s, 0); assert.equal(s.bureau.ia, 10);
});
test('every chapter opens with somebody from that night, on both sides, and every answer works', () => {
  for (const pick of ['save', 'steal']) for (let i = 0; i < 2; i++) {
    const s = late(life(11 + i)); F.decide(s, pick); tomorrow(s); while (S.scene(s)) S.answerScene(s, 0); s.admin = { god: true };
    for (let ch = 2; ch <= 6; ch++) { const road = ch === 2 ? 'explorer' : Object.keys(PATHS.explorer.specs)[0]; assert.match(A.nextChapter(s, road), /CHAPTER/); s.clean = 1e12; const k = s.saga.queue.find((x) => x.startsWith('fk:')); assert.equal(k, `fk:${pick === 'save' ? 'law' : 'crime'}:${ch}`); s.saga.queue = [k]; assert.ok(S.answerScene(s, i).length > 20); assert.ok(s.heat2 >= 0 && s.heat2 <= 100); }
    assert.ok(pick === 'steal' || s.bureau);
  }
});
test('an older save gets the new fields', () => { const s = late(life()); delete s.fork; delete s.bureau; L.upgrade(s); assert.equal(s.fork, null); assert.equal(s.bureau, null); });
