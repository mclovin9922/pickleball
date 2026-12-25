import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
import * as H from '../engine/house.js';
import { near, edge } from './helpers.js';

const sums = (a) => a.reduce((t, x) => t + x, 0), fresh = (o) => { const s = Object.assign(L.newLife(9), { clean: 1e6, home: 4, quiet: true, ...o }); K.enter(s); return s; };
test('mines, towers and hi-lo return 102.5% wherever you stop, and never pay more than 1,000 times', () => {
  for (const m of H.MINES) for (let k = 1, p = 1; k <= 25 - m; k++) { p *= (26 - m - k) / (26 - k); const x = H.minesPays(m, k); assert.ok(x <= 1000); if (x < 1000) near(x * p, H.EDGE, .011 * p + 1e-9, `mines ${m} ${k}`); }
  for (const [l, [, n, safe]] of Object.entries(H.TOWER)) for (let k = 1; k <= H.FLOORS; k++) { const x = H.towerPays(l, k), p = (safe / n) ** k; if (x < 1000) near(x * p, H.EDGE, .011 * p + 1e-9, `towers ${l} ${k}`); else assert.equal(x, 1000); }
  near(edge(1e5, (s) => { H.startRun(s, 'mines', 100, 3); if (!H.pick(s, 0) && !H.pick(s, 1)) H.cash(s); }), -.025, .009, 'mines');
  near(edge(1e5, (s) => { H.startRun(s, 'towers', 100, 'mid'); if (!H.pick(s, 0) && !H.pick(s, 2)) H.cash(s); }), -.025, .016, 'towers');
  near(edge(1e5, (s) => { const g = H.startRun(s, 'hilo', 100); for (let i = 0; i < 2; i++) { const o = H.hiloOdds(g.cards.at(-1) % 13); if (H.pick(s, o.up > o.down ? 'up' : 'down')) return; } H.cash(s); }), -.025, .009, 'hilo');
});
test('crash returns 102.5% at any exit, and cannot be left early or late', () => {
  for (const x of [1.1, 1.5, 2, 5]) near(edge(2e5, (s) => { const g = H.crash(s, 100); g.at >= x ? H.jump(s, x) : H.burst(s); }), -.025, .006 * x + .003, `crash ${x}`);
  const s = fresh(); H.crash(s, 100); assert.throws(() => H.jump(s, 1.05)); const at = s.casino.run.at; assert.equal(H.jump(s, at + 1).back, 0); assert.equal(s.casino.run, null);
});
test('plinko, dice and keno return about 102.5%', () => {
  const C = [1, 12, 66, 220, 495, 792, 924]; for (const [k, [, p]] of Object.entries(H.PLINKO)) near((2 * sums(p.slice(0, 6).map((x, i) => x * C[i])) + 924 * p[6]) / 4096, H.EDGE, .004, k);
  for (let c = 2; c <= 90; c++) near(H.dicePays(c) * c / 100, H.EDGE, .01, 'dice ' + c);
  for (let k = 1; k <= H.KENO.most; k++) { const p = H.kenoPays(k), r = sums(p.map((x, h) => x * H.kenoChance(k, h))); assert.ok(r > 1 && r <= H.EDGE + 1e-9, `keno ${k} ${r}`); near(sums(p.map((_, h) => H.kenoChance(k, h))), 1, 1e-9, 'all'); }
  near(edge(2e5, (s) => H.plinko(s, 100, 'mid')), -.025, .008, 'plinko'); near(edge(2e5, (s) => H.dice(s, 100, 50, true)), -.025, .008, 'over'); near(edge(2e5, (s) => H.dice(s, 100, 20, false)), -.025, .015, 'under'); near(edge(1e5, (s) => H.keno(s, 100, [1, 2, 3])), -.02, .03, 'keno');
});
test('races and sport pay a little over their true odds', () => {
  const s = fresh(); for (let i = 0; i < 50; i++) { s.casino.field = null; const f = H.field(s); near(sums([0, 1, 2, 3, 4, 5].map((k) => H.winChance(f, k))), 1, 1e-9, 'win'); near(sums([0, 1, 2, 3, 4, 5].map((k) => H.placeChance(f, k))), 2, 1e-9, 'place'); for (let k = 0; k < 6; k++) { near(H.racePays(f, 'w' + k) * H.winChance(f, k), H.EDGE, .011, 'w'); assert.ok(H.racePays(f, 'p' + k) > 1); } }
  near(edge(1e5, (s) => H.race(s, { w0: 50, p1: 50 })), -.025, .02, 'race');
  near(edge(1e5, (s) => H.sports(s, 100, { 0: 0 })), -.015, .012, 'single'); near(edge(1e5, (s) => H.sports(s, 100, { 0: 0, 2: 1, 4: 2 })), -.05, .09, 'three legs');
});
test('a live round blocks the door and other bets, and limits hold', () => {
  const s = fresh(), top = K.maxBet(s); for (const f of [() => H.startRun(s, 'mines', top + 1, 3), () => H.crash(s, top + 1), () => H.plinko(s, top + 1, 'low'), () => H.dice(s, top + 1, 50), () => H.keno(s, top + 1, [1]), () => H.race(s, { w0: top, p0: 1 }), () => H.sports(s, top + 1, { 0: 0 })]) assert.throws(f, /limit/);
  assert.throws(() => H.keno(s, 5, [])); assert.throws(() => H.sports(s, 5, {})); H.startRun(s, 'mines', 100, 3); assert.throws(() => K.leave(s), /round/); assert.throws(() => H.dice(s, 5, 50), /round/); assert.throws(() => H.cash(s)); assert.throws(() => H.pick(s, 25)); const r = H.pick(s, 3); if (!r) H.cash(s); K.leave(s); assert.equal(s.casino.run, undefined);
});
