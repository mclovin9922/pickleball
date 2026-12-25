// The house games, the races and the sportsbook, drawn on the same felt as the tables. Money only moves in engine/house.js.
import * as H from '../engine/house.js';
import { usd, r2 } from '../engine/life.js';
import { card, chip, pile, short } from './art.js';

export const NAMES = { crash: 'Crash', mines: 'Mines', towers: 'Towers', plinko: 'Plinko', dice: 'Dice', hilo: 'Hi-lo', keno: 'Keno', horses: 'Horses', sports: 'Sports' };
export const VERBS = { crash: 'Launch', mines: 'Start', towers: 'Climb', plinko: 'Drop', dice: 'Roll', hilo: 'Deal', keno: 'Draw', horses: 'Start the race', sports: 'Place the bet' };
export const SOLO = new Set(['crash', 'mines', 'towers', 'plinko', 'dice', 'hilo', 'keno', 'sports']); // one place to bet, so tapping a chip bets it
const O = { mines: 3, tower: 'easy', risk: 'mid', chance: 50, over: false, auto: 0, keno: [], legs: {} };
export const ready = (T) => (T.game === 'sports' ? Object.keys(O.legs).length > 0 : T.game === 'keno' ? O.keno.length > 0 : true);
/** Changes a setting, as "name:value". */
export function opt(T, v) {
  const [k, x] = v.split(':'), n = +x; T.res = null; T.show = null;
  if (k === 'keno') { if (x === 'clear') O.keno = []; else if (x === 'quick') { O.keno = []; while (O.keno.length < 5) { const i = Math.floor(Math.random() * 40); if (!O.keno.includes(i)) O.keno.push(i); } } else if (O.keno.includes(n)) O.keno = O.keno.filter((i) => i !== n); else if (O.keno.length < H.KENO.most) O.keno.push(n); else throw new Error(`${H.KENO.most} numbers at most.`); }
  else if (k === 'leg') { const [g, side] = x.split('-').map(Number); if (O.legs[g] === side) delete O.legs[g]; else O.legs[g] = side; }
  else if (k === 'race') T.last[T.game] = {}; // new runners, so the old bets mean nothing
  else if (k === 'over') O.over = x === '1'; else O[k] = Number.isNaN(n) ? x : n;
}
const svg = (x) => `<svg viewBox="0 0 48 48" aria-hidden="true">${x}</svg>`, G = '#dcb878', RD = '#c23a30', W = '#f3ecdc', K = '#101417';
const ICON = {
  roulette: `<circle cx="24" cy="24" r="20" fill="${RD}"/><path d="M24 24L24 4A20 20 0 0 1 41 14ZM24 24L44 24A20 20 0 0 1 34 41ZM24 24L24 44A20 20 0 0 1 7 34ZM24 24L4 24A20 20 0 0 1 14 7Z" fill="${K}"/><circle cx="24" cy="24" r="8" fill="${G}"/>`,
  blackjack: `<path d="M8 10h20v30H8z" fill="${W}"/><path d="M20 6h20v30H20z" fill="#fff" stroke="${K}"/><path d="M30 13q9 8 5 13-3 2-5-1-2 3-5 1-4-5 5-13zM30 24l3 7h-6z" fill="${K}"/>`,
  baccarat: `<path d="M5 9h17v28H5zM26 9h17v28H26z" fill="${W}"/><path d="M13 16l5 7-5 7-5-7zM34 16l5 7-5 7-5-7z" fill="${RD}"/>`,
  slots: `<path d="M4 8h40v32H4z" fill="${G}"/><path d="M8 13h9v22H8zM20 13h9v22h-9zM32 13h9v22h-9z" fill="${W}"/><path d="M9 19h7l-4 11M21 19h7l-4 11M33 19h7l-4 11" fill="none" stroke="${RD}" stroke-width="3"/>`,
  war: `<path d="M9 7l24 26M39 7L15 33" stroke="${W}" stroke-width="5"/><path d="M27 35l10-10M11 25l10 10" stroke="${G}" stroke-width="5"/><path d="M36 34l5 6M12 34l-5 6" stroke="${W}" stroke-width="5"/>`,
  crash: `<path d="M4 40Q30 38 40 10" fill="none" stroke="${G}" stroke-width="5"/><path d="M43 3l3 15-13-5z" fill="${RD}"/>`,
  mines: `<circle cx="22" cy="28" r="14" fill="${K}" stroke="${G}" stroke-width="2"/><path d="M31 18l6-7" stroke="${W}" stroke-width="4"/><path d="M39 2l2 5 5 1-4 4 1 5-5-3-5 2 2-5-3-4 5 0z" fill="${RD}"/>`,
  towers: `<path d="M13 8h22v36H13z" fill="${G}"/><path d="M11 4h6v6h-6zM21 4h6v6h-6zM31 4h6v6h-6z" fill="${G}"/><path d="M20 33h8v11h-8zM18 16h4v7h-4zM26 16h4v7h-4z" fill="${K}"/>`,
  plinko: `<g fill="${W}"><circle cx="24" cy="15" r="3"/><circle cx="16" cy="24" r="3"/><circle cx="32" cy="24" r="3"/><circle cx="8" cy="33" r="3"/><circle cx="24" cy="33" r="3"/><circle cx="40" cy="33" r="3"/></g><circle cx="29" cy="6" r="5" fill="${RD}"/><path d="M3 41h42v4H3z" fill="${G}"/>`,
  dice: `<path d="M6 12l16-6 16 6v20l-16 8-16-8z" fill="${W}"/><path d="M6 12l16 7 16-7M22 19v21" fill="none" stroke="${K}" stroke-width="2"/><circle cx="22" cy="12" r="2.500" fill="${RD}"/><circle cx="12" cy="23" r="2.500" fill="${K}"/><circle cx="16" cy="31" r="2.500" fill="${K}"/><circle cx="30" cy="27" r="2.500" fill="${K}"/>`,
  hilo: `<path d="M13 5h22v38H13z" fill="${W}"/><path d="M24 9l7 9H17z" fill="#2f7f5a"/><path d="M24 39l7-9H17z" fill="${RD}"/>`,
  keno: `<circle cx="15" cy="17" r="11" fill="${RD}"/><circle cx="33" cy="17" r="11" fill="#33608f"/><circle cx="24" cy="33" r="11" fill="${G}"/><path d="M21 30h6l-4 8" stroke="${K}" stroke-width="2.500" fill="none"/>`,
};
const horse = (c, x = '') => `<svg class="nag" viewBox="0 0 64 40" aria-hidden="true"><path d="M10 17q14-6 28 0l8-11 9 5 1 5-8 1-6 11H14q-6-5-4-11z" fill="#c08a58"/><path d="M10 17Q2 18 2 28q5-4 8-5z" fill="#2c1a10"/><g class="legs" stroke="#a87445" stroke-width="4" stroke-linecap="round"><path d="M16 27L10 37M22 28l5 9M36 28l-5 9M40 27l8 8"/></g><path d="M23 14q1-9 9-10l3 5-3 8z" fill="${c}"/><circle cx="33" cy="4" r="4" fill="${c}"/>${x}</svg>`;
ICON.horses = `<svg x="0" y="8" width="48" height="32" viewBox="0 0 64 40"><path d="M10 17q14-6 28 0l8-11 9 5 1 5-8 1-6 11H14q-6-5-4-11z" fill="#a8703f"/><path d="M16 27L10 37M22 28l5 9M36 28l-5 9M40 27l8 8" stroke="#a8703f" stroke-width="4" stroke-linecap="round"/><path d="M23 14q1-9 9-10l3 5-3 8z" fill="${RD}"/><circle cx="33" cy="4" r="4" fill="${RD}"/></svg>`;
ICON.sports = `<circle cx="24" cy="24" r="19" fill="${W}"/><path d="M24 14l10 7-4 11H18l-4-11z" fill="${K}"/><path d="M24 5v9M43 20l-9 1M36 40l-6-8M12 40l6-8M5 20l9 1" stroke="${K}" stroke-width="2.500"/>`;
export const icon = (k) => svg(ICON[k]);
const GEM = svg(`<path d="M12 8h24l8 11-20 23L4 19z" fill="#3fae9a"/><path d="M12 8l5 11 7-11 7 11 5-11M4 19h40M17 19l7 23 7-23" fill="none" stroke="#d6fff4" stroke-width="1.500"/>`), BOMB = svg(ICON.mines);
const x2 = (m) => `${m >= 100 ? Math.round(m).toLocaleString('en-US') : m.toFixed(2)}x`;
const tabs = (name, list, now, off) => `<div class="opts" role="group" aria-label="${name}"><span>${name}</span>${list.map(([v, l]) => `<button data-act="opt" data-v="${v}" aria-pressed="${v === now}" ${off ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;

export function views({ T, sum, bets, rail, message }) {
  const run = (s, k) => (s.casino.run?.kind === k ? s.casino.run : null);
  const cashBar = (g, next) => `<p class="msg" aria-live="polite"><b>${x2(H.multiple(g))}</b><span>${H.canCash(g) ? `Next step pays ${x2(next)}` : `First step pays ${x2(next)}`}</span></p><div class="moves"><button class="play" data-act="cashout" ${H.canCash(g) ? '' : 'disabled'}>${H.canCash(g) ? `Cash out ${usd(r2(g.bet * H.multiple(g)))}` : `${usd(g.bet)} riding`}</button></div>`;
  const foot = (s, idle) => message(s, sum(bets()) ? 'Ready when you are.' : idle) + rail(s);
  return {
    mines(s) {
      const g = run(s, 'mines'), w = !g && !sum(bets()) ? T.show : null, open = g?.open || w?.game.open || [];
      return `${tabs('Mines', H.MINES.map((m) => [`mines:${m}`, m]), `mines:${g?.mines || O.mines}`, g)}<div class="mines">${Array.from({ length: 25 }, (_, i) => { const o = open.includes(i), b = w?.bombs?.includes(i); return `<button data-act="step" data-v="${i}" class="${o ? 'gem' : b ? 'bomb' : ''} ${w?.hit === i ? 'hit' : ''}" aria-label="Square ${i + 1}${o ? ', safe' : b ? ', mine' : ''}" ${g && !o ? '' : 'disabled'}>${o ? GEM : b ? BOMB : ''}</button>`; }).join('')}</div>${g ? cashBar(g, H.minesPays(g.mines, g.open.length + 1)) : foot(s, `Find the gems. One mine and it is over.`)}`;
    },
    towers(s) {
      const g = run(s, 'towers'), w = !g && !sum(bets()) ? T.show : null, at = g || w?.game, lv = at?.level || O.tower, n = H.TOWER[lv][1], path = at?.path || [];
      return `${tabs('Risk', Object.entries(H.TOWER).map(([k, [l]]) => [`tower:${k}`, l]), `tower:${lv}`, g)}<div class="tower2">${Array.from({ length: H.FLOORS }, (_, r) => H.FLOORS - 1 - r).map((f) => `<div class="${g && f === path.length ? 'now' : ''} ${f < path.length ? 'past' : ''}"><small>${x2(H.towerPays(lv, f + 1))}</small>${Array.from({ length: n }, (_, i) => { const o = path[f] === i, b = w && w.hit === i && f === path.length; return `<button data-act="step" data-v="${i}" class="${o ? 'gem' : b ? 'bomb hit' : ''}" aria-label="Floor ${f + 1}, door ${i + 1}" ${g && f === path.length ? '' : 'disabled'}>${o ? GEM : b ? BOMB : ''}</button>`; }).join('')}</div>`).join('')}</div>${g ? cashBar(g, H.towerPays(lv, path.length + 1)) : foot(s, `${H.TOWER[lv][2]} of ${n} doors on every floor ${H.TOWER[lv][2] > 1 ? 'are' : 'is'} safe.`)}`;
    },
    hilo(s) {
      const g = run(s, 'hilo'), w = !g && !sum(bets()) ? T.show : null, list = (g || w?.game)?.cards, r = g ? g.cards.at(-1) % 13 : 0, o = H.hiloOdds(r), go = (k, l) => { const m = Math.min(H.TOP, H.EDGE / (g.p * o[k])); return `<button data-act="step" data-v="${k}">${svg(k === 'up' ? `<path d="M24 8l17 24H7z" fill="#3fae9a"/>` : `<path d="M24 40L7 16h34z" fill="${RD}"/>`)}<b>${l}</b><small>${Math.round(o[k] * 100)}%, to ${x2(m)}</small></button>`; };
      return `<div class="hilo"><div class="trail">${(list || []).slice(-7, -1).map((c) => card(c)).join('')}</div><div class="main1">${list ? card(list.at(-1), 0) : '<div class="card back"></div>'}</div><div class="hl">${g ? go('up', r === 0 ? 'Higher' : 'Higher or same') + go('down', r === 12 ? 'Lower' : 'Lower or same') : '<p>Ace is low, king is high.</p>'}</div></div>${g ? cashBar(g, Math.min(H.TOP, H.EDGE / (g.p * Math.max(o.up, o.down)))) : foot(s, 'Higher or lower? Every right call raises the pay.')}`;
    },
    crash(s) {
      const g = run(s, 'crash'), fly = g && T.busy, w = !g && !sum(bets()) ? T.show : null;
      return `${tabs('Leave at', [0, 1.5, 2, 3, 5, 10].map((a) => [`auto:${a}`, a ? `${a}x` : 'By hand']), `auto:${O.auto}`, g)}<div class="crash ${w ? w.back ? 'won' : 'lost' : ''}"><svg viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 55H400M0 110H400M0 165H400" stroke="#ffffff14"/><path class="area" fill="#dcb87826"/><path class="path" fill="none" stroke="#dcb878" stroke-width="4" vector-effect="non-scaling-stroke"/></svg><b class="mult num">${w ? x2(w.back ? w.m : w.game.at) : '1.00x'}</b><small>${w ? (w.back ? `You were out. It went to ${x2(w.game.at)}` : 'Gone') : fly ? '' : 'It climbs until it does not'}</small></div>
        <div class="hist">${(T.flown || []).map((x) => `<i class="wide ${x >= 2 ? 'good' : ''}">${x2(x)}</i>`).join('') || '<span>Past flights show here</span>'}</div>${g ? `<div class="moves"><button class="play big1" ${fly ? 'data-k="jump"' : 'data-act="cashout"'}>${fly ? 'Get out' : 'You missed the end of that one'}</button></div>` : foot(s, `Get out before it goes. The earliest is ${H.CRASH.first.toFixed(2)}x.`)}`;
    },
    plinko(s) {
      const R1 = 12, w = !sum(bets()) ? T.show : null, px = (r, c) => 200 + (c - r / 2) * 27, py = (r) => 22 + r * 20;
      return `${tabs('Risk', Object.entries(H.PLINKO).map(([k, [l]]) => [`risk:${k}`, l]), `risk:${O.risk}`, T.busy)}<div class="plinko"><svg viewBox="16 0 368 296" role="img" aria-label="Twelve rows of pegs">${Array.from({ length: R1 }, (_, r) => Array.from({ length: r + 1 }, (_, c) => `<circle cx="${px(r, c)}" cy="${py(r)}" r="3.200" fill="#f3ecdc"/>`).join('')).join('')}${Array.from({ length: 13 }, (_, i) => { const m = H.bucket(O.risk, i); return `<g class="${w && !T.busy && w.at === i ? 'hit' : ''}"><rect x="${px(12, i) - 12.5}" y="260" width="25" height="30" rx="4" fill="${m >= 5 ? '#c23a30' : m > 1 ? '#c4822f' : '#33464d'}"/><text x="${px(12, i)}" y="280" text-anchor="middle" font-size="${m >= 100 ? 11 : 13}" font-weight="700" fill="#fff">${m}</text></g>`; }).join('')}<circle class="drop1" r="7" cx="0" cy="0" fill="#e24a3c" stroke="#ffd9cf" stroke-width="1.500" transform="translate(200 4)" opacity="${T.busy ? 1 : 0}"/></svg></div>${foot(s, 'Drop the ball. The edges pay the most.')}`;
    },
    dice(s) {
      const c = O.chance, w = !sum(bets()) ? T.show : null, line = O.over ? 100 - c : c;
      return `<div class="dicebox"><b class="roll num ${w && !T.busy ? (w.won ? 'good' : 'bad') : ''}">${T.busy ? '…' : w ? w.n.toFixed(2) : '50.00'}</b><div class="bar" style="--at:${line}%"><i class="${O.over ? 'over' : ''}"></i>${w && !T.busy ? `<u style="left:${w.n}%"></u>` : ''}</div><input type="range" min="2" max="90" value="${c}" data-opt="chance" aria-label="Chance of winning" ${T.busy ? 'disabled' : ''}><div class="facts"><div><small>Chance</small><b data-f="c">${c}%</b></div><div><small>Pays</small><b data-f="m">${x2(H.dicePays(c))}</b></div><div><small>Win when</small><b data-f="l">${O.over ? 'Over' : 'Under'} ${line}</b></div></div>${tabs('Roll', [['over:0', 'Under'], ['over:1', 'Over']], `over:${+O.over}`, T.busy)}</div>${foot(s, 'Slide to choose your odds.')}`;
    },
    keno(s) {
      const w = !sum(bets()) ? T.show : null, k = O.keno.length, pays = k ? H.kenoPays(k) : [], seen = w ? w.drawn.slice(0, w.upTo ?? 10) : [];
      return `<div class="keno">${Array.from({ length: 40 }, (_, i) => `<button data-act="opt" data-v="keno:${i}" aria-pressed="${O.keno.includes(i)}" class="${seen.includes(i) ? 'drawn' : ''}" ${T.busy ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div><div class="kpay">${k ? pays.map((p, h) => (p ? `<span class="${w && !T.busy && w.hits === h ? 'lit' : ''}">${h} hit${h > 1 ? 's' : ''}<b>${p}x</b></span>` : '')).join('') : '<span>Pick up to eight numbers. Ten are drawn.</span>'}</div><div class="opts"><button data-act="opt" data-v="keno:quick" ${T.busy ? 'disabled' : ''}>Pick five for me</button><button data-act="opt" data-v="keno:clear" ${k && !T.busy ? '' : 'disabled'}>Clear numbers</button></div>${foot(s, k ? `${k} picked.` : 'Pick your numbers.')}`;
    },
    horses(s) {
      const w = T.show && (T.busy || !sum(bets())) ? T.show : null, b = T.busy ? T.last.horses : bets(), f = w?.field || H.field(s);
      if (w) return `<div class="track1">${f.names.map((n, i) => `<div><span class="silk" style="background:${H.SILKS[i]}">${i + 1}</span><i class="runner" style="${T.busy ? '' : `--p:${goal(w.order, i)}`}">${horse(H.SILKS[i])}</i>${T.busy ? '' : `<em>${['1st', '2nd', '3rd', '4th', '5th', '6th'][w.order.indexOf(i)]}</em>`}</div>`).join('')}</div>${T.busy ? '<p class="msg"><span>They are off</span></p>' : `${message(s, '')}<div class="ctl"><button class="play" data-act="opt" data-v="race:next">Next race</button></div>`}`;
      const put = (k, i) => `<button class="odd" data-act="place" data-v="${k}${i}" aria-label="${f.names[i]} to ${k === 'w' ? 'win' : 'place'}"><small>${k === 'w' ? 'Win' : 'Place'}</small><b>${x2(H.racePays(f, k + i))}</b>${pile(b[k + i], T.drop === k + i)}</button>`;
      return `<div class="card6">${f.names.map((n, i) => `<div><span class="silk" style="background:${H.SILKS[i]}">${i + 1}</span><b>${n}</b>${put('w', i)}${put('p', i)}</div>`).join('')}</div>${foot(s, 'Pick a chip, then a price. Place means first or second.')}`;
    },
    sports(s) {
      const w = T.show && (T.busy || !sum(bets())) ? T.show : null, list = w?.card || H.slate(s), legs = w?.legs || O.legs, n = Object.keys(legs).length, pays = n ? H.slipPays(list, legs) : 0;
      const side = (g, i, k, name) => { const on = legs[i] === k, r = w?.results[i], sc = r && k < 2 ? Math.round(r.score[k] * Math.min(1, (w.q ?? 4) / 4)) : ''; return `<button data-act="opt" data-v="leg:${i}-${k}" aria-pressed="${on}" class="${w && !T.busy ? (r.side === k ? 'cameIn' : on ? 'miss' : '') : ''}" ${w ? 'disabled' : ''}><span>${name}</span><b>${w ? sc : x2(H.legPays(g, k))}</b></button>`; };
      return `<div class="slate">${list.map((g, i) => `<section><small>${H.sportName(g)}</small><div class="n${g.p.length}">${side(g, i, 0, g.home)}${g.p[2] ? side(g, i, 2, 'Draw') : ''}${side(g, i, 1, g.away)}</div></section>`).join('')}</div>${w && !T.busy ? `${message(s, '')}<div class="ctl"><button class="play" data-act="opt" data-v="race:next">Next card</button></div>` : w ? '<p class="msg"><span>Under way</span></p>' : `<p class="slip">${n ? `<b>${n} pick${n > 1 ? 's' : ''}, pays ${x2(pays)}</b>${n > 1 ? ' All of them have to win.' : ' Add more for a bigger price.'}` : 'Tap a team. Pick several and the prices multiply.'}</p>${rail(s)}`}`;
    },
  };
}
const goal = (order, i) => 1 - order.indexOf(i) * .08;
document.addEventListener('input', (e) => { const k = e.target.dataset?.opt; if (k !== 'chance') return; O.chance = +e.target.value; const box = e.target.closest('.dicebox'), line = O.over ? 100 - O.chance : O.chance, set = (f, v) => { box.querySelector(`[data-f=${f}]`).textContent = v; }; set('c', O.chance + '%'); set('m', x2(H.dicePays(O.chance))); set('l', `${O.over ? 'Over' : 'Under'} ${line}`); box.querySelector('.bar').style.setProperty('--at', line + '%'); box.querySelector('u')?.remove(); });

/** A step inside a live round: a square, a door, a call, or taking the money. */
export async function step({ T, s, draw, save }, name, v) {
  const g = s.casino.run; if (!g) return; const r = name === 'cashout' ? (g.kind === 'crash' ? H.burst(s) : H.cash(s)) : H.pick(s, g.kind === 'hilo' ? v : +v); save();
  if (r) { T.show = r; T.res = { ...r, text: r.back ? `Out at ${x2(r.m)}` : { mines: 'You hit a mine', towers: 'Wrong door', hilo: 'Wrong call', crash: 'It went without you' }[g.kind] }; }
}
const frames = (ms, f) => new Promise((ok) => { let t0 = null, over = false; const end = () => { if (!over) { over = true; ok(); } }, go = (now) => { t0 ??= now; const u = Math.min(1, (now - t0) / ms); f(u); u < 1 ? requestAnimationFrame(go) : end(); }; requestAnimationFrame(go); setTimeout(end, ms + 1500); }); // a hidden tab can stall frames
export async function round({ T, s, b, before, draw, save, sum, purse, calm, wait, G }) {
  const bet = sum(b), done = () => { T.last[G] = b; T.bets[G] = {}; T.past = []; }, q = (x) => document.querySelector(x); T.show = null; T.res = null;
  if (['mines', 'towers', 'hilo'].includes(G)) { H.startRun(s, G, bet, G === 'mines' ? O.mines : O.tower); done(); save(); return; }
  if (G === 'crash') return crash({ T, s, bet, done, before, draw, save, calm });
  let r, text; const hold = async (f) => { T.busy = true; T.hold = before; try { draw(); await f(); } finally { T.busy = false; T.hold = null; } };
  if (G === 'plinko') { r = H.plinko(s, bet, O.risk); text = `The ball paid ${r.m}x`; }
  else if (G === 'dice') { r = H.dice(s, bet, O.chance, O.over); text = `Rolled ${r.n.toFixed(2)}`; }
  else if (G === 'keno') { r = H.keno(s, bet, O.keno); text = `${r.hits} of ${O.keno.length} hit`; }
  else if (G === 'horses') { r = H.race(s, b); text = `${r.field.names[r.order[0]]} wins`; }
  else { const legs = { ...O.legs }; r = H.sports(s, bet, legs); r.legs = legs; O.legs = {}; const n = Object.entries(legs).filter(([i, k]) => r.results[i].side === k).length; text = `${n} of ${Object.keys(legs).length} came in`; }
  done(); save(); T.show = r;
  await hold(async () => {
    if (calm()) return;
    if (G === 'plinko') { const el = q('.drop1'); await frames(1700, (u) => { const at = u * 12.4, i = Math.min(12, Math.floor(at)), k = Math.min(1, at - i), c = r.path.slice(0, i).reduce((a, x) => a + x, 0), n = c + (r.path[i] ?? 0), px = (R, C) => 200 + (C - R / 2) * 27, x0 = px(i, c), x1 = i < 12 ? px(i + 1, n) : x0, y0 = 11 + i * 20, y1 = i < 12 ? y0 + 20 : 258; el.setAttribute('transform', `translate(${x0 + (x1 - x0) * k} ${y0 + (y1 - y0) * k * k - Math.sin(k * 3.14) * (i < 12 ? 5 : 0)})`); }); }
    else if (G === 'dice') { const el = q('.roll'); await frames(420, (u) => { el.textContent = (u < 1 ? Math.random() * 100 : r.n).toFixed(2); }); }
    else if (G === 'keno') for (let i = 1; i <= 10; i++) { r.upTo = i; draw(); await wait(90); }
    else if (G === 'horses') { const els = [...document.querySelectorAll('.runner')], wob = els.map(() => [Math.random() * 6.3, 2 + Math.random() * 2.5, 5 + Math.random() * 5]); await frames(4600, (u) => els.forEach((el, i) => { const [p, f, a] = wob[i]; el.style.setProperty('--p', goal(r.order, i) * u + Math.sin(p + u * f * 3) * a / 100 * Math.sin(u * 3.14) * (1 - u * .4)); })); }
    else for (let i = 1; i <= 4; i++) { r.q = i; draw(); await wait(480); }
  });
  r.upTo = 10; r.q = 4; T.res = { ...r, text };
}
/** The flight. The button answers on the way down, and the engine checks every exit against where it really ended. */
async function crash({ T, s, bet, done, before, draw, save, calm }) {
  const g = H.crash(s, bet); done(); save(); T.busy = true; T.hold = { ...before }; let r = null; const auto = O.auto >= H.CRASH.first ? O.auto : 0;
  try {
    draw(); const box = document.querySelector('.crash'), num = box.querySelector('.mult'), path = box.querySelector('.path'), area = box.querySelector('.area'), btn = document.querySelector('[data-k=jump]'), pts = []; let m = 1;
    await new Promise((ok) => {
      const start = performance.now(), end = () => { clearInterval(iv); ok(); }, leave = (x) => { if (!r && x >= H.CRASH.first) { r = H.jump(s, x); end(); } };
      btn.onpointerdown = () => leave(m); btn.onclick = (e) => { if (!e.detail) leave(m); };
      const tick = () => { if (r) return; const t = (performance.now() - start) / 1000; m = Math.exp(.21 * t); if (auto && m >= auto && auto <= g.at) return leave(auto); if (m >= g.at) { m = g.at; r = H.burst(s); num.textContent = x2(m); return end(); }
        num.textContent = x2(m); btn.disabled = m < H.CRASH.first; if (m >= H.CRASH.first) btn.textContent = `Get out with ${usd(r2(g.bet * Math.floor(m * 100) / 100))}`; if (calm()) return;
        pts.push([t, m]); const T1 = Math.max(4, t * 1.12), M1 = Math.max(1.9, 1 + (m - 1) * 1.18), d = pts.map(([a, c]) => `${(a / T1 * 400).toFixed(1)} ${(214 - (c - 1) / (M1 - 1) * 200).toFixed(1)}`).join('L'); path.setAttribute('d', 'M' + d); area.setAttribute('d', `M0 220L${d}L${(t / T1 * 400).toFixed(1)} 220Z`); };
      const iv = setInterval(tick, 33); tick();
    });
  } finally { T.busy = false; T.hold = null; }
  save(); T.show = r; T.flown = [g.at, ...(T.flown || [])].slice(0, 7); T.res = { ...r, text: r.back ? `Out at ${x2(r.m)}` : `Gone at ${x2(g.at)}` };
}
