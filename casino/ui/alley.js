// The walk home at the end of the first week, shot from over your shoulder: a wet street in perspective, cut from card.
// Everything stands at a depth z. The horizon is y = 0, the pavement at depth z is y = 300 / z, and things shrink with it.
import { rect as R, path as D, mix, rnd } from './cut.js';
import { avatar } from './avatar.js';
import { FACES } from '../engine/fork.js';

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), n1 = (v) => +v.toFixed(1);
const P = (X, Y, z) => `${n1(X / z)} ${n1(Y / z)}`, quad = (a, b, c, d) => `M${a}L${b}L${c}L${d}Z`;
const G = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`, L = (d, c, w = 2, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`, O = (x, y, rx, ry, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
/** A wall that runs away from you at world x = X, from depth a to depth b, with its windows and a shop at the bottom. */
function wall(X, a, b, top, col, seed, shop) {
  const side = Math.sign(X), far = Math.min(.5, b * .06), c = mix(col, '#152030', far), out = [D(quad(P(X, 300, a), P(X, -top, a), P(X, -top, b), P(X, 300, b)), c)], cols = Math.max(2, Math.round((b - a) * 2.6)), dz = (b - a) / cols;
  for (let k = 1; k < 9; k++) out.push(L(`M${P(X, 300 - k * (300 + top) / 9, a)}L${P(X, 300 - k * (300 + top) / 9, b)}`, '#0d1117', 1, 'opacity=".22"'));
  for (let i = 0; i < cols; i++) for (let f = 0; f < 5; f++) { const y = -90 - f * 190; if (y - 120 < -top) break; const z0 = a + dz * (i + .22), z1 = a + dz * (i + .78), lit = rnd(seed + i * 7, f * 13) > .7; out.push(D(quad(P(X, y, z0), P(X, y - 120, z0), P(X, y - 120, z1), P(X, y, z1)), lit ? '#e0a850' : '#17222e'), lit ? L(`M${P(X, y - 60, z0)}L${P(X, y - 60, z1)}`, '#6b4423', 1.6) : ''); }
  if (shop) { const z0 = a + (b - a) * .12, z1 = b - (b - a) * .12; out.push(D(quad(P(X, 280, z0), P(X, 40, z0), P(X, 40, z1), P(X, 280, z1)), '#262c33'), many(9, (i) => L(`M${P(X, 60 + i * 25, z0)}L${P(X, 60 + i * 25, z1)}`, '#4a535a', 1)), D(quad(P(X, 30, z0), P(X, -30, z0), P(X, -30, z1), P(X, 30, z1)), shop), D(quad(P(X - side * 60, 34, z0), P(X, -8, z0), P(X, -8, z1), P(X - side * 60, 34, z1)), mix(shop, '#0e1218', .35))); }
  return out.join('');
}
const lamp = (z, on = 1) => { const x = -96 / z, k = 1 / z; return `${on ? G(`M${x + 26 * k} ${-420 * k}L${x - 150 * k} ${300 * k}H${x + 230 * k}Z`, 'url(#al-beam)') + O(x + 40 * k, 306 * k, 190 * k, 26 * k, '#ffc868', 'opacity=".2"') : ''}${L(`M${n1(x)} ${n1(300 * k)}V${n1(-430 * k)}q0 ${n1(-24 * k)} ${n1(26 * k)} ${n1(-24 * k)}`, '#10151a', 11 * k)}${G(`M${x + 8 * k} ${-452 * k}h${40 * k}l${8 * k} ${22 * k}h${-56 * k}z`, '#10151a')}${O(x + 28 * k, -428 * k, 20 * k, 7 * k, '#ffe2a0')}`; };
function street() {
  const w = 700;
  return `<defs><linearGradient id="al-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#2c3f4e"/></linearGradient><linearGradient id="al-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd890" stop-opacity=".34"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></linearGradient>${[['al-blue', '#4a90ff'], ['al-red', '#ff5040']].map(([i, c]) => `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}<linearGradient id="al-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33414c"/><stop offset="1" stop-color="#171d24"/></linearGradient></defs>
  ${G(`M-${w}-620H${w}V20H-${w}z`, 'url(#al-sky)')}${O(-96, -236, 26, 26, '#e6e0c6')}${O(-86, -242, 23, 23, '#16202f')}
  ${many(13, (i) => { const h = 34 + rnd(i, 3) * 58; return R(-140 + i * 22, -h, 24, h + 8, ['#1b2733', '#22303c', '#18222d'][i % 3]) + many(3, (j) => (rnd(i, j + 9) > .55 ? R(-134 + i * 22 + (j % 2) * 8, -h + 10 + j * 13, 4, 5, '#c8944a') : '')); })}
  ${G(`M-${w} 520V${n1(300 / 30)}H${w}V520z`, 'url(#al-road)')}
  ${G(quad(P(-118, 300, .5), P(-118, 300, 26), P(300, 300, 26), P(300, 300, .5)), '#5d6465')}${many(17, (i) => { const z = .62 * 1.24 ** i; return L(`M${P(-118, 300, z)}L${P(300, 300, z)}`, '#2e3639', Math.max(.6, 2.4 / z)); })}${[20, 160].map((X) => L(`M${P(X, 300, .5)}L${P(X, 300, 26)}`, '#2e3639', 1.4)).join('')}
  ${G(quad(P(-118, 300, .5), P(-118, 300, 26), P(-146, 324, 26), P(-146, 324, .5)), '#8b9089')}${many(9, (i) => { const z = 1 * 1.42 ** i; return G(quad(P(-540, 324, z), P(-500, 324, z), P(-500, 324, z * 1.16), P(-540, 324, z * 1.16)), '#b9a878', 'opacity=".6"'); })}
  ${wall(-1020, 1.1, 3.2, 900, '#4a3f46', 5, '#5a2c2a')}${wall(-1020, 3.2, 6, 700, '#3c4650', 9)}${wall(-1020, 6, 14, 820, '#453f48', 13)}
  ${wall(300, 5, 13, 780, '#3f4750', 21)}${wall(300, 2.75, 5, 640, '#5a4640', 17, '#2f5a50')}
  ${G(quad(P(300, 300, 1.95), P(300, -760, 1.95), P(300, -640, 2.75), P(300, 300, 2.75)), '#070a0e')}${G(quad(P(300, 300, 2.0), P(300, -300, 2.0), P(300, -300, 2.7), P(300, 300, 2.7)), '#0d1218')}${L(`M${P(300, -210, 2.35)}l-9-4`, '#10151a', 3)}${O(n1(300 / 2.35) - 11, -91, 5, 4, '#d85a3c')}${O(n1(300 / 2.35) - 11, -91, 46, 42, 'url(#al-red)')}
  ${wall(300, .5, 1.95, 760, '#6a4a3e', 3, '#7a3a2c')}
  ${lamp(6.5)}${lamp(3.6)}
  ${[[-300, 1.5, '#e0a850'], [40, 2.6, '#ffd890'], [120, 1.7, '#d85a3c'], [-520, 2.4, '#c8944a'], [-60, 3.4, '#ffd890']].map(([X, z, c]) => O(X / z, 318 / z, 60 / z, 5 / z, c, 'opacity=".3"') + O(X / z + 14 / z, 336 / z, 34 / z, 3 / z, c, 'opacity=".22"')).join('')}`;
}

/** Somebody seen from behind, 185 tall, standing on 0. */
function rear(w, o = {}) {
  const c = o.top || w.top || '#3a4650', H = w.hairColor || '#33211a', S = w.skin, wide = w.build === 'broad' ? 5 : w.build === 'curvy' ? 2 : 0, long = /long|updo|waves|locs|flow|braid|pony|mullet|shag/.test(w.hair || ''), bald = /bald|receding/.test(w.hair || ''), buzz = w.hair === 'buzz', dk = mix(c, '#0e1218', .35), skirt = o.skirt, hat = w.hat && w.hat !== 'none' && !o.nohat;
  const leg = (x, k) => `<g class="lg ${k}">${skirt ? R(x - 6, -48, 12, 44, mix(S, '#3a1c14', .12)) : D(`M${x - 11}-84h21l-2 78h-17z`, o.trou || '#262c34')}${D(`M${x - 12}-9h23l2 10h-27z`, '#120f0f')}</g>`;
  const arm = (d, k) => `<g class="ar ${k}">${D(`M${d * (20 + wide)}-146l${d * 11} 8 ${d * 6} 58 ${d * -11} 3 ${d * -7}-52z`, dk)}${O(d * (32 + wide), -76, 6, 7, S)}</g>`;
  const grip = (d) => L(`M${d * (17 + wide)}-140Q${d * (42 + wide)}-126 ${d * (43 + wide)}-97`, dk, 13) + O(d * (43 + wide), -93, 6.5, 6, S);
  return `<g class="bk">${o.ride ? L(`M${-49 - wide}-96H${49 + wide}`, '#26282b', 6) + O(-52 - wide, -96, 5, 4, '#e0452e') + O(52 + wide, -96, 5, 4, '#e0452e') + L(`M${-55 - wide}-95l-7 15M${55 + wide}-95l7 15`, '#ffd0e0', 1.8) + grip(-1) + grip(1) : ''}${leg(-10, 'a')}${leg(11, 'b')}${o.ride ? '' : arm(-1, 'a') + arm(1, 'b')}
   ${D(`M-${19 + wide}-150q19-9 ${38 + wide * 2} 0l${6} 46 ${skirt ? 7 : 3} ${skirt ? 58 : 34}q-${28 + wide} 7-${56 + wide * 2} 0l${skirt ? 7 : 3}-${skirt ? 58 : 34}z`, c)}${G(`M${4 + wide}-153l${15}  4 6 46 3 34-15 3z`, '#000', 'opacity=".2"')}${L(`M0-148V-${skirt ? 52 : 74}`, dk, 1.6)}${L(`M-${18 + wide}-104h${36 + wide * 2}`, dk, 2.4)}${G(`M-${19 + wide}-150l-6 46 4 30 5 1 2-74z`, '#ffd890', 'opacity=".2"')}
   ${R(-7, -160, 14, 13, mix(S, '#3a1c14', .15))}${o.purse ? L('M17-146L-20-88', '#1c1412', 3) + D('M-34-98h24l2 23h-28z', '#a8323a') + R(-27, -101, 10, 5, '#d8b04a') : ''}
   <g class="hd">${O(-17, -170, 4, 6, mix(S, '#3a1c14', .1))}${O(17, -170, 4, 6, mix(S, '#3a1c14', .1))}${bald || buzz ? D('M-17-167q-2-26 17-27 19 1 17 27-2 13-17 13t-17-13z', buzz ? mix(H, S, .4) : S) : ''}${buzz ? '' : D(bald ? 'M-18-172q-1 14 3 17 15 5 30 0 4-3 3-17-18 8-36 0z' : long ? 'M-20-168q-3-29 20-30 23 1 20 30l3 34q-23 9-46 0z' : 'M-19-168q-3-28 19-29 22 1 19 29-1 12-6 14-13 3-26 0-5-2-6-14z', H)}${!bald && !buzz ? many(4, (i) => L(`M${-10 + i * 7}-192q${-3 + i * 2} 14 ${-2 + i} ${long ? 44 : 30}`, mix(H, '#e8c890', .22), 1.2)) : ''}
   ${hat ? D('M-20-172q-2-28 20-29 22 1 20 29-20 6-40 0z', '#33363c') + R(-21, -178, 42, 8, '#23262b') : ''}</g>
   ${D(`M-${13}-153q13-7 26 0l-2 8q-11-5-22 0z`, dk)}</g>`;
}
/** The back of a scooter with somebody on it: the deck under their feet, then the rear wheel, closest to you. */
const scooter = `<g>${D('M-13-13h26l4 9h-34z', '#e0452e')}${R(-17, -5, 34, 4, '#8f2a1c')}${O(0, 2, 5, 9, '#15181c')}${O(0, 2, 2, 4, '#5a6266')}${D('M-7-9q7-6 14 0l-1 5h-12z', '#8f2a1c')}</g>`;
export const sideScoot = `<g class="ss">${L('M-34-9H30l12-86', '#e0452e', 7)}${L('M30-96h22', '#26282b', 6)}${O(-34, -8, 9, 9, '#15181c')}${O(34, -8, 9, 9, '#15181c')}${O(-34, -8, 3, 3, '#c9d0d0')}${O(34, -8, 3, 3, '#c9d0d0')}${L('M50-96l10 14M50-96l4 17', '#ffd0e0', 1.8)}</g>`;
const car = `<g>${O(0, 2, 150, 12, '#000', 'opacity=".45"')}${D('M-140-14v-38q4-10 24-12l34-38q6-6 16-6h72q10 0 18 6l36 38 66 10q14 4 14 16v24z', '#e6e2d4')}${D('M-140-14v-26h280v26z', '#1f3a5a')}${D('M-78-66l26-30h40v30zM-4-66v-30h34q8 0 14 6l24 24z', '#15222e')}${O(-82, -10, 24, 24, '#101316')}${O(92, -10, 24, 24, '#101316')}${O(-82, -10, 10, 10, '#8b9296')}${O(92, -10, 10, 10, '#8b9296')}${R(-34, -118, 30, 11, '#d6392e')}${R(-2, -118, 30, 11, '#3a78c8')}<g class="blue">${O(14, -112, 170, 130, 'url(#al-blue)')}</g><g class="red">${O(-20, -112, 170, 130, 'url(#al-red)')}</g><text x="4" y="-22" text-anchor="middle" font-family="Londrina Solid,sans-serif" font-size="20" fill="#f3ead6">POLICE</text></g>`;
const bang = `<g class="bang">${D('M0-90l18 46 48-22-24 46 50 14-50 18 22 46-48-22-16 50-18-50-46 22 22-46-50-18 50-14-24-46 48 22z', '#f3d06a')}${D('M0-56l11 28 30-13-15 28 31 9-31 11 14 28-30-13-10 31-11-31-28 13 13-28-31-11 31-9-15-28 30 13z', '#d6392e')}</g>`;

const COP = { build: 'broad', skin: '#94603b', hair: 'crop', hairColor: '#33211a', extra: 'none', top: '#24303c', coat: 'jacket', hat: 'none' }, COP2 = { build: 'lean', skin: '#e8c3a6', hair: 'updo', hairColor: '#7c2f1d', extra: 'none', top: '#24303c', coat: 'jacket', hat: 'none' };
/** Who is in it. Each actor can be drawn from behind or from the side. */
function actor(k, pose, you, look) {
  const back = /back|walk/.test(pose), mask = { ...FACES.latch, hat: 'ski', coat: 'jacket' };
  if (k === 'you') return pose.includes('ride') ? `${rear(you, { ride: 1 })}${scooter}` : back ? rear(you) : avatar(you, { ...look, mood: pose.includes('proud') ? 80 : 30 });
  if (k === 'mum') return back ? rear(FACES.mum, { skirt: 1, purse: 1 }) : avatar({ ...FACES.mum, coat: 'dress' }, { mood: pose.includes('glad') ? 92 : 12 });
  if (k === 'kid') return `${pose.includes('bare') ? '' : pose.includes('walk') ? '' : `<g transform="translate(26 0) scale(.86)">${sideScoot}</g>`}${back ? rear(FACES.juno, { top: '#d8a23a', trou: '#4a5a78', ride: !pose.includes('bare') }) + (pose.includes('bare') ? '' : scooter) : avatar({ ...FACES.juno, coat: 'raincoat' }, { mood: pose.includes('glad') ? 95 : 20 })}`;
  if (k === 'thug') return avatar(mask, { mood: 8 }) + (pose.includes('purse') ? D('M20-106h26l2 24h-30z', '#a8323a') + L('M22-106q11-18 22 0', '#1c1412', 3) : ''); if (k === 'cop') return avatar(COP, { mood: 62 }) + badgeHat(); if (k === 'cop2') return avatar(COP2, { mood: 78 }) + badgeHat();
  return { car, bang }[k];
}
const badgeHat = () => D('M-22-172q2-20 24-21 24 1 25 19l12 5-4 5h-56z', '#1a2430') + O(8, -182, 4, 4, '#d8b04a');
/** Depth and place: [x at the pavement, z, pose]. `flip` faces left. */
const TALL = { kid: .64, car: .98, bang: 1 };
const place = (k, [X, z, pose = '']) => { const h = 1.68 * (TALL[k] || 1) / z, f = pose.includes('flip') ? -1 : 1, lie = pose.includes('lie'); return `translate(${n1(X / z)}px,${n1((k === 'bang' ? 80 : lie ? 316 : 300) / z)}px) scale(${n1(f * h * 100) / 100},${n1(h * 100) / 100}) rotate(${lie ? 84 : pose.includes('lean') ? 16 : 0}deg)`; };
const YOU = [-52, .9, 'back walk'];
const B = {
  open: [
    { say: 'open', on: { you: YOU, mum: [96, 3.1, 'back walk'], kid: [16, 3, 'back walk'] }, cam: [0, 0, 1] },
    { say: 'A mother and her daughter are ahead of you. “Slow down, Juno.” Juno does not slow down.', on: { you: YOU, mum: [104, 2.8, 'back walk'], kid: [2, 2.7, 'back walk'] }, cam: [-14, -12, 1.16] },
    { say: 'A man in a ski mask steps out of the alley.', on: { you: [-122, .92, 'back'], mum: [24, 2.6, 'side'], kid: [-84, 2.5, 'side'], thug: [196, 2.35, 'flip jump'] }, cam: [-34, -16, 1.34], jolt: 1 },
    { say: '“Give me the purse. Now!” None of them have seen you yet.', on: { you: [-134, .92, 'back'], mum: [18, 2.6, 'side'], kid: [-90, 2.5, 'side'], thug: [156, 2.35, 'flip'] }, cam: [-16, -14, 1.4], pick: [['Tackle him', 'save', 'bold'], ['Take the scooter', 'steal', 'pale']] },
  ],
  save: [
    { say: 'You do not think about it. You hit him at a full run.', on: { you: [78, 2.2, 'lean'], mum: [-52, 2.6, 'side'], kid: [-164, 2.5, 'side'], thug: [196, 2.3, 'flip'], bang: [150, 2.1, ''] }, cam: [12, -18, 1.4], jolt: 1 },
    { say: 'He goes down hard, and he stays down.', on: { you: [66, 2.2, 'side'], mum: [-66, 2.6, 'side'], kid: [-176, 2.5, 'side'], thug: [250, 2.1, 'flip lie'] }, cam: [12, -26, 1.36] },
    { say: 'The police are there in under a minute. They put him in cuffs.', on: { car: [-430, 2.7, ''], you: [60, 2.3, 'side'], mum: [-84, 2.7, 'side glad'], kid: [-190, 2.6, 'side glad'], cop: [196, 2.2, 'flip'], thug: [270, 1.95, 'flip lie'] }, cam: [-4, -16, 1.12], lights: 1 },
    { say: '“Most people just film it,” the officer says. “That was brave. What is your name?”', on: { car: [-430, 2.7, ''], cop2: [-76, 1.8, 'side'], you: [66, 1.8, 'flip side proud'], mum: [262, 2.9, 'flip side glad'], kid: [172, 2.6, 'flip side glad'] }, cam: [6, -26, 1.34], lights: 1 },
    { say: '“Thank you,” the mother says. Juno rings the bell on her scooter for you. Twice.', on: { you: [112, 1.8, 'flip side proud'], kid: [-46, 1.9, 'side glad'], mum: [-190, 2.5, 'side glad'], car: [-560, 2.9, ''] }, cam: [2, -40, 1.42], lights: 1 },
  ],
  steal: [
    { say: 'You stay where you are. He rips the purse off her arm.', on: { you: [-134, .92, 'back'], mum: [18, 2.6, 'side'], kid: [-90, 2.5, 'side'], thug: [142, 2.35, 'flip purse'] }, cam: [-16, -14, 1.4] },
    { say: 'He runs. She runs after him, screaming for somebody to stop him.', on: { you: [-124, .92, 'back'], kid: [-44, 2.4, 'side'], mum: [214, 2.5, 'side'], thug: [420, 2.4, 'purse'] }, cam: [-38, -16, 1.36] },
    { say: 'Now it is just you and the kid. “Are you going to help my mom?”', on: { you: [-104, 1.6, 'side'], kid: [76, 1.8, 'flip side'] }, cam: [-6, -50, 1.36] },
    { say: '“No.” You take the scooter out of her hands.', on: { you: [-34, 1.75, 'back ride'], kid: [104, 1.8, 'flip side bare'] }, cam: [2, -44, 1.42], jolt: 1 },
    { say: 'You do not look back. You can hear her crying for two blocks.', on: { you: [-10, 4.4, 'back ride'], kid: [60, 1.7, 'back bare'] }, cam: [-4, -8, 1.24] },
  ],
};
/** Plays it in `modal`. Resolves with 'save' or 'steal'. */
export function alley(modal, app, { you, look = {}, calm, first }) {
  return new Promise((done) => {
    let list = B.open, n = -1, pick = null, last = 0; app.inert = true;
    modal.innerHTML = `<div class="cine" role="dialog" aria-modal="true" aria-label="The walk home"><svg preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="cam"><g>${street()}</g><g class="men"></g></g><g class="wet"></g></svg><i class="flash"></i><div class="cap"><p aria-live="polite"></p><div class="go2"></div></div></div>`;
    const $ = (q) => modal.querySelector(q), svg = $('svg'), men = $('.men');
    const frame = () => { const q = svg.getBoundingClientRect(), a = q.width / Math.max(1, q.height), W = a < 1 ? 380 : 400 * a, H = a < 1 ? 380 / a : 400, y = a < 1 ? -H * .54 : -206; svg.setAttribute('viewBox', `${n1(-W / 2)} ${n1(y)} ${n1(W)} ${n1(H)}`); $('.wet').innerHTML = many(46, (i) => { const x = -W / 2 + rnd(i, 1) * W, q = y + rnd(i, 2) * H; return L(`M${n1(x)} ${n1(q)}l-3 ${n1(12 + rnd(i, 4) * 14)}`, '#cfe0ea', .8, 'opacity=".3"'); }); };
    frame(); addEventListener('resize', frame);
    const show = () => {
      const b = list[++n], order = Object.entries(b.on).sort((p, q) => q[1][1] - p[1][1]); last = performance.now();
      for (const el of [...men.children]) if (!(el.dataset.k in b.on)) el.remove();
      for (const [k, v] of order) { let el = [...men.children].find((c) => c.dataset.k === k); const pose = v[2] || '', kind = pose.replace(/flip|lie|lean|jump/g, '').trim(), fresh = !el; if (fresh) { el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.dataset.k = k; if (pose.includes('jump')) { el.style.transform = place(k, [340, v[1], pose]); } } if (el.dataset.p !== kind) { el.dataset.p = kind; el.innerHTML = `<ellipse rx="30" ry="5" opacity=".34"/><g class="in">${actor(k, pose, you, look)}</g>`; } const from = fresh && pose.includes('jump'); men.append(el); el.setAttribute('class', `${pose.includes('walk') ? 'walk' : ''} ${fresh && !from ? 'fresh' : ''}`); if (from) void el.getBoundingClientRect(); el.style.transform = place(k, v); }
      const [x, y, z] = b.cam; $('.cam').style.transform = `scale(${z}) translate(${-x}px,${-y}px)`; $('.cine').classList.toggle('lights', !!b.lights); if (b.jolt && !calm) { const f = $('.flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
      const p = $('.cap p'); p.textContent = b.say === 'open' ? first : b.say; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
      $('.go2').innerHTML = b.pick ? b.pick.map(([t, v, c]) => `<button data-n="${v}" class="${c}">${t}</button>`).join('') : `<button data-n="next" class="main">${pick && n === list.length - 1 ? 'Go home' : 'Next'}</button>`; if (!b.pick) $('.go2 button').focus({ preventScroll: true });
    };
    modal.onclick = (e) => {
      const v = e.target.closest('[data-n]')?.dataset.n || (e.target.closest('.cine') && $('[data-n=next]') && performance.now() - last > 450 ? 'next' : null); if (!v) return;
      if (v !== 'next') { pick = v; list = B[v]; n = -1; return show(); } if (n < list.length - 1) return show();
      modal.innerHTML = ''; modal.onclick = null; app.inert = false; removeEventListener('resize', frame); done(pick);
    };
    show();
  });
}
