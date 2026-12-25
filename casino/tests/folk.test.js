import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as F from '../engine/folk.js';
import * as K from '../engine/stash.js';
import * as S from '../engine/saga.js';
import { PLACES } from '../engine/abroad.js';
import { inherit } from '../engine/fate.js';

const who = { name: 'Test', skin: '#c08a5e', hair: 'short', hairColor: '#222', build: 'average', top: '#444', extra: 'none' };
const life = (o = {}) => { const s = S.begin(L.newLife(5, { ...who })); s.saga.queue = []; s.clean = 1e6; s.clock = 700; s.done = { job: true, drug: true, gun: true }; return Object.assign(s, o); };
const know = (s, id, bond = 60) => { s.folk.met[id] = { bond, day: 0, num: true, n: 1 }; return id; };
const all = Object.values(F.FOLK), home = (at) => all.filter((p) => p.at === at);

test('every town and every country has its own people', () => {
  for (const at of ['t0', 't1', 't2', 't3', 't4', 't5']) assert.equal(home(at).length, 5, at); for (const at of Object.keys(PLACES)) assert.equal(home(at).length, 4, at);
  assert.equal(new Set(all.map((p) => p.name)).size, all.length); for (const p of all) { assert.ok(F.TONES[p.tone] && F.JOBS[p.good] && p.says[1], p.name); if (p.buys) assert.ok(K.DEALS[p.buys], p.name); }
  for (let ch = 1; ch < 7; ch++) assert.ok(home('t' + (ch - 1)).some((p) => p.buys), 'a buyer in every chapter');
});
test('they stay put all week, and some of them travel', () => {
  const s = life(); let away = 0, n = 0, mine = 0; for (let w = 0; w < 40; w++) { s.day = 1 + w * 7; const a = all.map((p) => F.whereIs(s, p.id)); s.day += 6; assert.deepEqual(all.map((p) => F.whereIs(s, p.id)), a); a.forEach((x, i) => { n++; if (x !== all[i].at) { away++; if (x === 't0') mine++; } assert.ok(F.townOf(x), x); }); }
  assert.ok(away / n > .12 && away / n < .26); assert.ok(mine > 100); assert.ok(F.around(s).length < 20);
});
test('talking the right way gets a number, once a day', () => {
  const s = life(), id = F.around(s)[0], p = F.FOLK[id], bad = Object.keys(F.TONES).find((k) => k !== p.tone); const a = F.talk(s, id, p.tone); assert.ok(a.right && a.number); assert.ok(F.contacts(s).includes(id)); assert.throws(() => F.talk(s, id, p.tone));
  const o = F.around(s)[1], wrong = Object.keys(F.TONES).find((k) => k !== F.FOLK[o].tone); assert.equal(F.talk(s, o, wrong).number, false); assert.ok(bad); const far = all.find((q) => F.whereIs(s, q.id) !== 't0'); assert.throws(() => F.talk(s, far.id, 'k'));
});
test('a buyer you know pays more and is safer, once a day, and remembers it', () => {
  const s = life(); (s.ops.drug = { tier: 'cocaine', start: 1 }); s.stash.drug = 1e5; const id = know(s, 't0' + home('t0').findIndex((p) => p.name === 'Benny Shaw'));
  assert.deepEqual(F.buyers(s, 'regular'), [id]); assert.deepEqual(F.buyers(s, 'ship'), []); assert.ok(K.dealPays(s, 'drug', 'regular', null, id) > K.dealPays(s, 'drug', 'regular')); assert.ok(K.dealRisk(s, 'drug', 'regular', null, id) < K.dealRisk(s, 'drug', 'regular'));
  let r; for (let i = 0; i < 40 && r?.how !== 'sold'; i++) { s.folk.met[id].sold = 0; s.folk.met[id].bond = 60; s.jail = null; s.charge = null; r = K.sell(s, 'drug', 'regular', 1, id); } assert.equal(r.how, 'sold'); assert.ok(F.bond(s, id) > 60); assert.throws(() => K.sell(s, 'drug', 'regular', 1, id));
});
test('some of them are police, and enough trust turns them', () => {
  const p = all.find((q) => q.cop && q.at === 't0'), run = () => { const s = life(); (s.ops.drug = { tier: 'cocaine', start: 1 }); s.stash.drug = 1e6; know(s, p.id, 20); return s; };
  let hit = 0; for (let i = 0; i < 60; i++) { const s = run(); s.rng = i * 977 + 3; const r = K.sell(s, 'drug', 'bulk', 1, p.id); if (r.who) { hit++; assert.ok(s.folk.met[p.id].burnt); assert.deepEqual(F.buyers(s, 'bulk'), []); } } assert.ok(hit > 12 && hit < 48, String(hit));
  const s = run(); s.folk.met[p.id].bond = 45; let t; for (let d = 0; d < 700 && !t; d += 7) { s.day = 1 + d; if (F.whereIs(s, p.id) === 't0') t = F.talk(s, p.id, p.tone); } assert.ok(t.turned); assert.equal(F.sting(s, p.id), false);
});
test('one favorite a chapter, and they come with you for good', () => {
  const s = life(), a = know(s, 't00'), b = know(s, 't01'); F.setFav(s, a); F.setFav(s, b); assert.equal(s.folk.fav, b); F.promote(s); assert.equal(s.folk.team.length, 1); assert.equal(F.jobOf(s, b), F.FOLK[b].good); assert.equal(s.folk.fav, null); assert.throws(() => F.setFav(s, b));
  F.setFav(s, 'sam'); assert.ok(!S.canCome(s).includes('sam')); F.promote(s); assert.ok(!S.marks(s).includes('sam')); s.people.sam.gone = true; s.people.sam.trust = 3; F.keepFaith(s); assert.deepEqual([s.people.sam.gone, s.people.sam.trust], [false, 100]);
  F.setFav(s, a); s.folk.come = false; assert.equal(F.promote(s), null); assert.equal(s.folk.team.length, 2); s.saga.ch = 3; assert.equal(F.whereIs(s, b), 't2');
});
test('no two trustees share a job, and swapping is clean', () => {
  const s = life(); for (const id of all.slice(0, 8).map((p) => p.id)) { know(s, id); s.folk.fav = id; F.promote(s); } assert.equal(new Set(s.folk.team.map((t) => t.job)).size, 8); const [x, y] = s.folk.team, j = x.job; F.assign(s, y.id, j); assert.equal(y.job, j); assert.equal(new Set(s.folk.team.map((t) => t.job)).size, 8);
});
test('each trustee does what they say', () => {
  const s = life(), on = (job) => { s.folk.team = [{ id: 't00', job, ch: 1 }]; s.folk.met.t00 = { bond: 100, day: 0, num: true, n: 1 }; };
  on('books'); s.dirty.loose = 1000; const c = s.clean; F.folkMonday(s); assert.equal(s.dirty.loose, 750); assert.equal(s.clean, c + 225);
  on('rent'); L.buyProp(s, 'studio'); s.props[0].broken = true; F.folkMorning(s); assert.equal(s.props[0].broken, false);
  on('home'); s.day = 7; s.paidWeek = 0; if (L.billsNight(s)) { F.folkMorning(s); assert.equal(L.billsNight(s), false); }
  on('stock'); (s.ops.drug = { tier: 'cocaine', start: 1 }); s.stash.drug = 1e5; const hows = new Set(); for (let i = 0; i < 150; i++) { s.stash.drug = 1e5; hows.add(K.sell(s, 'drug', 'corner', 'own').how); } assert.ok(!hows.has('caught') && !hows.has('runner')); assert.equal(s.charge ?? null, null);
});
test('a child inherits the people, and old saves get theirs', () => {
  const s = life(); know(s, 't00'); s.folk.fav = 't00'; F.promote(s); s.over = 'age'; s.kid = { name: 'Kit', look: who, day: 0 }; const n = inherit(s, 9); assert.equal(n.folk.team.length, 1); assert.equal(F.bond(n, 't00'), 60);
  const o = life(); delete o.folk; L.upgrade(o); assert.deepEqual(o.folk.team, []);
});
