import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('blackjack with basic strategy loses about 0.4%', () => {
  const play = (s) => {
    let g = K.bjDeal(s, 100);
    while (!g.over) {
      const h = g.hands[g.at].cards, { total: t, soft } = K.handValue(h), o = K.bjOptions(s), r = Math.min(K.rankOf(g.dealer[0]) + 1, 10), d = r === 1 ? 11 : r;
      const v = Math.min(K.rankOf(h[0]) + 1, 10); let m;
      if (o.split && (v === 1 || v === 8 || (v === 9 && d !== 7 && d < 10) || (v === 7 && d <= 7) || (v === 6 && d <= 6) || (v === 4 && (d === 5 || d === 6)) || (v <= 3 && d <= 7))) m = 'split';
      else if (soft) {
        if (o.double && ((t === 18 && d >= 3 && d <= 6) || (t === 17 && d >= 3 && d <= 6) || ((t === 15 || t === 16) && d >= 4 && d <= 6) || ((t === 13 || t === 14) && (d === 5 || d === 6)))) m = 'double';
        else m = t >= 19 || (t === 18 && d <= 8) ? 'stand' : 'hit';
      } else if (o.double && ((t === 11 && d <= 10) || (t === 10 && d <= 9) || (t === 9 && d >= 3 && d <= 6))) m = 'double';
      else m = t >= 17 || (t >= 13 && d <= 6) || (t === 12 && d >= 4 && d <= 6) ? 'stand' : 'hit';
      g = K.bjAct(s, m);
    }
  };
  near(edge(2e6, play), 0.0041, 0.003, 'blackjack');
});
