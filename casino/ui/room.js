// The walk-up: one room, drawn as a scene, where every object is a way into a panel that already exists. Better homes get theirs in phase 2.
import { DAYS } from '../engine/config.js';
import { tasks, dirtyTotal, billsTotal, billsNight, weekday, usd } from '../engine/life.js';
import { quarter } from '../engine/saga.js';
import { PAPER, rect, path } from './cut.js';
import { back } from './decor.js';
import { avatar, pet } from './avatar.js';
import { GOODS, infoOf, shown } from '../engine/goods.js';
import { GOOD, curioArt } from './goods.js';

/** Is this life at home in a place that has a room to stand in? */
export const hasRoom = (s) => (PAPER || s.home === 0) && !s.jail && !s.fugitive && !s.office && !s.era;

const many = (n, f) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i)).join('');
const line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

/** Sizes the scene to its box: a tall room on a phone, a wide one on a desk. x and y are the bottom left corner of each thing. */
function plan(aspect) {
  const tall = aspect < 1.2, W = tall ? 400 : 430 * aspect, H = tall ? Math.max(380, 400 / aspect) : 430, F = Math.round(H * (tall ? .5 : .6)), D = H - F, k = tall ? 1 : W / 1100;
  const at = tall
    ? { door: [8, F], mail: [98, F - 84], win: [164, F - 98], dresser: [156, F + 4], closet: [292, F], couch: [4, F + D * .43], table: [16, F + D * .74], bed: [222, F + D * .72], board: [150, H - 12], me: [196, F + D * .53], kin: [112, F + D * .2], kid: [262, F + D * .24], pet: [184, F + D * .74] }
    : { door: [50 * k, F], mail: [152 * k, F - 84], win: [420 * k, F - 88], dresser: [300 * k, F + 4], closet: [930 * k, F], couch: [180 * k, F + D * .5], table: [390 * k, F + D * .78], bed: [780 * k, F + D * .62], board: [600 * k, H - 14], me: [600 * k, F + D * .46], kin: [470 * k, F + D * .2], kid: [720 * k, F + D * .3], pet: [540 * k, F + D * .72] };
  return { tall, W, H, F, D, at };
}
const SKY = { day: ['#56707a', '#c9b59a'], dusk: ['#16323d', '#c4683f'], night: ['#060d13', '#3a2630'] };

