import test from 'node:test';
import * as K from '../engine/casino.js';
import { near, edge } from './helpers.js';

test('war edge is about 2.9%', () => near(edge(1e6, (s) => { if (K.war(s, 100).tie) K.warTie(s, true); }), 0.0288, 0.004, 'war'));
