import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('baccarat leans to the player: banker 0.32%, player 0.55%, tie about even', () => {
  near(edge(1e6, (s) => K.baccarat(s, { banker: 100 })), -0.0032, 0.003, 'banker');
  near(edge(1e6, (s) => K.baccarat(s, { player: 100 })), -0.0055, 0.003, 'player');
  near(edge(1e6, (s) => K.baccarat(s, { tie: 100 })), 0.001, 0.012, 'tie');
});
