// The roulette wheel, cards and slot symbols. Returns SVG or HTML strings. The street is in street.js.
import { WHEEL, colour, rankOf } from '../engine/casino.js';

/** The wheel. `.spin` is the rotor. With `play` it has a separate `.ball` for the spin view to drive, and no pointer. */
export function wheel(angle = 0, play = false) {
  const n = 37, seg = 2 * Math.PI / n, at = (r, t) => `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`, id = play ? 'wp' : 'ws';
  const fill = { zero: '#1d6b48', red: '#a32a22', black: '#14171b' };
  const ring = (a, b, R, r) => `M${at(R, a)}A${R} ${R} 0 0 1 ${at(R, b)}L${at(r, b)}A${r} ${r} 0 0 0 ${at(r, a)}Z`;
  const slices = WHEEL.map((v, i) => { const a = (i - .5) * seg, b = (i + .5) * seg, c = fill[colour(v)];
    return `<g data-n="${v}"><path d="${ring(a, b, 100, 80)}" fill="${c}"/><path d="${ring(a, b, 80, 60)}" fill="${c}"/><path d="${ring(a, b, 80, 60)}" fill="#000" opacity=".34"/><path d="M${at(100, a)}L${at(60, a)}" stroke="#d9bb7c" stroke-width=".8"/><text transform="rotate(${(i * 360 / n).toFixed(3)}) translate(0 -86.4)" text-anchor="middle" font-size="10.5" font-weight="700" font-family="Barlow Condensed,sans-serif" fill="#fff">${v}</text></g>`; }).join('');
  const studs = Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45 + 22.5}) translate(0 -112)" d="${i % 2 ? 'M0-4.5L2 0 0 4.5-2 0Z' : 'M-4.5 0L0-2 4.5 0 0 2Z'}" fill="#e2c58a"/>`).join('');
  return `<svg class="wheel" viewBox="-130 -130 260 260" aria-hidden="true"><defs>
    <radialGradient id="${id}a"><stop offset=".8" stop-color="#2a130b"/><stop offset=".9" stop-color="#6b3a20"/><stop offset=".97" stop-color="#8a5130"/><stop offset="1" stop-color="#3a1c10"/></radialGradient>
    <radialGradient id="${id}b" cx=".42" cy=".36"><stop offset="0" stop-color="#a5683d"/><stop offset=".6" stop-color="#6d3c22"/><stop offset="1" stop-color="#3b1d11"/></radialGradient>
    <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3b2"/><stop offset=".5" stop-color="#c79a4e"/><stop offset="1" stop-color="#7d5823"/></linearGradient>
    <radialGradient id="${id}d" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e3e2dc"/><stop offset="1" stop-color="#8f8d86"/></radialGradient></defs>
    <circle r="128" fill="url(#${id}a)"/><circle r="121" fill="none" stroke="url(#${id}c)" stroke-width="1.6"/><circle r="103" fill="#1b0d08"/>${studs}
    <g class="spin" style="transform:rotate(${angle}deg)">${slices}<circle r="100" fill="none" stroke="url(#${id}c)" stroke-width="2"/><circle r="80" fill="none" stroke="#d9bb7c" stroke-width=".8"/><circle r="60" fill="url(#${id}b)" stroke="url(#${id}c)" stroke-width="2"/><circle r="38" fill="none" stroke="#2a130b" stroke-width="1" opacity=".6"/><path d="M-30 0H30M0-30V30" stroke="url(#${id}c)" stroke-width="5" stroke-linecap="round"/>${[0, 90, 180, 270].map((a) => `<circle transform="rotate(${a})" cy="-31" r="4.6" fill="url(#${id}c)"/>`).join('')}<circle r="12" fill="url(#${id}c)" stroke="#5d3e17" stroke-width=".8"/><circle r="5" fill="#fbeec9"/></g>
    ${play ? `<g class="ball"><circle r="5" cx="1" cy="1.6" fill="#000" opacity=".45"/><circle r="4.7" fill="url(#${id}d)"/></g>` : '<path d="M-9-130h18l-9 20z" fill="#e2c58a" stroke="#2a130b"/>'}</svg>`;
}
export const angleFor = (n) => -WHEEL.indexOf(n) * 360 / 37;

