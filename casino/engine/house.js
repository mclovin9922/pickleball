// The house games, the races and the sportsbook. Every price here leans EDGE to the player, tables included.
import { limit, stake, pay } from './casino.js';
import { EVERY } from './config.js';
import { r2, rand } from './life.js';

const fail = (m) => { throw new Error(m); };
export const EDGE = 1.025, TOP = 1000; // TOP: no single bet pays more than this many times its stake
const top = (x) => Math.min(TOP, Math.floor(x * 100 + 1e-6) / 100), int = (s, n) => Math.floor(rand(s) * n);
const mixed = (s, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bet = (s, x) => { if (s.casino.run) fail('Finish the round you are in first.'); x = r2(x); limit(s, x); stake(s, x); return x; };
const live = (s, kind) => (s.casino.run?.kind === kind ? s.casino.run : fail('No round is running.'));

// ---- mines, towers and hi-lo: every safe step raises the multiplier, and you may stop after any of them
export const MINES = [3, 5, 8, 12], TOWER = { easy: ['Easy', 4, 3], mid: ['Medium', 3, 2], hard: ['Hard', 2, 1], mad: ['Brutal', 3, 1] }, FLOORS = 8;
export const minesPays = (m, k) => { let p = 1; for (let i = 0; i < k; i++) p *= (25 - m - i) / (25 - i); return k ? top(EDGE / p) : 1; };
export const towerPays = (level, k) => (k ? top(EDGE * (TOWER[level][1] / TOWER[level][2]) ** k) : 1);
/** Aces low, 0 to 12. Ties go to you, except on an ace or a king, where that would never lose. */
export const hiloOdds = (r) => ({ up: r === 0 ? 12 / 13 : (13 - r) / 13, down: r === 12 ? 12 / 13 : (r + 1) / 13 });
export const multiple = (g) => (g.kind === 'mines' ? minesPays(g.mines, g.open.length) : g.kind === 'towers' ? towerPays(g.level, g.path.length) : g.steps ? top(EDGE / g.p) : 1);
export function startRun(s, kind, amount, o) {
  const x = bet(s, amount);
  s.casino.run = kind === 'mines' ? { kind, bet: x, mines: MINES.includes(o) ? o : fail('No such board.'), open: [] } : kind === 'towers' ? { kind, bet: x, level: TOWER[o] ? o : fail('No such tower.'), path: [] } : { kind, bet: x, cards: [int(s, 52)], p: 1, steps: 0 };
  return s.casino.run;
}
const stop = (s, back, extra) => { const g = s.casino.run; s.casino.run = null; pay(s, back); return { ...extra, game: g, total: g.bet, back }; };
export const canCash = (g) => !!g && (g.open?.length || g.path?.length || g.steps) > 0;
export function cash(s) { const g = s.casino.run; if (!canCash(g)) fail('Nothing to cash out yet.'); return stop(s, r2(g.bet * multiple(g)), { m: multiple(g) }); }
/** One step. Returns null while the round goes on, or how it ended. */
export function pick(s, i) {
  const g = s.casino.run || fail('No round is running.');
  if (g.kind === 'mines') {
    if (!(i >= 0 && i < 25) || g.open.includes(i)) fail('Pick a covered square.'); const rest = [...Array(25).keys()].filter((c) => c !== i && !g.open.includes(c)), hit = rand(s) < g.mines / (25 - g.open.length);
    if (hit) return stop(s, 0, { hit: i, bombs: [i, ...mixed(s, rest).slice(0, g.mines - 1)] });
    g.open.push(i); return g.open.length === 25 - g.mines || multiple(g) >= TOP ? cash(s) : null;
  }
  if (g.kind === 'towers') {
    const [, n, safe] = TOWER[g.level]; if (!(i >= 0 && i < n)) fail('Pick a door.'); if (rand(s) >= safe / n) return stop(s, 0, { hit: i });
    g.path.push(i); return g.path.length === FLOORS || multiple(g) >= TOP ? cash(s) : null;
  }
  const r = g.cards.at(-1) % 13, p = hiloOdds(r)[i] || fail('Higher or lower?'), c = int(s, 52), q = c % 13; g.cards.push(c);
  const won = i === 'up' ? (r === 0 ? q > 0 : q >= r) : r === 12 ? q < 12 : q <= r; if (!won) return stop(s, 0, { hit: c });
  g.p *= p; g.steps++; return multiple(g) >= TOP ? cash(s) : null;
}

// ---- crash: the line goes up until it does not
export const CRASH = { first: 1.1 };
export function crash(s, amount) { const x = bet(s, amount); s.casino.run = { kind: 'crash', bet: x, at: Math.min(TOP, Math.max(1, Math.floor(EDGE / (1 - rand(s)) * 100) / 100)) }; return s.casino.run; }
export function jump(s, m) { const g = live(s, 'crash'); m = Math.floor(m * 100) / 100; if (m < CRASH.first) fail('Not yet.'); return m > g.at ? burst(s) : stop(s, r2(g.bet * m), { m }); }
export const burst = (s) => { live(s, 'crash'); return stop(s, 0); };

// ---- one-shot games
/** Twelve pegs, thirteen buckets: the edge first, the middle last. */
export const PLINKO = { low: ['Low', [10, 3, 1.6, 1.5, 1.1, 1, .6]], mid: ['Medium', [33, 11, 4, 2.1, 1.1, .6, .4]], high: ['High', [170, 24, 8.4, 2, .8, .2, .2]] };
export const bucket = (risk, i) => PLINKO[risk][1][Math.min(i, 12 - i)];
export function plinko(s, amount, risk) { const x = bet(s, amount), path = Array.from({ length: 12 }, () => int(s, 2)), at = path.reduce((a, b) => a + b, 0), m = bucket(risk, at), back = r2(x * m); pay(s, back); return { path, at, m, total: x, back }; }
export const dicePays = (chance) => top(EDGE / (chance / 100));
/** Rolls 0.00 to 99.99. `chance` is the per cent you win at, over or under. */
export function dice(s, amount, chance, over) { if (!(chance >= 2 && chance <= 90)) fail('Between 2 and 90.'); const x = bet(s, amount), n = int(s, 10000) / 100, won = over ? n >= 100 - chance : n < chance, back = won ? r2(x * dicePays(chance)) : 0; pay(s, back); return { n, won, total: x, back }; }
const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
export const KENO = { size: 40, drawn: 10, most: 8 }, kenoChance = (k, h) => choose(k, h) * choose(40 - k, 10 - h) / choose(40, 10);
/** What k picks pay for 0..k hits. Rarer hits pay more, and the whole line returns EDGE. */
export const kenoPays = (k) => {
  const from = Math.ceil(k / 2), raw = Array.from({ length: k + 1 }, (_, h) => (h < from ? 0 : kenoChance(k, h) ** -.72)), at = (z) => raw.map((x) => Math.min(TOP, x * z)), back = (z) => at(z).reduce((t, x, h) => t + x * kenoChance(k, h), 0);
  let lo = 0, hi = 50; for (let i = 0; i < 50; i++) { const z = (lo + hi) / 2; if (back(z) < EDGE) lo = z; else hi = z; } // the cap takes from the top prize, so the others make up for it
  return at(lo).map((v) => (v < 20 ? Math.floor(v * 100 + 1e-6) / 100 : Math.floor(v + 1e-6)));
};
export function keno(s, amount, picks) { if (!picks.length || picks.length > KENO.most) fail(`Pick 1 to ${KENO.most} numbers.`); const x = bet(s, amount), drawn = mixed(s, [...Array(40).keys()]).slice(0, 10), hits = picks.filter((p) => drawn.includes(p)).length, m = kenoPays(picks.length)[hits], back = r2(x * m); pay(s, back); return { drawn, hits, m, total: x, back }; }

// ---- the races: six runners, win or place (first two)
const HORSES = ['Midnight Alibi', 'Tax Season', 'Second Mortgage', 'Quiet Money', 'Her Majesty’s Bail', 'Loose Change', 'Concrete Shoes', 'Sunday Widow', 'Borrowed Time', 'Plan B', 'Velvet Rope', 'The Accountant', 'No Comment', 'Broken Clock', 'Paper Trail', 'Old Flame', 'Cold Coffee', 'Left at the Altar'];
export const SILKS = ['#a8302a', '#33608f', '#c98a35', '#2f7f5a', '#8a6db0', '#dfe5e6'];
export function field(s) { return s.casino.field ||= { names: mixed(s, HORSES).slice(0, 6), w: mixed(s, [9, 6, 4.2, 3, 2, 1.2]).map((x) => x * (.75 + rand(s) * .5)) }; }
export const winChance = (f, i) => f.w[i] / f.w.reduce((a, b) => a + b, 0);
export const placeChance = (f, i) => { const sum = f.w.reduce((a, b) => a + b, 0); return f.w.reduce((t, w, j) => (j === i ? t : t + w / sum * f.w[i] / (sum - w)), winChance(f, i)); };
/** Total back per $1. */
export const racePays = (f, key) => top(EDGE / (key[0] === 'w' ? winChance(f, +key[1]) : placeChance(f, +key[1])));
/** In a life with a clock, races and games are only run on the big nights. Returns how many days away the next one is. */
export const dark = (s) => (s.clock == null ? 0 : (EVERY - s.day % EVERY) % EVERY);
const lit = (s) => { const n = dark(s); if (n) throw new Error(`Nothing is running. The next card is in ${n} day${n > 1 ? 's' : ''}.`); };
export function race(s, bets) {
  lit(s);
  const f = field(s), list = Object.entries(bets).filter(([, x]) => x > 0), total = bet(s, list.reduce((t, [, x]) => t + x, 0)), order = [], left = [0, 1, 2, 3, 4, 5];
  while (left.length) { let x = rand(s) * left.reduce((t, i) => t + f.w[i], 0), k = 0; while (k < left.length - 1 && (x -= f.w[left[k]]) > 0) k++; order.push(left.splice(k, 1)[0]); }
  const back = r2(list.reduce((t, [k, x]) => t + (order.indexOf(+k[1]) < (k[0] === 'w' ? 1 : 2) ? x * racePays(f, k) : 0), 0)); pay(s, back); s.casino.field = null; return { order, field: f, total, back };
}

// ---- the sportsbook: five games a card, one slip, one to five legs
const CITY = ['Harbor', 'Eastport', 'Ironvale', 'Calder', 'Brightwater', 'Northgate', 'Saltmarsh', 'Vantor', 'Kingsmere', 'Dunmoor', 'Redcliff', 'Oakhaven', 'Millbrook', 'Stonebridge'], NICK = ['Foxes', 'Anchors', 'Royals', 'Hammers', 'Comets', 'Wolves', 'Saints', 'Pilots', 'Ravens', 'Bricks', 'Kings', 'Hornets'];
const SPORT = { basketball: ['Basketball', 88, 24], football: ['Football', 10, 21], hockey: ['Hockey', 1, 4], baseball: ['Baseball', 1, 6], soccer: ['Soccer', 0, 3] };
export const LEG = 1.02;
export function slate(s) { if (!s.casino.slate) { const c = mixed(s, CITY), n = mixed(s, NICK); s.casino.slate = Object.keys(SPORT).map((k, i) => { const a = .28 + rand(s) * .44, d = k === 'soccer' ? .24 : 0; return { sport: k, home: `${c[i * 2]} ${n[i * 2]}`, away: `${c[i * 2 + 1]} ${n[i * 2 + 1]}`, p: [a * (1 - d), (1 - a) * (1 - d), ...(d ? [d] : [])] }; }); } return s.casino.slate; }
export const sportName = (g) => SPORT[g.sport][0];
export const legPays = (g, side) => Math.floor(LEG / g.p[side] * 100) / 100;
export const slipPays = (card, legs) => Math.min(TOP, r2(Object.entries(legs).reduce((t, [i, side]) => t * legPays(card[i], side), 1)));
/** legs: { game: side }, side 0 home, 1 away, 2 draw. All of them have to come in. */
export function sports(s, amount, legs) {
  lit(s);
  const card = slate(s), n = Object.keys(legs).length; if (!n) fail('Pick a winner first.'); const x = bet(s, amount);
  const results = card.map((g) => { const [, lo, span] = SPORT[g.sport], u = rand(s), side = u < g.p[0] ? 0 : u < g.p[0] + g.p[1] ? 1 : 2, a = lo + int(s, span), b = a + 1 + int(s, Math.max(1, Math.round(span / 2))); return { side, score: side === 2 ? [a, a] : side ? [a, b] : [b, a] }; });
  const won = Object.entries(legs).every(([i, side]) => results[i].side === side), m = slipPays(card, legs), back = won ? r2(x * m) : 0; pay(s, back); s.casino.slate = null; return { card, results, won, m, total: x, back };
}
