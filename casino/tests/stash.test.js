import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as B from '../engine/trade.js';
import * as Q from '../engine/stash.js';
const life = (days = 0, tier = 'weed', slot = 'drug') => { const s = L.newLife(5, { name: 'V' }); s.clean = 1e8; s.clock = 700; s.ops[slot] = { tier, start: 1 }; s.stash[slot] = days * B.topDay(s, slot); return s; };
const never = (s) => { s.trade.eyes = 0; s.shade = 1; return s; };
test('stock: a day of work goes on the shelf, not on Monday’s pay', () => { const s = life(); const x = L.runOp(s, 'drug', 1); assert.ok(x > 0); assert.equal(s.stash.drug, x); assert.equal(L.owedDirty(s), 0); assert.equal(s.dirty.drug, 0); });
test('stock: a life without a clock is still paid by the run', () => { const s = life(); delete s.clock; const x = L.runOp(s, 'drug', 1); assert.equal(s.stash.drug, 0); assert.equal(L.owedDirty(s), x); });
test('stock: work is making things, and moving them is a sale', () => { for (const [t, o] of [['weed', 'drug'], ['cocaine', 'drug'], ['meth', 'drug'], ['guns', 'gun']]) { const s = life(0, t, o); for (let i = 0; i < 6; i++) { s.day++; assert.ok(!['route', 'drive'].includes(L.gameFor(s, o)[0])); } } });
test('stock: bigger loads pay more for the same goods, carry more risk and take harder games', () => {
  const s = life(20), k = Object.keys(Q.DEALS), rate = k.map((x) => Q.dealPays(s, 'drug', x) / Q.load(s, 'drug', x)), risk = k.map((x) => Q.dealRisk(s, 'drug', x)), n = k.map((x) => Q.DEALS[x].plays[0].length); for (const l of [rate, risk]) for (let i = 1; i < 4; i++) assert.ok(l[i] > l[i - 1]); assert.ok(n[3] > n[0]); assert.equal(Q.load(s, 'drug', 'ship'), s.stash.drug);
  const t = life(4); assert.equal(Q.noDeal(t, 'drug', 'regular'), ''); assert.ok(Q.noDeal(t, 'drug', 'bulk')); assert.ok(Q.noDeal(life(), 'drug', 'corner'));
});
test('stock: every way a sale can end', () => {
  const seen = {}; for (let i = 0; i < 400; i++) for (const [play, run] of [[1, 0], [.1, 0], ['run', 1]]) { const s = life(15, 'guns', 'gun'); s.rng = i * 7919 + 13; s.trade.run = run; const had = s.stash.gun, r = Q.sell(s, 'gun', 'ship', play); seen[r.how] = (seen[r.how] || 0) + 1;
    assert.ok(s.stash.gun >= 0); if (r.how === 'sold') { assert.equal(s.stash.gun, 0); assert.equal(s.dirty.gun, r.got); assert.ok(r.got > had * (play === 'run' ? .9 : 1.4)); } else assert.equal(s.dirty.gun, 0); if (r.how === 'caught') assert.ok((s.jail || s.charge) && s.ops.gun); if (r.how === 'runner') assert.ok(s.jailed.length === 1 && !s.charge); if (r.how === 'spoiled') assert.ok(Math.abs(s.stash.gun - had / 2) < 1); }
  assert.deepEqual(Object.keys(seen).sort(), ['caught', 'runner', 'sold', 'spoiled']);
});
test('stock: a full shelf draws Monday’s raid, and the raid takes it', () => { const a = life(), b = life(7); assert.ok(L.bustChance(b, 'drug') > L.bustChance(a, 'drug') * 3.5); assert.equal(L.seize(b, 'drug'), 7 * B.topDay(b, 'drug')); assert.equal(b.stash.drug, 0); });
test('stock: switching product keeps the shelf, walking away dumps it at half', () => { const s = life(5), had = s.stash.drug; L.startOp(s, 'acid'); assert.equal(s.stash.drug, had); L.abandonOp(s, 'drug'); assert.equal(s.stash.drug, 0); assert.equal(s.dirty.loose, had / 2); });
test('stock: an old save gets empty shelves', () => { const s = life(); delete s.stash; L.upgrade(s); assert.deepEqual(s.stash, { drug: 0, gun: 0 }); });
