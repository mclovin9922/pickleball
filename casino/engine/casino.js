// Casino games and the laundering rule. Stakes leave the state when a bet is made; whatever a game
// returns lands in `chips`, which turn into clean cash on the way out the door.
import { law } from './politics.js';
import { perks } from './empire.js';
import { mod } from './self.js';
import { tableMood } from './fate.js';
import { SLOT, ODDS, NUMBER, CHEAT, WAR, WATCH, HIGH } from './config.js';
import { r2, rand, dirtyTotal, note, usd } from './life.js';
import { quarter, areaOf, night } from './saga.js';

const fail = (m) => { throw new Error(m); };
export const bankroll = (s) => r2(dirtyTotal(s) + s.casino.chips + s.clean);

/** What you are up at this casino tonight, counting earlier visits. */
const here = (s) => (s.tonight?.day === s.day && s.tonight.home === areaOf(s) ? s.tonight : null);
export const upTonight = (s) => r2((here(s)?.won || 0) + (s.casino.inside ? bankroll(s) - s.casino.start : 0));
export const watchLine = (s) => floorMax(s) * WATCH * (isHigh(s) ? HIGH.watch : 1);
/** Have they decided you are an advantage player? The tester's code is let off. */
export const shownOut = (s) => !s.cheat && (!!here(s)?.out || upTonight(s) > watchLine(s));

/** The card for the high-limit room: earned by betting often and betting enough, and good at every casino after that. */
export const newCard = () => ({ n: 0, w: 0, card: false });
export const isHigh = (s) => !!s.high.card;
export const canJoin = (s) => !s.high.card && s.high.n >= HIGH.rounds && s.high.w >= HIGH.limits;
export function join(s) { if (!canJoin(s)) fail('He looks at the list, and then at you.'); s.high.card = true; note(s, 'Your name is on the list for the high-limit room.', 0, 'casino'); }

export function enter(s, high = false) { if (high && !isHigh(s)) fail('That room is for members.'); if (!s.cheat && here(s)?.out) fail(`${quarter(s).casino} will not deal to you again tonight.`); s.casino.inside = true; s.casino.high = high; s.casino.chips = 0; s.casino.start = bankroll(s); if (s.clock == null) note(s, 'Walked into the casino.', 0, 'casino'); }
export function leave(s) {
  if (s.casino.bj && !s.casino.bj.over) fail('Finish your blackjack hand first.');
  if (s.casino.war) fail('Settle your war hand first.'); if (s.casino.run) fail('Finish the round you are in first.');
  const barred = shownOut(s), won = upTonight(s), out = s.casino.chips, diff = r2(bankroll(s) - s.casino.start);
  s.clean = r2(s.clean + out); s.table = r2(s.table + diff); tableMood(s, diff, s.casino.start);
  night(s, won, barred); s.casino = { inside: false, chips: 0, bj: null, war: null }; s.tonight = { day: s.day, home: areaOf(s), won, out: barred };
  if (diff || out || barred || s.clock == null) note(s, () => `${barred ? `${quarter(s).casino} called you an advantage player and asked you to leave,` : (s.clock == null ? 'Left the casino' : 'Stepped away from the table')} ${diff >= 0 ? 'up' : 'down'} ${usd(Math.abs(diff))}.`, out, 'casino');
  return { out, diff, barred, won };
}
/** What Monday pays back if the week ends `net` down at the tables. */
export const rakeback = (net, s) => r2(Math.max(0, -net) * ODDS.rakeback * (s ? mod(s, 'rake') : 1));
export function rakebackMonday(s) {
  const back = rakeback(s.table, s); s.table = 0;
  if (back) { s.clean = r2(s.clean + back); note(s, 'Rakeback from the casino on last week’s losses.', back, 'casino'); }
}
/** The house limit: the most you may put on one round. Doubling and splitting may go past it. */
export const floorMax = (s) => Math.round(quarter(s).max * perks(s).limit * (law(s, 'gaming') ? 5 : 1));
/** The limit where you are sitting. */
export const maxBet = (s) => floorMax(s) * (s.casino.high ? HIGH.bet : 1);
export const limit = (s, x) => { if (shownOut(s)) fail('They have stopped dealing to you. Cash out.'); if (x > maxBet(s)) fail(`The limit at ${quarter(s).casino} is ${usd(maxBet(s))} a round.`); };
/** Dirty money goes first, then chips already won, then clean cash. */
export function stake(s, amount) {
  amount = r2(amount);
  if (!s.casino.inside) fail('Enter the casino first.');
  if (!(amount > 0)) fail('Place a bet first.');
  if (amount > bankroll(s)) fail(`You only have ${usd(bankroll(s))} to play with.`);
  let left = amount;
  const from = (obj, key) => { const x = Math.min(left, obj[key]); obj[key] = r2(obj[key] - x); left = r2(left - x); };
  s.high.n++; s.high.w = r2(s.high.w + amount / floorMax(s));
  from(s.dirty, 'gun'); from(s.dirty, 'drug'); from(s.dirty, 'loose'); from(s.casino, 'chips'); from(s, 'clean');
}
export const pay = (s, amount) => { s.casino.chips = r2(s.casino.chips + amount); };

