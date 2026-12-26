// Little pictures of what money does to a city, better every time.
const R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, P = (d, f) => `<path d="${d}" fill="${f}"/>`, L = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, G = '#c39a4e', n = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
const PIC = {
  road: (v) => P('M34 58L52 12h16l18 46z', v ? '#3c3a40' : '#5a585a') + n(3, (i) => R(58, 18 + i * 14, 4, 8, '#e6dabd')) + (v ? '' : L('M50 40l8 4-4 8M70 30l-6 5', '#23211f') + C(68, 48, 4, '#2a2826')) + (v > 1 ? L('M34 58L52 12M86 58L68 12', G, 3) : ''),
  lamps: (v) => n(3, (i) => L(`M${28 + i * 32} 58V24`, v ? '#26282b' : '#6a665e', 4) + C(28 + i * 32, 18, 8, v ? '#f3cf86' : '#8a8478') + (v > 1 ? C(28 + i * 32, 8, 3, G) + R(22 + i * 32, 52, 12, 6, G) : '')),
  park: (v) => P('M8 58q52-16 104 0z', '#5f7a4a') + n(2 + Math.min(3, v), (i) => R(22 + i * 19, 36, 4, 18, '#4a3426') + C(24 + i * 19, 28, 11, ['#4b5b46', '#5a6b48'][i % 2])) + n(v * 4, (i) => C(16 + i * 11 % 92, 55, 2.6, ['#a8323a', '#e6b95c'][i % 2])),
  fronts: (v) => n(3, (i) => R(14 + i * 32, 16, 28, 42, ['#8a4034', '#4e6a72', '#7a7a52'][i]) + R(20 + i * 32, 24, 6, 9, '#e0b566') + R(31 + i * 32, 24, 6, 9, '#e0b566') + R(24 + i * 32, 42, 8, 16, '#231d1b') + (v ? R(11 + i * 32, 12, 34, 5, G) + n(3, (j) => C(20 + j * 8 + i * 32, 37, 3, '#a8323a')) : '')) + (v > 1 ? P('M58 12V2l14 4-14 4z', '#a8323a') : ''),
  statue: (v) => R(42, 40, 36, 18, '#b9b09c') + (v ? P('M50 40l3-20h14l3 20z', v > 2 ? G : '#8a6a48') + C(60, 13, 6, v > 2 ? G : '#8a6a48') + L('M66 22l12-10', v > 2 ? G : '#8a6a48', 4) : L('M52 34h16', '#8a8478', 2)),
  tower: (v) => n(3 + Math.min(4, v), (i) => { const h = 18 + (i * 23) % 22 + v * 4; return R(12 + i * 14, 58 - h, 12, h, ['#5d666c', '#8f8f88', v > 2 ? G : '#6a7274'][i % 3]) + n(Math.floor(h / 9), (j) => R(15 + i * 14, 61 - h + j * 9, 3, 4, '#f3cf86')); }),
};
export const workArt = (k, v) => `<svg viewBox="0 0 120 60" aria-hidden="true">${PIC[k](v)}</svg>`;
