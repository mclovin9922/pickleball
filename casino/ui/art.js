// The roulette wheel, cards and slot symbols. Returns SVG or HTML strings. The street is in street.js.
import { WHEEL, colour, rankOf } from '../engine/casino.js';

export function wheel(angle = 0) {
  const n = 37, R = 100, seg = 2 * Math.PI / n, at = (r, t) => `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`;
  const fill = { zero: '#1f5a41', red: '#8f231e', black: '#16191d' };
  const slices = WHEEL.map((v, i) => { const a = (i - .5) * seg, b = (i + .5) * seg;
    return `<path d="M${at(R, a)}A${R} ${R} 0 0 1 ${at(R, b)}L${at(58, b)}A58 58 0 0 0 ${at(58, a)}Z" fill="${fill[colour(v)]}" stroke="#c9ae78" stroke-width=".6"/><text transform="rotate(${i * 360 / n}) translate(0 -87)" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${v}</text>`; }).join('');
  return `<svg class="wheel" viewBox="-116 -122 232 238" aria-hidden="true"><circle r="113" fill="#1d100c"/><circle r="105" fill="#5b3420"/><g class="spin" style="transform:rotate(${angle}deg)">${slices}<circle r="58" fill="#5b3420"/><circle r="40" fill="#74462b"/><path d="M-34 0H34M0-34V34" stroke="#d8b36a" stroke-width="7" stroke-linecap="round"/><circle r="11" fill="#d8b36a"/></g><circle cy="-69" r="6" fill="#fff" stroke="#10272d"/><path d="M-9-121h18l-9 16z" fill="#d99a4c"/></svg>`;
}
export const angleFor = (n) => -WHEEL.indexOf(n) * 360 / 37;

const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['♠', '♥', '♣', '♦'], WORD = ['spades', 'hearts', 'clubs', 'diamonds'];
export const card = (c) => { const u = Math.floor(c / 13); return `<div class="card ${u % 2 ? 'h' : ''}" role="img" aria-label="${RANK[rankOf(c)]} of ${WORD[u]}">${RANK[rankOf(c)]}<i>${SUIT[u]}\uFE0E</i></div>`; };
export const cards = (list, hide) => `<div class="cards">${list.map((c, i) => (hide && i ? '<div class="card back" role="img" aria-label="Face-down card"></div>' : card(c))).join('')}</div>`;

const SYM = {
  seven: '<path d="M9 8h32v9L27 44H15l13-27H9z" fill="#a8302a"/>',
  bar: '<rect x="2" y="14" width="46" height="22" rx="4" fill="#10272d"/><text x="25" y="31" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">BAR</text>',
  bell: '<path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H7c2-4 5-6 5-13 0-9 3-17 13-17z" fill="#cf9440"/><path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H29c3-10 2-22-4-30z" fill="#a56e27"/><circle cx="25" cy="41" r="5" fill="#5b3420"/>',
  plum: '<circle cx="25" cy="28" r="17" fill="#563060"/><path d="M25 11a17 17 0 0 1 0 34c6-10 6-24 0-34z" fill="#3f2147"/><path d="M25 12q2-8 11-9-1 8-11 9z" fill="#3f6b45"/>',
  lemon: '<path d="M4 27c3-2 5-13 20-13s18 9 22 13c-4 4-7 13-22 13S7 30 4 27z" fill="#d6ab3a"/><path d="M46 27c-4 4-7 13-22 13-6 0-10-2-13-4 14 2 26-2 35-9z" fill="#ad8423"/>',
  cherry: '<path d="M15 33Q18 12 36 6 33 20 35 31" fill="none" stroke="#3f6b45" stroke-width="3"/><circle cx="14" cy="36" r="10" fill="#a8302a"/><circle cx="35" cy="35" r="10" fill="#86231d"/><circle cx="11" cy="32" r="2.5" fill="#fff"/><circle cx="32" cy="31" r="2.5" fill="#fff"/>',
};
export const symbol = (id) => `<svg viewBox="0 0 50 50" role="img" aria-label="${id}">${SYM[id]}</svg>`;
