import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as A from '../engine/apps.js';
import * as S from '../engine/saga.js';
import * as K from '../engine/casino.js';
import * as Pr from '../engine/prison.js';
import * as Lw from '../engine/law.js';
import * as Kn from '../engine/kin.js';
import { MEMORIES } from '../engine/memories.js';

const who = { name: 'Vince', build: 'lean', skin: '#d9a47c', hair: 'crop', hairColor: '#33211a', extra: 'none', top: '#23282c' };
const life = (seed = 5) => { const s = S.begin(L.newLife(seed, { ...who })); S.answerScene(s, 0); s.roll ||= 4; return s; };
const knock = (s) => { s.saga.head = 3; S.check(s); s.saga.head = 0; S.answerScene(s, 0); return s; };
const pack = (s, path = 'kingpin') => { knock(s); s.saga.knock.path = path; assert.ok(S.testJob(s, .9)); S.pickHq(s, 'modest'); S.bring(s, 'sam'); S.bring(s, 'okafor'); s.done.job = true; return s; };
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
test('the offer waits for as long as you like, and old saves lose their deadline', () => {
  const s = knock(life()), p = S.hqPrice(s, 'good'); s.day += 200; S.sagaMorning(s); assert.deepEqual(s.saga.queue, []); { const r = structuredClone(s); r.saga.queue = ['knock']; S.answerScene(r, 1); assert.equal(r.saga.rival, 2); assert.ok(r.saga.knock); } assert.equal(s.saga.rival, 0); assert.equal(S.hqPrice(s, 'good'), p);
});
test('a racket counts once it has grown, not once it has aged', () => { const s = life(); s.rackets = { chop: { level: 1, push: 'steady', since: -99 } }; const at = () => S.goals(s).find((g) => g.id === 'racket').have; assert.equal(at(), 1); s.rackets.chop.level = 2; assert.equal(at(), 2); });
test('short of the house, he lends it and owns you until it is paid', () => {
  const s = pack(life()); s.clean = 2000; S.leave(s); assert.equal(s.saga.owe.amount, 12000); dream(s); s.clean = 20000; const o = s.saga.owe.amount; S.sagaMonday(s); assert.ok(s.clean <= 20000 - o * .04 + 1); S.payOwe(s, 1e9); assert.equal(s.saga.owe, null);
});
test('the jump: years, memories, one lie, and the path running when you wake', () => {
  for (const path of Object.keys(S.PATHS)) for (let seed = 1; seed < 9; seed++) {
    const s = pack(life(seed), path); s.clean = 60000; S.setPlan(s, Object.keys(S.PLANS)[seed % 4]); S.setStake(s, S.STAKES[seed % 4]); S.leave(s); const n = s.saga.jump.list.length; assert.ok(n >= 3 && n <= 5, `${n} memories`); assert.ok(S.memory(s)); assert.throws(() => S.land(s)); assert.throws(() => L.sleep(s));
    let plays = 0, lies = 0; while (S.memory(s)) { const m = S.memory(s); assert.ok(!/[{}]|undefined/.test(m.text + m.c.flat().join('')), m.text); plays += !!m.play; lies += m.src === 'lie'; S.answerMemory(s, seed % m.c.length); } assert.ok(plays >= 1 && plays <= 2 && lies === 1);
    S.land(s); assert.equal(s.saga.ch, 2); assert.equal(s.home, 0); assert.equal(S.quarter(s).area, 'New Flats'); assert.equal(L.weekday(s), 0); assert.ok(S.ageOf(s) >= 28 && S.ageOf(s) <= 31, `age ${S.ageOf(s)}`); assert.ok(s.clean > 50000 * .6, `kept ${s.clean}`); assert.ok(S.lived(s) < 5); assert.equal(S.goals(s).length, 5); assert.ok(S.goals(s).every((g) => Number.isFinite(g.have)));
    assert.ok(Number.isFinite(L.netWorth(s))); while (S.scene(s)) S.answerScene(s, 0); JSON.parse(JSON.stringify(s));
  }
});
test('who you leave is gone, and can be won back once', () => { const s = pack(life()); S.leave(s); dream(s); assert.ok(s.people.rosa.gone && !s.people.sam.gone); s.done.job = true; for (const k of Object.keys(s.skill)) s.skill[k] = 9; let ok; const r = s.saga.behind.length; ok = S.winBack(s, 'rosa'); assert.equal(s.saga.behind.length, r - (ok ? 1 : 0)); s.evening = false; s.hours = 0; assert.throws(() => S.winBack(s, 'rosa')); });
test('the card game: win and the house is half, lose and a favor is owed', () => { let w = 0, l = 0; for (let i = 0; i < 40; i++) { const s = knock(life(i + 1)); const p = S.hqPrice(s, 'good'); if (S.cardGame(s, 'hq')) { w++; assert.equal(S.hqPrice(s, 'good'), p / 2); } else { l++; assert.equal(s.saga.favor, 1); } assert.throws(() => S.cardGame(s, 'hq')); } assert.ok(w > 8 && l > 8); });
test('betrayal costs the person and makes an enemy', () => { const s = knock(life()); S.choosePath(s, S.fits(s)[0]); S.testSell(s, 'sam'); assert.ok(s.people.sam.gone); assert.equal(s.saga.rival, 1); assert.ok(!S.canCome(s).includes('sam')); });
test('contracts: planning lowers the risk, an alibi keeps the names apart, and too close is life', () => {
  const s = pack(life()); S.leave(s); dream(s); s.done = { job: true, drug: true }; s.saga.queue = []; S.takeContract(s, S.board(s)[0].id); const r = S.hitRisk(s), g = S.linkGain(s);
  for (const k of ['watch', 'way', 'cover']) { S.prepare(s, k); assert.throws(() => S.prepare(s, k), /Done/); s.day++; s.evening = false; s.hours = 0; s.done = { job: true, drug: true }; } assert.ok(S.hitRisk(s) < r && S.linkGain(s) < g);
  s.rng = 3; s.saga.link = 99; let out = S.doContract(s, 1); if (!out.life) { assert.ok(out.got > 0); assert.deepEqual(s.saga.queue, ['exposed']); S.answerScene(s, 0); assert.ok(s.charge); }
});
test('letting them go counts, pays nothing and annoys Crane', () => { const s = pack(life()); S.leave(s); dream(s); s.saga.queue = []; const d = L.dirtyTotal(s), r = s.saga.rival; s.done = { job: true, drug: true }; S.takeContract(s, S.board(s)[0].id); S.prepare(s, 'watch'); s.day++; s.evening = false; s.hours = 0; S.spare(s); assert.equal(s.saga.closed, 1); assert.equal(L.dirtyTotal(s), d); assert.equal(s.saga.rival, r + 1); });
test('chapter two asks for a specialty, a test and a building, then carries on in the same city', () => {
  const s = pack(life()); S.leave(s); dream(s); s.saga.queue = []; s.saga.head = 3; S.check(s); s.saga.head = 0; S.answerScene(s, 0); S.chooseSpec(s, 'hitman'); S.testFavor(s); S.pickHq(s, 'modest'); for (const k of S.canCome(s).slice(0, 2)) if (!s.saga.with.includes(k)) S.bring(s, k); s.done = { job: true, drug: true }; S.leave(s); dream(s);
  assert.equal(s.saga.ch, 3); assert.equal(s.saga.stage, 1); assert.equal(S.quarter(s).area, 'Flats City'); assert.ok(S.ageOf(s) >= 35);
});
test('a day inside is a season: ten years is forty days, and you come out older', () => {
  const s = life(); s.clean = 5000; s.record = 3; Lw.book(s, 'Testing', 10); s.rng = 11; Pr.jail(s, { name: 'Testing' }, 10); s.charge = null; const a = S.ageOf(s); let n = 0; while (s.jail && n < 60) { s.jail.good = 40; Pr.lightsOut(s); n++; } assert.equal(n, 40); assert.equal(S.ageOf(s) - a, 10); assert.ok(S.lived(s) <= 2);
  const p = L.newLife(5, who); Pr.jail(p, { name: 'Testing' }, 1); const d = p.day; Pr.lightsOut(p); assert.equal(p.day, d + 7);
});
test('roulette takes twelve numbers at most in chapters, and any in the open game', () => { const bets = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`n${i}`, 1])), s = life(); s.clean = 1000; K.enter(s); assert.throws(() => K.roulette(s, bets), /12 numbers/); delete bets.n0; K.roulette(s, bets); const p = L.newLife(5, who); p.clean = 1000; K.enter(p); bets.n0 = 1; K.roulette(p, bets); });
test('children age in years on this calendar', () => { const s = life(); s.kid = { name: 'Micah', born: s.day, look: {} }; assert.equal(Kn.stage(s, s.kid), 0); s.day += 56 * 6; assert.equal(Kn.STAGES[Kn.stage(s, s.kid)][1], 'Child'); s.day += 56 * 9; assert.equal(Kn.STAGES[Kn.stage(s, s.kid)][1], 'Teenager'); });
test('memories never offer a lone choice or an unknown effect', () => { const ok = new Set(['cash', 'dollars', 'mood', 'stress', 'skill', 'trust', 'trustA', 'trustB', 'heat', 'fans', 'box', 'wed', 'grudge', 'left']); for (const [k, m] of Object.entries(MEMORIES)) { if (m.c) assert.ok(m.c.length > 1, k); for (const e of m.c ? m.c.map((c) => c[2]) : [m.eff]) for (const q of Object.keys(e)) assert.ok(ok.has(q), `${k} ${q}`); } });
test('an heir starts their own chapter one, in the Flats', async () => { const D = await import('../engine/fate.js'), s = pack(life()); S.leave(s); dream(s); s.kid = { name: 'Micah', born: 1, look: { ...who } }; s.over = 'stress'; const n = S.begin(D.inherit(s, 9, { ...who, name: 'Micah' })); assert.equal(n.saga.ch, 1); assert.equal(n.home, 0); assert.equal(S.ageOf(n), 21); assert.deepEqual(n.saga.queue, ['open']); S.answerScene(n, 0); assert.ok(Number.isFinite(L.netWorth(n))); });

