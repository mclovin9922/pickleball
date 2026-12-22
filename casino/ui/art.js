// Everything drawn: the street, the wheel, cards and slot symbols. Returns SVG or HTML strings.
import { WHEEL, colour, rankOf } from '../engine/casino.js';
import { job } from '../engine/life.js';

const SKIES = { day: ['#1a8090', '#ffdcb0'], dusk: ['#0f5a6b', '#ff9d6e'], night: ['#08303f', '#c9604f'] };
const rect = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
const windows = (x, y, cols, rows, dx, dy, w, h, seed) => {
  let o = ''; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) o += rect(x + c * dx, y + r * dy, w, h, (r * 7 + c * 5 + seed) % 3 ? '#ffe2a8' : '#2c5a66');
  return o;
};
const LOT = { studio: 100, house: 170, duplex: 190, building: 180 };
const G = 350; // ground line
function lot(type, x, i, owed) {
  let o = '';
  if (type === 'studio') o = rect(x, G - 90, 84, 90, '#f4efe4') + rect(x + 58, G - 90, 26, 90, '#d5cdbd') + rect(x - 5, G - 100, 94, 12, '#d92f26') + rect(x + 10, G - 42, 20, 42, '#0b5563') + rect(x + 38, G - 70, 14, 22, '#ffe2a8') + rect(x + 10, G - 74, 18, 18, '#ffe2a8');
  if (type === 'house') o = rect(x + 6, G - 82, 138, 82, '#fff') + rect(x + 104, G - 82, 40, 82, '#d9e6e4') + `<path d="M${x - 6} ${G - 80}L${x + 74} ${G - 142}L${x + 156} ${G - 80}Z" fill="#a3271f"/><path d="M${x + 74} ${G - 142}L${x + 156} ${G - 80}H${x + 104}Z" fill="#7d1a15"/>` + rect(x + 62, G - 48, 24, 48, '#0b5563') + rect(x + 22, G - 60, 26, 26, '#ffe2a8') + rect(x + 110, G - 60, 22, 26, '#ffe2a8');
  if (type === 'duplex') o = rect(x, G - 122, 164, 122, '#f7b98b') + rect(x + 120, G - 122, 44, 122, '#de9566') + rect(x - 5, G - 132, 174, 12, '#0b5563') + windows(x + 16, G - 106, 4, 1, 37, 0, 22, 28, i) + rect(x + 20, G - 50, 26, 50, '#7d1a15') + rect(x + 102, G - 50, 26, 50, '#7d1a15') + rect(x + 58, G - 52, 28, 26, '#ffe2a8');
  if (type === 'building') o = rect(x, G - 236, 150, 236, '#cfe0dd') + rect(x + 108, G - 236, 42, 236, '#a3bfbc') + rect(x - 5, G - 246, 160, 12, '#07343e') + rect(x + 26, G - 272, 34, 28, '#7d1a15') + windows(x + 14, G - 220, 4, 5, 35, 34, 20, 20, i) + rect(x + 58, G - 40, 34, 40, '#07343e');
  if (owed) o += rect(x + 30, G - 26, 62, 24, '#fff', 'stroke="#10272d" stroke-width="2"') + `<text x="${x + 61}" y="${G - 9}" text-anchor="middle" font-size="13" font-weight="800" fill="#10272d">LOAN</text>`;
  return o;
}

