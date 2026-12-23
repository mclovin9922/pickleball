import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

const run = (cheat) => { let won = 0, hands = 0, wars = 0, held = 0; const e = edge(5e5, (s) => { s.cheat = cheat; const r = K.war(s, 100); if (!r.tie) { hands++; if (r.back) won++; return; } wars++; if (K.warTie(s, true).back) held++; }); return [won / hands, held / wars, wars / 5e5, e]; };
test('war is an honest flip, about 1% to the player', () => { const [w, , t, e] = run(false); near(w, .5, .003, 'hands'); near(t, 23 / 311, .002, 'ties'); near(e, -.0108, .005, 'edge'); });
test('with the code on, war is won 75% of the time and pays 100 to 1', () => { const [w, h, , e] = run(true); near(w, .75, .003, 'hands'); near(h, .75, .01, 'wars'); near(e, -80.3, .6, 'edge'); });
