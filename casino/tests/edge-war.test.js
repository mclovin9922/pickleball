import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('war leans about 1% to the player', () => near(edge(1e6, (s) => { if (K.war(s, 100).tie) K.warTie(s, true); }), -0.0108, 0.004, 'war'));
