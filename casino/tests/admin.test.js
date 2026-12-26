import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import * as A from '../engine/admin.js';
import { caught, stressNight } from '../engine/fate.js';

const who = { name: 'Test', skin: '#c08a5e', hair: 'short', hairColor: '#222', build: 'average', top: '#444', extra: 'none' };
const life = () => { const s = S.begin(L.newLife(5, { ...who })); s.saga.queue = []; s.clean = 5000; s.clock = 700; return s; };

test('the code is four digits and every command runs on a fresh life', () => {
  assert.match(A.CODE, /^\d{4}$/); for (const id in A.CHEATS) { const s = life(); assert.ok(A.run(s, id).length > 3, id); assert.ok(Number.isFinite(L.netWorth(s)), id); JSON.parse(JSON.stringify(s)); }
  const s = life(); for (const id in A.CHEATS) A.run(s, id); assert.equal(s.saga.knock?.day, s.day); assert.ok(s.market && s.apps.length > 5);
});
test('the switches do what they say, and switch off again', () => {
  const s = life(); A.run(s, 'safe'); assert.equal(L.bustOf(s), 0); caught(s, 'Test', 5); assert.equal(s.charge ?? null, null); assert.equal(s.record, 0); A.run(s, 'safe'); assert.ok(L.bustOf(s) > 0); caught(s, 'Test', 5); assert.ok(s.charge);
  A.run(s, 'god'); s.stress = 100; s.mood = 0; stressNight(s); assert.ok(!s.over); A.run(s, 'god'); s.stress = 100; stressNight(s); assert.equal(s.over, 'stress');
});
test('typed cash is a number or nothing', () => { const s = life(); A.setCash(s, 1234.5); assert.equal(s.clean, 1234.5); A.setCash(s, NaN); A.setCash(s, -5); assert.equal(s.clean, 1234.5); });
test('skipping walks through every chapter with your money and your favorite', () => {
  const s = life(); let road = 'kingpin'; s.folk.met.t03 = { bond: 70, day: 0, num: true, n: 1 }; s.folk.fav = 't03';
  while (A.canJump(s)) { const ch = s.saga.ch; assert.equal(A.nextChapter(s, road), `CHAPTER ${ch + 1}`); assert.equal(s.clean, 5000); assert.equal(s.saga.jump, null); road = A.roads(s)[0][0]; }
  assert.equal(s.saga.ch, 6); assert.equal(s.folk.team[0].id, 't03'); assert.equal(A.canJump(s), false); assert.equal(A.nextChapter(life(), 'nope'), 'NO SUCH ROAD');
});