// ---- cards: 0..51, rank = c % 13 (0 is the ace), suit = floor(c / 13)
export const rankOf = (c) => c % 13;
function draw(s, used, decks) { // without replacement from a freshly shuffled shoe
  let i; do i = Math.floor(rand(s) * 52 * decks); while (used.includes(i));
  used.push(i); return i % 52;
}

// ---- roulette, single zero
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colour = (n) => (n === 0 ? 'zero' : REDS.has(n) ? 'red' : 'black');
/** Bet keys: n0..n36, red, black, odd, even, low, high, d1..d3 (dozens), c1..c3 (columns). */
export function covers(key, n) {
  if (key[0] === 'n') return n === +key.slice(1);
  if (n === 0) return false;
  switch (key) {
    case 'red': case 'black': return colour(n) === key;
    case 'odd': return n % 2 === 1; case 'even': return n % 2 === 0;
    case 'low': return n <= 18; case 'high': return n > 18;
  }
  return key[0] === 'd' ? Math.ceil(n / 12) === +key[1] : (n - 1) % 3 + 1 === +key[1];
}
export const COVER = 12; // most numbers one spin can cover, in chapters
export const isInside = (key) => /^n\d/.test(key);
export const oddsOf = (key) => (isInside(key) ? NUMBER - 1 : /^[dc]\d/.test(key) ? 2 : 1);
/** Total returned per $1 on `key` when the ball lands on n. */
export const returns = (key, n) => (covers(key, n) ? oddsOf(key) + 1 : n === 0 && !isInside(key) ? ODDS.zero : 0);
export function roulette(s, bets) {
  const list = Object.entries(bets).filter(([, a]) => a > 0), total = r2(list.reduce((t, [, a]) => t + a, 0));
  for (const inside of [true, false]) limit(s, r2(list.reduce((t, [k, a]) => t + (isInside(k) === inside ? a : 0), 0))); // each side of the table has its own limit
  if (s.saga && list.filter(([k]) => isInside(k)).length > COVER) fail(`House rules: ${COVER} numbers a spin.`);
  stake(s, total);
  const n = Math.floor(rand(s) * 37);
  const back = r2(list.reduce((t, [k, a]) => t + a * returns(k, n), 0));
  pay(s, back);
  return { n, total, back };
}

