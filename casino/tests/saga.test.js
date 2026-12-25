import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import * as K from '../engine/casino.js';
import * as Pr from '../engine/prison.js';
import * as Lw from '../engine/law.js';
import * as Kn from '../engine/kin.js';
import { MEMORIES } from '../engine/memories.js';

const who = { name: 'Vince', build: 'lean', skin: '#d9a47c', hair: 'crop', hairColor: '#33211a', extra: 'none', top: '#23282c' };
const life = (seed = 5) => { const s = S.begin(L.newLife(seed, { ...who })); S.answerScene(s, 0); s.roll ||= 4; return s; };
const knock = (s) => { s.saga.head = 3; S.check(s); s.saga.head = 0; S.answerScene(s, 0); return s; };
const pack = (s, path = 'kingpin') => { knock(s); s.saga.knock.path = path; assert.ok(S.testJob(s, .9)); S.pickHouse(s, 'modest'); S.bring(s, 'sam'); S.bring(s, 'okafor'); s.done.job = true; return s; };
const dream = (s) => { while (S.memory(s)) S.answerMemory(s, 0); return S.land(s); };

test('the calendar: two weeks a season, eight weeks a year, from 21', () => {
  assert.deepEqual([1, 14, 15, 29, 43, 57].map((d) => S.SEASONS[S.seasonAt(d)].name), ['Spring', 'Spring', 'Summer', 'Fall', 'Winter', 'Spring']);
  assert.deepEqual([1, 56, 57, 449].map(S.ageAt), [21, 21, 22, 29]);
});
test('a life without chapters has none of this', () => { const s = L.newLife(3, who); assert.equal(s.saga, null); assert.equal(S.seasonMods(s), null); assert.equal(S.homeOf(s, 2).down, 80000); S.sagaMonday(s); S.sagaMorning(s); assert.equal(S.lived(s), 1); });
test('three goals of five bring the knock, and money can stand in for one', () => {
  const s = life(); s.career.rank = 2; S.check(s); assert.deepEqual(s.saga.done, ['senior']); assert.equal(s.saga.knock, null);
  s.people.sam.trust = 100; S.check(s); s.clean = 30000; S.skipGoal(s, 'heist'); assert.equal(s.clean, 5000); assert.ok(s.saga.knock); assert.equal(S.scene(s).title, 'A knock at the door');
  assert.throws(() => S.skipGoal(s, 'fights'), /Once/); assert.throws(() => L.sleep(s));
});
test('wait two seasons and Crane takes it, with a warning halfway', () => {
  const s = knock(life()), k = s.saga.knock; s.day = k.day + 14; S.sagaMorning(s); assert.deepEqual(s.saga.queue, ['warn']); S.answerScene(s, 0);
  const p = S.housePrice(s, 'good'); s.day = k.day + 28; S.sagaMorning(s); assert.deepEqual(s.saga.queue, ['late']); S.answerScene(s, 0); assert.equal(s.saga.rival, 2); assert.ok(S.housePrice(s, 'good') > p); s.day += 28; S.sagaMorning(s); assert.equal(s.saga.queue.length, 0);
});
test('short of the house, he lends it and owns you until it is paid', () => {
  const s = pack(life()); s.clean = 2000; S.leave(s); assert.equal(s.saga.owe.amount, 12000); dream(s); s.clean = 20000; const o = s.saga.owe.amount; S.sagaMonday(s); assert.ok(s.clean <= 20000 - o * .04 + 1); S.payOwe(s, 1e9); assert.equal(s.saga.owe, null);
});
test('the jump: years, memories, one lie, and the path running when you wake', () => {
  for (const path of Object.keys(S.PATHS)) for (let seed = 1; seed < 9; seed++) {
    const s = pack(life(seed), path); s.clean = 60000; S.setPlan(s, Object.keys(S.PLANS)[seed % 4]); S.setStake(s, S.STAKES[seed % 4]); S.leave(s); const n = s.saga.jump.list.length; assert.ok(n >= 3 && n <= 5, `${n} memories`); assert.ok(S.memory(s)); assert.throws(() => S.land(s)); assert.throws(() => L.sleep(s));
    let plays = 0, lies = 0; while (S.memory(s)) { const m = S.memory(s); assert.ok(!/[{}]|undefined/.test(m.text + m.c.flat().join('')), m.text); plays += !!m.play; lies += m.src === 'lie'; S.answerMemory(s, seed % m.c.length); } assert.ok(plays >= 1 && plays <= 2 && lies === 1);
    S.land(s); assert.equal(s.saga.ch, 2); assert.equal(s.home, 2); assert.equal(L.weekday(s), 0); assert.ok(S.ageOf(s) >= 28 && S.ageOf(s) <= 31, `age ${S.ageOf(s)}`); assert.ok(s.clean > 50000 * .6, `kept ${s.clean}`); assert.ok(S.lived(s) < 5); assert.equal(S.goals(s).length, 5); assert.ok(S.goals(s).every((g) => Number.isFinite(g.have)));
    assert.ok(Number.isFinite(L.netWorth(s))); while (S.scene(s)) S.answerScene(s, 0); JSON.parse(JSON.stringify(s));
  }
});
test('who you leave is gone, and can be won back once', () => { const s = pack(life()); S.leave(s); dream(s); assert.ok(s.people.rosa.gone && !s.people.sam.gone); s.done.job = true; for (const k of Object.keys(s.skill)) s.skill[k] = 9; let ok; const r = s.saga.behind.length; ok = S.winBack(s, 'rosa'); assert.equal(s.saga.behind.length, r - (ok ? 1 : 0)); s.evening = false; s.hours = 0; assert.throws(() => S.winBack(s, 'rosa')); });
test('the card game: win and the house is half, lose and a favor is owed', () => { let w = 0, l = 0; for (let i = 0; i < 40; i++) { const s = knock(life(i + 1)); const p = S.housePrice(s, 'good'); if (S.cardGame(s, 'house')) { w++; assert.equal(S.housePrice(s, 'good'), p / 2); } else { l++; assert.equal(s.saga.favor, 1); } assert.throws(() => S.cardGame(s, 'house')); } assert.ok(w > 8 && l > 8); });
test('betrayal costs the person and makes an enemy', () => { const s = knock(life()); S.choosePath(s, S.fits(s)[0]); S.testSell(s, 'sam'); assert.ok(s.people.sam.gone); assert.equal(s.saga.rival, 1); assert.ok(!S.canCome(s).includes('sam')); });
test('contracts: planning lowers the risk, an alibi keeps the names apart, and too close is life', () => {
  const s = pack(life()); S.leave(s); dream(s); s.done = { job: true, drug: true }; s.saga.queue = []; S.takeContract(s, S.board(s)[0].id); const r = S.hitRisk(s), g = S.linkGain(s);
  for (const k of ['watch', 'way', 'cover']) { S.prepare(s, k); assert.throws(() => S.prepare(s, 'cover')); s.day++; s.evening = false; s.hours = 0; s.done = { job: true, drug: true }; } assert.ok(S.hitRisk(s) < r && S.linkGain(s) < g);
  s.rng = 3; s.saga.link = 99; let out = S.doContract(s, 1); if (!out.life) { assert.ok(out.got > 0); assert.deepEqual(s.saga.queue, ['exposed']); S.answerScene(s, 0); assert.ok(s.charge); }
});
test('letting them go counts, pays nothing and annoys Crane', () => { const s = pack(life()); S.leave(s); dream(s); s.saga.queue = []; const d = L.dirtyTotal(s), r = s.saga.rival; s.done = { job: true, drug: true }; S.takeContract(s, S.board(s)[0].id); S.prepare(s, 'watch'); s.day++; s.evening = false; s.hours = 0; S.spare(s); assert.equal(s.saga.closed, 1); assert.equal(L.dirtyTotal(s), d); assert.equal(s.saga.rival, r + 1); });
test('chapter two ends with a specialty and the truth', () => { const s = pack(life()); S.leave(s); dream(s); s.saga.queue = []; s.saga.head = 3; S.check(s); S.answerScene(s, 0); S.chooseSpec(s, 'hitman'); S.testFavor(s); s.done = { job: true, drug: true }; S.leave(s); assert.deepEqual(s.saga.queue, ['truth', 'end']); assert.match(S.scene(s).text, /Sam|You/); S.answerScene(s, 0); S.answerScene(s, 0); assert.ok(s.saga.ended); s.day += 1; S.sagaMorning(s); assert.equal(s.saga.queue.length, 0); s.day += 9; S.sagaMorning(s); assert.deepEqual(s.saga.queue, ['favor']); });
test('a day inside is a season: ten years is forty days, and you come out older', () => {
  const s = life(); s.clean = 5000; s.record = 3; Lw.book(s, 'Testing', 10); s.rng = 11; Pr.jail(s, { name: 'Testing' }, 10); s.charge = null; const a = S.ageOf(s); let n = 0; while (s.jail && n < 60) { s.jail.good = 40; Pr.lightsOut(s); n++; } assert.equal(n, 40); assert.equal(S.ageOf(s) - a, 10); assert.ok(S.lived(s) <= 2);
  const p = L.newLife(5, who); Pr.jail(p, { name: 'Testing' }, 1); const d = p.day; Pr.lightsOut(p); assert.equal(p.day, d + 7);
});
test('live the week works the shifts and stops for the bills', () => { let ran = 0; for (let i = 1; i < 12; i++) { const s = life(i); s.clean = 4000; const n = S.liveWeek(s); ran += n; assert.ok(L.billsNight(s) || S.waiting(s) || L.weekday(s) === 0 || n >= 0); assert.ok(s.stats.shifts <= 5); } assert.ok(ran > 25, `${ran}`); });
test('roulette takes twelve numbers at most in chapters, and any in the open game', () => { const bets = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`n${i}`, 1])), s = life(); s.clean = 1000; K.enter(s); assert.throws(() => K.roulette(s, bets), /12 numbers/); delete bets.n0; K.roulette(s, bets); const p = L.newLife(5, who); p.clean = 1000; K.enter(p); bets.n0 = 1; K.roulette(p, bets); });
test('children age in years on this calendar', () => { const s = life(); s.kid = { name: 'Micah', born: s.day, look: {} }; assert.equal(Kn.stage(s, s.kid), 0); s.day += 56 * 6; assert.equal(Kn.STAGES[Kn.stage(s, s.kid)][1], 'Child'); s.day += 56 * 9; assert.equal(Kn.STAGES[Kn.stage(s, s.kid)][1], 'Teenager'); });
test('memories never offer a lone choice or an unknown effect', () => { const ok = new Set(['cash', 'dollars', 'mood', 'stress', 'skill', 'trust', 'trustA', 'trustB', 'heat', 'fans', 'box', 'wed', 'grudge', 'left']); for (const [k, m] of Object.entries(MEMORIES)) { if (m.c) assert.ok(m.c.length > 1, k); for (const e of m.c ? m.c.map((c) => c[2]) : [m.eff]) for (const q of Object.keys(e)) assert.ok(ok.has(q), `${k} ${q}`); } });
test('an heir starts their own chapter one, in the Flats', async () => { const D = await import('../engine/fate.js'), s = pack(life()); S.leave(s); dream(s); s.kid = { name: 'Micah', born: 1, look: { ...who } }; s.over = 'stress'; const n = S.begin(D.inherit(s, 9, { ...who, name: 'Micah' })); assert.equal(n.saga.ch, 1); assert.equal(n.home, 0); assert.equal(S.ageOf(n), 21); assert.deepEqual(n.saga.queue, ['open']); S.answerScene(n, 0); assert.ok(Number.isFinite(L.netWorth(n))); });
