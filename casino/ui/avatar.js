// The player's character: adult proportions, flat shading, light from the left.
// Drawn large (650 units tall, feet at 0,0) and scaled down to 172 units by avatar().
import { PAPER } from './cut.js';
import { paperAvatar, paperThumb, fullLook, MORE } from './cast.js';
export { paperThumb, fullLook, MORE };
export const LOOK = {
  build: ['lean', 'broad', 'curvy'],
  skin: ['#e8c3a6', '#d9a47c', '#bd8257', '#94603b', '#6b4229', '#452a1c'],
  hair: ['crop', 'slick', 'waves', 'long', 'bob', 'updo', 'afro', 'locs', 'buzz', 'bald'],
  hairColor: ['#15110f', '#33211a', '#5b3a24', '#94693a', '#7c2f1d', '#77736e', '#c9c4bb'],
  extra: ['none', 'stubble', 'beard', 'moustache', 'glasses', 'earrings'],
  top: ['#23282c', '#5a1c1a', '#2b3f38', '#26354a', '#6a4a2f', '#55585a', '#8a7a5f'],
};
if (PAPER) for (const k of ['build', 'skin', 'hair', 'hairColor', 'top']) LOOK[k] = MORE[k]; // the paper people have more of everything
export const NAMES = ['Remy', 'Jules', 'Sasha', 'Marlow', 'Vince', 'Dana', 'Ari', 'Noor', 'Dorian', 'Lena', 'Cole', 'Frankie', 'Ines', 'Roman'];
export const randomLook = () => Object.fromEntries(Object.entries(PAPER ? { ...LOOK, ...MORE } : LOOK).map(([k, v]) => [k, PAPER && v[0] === 'none' && Math.random() < .55 ? v[0] : v[Math.floor(Math.random() * v.length)]]));

const mix = (c, t, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + t * k).toString(16).padStart(2, '0')).join('');
const dark = (c, k = .3) => mix(c, 0, k), light = (c, k = .15) => mix(c, 255, k);

