// The casino floor. Each game has a view (HTML) and actions; money only ever moves in engine/casino.js.
import * as K from '../engine/casino.js';
import { SLOT, HOMES } from '../engine/config.js';
import { usd, r2, dirtyTotal } from '../engine/life.js';
import { wheel, angleFor, cards, symbol } from './art.js';

const T = { game: 'roulette', chip: 10, bets: {}, last: {}, n: null, res: null, side: 'banker', reels: ['cherry', 'seven', 'bell'], busy: false };
/** Six chip sizes, ending at the table's limit. */
const chips = (max) => { const o = []; for (let k = 1; k <= max; k *= 10) o.push(k, k * 2.5, k * 5); return [...o.filter((x) => x < max && x !== 2.5).slice(-5), max]; };
const short = (x) => { const [n, u] = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k'], [1, '']].find(([m]) => x >= m) || [1, '']; return +(x / n).toFixed(x / n < 10 ? 1 : 0) + u; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const total = () => r2(Object.values(T.bets).reduce((a, b) => a + b, 0));
const GAMES = { roulette: 'Roulette', blackjack: 'Blackjack', baccarat: 'Baccarat', slots: 'Slots', war: 'War' };
export const locked = (s) => (T.busy || (s.casino.bj && !s.casino.bj.over) || s.casino.war);

const outcome = (r, text) => `<div class="result" aria-live="polite">${r ? `<span class="big">${r.back > r.total ? `+${usd(r2(r.back - r.total))}` : r.back === r.total ? 'Push' : `-${usd(r2(r.total - r.back))}`}</span><span>${text}</span>` : text || ''}</div>`;
const amount = (s, off) => `${chips(K.maxBet(s)).map((c) => `<button class="chip" data-act="chip" data-v="${c}" aria-pressed="${T.chip === c}" ${off ? 'disabled' : ''}>${short(c)}</button>`).join('')}
  <label><span>Bet</span><input id="bet" inputmode="decimal" value="${T.chip}" ${off ? 'disabled' : ''}></label>
  <button data-act="allin" ${off ? 'disabled' : ''}>${(dirtyTotal(s) || K.bankroll(s)) > K.maxBet(s) ? 'Max' : dirtyTotal(s) ? 'All dirty' : 'All in'}</button>`;

function roulette(s) {
  const cell = (k, cls, label, st = '') => `<button class="${cls} ${T.n !== null && /^n/.test(k) && +k.slice(1) === T.n ? 'hit' : ''}" style="${st}" data-act="place" data-v="${k}" aria-label="Bet on ${label}">${label}${T.bets[k] ? `<span class="placed">${short(T.bets[k])}</span>` : ''}</button>`;
  let b = cell('n0', 'z', '0');
  for (let n = 1; n <= 36; n++) b += cell('n' + n, 'n ' + (K.colour(n) === 'red' ? 'r' : 'k'), n, `--r:${Math.floor((n - 1) / 3)};--c:${(n - 1) % 3}`);
  for (let i = 0; i < 3; i++) b += cell('d' + (i + 1), 'o d', ['1st 12', '2nd 12', '3rd 12'][i], `--i:${i}`) + cell('c' + (i + 1), 'o c', '2:1', `--i:${i}`);
  const outs = [['low', '1-18', 'o'], ['even', 'Even', 'o'], ['red', 'Red', 'r'], ['black', 'Black', 'k'], ['odd', 'Odd', 'o'], ['high', '19-36', 'o']].map(([k, l, c]) => cell(k, c, l)).join('');
  const r = T.res;
  return `<h2>Roulette</h2>   <div class="rou"><div id="wheel">${wheel(T.n === null ? 0 : angleFor(T.n))}</div><div><div class="board">${b}</div><div class="outs">${outs}</div></div></div>
   ${outcome(r, r ? `${r.n} ${K.colour(r.n) === 'zero' ? '' : K.colour(r.n)}` : 'Pick a chip, then tap the table.')}
   <div class="bets">${amount(s)}<button class="go" data-act="spin" ${total() ? '' : 'disabled'}>Spin ${total() ? usd(total()) : ''}</button>${total() || !Object.keys(T.last).length ? `<button data-act="clear" ${total() ? '' : 'disabled'}>Clear</button>` : '<button data-act="rebet">Repeat</button>'}</div>`;
}
function blackjack(s) {
  const g = s.casino.bj, live = g && !g.over, o = K.bjOptions(s), say = (c) => { const v = K.handValue(c); return (v.soft && v.total < 21 ? 'soft ' : '') + v.total; };
  return `<h2>Blackjack</h2><p class="soft">Blackjack pays 3 to 2. Dealer stands on soft 17. Double any two cards, split up to four hands.</p>
   <h3>Dealer ${g ? (live ? 'shows ' + say([g.dealer[0]]) : say(g.dealer)) : ''}</h3>${g ? cards(g.dealer, live) : '<div class="cards"></div>'}
   <div class="hands">${g ? g.hands.map((h, i) => `<div class="hand ${live && i === g.at ? 'act' : ''}"><h3>${g.hands.length > 1 ? `Hand ${i + 1}` : 'You'}: ${say(h.cards)}${h.result ? `, ${h.result.toLowerCase()}` : ''} <span class="soft small">${usd(h.bet)}</span></h3>${cards(h.cards)}</div>`).join('') : '<div><h3>You</h3><div class="cards"></div></div>'}</div>
   ${g?.over ? outcome({ total: g.staked, back: g.back }, g.hands.map((h) => h.result).join(', ')) : outcome(null, live ? 'Your move.' : 'Set a bet and deal.')}
   <div class="bets">${live ? ['hit', 'stand', 'double', 'split'].map((m) => `<button class="${m === 'hit' ? 'go' : ''}" data-act="bj" data-v="${m}" ${o[m] ? '' : 'disabled'}>${m[0].toUpperCase() + m.slice(1)}</button>`).join('') : amount(s) + '<button class="go" data-act="deal">Deal</button>'}</div>`;
}
function baccarat(s) {
  const r = T.res;
  return `<h2>Baccarat</h2><p class="soft">Player pays 1 to 1, banker 0.95 to 1 after commission, tie 8 to 1.</p>
   <div class="hands"><div><h3>Player ${r ? r.pt : ''}</h3>${r ? cards(r.p) : '<div class="cards"></div>'}</div><div><h3>Banker ${r ? r.bt : ''}</h3>${r ? cards(r.b) : '<div class="cards"></div>'}</div></div>
   ${outcome(r, r ? (r.winner === 'tie' ? 'Tie' : `${r.winner[0].toUpperCase() + r.winner.slice(1)} wins`) : 'Set a bet, then choose a side.')}
   <div class="bets">${amount(s)}${['player', 'banker', 'tie'].map((k) => `<button class="go" data-act="bac" data-v="${k}">Bet ${k}</button>`).join('')}</div>`;
}
function slotsView(s) {
  const r = T.res;
  return `<h2>Slots</h2><p class="soft">Three of a kind pays the amount shown per $1. Returns 92.2% over the long run.</p>
   <div class="reels" id="reels">${T.reels.map((x) => `<div>${symbol(x)}</div>`).join('')}</div>
   <div class="pays">${SLOT.symbols.map((x) => `<span>${symbol(x.id)} ${x.pay}</span>`).join('')}<span>any two ${symbol('cherry')} ${SLOT.twoCherries}</span></div>
   ${outcome(r, r ? (r.back ? 'Winner' : 'No match') : 'Set a bet and pull.')}<div class="bets">${amount(s)}<button class="go" data-act="pull">Pull</button></div>`;
}
function warView(s) {
  const w = s.casino.war, r = T.res, c = w || r;
  return `<h2>War</h2><p class="soft">High card wins even money. On a tie, give up half or match your bet: win or tie the next card and the raise pays 1 to 1.</p>
   <div class="hands"><div><h3>You</h3>${c ? cards([c.p]) : '<div class="cards"></div>'}</div><div><h3>Dealer</h3>${c ? cards([c.d]) : '<div class="cards"></div>'}</div></div>
   ${w ? outcome(null, `Tie. ${usd(w.bet)} on the table.`) : outcome(r, r ? (r.gaveUp ? 'You gave up half' : r.back ? 'You win' : 'Dealer wins') : 'Set a bet and flip.')}
   <div class="bets">${w ? `<button class="go" data-act="fight" ${K.bankroll(s) < w.bet ? 'disabled' : ''}>Go to war for ${usd(w.bet)}</button><button data-act="yield">Give up half</button>` : amount(s) + '<button class="go" data-act="flip">Flip</button>'}</div>`;
}
const VIEW = { roulette, blackjack, baccarat, slots: slotsView, war: warView };

export function floor(s) {
  if (s.casino.bj && !s.casino.bj.over) T.game = 'blackjack'; if (s.casino.war) T.game = 'war';
  const d = dirtyTotal(s), h = HOMES[s.home];
  return `<div class="floor d${s.home}"><header class="hud"><div class="cash"><div class="dirt"><span>Dirty</span><b class="big num">${usd(d)}</b></div><div><span>Chips</span><b class="big num">${usd(s.casino.chips)}</b></div><div><span>Clean</span><b class="big num">${usd(s.clean)}</b></div></div>
   <button class="red" data-act="leave" ${locked(s) ? 'disabled' : ''}>Cash out</button></header>
   <nav aria-label="Games">${Object.entries(GAMES).map(([k, n]) => `<button data-act="game" data-v="${k}" ${T.game === k ? 'aria-current="page"' : ''} ${locked(s) && T.game !== k ? 'disabled' : ''}>${n}</button>`).join('')}</nav>
   <p class="hint"><b>${h.casino}</b> ${usd(K.maxBet(s))} limit. ${d ? 'Dirty cash is bet first and leaves clean.' : 'Betting your own money.'}</p><div class="felt t-${T.game}">${VIEW[T.game](s)}</div></div>`;
}

const setChip = (x) => { const v = r2(+String(x).replace(/[$,]/g, '')); if (!(v > 0)) throw new Error('Enter a bet above zero.'); return (T.chip = v); };
export const onInput = (el) => { const v = r2(+el.value.replace(/[$,]/g, '')); if (v > 0) T.chip = v; };
/** Runs a casino action. `draw` re-renders; `save` stores the state before any animation. */
export async function act(s, name, v, draw, save) {
  if (T.busy) return;
  const bet = () => setChip(document.getElementById('bet').value);
  switch (name) {
    case 'game': T.game = v; T.res = null; break;
    case 'chip': T.chip = +v; break;
    case 'allin': T.chip = Math.min(K.maxBet(s), dirtyTotal(s) || K.bankroll(s)); if (T.chip > 0 && T.game === 'roulette') T.bets = {}; break;
    case 'place': { const x = bet(); if (total() + x > K.bankroll(s)) throw new Error(`You only have ${usd(K.bankroll(s))} to play with.`); if (total() + x > K.maxBet(s)) throw new Error(`The limit here is ${usd(K.maxBet(s))} a round.`); T.bets[v] = r2((T.bets[v] || 0) + x); break; }
    case 'clear': T.bets = {}; break;
    case 'rebet': T.bets = { ...T.last }; break;
    case 'spin': {
      const r = K.roulette(s, T.bets); T.last = T.bets; save(); T.busy = true;
      try { await spinTo(document.querySelector('#wheel .spin'), T.n === null ? 0 : angleFor(T.n), r.n); } finally { T.busy = false; }
      T.bets = {}; T.n = r.n; T.res = r; break;
    }
    case 'deal': K.bjDeal(s, bet()); break;
    case 'bj': K.bjAct(s, v); break;
    case 'bac': T.res = K.baccarat(s, { [v]: bet() }); break;
    case 'pull': {
      const r = K.slots(s, bet()); save(); T.busy = true;
      if (!calm()) { const el = [...document.querySelectorAll('#reels div')], ids = SLOT.symbols.map((x) => x.id);
        for (let i = 0; i < 16; i++) { el.forEach((e, k) => { e.innerHTML = symbol(i >= 7 + k * 4 ? r.reels[k] : ids[(i * 5 + k * 2) % 6]); }); await new Promise((f) => setTimeout(f, 65)); } }
      T.busy = false; T.reels = r.reels; T.res = r; break;
    }
    case 'flip': T.res = K.war(s, bet()); break;
    case 'fight': T.res = K.warTie(s, true); break;
    case 'yield': T.res = K.warTie(s, false); break;
    case 'leave': { const r = K.leave(s); T.res = null; T.bets = {}; T.n = null; draw(); return r; }
    default: return;
  }
  draw();
}
export async function spinTo(el, from, n) {
  const to = angleFor(n) - 360 * 5;
  if (!el || calm()) return;
  const a = el.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 2600, easing: 'cubic-bezier(.12,.7,.2,1)', fill: 'forwards' });
  await Promise.race([a.finished, new Promise((f) => setTimeout(f, 3200))]); // a hidden tab can stall animations
}
export const isCasino = (a) => ['game', 'chip', 'allin', 'place', 'clear', 'rebet', 'spin', 'deal', 'bj', 'bac', 'pull', 'flip', 'fight', 'yield', 'leave'].includes(a);
