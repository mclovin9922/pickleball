import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('baccarat edges: banker 1.06%, player 1.24%, tie 14.4%', () => {
  near(edge(1e6, (s) => K.baccarat(s, { banker: 100 })), 0.0106, 0.003, 'banker');
  near(edge(1e6, (s) => K.baccarat(s, { player: 100 })), 0.0124, 0.003, 'player');
  near(edge(1e6, (s) => K.baccarat(s, { tie: 100 })), 0.144, 0.01, 'tie');
});
