// The one city you never leave. Money put into it shows on the street, and a place that likes you is cheaper to dig under. No DOM.
import { r2, note, need, away, fail, feel, usd } from './life.js';

/** What can be done to the place. Each can be raised once for every layer you dig. */
export const WORKS = {
  road: ['The road', 'Fill the holes. Move the pigeons on.', 'The road is smooth. People have started to complain about the speed.'],
  lamps: ['Street lamps', 'Brass ones, and all of them lit.', 'It is bright at night now. Several marriages have ended.'],
  park: ['The gardens', 'Trees, flower beds, somewhere to sit.', 'Somebody has planted roses, and somebody has already stolen one.'],
  fronts: ['The house fronts', 'Paint, brass, and flags on the good ones.', 'Every front on the street is painted. The backs are as they were.'],
  statue: ['A statue of you', 'Bronze. A little taller than you are.', 'It looks like you, if you had slept.'],
  tower: ['The skyline', 'Taller buildings behind the old ones.', 'There is a new tower. Nobody is quite sure what happens in it.'],
};
const COST = [0, 2000, 16000, 110000, 1500000, 20000000, 200000000];
export const ENOUGH = 3, LIFT = .02;
export const newCity = (ch = 1) => { const at = {}, ks = Object.keys(WORKS); for (const k of ks) at[k] = 0; for (let c = 1; c < ch; c++) for (let i = 0; i < ENOUGH; i++) at[ks[(c * 3 + i) % 6]]++; return { at, did: [], ch }; }; // earlier chapters are taken as paid for
const fix = (s) => { const q = s.city; if (q.ch !== s.saga.ch) { q.ch = s.saga.ch; q.did = []; } return q; };
export const did = (s) => fix(s).did;
export const levelOf = (s, k) => s.city?.at[k] || 0;
export const total = (s) => (s.city ? Object.values(s.city.at).reduce((a, b) => a + b, 0) : 0);
/** Each one costs more than the last, and starts over with every layer. */
export const cost = (s) => Math.round(COST[s.saga.ch] * (1 + .5 * did(s).length));
export const lift = (s) => 1 + LIFT * total(s);
export const noWork = (s, k) => (did(s).includes(k) ? 'Done' : s.clean < cost(s) ? `Needs ${usd(cost(s))}` : '');
export const left = (s) => Math.max(0, ENOUGH - did(s).length);
export function invest(s, k) {
  away(s); if (!s.city || !WORKS[k]) fail('No such thing.'); if (did(s).includes(k)) fail('That is as good as it gets for now.'); const c = cost(s); need(s, c);
  s.clean = r2(s.clean - c); s.city.at[k]++; s.city.did.push(k); feel(s, 4); note(s, WORKS[k][2], -c, 'home');
}
