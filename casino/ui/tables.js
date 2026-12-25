// The casino floor. Each game is a table you put chips on, then one button plays it. Money only moves in engine/casino.js.
import * as K from '../engine/casino.js';
import { SLOT, NUMBER } from '../engine/config.js';
import { usd, r2, dirtyTotal } from '../engine/life.js';
import { quarter, areaOf } from '../engine/saga.js';
import * as H from './house.js';
import { wheel, angleFor, cards, symbol, chip, pile, short } from './art.js';

const GROUPS = { tables: ['Tables', ['roulette', 'blackjack', 'baccarat', 'slots', 'war']], house: ['House games', ['crash', 'mines', 'towers', 'plinko', 'dice', 'hilo', 'keno']], book: ['Races and sport', ['horses', 'sports']] };
const fresh = () => Object.fromEntries(Object.values(GROUPS).flatMap(([, l]) => l).map((k) => [k, {}]));
const T = { game: 'lobby', group: 'tables', chip: 25, bets: fresh(), last: fresh(), past: [], hist: [], road: [], n: null, res: null, seen: {}, hold: null, reels: ['cherry', 'seven', 'bell'], busy: false };
const GAMES = { roulette: 'Roulette', blackjack: 'Blackjack', baccarat: 'Baccarat', slots: 'Slots', war: 'War', ...H.NAMES };
const PLAY = { roulette: 'Spin', blackjack: 'Deal', baccarat: 'Deal', slots: 'Pull', war: 'Flip', ...H.VERBS };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((f) => setTimeout(f, calm() ? 0 : ms));
const sum = (b) => r2(Object.values(b).reduce((a, x) => a + x, 0));
const bets = () => T.bets[T.game];
const solo = () => T.game === 'slots' || T.game === 'war' || H.SOLO.has(T.game); // one place to bet, so tapping a chip bets it
const cap = (s) => K.maxBet(s), isSide = (k) => T.game === 'blackjack' && k !== 'main';
/** What may still go on a spot, by the house limits and by what you have. */
const room = (s, k, b = bets()) => (isSide(k) ? K.sideMax(s) - (b[k] || 0) : cap(s) - (T.game === 'blackjack' ? b.main || 0 : T.game === 'roulette' ? sum(Object.fromEntries(Object.entries(b).filter(([x]) => K.isInside(x) === K.isInside(k)))) : sum(b)));
const left = (s, b = bets()) => r2(K.bankroll(s) - sum(b));
export const locked = (s) => (T.busy || (s.casino.bj && !s.casino.bj.over) || s.casino.war || s.casino.run);

/** Five chips below the limit, or below what you have when that is very little. */
function tray(s) {
  const o = []; for (let k = 1; k <= 1e15; k *= 10) o.push(k, ...(k > 1 ? [k * 2.5] : []), k * 5);
  const under = (top) => o.filter((x) => x < top || x === 1).slice(-5), a = under(cap(s)), b = K.bankroll(s); return b < a[1] ? under(Math.max(b, 1)) : a;
}
const label = (k) => ({ main: 'Your bet', pair: 'Pairs', straight: 'Straight', player: 'Player', banker: 'Banker', tie: 'Tie', red: 'Red', black: 'Black', odd: 'Odd', even: 'Even', low: '1 to 18', high: '19 to 36' }[k] || (k[0] === 'n' ? k.slice(1) : k[0] === 'd' ? ['1st 12', '2nd 12', '3rd 12'][k[1] - 1] : `Column ${k[1]}`));
const spot = (k, odds, x, off, extra = '') => `<button class="spot s-${k}" data-act="place" data-v="${k}" ${off ? 'disabled' : ''} aria-label="${label(k)}, pays ${odds}${x ? `, ${usd(x)} on it` : ''}"><b>${label(k)}</b><small>${odds}</small>${pile(x, T.drop === k)}${extra}</button>`;