/** Where things stand on the street, in world units. `H` is the world's height. */
export const PLACE = { crime: 90, home: 238, casino: 509, work: 800, bank: 1010, property: 1190 }, H = 420, FEET = G + 30;
export const worldWidth = (s) => 1130 + Math.max(230, s.props.slice(0, 10).reduce((t, p) => t + LOT[p.type], 0)) + 60;
/** The scenery between 0 and W. The camera is the viewBox, set by the caller. */
export function street(s, W, sky, ready) {
  let x = 1130, lots = '';
  s.props.slice(0, 10).forEach((p, i) => { lots += lot(p.type, x, i, p.loan) + (p.broken ? `<path d="M${x + 30} ${G - 110}l10-22 10 22z" fill="#ffb27a" stroke="#10272d" stroke-width="2"/>` : ''); x += LOT[p.type]; });
  const [a, b] = SKIES[sky], j = job(s), at = (id, label, art) => `<a data-act="go" data-v="${id}" role="button" tabindex="0" aria-label="${label}"><g class="hot">${art}</g></a>`;
  let far = '', near = '';
  for (let i = 0, p = -20; p < W; i++) { const w = 46 + (i * 37) % 50, h = 70 + (i * 53) % 110; far += rect(p, G - h, w, h, sky === 'night' ? '#6b4a58' : '#d98a72'); p += w + 6; }
  for (let i = 0, p = -10; p < W; i++) { const w = 60 + (i * 41) % 70, h = 34 + (i * 29) % 60; near += rect(p, G - h, w, h, sky === 'night' ? '#43303f' : '#8a4a51'); p += w + 14; }
  const bulbs = Array.from({ length: 15 }, (_, i) => `<circle cx="${392 + i * 17.6}" cy="${G - 206}" r="4.5" fill="${i % 2 ? '#ffe9b8' : '#ffb27a'}"/><circle cx="${392 + i * 17.6}" cy="${G - 142}" r="4.5" fill="${i % 2 ? '#ffb27a' : '#ffe9b8'}"/>`).join('');
  const casino = rect(372, G - 134, 288, 134, '#b3261e') + rect(580, G - 134, 80, 134, '#8c1a14') + rect(362, G - 222, 294, 96, '#7c121b') + rect(374, G - 214, 270, 80, '#fff4dd') + `<text x="509" y="${G - 158}" text-anchor="middle" font-family="Bowlby One,Impact" font-size="42" fill="#b3261e">CASINO</text>${bulbs}${rect(462, G - 84, 94, 84, '#3f0a0e')}${rect(470, G - 76, 36, 76, '#ffcf8f')}${rect(512, G - 76, 36, 76, '#ffcf8f')}<path d="M440 ${G - 92}h138l16 22H424z" fill="#fff4dd"/><path d="M463 ${G - 92}h23l-3 22h-28zM509 ${G - 92}h23l5 22h-28zM555 ${G - 92}h23l16 22h-28z" fill="#d92f26"/>${rect(390, G - 92, 34, 50, '#ffcf8f')}${rect(602, G - 92, 34, 50, '#ffcf8f')}`;
  const home = rect(150, G - 168, 176, 168, '#e9dcc8') + rect(276, G - 168, 50, 168, '#c9b89f') + rect(144, G - 178, 188, 12, '#5a3a35') + windows(166, G - 150, 4, 3, 39, 42, 22, 26, 1) + rect(224, G - 44, 30, 44, '#5a3a35') + `<text x="238" y="${G - 184}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">Home</text>`;
  const shed = rect(32, G - 96, 104, 96, '#47626a') + rect(108, G - 96, 28, 96, '#304950') + `<path d="M26 ${G - 94}l58-30 58 30z" fill="#26393f"/>` + rect(44, G - 62, 56, 62, '#b9cbcb') + [0, 1, 2, 3, 4].map((i) => rect(44, G - 54 + i * 12, 56, 3, '#7f9a9c')).join('') + (s.ops.drug || s.ops.gun ? rect(60, G - 86, 22, 14, '#ffe2a8') : '');
  const shop = (X, w, h, wall, side, sign, ink, text) => rect(X - w / 2, G - h, w, h, wall) + rect(X + w / 2 - 34, G - h, 34, h, side) + rect(X - w / 2 - 6, G - h - 8, w + 12, 10, '#10272d') + rect(X - w / 2 + 8, G - h + 12, w - 16, 34, sign) + `<text x="${X}" y="${G - h + 36}" text-anchor="middle" font-size="${Math.min(21, (w - 26) / text.length * 1.7).toFixed(1)}" font-weight="800" fill="${ink}">${text}</text>` + windows(X - w / 2 + 14, G - h + 58, Math.floor((w - 50) / 32), Math.max(1, Math.floor((h - 118) / 34)), 32, 34, 20, 22, 2) + rect(X - 18, G - 50, 36, 50, '#10272d') + rect(X - 14, G - 46, 28, 46, '#ffcf8f');
  const work = j ? shop(800, 200, 186, '#f4d9a8', '#dbb87d', j.top === '#ffffff' ? '#0b5563' : j.top, j.top === '#e8b52c' ? '#10272d' : '#fff', j.place.replace('&', '&amp;')) : shop(800, 200, 150, '#b9c4c4', '#96a5a6', '#f4efe4', '#47626a', s.quit ? 'Your old job' : 'Not hiring');
  const bank = shop(1010, 150, 156, '#cfe0dd', '#a3bfbc', '#07343e', '#fff', 'Exchange');
  const sale = s.props.length ? '' : rect(1140, G - 70, 170, 48, '#fff') + rect(1158, G - 24, 6, 24, '#fff') + rect(1286, G - 24, 6, 24, '#fff') + `<text x="1225" y="${G - 39}" text-anchor="middle" font-size="19" font-weight="800" fill="#d92f26">Lots for sale</text>`;
  const cop = s.court ? `<g>${rect(334, G + 40, 104, 20, '#fff')}<path d="M352 ${G + 40}l12-16h42l14 16z" fill="#10272d"/>${rect(334, G + 48, 104, 5, '#10272d')}${rect(374, G + 16, 11, 8, '#d92f26')}${rect(386, G + 16, 11, 8, '#2f7be0')}<circle cx="356" cy="${G + 60}" r="9" fill="#10272d"/><circle cx="416" cy="${G + 60}" r="9" fill="#10272d"/></g>` : '';
  const pin = ready.map((id) => { const y = { job: 206, drug: 138, gun: 138 }[id], X = id === 'job' ? 800 : id === 'drug' ? 70 : 104; return `<g class="pin"><path d="M${X} ${G - y}l-14-18a18 18 0 1 1 28 0z" fill="#fff"/><path d="M${X - 2.5} ${G - y - 42}h5v15h-5zM${X - 2.5} ${G - y - 24}h5v5h-5z" fill="#d92f26"/></g>`; }).join('');
  let dash = ''; for (let p = 10; p < W; p += 80) dash += rect(p, G + 52, 40, 4, '#f3dfc0');
  const sun = sky === 'night' ? `<circle cx="${W * .5}" cy="90" r="24" fill="#f7ead0"/>` : `<circle cx="${W * .52}" cy="${sky === 'day' ? 110 : 226}" r="${sky === 'day' ? 38 : 62}" fill="#fff0cf"/>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${rect(0, 0, W, H, 'url(#sky)')}${sun}${far}${near}${rect(0, G, W, 70, '#2b3d43')}${rect(0, G, W, 34, '#d9c9b4')}${rect(0, G + 34, W, 4, '#a8957d')}${at('crime', 'Side jobs', shed)}${at('home', 'Home', home)}${at('casino', 'Casino', casino)}${at('work', 'Work', work)}${at('stocks', 'Stocks', bank)}${at('property', 'Property', sale + lots)}${dash}${cop}${pin}`;
}

