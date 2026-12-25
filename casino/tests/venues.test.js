import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as G from '../engine/goods.js';
import * as V from '../engine/venues.js';
import * as H from '../engine/shops.js';
import * as C from '../engine/config.js';
import { SCENES, SETS } from '../engine/nights.js';

const life = (seed = 5, cash = 5000) => { const t = L.newLife(seed, { name: 'V' }); t.clean = cash; t.quit = true; return t; };

test('goods: flowers wilt and are thrown out, one of each thing, and living with them helps', () => {
  const s = life(); G.buyGood(s, 'roses'); G.buyGood(s, 'colour'); assert.equal(s.clean, 5000 - 38 - 420); assert.throws(() => G.buyGood(s, 'colour')); assert.equal(G.filmBonus(s), 2); assert.ok(G.comfort(s) > 2);
  s.day += 8; assert.equal(G.shown(s).vase.wilted, true); assert.equal(G.comfort(s), 1); s.day += 6; G.stuffNight(s); assert.ok(!G.shown(s).vase); assert.ok(G.shown(s).tv);
});
test('pawn shelf: it holds still for three days, sells once, and buys back only later', () => {
  const s = life(7, 1e6), a = JSON.stringify(G.shelf(s)); assert.equal(a, JSON.stringify(G.shelf(s))); const x = G.pickUp(s, 0); assert.equal(s.clean, 1e6 - x.ask); assert.throws(() => G.pickUp(s, 0)); assert.throws(() => G.sellStuff(s, s.stuff[0].id)); s.day++; const r = G.sellStuff(s, s.stuff[0].id); assert.equal(r.up, L.r2(r.got - x.ask)); assert.equal(s.stuff.length, 0);
});
test('pawn trading: mostly break-even, sometimes good, and a rare thing is worth finding', () => {
  let rare = 0, fakes = 0, n = 0, gain = 0, spent = 0; for (let k = 0; k < 300; k++) { const s = life(k + 1, 1e6); for (let t = 0; t < 10; t++) { s.day = 1 + t * 3; for (const x of G.shelf(s)) { n++; if (x.rare) { rare++; assert.ok(x.ask < G.going(s, x.k) * .2); assert.ok(G.offerFor(s, { k: x.k, rare: 1 }) > x.ask * 3); } else { if (x.fake) fakes++; spent += x.ask; gain += G.offerFor(s, x) - x.ask; } } } }
  assert.ok(rare / n > .008 && rare / n < .03, `rare ${rare / n}`); assert.ok(fakes / n > .05 && fakes / n < .16); assert.ok(gain / spent < -.1 && gain / spent > -.45, `blind buying ${gain / spent}`);
});
test('venues: every shop has something to do, everything sold is sold somewhere, and every scene can be reached and ended', () => {
  for (const [k, v] of Object.entries(V.VENUES)) assert.ok(v.acts?.length || V.goodsAt(k).length, k); for (const k in G.GOODS) assert.ok(V.VENUES[G.GOODS[k].shop], k);
  const used = new Set([...Object.values(SETS).flat(), ...Object.values(V.VENUES).flatMap((v) => (v.acts || []).flatMap((a) => (Array.isArray(a.scene) ? a.scene.slice(0, 2) : a.scene || [])))]); assert.deepEqual([...used].sort(), Object.keys(SCENES).sort());
  for (const id in SCENES) for (let i = 0; i < (SCENES[id].pick?.length || 1); i++) { const s = life(); s.clean = 0; const r = V.endScene(s, id, SCENES[id].pick ? i : null); assert.ok(s.clean >= 0 && Number.isFinite(s.mood) && r.got, id); }
});
test('nights: hours, once a day, once a week, and no scene twice in a row', () => {
  const s = life(); V.visit(s, 'diner', 'drinks'); assert.equal(s.hours, 2); assert.throws(() => V.visit(s, 'diner', 'drinks')); V.visit(s, 'diner', 'pie'); assert.throws(() => V.visit(s, 'diner', 'pie'));
  let last = ''; for (let i = 0; i < 30; i++) { const x = V.draw1(s, 'bar'); assert.notEqual(x, last); last = x; } G.buyGood(s, 'wine'); assert.ok(V.openBottle(s, s.stuff[0].id).scene); assert.equal(s.stuff.length, 0);
  const t = life(); t.quit = false; t.done = {}; if (L.tasks(t).length) assert.throws(() => V.visit(t, 'diner', 'drinks'), /work/);
});
test('houses: one visit a day each, and drawers only when nobody is in', () => {
  const s = life(); let knocked = 0, robbed = 0; for (let n = 0; n < 30; n++) { const h = V.household(s, n); if (h.empty) { assert.throws(() => V.knock(s, n)); if (robbed < 2) { V.rummage(s, n); robbed++; assert.throws(() => V.rummage(s, n)); } } else { assert.ok(V.knock(s, n).got); assert.equal(V.knock(s, n).got, null); knocked++; assert.throws(() => V.rummage(s, n)); } } assert.ok(knocked > 10 && robbed === 2);
});
test('the pawnbroker lends, the agency grows a page, and the laundry takes its cut', () => {
  const s = life(); s.things = ['diver']; const cash = H.pledge(s, 'diver'); assert.equal(cash, Math.round(C.THINGS.diver.cost * .45)); assert.deepEqual(s.things, []); H.redeem(s); assert.deepEqual(s.things, ['diver']); H.pledge(s, 'diver'); s.day += 15; H.pawnNight(s); assert.equal(s.pawn, null); assert.deepEqual(s.things, []);
  s.day = 1; const f = s.page.followers; H.push(s); assert.ok(s.page.followers > f); assert.throws(() => H.push(s)); s.dirty.loose = 1000; const c = s.clean, got = V.rinse(s); assert.equal(got, 510); assert.equal(s.dirty.loose, 400); assert.equal(L.r2(s.clean - c), 510); assert.throws(() => V.rinse(s));
});