const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['♠', '♥', '♣', '♦'], WORD = ['spades', 'hearts', 'clubs', 'diamonds'];
const cardBox = (cls, d, label, inner) => `<div class="card ${cls} ${d === null ? '' : 'new'}" ${d === null ? '' : `style="--d:${d}ms"`} role="img" aria-label="${label}">${inner}</div>`;
export const card = (c, d = null) => { const u = Math.floor(c / 13), r = RANK[rankOf(c)], pip = SUIT[u] + '\uFE0E'; return cardBox(`${u % 2 ? 'h' : ''} ${/[JQK]/.test(r) ? 'court' : ''}`, d, `${r} of ${WORD[u]}`, `<b>${r}<i>${pip}</i></b><em>${/[JQK]/.test(r) ? r : pip}</em>`); };
/** A hand. Cards from `from` on are dealt in, each delayed by delay(i). `hide` keeps all but the first face down. */
export const cards = (list, hide, from = Infinity, delay = (i) => i * 200) => `<div class="cards">${list.map((c, i) => { const d = i >= from ? delay(i) : null; return hide && i ? cardBox('back', d, 'Face-down card', '') : card(c, d); }).join('')}</div>`;

export const short = (x) => { const [n, u] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k'], [1, '']].find(([m]) => x >= m) || [1, '']; return +(Math.floor(x / n * 10 + 1e-6) / 10).toFixed(x / n >= 100 ? 0 : 1) + u; };
const CHIPS = [[1, '#7c8b93'], [5, '#b0302a'], [10, '#2f64a8'], [25, '#2c7a50'], [50, '#c4692a'], [100, '#23272c'], [250, '#a63d6d'], [500, '#5f3f97']];
/** A casino chip for any amount, coloured by the largest denomination in it. */
export function chip(x, label = short(x), gold) {
  let v = x; while (v >= 1000) v /= 1000; const c = gold ? '#b98a35' : (CHIPS.filter(([d]) => d <= v).at(-1) || CHIPS[0])[1], n = label.length;
  return `<svg class="chipart" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="${c}"/><circle cx="30" cy="30" r="25.2" fill="none" stroke="#f5efe0" stroke-width="7.4" stroke-dasharray="13.2 13.19" transform="rotate(-15 30 30)"/><circle cx="30" cy="30" r="29" fill="none" stroke="#000" stroke-opacity=".35"/><circle cx="30" cy="30" r="20.5" fill="${c}"/><circle cx="30" cy="30" r="18.6" fill="#f8f3e6"/><circle cx="30" cy="30" r="16.6" fill="none" stroke="${c}" stroke-width=".9" stroke-dasharray="2 1.6"/><text x="30" y="${n > 4 ? 34 : 35.5}" text-anchor="middle" font-size="${n > 4 ? 12 : n > 3 ? 14.5 : 17}" font-weight="700" font-family="Barlow Condensed,sans-serif" fill="#15191b">${label}</text></svg>`;
}
/** Chips sitting on a bet. */
export const pile = (x, dropped) => (x ? `<span class="pile ${dropped ? 'drop' : ''}">${chip(x)}</span>` : '');

const SYM = {
  seven: '<path d="M9 8h32v9L27 44H15l13-27H9z" fill="#a8302a"/>',
  bar: '<rect x="2" y="14" width="46" height="22" rx="4" fill="#10272d"/><text x="25" y="31" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">BAR</text>',
  bell: '<path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H7c2-4 5-6 5-13 0-9 3-17 13-17z" fill="#cf9440"/><path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H29c3-10 2-22-4-30z" fill="#a56e27"/><circle cx="25" cy="41" r="5" fill="#5b3420"/>',
  plum: '<circle cx="25" cy="28" r="17" fill="#563060"/><path d="M25 11a17 17 0 0 1 0 34c6-10 6-24 0-34z" fill="#3f2147"/><path d="M25 12q2-8 11-9-1 8-11 9z" fill="#3f6b45"/>',
  lemon: '<path d="M4 27c3-2 5-13 20-13s18 9 22 13c-4 4-7 13-22 13S7 30 4 27z" fill="#d6ab3a"/><path d="M46 27c-4 4-7 13-22 13-6 0-10-2-13-4 14 2 26-2 35-9z" fill="#ad8423"/>',
  cherry: '<path d="M15 33Q18 12 36 6 33 20 35 31" fill="none" stroke="#3f6b45" stroke-width="3"/><circle cx="14" cy="36" r="10" fill="#a8302a"/><circle cx="35" cy="35" r="10" fill="#86231d"/><circle cx="11" cy="32" r="2.5" fill="#fff"/><circle cx="32" cy="31" r="2.5" fill="#fff"/>',
};
export const symbol = (id) => `<svg viewBox="0 0 50 50" role="img" aria-label="${id}">${SYM[id]}</svg>`;
