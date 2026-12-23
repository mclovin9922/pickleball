import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('war is won 75% of the time and pays 100 to 1, before and after a tie', () => {
  let won = 0, hands = 0, wars = 0, held = 0;
  const e = edge(1e6, (s) => { const r = K.war(s, 100); if (!r.tie) { hands++; if (r.back) won++; return; } wars++; if (K.warTie(s, true).back) held++; });
  near(won / hands, .75, .003, 'hands'); near(held / wars, .75, .008, 'wars'); near(wars / 1e6, 23 / 311, .002, 'ties'); near(e, -80.3, .4, 'edge');

});