export const ART = {
  door: (x, y) => rect(x - 5, y - 184, 94, 184, '#1a1210') + rect(x, y - 178, 84, 178, '#4d3024') + rect(x + 9, y - 166, 66, 62, '#3f271d') + rect(x + 9, y - 94, 66, 82, '#3f271d') + `<circle cx="${x + 42}" cy="${y - 134}" r="3" fill="#c9a24b"/>` + rect(x + 70, y - 96, 8, 16, '#8d713a') + rect(x + 66, y - 118, 14, 5, '#8b9296') + line(`M${x + 66} ${y - 115}q-14 12-26 0`, '#8b9296', 1.5) + rect(x - 2, y - 5, 88, 5, '#e2b56c', 'opacity=".5"'),
  mail: (x, y, s, due, n) => rect(x, y - 52, 50, 46, '#2a1d17') + rect(x + 3, y - 49, 44, 40, '#3a2a22') + rect(x - 3, y - 6, 56, 6, '#5b4034') + many(3, (i) => rect(x + 3, y - 36 + i * 13, 44, 2, '#1c1310')) + many(Math.min(9, n), (i) => `<g transform="rotate(${(i * 37) % 23 - 11} ${x + 25} ${y - 12})">${rect(x + 5 + (i * 7) % 9, y - 20 - i * 5, 32, 20, i < s.strikes * 3 ? '#c9594a' : '#e6dcc8')}${line(`M${x + 5 + (i * 7) % 9} ${y - 20 - i * 5}l16 11 16-11`, '#0004', 1.5)}</g>`),
  dresser: (x, y, dishes) => rect(x + 4, y - 4, 8, 8, '#1c1310') + rect(x + 100, y - 4, 8, 8, '#1c1310') + rect(x, y - 62, 112, 60, '#4a3026') + rect(x - 4, y - 68, 120, 8, '#63432f') + many(2, (i) => rect(x + 7, y - 55 + i * 26, 98, 22, '#3b251d') + rect(x + 48, y - 46 + i * 26, 16, 4, '#b08d45')) + rect(x + 76, y - 62, 36, 60, '#000', 'opacity=".14"')
    + many(dishes, (i) => `<ellipse cx="${x + 92 + (i % 2) * 3 - 1}" cy="${y - 72 - i * 5}" rx="17" ry="4.500" fill="${i % 3 === 1 ? '#8fa3a6' : '#d9d2c3'}" stroke="#0005"/>`) + (dishes > 3 ? rect(x + 88, y - 86 - dishes * 5, 9, 14, '#7c2620') : ''),
  phone: (x, y, hot) => `<ellipse cx="${x + 26}" cy="${y - 69}" rx="24" ry="4" fill="#0004"/>` + path(`M${x + 6} ${y - 70}l6-22h28l6 22z`, '#15191b') + `<circle cx="${x + 26}" cy="${y - 81}" r="8" fill="#d9d2c3"/><circle cx="${x + 26}" cy="${y - 81}" r="3.500" fill="#15191b"/>` + path(`M${x + 2} ${y - 98}q24-11 48 0v8h-11v-4q-13-4-26 0v4H${x + 2}z`, '#23292c') + (hot ? `<circle cx="${x + 45}" cy="${y - 73}" r="3" fill="#ff6a4a"/>` : ''),
  closet: (x, y, s) => rect(x, y - 188, 100, 188, '#33211a') + rect(x + 5, y - 182, 44, 180, '#472d22') + rect(x + 43, y - 96, 3, 18, '#b08d45') + rect(x + 52, y - 182, 44, 180, '#15100e') + rect(x + 55, y - 176, 38, 150, '#7f9a9c') + path(`M${x + 55} ${y - 60}L${x + 93} ${y - 140}V${y - 110}L${x + 55} ${y - 32}Z`, '#fff', 'opacity=".16"') + path(`M${x + 60} ${y - 26}q3-68 14-74 13 6 14 74z`, '#28343a', 'opacity=".8"') + `<circle cx="${x + 74}" cy="${y - 112}" r="9" fill="#28343a" opacity=".8"/>` + (s.things.includes('suit') ? path(`M${x + 12} ${y - 164}l14-7 14 7 3 62H${x + 9}z`, '#0f1417') + path(`M${x + 21} ${y - 168}l5 22 5-22z`, '#e9e0cd') : ''),
  couch: (x, y, partner) => `<ellipse cx="${x + 92}" cy="${y}" rx="94" ry="7" fill="#0006"/>` + rect(x + 14, y - 8, 8, 9, '#15100e') + rect(x + 162, y - 8, 8, 9, '#15100e') + path(`M${x + 14} ${y - 30}V${y - 66}q0-12 13-12h130q13 0 13 12v36z`, '#5d2a26') + rect(x + 18, y - 40, 148, 32, '#74352e') + rect(x + 91, y - 40, 2, 24, '#0004') + path(`M${x} ${y - 7}V${y - 46}q0-11 11-11t11 11v39zM${x + 162} ${y - 7}V${y - 46}q0-11 11-11t11 11v39z`, '#6a302a') + rect(x + 18, y - 16, 148, 8, '#4a201c') + path(`M${x + 122} ${y - 41}l-6-24 25-5 6 25z`, '#c08a45')
    + (partner ? path(`M${x + 26} ${y - 76}h44l7 40-14-4-9 10-12-9-12 6z`, '#35616a') + path(`M${x + 26} ${y - 76}h44l1 7H${x + 26}z`, '#4a7d86') : ''),
  table: (x, y, laptop) => `<ellipse cx="${x + 72}" cy="${y}" rx="78" ry="5" fill="#0005"/>` + rect(x + 8, y - 28, 7, 28, '#2a1b14') + rect(x + 130, y - 28, 7, 28, '#2a1b14') + path(`M${x} ${y - 28}l10-14h125l10 14z`, '#6b4833') + rect(x, y - 28, 145, 6, '#4a3022')
    + `<g transform="rotate(-5 ${x + 38} ${y - 36})">${path(`M${x + 12} ${y - 30}l7-14h40l5 14z`, '#ddd5c2')}${line(`M${x + 21} ${y - 41}h36M${x + 19} ${y - 37}h17M${x + 41} ${y - 37}h17M${x + 17} ${y - 33}h17M${x + 41} ${y - 33}h18`, '#5b5a55', 1.6)}</g>`
    + (laptop ? path(`M${x + 84} ${y - 33}l5-7h42l5 7z`, '#8b9296') + path(`M${x + 88} ${y - 40}l-3-31h50l-3 31z`, '#20272b') + path(`M${x + 91} ${y - 43}l-2-25h42l-2 25z`, '#7fc0c4') + line(`M${x + 95} ${y - 50}l8-6 7 3 8-9 6 4`, '#0f3a40', 2) : `<circle cx="${x + 112}" cy="${y - 36}" r="6" fill="#23292c"/>${rect(x + 106, y - 45, 12, 10, '#e6dcc8')}`),
  bed: (x, y, two) => `<ellipse cx="${x + 86}" cy="${y}" rx="92" ry="7" fill="#0006"/>` + rect(x + 160, y - 92, 12, 92, '#2a1b14') + rect(x, y - 44, 9, 44, '#2a1b14') + rect(x + 6, y - 28, 156, 16, '#3b251d') + rect(x + 6, y - 46, 156, 20, '#cfc6b2') + path(`M${x + 4} ${y - 16}V${y - 50}q46-12 98-5l12 40z`, '#2f4d58') + path(`M${x + 88} ${y - 56}l14 1 12 40h-11z`, '#e6dcc8') + path(`M${x + 116} ${y - 48}q-2-19 12-19h22q12 0 11 19z`, '#e9e2d4') + (two ? path(`M${x + 104} ${y - 50}q-2-17 11-17h18q10 0 9 17z`, '#d9cbb4') : '') + path(`M${x + 20} ${y - 48}q30 14 60 0`, 'none', 'stroke="#223b44" stroke-width="2"'),
  board: (x, y, cash) => path(`M${x} ${y}l8-19h84l4 19z`, '#140c08') + (cash ? many(Math.min(4, 1 + Math.floor(Math.log10(cash + 1) - 1)), (i) => rect(x + 14 + i * 18, y - 16 + (i % 2) * 3, 17, 10, '#6d8a5e') + rect(x + 20 + i * 18, y - 16 + (i % 2) * 3, 5, 10, '#d9cfae')) : '') + `<g transform="rotate(${cash ? -8 : 0} ${x} ${y})">${path(`M${x} ${y}l8-19h84l4 19z`, '#54382a', cash ? 'transform="translate(8 -13)"' : '')}</g>` + `<circle cx="${x + 12}" cy="${y - 5}" r="1.800" fill="#0a0604"/>`,
};

