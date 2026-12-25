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
