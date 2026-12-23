// Stories, people, work as a ladder, heists, rackets, laundering, the market, rentals and children.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as M from '../engine/self.js';
import * as P from '../engine/people.js';
import * as J from '../engine/career.js';
import * as H from '../engine/heist.js';
import * as S from '../engine/story.js';
import { TALES } from '../engine/tales.js';
import * as R from '../engine/racket.js';
import * as Mk from '../engine/market.js';
import * as Es from '../engine/estate.js';
import * as Kn from '../engine/kin.js';
import * as Z from '../engine/biz.js';
import * as E from '../engine/empire.js';
import * as D from '../engine/fate.js';
import * as F from '../engine/family.js';
import * as B from '../engine/trade.js';
import * as K from '../engine/casino.js';
import { botDay } from '../engine/bots.js';

const life = (over = {}) => Object.assign(L.newLife(7), { clean: 0, roll: 18, market: null, log: [], seen: [], hasty: true }, over);
const love = () => ({ name: 'Elena', sex: 'f', look: {}, since: 1, level: 1, floor: 0, bond: 60, married: true, said: -1 });
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) < tol, `${m}: ${a} vs ${b}`);

test('every background and trait helps one thing and hurts another', () => {
  for (const [k, a] of [...Object.entries(M.ARCH), ...Object.entries(M.TRAITS)]) { assert.ok(a.up && a.down, k); assert.ok(Object.keys(a.mod).length + Object.keys(a.add).length >= 2, k); }
  const s = life(); assert.equal(M.mod(s, 'wage'), 1); M.become(s, 'grinder', ['driven', 'nightowl']); near(M.mod(s, 'wage'), 1.15 * 1.12 * .92, 1e-9, 'wage'); assert.equal(L.hoursLeft(s), 4); assert.equal(s.skill.hands, 4); assert.throws(() => M.become(s, 'grinder', ['driven'])); assert.throws(() => M.become(s, 'grinder', ['driven', 'driven']));
});
test('a life goal is reached once, and leaves a trait and a steadier mood', () => {
  const s = life({ clean: 2e5 }); M.setAim(s, 'brother'); assert.throws(() => M.claimAim(s)); for (let i = 0; i < 3; i++) M.aimStep(s); assert.equal(s.clean, 1e5); const d = M.drift(s); M.claimAim(s, 'lucky'); assert.equal(M.drift(s), d - 1); assert.deepEqual(s.traits, ['lucky']); assert.throws(() => M.setAim(s, 'brother'));
  for (const k in M.AIMS) { const x = life(); M.setAim(x, k); const p = M.aimAt(x); assert.ok(p >= 0 && p < 1, k); }
});
test('every choice of every story can be made, and reads properly', () => {
  for (const [id, t] of Object.entries(TALES)) for (let i = 0; i < t.c.length; i++) for (let seed = 1; seed < 7; seed++) {
    const s = life({ rng: seed * 991, clean: 90000, day: 60, partner: love(), kid: { name: 'Micah', born: 1, look: {} }, dirty: { drug: 0, gun: 0, loose: 0 } });
    assert.ok(!/[{}]/.test(S.tell(s, t.text)), id); const o = S.choices(s, id); if (o[i].off) { assert.ok(/day|straight/.test(o[i].label) || t.c[i][1].off || t.c[i][1].need, id); continue; }
    const r = S.choose(s, id, i, !!t.street); assert.ok(r.text && !/[{}]|undefined|NaN/.test(r.text + s.log.map((l) => l.text)), `${id} ${i}: ${r.text}`); assert.ok(s.clean >= 0 && Number.isFinite(s.clean) && s.stress <= 95, id); for (const x of s.later) assert.ok(TALES[x.id]?.later, x.id);
  }
});
test('a broke player can always answer a story', () => { for (const id in TALES) { const s = life({ clean: 0, day: 60, partner: love(), kid: { name: 'Micah', born: 1, look: {} } }); assert.ok(S.choices(s, id).some((c) => !c.off), id); } });
test('stories fill most days, do not repeat too soon, and come back later', () => {
  const s = life({ hasty: false, day: 1 }); let n = 0, spots = 0; const last = {};
  for (let d = 0; d < 200; d++) { s.day++; s.event = null; S.taleMorning(s); if (s.spot) spots++; if (!s.tale) continue; n++; const id = s.tale; if (last[id] && !TALES[id].later) assert.ok(TALES[id].again && s.day - last[id] >= TALES[id].again, id); last[id] = s.day; const c = S.choices(s, id); S.choose(s, id, c.findIndex((x) => !x.off)); }
  assert.ok(n > 60 && n < 170, String(n)); assert.ok(spots > 110, String(spots)); assert.ok(Object.keys(last).some((k) => TALES[k].later));
});
test('people: a call builds trust, a favour spends it, and both are weekly', () => {
  const s = life({ day: 6 }); P.ring(s, 'okafor'); assert.equal(s.people.okafor.trust, 52); assert.throws(() => P.ring(s, 'okafor')); assert.throws(() => P.askFavour(s, 'okafor'), /trust/); s.people.okafor.trust = 80; s.stress = 50; P.askFavour(s, 'okafor'); assert.equal(s.stress, 35); assert.equal(s.people.okafor.trust, 62); assert.throws(() => P.askFavour(s, 'okafor'), /week/);
  const v = life({ day: 7, paidWeek: 1, ops: { drug: { tier: 'meth', start: -9 }, gun: null } }), p = L.bustChance(v, 'drug'); v.people.voss.trust = 90; P.askFavour(v, 'voss'); near(L.bustChance(v, 'drug'), p / 2, 1e-9, 'quiet week'); v.done = { drug: true }; L.sleep(v); assert.equal(v.shade, 0);
});
test('work: good shifts and a happy boss lead to promotions, and a furious one fires you', () => {
  const s = life(); s.career.marks = 9; assert.equal(J.canRise(s), false); s.people.boss.trust = 50; J.promote(s); assert.equal(J.rankOf(s).pay, 1.12); { const plain = life({ mood: s.mood }); near(L.work(s, .8), L.work(plain, .8) * 1.12, .02, 'pay'); }
  s.people.boss.trust = 2; L.sleep(s); assert.equal(s.roll, 0); assert.equal(s.alert.title, 'Fired'); assert.ok(s.clean > 0, 'owed wages are paid'); s.career.hunted = 0; const n = J.lookForWork(s); assert.ok(n >= 1 && n <= 36); J.takeJob(s, true); assert.equal(s.roll, n); assert.deepEqual(L.tasks(s), []);
});
test('a heist needs watching and a kit, planning lifts the odds, and a bad night goes on the record', () => {
  const s = life({ day: 6, clean: 5000 }); H.plan(s, 'pawn'); assert.throws(() => H.pull(s, 1)); assert.throws(() => H.plan(s, 'jewel')); H.prepare(s, 'scout'); assert.throws(() => H.prepare(s, 'kit'), /day/); s.day = 13; s.hours = 0; H.prepare(s, 'kit'); assert.equal(s.clean, 4600); s.people.sam.trust = 90; H.enlist(s, 'sam'); assert.throws(() => H.enlist(s, 'cricket')); const r = H.ready(s); assert.ok(r > .2 && r < .3, String(r));
  const good = structuredClone(s), bad = structuredClone(s); good.heist.did = { scout: 3, kit: 1, inside: 1, drill: 2 }; const g = H.pull(good, .9); assert.equal(g.end, 'clean'); assert.equal(g.got, 8100); assert.throws(() => H.plan(good, 'pawn'), /quiet/); const b = H.pull(bad, 0); assert.equal(b.end, 'caught'); assert.equal(bad.record, 1); assert.ok(bad.court > 0);
});
test('a bust you cannot pin on a runner takes the upgrades, not the compound', () => {
  for (let i = 0; i < 60; i++) { const s = life({ rng: i * 977, day: 7, paidWeek: 1, clean: 1000, done: { drug: true }, lines: ['weed'], trade: { ...B.newTrade(), size: 3, grade: 2, auto: 1, wall: 2 }, ops: { drug: { tier: 'meth', start: -9 }, gun: null }, dirty: { drug: 100, gun: 0, loose: 0 } }); L.sleep(s); if (!s.record) continue; assert.deepEqual(s.trade, { ...B.newTrade(), wall: 2 }); assert.deepEqual(s.lines, []); return; } assert.fail('never busted');
});
test('lines and rackets run side by side, as many as the operation is big', () => {
  const s = life({ clean: 1e7 }); L.startOp(s, 'meth'); assert.throws(() => R.addLine(s, 'weed')); s.trade.size = 3; const one = B.topDay(s, 'drug'); R.addLine(s, 'weed'); R.addLine(s, 'acid'); assert.throws(() => R.addLine(s, 'ecstasy')); near(B.topDay(s, 'drug') / one, (1040 + .6 * 340) / 1040, .001, 'lines');
  R.openRacket(s, 'chop'); assert.equal(R.slots(s), 2); R.openRacket(s, 'cards'); assert.throws(() => R.openRacket(s, 'protect')); s.trade.run = s.trade.grade = 3; R.openRacket(s, 'protect'); R.growRacket(s, 'chop'); assert.ok(R.weeklyOf(s, 'chop') > 1200); R.pushRacket(s, 'chop', 'hard'); assert.ok(R.racketRisk(s, 'chop') > 0); const d = s.dirty.loose; R.racketMonday(s); assert.ok(s.dirty.loose > d || s.court);
  s.office = true; B.shutDown(s); assert.deepEqual(s.rackets, {});
});
test('companies wash what their sales can hide, for a fee', () => {
  const s = life({ clean: 1e6 }); E.buyFirm(s, 'truck'); Z.setWash(s, 'truck', 2); s.dirty.loose = 5000; const c = s.clean, x = R.washWeek(s, 'truck', 11200); if (x) { assert.equal(x, L.r2(2464 * .88)); assert.equal(s.clean, L.r2(c + x)); assert.equal(s.dirty.loose, 5000 - 2464); }
  let hit = 0; for (let i = 0; i < 4000; i++) { const t = life({ rng: i * 911, firms: { truck: 1 } }); Z.setWash(Object.assign(t, {}), 'truck', 3); t.dirty.loose = 9000; if (!R.washWeek(t, 'truck', 11200)) { hit++; assert.equal(t.record, 1); } } near(hit / 4000, .025, .009, 'audits');
});
test('no company plan beats the others everywhere, and projects finish', () => {
  const best = {}; for (const up of [{}, { cap: 5 }, { reach: 5 }, { cap: 3, reach: 3, grade: 3 }]) for (const id of ['truck', 'barber', 'studio']) { const w = {}; for (const plan of Object.keys(Z.PLANS)) { const s = life({ quit: true, firms: { [id]: 1 } }); const b = Z.bizOf(s, id); Object.assign(b.up, up); b.plan = plan; b.set = Z.tuned(s, id); let rep = 50, f; for (let i = 0; i < 12; i++) { f = Z.forecast(s, id, b.set, rep, 1); rep = (rep + f.goal) / 2; } w[plan] = f.profit; } const top = Object.keys(w).sort((a, b) => w[b] - w[a])[0]; best[top] = (best[top] || 0) + 1; assert.ok(Math.max(...Object.values(w)) / Math.min(...Object.values(w)) < 1.5, JSON.stringify(w)); }
  assert.ok(Object.keys(best).length >= 2, JSON.stringify(best));
  const s = life({ quit: true, clean: 1e6, firms: { truck: 1 } }); Z.bizOf(s, 'truck'); Z.startProject(s, 'truck', 'lean'); for (let i = 0; i < 4; i++) Z.bizWeek(s, 'truck'); assert.equal(s.biz.truck.lean, 1); assert.equal(s.biz.truck.project, null); Z.setPlan(s, 'truck', 'volume'); assert.throws(() => Z.setPlan(s, 'truck', 'premium'), /four weeks/); s.firms.hotel = 1; assert.equal(Z.linked(s, 'truck'), 1);
});
test('the market: news is right about 72% of the time, bears fall, and a short gains when a price drops', () => {
  let right = 0, n = 0; const s = life({ quit: true, clean: 1e4 }); Mk.newMarket(s); for (let i = 0; i < 3000; i++) { const { news, next } = s.market; Mk.marketMonday(s); n++; if ((next[news.k] >= 0) === news.up) right++; } near(right / n, .72, .03, 'news'); assert.ok(s.market.hist.GRID.length <= 26);
  const m = life({ quit: true, clean: 1e4 }); Mk.newMarket(m); const w = L.netWorth(m); Mk.short(m, 'MOON', 1000); near(L.netWorth(m), w, .1, 'held'); m.market.price.MOON *= .7; near(Mk.cover(m, 'MOON'), 300, 6, 'gain'); Mk.short(m, 'MOON', 1000); m.market.price.MOON *= 3; assert.equal(Mk.shortValue(m, 'MOON'), 0); assert.throws(() => Mk.short(life({ clean: 9 }), 'MOON', 5));
  const old = life({ market: { price: { GRID: 50, RENT: 80, SHOP: 40, AUTO: 65, MOON: 12, DRIL: 20 }, last: {}, pos: { GRID: { shares: 2, cost: 100 } } } }); L.upgrade(old); assert.ok(old.market.price.COIN && old.market.next.GRID !== undefined); Mk.marketMonday(old);
});
test('rentals: renovation lifts rent and keeps most of its cost, and an agent fixes things', () => {
  const s = life({ clean: 1e5 }); L.buyProp(s, 'studio'); const p = s.props[0], r = Es.rentOf(s, p); assert.equal(r, 280); Es.redo(s, p.id); assert.equal(Es.rentOf(s, p), 336); assert.equal(Es.worth(p), 15000 * 1.105); Es.setAsk(s, p.id, 'high'); assert.ok(Es.rentOf(s, p) > 400); p.broken = true; Es.rentMonday(s); assert.equal(p.broken, true); Es.setAgent(s, true); Es.rentMonday(s); const c = s.clean; L.sellProp(s, p.id); assert.ok(s.clean > c + 15000);
  const list = Object.values(C.PROPS); list.forEach((d, i) => { assert.ok(!i || d.down > list[i - 1].down); const y = (d.rent - d.upkeep) / d.down; assert.ok(y > .015 && y < .035, `${d.name} ${y}`); });
});
test('dates go by taste, a talk is once a day, and a backed career pays', () => {
  const s = life({ day: 6, clean: 1e5, partner: love() }); Kn.flesh(s); const p = s.partner; assert.equal(p.likes.length, 2); assert.ok(!p.likes.includes(p.hates)); p.bond = 40; Kn.goOut(s, p.likes[0]); assert.equal(p.bond, 62); assert.throws(() => Kn.goOut(s, 'walk')); Kn.talk(s); assert.throws(() => Kn.talk(s)); Kn.gift(s); assert.throws(() => Kn.gift(s)); const w = Kn.back(s); assert.equal(w, 306); const c = s.clean; Kn.kinMonday(s); assert.equal(s.clean, c + 306);
});
test('children grow up, learn, can join you, and one is chosen to carry on', () => {
  const s = life({ day: 6, clean: 1e5, partner: love(), kid: { name: 'Micah', born: -100, look: {} } }); assert.equal(Kn.stage(s, s.kid), 1); Kn.outing(s, 0, 'dare'); assert.ok(s.kid.skill.nerve > 1.3); assert.ok(Kn.canHaveMore(s)); Kn.another(s, 'Iris'); assert.ok(!Kn.canHaveMore(s)); assert.throws(() => Kn.setRole(s, 0, 'firm')); s.day = 400; Kn.setRole(s, 0, 'firm'); assert.ok(E.flair(s) > 1.02); Kn.setHeir(s, 1); assert.equal(s.kid.name, 'Iris'); assert.equal(s.kids[0].name, 'Micah'); s.kid.skill = { charm: 6, brains: 1, nerve: 1, hands: 1 };
  s.over = 'stress'; const n = D.inherit(s, 5); assert.equal(n.who.name, 'Iris'); assert.equal(n.skill.charm, 7); assert.equal(n.arch, null);
});
test('a long life with stories on never throws, and a save from before all this still works', () => {
  for (let i = 0; i < 6; i++) { const s = L.newLife(i * 5113 + 3); s.quiet = i % 2 > 0; M.become(s, Object.keys(M.ARCH)[i], Object.keys(M.TRAITS).slice(i * 2, i * 2 + 2)); for (let d = 0; d < 7 * 90 && botDay(s, 'mogul', .85); d++) { for (const v of [s.clean, s.stress, s.mood, s.dirty.loose, L.netWorth(s)]) assert.ok(Number.isFinite(v)); } }
  const old = life({ day: 30, partner: love() }); for (const k of ['arch', 'traits', 'skill', 'people', 'career', 'tale', 'spot', 'later', 'told', 'flags', 'rackets', 'lines', 'kids', 'aims', 'heist', 'shade', 'rush']) delete old[k]; L.upgrade(old); assert.equal(old.people.sam.trust, 65); assert.ok(old.partner.likes); old.done = { job: true }; old.evening = true; L.sleep(old); assert.equal(K.maxBet(old) > 0, true); assert.ok(F.taxShare(old) < 1);
});