// ---- all six chapters
const { PATHS } = await import('../engine/paths.js'), O = await import('../engine/ops.js'), T = await import('../engine/table.js');
/** Walks one life to chapter `to` along a path and a specialty, without the waiting. */
const climb = (path, spec, to = 6, seed = 5) => {
  const s = life(seed);
  while (s.saga.ch < to) {
    const q = s.saga; q.queue = []; q.head = 3; S.check(s); q.head = 0; while (S.scene(s)) S.answerScene(s, 0); s.clean = 1e10; s.jail = s.charge = s.alert = s.tale = s.event = s.offer = s.matter = s.meet = null;
    if (q.ch === 1) S.choosePath(s, path); else S.chooseSpec(s, spec); assert.ok(S.testJob(s, .9)); S.pickHq(s, 'good'); q.with = []; for (const k of S.canCome(s).slice(0, 2)) S.bring(s, k); s.done = { job: true, drug: true, gun: true }; assert.equal(S.notReady(s), ''); S.leave(s); dream(s);
  } s.saga.queue = []; return s;
};
test('every path and all 27 specialties reach the Table with work, words and buildings of their own', () => {
  const all = Object.entries(PATHS); assert.equal(all.length, 9); assert.equal(all.flatMap(([, p]) => Object.keys(p.specs)).length, 27);
  for (const [path, p] of all) for (const spec of Object.keys(p.specs)) for (const ch of [3, 4, 5]) {
    const s = climb(path, spec, ch); assert.equal(O.stageOf(s), ch - 2); const w = O.board(s); assert.ok(w.length >= 3, `${spec} ${ch}`); assert.ok(w.every((x) => x.name && x.pay > 0 && !/undefined/.test(JSON.stringify(x)))); assert.ok(S.hqName(s)); assert.equal(S.goals(s).length, 5);
  }
});
test('five jumps make you about 67, and the story remembers each one', () => { for (const seed of [1, 2, 3, 4]) { const s = climb('kingpin', 'hitman', 6, seed); assert.ok(S.ageOf(s) >= 60 && S.ageOf(s) <= 70, `${S.ageOf(s)}`); assert.equal(s.saga.story.length, 5); assert.ok(s.saga.table); assert.equal(JSON.stringify(s), JSON.stringify(JSON.parse(JSON.stringify(s)))); } });
test('a job takes planning, and every way of doing it settles it', () => {
  const fresh = () => { const s = climb('kingpin', 'arms', 5); s.done = { job: true, drug: true, gun: true }; O.take(s, O.board(s)[0].id); O.prepare(s, 'watch'); s.day++; s.evening = false; s.hours = 0; s.done = { job: true, drug: true, gun: true }; return s; };
  for (const f of [(s) => O.doSelf(s, 1), (s) => O.doBuy(s), (s) => O.doDirt(s, 0)]) { const s = fresh(); s.saga.dirt = [{ on: 'The old mill', t: 'Empty.', ch: 3 }]; const r = f(s); assert.equal(typeof r.ok, 'boolean'); if (r.ok) { assert.ok(r.got > 0); assert.equal(s.saga.op.job, null); assert.ok(s.saga.dirt.length); } }
  const s = fresh(), m = O.hopefuls(s)[0]; O.hire(s, m.id); const d = O.send(s, m.id); assert.ok(d > 0); assert.throws(() => O.send(s, m.id));
});
test('switching specialty costs money, and a whole new path is once a life and starts again', () => {
  const s = climb('kingpin', 'arms', 3); s.saga.head = 3; S.check(s); s.saga.head = 0; while (S.scene(s)) S.answerScene(s, 0); S.chooseSpec(s, 'arms'); assert.equal(S.turnCost(s), 0); S.chooseSpec(s, 'drugs'); const c = S.turnCost(s); assert.ok(c > 0); S.chooseSpec(s, 'raider'); assert.ok(S.turnCost(s) > c);
  s.clean = 1e10; S.testFavor(s); S.pickHq(s, 'modest'); s.saga.with = S.canCome(s).slice(0, 2); s.done = { job: true, drug: true, gun: true }; S.leave(s); dream(s); assert.equal(s.saga.path, 'tycoon'); assert.equal(s.saga.stage, 1); assert.equal(s.saga.ch, 4);
});
test('the Table: neighbors first, and nine countries with four beside you wins it', () => {
  const s = climb('tycoon', 'raider'), t = s.saga.table; s.done = { job: true }; assert.throws(() => T.workLand(s, Object.keys(t.lands).find((x) => !T.canReach(s, x)), 1), /neighbor/);
  for (const x of Object.values(t.seats).slice(0, 4)) x.feel = 80; for (let n = 0; !t.won && n < 90; n++) { t.acts = 3; t.did = {}; T.workLand(s, Object.keys(t.lands).find((x) => !T.noWork(s, x)), 1); } assert.equal(t.won, 'crown'); assert.equal(S.scene(s).title, 'The map is yours'); S.answerScene(s, 1); assert.equal(s.over, 'throne');
});
test('the Table: take all six off it, give up early, or run out of health', () => {
  let s = climb('cop', 'ghost'), t = s.saga.table; for (const id of Object.keys(t.seats)) { t.acts = 3; s.saga.dirt = [1, 2, 3].map(() => ({ on: 'x', t: 'y', ch: 5 })); T.remove(s, id); } assert.equal(t.won, 'down'); S.answerScene(s, 0); assert.equal(s.over, 'free');
  s = climb('cop', 'ghost'); T.handOver(s); assert.equal(s.over, 'passed'); s = climb('cop', 'ghost'); s.saga.table.health = 1; T.tableMonday(s); assert.equal(s.over, 'chair');
  for (const over of ['throne', 'free', 'passed', 'chair', 'stress']) { const z = climb('thief', 'art'); z.over = over; const e = T.epilogue(z); assert.ok(e.length >= 8); for (const x of e) assert.ok(x.title && x.text && !/undefined|[{}]/.test(x.text), x.text); }
});
test('an heir finds the fortune in trust, and each chapter opens some of it', async () => {
  const D = await import('../engine/fate.js'), s = climb('kingpin', 'drugs'); s.kid = { name: 'Micah', born: 1, look: { ...who } }; T.handOver(s); const n = S.begin(D.inherit(s, 9, { ...who, name: 'Micah' })); assert.equal(n.saga.ch, 1); assert.equal(n.clean, 25000); assert.ok(n.saga.trust > 1e6); assert.equal(n.home, 0);
});
test('chapter lives from before the headquarters open and carry on', () => {
  for (const ch of [1, 2]) for (const ended of [false, true]) { const s = ch === 1 ? life() : climb('kingpin', 'arms', 2), q = s.saga; for (const k of ['op', 'crew', 'others', 'dirt', 'table', 'story', 'hq', 'pick', 'stage']) delete q[k]; q.house = 'good'; if (ch === 2) { s.home = 2; q.ended = ended; q.spec = ended ? 'hitman' : null; } const o = L.upgrade(JSON.parse(JSON.stringify(s))); S.upgradeSaga(o); assert.ok(o.saga.op && o.saga.others); while (S.scene(o)) S.answerScene(o, 0); assert.ok(Number.isFinite(L.netWorth(o))); if (ch === 2) assert.equal(o.saga.hq, 'good'); }
});

