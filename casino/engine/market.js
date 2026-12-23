// The stock market: twelve companies, a weather system, next week's news, and betting on a fall. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, usd, week } from './life.js';
import { learn } from './self.js';

export const CYCLES = { calm: ['Calm', 0, 'Nobody is shouting.'], bull: ['Bull market', .012, 'Everything drifts up. Everyone is a genius.'], bear: ['Bear market', -.018, 'Everything drifts down. Betting on a fall pays.'] };
export const NEWS = { up: ['{x} is said to be close to a very large order', 'An analyst nobody listens to has upgraded {x}', '{x} has hired somebody everybody wanted', 'A rival of {x} has closed two plants'], down: ['{x} has delayed its accounts by a week', 'The finance chief of {x} is “spending time with family”', 'A whistleblower at {x} has found a lawyer', '{x} has recalled something it said was safe'] };
export const TRUTH = .72; // how often the news is right
const start = () => { const price = {}; for (const k in C.STOCKS) price[k] = C.STOCKS[k].start; return price; };
export function newMarket(s) { const m = { price: start(), last: {}, pos: {}, short: {}, hist: {}, cycle: 'calm', news: null, tip: 0, next: null }; for (const k in m.price) m.hist[k] = [m.price[k]]; s.market = m; brew(s); return m; }
/** Fills in what markets from older saves do not have. */
export function mend(s) { const m = s.market; if (!m) return; for (const k in C.STOCKS) m.price[k] ??= C.STOCKS[k].start; m.short ??= {}; m.hist ??= {}; for (const k in m.price) m.hist[k] ??= [m.price[k]]; m.cycle ??= 'calm'; m.tip ??= 0; m.news ??= null; if (!m.next) brew(s); }
/** Rolls next Monday in advance, so that news and tips can be about something real. */
function brew(s) {
  const m = s.market, next = {}; const drift = CYCLES[m.cycle][1];
  for (const k in C.STOCKS) { const { table } = C.STOCK_CLASSES[C.STOCKS[k].cls], x = rand(s); let acc = 0, c = table.at(-1)[0]; for (const [v, p] of table) { acc += p; if (x < acc) { c = v; break; } } next[k] = r2((c + drift) * 1000) / 1000; }
  m.next = next; const keys = Object.keys(next), k = keys[Math.floor(rand(s) * keys.length)], up = (next[k] >= 0) === (rand(s) < TRUTH), list = NEWS[up ? 'up' : 'down']; m.news = { k, up, text: list[Math.floor(rand(s) * list.length)].replace('{x}', C.STOCKS[k].name) };
}
export const tipped = (s) => s.market?.tip === week(s);
export const shortValue = (s, k) => { const x = s.market.short[k]; return x ? Math.max(0, r2(x.stake + (x.at - s.market.price[k]) * x.shares)) : 0; };
export const shortsValue = (s) => r2(Object.keys(s.market?.short || {}).reduce((t, k) => t + shortValue(s, k), 0));
/** Bets that a price falls. The stake is held, and is the most that can be lost. */
export function short(s, k, amount) { away(s); const m = s.market || fail('Quit first.'); if (!C.STOCKS[k]) fail('No such stock.'); amount = r2(amount); need(s, amount); if (m.short[k]) fail('You already bet against that one.'); s.clean = r2(s.clean - amount); m.short[k] = { stake: amount, at: m.price[k], shares: amount / m.price[k] }; learn(s, 'brains', .05); note(s, `Bet against ${k} at ${usd(m.price[k])}.`, -amount, 'stock'); }
export function cover(s, k) { away(s); const m = s.market, x = m?.short[k] || fail('No bet there.'), v = shortValue(s, k); delete m.short[k]; s.clean = r2(s.clean + v); note(s, `Closed the bet against ${k}, ${v >= x.stake ? 'up' : 'down'} ${usd(Math.abs(r2(v - x.stake)))}.`, v, v >= x.stake ? 'good' : 'stock'); return r2(v - x.stake); }
export function marketMonday(s) {
  const m = s.market; if (!m) return; mend(s);
  for (const k in C.STOCKS) {
    const cls = C.STOCK_CLASSES[C.STOCKS[k].cls], change = m.next[k] ?? 0; m.price[k] = Math.max(0.01, r2(m.price[k] * (1 + change))); m.last[k] = change; m.hist[k] = [...m.hist[k], m.price[k]].slice(-26);
    const pos = m.pos[k]; if (pos) { const div = r2(pos.shares * m.price[k] * cls.div); s.clean = r2(s.clean + div); note(s, () => `${k} ${change >= 0 ? 'up' : 'down'} ${+(Math.abs(change) * 100).toFixed(1)}%${div ? ', with a dividend' : ''}.`, div, change < 0 ? 'bad' : 'good'); }
    if (m.short[k] && shortValue(s, k) <= 0) { delete m.short[k]; note(s, `${k} rose too far. The bet against it is gone.`, 0, 'bad'); }
  }
  const x = rand(s); if (m.cycle === 'calm') { if (x < .07) m.cycle = 'bull'; else if (x < .12) m.cycle = 'bear'; } else if (x < .14) m.cycle = 'calm';
  brew(s);
}
