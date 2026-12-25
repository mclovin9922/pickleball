// The cut-paper look. On the paper page every shape in the game goes through here and comes out as card:
// corners a little off, a pale cut edge, a shadow underneath. Everywhere else these are plain shapes.
export const PAPER = !!globalThis.document?.querySelector('[data-paper]');
const num = (v) => +(+v).toFixed(1), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const mix = (c, t, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(t.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** A number from 0 to 1 that is always the same for the same place. */
export const rnd = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Screen colours to card colours: nothing is pure black, and everything has a little brown in it. */
const tone = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? mix(mix(c, '#c9a77c', .13), '#2a211c', .06) : c);

const flat = (x, y, w, h, f, e) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const wide = (d, f, e) => `<path d="${d}" fill="${f}" ${e}/>`;
function cutRect(x, y, w, h, f, e) {
  x = +x; y = +y; w = +w; h = +h; const m = Math.min(w, h), hex = f[0] === '#' && f.length === 7, c = tone(f);
  if (!hex || m < 5 || w * h < 90 || /opacity|stroke/.test(e)) return flat(x, y, w, h, c, e);
  const j = Math.min(2.6, m * .05), r = (i) => (rnd(x + i * 3.1, y + w + i) - .5) * 2 * j, P = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], pts = [];
  P.forEach(([a, b], i) => { const [c1, d1] = P[(i + 1) % 4], L = Math.hypot(c1 - a, d1 - b), n = L > 110 ? Math.min(4, Math.floor(L / 80)) : 0; for (let k = 0; k <= n; k++) { const t = k / (n + 1); pts.push(`${num(a + (c1 - a) * t + r(i * 9 + k))} ${num(b + (d1 - b) * t + r(i * 9 + k + 50))}`); } });
  const d = `M${pts.join('L')}Z`, up = m > 13 ? `<path d="${d}" transform="translate(${m > 60 ? '3 4' : '1.5 2'})" fill="#1a100a" opacity=".3"/>` : '';
  return `${up}<path d="${d}" fill="${c}" ${m > 9 ? `stroke="${mix(c, '#fff6e2', .3)}" stroke-width=".9"` : ''} ${e}/>`;
}
const cutPath = (d, f, e) => { const hex = f[0] === '#' && f.length === 7, c = tone(f); return !hex || /opacity|stroke|transform/.test(e) || d.length < 18 ? wide(d, c, e) : `<path d="${d}" transform="translate(1.6 2.2)" fill="#1a100a" opacity=".28"/><path d="${d}" fill="${c}" stroke="${mix(c, '#fff6e2', .26)}" stroke-width=".8" ${e}/>`; };
export const rect = PAPER ? (x, y, w, h, f, e = '') => cutRect(x, y, w, h, f, e) : (x, y, w, h, f, e = '') => flat(x, y, w, h, f, e);
export const path = PAPER ? (d, f, e = '') => cutPath(d, f, e) : (d, f, e = '') => wide(d, f, e);

