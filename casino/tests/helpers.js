// Measures a game's house edge by playing it n times with $100 bets.
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
export const near = (a, b, tol, m) => { if (!(Math.abs(a - b) < tol)) throw new Error(`${m}: ${a} vs ${b}`); };
const rich = () => { const s = Object.assign(L.newLife(7), { clean: 1e12, quiet: true, dirty: { drug: 0, gun: 0, loose: 0 } }); K.enter(s); return s; };
export const edge = (n, f) => { const s = rich(), a = K.bankroll(s); for (let i = 0; i < n; i++) { s.tonight = null; s.casino.start = K.bankroll(s); f(s); } return (a - K.bankroll(s)) / (n * 100); };
