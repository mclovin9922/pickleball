import test from 'node:test';
import assert from 'node:assert/strict';
import { Account } from '../ui/account.js';

/** One account store, and as many browsers as a test wants. */
function world() {
  const docs = new Map(), subs = new Set(), w = { docs, down: false, cached: 0, writes: 0, t: 1e12 }; const snap = (p) => ({ id: p.split('/').at(-1), exists: docs.has(p), data: () => docs.get(p), metadata: { fromCache: w.cached > 0 && w.cached-- > 0, hasPendingWrites: false } });
  const up = () => { if (w.down) throw Object.assign(new Error('x'), { code: 'unavailable' }); if (w.refuse) throw Object.assign(new Error('x'), { code: 'invalid_argument' }); };
  const ref = (p) => { assert.equal(p.split('/').length % 2, 0); return { get: async () => { if (w.down) up(); return snap(p); }, set: async (d) => { up(); w.writes++; docs.set(p, structuredClone(d)); if (w.lost) throw new Error('no answer'); subs.forEach((f) => f(p)); }, onSnapshot: (f) => { const g = (q) => q === p && f(snap(p)); subs.add(g); return () => subs.delete(g); } }; };
  w.db = { doc: ref, collection: (c) => ({ get: async () => ({ docs: [...docs.keys()].filter((k) => k.startsWith(c + '/')).map(snap) }) }) };
  w.device = () => {
    const m = new Map([['-lives', '[]']]), d = { halted: false, foreign: 0, m }; const local = { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); }, life: () => m.get('') ?? null, halted: () => d.halted, lives: () => JSON.parse(m.get('-lives')), setLives: (l) => m.set('-lives', JSON.stringify(l)), adopt: (x) => m.set('', x) };
    d.play = (o) => { m.set('', JSON.stringify({ v: 2, who: { name: 'Vince' }, id: 'a', day: 1, ch: 1, ...JSON.parse(m.get('') || '{}'), ...o })); m.set('-dirty', '1'); };
    d.now = () => JSON.parse(m.get('')); d.a = new Account({ db: w.db, uid: 'u1', local, about: (s) => ({ id: s.id, name: s.who.name, day: s.day, ch: s.ch, worth: 0 }), now: () => ++w.t, foreign: () => { d.foreign++; d.halted = true; }, pause: 1 }); return d;
  };
  return w;
}
test('a life goes up, and a new device picks it up where it was', async () => {
  const w = world(), a = w.device(), b = w.device(); a.play({ day: 9 }); assert.equal(await a.a.compare(), 'push'); assert.ok(await a.a.push()); assert.equal(await a.a.compare(), 'same');
  assert.equal(await b.a.compare(), 'take'); b.a.take(); assert.equal(b.now().day, 9); b.play({ day: 12 }); assert.ok(await b.a.push()); assert.equal(await a.a.compare(), 'take'); a.a.take(); assert.equal(a.now().day, 12); assert.equal(await world().device().a.compare(), 'none');
});
test('a device that is behind can never write over the newer life', async () => {
  const w = world(), a = w.device(), b = w.device(); a.play({ day: 5 }); await a.a.push(); await b.a.compare(); b.a.take(); a.a.listen(); b.play({ day: 30 }); await b.a.push(); assert.equal(a.foreign, 1); a.halted = false;
  a.play({ day: 6 }); assert.equal(await a.a.push(), false); assert.equal(JSON.parse(w.docs.get('data/users/u1/street').life).day, 30); assert.equal(await a.a.compare(), 'clash');
  await a.a.keep(a.m.get(''), { id: 'a', name: 'Vince', day: 6 }, 'clash'); a.a.take(); assert.equal(a.now().day, 30); assert.ok((await a.a.earlier()).some((x) => x.sum.day === 6));
});
test('offline play catches up, and a save whose answer got lost is not mistaken for another device', async () => {
  const w = world(), a = w.device(); a.play({ day: 2 }); await a.a.push(); w.down = true; a.play({ day: 3 }); assert.equal(await a.a.push(), false); assert.equal(a.a.state, 'offline'); w.down = false; assert.ok(await a.a.push());
  w.lost = true; a.play({ day: 4 }); await a.a.push(); w.lost = false; a.play({ day: 5 }); assert.ok(await a.a.push()); assert.equal(a.foreign, 0);
  w.cached = 2; assert.equal(await a.a.compare(), 'same'); w.cached = 99; await assert.rejects(a.a.compare()); w.cached = 0; w.refuse = true; a.play({ day: 6 }); await a.a.push(); assert.equal(a.a.state, 'refused');
});
test('a new life, a new chapter and a long gap each leave a copy, and going back keeps today', async () => {
  const w = world(), a = w.device(); a.play({ day: 2 }); await a.a.push(); a.play({ ch: 2, day: 40 }); await a.a.push(); a.play({ day: 41 }); await a.a.push(); assert.deepEqual((await a.a.list()).map((x) => x.why), ['chapter']); w.t += 7 * 36e5; a.play({ day: 42 }); await a.a.push();
  a.play({ id: 'b', day: 1, ch: 1 }); await a.a.push(); const l = await a.a.earlier(); assert.equal(l[0].sum.day, 42); await a.a.restore(l[0]); assert.equal(a.now().day, 42); assert.ok(await a.a.push()); assert.ok((await a.a.earlier()).some((x) => x.sum.id === 'b'));
  for (let i = 0; i < 30; i++) { w.t += 7 * 36e5; a.play({ day: 50 + i }); await a.a.push(); } assert.equal((await a.a.list()).length, 10);
});
test('the dead stay dead, but someone you only walked away from can be picked up again', async () => {
  const w = world(), a = w.device(), b = w.device(); a.play({ day: 9 }); await a.a.push(); a.play({ ch: 2 }); await a.a.push(); assert.equal((await a.a.earlier()).length, 1);
  a.m.set('-lives', JSON.stringify([{ id: 'a', name: 'Vince', end: 'left' }])); assert.equal((await a.a.earlier()).length, 1); a.m.set('-lives', JSON.stringify([{ id: 'a', name: 'Vince', end: 'stress' }])); assert.equal((await a.a.earlier()).length, 0);
  a.play({ day: 10 }); await a.a.push(); b.m.set('-lives', JSON.stringify([{ id: 'z', name: 'Old', end: 'age' }])); await b.a.compare(); b.a.take(); await b.a.push(); assert.deepEqual(b.a.local.lives().map((x) => x.id).sort(), ['a', 'z']);
});