// Head space: chin at 0, crown at -90, face about 60 wide. [behind the head, in front].
const HAIR = {
  crop: ['', 'M-32-50Q-37-94-6-101 32-103 34-66L32-50Q30-66 25-74 6-70-14-79-27-72-29-62Z'],
  slick: ['', 'M-32-48Q-38-92-4-99 34-99 33-50 30-66 22-78 0-86-20-77-29-66-30-52Z'],
  waves: ['M-34-60Q-46-34-38-14-32-8-27-16L27-16Q34-8 38-14 46-34 34-60Z', 'M-32-46Q-40-92-5-101 38-101 33-44 31-62 18-76-4-68-17-80-28-68-32-46Z'],
  long: ['M-34-62Q-46-14-41 38-28 50-16 40L16 40Q30 50 41 38 46-14 34-62Z', 'M-32-40Q-38-94 0-100 38-94 32-40 30-62 5-85-24-70-32-40Z'],
  bob: ['M-35-62Q-44-24-38-4-28 2-20-4L20-4Q28 2 38-4 44-24 35-62Z', 'M-33-34Q-39-94 0-100 39-94 33-34 32-58 22-72-6-66-26-70-31-56-33-34Z'],
  updo: ['M-20-100Q-24-124 1-125 26-124 21-100Z', 'M-32-50Q-36-95 0-100 36-95 32-50 28-72 2-82-26-73-32-50Z'],
  afro: ['M0-128Q48-126 48-76 47-44 28-34L-28-34Q-47-44-48-76-48-126 0-128Z', 'M-32-48Q-40-98 0-102 40-98 32-48 29-78 0-78-29-78-32-48Z'],
  locs: ['M-35-66Q-44-20-40 20L-31 22-30-4-24 18-17 16V-20H17V16L24 18 30-4 31 22 40 20Q44-20 35-66Z', 'M-32-46Q-38-94 0-101 38-94 32-46L26-70 16-78 6-72-5-80-15-72-25-72Z'],
  buzz: ['', 'M-31-54Q-34-93 0-95 34-93 31-54 28-76 0-78-28-76-31-54Z'], bald: ['', ''],
};
HAIR.short = HAIR.crop; HAIR.curly = HAIR.waves; HAIR.bun = HAIR.updo; // names used by older saves
const HATS = {
  cap: (c) => `<path d="M-34-66Q-36-106 0-107 36-106 34-66 0-78-34-66Z" fill="${c}"/><path d="M4-107Q36-104 34-66L14-73Q16-94 4-107Z" fill="${dark(c)}"/><path d="M-6-74Q24-82 50-64 36-58 6-64-20-66-34-64Z" fill="${dark(c, .45)}"/>`,
  paper: () => '<path d="M-34-70l5-32 58-3 5 35Q0-80-34-70Z" fill="#e9e4d8"/><path d="M10-105l19 0 5 35-18-4Z" fill="#c9c3b4"/>',
  chef: () => '<path d="M-31-72Q-34-94-38-108-34-134-10-131 6-140 20-130 42-128 37-106 33-92 31-72 0-82-31-72Z" fill="#efebe2"/><path d="M14-132Q42-128 37-106 33-92 31-72L16-77Q22-104 14-132Z" fill="#cdc7ba"/>',
  hard: () => '<path d="M-37-66Q-36-110 0-110 36-110 37-66 0-78-37-66Z" fill="#c9992e"/><path d="M8-109Q36-106 37-66L20-71Q22-94 8-109Z" fill="#9c7420"/><path d="M-43-64Q0-82 43-64L41-59Q0-74-41-59Z" fill="#87631a"/>',
  pilot: () => '<path d="M-42-90Q-32-112 0-112 32-112 42-90L33-72Q0-84-33-72Z" fill="#18232d"/><path d="M-33-74Q0-86 33-74L34-64Q0-76-34-64Z" fill="#0c1318"/><path d="M-34-65Q0-78 34-65 22-56 0-57-22-56-34-65Z" fill="#05090b"/><path d="M-9-95h18l-9 11z" fill="#c9a24b"/>',
  scrub: () => '<path d="M-34-62Q-38-104 0-105 38-104 34-62 0-78-34-62Z" fill="#3b6f70"/><path d="M10-104Q38-100 34-62L18-70Q20-92 10-104Z" fill="#2b5455"/>',
};
function head(w, m, hat) {
  const sk = w.skin, sh = dark(sk, .2), line = dark(sk, .55), h = w.hairColor, [, front] = HAIR[w.hair] || HAIR.crop, lip = mix(dark(sk, .28), 90, .12), beard = w.extra === 'beard';
  const lids = m < 25 ? 3.4 : m < 45 ? 1.6 : 0, brow = m < 25 ? ['M-21-54Q-13-59-5-58', 'M21-54Q13-59 5-58'] : m >= 70 ? ['M-22-56Q-14-62-5-57', 'M22-56Q14-62 5-57'] : ['M-22-55Q-14-59-5-56', 'M22-55Q14-59 5-56'];
  const mouth = m >= 70 ? `<path d="M-11-19Q0-11 11-19 0-15-11-19Z" fill="#efe6da"/><path d="M-12-20Q-5-20 0-18 5-20 12-20" fill="none" stroke="${line}" stroke-width="1.700"/><path d="M-9-16Q0-8 9-16 0-11-9-16Z" fill="${lip}"/>`
    : `<path d="M-10-17Q-4-21 0-19 4-21 10-17 0-16-10-17Z" fill="${dark(lip, .15)}"/><path d="M-9-17Q0-9 9-17 0-15-9-17Z" fill="${lip}"/><path d="${m >= 45 ? 'M-11-18Q0-14 12-19' : m >= 25 ? 'M-11-17H11' : 'M-11-15Q0-19 11-15'}" fill="none" stroke="${line}" stroke-width="1.500" stroke-linecap="round"/>`;
  const eye = (x) => `<path d="M${x - 7.5}-45Q${x}-51 ${x + 7.5}-45 ${x}-41 ${x - 7.5}-45Z" fill="#ece4d8"/><circle cx="${x}" cy="-45.800" r="3.200" fill="#2a1a12"/><circle cx="${x - 1}" cy="-47" r=".9" fill="#fff"/><path d="M${x - 8}-45Q${x}-${51.5 - lids} ${x + 8}-45L${x + 7}-49Q${x}-53 ${x - 7}-49Z" fill="${sh}"/><path d="M${x - 8}-45Q${x}-${51.5 - lids} ${x + 8}-45" fill="none" stroke="#1c120d" stroke-width="1.800" stroke-linecap="round"/>${m < 45 ? `<path d="M${x - 6}-39Q${x}-36 ${x + 6}-39" fill="none" stroke="${line}" stroke-width="1" opacity=".5"/>` : ''}`;
  const face = 'M-30-56Q-31-28-24-15-14-1 0 0 14-1 24-15 31-28 30-56 30-90 0-91-30-90-30-56Z';
  return `<path d="M-30-52q-7-4-7 5 1 12 9 14zM30-52q7-4 7 5-1 12-9 14z" fill="${sh}"/><path d="${face}" fill="${sk}"/><path d="M8-91Q30-88 30-56 31-28 24-15 14-1 0 0 18-14 19-38 20-70 8-91Z" fill="${sh}" opacity=".75"/><path d="M-26-26Q-16-20-13-10" fill="none" stroke="${sh}" stroke-width="2" opacity=".7"/>
   ${w.extra === 'stubble' ? `<path d="M-29-38Q-28-18-22-13-12 0 0 0 12 0 22-13 28-18 29-38 22-24 12-25 0-28-12-25-22-24-29-38Z" fill="${h}" opacity=".32"/>` : beard ? `<path d="M-31-46Q-31-14-22-6-10 8 0 8 10 8 22-6 31-14 31-46 25-26 13-26 0-30-13-26-25-26-31-46Z" fill="${h}"/><path d="M10 7Q18 2 22-6 31-14 31-46 25-26 16-26 20-8 10 7Z" fill="#000" opacity=".25"/>` : ''}
   ${eye(-13)}${eye(13)}<path d="${brow[0]}" fill="none" stroke="${dark(h, .1)}" stroke-width="3.200" stroke-linecap="round"/><path d="${brow[1]}" fill="none" stroke="${dark(h, .1)}" stroke-width="3.200" stroke-linecap="round"/>
   <path d="M1-48Q4-34 7-29 4-25-1-26L-1-30Z" fill="${dark(sk, .3)}" opacity=".6"/><path d="M-6-27Q0-23 6-27" fill="none" stroke="${line}" stroke-width="1.400" stroke-linecap="round" opacity=".8"/>${mouth}
   ${w.extra === 'moustache' ? `<path d="M0-24Q-9-27-16-17-7-19 0-20 7-19 16-17 9-27 0-24Z" fill="${h}"/>` : ''}
   ${front ? `<path d="${front}" fill="${h}"/>` : `<path d="M-20-82Q-10-90 2-89-10-84-18-74Z" fill="#fff" opacity=".22"/>`}
   ${w.extra === 'glasses' ? '<g fill="none" stroke="#14181a" stroke-width="2.400"><path d="M-23-52h19l-2 12q-8 5-15 0zM23-52H4l2 12q8 5 15 0z" fill="#fff" fill-opacity=".1"/><path d="M-4-49q4-3 8 0M-23-50l-8-2M23-50l8-2"/></g>' : w.extra === 'earrings' ? '<path d="M-34-32v9M34-32v9" stroke="#c9a24b" stroke-width="3" stroke-linecap="round"/>' : ''}${hat || ''}`;
}
/** o: { job, mood 0-100, suit: owns one, box: kit colour, to stand gloves up in the ring }. Wears the work outfit when `job` is given. */
export function avatar(w, o = {}) {
  if (PAPER) return paperAvatar(w, o);
  const m = o.mood ?? 60, j = o.job, B = { lean: [62, 45, 47], broad: [78, 58, 54], curvy: [60, 43, 58] }[w.build] || [66, 49, 50], [S, W, I] = B, sk = w.skin, hat = j?.hat && HATS[j.hat];
  const suit = j ? /10272d|304950|16191d/.test(j.top) && j.hat !== 'cap' : o.suit && !o.box, coat = j?.top === '#ffffff', scrubs = j?.top === '#3aa6a0';
  const c = o.box ? mix(o.box, 20, .45) : suit ? '#1f262c' : coat ? '#e3e0d8' : scrubs ? '#3b6f70' : j ? mix(j.top, 40, .35) : w.top, d = dark(c, .32), pants = suit ? '#1a2025' : scrubs ? '#356364' : coat ? '#2a3136' : '#20272d';
  const back = (HAIR[w.hair] || HAIR.crop)[0], open = !o.box && (!j || suit || coat), under = suit ? '#e6e1d6' : coat ? '#54727f' : '#c8c1b3';
  const torso = `M-19-556Q-${S * .55}-545-${S - 6}-533-${S + 3}-526-${S + 1}-500L-${W + 5}-430Q-${W}-400-${I}-340L-${I}-318H${I}V-340Q${W}-400 ${W + 5}-430L${S + 1}-500Q${S + 3}-526 ${S - 6}-533 ${S * .55}-545 19-556Z`;
  const arm = (x) => `<path d="M${x * (S - 16)}-528Q${x * (S + 9)}-522 ${x * (S + 13)}-488L${x * (S + 17)}-405 ${x * (S + 13)}-326 ${x * (S - 8)}-326 ${x * (S - 7)}-405 ${x * (S - 20)}-470Z" fill="${x < 0 ? c : d}"/><path d="M${x * (S - 7)}-328L${x * (S + 12)}-328Q${x * (S + 17)}-300 ${x * (S + 6)}-287 ${x * (S - 5)}-285 ${x * (S - 9)}-306Z" fill="${x < 0 ? sk : dark(sk, .2)}"/>${suit || coat ? `<path d="M${x * (S - 8)}-331H${x * (S + 13)}v6H${x * (S - 8)}z" fill="${under}"/>` : ''}`;
  const ring = (x) => { const s2 = x < 0 ? sk : dark(sk, .16); return `<path d="M${x * (S - 8)}-506Q${x * (S + 26)}-450 ${x * (S + 6)}-404L${x * 37}-492" fill="none" stroke="${s2}" stroke-width="37" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x * 20}-498l${x * 40} 6-3 24${x < 0 ? ' 38 -4' : '-38-4'}z" fill="#e6dfd0"/><path d="M${x * 8}-540Q${x * 10}-572 ${x * 38}-572 ${x * 68}-570 ${x * 66}-532 ${x * 64}-494 ${x * 38}-492 ${x * 12}-492 ${x * 8}-540Z" fill="${x < 0 ? light(o.box, .1) : o.box}"/><path d="M${x * 16}-540q${x * 12}-10 ${x * 22} 4" fill="none" stroke="#0005" stroke-width="4" stroke-linecap="round"/>`; };
  const bare = (x) => `<path d="M${x * I}-338L${x * 1}-338 ${x * 9}-180 ${x * 12}-60 ${x * 36}-60 ${x * 43}-180Z" fill="${x < 0 ? sk : dark(sk, .16)}"/><path d="M${x * (I + 1)}-340L0-340 ${x * 3}-212 ${x * (I + 5)}-206Z" fill="${x < 0 ? light(o.box, .08) : o.box}"/><path d="M${x * (I - 5)}-338L${x * (I - 1)}-207 ${x * (I + 5)}-206 ${x * (I + 1)}-340Z" fill="#e6dfd0"/><path d="M${x * 9}-90H${x * 38}L${x * 47}-6Q${x * 48} 0 ${x * 42} 0H${x * 9}Z" fill="#15191c"/>`;
  const leg = o.box ? bare : (x) => `<path d="M${x * I}-338L${x * 1}-338 ${x * 7}-180 ${x * 11}-20 ${x * 38}-20 ${x * 43}-180Z" fill="${x < 0 ? light(pants, .06) : pants}"/><path d="M${x * 9}-22H${x * 39}L${x * 47}-6Q${x * 48} 0 ${x * 42} 0H${x * 9}Z" fill="${x < 0 ? '#2e2019' : '#1d1410'}"/><path d="M${x * 9}-4H${x * 47}V0H${x * 9}Z" fill="#0d0a08"/>`;
  const front = open ? `<path d="M-15-552L-5-440-4-338H8L6-440 15-552Z" fill="${under}"/>${suit ? '<path d="M-6-536H6L4-524 8-430 0-414-8-430-4-524Z" fill="#6e1f1b"/>' : ''}<path d="M-19-556L-${suit || coat ? 32 : 26}-500-${suit || coat ? 20 : 15}-488-5-436-15-552ZM19-556L${suit || coat ? 32 : 26}-500 ${suit || coat ? 20 : 15}-488 6-436 15-552Z" fill="${dark(c, .2)}"/>` : scrubs ? `<path d="M-16-556L0-516 16-556Z" fill="${sk}"/><path d="M-20-556L0-508 20-556 14-556 0-520-14-556Z" fill="${d}"/>` : `<path d="M-19-557L0-530 19-557 25-546 5-520 0-528-5-520-25-546Z" fill="${d}"/><path d="M0-526V-340" stroke="${d}" stroke-width="2.500"/><path d="M${S * .28}-498h22v26h-22z" fill="${dark(c, .42)}"/><path d="M-${S * .28 + 20}-496h20v9h-20z" fill="#d8d0bf"/>`;
  return `<g class="av" transform="scale(.2646)">${back ? `<g transform="translate(0 -562)"><path d="${back}" fill="${dark(w.hairColor, .25)}"/></g>` : ''}<g class="leg r">${leg(1)}</g><g class="leg l">${leg(-1)}</g>${o.box ? '' : `<g class="arm r">${arm(1)}</g>`}
   <path d="M-17-590H17V-548Q0-530-17-548Z" fill="${dark(sk, .28)}"/><path d="${torso}" fill="${c}"/>${front}<path d="M19-556Q${S * .55}-545 ${S - 6}-533 ${S + 3}-526 ${S + 1}-500L${W + 5}-430Q${W}-400 ${I}-340V-318H${I - 26}Q${W - 18}-420 ${S - 30}-500 ${S * .5}-530 19-556Z" fill="#000" opacity=".22"/>${suit || coat ? '' : `<path d="M-${I}-332H${I}v13H-${I}z" fill="#15100d"/><path d="M-8-334H8v16H-8z" fill="#b08d45"/>`}
   ${o.box ? '' : `<g class="arm l">${arm(-1)}</g>`}<g transform="translate(0 -562)${o.child ? ' scale(1.5)' : ''}">${head(w, m, hat ? hat(coat ? '#2a5560' : c) : '')}</g>${o.box ? ring(1) + ring(-1) : ''}</g>`;
}
export const portrait = (w, o) => `<svg class="face" viewBox="${PAPER ? '-30 -188 66 74' : '-15.500 -182 31 36'}" aria-hidden="true">${avatar(w, o)}</svg>`;
export const figure = (w, o) => `<svg class="figure" viewBox="${PAPER ? '-48 -210 96 216' : '-36 -190 72 196'}" aria-hidden="true"><ellipse rx="25" ry="4" fill="#000" opacity=".4"/>${avatar(w, o)}</svg>`;
export const bust = (w, o) => `<svg class="figure" viewBox="${PAPER ? '-46 -206 92 112' : '-34 -190 68 74'}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${avatar(w, PAPER ? { ...o, near: 1 } : o)}</svg>`;
export const pet = (k) => (k === 'cat'
  ? '<g><path d="M-13 0Q-16-15-7-23L3-24Q12-14 11 0Z" fill="#2b2724"/><path d="M9-3Q22-2 21-14 20-20 24-22" fill="none" stroke="#2b2724" stroke-width="3.400" stroke-linecap="round"/><path d="M-13-28L-13-39-7-34H0L5-39 6-28Q4-20-3.500-20-11-20-13-28Z" fill="#363029"/><path d="M-9.500-29l4 1.500-3.500 1.300zM2.500-29l-4 1.500 3.500 1.300z" fill="#d3b04c"/><path d="M-13 0v-3h7v3zM2 0v-3h7v3z" fill="#1c1917"/></g>'
  : '<g><path d="M13-17Q22-19 23-28" fill="none" stroke="#8a6238" stroke-width="3.600" stroke-linecap="round"/><path d="M-12 0V-13Q-14-24-4-23L9-22Q17-21 16-11L17 0H11L9-8-4-8-6 0Z" fill="#8a6238"/><path d="M9-22Q17-21 16-11L17 0H11L9-8Q14-14 9-22Z" fill="#6a4927"/><path d="M-12-6h6v6h-8q-1-3 2-3zM11-3h6v3h-7z" fill="#d9c3a0"/><path d="M-20-36Q-19-43-10-42-1-41-1-32-1-22-9-21-15-20-17-24-27-23-27-28-26-32-20-33Z" fill="#9a7043"/><path d="M-27-28Q-26-32-19-31-15-27-17-24-27-23-27-28Z" fill="#d9c3a0"/><path d="M-8-41Q2-42 2-30 2-22-3-23-8-25-9-33Z" fill="#4a301a"/><path d="M-28-31q4-2 5 1-2 3-5 1z" fill="#120c08"/><circle cx="-15" cy="-34" r="1.500" fill="#120c08"/><path d="M-14-22L-3-23V-19.500L-13-18.500Z" fill="#8c2a22"/></g>');

/** Fits a look from an older save to today's options, picking the nearest colour. */
export function modernise(w) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16) || 0), far = (a, b) => rgb(a).reduce((t, v, i) => t + (v - rgb(b)[i]) ** 2, 0), old = { short: 'crop', curly: 'waves', bun: 'updo' };
  for (const [k, list] of Object.entries(LOOK)) if (!list.includes(w[k])) w[k] = list[0][0] === '#' ? [...list].sort((a, b) => far(a, w[k]) - far(b, w[k]))[0] : list.includes(old[w[k]]) ? old[w[k]] : k === 'build' ? 'broad' : list[0];
  if (PAPER) for (const [k, list] of Object.entries(MORE)) if (w[k] !== undefined && !list.includes(w[k])) delete w[k];
  return w;
}