export function wheel(angle = 0) {
  const n = 37, R = 100, seg = 2 * Math.PI / n, at = (r, t) => `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`;
  const fill = { zero: '#12784f', red: '#c62821', black: '#16191d' };
  const slices = WHEEL.map((v, i) => { const a = (i - .5) * seg, b = (i + .5) * seg;
    return `<path d="M${at(R, a)}A${R} ${R} 0 0 1 ${at(R, b)}L${at(58, b)}A58 58 0 0 0 ${at(58, a)}Z" fill="${fill[colour(v)]}" stroke="#f3dfc0" stroke-width=".6"/><text transform="rotate(${i * 360 / n}) translate(0 -87)" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${v}</text>`; }).join('');
  return `<svg class="wheel" viewBox="-116 -122 232 238" aria-hidden="true"><circle r="113" fill="#3b1713"/><circle r="105" fill="#8a4a2a"/><g class="spin" style="transform:rotate(${angle}deg)">${slices}<circle r="58" fill="#8a4a2a"/><circle r="40" fill="#a65f38"/><path d="M-34 0H34M0-34V34" stroke="#ffd9a6" stroke-width="7" stroke-linecap="round"/><circle r="11" fill="#ffd9a6"/></g><circle cy="-69" r="6" fill="#fff" stroke="#10272d"/><path d="M-9-121h18l-9 16z" fill="#ffb27a"/></svg>`;
}
export const angleFor = (n) => -WHEEL.indexOf(n) * 360 / 37;

const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['♠', '♥', '♣', '♦'], WORD = ['spades', 'hearts', 'clubs', 'diamonds'];
export const card = (c) => { const u = Math.floor(c / 13); return `<div class="card ${u % 2 ? 'h' : ''}" role="img" aria-label="${RANK[rankOf(c)]} of ${WORD[u]}">${RANK[rankOf(c)]}<i>${SUIT[u]}\uFE0E</i></div>`; };
export const cards = (list, hide) => `<div class="cards">${list.map((c, i) => (hide && i ? '<div class="card back" role="img" aria-label="Face-down card"></div>' : card(c))).join('')}</div>`;

const SYM = {
  seven: '<path d="M9 8h32v9L27 44H15l13-27H9z" fill="#d92f26"/>',
  bar: '<rect x="2" y="14" width="46" height="22" rx="4" fill="#10272d"/><text x="25" y="31" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">BAR</text>',
  bell: '<path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H7c2-4 5-6 5-13 0-9 3-17 13-17z" fill="#f2a53a"/><path d="M25 6c10 0 13 8 13 17 0 7 3 9 5 13H29c3-10 2-22-4-30z" fill="#d4841d"/><circle cx="25" cy="41" r="5" fill="#8a4a2a"/>',
  plum: '<circle cx="25" cy="28" r="17" fill="#6d2f7d"/><path d="M25 11a17 17 0 0 1 0 34c6-10 6-24 0-34z" fill="#512060"/><path d="M25 12q2-8 11-9-1 8-11 9z" fill="#2f8a4e"/>',
  lemon: '<path d="M4 27c3-2 5-13 20-13s18 9 22 13c-4 4-7 13-22 13S7 30 4 27z" fill="#ffd33d"/><path d="M46 27c-4 4-7 13-22 13-6 0-10-2-13-4 14 2 26-2 35-9z" fill="#e5ad14"/>',
  cherry: '<path d="M15 33Q18 12 36 6 33 20 35 31" fill="none" stroke="#2f8a4e" stroke-width="3"/><circle cx="14" cy="36" r="10" fill="#d92f26"/><circle cx="35" cy="35" r="10" fill="#b3201a"/><circle cx="11" cy="32" r="2.5" fill="#fff"/><circle cx="32" cy="31" r="2.5" fill="#fff"/>',
};
export const symbol = (id) => `<svg viewBox="0 0 50 50" role="img" aria-label="${id}">${SYM[id]}</svg>`;
