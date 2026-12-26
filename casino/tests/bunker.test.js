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
  const s = life(); assert.throws(() => B.build(s, 'lab', 0, 3), /join/); assert.ok(!B.fits(s, 'lab', 0, 4)); assert.match(B.noBuild(s, 'radio'), /dark stone/); assert.throws(() => B.build(s, 'nope', 0, 0)); const wish = ['lab', 'pack', 'still', 'shop', 'office', 'plan', 'arms', 'count']; let no = ''; for (const k of wish) { no = B.noBuild(s, k); if (no) break; add(s, k); } assert.match(no, /power|air|crew/); for (const k of ['power', 'air', 'beds']) B.raise(s, room(s, k).id); assert.ok(wish.some((k) => !B.find(s, k) && !B.noBuild(s, k)));
  assert.match(B.noBuild(s, 'lab'), /have one/); s.clean = 0; assert.throws(() => add(s, 'guard'));
});
test('rooms can be moved and taken out, and nothing is ever cut off', () => {
  const s = life(); const r = add(s, 'office'); s.bunk.calm = 0; B.move(s, r.id, ...B.spots(s, 'office', r).find(([x, y]) => x !== r.x || y !== r.y)); const cash = s.clean, w = B.worth(s, r); B.remove(s, r.id); assert.equal(s.clean, cash + w); assert.throws(() => B.remove(s, room(s, 'vault').id));
  let seed = 5; const rnd = (n) => (seed = seed * 16807 % 2147483647) % n; s.clean = 1e12; s.ops.drug = { tier: 'weed' }; s.ops.gun = { tier: 'guns' }; for (const k of ['power', 'air', 'beds']) room(s, k).lv = 6;
  for (let i = 0; i < 700; i++) { const pick = (l) => l[rnd(l.length)]; try { [() => B.tunnel(s, ...pick(B.tunnelSpots(s))), () => B.ladder(s, ...pick(B.ladderSpots(s))), () => B.brick(s, ...pick(B.brickSpots(s))), () => B.fillIn(s, ...pick(B.fillSpots(s))), () => { const k = pick(['gun', 'pit', 'wire', 'grow', 'press', 'desk', 'guard', 'gate', 'dogs']); if (!B.noBuild(s, k)) B.build(s, k, ...pick(B.spots(s, k))); }, () => { const q = pick(s.bunk.rooms); B.move(s, q.id, ...pick(B.spots(s, q.k, q))); }, () => { const q = pick(s.bunk.rooms); if (!B.inUse(s, q)) B.remove(s, q.id); }][rnd(7)](); } catch (e) { if (!/iterable|cut off|undefined|join|start from|do without/.test(e.message)) throw e; }
    const seen = new Set(), q = [[B.SHAFT, 0]]; while (q.length) { const [x, y] = q.pop(); if (seen.has(x + ',' + y)) continue; seen.add(x + ',' + y); q.push(...B.ways(s, x, y)); } const cells = []; for (let y = 0; y < B.depth(s); y++) for (let x = 0; x < s.bunk.w; x++) if (B.cellAt(s, x, y)) cells.push(x + ',' + y); assert.equal(seen.size, cells.length, `step ${i}`); }
});
const maze = (s) => { if (!B.cellAt(s, 5, 2)) B.ladder(s, 5, 2); B.tunnel(s, 15, 2); B.ladder(s, 15, 3); B.tunnel(s, 8, 3); B.move(s, room(s, 'vault').id, 6, 3); };
const FIVE = ['gun', 'gun', 'gate', 'wire', 'pit'];
test('the same defenses hold or fail depending on where you put them', () => {
  const near = life(4, { clean: 1e9 }), far = life(4, { clean: 1e9 }); for (const k of FIVE) add(near, k); maze(far); for (const [i, p] of [[6, 2], [14, 3], [14, 2], [12, 2], [11, 2]].entries()) B.build(far, FIVE[i], ...p); assert.ok(B.route(far).length > 15); assert.ok(B.hold(far) > 25, `${B.hold(far)}`); assert.ok(B.hold(far) > B.hold(near) * 2 + 10); assert.equal(U.defence(far), Math.min(...B.kindsFor(far).map((k) => B.hold(far, k))));
  const open1 = B.route(far).length, spot = B.ladderSpots(far).find(([x, y]) => y === 3 && B.cellAt(far, x, 2) && x < 11 && x > 5); if (spot) { B.ladder(far, ...spot); B.ladder(far, spot[0], 2) ; assert.ok(B.route(far).length < open1); }
});
test('burglars go around what they can, diggers skip the ladder, and heavies need more stopping', () => {
  const s = life(6, { clean: 1e9 }); while (s.saga.ch < 2) A.nextChapter(s, A.roads(s)[0][0]); s.clean = 1e9; B.tunnel(s, 17, 1); assert.ok([0, 17].includes(B.route(s, 'dig')[0][0])); assert.deepEqual(B.kindsFor(life()), ['crew', 'thief']); assert.equal(B.kindsFor(s).length, 4);
  const q = life(6, { clean: 1e9 }); maze(q); B.build(q, 'gun', 9, 2); B.build(q, 'gate', 14, 2); assert.ok(B.hold(q, 'crew') > 0); for (const k of B.kindsFor(q)) { const g = B.drill(q, 500, k); assert.ok(g.over && g.score < .6, k); }
  const g = B.startRaid(q, 30); assert.ok(g.foes.length); let i = 0; while (!g.over && i++ < 9000) { B.stepRaid(g, .05); if (i % 5 === 0) B.hit(g, g.foes.findIndex((f) => !f.gone && f.at > -.6)); } assert.ok(g.did.you > 0 && g.score > .5);
  q.ops.drug = { tier: 'weed' }; q.trade.size = 3; q.raid = { who: 'Them', str: 40, kind: 'crew' }; q.dirty.drug = 1000; const x = U.settleRaid(q, 0); assert.ok(!x.held && x.lost > 0 && x.lost < 1000);
});
test('every defense can be fought through, at every level, by everybody', () => { const s = life(8, { clean: 1e15 }); while (s.saga.ch < 6) A.nextChapter(s, A.roads(s)[0][0]); s.clean = 1e15; for (const k of ['power', 'air', 'beds']) room(s, k).lv = 6; maze(s); for (const k of B.offered(s, 'def')) if (!B.noBuild(s, k)) { const l = B.spots(s, k).filter(([, y]) => y < 4); B.build(s, k, ...l[l.length >> 1]); } for (const k of B.kindsFor(s)) { const g = B.drill(s, 1e6, k); assert.ok(g.over && g.t < 239, `${k} ${g.t}`); assert.ok(B.hold(s, k) < 5e5, k); } });
test('as many operations as fit, and each one dearer than the last', () => {
  const s = life(3, { clean: 1e9 }); assert.match(B.noBuild(s, 'grow'), /product room/); add(s, 'lab'); L.startOp(s, 'weed'); for (const k of ['power', 'air', 'beds']) room(s, k).lv = 4; const price = []; for (let i = 0; i < 5; i++) { price.push(B.roomCost(s, 'grow')); add(s, 'grow'); } assert.ok(price.every((x, i) => !i || x > price[i - 1])); assert.ok(B.roomsDay(s, 'drug') >= 5 * 45); assert.equal(B.roomsDay(s, 'gun'), 0);
  const a = add(s, 'stock'), g = B.all(s, 'grow').find((r) => B.near(s, r)); if (g) { const w = B.makes(s, g); a.hurt = true; assert.ok(B.makes(s, g) < w); } s.fork = { pick: 'save', day: 0, asked: true }; Bu.join(s); assert.equal(B.all(s, 'grow').length, 0); s.bureau.budget = 1e7; for (let i = 0; i < 3; i++) add(s, 'desk'); assert.ok(Bu.forceWeekly(s) >= 3 * 420);
});
test('broken rooms make half, and mending puts them right', () => { const s = life(); add(s, 'lab'); L.startOp(s, 'weed'); const r = room(s, 'lab'), full = B.lift(s, 'drug', 'lab', 0); r.hurt = true; assert.equal(B.lift(s, 'drug', 'lab', 0), full / 2); B.mend(s, r.id); assert.equal(B.lift(s, 'drug', 'lab', 0), full); });
test('the counting room washes on Mondays, up to its limit', () => { const s = life(); add(s, 'count'); s.dirty.loose = 5000; const c = s.clean; B.bunkMonday(s); assert.equal(s.dirty.loose, 3500); assert.equal(s.clean, c + 1275); });
test('the badge clears the crooked rooms out, and its units need their own', () => {
  const s = life(); for (const k of ['lab', 'office']) add(s, k); add(s, 'guard'); L.startOp(s, 'weed'); Bu.join(s); assert.ok(!room(s, 'lab') && !room(s, 'office') && room(s, 'guard') && room(s, 'vault')); s.bureau.xp = 1e4; s.bureau.budget = 1e6; assert.match(Bu.noUnit(s, 'street'), /ready room/); const cash = s.clean, b = s.bureau.budget; add(s, 'ready'); assert.ok(s.bureau.budget < b && s.clean === cash); Bu.fund(s, 'street'); assert.ok(s.bureau.units.street); assert.throws(() => B.remove(s, room(s, 'ready').id)); Bu.resign(s); assert.ok(!room(s, 'ready'));
});
test('a life from before the bunker wakes up with a room for everything it runs, however much that is', () => {
  for (const ch of [1, 3, 6]) { const s = life(4, { clean: 1e12 }); s.bunk = null; s.city = null; while (s.saga.ch < ch) A.nextChapter(s, A.roads(s)[0][0]); s.ops = { drug: { tier: 'weed' }, gun: { tier: 'guns' } }; Object.assign(s.trade, { size: 3, grade: 3, auto: 3, run: 3, wall: 3, guard: 3, eyes: 2 }); for (const k of Object.keys(R.RACKETS)) if (ch > 1 || !['docks', 'planes', 'arms'].includes(k)) s.rackets[k] = { level: 1, push: 'steady' }; B.settle(s); for (const k of B.wanted(s)) assert.ok(room(s, k), `${ch}: ${k}`); const u = B.supply(s); for (const k of ['power', 'air', 'crew']) assert.ok(u[k].used <= u[k].got, `${ch} ${k} ${u[k].used}/${u[k].got}`); assert.ok(B.route(s).length > 1); const n = s.bunk.rooms.length; B.settle(s); assert.equal(s.bunk.rooms.length, n); assert.equal(Cy.total(s), 3 * (ch - 1)); L.upgrade(JSON.parse(JSON.stringify(s))); }
});
test('you dig when you can pay, and what you have done makes it cheaper', () => {
  const s = life(5, { clean: 1e5 }), full = S.digPrice(s); assert.equal(full, 50000); Cy.invest(s, 'road'); assert.throws(() => Cy.invest(s, 'road')); s.saga.done.push('senior', 'trust'); assert.equal(S.digPrice(s), 35000); s.people.sam.trust = 90; const day = s.day, age = S.ageOf(s); s.clean = 100; assert.throws(() => S.digDown(s), /need/); s.clean = 1e5; S.digDown(s, 'tycoon');
  assert.equal(s.saga.ch, 2); assert.equal(s.saga.path, 'tycoon'); assert.equal(s.day, day); assert.equal(S.ageOf(s), age); assert.ok(!s.people.sam.gone); assert.equal(B.depth(s), 8); assert.equal(Cy.left(s), 3); assert.equal(Cy.levelOf(s, 'road'), 1); assert.equal(s.saga.knock, null); s.clean = 1e9; const lim = S.quarter(s).max; S.raiseTop(s, 'grand'); assert.ok(S.quarter(s).max > lim); assert.throws(() => S.raiseTop(s, 'good')); S.digDown(s); assert.equal(s.saga.spec, S.turns(s)[0]); assert.equal(s.saga.hq, 'good');
});
test('a life that was waiting at the door wakes up without one', () => { const s = life(5); s.saga.knock = { day: 1, path: null, test: null }; s.saga.queue = ['truth', 'knock']; L.upgrade(s); B.settle(s); assert.equal(s.saga.knock, null); assert.deepEqual(s.saga.queue, []); for (let i = 0; i < 20; i++) { S.scene(s) && S.answerScene(s, 0); S.sagaMorning(s); } assert.equal(s.saga.knock, null); const o = life(6); delete o.bunk.halls; delete o.bunk.bricks; o.bunk.w = 12; B.settle(o); assert.equal(o.bunk.w, B.MINW); assert.equal(o.bunk.gift, 30); assert.equal(U.raidChance(o), 0); });
test('every layer can be dug to, on every path and both sides of the law', () => { for (let seed = 0; seed < 9; seed++) { const s = life(seed + 3); while (s.saga.ch < 6) { const r = A.roads(s); assert.match(A.nextChapter(s, r[seed % r.length][0]), /DOWN TO/); let n = 0; while (S.scene(s) && n++ < 9) S.answerScene(s, 0); } assert.equal(B.depth(s), 24); assert.ok(room(s, 'vault') && s.saga.table); } });