/** What you bought in town, where it lives in the room: { under, wall, floor, front }, drawn at different depths. */
function kept(s, p, ww) {
  const { at, tall, W, F, D } = p, n = shown(s), g = (k, x, y, z, a) => (n[k] ? `<g transform="translate(${x} ${y}) scale(${z})">${a || GOOD[n[k].k](n[k])}</g>` : ''), [dx, dy] = at.dresser, [cx, cy] = at.closet, sill = at.win[1] + 5, sx = at.win[0], tx = tall ? 250 : W * .635, ty = F + D * (tall ? .3 : .1);
  return {
    tv: n.tv && [tx, ty], under: g('rug', at.me[0], at.me[1] + 26, tall ? 2.1 : 2.6), wall: g('vase', sx + ww * .16, sill, .72) + g('bowl', sx + ww * .5, sill, .7) + g('sill', sx + ww * .84, sill, .7) + g('radio', cx + 26, cy - 188, .8) + g('clock', cx + 76, cy - 188, .8),
    shelf: n.shelf ? n.shelf.map((x, i) => `<g transform="translate(${dx + 60 + i * 21} ${dy - 68}) scale(.52)">${curioArt(infoOf(x.k).icon)}</g>`).join('') : '', floor: g('lamp', tall ? 16 : at.couch[0] - 26, F + D * .22, 1.35) + g('heater', tall ? 192 : at.kin[0] + 86, F + D * (tall ? .17 : .1), .85) + g('tv', tx, ty, n.tv?.k === 'wall' ? (tall ? .72 : 1.05) : tall ? .86 : 1.1), front: g('chest', at.couch[0] + 92, at.couch[1] + 24, .9), bottle: g('bottle', at.table[0] + 74, at.table[1] - 33, .8),
  };
}
/** Everything in the room: [id, label, status, wants you, x, y, w, h], placed for this shape of screen. */
export function things(s, p = plan(1)) {
  const at = p.at, t = tasks(s), due = billsTotal(s), left = 6 - weekday(s), night = billsNight(s), dirty = Math.floor(dirtyTotal(s)), run = t.find((x) => x !== 'job'), b = (id, label, sub, hot, k, dx, up, w, h) => ({ id, label, sub, hot: !!hot, x: at[k][0] + dx, y: at[k][1] - up, w, h });
  const work = t.includes('job'), knock = s.saga?.knock;
  return [
    b('door', 'Front door', work ? 'Work' : s.spot ? 'Somebody waiting' : 'The street', work || s.spot, 'door', -4, 186, 92, 186),
    b('mail', 'Mail', due ? (left ? `Due ${DAYS[6].slice(0, 3)}` : 'Due tonight') : s.shark ? 'Shark' : 'Paid', night || s.shark || (due && left < 2 && s.clean < due), 'mail', -6, 66, 62, 104),
    b('phone', 'Phone', run ? 'Run to do' : knock ? 'Messages' : 'Contacts', run || knock || s.heist || (s.saga?.op && s.saga.op.ring), 'dresser', -4, 106, 72, 108),
    b('closet', 'Closet', '', false, 'closet', 0, 188, 104, 188),
    b('couch', 'Couch', s.evening ? 'Settled in' : t.length ? '' : 'Evening', s.partner && s.partner.bond < 30, 'couch', 0, 82, 184, 84),
    b('paper', 'Newspaper', s.props.some((x) => x.broken) ? 'Repairs' : '', s.props.some((x) => x.broken), 'table', -2, 52, s.quit ? 78 : 104, 56),
    ...(s.quit ? [b('laptop', 'Laptop', s.bizq ? 'Decision' : '', s.bizq, 'table', 78, 76, 72, 80)] : []),
    ...(shown(s).bottle ? [b('bottle', GOODS[shown(s).bottle.k].name.replace('Bottle of w', 'W'), 'Open it', 0, 'table', 48, 78, 52, 46)] : []),
    b('bed', 'Bed', t.length ? '' : night ? '' : 'Sleep', !t.length && !night && s.evening, 'bed', 0, 94, 176, 98),
    b('board', 'Floorboard', dirty ? usd(dirty) : '', dirty > 0 && weekday(s) > 3, 'board', -6, 40, 112, 46),
  ];
}
/** The scene and its buttons. `box` is the element it goes in, `o.look` dresses you, `o.sky` is the light outside. */
export function room(s, box, o) {
  const p = plan(box.clientWidth / Math.max(1, box.clientHeight)), { W, H, F, D, at, tall } = p, list = things(s, p), [a, b] = SKY[o.sky], due = billsTotal(s), dark = o.sky === 'night';
  const letters = (due ? 1 + Math.floor(weekday(s) / 2) : 0) + s.strikes * 3, dishes = s.mood < 55 ? Math.min(8, 1 + Math.floor((55 - s.mood) / 7)) : 0, [wx, wy] = at.win, ww = tall ? 104 : 150, wh = tall ? Math.min(112, F - 116) : 122;
  const person = (x, y, k, w, q) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="28" ry="5" opacity=".3"/>${avatar(w, q)}</g>`, off = !tasks(s).length, mine = kept(s, p, ww), glow = list.filter((x) => x.hot).map((x) => `<ellipse class="lure" cx="${x.x + x.w / 2}" cy="${x.y + x.h * .55}" rx="${x.w * .72}" ry="${x.h * .62}" fill="url(#lure)"/>`).join('');
  const city = `<svg x="${wx}" y="${wy - wh}" width="${ww}" height="${wh}" viewBox="0 0 ${ww} ${wh}">${rect(0, 0, ww, wh, 'url(#out)')}${many(9, (i) => { const h = 22 + (i * 31) % 50; return rect(i * 19 - 6, wh - h, 17, h, '#1d2a31') + many(4, (j) => ((i * 3 + j) % 3 && o.sky !== 'day' ? rect(i * 19 - 2 + (j % 2) * 6, wh - h + 6 + (j >> 1) * 10, 3, 5, '#e3a860') : '')); })}${o.sky === 'day' ? '' : `<text x="${ww * .56}" y="${wh * .42}" text-anchor="middle" font-family="Limelight,serif" font-size="19" fill="#ff7a56" class="neon">${quarter(s).casino}</text>`}</svg>`;
  const svg = `<svg id="room" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="out" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#33231f"/><stop offset="1" stop-color="#5b3c31"/></linearGradient><linearGradient id="floorg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2b1b14"/><stop offset="1" stop-color="#4a3022"/></linearGradient><radialGradient id="lure"><stop stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient><radialGradient id="bulb"><stop stop-color="#ffdca0" stop-opacity=".5"/><stop offset="1" stop-color="#ffdca0" stop-opacity="0"/></radialGradient></defs>
    ${PAPER ? back('home', W, H, F, ['#33231f', '#6a4638', '#2b1b14', '#5a3a28'], { busy: [[at.door[0] - 8, at.door[0] + 98], [at.closet[0] - (s.box.joined ? 34 : 6), at.closet[0] + 106], [wx - 22, wx + ww + 22], ...(s.partner ? [[at.mail[0], at.mail[0] + 46]] : [])].sort((m, n) => m[0] - n[0]), top: tall ? 12 : 22, room: Math.max(40, F - 150) }) : `${rect(0, 0, W, F, 'url(#wallg)')}${many(Math.ceil(W / 26), (i) => rect(i * 26, 0, 1, F, '#000', 'opacity=".16"'))}${path(`M${W * .72} 0q8 24-6 40t10 46`, 'none', 'stroke="#000" stroke-width="1.500" opacity=".35"')}${rect(0, F - 9, W, 9, '#1f1410')}${rect(0, F, W, D, 'url(#floorg)')}${many(7, (i) => line(`M${W / 2 + (i - 3) * W * .16} ${F}L${W / 2 + (i - 3) * W * .34} ${H}`, '#0005', 1.5))}
    ${path(`M${W * .24} ${H}l${W * .1} ${-D * .52}h${W * .34}l${W * .1} ${D * .52}z`, '#4d2a2c', 'opacity=".75"')}`}
    ${rect(wx - 7, wy - wh - 7, ww + 14, wh + 14, '#1a1210')}${city}${rect(wx + ww / 2 - 1.5, wy - wh, 3, wh, '#1a1210')}${rect(wx, wy - wh / 2 - 1.5, ww, 3, '#1a1210')}${many(4, (i) => rect(wx, wy - wh + i * 6, ww, 3, '#6b5548'))}${rect(wx - 11, wy + 5, ww + 22, 6, '#6b4833')}
    ${s.box.joined ? line(`M${at.closet[0] - 14} ${F - 172}v18`, '#d9d2c3', 1.5) + `<circle cx="${at.closet[0] - 18}" cy="${F - 146}" r="9" fill="#9a2b23"/><circle cx="${at.closet[0] - 9}" cy="${F - 143}" r="9" fill="#7f231d"/>` : ''}
    ${s.partner ? rect(at.mail[0] + 8, F - 176, 32, 26, '#b08d45') + rect(at.mail[0] + 11, F - 173, 26, 20, '#c9d6d2') + `<circle cx="${at.mail[0] + 20}" cy="${F - 164}" r="4" fill="#5b3c31"/><circle cx="${at.mail[0] + 29}" cy="${F - 163}" r="4" fill="#2a1b14"/>` : ''}
    ${mine.under}${mine.wall}${glow}${ART.door(...at.door)}${ART.closet(...at.closet, s)}${ART.mail(...at.mail, s, due, letters)}${ART.dresser(...at.dresser, mine.shelf ? 0 : dishes)}${mine.shelf}${ART.phone(...at.dresser, list.find((x) => x.id === 'phone').hot)}
    ${mine.floor}${off && s.partner ? person(...at.kin, .69, s.partner.look, { mood: 40 + s.partner.bond / 2 }) : ''}${off && s.kid ? person(at.kid[0] + (mine.tv ? (tall ? -62 : 70) : 0), at.kid[1], .4, s.kid.look, { mood: 70, child: true }) : ''}
    ${ART.couch(...at.couch, s.partner)}${mine.front}${ART.bed(...at.bed, s.partner?.married)}${person(...at.me, .74, s.who, o.look)}${ART.table(...at.table, s.quit)}${mine.bottle}${s.pet ? `<g transform="translate(${at.pet[0]} ${at.pet[1]})">${pet(s.pet)}</g>` : ''}${ART.board(...at.board, dirtyTotal(s))}
    ${dark ? rect(0, 0, W, H, '#050b14', 'opacity=".34"') : ''}<ellipse cx="${W * .5}" cy="${F * .5}" rx="${W * .6}" ry="${F}" fill="url(#bulb)" opacity="${o.sky === 'day' ? .35 : 1}"/>${line(`M${W * .5} 0v${tall ? 14 : 22}`, '#15100e', 2)}</svg>`;
  const pct = (v, of) => (v / of * 100).toFixed(2) + '%';
  return svg + list.map((x) => `<button class="apt-spot ${x.hot ? 'wants' : ''} at-${x.id}" data-act="object" data-v="${x.id}" aria-label="${x.label}${x.sub ? `, ${x.sub}` : ''}${x.hot ? ', needs you' : ''}" style="left:${pct(x.x, W)};top:${pct(x.y, H)};width:${pct(x.w, W)};height:${pct(x.h, H)}"><span><b>${x.label}</b>${x.sub ? `<small>${x.sub}</small>` : ''}</span></button>`).join('');
}
