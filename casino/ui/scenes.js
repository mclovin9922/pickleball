// Plays one of the scenes in engine/nights.js: a paper stage, people who slide to their marks, and a line at a time.
import { rect as R, path as D } from './cut.js';
import { back } from './decor.js';
import { SCENES } from '../engine/nights.js';
import { PEOPLE } from '../engine/people.js';
import { avatar } from './avatar.js';
import { who } from './trade.js';
import { GOOD } from './goods.js';
import { VART, FACES } from './venues.js';

const W = 400, H = 262, F = 176, many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), O = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, L = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const night = R(0, 0, W, H, '#1c2a3e') + many(26, (i) => O((i * 83) % W, (i * 37) % 90, i % 5 ? 1 : 1.8, '#f0e6cc', 'opacity=".7"'));
const row = (y, c) => many(8, (i) => { const h = 62 + (i * 41) % 58; return R(i * 53 - 14, y - h, 50, h, c[i % c.length]) + many(6, (j) => ((i * 5 + j) % 3 ? '' : R(i * 53 - 5 + (j % 2) * 20, y - h + 14 + Math.floor(j / 2) * 22, 11, 13, '#e0b04a'))); });
const inside = (style, p, extra = '') => back(style, W, H, F, p, { top: 14, room: 52 }) + extra;
const at = (x, y, k, a) => `<g transform="translate(${x} ${y}) scale(${k})">${a}</g>`;
const SET = {
  bar: () => inside('bar', ['#2e1c1a', '#64382e', '#2a1810', '#583a26'], at(338, F + 4, 1, VART.taps()) + at(38, F + 2, .8, VART.taps())), home: () => inside('home', ['#33231f', '#6a4638', '#2b1b14', '#5a3a28'], at(60, F + 6, .8, VART.drawers()) + at(350, F + 4, .8, VART.stove())),
  street: () => night + row(F, ['#4a3a3c', '#3f4650', '#57463c', '#35424a']) + R(0, F - 4, W, 16, '#8a8272') + R(0, F + 12, W, 90, '#3a3c40') + many(6, (i) => R(i * 74 + 10, F + 48, 40, 5, '#d9cfae')) + L(`M368 ${F + 4}V60h-18`, '#1b1a1c', 5) + O(346, 66, 8, '#ffd98a') + `<ellipse cx="346" cy="110" rx="60" ry="80" fill="#ffd98a" opacity=".1"/>`,
  roof: () => night + `<g transform="translate(0 46)">${row(F - 20, ['#2c3846', '#26323e', '#334050'])}</g>` + R(0, F + 4, W, 90, '#57463c') + R(0, F - 4, W, 12, '#7a6452') + R(20, F - 58, 34, 58, '#6a4638') + R(15, F - 64, 44, 8, '#8a5f4a'), shop: () => inside('clinic', ['#234048', '#527c84', '#23292b', '#4a5c60'], at(70, F + 4, 1, VART.fishes())),
  hall: () => inside('bar', ['#3a1e30', '#7a4460', '#2a1a22', '#54303f'], at(200, F + 4, .95, VART.bingo())), clinic: () => inside('clinic', ['#3a5450', '#86a39a', '#33403e', '#5f706a'], at(200, F + 26, 1.1, VART.chair())), tent: () => inside('tent', ['#2c1a34', '#5a3a64', '#241826', '#4a3048'], many(5, (i) => L(`M${40 + i * 80} 0v${20 + (i % 2) * 22}`, '#c39a4e', 1) + O(40 + i * 80, 26 + (i % 2) * 22, 6, '#ffc45a'))),
  church: () => inside('church', ['#33302e', '#6c655a', '#2c2824', '#544c40'], at(60, F + 4, 1, VART.candles()) + at(210, F + 2, .95, VART.booth())), parlor: () => inside('parlor', ['#2a262c', '#5c5058', '#241c1a', '#4c3a32'], at(50, F + 4, .7, `<g transform="scale(1.6)">${GOOD.lilies()}</g>`)),
  cab: () => night + row(150, ['#35424a', '#4a3a3c', '#2c3846']) + D('M0 262V70q10-46 60-52h280q50 6 60 52v192h-40V84q-6-26-36-28H76q-30 2-36 28v178z', '#d9a93c') + R(36, 176, 328, 90, '#3a2a24') + R(70, 150, 96, 70, '#5a3a34') + R(204, 150, 130, 70, '#5a3a34') + O(130, 186, 24, 'none', 'stroke="#1b1a1c" stroke-width="6"'), station: () => inside('work', ['#2a3640', '#586a74', '#262c30', '#4c555a'], at(300, F + 4, .9, VART.wanted())), laundry: () => inside('clinic', ['#31464c', '#718c90', '#2c3436', '#586668'], at(70, F + 4, 1, VART.washer()) + at(200, F + 4, 1, VART.washer()) + at(330, F + 4, 1, VART.washer2())),
};
const PROP = {
  goose: () => D('M-26-10q-6-22 20-24 16-2 22-10v-22q0-12 11-12 9 0 9 9l9 3-9 3v20q2 34-30 34-22 0-32-1z', '#f3ead6') + D('M36-61l10 2-10 4z', '#d9762c') + O(29, -62, 1.8, '#1b1a1c') + D('M-14-24q12-6 24 4-8 12-24 6z', '#cfc4aa') + L('M-4 0v-4M10 0v-4', '#d9762c', 4), cone: () => D('M-8-58h16l14 52h-44z', '#d9622c') + D('M-12-42h24l4 14h-32z', '#f3ead6') + R(-28, -7, 56, 8, '#b84f22'), mic: () => L('M0 0V-104', '#8b9296', 4) + R(-18, -4, 36, 5, '#2a2628') + O(4, -112, 9, '#2a2628') + O(4, -114, 6, '#6a645a'),
  bottle: () => `<g transform="scale(1.3)">${GOOD.whisky()}</g>`, radio: () => `<g transform="translate(0 0) scale(1.4)">${GOOD.radio()}</g>`, coffin: () => `<g transform="scale(1.7)">${GOOD.coffin()}</g>`, cards: () => `<g transform="scale(.85)">${VART.cards()}</g>`, paper: () => R(-14, -40, 28, 36, '#f3ead6') + L('M-9-32h18M-9-25h18M-9-18h18M-9-11h10', '#6d675b', 1.6),
  statue: () => R(-60, -34, 120, 34, '#9a9384') + R(-66, -40, 132, 9, '#b0a896') + D('M-50-40l8-44q-4-34 22-36h40l16-30 18 4 6 16-14 10-6 34 12 46h-13l-12-38h-34l-18 38z', '#5f7a68') + D('M-46-110q-18 10-14 44l6 2q0-26 14-34z', '#4e6758'), cop: () => avatar(FACES.police, { mood: 25 }) + D('M-20-168q20-18 42 0v7h10l-4 5h-48z', '#1c2838'),
  cart: () => D('M-44-72h84l-12 40h-64z', '#aeb6b8') + many(6, (i) => L(`M${-36 + i * 12}-70l3 36`, '#5f686b', 1.6)) + L('M-42-60h78M-39-48h71M40-72l14-12', '#5f686b', 2) + L('M-34-32v18h58', '#5f686b', 3) + O(-28, -7, 7, '#1b1a1c') + O(20, -7, 7, '#1b1a1c'), ladder: () => L('M-14 0L4-168M14 0L30-168', '#8a5f42', 5) + many(8, (i) => L(`M${-11 + i * 2.2} ${-14 - i * 20}h27`, '#8a5f42', 4)), moon: () => `<g transform="translate(0 -150)">${O(0, 0, 26, '#f3e6bc') + O(-8, -5, 5, '#d9c994') + O(8, 8, 4, '#d9c994')}</g>`,
  locker: () => many(3, (i) => R(-48 + i * 32, -110, 30, 110, '#6a8088') + R(-42 + i * 32, -100, 18, 3, '#33404a') + R(-42 + i * 32, -94, 18, 3, '#33404a') + O(-24 + i * 32, -56, 3, '#d6b45c')), umbrella: () => D('M-34-60q34-44 68 0-10-8-17 0-8-8-17 0-8-8-17 0-9-8-17 0z', '#33608f') + L('M0-84v72q0 9 9 7', '#5a3a24', 3.5),
  priest: () => avatar(FACES.church, { mood: 55 }), pell: () => avatar(FACES.pell, { mood: 60 }), mold: () => avatar(FACES.dentist, { mood: 70 }), zofia: () => avatar(FACES.fortunes, { mood: 60 }), lorraine: () => avatar(FACES.bingo, { mood: 55 }), yusuf: () => avatar(FACES.taxi, { mood: 75 }),
};
const isMan = (k) => k === 'you' || /^\d/.test(k) || PEOPLE[k] || ['cop', 'priest', 'pell', 'mold', 'zofia', 'lorraine', 'yusuf'].includes(k);
const draw = (k, you, look) => (k === 'you' ? avatar(you, { ...look, mood: 70 }) : PEOPLE[k] ? avatar(PEOPLE[k].look, { mood: 60 }) : /^\d/.test(k) ? avatar(who(+k), { mood: 45 + (+k * 13) % 40 }) : PROP[k]());
/** Where someone goes for a pose: x along the floor, plus the turn and lift. */
const spot = (k, [x, pose = ''], set) => { const man = isMan(k), y = k === 'moon' ? F : set === 'cab' ? 226 : pose === 'up' ? F - 30 : F + (man ? 42 : 48), z = man ? (set === 'cab' ? .62 : pose === 'up' ? .76 : .82) : .82; return `translate(${pose === 'lie' && man ? x - 66 : x}px,${pose === 'lie' ? F + 50 : y}px) scale(${pose === 'flip' ? -z : z},${z}) rotate(${pose === 'lie' ? (man ? 90 : 84) : 0}deg)`; };