test('crime waits for Monday, wages for Friday, and a bust reaches what you are owed', () => {
  const s = life(3); Object.assign(s, { quit: true, day: 7, evening: true, clean: 50000 }); L.payBills(s); L.owe(s, 'loose', 900); L.owe(s, 'clean', 70); const d = L.dirtyTotal(s); assert.equal(L.owedDirty(s), 900);
  s.log = []; L.sleep(s); assert.equal(L.owedDirty(s), 0); assert.equal(s.pot.clean, 0); assert.ok(L.dirtyTotal(s) >= d + 900); assert.ok(s.log.some((l) => l.amount === 70));
  const q = life(4); L.owe(q, 'drug', 400); q.dirty.drug = 100; assert.equal(L.seize(q, 'drug'), 500); assert.equal(q.pot.drug + q.dirty.drug, 0);
});
test('apps come from their buildings, and older lives keep what they use', () => {
  const s = life(4); assert.ok(A.has(s, 'stocks'), 'no town, nothing to fetch'); s.clock = 420; s.apps = []; assert.equal(A.has(s, 'stocks'), false); assert.ok(A.has(s, 'pay'));
  assert.deepEqual(A.visit(s, 'bank'), ['Stocks']); assert.deepEqual(A.visit(s, 'bank'), []); assert.ok(A.has(s, 'stocks')); assert.deepEqual(A.visit(s, 'hq'), ['Business', 'Side jobs']); s.saga.ch = 2; s.apps = []; assert.deepEqual(A.visit(s, 'hq'), ['Business']); assert.deepEqual(A.visit(s, 'crime'), ['Side jobs']);
  delete s.apps; s.market = { price: {}, pos: {} }; assert.ok(A.already(s).includes('stocks'));
});
