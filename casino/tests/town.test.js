import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../ui/plan.js';

test('six towns: every door can be walked to, and no two towns share a street', () => {
  const lines = new Set();
  for (let n = 0; n < 6; n++) {
    const p = P.plan(n), home = P.settle(p, { x: p.spots.home.x, y: p.spots.home.y + 34 }); lines.add(JSON.stringify(P.TOWNS[n].roads));
    for (const [id, q] of [...Object.entries(p.spots), ...p.slots.map((q, i) => ['slot' + i, q])]) {
      const to = { x: q.x, y: q.y + 34 }, at = P.settle(p, to); assert.ok(Math.hypot(at.x - to.x, at.y - to.y) < 60, `${p.name} ${id} door is ${Math.round(Math.hypot(at.x - to.x, at.y - to.y))} away`);
      const way = P.route(p, home, at); assert.deepEqual(way.at(-1), at); let a = home; for (const b of way) { const k = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12); for (let i = 1; i < k; i++) assert.ok([[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].some(([u, v]) => P.canStand(p, a.x + (b.x - a.x) * i / k + u, a.y + (b.y - a.y) * i / k + v)), `${p.name} ${id} walks through something`); a = b; }
    }
    assert.ok(p.slots.length >= 10, `${p.name} has ${p.slots.length} other buildings`); assert.ok(p.slots.filter((q) => q.big).length >= 6, `${p.name} has ${p.slots.filter((q) => q.big).length} big plots`);
  }
  assert.equal(lines.size, 6);
});
test('nothing stands on a road, in the water or in front of a door', () => {
  for (let n = 0; n < 6; n++) { const p = P.plan(n); for (const t of p.taken) { assert.ok(!p.wet(t.x, t.y - 20), `${p.name} ${t.id || t.x} is in the water`); assert.ok(!p.onRoad(t.x, t.y - 20, 4), `${p.name} ${t.id || t.x + ',' + t.y} is on a road`); for (const o of p.taken) if (o !== t && o.id) assert.ok(!(Math.abs(o.x - t.x) < (o.w + t.w) / 2 - 20 && t.y > o.y && t.y - t.h * .75 < o.y), `${p.name}: ${t.id || 'a house at ' + t.x + ',' + t.y} hides ${o.id}`); } }
});