/** Plays scene `id` in `modal`. Resolves with the choice made, or null when there was none. `fin(i)` ends it and says what came of it. */
export function play(id, modal, app, { you, look = {}, omen = '', fin, chips }) {
  const x = SCENES[id];
  return new Promise((done) => {
    let n = -1, set = '', stage = 'beats';
    modal.innerHTML = `<div class="sheet show" role="dialog" aria-modal="true" aria-label="${x.t}"><svg class="paperstage" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="set"></g><g class="cast"></g></svg><div class="telling" aria-live="polite"><h2>${x.t}</h2><p></p></div><div class="foot"></div></div>`; app.inert = true;
    const $ = (q) => modal.querySelector(q), line = (t) => { const p = $('.telling p'); p.textContent = t; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }, foot = (h) => { $('.foot').innerHTML = h; $('.foot button')?.focus({ preventScroll: true }); };
    const beat = () => {
      const q = x.beats[++n], cast = $('.cast'); if (q.at !== set) { set = q.at; $('.set').innerHTML = SET[set](); cast.innerHTML = ''; }
      for (const el of [...cast.children]) if (!(el.dataset.k in q.on)) el.remove();
      // props stand behind people, except what they are riding
      for (const [k, v] of Object.entries(q.on).sort((a, b) => isMan(a[0]) - isMan(b[0]))) { let el = [...cast.children].find((c) => c.dataset.k === k); const fresh = !el; if (fresh) { el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.dataset.k = k; el.innerHTML = `<g class="act">${draw(k, you, look)}</g>`; cast.append(el); } el.style.transform = spot(k, v, set); el.firstChild.setAttribute('class', `act ${v[1] || ''}${fresh ? ' fresh' : ''}`); }
      line(q.say.replace('{omen}', omen)); const last = n === x.beats.length - 1; foot(last && x.pick ? x.pick.map(([l], i) => `<button data-n="${i}" class="${i ? 'pale' : ''}">${l}</button>`).join('') : `<button data-n="next">${last ? 'And then' : 'Next'}</button>`);
    };
    const end = (i) => { stage = 'end'; const r = fin(i); line(r.line || x.after || 'That was your evening.'); $('.telling').insertAdjacentHTML('beforeend', `<div class="tally">${chips(r.got)}</div>`); foot('<button data-n="done">Continue</button>'); };
    modal.onclick = (e) => { const b = e.target.closest('[data-n]'), v = b?.dataset.n ?? (e.target.closest('.paperstage,.telling') && $('[data-n=next]') ? 'next' : null); if (v === null) return; if (v === 'done') { modal.innerHTML = ''; modal.onclick = null; app.inert = false; return done(); } if (v === 'next') return n < x.beats.length - 1 ? beat() : end(null); if (stage === 'beats') end(+v); };
    beat();
  });
}
