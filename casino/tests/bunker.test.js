import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import * as B from '../engine/bunker.js';
import * as Cy from '../engine/city.js';
import * as A from '../engine/admin.js';
import * as Bu from '../engine/bureau.js';
import * as R from '../engine/racket.js';
import * as He from '../engine/heist.js';
import * as U from '../engine/turf.js';
import { improve } from '../engine/trade.js';

const life = (seed = 7, o = {}) => { const s = L.newLife(seed, { name: 'T', hairColor: '#33211a' }); S.begin(s); while (S.scene(s)) S.answerScene(s, 0); Object.assign(s, { clock: 420, hasty: true, clean: 1e6, ...o }); B.settle(s); return s; };
const add = (s, k) => { const no = B.noBuild(s, k); assert.equal(no, '', `${k}: ${no}`); const [x, y] = B.spots(s, k)[0]; return B.build(s, k, x, y); };
const room = (s, k) => B.find(s, k);

test('a life without a bunker plays exactly as before', () => { const s = L.newLife(3, { name: 'T' }); s.clean = 1e5; L.startOp(s, 'weed'); assert.equal(s.bunk, null); assert.equal(B.noRoom(s, 'plan'), ''); assert.equal(B.lift(s, 'chop'), 1); assert.equal(B.stockUp(s), 1); });
test('nothing crooked starts without its room', () => {
  const s = life(); assert.throws(() => L.startOp(s, 'weed'), /product room/); add(s, 'lab'); L.startOp(s, 'weed'); assert.throws(() => L.startOp(s, 'guns'), /armoury|room/i); s.skill.nerve = 10; assert.throws(() => He.plan(s, 'pawn'), /planning room/); assert.match(R.noRacket(s, 'chop'), /workshop/); assert.throws(() => improve(s, 'grade'), /refinery/);
  add(s, 'plan'); He.plan(s, 'pawn'); assert.throws(() => B.remove(s, room(s, 'plan').id), /table/); assert.throws(() => B.remove(s, room(s, 'lab').id), /Product/);
});
test('a room has to touch something, in rock you have reached, with power, air and crew to spare', () => {
  const s = life(); assert.throws(() => B.build(s, 'lab', 0, 2), /join/); assert.ok(!B.fits(s, 'lab', 0, 3)); assert.match(B.noBuild(s, 'radio'), /dark stone/); assert.throws(() => B.build(s, 'nope', 0, 0)); for (const k of ['lab', 'pack']) add(s, k); const u = B.supply(s); assert.ok(u.power.used <= u.power.got); add(s, 'still'); assert.match(B.noBuild(s, 'shop'), /power/); B.raise(s, room(s, 'power').id); assert.ok(!/power/.test(B.noBuild(s, 'shop')));
  assert.match(B.noBuild(s, 'lab'), /have one/); s.clean = 0; assert.throws(() => add(s, 'guard'));
});
test('rooms can be moved and filled in, but never cut off', () => {
  const s = life(); const r = add(s, 'office'); B.move(s, r.id, ...B.spots(s, 'office', r).find(([x, y]) => x !== r.x || y !== r.y)); const cash = s.clean, w = B.worth(s, r); B.remove(s, r.id); assert.equal(s.clean, cash + w); assert.throws(() => B.remove(s, room(s, 'vault').id));
  const a = add(s, 'office'), y = a.y, x = a.x + 2; if (B.fits(s, 'guard', x, y)) { B.build(s, 'guard', x, y); }
});
test('raids walk the shortest way, defenses on it count in full, and tapping helps', () => {
  const s = life(); s.trade.size = 3; s.ops.drug = { tier: 'weed' }; B.settle(s); const bare = B.alone(s, 40); assert.equal(bare, 0); add(s, 'gun'); const w = B.route(s); assert.deepEqual([w[0][0], w[0][1]], [B.SHAFT, 0]); assert.equal(w.at(-1)[2], room(s, 'vault'));
  const g = B.startRaid(s, 40); let i = 0; while (!g.over && i++ < 4000) { B.stepRaid(g, .05); if (i % 4 === 0) B.hit(g, g.foes.findIndex((f) => !f.gone && f.at > -.6)); } assert.ok(g.over && g.score > .6, `tapped ${g.score}`);
  s.raid = { who: 'Them', str: 40 }; s.dirty.drug = 1000; const x = U.settleRaid(s, 0); assert.ok(!x.held && x.lost > 0 && x.lost < 1000); assert.ok(s.bunk.rooms.length >= 5);
});
test('a good line of defense holds alone', () => { const s = life(9, { clean: 1e9 }); s.trade.size = 2; s.ops.drug = { tier: 'weed' }; for (const k of ['wall', 'guard']) s.trade[k] = 3; B.settle(s); const v = room(s, 'vault'); add(s, 'dogs'); add(s, 'gun'); for (const k of ['dogs', 'gun']) for (let i = 0; i < 2; i++) B.raise(s, room(s, k).id); assert.ok(v && B.alone(s, 14) >= .6, `${B.alone(s, 14)}`); assert.ok(U.defence(s) > 20); });
test('broken rooms make half, and mending puts them right', () => { const s = life(); add(s, 'lab'); L.startOp(s, 'weed'); const r = room(s, 'lab'), full = B.lift(s, 'drug', 'lab', 0); r.hurt = true; assert.equal(B.lift(s, 'drug', 'lab', 0), full / 2); B.mend(s, r.id); assert.equal(B.lift(s, 'drug', 'lab', 0), full); });
test('the counting room washes on Mondays, up to its limit', () => { const s = life(); add(s, 'count'); s.dirty.loose = 5000; const c = s.clean; B.bunkMonday(s); assert.equal(s.dirty.loose, 3500); assert.equal(s.clean, c + 1275); });
test('the badge clears the crooked rooms out, and its units need their own', () => {
  const s = life(); for (const k of ['lab', 'office']) add(s, k); add(s, 'guard'); L.startOp(s, 'weed'); Bu.join(s); assert.ok(!room(s, 'lab') && !room(s, 'office') && room(s, 'guard') && room(s, 'vault')); s.bureau.xp = 1e4; s.bureau.budget = 1e6; assert.match(Bu.noUnit(s, 'street'), /ready room/); const cash = s.clean, b = s.bureau.budget; add(s, 'ready'); assert.ok(s.bureau.budget < b && s.clean === cash); Bu.fund(s, 'street'); assert.ok(s.bureau.units.street); assert.throws(() => B.remove(s, room(s, 'ready').id)); Bu.resign(s); assert.ok(!room(s, 'ready'));
});
test('a life from before the bunker wakes up with a room for everything it runs, however much that is', () => {
  for (const ch of [1, 3, 6]) { const s = life(4, { clean: 1e12 }); s.bunk = null; s.city = null; while (s.saga.ch < ch) A.nextChapter(s, A.roads(s)[0][0]); s.ops = { drug: { tier: 'weed' }, gun: { tier: 'guns' } }; Object.assign(s.trade, { size: 3, grade: 3, auto: 3, run: 3, wall: 3, guard: 3, eyes: 2 }); for (const k of Object.keys(R.RACKETS)) if (ch > 1 || !['docks', 'planes', 'arms'].includes(k)) s.rackets[k] = { level: 1, push: 'steady' }; B.settle(s); for (const k of B.wanted(s)) assert.ok(room(s, k), `${ch}: ${k}`); const u = B.supply(s); for (const k of ['power', 'air', 'crew']) assert.ok(u[k].used <= u[k].got, `${ch} ${k} ${u[k].used}/${u[k].got}`); assert.ok(B.route(s).length > 1); const n = s.bunk.rooms.length; B.settle(s); assert.equal(s.bunk.rooms.length, n); assert.equal(Cy.total(s), 3 * (ch - 1)); L.upgrade(JSON.parse(JSON.stringify(s))); }
});
test('nobody digs under a street they have not paid for, and the city stays put', () => {
  const s = life(5, { clean: 1e9 }); s.saga.head = 3; S.check(s); s.saga.head = 0; while (S.scene(s)) S.answerScene(s, 0); S.choosePath(s, S.fits(s)[0]); S.testJob(s, 1); S.pickHq(s, 'modest'); assert.match(S.notReady(s), /3 more things in the city/); const c = Cy.cost(s); Cy.invest(s, 'road'); assert.ok(Cy.cost(s) > c); assert.throws(() => Cy.invest(s, 'road')); Cy.invest(s, 'lamps'); Cy.invest(s, 'park');
  for (const x of S.canCome(s)) if (!s.saga.with.includes(x) && s.saga.with.length < S.seats(s)) S.bring(s, x); assert.equal(S.notReady(s), ''); s.clean = 100; assert.match(S.notReady(s), /\$|short|need/i); s.clean = 1e9; s.done.job = true; S.leave(s); while (S.memory(s)) S.answerMemory(s, 0); S.land(s); assert.equal(s.saga.ch, 2); assert.deepEqual(s.saga.behind, []); assert.equal(B.depth(s), 6); assert.equal(Cy.left(s), 3); assert.ok(Cy.levelOf(s, 'road') === 1);
});
test('every chapter can be dug to, on both sides of the law', () => { for (const [seed, side] of [[3, 0], [4, 1], [6, 2]]) { const s = life(seed); while (s.saga.ch < 6) { const r = A.roads(s); const no = A.nextChapter(s, r[side % r.length][0]); assert.match(no, /CHAPTER/); B.settle(s); } assert.equal(B.depth(s), 18); assert.ok(room(s, 'vault')); } });