/** The line between the table and the chips: a result, or what to do next. */
function message(s, idle) {
  const r = T.busy ? null : T.res; if (!r || sum(bets())) return `<p class="msg" aria-live="polite">${T.busy ? '' : idle}</p>`;
  const net = r2(r.back - r.total); return `<p class="msg ${net > 0 ? 'won' : net < 0 ? 'lost' : ''}" aria-live="polite"><b>${net > 0 ? `+${usd(net)}` : net < 0 ? `-${usd(-net)}` : 'Even'}</b><span>${r.text}</span></p>`;
}
function rail(s) {
  const b = bets(), t = sum(b), again = sum(T.last[T.game]), play = PLAY[T.game], d = r2(dirtyTotal(s) - t), dirt = d > 0 && d < Math.max(room(s, 'main'), T.game === 'roulette' ? room(s, 'n0') : 0) ? d : 0, list = tray(s), off = T.busy ? 'disabled' : ''; if (!list.includes(T.chip) && T.chip !== 'max') T.chip = list[Math.min(1, list.length - 1)];
  const c = (v, art, name) => `<button class="chip" data-act="chip" data-v="${v}" aria-pressed="${!solo() && T.chip === v}" aria-label="${name}" ${off}>${art}</button>`;
  return `<div class="tray" role="group" aria-label="Chips">${list.map((x) => c(x, chip(x), `${usd(x)} chip`)).join('')}${c('max', chip(1, dirt ? 'DIRTY' : 'MAX', true), dirt ? `All your dirty cash, ${usd(dirt)}` : 'As much as the table or your money allows')}</div>
   <div class="ctl"><button data-act="undo" ${T.past.length && !T.busy ? '' : 'disabled'}>Undo</button><button data-act="clear" ${t && !T.busy ? '' : 'disabled'}>Clear</button><button data-act="dbl" ${t && !T.busy ? '' : 'disabled'}>Double</button>
   <button class="play" data-act="deal" ${(t || again) && !T.busy && H.ready(T) ? '' : 'disabled'}>${t || !again ? `${play}${t ? ` for ${usd(t)}` : ''}` : `${play} again, ${usd(again)}`}</button></div>`;
}

function roulette(s) {
  const b = bets(); const cell = (k, cls, text, st = '') => `<button class="${cls} ${T.n !== null && k === 'n' + T.n ? 'hit' : ''}" style="${st}" data-act="place" data-v="${k}" aria-label="${label(k)}${b[k] ? `, ${usd(b[k])} on it` : ''}"><span>${text}</span>${pile(b[k], T.drop === k)}</button>`;
  let h = cell('n0', 'z', '0');
  for (let n = 1; n <= 36; n++) h += cell('n' + n, 'n ' + (K.colour(n) === 'red' ? 'r' : 'k'), n, `--r:${Math.floor((n - 1) / 3)};--c:${(n - 1) % 3}`);
  for (let i = 0; i < 3; i++) h += cell('d' + (i + 1), 'd', label('d' + (i + 1)), `--i:${i}`) + cell('c' + (i + 1), 'c', '2:1', `--i:${i}`);
  h += [['low', '1-18'], ['even', 'Even'], ['red', '<i class="dia"></i>'], ['black', '<i class="dia k"></i>'], ['odd', 'Odd'], ['high', '19-36']].map(([k, l], i) => cell(k, 'e', l, `--i:${i}`)).join('');
  return `<div class="hist" aria-label="Last numbers">${T.hist.length ? T.hist.map((n) => `<i class="${K.colour(n)}">${n}</i>`).join('') : '<span>Last numbers show here</span>'}</div><div class="board">${h}</div>${message(s, sum(b) ? 'Ready when you are.' : `Numbers pay ${NUMBER - 1} to 1. ${s.saga ? `${K.COVER} at most.` : 'On zero, outside bets pay double.'}`)}${rail(s)}`;
}