// ---- blackjack: 6 decks shuffled every hand, dealer stands on soft 17 and peeks, a natural pays 9:4,
// double any two cards, split to four hands, double after split, split aces take one card
export function handValue(cards) {
  let t = 0, aces = 0;
  for (const c of cards) { const r = rankOf(c); if (r === 0) { aces++; t += 11; } else t += Math.min(r + 1, 10); }
  while (t > 21 && aces) { t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}
const natural = (cards) => cards.length === 2 && handValue(cards).total === 21;
/** The most you may put on each side bet. Side bets sit outside the round's limit. */
export const sideMax = (s) => Math.floor(maxBet(s) / 2);
export const SIDES = { pair: 'Pairs', straight: 'Straight' };
/** Your first two cards: a perfect pair (rank and suit) 27, same colour 13, mixed 7. */
export function pairPays([a, b]) {
  if (rankOf(a) !== rankOf(b)) return [0, 'No pair']; const x = Math.floor(a / 13), y = Math.floor(b / 13);
  return x === y ? [27, 'Perfect pair'] : x % 2 === y % 2 ? [13, 'Coloured pair'] : [7, 'Mixed pair'];
}
/** Your first two cards and the dealer's face-up card in a row, ace high or low, pays 30. */
export function straightPays(cards) {
  const run = (v) => { v.sort((a, b) => a - b); return v[1] === v[0] + 1 && v[2] === v[1] + 1; }, r = cards.map(rankOf);
  return run([...r]) || run(r.map((x) => x || 13)) ? [30, 'Straight'] : [0, 'No straight'];
}
export function bjDeal(s, bet, sides = {}) {
  if (s.casino.bj && !s.casino.bj.over) fail('Hand in progress.');
  bet = r2(bet); limit(s, bet); const extra = Object.keys(SIDES).map((k) => [k, r2(sides[k] || 0)]).filter(([, x]) => x > 0);
  for (const [k, x] of extra) if (x > sideMax(s)) fail(`The limit on ${SIDES[k].toLowerCase()} is ${usd(sideMax(s))}.`);
  if (!(bet > 0)) fail('Place your main bet first.');
  stake(s, r2(bet + extra.reduce((t, [, x]) => t + x, 0)));
  const used = [], c = () => draw(s, used, 6);
  const p1 = c(), d1 = c(), p2 = c(), d2 = c();
  const g = s.casino.bj = { used, dealer: [d1, d2], hands: [{ cards: [p1, p2], bet, done: false }], at: 0, over: false, staked: bet, main: bet, back: 0, side: {} };
  for (const [k, x] of extra) { const [odds, name] = k === 'pair' ? pairPays([p1, p2]) : straightPays([p1, p2, d1]); g.side[k] = { bet: x, back: odds ? r2(x * (odds + 1)) : 0, name }; pay(s, g.side[k].back); }
  if (natural(g.dealer) || natural(g.hands[0].cards)) settle(s, g);
  return g;
}
export function bjOptions(s) {
  const g = s.casino.bj; if (!g || g.over) return {};
  const h = g.hands[g.at], two = h.cards.length === 2, afford = bankroll(s) >= h.bet;
  const val = (c) => Math.min(rankOf(c), 9);
  return { hit: true, stand: true, double: two && afford, split: two && afford && g.hands.length < 4 && val(h.cards[0]) === val(h.cards[1]) };
}
export function bjAct(s, move) {
  const g = s.casino.bj;
  if (!bjOptions(s)[move]) fail('You cannot do that now.');
  const h = g.hands[g.at], c = () => draw(s, g.used, 6);
  if (move === 'hit') h.cards.push(c());
  if (move === 'stand') h.done = true;
  if (move === 'double') { stake(s, h.bet); g.staked = r2(g.staked + h.bet); h.bet = r2(h.bet * 2); h.cards.push(c()); h.done = true; }
  if (move === 'split') {
    stake(s, h.bet); g.staked = r2(g.staked + h.bet);
    const aces = rankOf(h.cards[0]) === 0, other = { cards: [h.cards.pop()], bet: h.bet, done: false };
    h.cards.push(c()); other.cards.push(c());
    if (aces) h.done = other.done = true;
    g.hands.splice(g.at + 1, 0, other);
  }
  for (const x of g.hands) if (handValue(x.cards).total >= 21) x.done = true;
  while (g.at < g.hands.length && g.hands[g.at].done) g.at++;
  if (g.at >= g.hands.length) settle(s, g);
  return g;
}
function settle(s, g) {
  g.over = true; g.at = -1;
  const bj = g.hands.length === 1 && natural(g.hands[0].cards), dbj = natural(g.dealer);
  if (!bj && !dbj && g.hands.some((h) => handValue(h.cards).total <= 21)) while (handValue(g.dealer).total < 17) g.dealer.push(draw(s, g.used, 6));
  const d = handValue(g.dealer).total;
  for (const h of g.hands) {
    const p = handValue(h.cards).total; let mult;
    if (bj && !dbj) { h.result = 'Blackjack'; mult = ODDS.natural; }
    else if (p > 21) { h.result = 'Bust'; mult = 0; }
    else if (dbj && !bj) { h.result = 'Dealer blackjack'; mult = 0; }
    else if (d > 21 || p > d) { h.result = 'Win'; mult = 2; }
    else if (p === d) { h.result = 'Push'; mult = 1; }
    else { h.result = 'Lose'; mult = 0; }
    g.back = r2(g.back + h.bet * mult);
  }
  pay(s, g.back);
}

// ---- baccarat: 8 decks, player pays 1.09:1, banker 1.03:1, tie 9.8:1 and pushes the other two
const pts = (cards) => cards.reduce((t, c) => t + (rankOf(c) < 9 ? rankOf(c) + 1 : 0), 0) % 10;
export function baccarat(s, bets) { // { player, banker, tie }
  const { player = 0, banker = 0, tie = 0 } = bets, total = r2(player + banker + tie);
  limit(s, total); stake(s, total);
  const used = [], c = () => draw(s, used, 8);
  const p = [c()], b = [c()]; p.push(c()); b.push(c());
  if (pts(p) < 8 && pts(b) < 8) {
    let third = null;
    if (pts(p) <= 5) { const x = c(); p.push(x); third = pts([x]); }
    const v = pts(b);
    const hit = third === null ? v <= 5
      : v <= 2 || (v === 3 && third !== 8) || (v === 4 && third >= 2 && third <= 7) || (v === 5 && third >= 4 && third <= 7) || (v === 6 && third >= 6 && third <= 7);
    if (hit) b.push(c());
  }
  const pt = pts(p), bt = pts(b), winner = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
  const back = r2(winner === 'player' ? player * ODDS.player : winner === 'banker' ? banker * ODDS.banker : tie * ODDS.tie + player + banker);
  pay(s, back);
  return { p, b, pt, bt, winner, total, back };
}

// ---- slots
const REEL = SLOT.symbols.flatMap((x) => Array(x.weight).fill(x.id));
const PAYS = Object.fromEntries(SLOT.symbols.map((x) => [x.id, x]));
export function slotMultiple(r) {
  if (r[0] === r[1] && r[1] === r[2]) return PAYS[r[0]].pay;
  const two = r.find((x, i) => r.indexOf(x) !== i); return two ? PAYS[two].pair : 0;
}
export function slots(s, bet) {
  limit(s, bet); stake(s, bet);
  const reels = [0, 0, 0].map(() => REEL[Math.floor(rand(s) * REEL.length)]);
  const back = r2(bet * slotMultiple(reels)); pay(s, back);
  return { reels, total: bet, back };
}

// ---- casino war: 6 decks, ace high. On a tie, surrender half or match the bet and go to war.
const high = (c) => (rankOf(c) + 12) % 13;
const TIE = 23 / 311; // two cards of one rank from six decks
export const warPays = (s) => ((s.cheat ? CHEAT : WAR).pays);
/** Two cards, the higher one to the player `p` of the time. */
function flip(s, used, p) { const a = draw(s, used, 6), b = draw(s, used, 6), mine = rand(s) < p; return (high(a) > high(b)) === mine ? [a, b] : [b, a]; }
export function war(s, bet) {
  if (s.casino.war) fail('Settle the tie first.');
  bet = r2(bet); limit(s, bet); stake(s, bet);
  const used = [], [p, d] = flip(s, used, (s.cheat ? CHEAT : WAR).win);
  if (high(p) === high(d)) { s.casino.war = { used, p, d, bet }; return { p, d, tie: true, total: bet, back: 0 }; }
  const back = high(p) > high(d) ? r2(bet * (warPays(s) + 1)) : 0; pay(s, back);
  return { p, d, total: bet, back };
}
export function warTie(s, fight) {
  const w = s.casino.war || fail('No tie to settle.');
  if (!fight) { const back = r2(w.bet / 2); pay(s, back); s.casino.war = null; return { p: w.p, d: w.d, total: w.bet, back, gaveUp: true }; }
  stake(s, w.bet);
  const [p, d] = flip(s, w.used, ((s.cheat ? CHEAT : WAR).win - TIE) / (1 - TIE)); // a second tie wins too, and counts in the win rate
  const back = high(p) >= high(d) ? r2(w.bet * 2 * (warPays(s) + 1)) : 0; // both bets pay
  pay(s, back); s.casino.war = null;
  return { p, d, total: r2(w.bet * 2), back };
}
