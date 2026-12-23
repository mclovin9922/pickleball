import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as C from '../engine/config.js';
import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

const run = (cheat) => { let won = 0, hands = 0, wars = 0, held = 0; const e = edge(5e5, (s) => { s.cheat = cheat; const r = K.war(s, 100); if (!r.tie) { hands++; if (r.back) won++; return; } wars++; if (K.warTie(s, true).back) held++; }); return [won / hands, held / wars, wars / 5e5, e]; };
test('war is won 60% of the time at even money', () => { const [w, h, , e] = run(false); near(w, .6, .003, 'hands'); near(h, .6, .012, 'wars'); near(e, -.2148, .006, 'edge'); });
test('with the code on, war is won 75% of the time and pays 100 to 1', () => { const [w, h, , e] = run(true); near(w, .75, .003, 'hands'); near(h, .75, .01, 'wars'); near(e, -80.3, .6, 'edge'); });
test('a casino stops dealing once you are up 40 table limits in a night, for that night only', () => {
  for (const home of [0, 1, 2, 3, 4]) {
    const s = Object.assign(L.newLife(3), { clean: 1e7, home }), line = K.watchLine(s); assert.equal(line, K.maxBet(s) * 40);
    K.enter(s); s.casino.chips = line; assert.equal(K.shownOut(s), false);
    s.casino.start = K.bankroll(s) - line - 1; assert.equal(K.shownOut(s), true); assert.throws(() => K.war(s, 100), /stopped dealing/); assert.throws(() => K.roulette(s, { red: 10 }), /stopped dealing/);
    const r = K.leave(s); assert.equal(r.barred, true); assert.equal(s.casino.chips, 0); assert.throws(() => K.enter(s), /tonight/); s.day++; K.enter(s); assert.equal(K.shownOut(s), false);
  }
  const s = Object.assign(L.newLife(3), { clean: 100 }); for (let i = 0; i < 2; i++) { K.enter(s); s.casino.chips = 12000; assert.equal(K.leave(s).barred, i === 1); } // separate visits add up
  assert.equal(C.HOMES[0].max * 40, 20000); s.cheat = true; K.enter(s); assert.equal(K.shownOut(s), false);
});