const say = (c) => { const v = K.handValue(c); return (v.soft && v.total < 21 ? 'soft ' : '') + v.total; };
const tag = (x, cls = '') => `<span class="tag ${cls}">${x}</span>`;
const blank = '<div class="cards empty"><div class="card slot"></div><div class="card slot"></div></div>';
/** Deals only cards this screen has not shown yet. */
function hand(key, list, hide, delay) { const h = cards(list, hide, T.seen[key] || 0, delay); T.seen[key] = hide ? 1 : list.length; return h; }
function blackjack(s) {
  const g = s.casino.bj, live = g && !g.over, o = T.busy ? {} : K.bjOptions(s), b = bets(), first = g && !T.seen.dealer, side = (k) => {
    const x = live || (g && T.busy) ? g.side?.[k] : null, done = g?.side?.[k], show = done && !sum(b) && (live || !T.busy);
    return spot(k, k === 'pair' ? 'Up to 27:1' : '30 to 1', x ? x.bet : b[k], live || T.busy, show ? `<span class="hitmsg ${done.back ? 'yes' : ''}">${done.back ? `${done.name} +${usd(r2(done.back - done.bet))}` : done.name}</span>` : ''); };
  const dealt = g && (live || !sum(b));
  return `<div class="bj"><div class="dealer"><p class="print">Blackjack pays 9 to 4</p><div class="seat">${dealt ? hand('dealer', g.dealer, live, first ? (i) => i * 280 + 140 : (i) => (i - 1) * 420) : blank}${tag(dealt ? (live ? say([g.dealer[0]]) : T.busy ? '…' : say(g.dealer)) : 'Dealer', 'who')}</div><p class="print">Dealer stands on 17</p></div>
   <div class="hands n${dealt ? g.hands.length : 1}">${dealt ? g.hands.map((h, i) => `<div class="seat ${live && i === g.at && g.hands.length > 1 ? 'act' : ''}">${hand('h' + i, h.cards, false, first ? (j) => j * 280 : () => 0)}${tag(`${say(h.cards)}${h.result && !T.busy ? `, ${h.result}` : ''}`, h.result && !T.busy ? (/Win|Blackjack$/.test(h.result) && !/Dealer/.test(h.result) ? 'yes' : h.result === 'Push' ? '' : 'no') : '')}${g.hands.length > 1 ? `<small>${usd(h.bet)}</small>` : ''}</div>`).join('') : `<div class="seat">${blank}</div>`}</div>
   <div class="spots three">${side('pair')}${spot('main', `Up to ${short(cap(s))}`, live || (g && T.busy) ? g.staked : b.main, live || T.busy)}${side('straight')}</div></div>
   ${message(s, live ? (g.hands.length > 1 ? `Hand ${g.at + 1}: your move.` : 'Your move.') : sum(b) ? (b.main ? 'Ready to deal.' : 'Side bets need a main bet too.') : 'Tap a circle to bet. <button class="link" data-act="odds">Side bet odds</button>')}
   ${live ? `<div class="moves">${['hit', 'stand', 'double', 'split'].map((m) => `<button class="${m === 'hit' ? 'play' : ''}" data-act="bj" data-v="${m}" ${o[m] ? '' : 'disabled'}>${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>` : rail(s)}`;
}
function baccarat(s) {
  const r = T.res, b = bets(), show = r?.p && !sum(b), on = T.busy ? T.last.baccarat : b, side = (k, c, t) => `<div class="seat ${show && !T.busy && r.winner === k ? 'act' : ''}"><h3>${label(k)}</h3>${show ? hand(k, c, false, (i) => (i < 2 ? i * 500 + (k === 'banker' ? 250 : 0) : k === 'player' ? 1150 : 1600)) : blank}${tag(show && !T.busy ? t : '–', show && !T.busy && r.winner === k ? 'yes' : '')}</div>`;
  return `<div class="hist road" aria-label="Past winners">${T.road.length ? T.road.map((w) => `<i class="${w}">${w[0].toUpperCase()}</i>`).join('') : '<span>Closest to 9 wins. Past winners show here</span>'}</div><div class="bac"><div class="hands two">${side('player', r?.p, r?.pt)}${side('banker', r?.b, r?.bt)}</div>
   <div class="spots three">${spot('player', '1.09 to 1', on.player, T.busy)}${spot('tie', '9.8 to 1', on.tie, T.busy)}${spot('banker', '1.03 to 1', on.banker, T.busy)}</div></div>${message(s, sum(b) ? 'Ready to deal.' : 'Back the player, the banker or a tie.')}${rail(s)}`;
}
const IDS = SLOT.symbols.map((x) => x.id), near = (id, d) => IDS[(IDS.indexOf(id) + d + IDS.length) % IDS.length], sym = (id) => `<div>${symbol(id)}</div>`;
function slotsView(s) {
  const r = T.res, win = r?.back && !T.busy && !sum(bets());
  return `<div class="slot"><div class="cab"><div class="marquee">${quarter(s).casino}</div><div class="reels ${win ? 'paid' : ''}" id="reels">${T.reels.map((x) => `<div class="reel"><div class="strip">${sym(near(x, -1))}${sym(x)}${sym(near(x, 1))}</div></div>`).join('')}<i class="line"></i></div><div class="meter"><span>Bet</span><b>${usd(sum(bets()) || sum(T.last.slots))}</b><span>Win</span><b class="${win ? 'lit' : ''}">${usd(win ? r.back : 0)}</b></div></div>
   <div class="pays">${[3, 2].map((n) => SLOT.symbols.map((x) => { const v = n === 3 ? x.pay : x.pair; return `<span class="${win && r.reels.filter((y) => y === x.id).length === n ? 'lit' : ''} ${v ? '' : 'none'}"><i>${symbol(x.id).repeat(n)}</i><b>${v ? v + 'x' : 'No pay'}</b></span>`; }).join('')).join('')}</div></div>${message(s, sum(bets()) ? 'Ready to pull.' : 'Tap chips to set your bet.')}${rail(s)}`;
}
function warView(s) {
  const w = s.casino.war, r = T.res, c = w || (r?.p !== undefined && !sum(bets()) ? r : null), side = (k, name, x, d) => `<div class="seat"><h3>${name}</h3>${c ? hand(k, [x], false, () => d) : '<div class="cards empty"><div class="card slot"></div></div>'}</div>`;
  return `<div class="war"><div class="hands two">${side('you', 'You', c?.p, 0)}<span class="vs">vs</span>${side('dealer', 'Dealer', c?.d, 420)}</div><div class="spots one">${spot('main', `${K.warPays(s)} to 1`, w ? w.bet : T.busy ? sum(T.last.war) : bets().main, w || T.busy)}</div></div>
   ${w && !T.busy ? `<p class="msg" aria-live="polite"><b>Tie</b><span>Match your bet and draw again, or give up half.</span></p><div class="moves two"><button class="play" data-act="fight" ${K.bankroll(s) < w.bet ? 'disabled' : ''}>Go to war, ${usd(w.bet)}</button><button data-act="yield">Give up half</button></div>` : message(s, sum(bets()) ? 'Ready to flip.' : (s.cheat ? 'High card wins, and you win 3 in 4. Tap chips to bet.' : 'High card wins, and you win 6 in 10. Tap chips to bet.')) + rail(s)}`;
}
const VIEW = { roulette, blackjack, baccarat, slots: slotsView, war: warView, ...H.views({ T, sum, bets, rail, message, spot, cap, label }) };
const lobby = () => `<div class="lobby">${Object.values(GROUPS).map(([n, l]) => `<section><h3>${n}</h3><div>${l.map((k) => `<button data-act="game" data-v="${k}">${H.icon(k)}<b>${GAMES[k]}</b></button>`).join('')}</div></section>`).join('')}</div>`;
const purse = (s) => ({ d: dirtyTotal(s), chips: s.casino.chips, clean: s.clean });

export function floor(s) {
  const town = s.clock != null; if (T.game === 'lobby' && s.casino.game) T.game = s.casino.game;
  if (s.casino.bj && !s.casino.bj.over) T.game = 'blackjack'; if (s.casino.war) T.game = 'war'; if (s.casino.run) T.game = s.casino.run.kind; for (const [k, [, l]] of Object.entries(GROUPS)) if (l.includes(T.game)) T.group = k;
  const h = quarter(s), p = T.hold || purse(s), up = r2(K.upTonight(s) + (T.hold ? p.d + p.chips + p.clean - K.bankroll(s) : 0)); if (!T.hold && !locked(s)) T.rake = K.rakeback(r2(s.table + p.d + p.chips + p.clean - s.casino.start)); const side = T.game === 'blackjack' ? `, side bets ${usd(K.sideMax(s))}` : '';
  return `<div class="floor d${areaOf(s)}"><header class="top"><div class="sign"><b>${h.casino}</b><span>Limit ${usd(cap(s))}${side}${T.game === 'roulette' ? ' inside, same again outside' : ''}</span>${!s.cheat && up > 0 ? `<span class="${up > K.watchLine(s) * .7 ? 'hot' : ''}">Up ${usd(up)} tonight. They step in at ${usd(K.watchLine(s))}</span>` : T.rake ? `<span>Rakeback Monday ${usd(T.rake)}</span>` : ''}</div>
    <div class="cash"><div class="dirt ${p.d ? '' : 'none'}"><span>Dirty</span><b class="num">${usd(p.d)}</b></div><div><span>Chips</span><b class="num">${usd(p.chips)}</b></div><div><span>Clean</span><b class="num">${usd(p.clean)}</b></div></div>
    <button class="out" data-act="leave" ${locked(s) ? 'disabled' : ''}>${town ? 'Step away' : 'Cash out'}</button></header>
   <nav aria-label="Games">${town && T.game !== 'lobby' ? `<b class="pickone">${GAMES[T.game]}${s.casino.high ? ', high limits' : ''}</b>` : T.game === 'lobby' ? '<b class="pickone">Pick a game</b>' : ['lobby', ...GROUPS[T.group][1]].map((k) => `<button data-act="game" data-v="${k}" ${T.game === k ? 'aria-current="page"' : ''} ${locked(s) && T.game !== k ? 'disabled' : ''}>${k === 'lobby' ? 'All games' : GAMES[k]}</button>`).join('')}</nav>
   <div class="felt t-${T.game}">${T.game === 'lobby' ? lobby() : VIEW[T.game](s)}</div></div>`;
}

function place(s, k, v) {
  const b = bets(), money = dirtyTotal(s) - sum(b), most = Math.min(room(s, k), left(s)); let x = +v;
  if (v === 'max') x = money > 0 ? Math.min(most, r2(money)) : most;
  if (s.saga && T.game === 'roulette' && K.isInside(k) && !b[k] && Object.keys(b).filter((y) => b[y] && K.isInside(y)).length >= K.COVER) throw new Error(`${K.COVER} numbers a spin is the most they allow.`);
  if (left(s) <= 0 || x > left(s)) throw new Error(`You only have ${usd(K.bankroll(s))} to play with.`);
  if (room(s, k) <= 0 || x > room(s, k)) throw new Error(isSide(k) ? `Side bets stop at ${usd(K.sideMax(s))} each.` : T.game === 'roulette' ? `The limit is ${usd(cap(s))} on ${K.isInside(k) ? 'numbers' : 'outside bets'}.` : `The limit here is ${usd(cap(s))} a round.`);
  T.past.push({ ...b }); b[k] = r2((b[k] || 0) + x); T.drop = k;
}
/** Shows a result card by card, keeping the balances and the outcome back until the last one lands. */
async function reveal(before, ms, draw) { T.busy = true; T.hold = before; try { draw(); await wait(ms); } finally { T.busy = false; T.hold = null; } }

/** Runs a casino action. `draw` re-renders; `save` stores the state before any animation. */
export async function act(s, name, v, draw, save) {
  if (T.busy) return;
  const before = purse(s); T.drop = null;
  switch (name) {
    case 'game': T.game = v; s.casino.game = v; T.res = null; T.past = []; T.seen = {}; T.show = null; break;
    case 'chip': if (solo()) place(s, 'main', v); else T.chip = v === 'max' ? v : +v; break;
    case 'place': place(s, v, T.chip); break;
    case 'undo': T.bets[T.game] = T.past.pop() || {}; break;
    case 'clear': T.past.push({ ...bets() }); T.bets[T.game] = {}; break;
    case 'dbl': { const b = bets(), t = sum(b), x = Object.fromEntries(Object.entries(b).map(([k, a]) => [k, r2(a * 2)]));
      if (t * 2 > K.bankroll(s)) throw new Error(`You only have ${usd(K.bankroll(s))} to play with.`); if (Object.keys(b).some((k) => room(s, k, x) < 0)) throw new Error('Doubling that goes over the limit.'); T.past.push({ ...b }); T.bets[T.game] = x; break; }
    case 'odds': await sheet('Side bets', '<p>Both are settled on the deal, whatever happens to your hand.</p><table><tr><th>Pairs</th><td>your first two cards</td></tr><tr><td>Same rank and suit</td><td>27 to 1</td></tr><tr><td>Same rank and colour</td><td>13 to 1</td></tr><tr><td>Same rank</td><td>7 to 1</td></tr><tr><th>Straight</th><td>your two and the dealer’s first</td></tr><tr><td>Three in a row</td><td>30 to 1</td></tr></table>'); break;
    case 'opt': H.opt(T, v); break;
    case 'step': case 'cashout': await H.step({ T, s, before, draw, save, wait }, name, v); break;
    case 'deal': await round(s, before, draw, save); break;
    case 'bj': { const g = K.bjAct(s, v); save(); if (g.over) { bjResult(g); if (!sum(T.last.blackjack)) T.last.blackjack = { main: g.main, ...Object.fromEntries(Object.entries(g.side || {}).map(([k, x]) => [k, x.bet])) }; await reveal(before, 500 + Math.max(0, g.dealer.length - 1) * 420, draw); } break; }
    case 'fight': case 'yield': { T.last.war = { main: s.casino.war?.bet || 0 }; const r = K.warTie(s, name === 'fight'); save(); T.res = { ...r, text: r.gaveUp ? 'You gave up half.' : r.back ? 'You won the war.' : 'The dealer won the war.' }; if (!r.gaveUp) { T.seen = {}; await reveal(before, 950, draw); } break; }
    case 'leave': return out(s, draw);
    default: return;
  }
  if (!locked(s) && K.shownOut(s)) { T.busy = true; try { draw(); await wait(name === 'deal' && T.game === 'roulette' ? 0 : 1500); } finally { T.busy = false; } return out(s, draw); } // the result first, then the tap on the shoulder
  draw(); const same = document.querySelector(`.floor [data-act="${name}"]${v ? `[data-v="${v}"]` : ''}:not(:disabled)`) || document.querySelector('.floor .play:not(:disabled)'); same?.focus({ preventScroll: true });
}
function out(s, draw) { const r = K.leave(s); Object.assign(T, { res: null, bets: fresh(), last: fresh(), past: [], hist: [], road: [], seen: {}, n: null, show: null, game: 'lobby' }); draw(); return r; }
function bjResult(g) {
  const sides = Object.values(g.side || {}); T.res = { total: r2(g.staked + sides.reduce((t, x) => t + x.bet, 0)), back: r2(g.back + sides.reduce((t, x) => t + x.back, 0)), text: [...new Set(g.hands.map((h) => h.result))].join(', ') + (sides.some((x) => x.back) ? ', side bet paid' : '') };
}
async function round(s, before, draw, save) {
  let b = sum(bets()) ? bets() : { ...T.last[T.game] }; const G = T.game;
  if (H.NAMES[G]) return H.round({ T, s, b, before, draw, save, sum, purse, calm, wait, G });
  const done = () => { T.last[G] = b; T.bets[G] = {}; T.past = []; T.seen = {}; };
  if (G === 'roulette') {
    T.busy = true;
    try { for (let again = true; again;) { const r = K.roulette(s, b), from = T.n; done(); T.n = r.n; T.hist = [r.n, ...T.hist].slice(0, 14); T.res = { ...r, text: `${r.n}${r.n ? ' ' + K.colour(r.n) : ''}` }; save(); T.hold = before; draw(); again = await spinView(s, b, r, from) && !K.shownOut(s); T.hold = null; before = purse(s); } }
    finally { T.busy = false; T.hold = null; }
  } else if (G === 'blackjack') {
    const { main = 0, ...sides } = b, g = K.bjDeal(s, main, sides); done(); save(); T.res = null; if (g.over) bjResult(g); await reveal(before, g.over ? 1500 : 1050, draw);
  } else if (G === 'baccarat') {
    const r = K.baccarat(s, b); done(); save(); T.res = { ...r, text: r.winner === 'tie' ? 'Tie' : `${label(r.winner)} wins, ${Math.max(r.pt, r.bt)} to ${Math.min(r.pt, r.bt)}` }; await reveal(before, r.b.length > 2 ? 2150 : r.p.length > 2 ? 1700 : 1250, draw); T.road = [r.winner, ...T.road].slice(0, 14);
  } else if (G === 'war') {
    const r = K.war(s, sum(b)); done(); save(); T.res = r.tie ? null : { ...r, text: r.back ? 'You win' : 'Dealer wins' }; await reveal(before, 950, draw);
  } else {
    const r = K.slots(s, sum(b)), was = T.reels; done(); T.res = null; T.busy = true; T.hold = before; draw(); save();
    try { if (!calm()) await reelSpin(was, r.reels); } finally { T.busy = false; T.hold = null; }
    T.reels = r.reels; T.res = { ...r, text: r.back ? (r.reels[0] === r.reels[1] && r.reels[1] === r.reels[2] ? 'Three of a kind' : `Two ${{ cherry: 'cherries' }[two(r.reels)] || two(r.reels) + 's'}`) : 'No match' };
  }
}
const two = (r) => r.find((x, i) => r.indexOf(x) !== i);
async function reelSpin(from, to) {
  await Promise.all([...document.querySelectorAll('#reels .strip')].map((el, k) => {
    const n = 14 + k * 7, mid = Array.from({ length: n }, (_, i) => IDS[(i * 5 + k * 2) % IDS.length]), x = to[k];
    el.innerHTML = [near(x, -1), x, near(x, 1), ...mid, near(from[k], -1), from[k], near(from[k], 1)].map(sym).join('');
    const a = el.animate([{ transform: `translateY(${-(n + 3) / (n + 6) * 100}%)` }, { transform: 'translateY(0)' }], { duration: 1100 + k * 550, easing: 'cubic-bezier(.2,.65,.25,1.02)', fill: 'forwards' });
    return Promise.race([a.finished, wait(2800)]); // a hidden tab can stall animations
  }));
}
/** A small sheet over the floor. */
function sheet(title, body) {
  return new Promise((ok) => { const el = document.createElement('div'); el.className = 'cover'; el.innerHTML = `<div class="sheet odds" role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2>${body}<div class="foot"><button>Got it</button></div></div>`; document.body.append(el); const b = el.querySelector('button'); b.focus(); el.onclick = (e) => { if (e.target === el || e.target === b) { el.remove(); ok(); } }; el.onkeydown = (e) => { if (e.key === 'Escape') b.click(); }; });
}

/** The wheel, full screen. The ball runs against the rotor, drops, hops and settles in r.n. Resolves true to spin the same bets again. */
function spinView(s, b, r, from) {
  const el = document.createElement('div'), col = K.colour(r.n), net = r2(r.back - r.total), pocket = -angleFor(r.n), again = K.bankroll(s) >= r.total && !K.shownOut(s);
  const on = Object.entries(b).sort((x, y) => y[1] - x[1]), ride = (list) => list.slice(0, 5).map(([k, x]) => `<span class="${K.returns(k, r.n) ? 'yes' : ''}">${chip(x)}${label(k)}</span>`).join('') + (on.length > 5 ? `<span>+${on.length - 5} more</span>` : '');
  el.className = `spinview d${areaOf(s)}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Roulette wheel');
  el.innerHTML = `<div class="wheelroom"><div class="cam">${wheel(0, true)}</div></div><div class="call"><div class="riding">${ride(on)}</div><div class="verdict" aria-live="assertive"></div><div class="foot"></div></div>`;
  document.body.append(el); el.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('mine', Object.keys(b).some((k) => b[k] && K.isInside(k) && K.returns(k, +x.dataset.n))));
  const rotor = el.querySelector('.spin'), ball = el.querySelector('.ball'), end = 6600, land = 5300, goal = -pocket + 720, w0 = from === null ? 0 : angleFor(from), total = goal - w0;
  const at = (t) => {
    const p = Math.min(1, t / end), u = Math.min(1, t / land), w = w0 + total * (1 - (1 - p) ** 2), rel = pocket + 2700 * (1 - u) ** 2, x = Math.max(0, (u - .74) / .26);
    const rad = u < .5 ? 112 : u < .74 ? 112 - 24 * ((u - .5) / .24) ** 2 : 71 + 17 * Math.abs(Math.cos(2.5 * Math.PI * x)) * (1 - x) ** 1.2;
    rotor.style.transform = `rotate(${w}deg)`; ball.setAttribute('transform', `rotate(${w + rel}) translate(0 ${-rad}) rotate(${-w - rel})`);
  };
  return new Promise((ok) => {
    let done = false, start = null, zoomed = false;
    const finish = () => {
      if (done) return; done = true; at(end); el.classList.add('close', 'landed'); el.querySelector(`[data-n="${r.n}"]`).classList.add('hit');
      el.querySelector('.riding').innerHTML = ride([...on].sort((x, y) => K.returns(y[0], r.n) - K.returns(x[0], r.n)));
      el.querySelector('.verdict').innerHTML = `<b class="num ${col}">${r.n}</b><p><strong class="${net > 0 ? 'good' : net < 0 ? 'bad' : ''}">${net > 0 ? `You won ${usd(net)}` : net < 0 ? `You lost ${usd(-net)}` : 'Even'}</strong><span>${r.n ? `${col === 'red' ? 'Red' : 'Black'}, ${r.n % 2 ? 'odd' : 'even'}` : 'Zero, outside bets pay double'}</span></p>`;
      const foot = el.querySelector('.foot'); foot.innerHTML = `<button data-k="back">Back to table</button><button class="play" data-k="again" ${again ? '' : 'disabled'}>Spin again, ${usd(r.total)}</button>`;
      foot.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (k === 'back' || k === 'again') { el.remove(); ok(k === 'again'); } }; foot.querySelector('button:not(:disabled)').focus({ preventScroll: true });
    };
    el.querySelector('.foot').innerHTML = '<button data-k="skip">Skip</button>'; el.querySelector('[data-k=skip]').onclick = finish; el.querySelector('[data-k=skip]').focus({ preventScroll: true });
    if (calm()) return finish();
    at(0); const f = (now) => { if (done) return; start ??= now; const t = now - start; at(t); if (!zoomed && t > land - 900) { zoomed = true; el.classList.add('close'); } if (t >= end) finish(); else requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
}
/** The job wheel at the start of a life. */
export async function spinTo(el, from, n) {
  const to = angleFor(n) - 360 * 5;
  if (!el || calm()) return;
  const a = el.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 2600, easing: 'cubic-bezier(.12,.7,.2,1)', fill: 'forwards' });
  await Promise.race([a.finished, new Promise((f) => setTimeout(f, 3200))]); // a hidden tab can stall animations
}
export const isCasino = (a) => ['game', 'chip', 'place', 'undo', 'clear', 'dbl', 'odds', 'deal', 'bj', 'fight', 'yield', 'leave', 'opt', 'step', 'cashout'].includes(a);