// ---- the cast: few pieces, soft shapes, one bold thing each that you would know them by across a street
const dark = (c, k = .22) => mix(c, '#1c120e', k), lite = (c, k = .2) => mix(c, '#fff3dc', k);
const ln = (d, c, w, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
/** One piece of card: its shadow on whatever is under it, then itself. */
const cut = (d, f, flatly) => `${flatly ? '' : `<path d="${d}" transform="translate(1.200 2)" fill="#120a07" opacity=".34"/>`}<path d="${d}" fill="${f}" stroke="${lite(f, .16)}" stroke-width=".6"/>`;
const disc = (x, y, r, f, ry = r) => cut(`M${num(x - r)} ${num(y)}a${num(r)} ${num(ry)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(ry)} 0 1 0 ${num(-r * 2)} 0z`, f);
const RICH = { '#23282c': '#30394a', '#5a1c1a': '#9a3027', '#2b3f38': '#2f6a58', '#26354a': '#2f5a8a', '#6a4a2f': '#b9772c', '#55585a': '#757a88', '#8a7a5f': '#cdab68', '#33608f': '#3a6fa6', '#15110f': '#2a2226' };

/** Six heads: [half width at the top, at the jaw, height, how square]. The chin is at 0. */
const HEADS = { round: [28, 28, 54, 2.1], egg: [22, 28, 58, 2.1], long: [21, 21, 66, 2.3], block: [26, 26, 56, 3.6], heart: [31, 19, 57, 2.2], pear: [20, 33, 56, 2.4] };
export const HEAD = Object.keys(HEADS);
/** What people wear, and what you know them by. */
export const WEAR = ['overcoat', 'fur', 'scarf', 'hoodie', 'braces', 'shawl', 'turtleneck'];
/** The edge of a head, pushed out by e, from the angle a to b (0 is the right ear, a quarter turn is the chin). */
function edge([wt, wb, h, p], e, a, b, n = 26) {
  return Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, c = Math.cos(t), s = Math.sin(t), q = (v) => Math.sign(v) * Math.abs(v) ** (2 / p), y = -h / 2 + q(s) * h / 2, w = wt + (wb - wt) * (y + h) / h; return [q(c) * (w + e), y + q(s) * e]; });
}
const poly = (p) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join(''), PI = Math.PI;
/** Hair as [behind the head, on top of it]. `line` is where the fringe meets the forehead. */
function hair(k, H) {
  const [wt, wb, h] = H, top = -h, cap = (e, from, fringe) => `${poly(edge(H, e, PI - from, 2 * PI + from))}${fringe}Z`, r = wt + 2, l = -h * .7;
  const mass = (w1, w2, y, sag = 5) => `M${-w1} ${top + 16}Q${-w1 - 3} ${top - 3} 0 ${top - 5}Q${w1 + 3} ${top - 3} ${w1} ${top + 16}L${w2} ${y - 6}Q${w2 - 2} ${y + 3} ${w2 - 12} ${y}Q0 ${y + sag} ${-w2 + 12} ${y}Q${-w2 + 2} ${y + 3} ${-w2} ${y - 6}Z`;
  return {
    crop: ['', cap(3, -.18, `Q${r - 6} ${l - 5} 6 ${l + 1}Q-10 ${l - 6} ${-r + 7} ${l + 1}`)], slick: ['', cap(3, 0, `L${r - 3} ${l + 4}Q12 ${l - 9} 3 ${l + 3}Q-8 ${l - 10} ${-r + 3} ${l + 3}`)],
    waves: [mass(r + 8, r + 13, 8), cap(6, -.1, `Q${r - 2} ${l - 4} 14 ${l - 4}Q2 ${l + 8} -9 ${l - 3}Q-18 ${l - 3} ${-r + 2} ${l + 7}`)], long: [mass(r + 5, r + 9, 50, 2), cap(4, .05, `Q${r - 2} ${l - 1} 0 ${top + 7}Q${-r + 2} ${l - 1} ${-r} ${l + 10}`)],
    bob: [mass(r + 6, r + 12, -3, 0), cap(5, .1, `L${r - 3} ${l + 3}Q0 ${l + 1} ${-r + 3} ${l + 3}`)], updo: [`M-17 ${top + 3}a17 16 0 1 1 34 0z`, cap(3, -.05, `Q14 ${l - 8} 0 ${l - 8}Q-14 ${l - 8} ${-r + 2} ${l + 4}`)],
    afro: [`M${-r - 16} ${top + 20}a${r + 16} ${r + 13} 0 1 1 ${2 * r + 32} 0a${r + 16} ${r + 9} 0 1 1 ${-2 * r - 32} 0z`, cap(3, -.1, `Q0 ${l - 10} ${-r + 2} ${l + 1}`)],
    locs: [many(7, (i) => { const x = -r - 7 + i * (r * 2 + 14) / 6; return `M${num(x - 4.5)} ${top + 14}V${-2 + (i % 3) * 9}q4.500 7 9 0V${top + 14}z`; }), cap(5, 0, `Q${r - 5} ${l - 4} ${r / 3} ${l - 2}T0 ${l + 1}T${-r / 3} ${l - 2}T${-r + 2} ${l + 2}`)],
    buzz: ['', cap(1, -.22, `Q0 ${l - 9} ${-r + 5} ${l - 2}`)], bald: ['', ''],
  }[k] || ['', cap(3, -.18, `Q0 ${l - 4} ${-r + 6} ${l}`)];
}
const HAT = {
  cap: (w, t, c) => cut(`M${-w - 4} ${t + 19}Q${-w - 5} ${t - 9} 0 ${t - 10}Q${w + 5} ${t - 9} ${w + 4} ${t + 19}Z`, c) + cut(`M-4 ${t + 13}Q${w} ${t + 8} ${w + 19} ${t + 17}Q${w + 22} ${t + 22} ${w + 15} ${t + 22}L-4 ${t + 21}Z`, dark(c, .3)),
  hard: (w, t) => cut(`M${-w - 3} ${t + 15}Q${-w - 5} ${t - 14} 0 ${t - 15}Q${w + 5} ${t - 14} ${w + 3} ${t + 15}Z`, '#e0a92e') + cut(`M${-w - 9} ${t + 13}H${w + 12}q5 7-2 7H${-w - 8}q-7 0-1-7z`, '#b98420'),
  chef: (w, t) => cut(`M${-w + 2} ${t + 9}Q${-w - 21} ${t - 6} ${-w - 3} ${t - 22}Q-10 ${t - 42} 4 ${t - 27}Q${w + 7} ${t - 38} ${w + 8} ${t - 17}Q${w + 15} ${t - 4} ${w - 1} ${t + 9}Z`, '#f3ecdc') + cut(`M${-w - 2} ${t + 4}H${w + 2}V${t + 16}H${-w - 2}Z`, '#ddd3be'),
  pilot: (w, t) => cut(`M${-w - 12} ${t - 5}Q0 ${t - 23} ${w + 12} ${t - 5}L${w + 3} ${t + 11}H${-w - 3}Z`, '#2c3d52') + cut(`M${-w - 3} ${t + 7}H${w + 3}Q${w + 12} ${t + 18} ${w} ${t + 18}H${-w + 2}Q${-w - 4} ${t + 16} ${-w - 3} ${t + 7}Z`, '#1a1614') + disc(0, t - 3, 4.5, '#d9a93a'),
  scrub: (w, t) => cut(`M${-w - 3} ${t + 20}Q${-w - 5} ${t - 7} 0 ${t - 8}Q${w + 5} ${t - 7} ${w + 3} ${t + 20}Z`, '#5f9f97'),
  paper: (w, t) => cut(`M${-w - 3} ${t + 13}L${-w + 6} ${t - 10}H${w - 6}L${w + 3} ${t + 13}Z`, '#f3ecdc') + ln(`M${-w + 1} ${t + 5}H${w - 1}`, '#a3382c', 2.4),
};
const hash = (w) => { let h = 7; for (const c of `${w.skin}${w.hair}${w.top}${w.build}${w.extra}${w.hairColor}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h ^ (h >>> 9); };
function face(w, m, h, o) {
  const H = HEADS[w.head] || HEADS[HEAD[(h >>> 0) % 6]], [wt, , hh] = H, sk = w.skin, sh = dark(sk, .17), ink = '#1d1411', hc = mix(w.hairColor, '#5a4030', .12), [bk, fr] = hair(w.hair, H), ey = -hh * .47, dx = 2.5, W = wt + 1, ear = wt + (H[1] - wt) * .56, r = 8.8, low = m < 25, high = m >= 70;
  // half-moon eyes, close together and always a little tired: the lid comes down as the mood does
  const lid = low ? .62 : m < 45 ? .46 : high ? .12 : .32, eye = (x, i) => { const y = num(ey - r + 2 * r * lid), half = num(Math.sqrt(Math.max(0, r * r - (r - 2 * r * lid) ** 2))); return `<path d="M${num(x - half)} ${y}H${num(x + half)}A${r} ${r} 0 ${lid < .5 ? 1 : 0} 1 ${num(x - half)} ${y}Z" fill="#fbf4e3"/><circle cx="${num(x + (i ? -1 : 2.2))}" cy="${num(Math.max(ey + 1, y + 2.6))}" r="2.500" fill="${ink}"/>${ln(`M${num(x - half - 1.8)} ${y}H${num(x + half + 1.8)}`, dark(sk, .62), 2.6)}${m < 45 || o.tired ? ln(`M${num(x - 6)} ${num(ey + r + 3)}q6 3.500 12 0`, dark(sk, .36), 1.7) : ''}`; };
  const my = -hh * .15, mouth = high ? `<path d="M${dx - 10} ${my - 3}H${dx + 12}Q${dx + 9} ${my + 7} ${dx} ${my + 7}T${dx - 10} ${my - 3}Z" fill="#4a1714"/><path d="M${dx - 8.5} ${my - 3}H${dx + 10.5}L${dx + 9.5} ${my + .5}H${dx - 7.500}Z" fill="#fbf4e3"/>` : ln(m >= 45 ? `M${dx - 8} ${my}Q${dx + 3} ${my + 4} ${dx + 10} ${my - 3}` : low ? `M${dx - 9} ${my + 3}Q${dx} ${my - 5} ${dx + 9} ${my + 3}` : `M${dx - 8} ${my}H${dx + 8}`, w.extra === 'beard' ? '#f0e2c6' : ink, 2.5);
  const by = ey - r - 3.5, tl = low ? 3.5 : m < 45 ? 1.5 : high ? -1 : 0, bc = w.hair === 'bald' ? dark(sk, .55) : dark(hc, .25), brow = ln(`M${dx - 16} ${num(by + tl)}L${dx - 4} ${num(by - tl)}M${dx + 4} ${num(by - tl + (high ? -2 : 0))}L${dx + 16} ${num(by + tl)}`, bc, 4.2);
  const beard = `${poly(edge(H, 3.5, -.12, PI + .12))}L${num(-ear + 6)} ${num(ey + 7)}Q${num(-ear + 8)} ${num(my - 8)} ${dx - 12} ${num(my - 8)}Q${dx} ${num(my - 12)} ${dx + 12} ${num(my - 8)}Q${num(ear - 8)} ${num(my - 8)} ${num(ear - 6)} ${num(ey + 7)}Z`, nose = [3.6, 5.5, 4.4, 7][(h >>> 4) % 4];
  return { W, top: -hh, back: bk ? cut(bk, dark(hc, .2)) : '', front: `${disc(-ear - 1, ey + 5, 6, sh)}${disc(ear + .5, ey + 5, 5, sh)}${cut(`${poly(edge(H, 0, 0, 2 * PI, 44))}Z`, sk)}${w.extra === 'stubble' ? `<path d="${beard}" fill="${dark(sk, .4)}" opacity=".3"/>` : w.extra === 'beard' ? cut(beard, hc) : ''}
    ${eye(dx - 9.2, 0)}${eye(dx + 9.2, 1)}${brow}${cut(`M${dx - nose} ${num(ey + 9)}a${nose} ${num(nose * .8)} 0 1 0 ${nose * 2} 0a${nose} ${num(nose * 1.1)} 0 1 0 ${-nose * 2} 0z`, dark(sk, .11))}${mouth}
    ${w.extra === 'moustache' ? cut(`M${dx} ${my - 8}Q${dx - 13} ${my - 9} ${dx - 17} ${my + 2}Q${dx - 7} ${my + 3} ${dx} ${my - 2}Q${dx + 7} ${my + 3} ${dx + 17} ${my + 2}Q${dx + 13} ${my - 9} ${dx} ${my - 8}Z`, dark(hc, .08)) : ''}${fr ? cut(fr, hc) : `<ellipse cx="-9" cy="${num(-hh + 9)}" rx="8" ry="3.500" fill="#fff" opacity=".25" transform="rotate(-18 -9 ${num(-hh + 9)})"/>`}
    ${w.extra === 'glasses' ? `<g fill="#fff" fill-opacity=".14" stroke="${ink}" stroke-width="3"><rect x="${dx - 21}" y="${num(ey - 9.5)}" width="20" height="18" rx="7"/><rect x="${dx + 1}" y="${num(ey - 9.5)}" width="20" height="18" rx="7"/><path d="M${dx - 21} ${num(ey - 3)}H${num(-ear)}"/></g>` : w.extra === 'earrings' ? disc(-ear - 1, ey + 15, 4, '#e0b03c') + disc(ear + 1, ey + 15, 3.4, '#e0b03c') : ''}
    ${o.tape ? `<path d="M${W - 22} ${-hh + 13}l17-9 4 7-17 9z" fill="#efe2b4" stroke="#cdbb86" stroke-width=".7"/>` : ''}` };
}

/** The same call as the drawn avatar, in card. Feet at 0,0 and about 172 tall. */
export function puppet(w, o = {}) {
  const m = o.mood ?? 60, h = hash(w), j = o.job, sk = w.skin, sd = dark(sk, .15), f = face(w, m, h, o), hy = -104, up = -108, wear = o.box ? 'box' : j ? 'work' : o.suit ? 'suit' : WEAR.includes(w.wear) ? w.wear : WEAR[(h >>> 7) % 7];
  const [S, B] = { lean: [23, 21], broad: [36, 33], curvy: [25, 35] }[w.build] || [28, 28], c = wear === 'suit' ? '#2b2a36' : j ? (j.top === '#ffffff' ? '#ece5d6' : mix(j.top, '#6a4a30', .16)) : RICH[w.top] || w.top, d = dark(c, .26), legs = ['hoodie', 'braces', 'work', 'suit', 'box'].includes(wear), hem = legs ? (wear === 'suit' ? -34 : -42) : -12, pant = wear === 'suit' ? c : wear === 'box' ? sk : ['#3b3a44', '#5a4632', '#39474a'][(h >>> 3) % 3];
  const shell = (s2 = S, b = B, y = hem) => `M-10 ${up}Q${-s2 + 1} ${up} ${-s2} ${up + 17}L${-b} ${y - 4}Q${-b} ${y} ${-b + 5} ${y}H${b - 5}Q${b} ${y} ${b} ${y - 4}L${s2} ${up + 17}Q${s2 - 1} ${up} 10 ${up}Z`;
  const shoe = (x, k) => cut(`M${x - 8} ${legs ? hem - 6 : -18}h15V-7Q${x + 16}-6 ${x + 15} 0H${x - 8}Z`, k ? dark(pant, .2) : pant) + cut(`M${x - 9} 0V-6Q${x - 8}-10 ${x + 3}-9 ${x + 17}-8 ${x + 16} 0Z`, wear === 'box' ? '#2c2220' : '#241a18');
  const arm = (k) => { // left hand hangs or sits in a pocket; -1 is the near arm
    const x = k * (S - 2), cc = k > 0 ? d : dark(c, .08);
    if (wear === 'box') return `${ln(`M${x} ${up + 14}L${x + k * 7} ${up + 38}L${k * 12} ${up + 24}`, k > 0 ? sd : sk, 13)}${disc(k * 13, up + 20, 11.5, k > 0 ? dark(o.box, .16) : o.box)}`;
    const cl = wear === 'braces' ? (k > 0 ? '#d8cdb6' : '#efe6d2') : cc, pocket = wear === 'overcoat' || wear === 'hoodie';
    return `${pocket ? '' : disc(x + k * 4, up + 62, 6.6, k > 0 ? sd : sk)}${cut(`M${num(x - 7)} ${up + 13}Q${num(x)} ${up - 1} ${num(x + 7)} ${up + 13}L${num(x + k * 5 + 7)} ${up + 56}Q${num(x + k * 5)} ${up + 61} ${num(x + k * 5 - 7)} ${up + 56}Z`, cl)}`;
  };
  const neck = cut(`M-8 ${up - 8}H8V${up + 5}Q0 ${up + 12} -8 ${up + 5}Z`, dark(sk, .26)), tie = (cc) => cut(`M-4 ${up + 3}H4L3 ${up + 9} 6 ${up + 36} 0 ${up + 43}-6 ${up + 36}-3 ${up + 9}Z`, cc), acc = ['#c8432f', '#e0a92e', '#3f8f86', '#efe6d2', '#7a4a7e'][(h >>> 11) % 5], b2 = (x, y, cc = '#e0b03c') => `<circle cx="${x}" cy="${y}" r="2.200" fill="${cc}"/>`;
  const vee = (cc, y = 30) => cut(`M-11 ${up - 1}H11L0 ${up + y}Z`, cc, 1), lap = (cc, w1 = 15, y = 40) => cut(`M-9 ${up - 5}L${-w1 - 3} ${up + 8}-${w1 - 3} ${up + 17}L0 ${up + y}-7 ${up - 4}Z`, dark(cc, .1)) + cut(`M9 ${up - 5}L${w1 + 3} ${up + 8} ${w1 - 3} ${up + 17}L0 ${up + y} 7 ${up - 4}Z`, dark(cc, .3));
  const body = {
    overcoat: () => cut(shell(), c) + vee('#efe6d2', 28) + tie(acc) + cut(`M-7 ${up + 1}L-19 ${up - 7}-22 ${up + 12}-3 ${up + 42}Z`, dark(c, .08)) + cut(`M7 ${up + 1}L19 ${up - 7} 22 ${up + 12} 3 ${up + 42}Z`, dark(c, .32)) + ln(`M0 ${up + 42}V${hem}`, dark(c, .45), 1.6) + b2(6, up + 54) + b2(6, up + 70),
    fur: () => cut(shell(S, B + 4), c) + ln(`M0 ${up + 20}V${hem}`, dark(c, .42), 1.6) + cut(`M${-S - 9} ${up + 14}q-7-11 3-16 1-11 12-10 7-9 14-3 7-6 14 3 11-1 12 10 10 5 3 16-2 10-12 8-7 9-17 4-10 5-17-4-10 2-12-8z`, ['#e6d7bd', '#5b4335', '#8f8a86'][(h >>> 13) % 3]),
    scarf: () => cut(shell(), c) + ln(`M0 ${up + 20}V${hem}`, dark(c, .42), 1.6) + b2(6, up + 50) + b2(6, up + 66) + cut(`M8 ${up + 4}h15l3 46-15 3z`, dark(acc, .16)) + cut(`M-20 ${up - 9}Q0 ${up + 1} 20 ${up - 9}Q26 ${up + 8} 14 ${up + 13}Q0 ${up + 18} -15 ${up + 13}Q-26 ${up + 7} -20 ${up - 9}Z`, acc),
    hoodie: () => cut(`M-23 ${up + 6}Q-27 ${up - 19} 0 ${up - 21}Q27 ${up - 19} 23 ${up + 6}Z`, dark(c, .22)) + cut(shell(S, B - 1), c) + ln(`M-4 ${up + 5}V${up + 25}M5 ${up + 5}V${up + 22}`, '#efe6d2', 1.8) + cut(`M${-B + 9} ${hem - 24}H${B - 9}L${B - 4} ${hem - 7}H${-B + 4}Z`, dark(c, .16)),
    braces: () => cut(shell(S, B - 2, hem), '#efe6d2') + tie(c) + cut(`M${-B + 2} ${hem - 15}H${B - 2}V${hem + 1}H${-B + 2}Z`, pant) + ln(`M${-S + 9} ${up + 3}L${-B + 11} ${hem - 12}M${S - 9} ${up + 3}L${B - 11} ${hem - 12}`, c, 4.5),
    shawl: () => cut(shell(S, B + 3), dark(c, .12)) + cut(`M-12 ${up - 7}Q${-S - 12} ${up + 6} ${-S - 11} ${up + 38}L-9 ${up + 45} 0 ${up + 60} 9 ${up + 45} ${S + 11} ${up + 38}Q${S + 12} ${up + 6} 12 ${up - 7}Q0 ${up + 6} -12 ${up - 7}Z`, acc === '#efe6d2' ? '#c8432f' : acc) + disc(0, up + 9, 4.5, '#e0b03c'),
    turtleneck: () => cut(shell(), c) + cut(`M-11 ${up - 2}H11L8 ${hem}H-8Z`, acc) + cut(`M-13 ${up - 11}Q0 ${up - 6} 13 ${up - 11}L12 ${up + 5}Q0 ${up + 10} -12 ${up + 5}Z`, lite(acc, .14)) + ln(`M-11 ${up + 6}L-8 ${hem}M11 ${up + 6}L8 ${hem}`, dark(c, .4), 1.6),
    suit: () => cut(shell(S + 1, B), c) + vee('#fbf4e3', 38) + tie('#9a3027') + lap(c, 16, 44) + b2(-5, up + 53) + b2(5, up + 53) + cut(`M${-S + 7} ${up + 22}l5-6 6 6z`, '#e0b03c'),
    work: () => cut(shell(), c) + cut(`M-13 ${up - 5}L0 ${up + 9} 13 ${up - 5} 16 ${up + 9} 2 ${up + 17}-2 ${up + 17}-16 ${up + 9}Z`, dark(c, .24)) + ln(`M0 ${up + 17}V${hem}`, dark(c, .4), 1.6) + cut(`M${-S + 6} ${up + 24}h15v10h-15z`, '#fbf4e3') + ln(`M${-S + 9} ${up + 29}h9`, '#8f8a80', 1.6) + cut(`M${-B + 1} ${hem - 9}H${B - 1}V${hem}H${-B + 1}Z`, '#2a211d'),
    box: () => cut(shell(S, B - 5, -50), sk) + ln(`M-11 ${up + 26}q6 5 11 0 5 5 11 0`, dark(sk, .3), 1.8) + cut(`M${-B + 3} -66H${B - 3}L${B + 3} -36Q${B / 2}-32 3-35L0-48-3-35Q${-B / 2}-32 ${-B - 3}-36Z`, o.box || c) + cut(`M${-B + 3} -69H${B - 3}V-61H${-B + 3}Z`, '#efe6d2'),
  }[wear]();
  const hat = j?.hat && HAT[j.hat] ? HAT[j.hat](f.W, f.top, j.top === '#ffffff' ? '#5a7f82' : c) : '', k = o.child ? 1.22 : 1, ht = `translate(0 ${hy + 2}) scale(${k})`;
  return `<g class="av cutout"><g transform="${ht}">${f.back}</g><g class="leg r">${shoe(legs ? 9 : 7, 1)}</g><g class="leg l">${shoe(legs ? -10 : -13, 0)}</g><g class="arm r">${arm(1)}</g>${wear === 'hoodie' ? body.replace(cut(shell(S, B - 1), c), neck + cut(shell(S, B - 1), c)) : wear === 'fur' || wear === 'scarf' || wear === 'turtleneck' ? neck + body : body + neck.replace(/<path[^>]*opacity[^>]*>/, '')}<g class="arm l">${arm(-1)}</g><g class="noggin" transform="${ht}">${f.front}${hat}</g></g>`;
}
