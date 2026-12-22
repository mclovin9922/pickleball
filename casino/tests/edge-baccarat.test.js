import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('baccarat leans to the player: banker 2.6%, player 2.8%, tie 2.8%', () => {
  near(edge(1e6, (s) => K.baccarat(s, { banker: 100 })), -0.0262, 0.003, 'banker');
  near(edge(1e6, (s) => K.baccarat(s, { player: 100 })), -0.0278, 0.003, 'player');
  near(edge(1e6, (s) => K.baccarat(s, { tie: 100 })), -0.0277, 0.012, 'tie');
});
