import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as J from '../engine/career.js';
import * as Es from '../engine/estate.js';
import * as C from '../engine/config.js';
import { mod } from '../engine/self.js';

const life = (o = {}) => Object.assign(L.newLife(7), { clean: 1e6, roll: 18, hasty: true, log: [] }, o);
const rank = (r, o = {}) => { const s = life(o); s.career.rank = r; s.people.boss.trust = 90; return s; };

test('every rank pays more, and a path is chosen once, from Senior', () => {
  let was = 0; for (let r = 0; r < J.RANKS.length; r++) { const w = J.wageOf(rank(r)); assert.ok(w > was); was = w; }
  assert.throws(() => J.chooseTrack(rank(1), 'star'), /Senior/); const s = rank(2), w = J.wageOf(s); J.chooseTrack(s, 'star'); assert.ok(Math.abs(J.wageOf(s) / w - 1.25) < 1e-9); assert.throws(() => J.chooseTrack(s, 'own'), /already/);
  const i = rank(2), b = mod(i, 'bust'); J.chooseTrack(i, 'inside'); assert.ok(mod(i, 'bust') < b);
  const o = rank(2, { day: 3 }); assert.deepEqual(L.tasks(o), ['job']); const pay = J.wageOf(o); J.chooseTrack(o, 'own'); assert.deepEqual(L.tasks(o), []); o.day = 4; const got = L.work(o, .85); assert.ok(got > pay / 5);
});
test('the team covers shifts up to its limit, and a strong week pays a bonus on Friday', () => {
  assert.throws(() => J.sendTeam(rank(2)), /Supervisor/); const s = rank(3); assert.ok(J.sendTeam(s) > 0); s.day = 2; s.done = {}; assert.throws(() => J.sendTeam(s), /share/); s.day = 8; assert.equal(J.teamLeft(s), 1);
  const run = (q) => { const x = rank(3); for (let d = 1; d <= 5; d++) { x.day = d; x.done = {}; x.mood = 60; L.work(x, q); } return x.log.some((l) => /Bonus/.test(l.text)); }; assert.ok(run(.85) && !run(.7));
});
test('raises stack, take good shifts between them, and end; the rank follows you into your companies', () => {
  const s = rank(4); let n = 0; for (let i = 0; i < 200; i++) { if (J.noRaise(s)) { s.career.marks += J.RAISE.shifts; if (/high/.test(J.noRaise(s))) break; } if (J.askRaise(s)) n++; s.people.boss.trust = 90; } assert.equal(n, J.RAISE.max); assert.match(J.noRaise(s), /high/);
  const q = rank(4), b = mod(q, 'biz'); L.quitJob(q); assert.ok(Math.abs(mod(q, 'biz') / b - 1.08) < 1e-9); const old = life(); old.career = { rank: 1, marks: 3, hunted: 0, offer: 0 }; delete old.land; L.upgrade(old); assert.ok(J.wageOf(old) > 0); L.work(old, .9); assert.equal(old.land.index, 1);
});
test('rentals: tenants, building work, sets, the market and auctions', () => {
  const s = life(); L.buyProp(s, 'studio'); const p = s.props[0], r = Es.rentOf(s, p), [k] = Es.applicants(s, p); Es.lease(s, p.id, k); assert.throws(() => Es.lease(s, p.id, k), /running/); assert.ok(Es.rentOf(s, p) >= r); s.day += Es.LEASE; assert.equal(Es.tenantOf(s, p), null);
  const r0 = Es.rentOf(s, p), w = Es.worth(p); Es.build(s, p.id, 'solar'); assert.ok(Es.rentOf(s, p) > r0 && Es.worth(p) > w); assert.throws(() => Es.build(s, p.id, 'solar'), /done/); const r1 = Es.rentOf(s, p); L.buyProp(s, 'studio'); L.buyProp(s, 'studio'); assert.ok(Es.rentOf(s, p) > r1);
  s.land.index = 1.2; assert.equal(Es.priceNow(s, 'studio'), C.PROPS.studio.down * 1.2); let lots = 0; for (let i = 0; i < 400; i++) { Es.rentMonday(s); assert.ok(s.land.index >= .78 && s.land.index <= 1.32); assert.equal(s.props[0].mkt, s.land.index); if (s.land.lot) lots++; } assert.ok(lots > 30 && lots < 110, String(lots));
  s.clean = 1e7; s.land.lot = 'house'; const c = s.clean; Es.takeLot(s); assert.ok(s.props.at(-1).broken && s.clean < c); assert.throws(() => Es.takeLot(s), /already/);
  const c2 = s.clean = 1e7; L.buyProp(s, 'house'); L.sellProp(s, s.props.at(-1).id); assert.ok(s.clean <= c2 + 1);
});
