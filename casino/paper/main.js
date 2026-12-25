// A cut-paper street you walk along, with doors you go through and people who want things.
import { setScale, sheet, cut, box, oval, word, mix, rng } from './kit.js';
import { puppet, look, CAST, ME, SKINS, HAIRS, COATS, STYLES, HATS } from './cast.js';
import { TOWN, ROOMS, LEN, backdrop, ground, harbour, lamp, bench, desk, table, coffin } from './places.js';
import { CLASSES, FUNERAL, TALK, ENDS, BARKS } from './script.js';
import { brawl } from './fight.js';
const $ = (q) => document.querySelector(q), view = $('#view'), c = view.getContext('2d'), KEY = 'clean-money-paper', usd = (n) => '$' + Math.round(n).toLocaleString('en-US'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const I = { home: 'M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-6h4v6', places: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6' }, icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>`;
let s = null, place = 'street', cast = [], W = 0, H = 0, k = 1, base = 0, cam = 0, now = 0, tick = 0, busy = true, film = null, rainOn = true;
const me = { x: 200, z: 60, dir: 1, to: null, then: null, step: 0, p: {} }, pal = { x: 150, z: 70, dir: 1, step: 0, p: {} };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: play on without saving */ } };
const mine = () => look(s.who), wide = () => (place === 'street' ? LEN : ROOMS[place].w), front = () => (place === 'street' ? [18, 150] : [26, 150]);
const G = { get s() { return s; }, me, pal, get k() { return k; }, get cam() { return cam; }, get W() { return W; }, get now() { return now; }, c, view, $, mine, usd, wait };
function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; view.width = W * d; view.height = H * d; k = Math.min(H / 800, W / 470); base = H - 74 - 178 * k; setScale(k * d); }
addEventListener('resize', size);

// ---- who is standing where, and what they do when you walk up to them
const GOAL = { lenny: ['Somebody is waiting outside', 'street', 'lenny'], pell: ['Get the receipt from Mrs. Pell', 'pell', 'pell'], dot: ['Find Dot at Lucky’s', 'lucky', 'dot'], hale: ['Go up and see Dominic Hale', 'hale', 'hale'], free: ['The street is yours to walk', '', ''] };
const one = (id, x, z, dir, act, l = CAST[id]) => ({ id, l, x, z, dir, act, p: {}, step: null });
const bark = (id) => async () => { const n = s.said[id] = (s.said[id] ?? -1) + 1; await say([[id, BARKS[id][n % BARKS[id].length]]]); };
function people() {
  if (place === 'street') return [s.step === 'lenny' && one('lenny', 250, 62, -1, lenny), one('seller', 520, 44, 1, bark('seller')), one('priest', 890, 58, -1, bark('priest')), one('poet', 1560, 78, -1, bark('poet'))].filter(Boolean);
  if (place === 'pell') return [one('pell', 440, 74, -1, pell)];
  if (place === 'lucky') return [one('clerk', 690, 34, -1, tables), one('drunk', 300, 44, -1, bark('drunk')), !s.dot && one('dot', 540, 84, -1, dot)].filter(Boolean);
  if (place === 'hale') return s.end && s.end !== 'took' ? [] : [one('hale', 430, 30, -1, hale), one('sal', 570, 74, -1, async () => say([['sal', 'Mr. Hale will see you. I will also see you.']]))];
  return [];
}
const props = () => (place === 'street' ? [{ x: 1490, z: 40, d: bench }, ...[340, 922, 1380, 1626, 2016].map((x) => ({ x, z: 104, d: lamp }))] : place === 'hale' ? [{ x: 430, z: 62, d: desk }] : place === 'lucky' ? [{ x: 450, z: 100, d: table }] : place === 'grave' ? [{ x: 450, z: 60, d: coffin }] : []);
/** A quick black card between two places. */
async function go(to, x) { busy = true; $('#fade').className = 'on'; await wait(260); if (to === 'street' && place !== 'street') x ??= (TOWN.find((b) => b.k === place) || TOWN[0]).x + (TOWN.find((b) => b.k === place) || TOWN[0]).door; place = to; Object.assign(me, { x: x ?? 130, z: to === 'street' ? 34 : 90, to: null, then: null, dir: 1 }); Object.assign(pal, { x: me.x - 60, z: me.z + 12, dir: 1 }); cast = people(); cam = me.x; s.place = to; save(); hud(); $('#fade').className = ''; await wait(120); busy = false; draw2(); }
// ---- talking
let next = null;
const tap = () => new Promise((r) => { next = () => { next = null; r(); }; });
const speaker = (id) => (id === 'me' ? me : id === 'dot' && s.dot ? pal : cast.find((q) => q.id === id) || film?.find((q) => q.id === id));
async function say(list) {
  const e = $('#talk'); busy = true; draw2(); for (const [id, t] of list) {
    const q = speaker(id), who = id === 'me' ? 'You' : CAST[id].name; if (q) q.p.talk = true; if (q && q !== me && !film) { me.dir = q.x > me.x ? 1 : -1; if (q !== pal) q.dir = -me.dir; }
    e.innerHTML = `<b>${who}</b><p></p><i>Tap to go on</i>`; e.hidden = false; const p = e.querySelector('p'); let skip = false; const done = tap().then(() => { skip = true; }); for (let n = 1; n <= t.length && !skip; n += 2) { p.textContent = t.slice(0, n + 1); await wait(24); }
    p.textContent = t; if (q) q.p.talk = false; if (!skip) await done; else await tap();
  } e.hidden = true; busy = false; draw2();
}
/** Offer a few answers. Resolves with the key of the one picked. */
const ask = (title, list) => new Promise((r) => { busy = true; const e = $('#talk'); e.hidden = false; e.innerHTML = `<b>${title}</b><div>${list.map(([a, , b], i) => `<button data-i="${i}"><span>${a}</span>${b ? `<small>${b}</small>` : ''}</button>`).join('')}</div>`; e.onclick = (v) => { const b = v.target.closest('button'); if (!b) return; e.onclick = null; e.hidden = true; busy = false; r(list[b.dataset.i][1]); }; draw2(); });
const fight = async (foes, pals) => { busy = true; document.body.classList.add('fighting'); $('#talk').hidden = true; const hide = cast.filter((q) => foes.some((f) => f.id === q.id)); hide.forEach((q) => { q.off = true; }); me.off = pal.off = true; const won = await brawl(G, foes, pals); me.off = pal.off = false; hide.forEach((q) => { q.off = false; }); document.body.classList.remove('fighting'); busy = false; hud(); return won; };
async function beaten() { const lost = Math.floor(s.cash / 2); s.cash -= lost; await go('home'); await say([['me', lost ? `Somebody carried me home. It cost me ${usd(lost)}.` : 'Somebody carried me home, went through my pockets, and left disappointed.']]); }
const step = (k) => { s.step = k; save(); hud(); };
async function lenny() {
  await say(TALK.lenny1); if (await ask('Lenny wants forty dollars', [['Pay him', 'pay', s.cash >= 40 ? 'You will have nothing left' : 'You do not have it'], ['Tell him no', 'no', 'He will not take it well']]) === 'pay' && s.cash >= 40) { s.cash -= 40; s.paid = true; await say(TALK.lennyPaid); }
  else { if (!await fight([{ id: 'lenny', l: CAST.lenny, name: 'Lenny', hp: 30, hit: 7 }], false)) return beaten(); s.cash += 60; s.name += 1; await say(TALK.lennyWon); }
  const q = cast.find((x) => x.id === 'lenny'); if (q) { q.act = null; q.leave = true; } step('pell');
}
async function pell() { if (s.step !== 'pell') return say([['pell', s.end ? 'I hear Mr. Hale is no longer with us. I had already sent the bill.' : 'No refunds, dear. It is a funeral home.']]); await say(TALK.pell1); step('dot'); await say([['me', 'Dot was his nurse, once. If anyone will say it out loud, she will.']]); }
const card = (n) => ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'][n - 2];
/** One hand of high card, won six times in ten. */
async function hand(title) { const win = Math.random() < .6, a = 2 + Math.floor(Math.random() * 12), b = a + 1 + Math.floor(Math.random() * (14 - a)), [you, them] = win ? [b, a] : [a, b], suit = () => '♠♥♦♣'[Math.floor(Math.random() * 4)], q = [you, them].map((n) => [card(n), suit()]); busy = true; const e = $('#cards'); e.hidden = false; e.innerHTML = `<h2>${title}</h2><div>${q.map(([n, t], i) => `<figure><b class="${'♥♦'.includes(t) ? 'red' : ''}">${n}<br>${t}</b><figcaption>${i ? 'Theirs' : 'Yours'}</figcaption></figure>`).join('')}</div>`; await wait(1900); e.hidden = true; busy = false; return win; }
async function dot() { if (s.step !== 'dot') return say([['dot', 'Not now, dear. I am losing on purpose. It relaxes them.']]); await say(TALK.dot1); await say(await hand('One hand of high card') ? TALK.dotWin : TALK.dotLose); s.dot = true; const q = cast.find((x) => x.id === 'dot'); Object.assign(pal, { x: q.x, z: q.z }); cast = cast.filter((x) => x !== q); step('hale'); }
async function tables() { if (s.cash < 1) return say([['clerk', 'We do not take feelings. Come back with money.']]); const list = [10, 50, 500].filter((n) => n < s.cash).map((n) => [`Bet ${usd(n)}`, n]); const n = await ask('High card, even money', [...list, [`Bet everything, ${usd(s.cash)}`, s.cash], ['Walk away', 0]]); if (!n) return; const won = await hand(`${usd(n)} on one card`); s.cash += won ? n : -n; save(); hud(); await say([['clerk', won ? 'Congratulations. The house is very happy for you.' : 'Bad luck. It happens to everyone except us.']]); }
async function hale() {
  if (s.step !== 'hale') return say([['hale', s.end ? 'You are late. Friday, remember? We collect on Friday.' : 'Do you have an appointment? No? Then you are part of the view.']]);
  await say(TALK.hale1); if (await ask('The envelope is on the desk', [['Take the envelope', 'take', '$5,000 and a job'], ['Put the receipt next to it', 'no', 'Sal is standing by the door']]) === 'take') { await say(TALK.took); s.cash += 5000; return finish('took'); }
  await say(TALK.haleNo); const lads = [{ id: 'sal', l: CAST.sal, name: 'Sal', hp: 44, hit: 9 }, { id: 'lenny', l: CAST.lenny, name: 'Lenny', hp: s.paid ? 28 : 20, hit: 6 }]; if (!await fight(lads, true)) return beaten();
  cast = cast.filter((q) => q.id !== 'sal'); s.name += 3; await say(TALK.haleWon); finish(await ask('What happens to Dominic Hale?', [['Let him sail', 'paid', 'He signs over the building'], ['Call the newspaper', 'papers', 'The receipt goes on the front page'], ['Walk him to the pier', 'pier', 'It is slippery this time of year']]));
}
function finish(e) { s.end = e; if (e !== 'took') s.cash += 2000; s.step = 'free'; save(); const [t, p] = ENDS[e]; busy = true; menu(`<h1>${t}</h1><p>${p}</p><p class="soft">That is the end of this first chapter. The street stays open.</p><div class="row"><button data-a="again" class="pale">Start again</button><button data-a="walk">Keep walking</button></div>`, { walk: () => { shut(); go('street'); }, again }, 'card'); }
// ---- menus
let acts = {};
function menu(html, a, kind = '') { acts = a; busy = true; const e = $('#menu'); e.className = kind; e.innerHTML = `<div>${html}</div>`; e.hidden = false; e.scrollTop = 0; }
const shut = () => { $('#menu').hidden = true; busy = false; draw2(); };
$('#menu').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) acts[b.dataset.a]?.(b.dataset.v); else if (e.target.id === 'menu' && !$('#menu').className) shut(); };
const again = () => menu('<h2>Start again?</h2><p>This life and its money will be gone.</p><div class="row"><button class="pale" data-a="no">Keep playing</button><button data-a="yes">Start again</button></div>', { no: () => { shut(); if (s.end && place === 'hale') go('street'); }, yes: () => { localStorage.removeItem(KEY); location.reload(); } });
const DO = {
  home: () => (place === 'home' ? null : go('home')),
  places: () => menu(`<h2>Where to?</h2><div class="list">${TOWN.filter((b) => !b.shut).map((b) => `<button data-a="go" data-v="${b.k}"><canvas data-b="${b.k}" width="150" height="130"></canvas><span>${b.name}</span>${GOAL[s.step][1] === b.k ? '<small>You are needed here</small>' : ''}</button>`).join('')}</div><button class="pale" data-a="x">Close</button>`, { x: shut, go: (v) => { shut(); go('street', TOWN.find((b) => b.k === v).x + TOWN.find((b) => b.k === v).door - 90).then(() => enter(TOWN.find((b) => b.k === v))); } }) || $('#menu').querySelectorAll('canvas').forEach((q) => { const b = TOWN.find((x) => x.k === q.dataset.b), g = q.getContext('2d'), f = Math.min(140 / b.w, 122 / b.h); g.translate(75 - b.w * f / 2, 126); g.scale(f, f); sheet(g, 'b' + b.k, [-40, -660, b.w + 40, 14], b.draw); }),
  book: () => menu(`<h2>You</h2><p>${CLASSES[s.cls].name}. ${CLASSES[s.cls].line}</p><ul>${[['Buried your father', 1], [s.paid ? 'Paid Lenny' : 'Told Lenny no', s.step !== 'lenny'], ['Got the receipt', ['dot', 'hale', 'free'].includes(s.step)], ['Found Dot', s.dot], [s.end ? ENDS[s.end][0] : 'See Dominic Hale', !!s.end]].map(([t, d]) => `<li class="${d ? 'done' : ''}">${t}</li>`).join('')}</ul><div class="row"><button class="pale" data-a="new">Start again</button><button data-a="x">Close</button></div>`, { x: shut, new: again }),
  aim: () => aim(),
};
for (const q of ['#hud', '#dock']) $(q).onclick = (e) => { if (!busy) DO[e.target.closest('button')?.dataset.a]?.(); };
function aim() { const [, p, id] = GOAL[s.step]; if (!p) return; if (place === p) { const q = cast.find((x) => x.id === id); if (q) meet(q); } else if (place !== 'street') leave().then(() => aim()); else { const b = TOWN.find((x) => x.k === p); walk(b.x + b.door, 18, () => go(p).then(aim)); } }
function hud() { if (!s || film) { $('#hud').innerHTML = $('#dock').innerHTML = ''; return; } $('#hud').innerHTML = `<button class="face" data-a="book" aria-label="You"><canvas width="108" height="108"></canvas></button><button class="goal" data-a="aim">${GOAL[s.step][0]}</button><b class="cash">${usd(s.cash)}</b>`; const g = $('#hud canvas').getContext('2d'); g.translate(50, 60); g.scale(1.500, 1.500); g.translate(0, 146); puppet(g, mine(), { t: 0 }); $('#dock').innerHTML = [['home', 'home', 'Home'], ['places', 'places', 'Places'], ['book', 'book', 'You']].map(([a, i, t]) => `<button data-a="${a}">${icon(i)}${t}</button>`).join(''); draw2(); }
const draw2 = () => { $('#dock').classList.toggle('low', busy); };
// ---- moving about
const walk = (x, z, then) => { me.to = [Math.max(26, Math.min(wide() - 26, x)), Math.max(front()[0], Math.min(front()[1], z))]; me.then = then || null; };
const meet = (q) => walk(q.x + (me.x < q.x ? -78 : 78), q.z + 6, () => { me.dir = q.x > me.x ? 1 : -1; return q.act?.(); });
const leave = () => (place === 'street' ? Promise.resolve() : go('street'));
const enter = (b) => walk(b.x + b.door, 18, () => (b.shut ? say([['me', b.shut]]) : go(b.k)));
const world = (e) => [(e.offsetX - W / 2) / k + cam, (e.offsetY - base) / k];
let down = null; const keys = new Set();
view.onpointerdown = (e) => { if (busy || !s) return; try { view.setPointerCapture(e.pointerId); } catch { /* already lifted */ } down = { t: now, at: world(e), sx: e.offsetX, sy: e.offsetY }; };
view.onpointermove = (e) => { if (down) { down.sx = e.offsetX; down.sy = e.offsetY; } };
view.onpointercancel = () => { down = null; };
view.onpointerup = () => { if (!down || busy) { down = null; return; } const long = now - down.t > .28, [x, y] = down.at; down = null; if (long) { me.to = null; return; } const q = cast.filter((p) => !p.off && p.act && Math.abs(p.x - x) < 46 && y < p.z + 12 && y > p.z - 205).sort((a, b) => b.z - a.z)[0]; if (q) return meet(q); if (place === 'street') { const b = TOWN.find((t) => x > t.x && x < t.x + t.w && y < 4 && y > -t.h); if (b) return enter(b); } else if (x < 125 && y < 20) return walk(80, 30, leave); walk(x, y); };
addEventListener('keydown', (e) => { if (e.target.closest?.('button') && e.key === 'Enter') return; if (next && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return next(); } if (/^Arrow|^[wasd]$/.test(e.key)) { keys.add(e.key); if (!busy) e.preventDefault(); } if ((e.key === 'Enter' || e.key === ' ') && !busy && s) { const q = near(); if (q) { e.preventDefault(); q.go(); } } });
addEventListener('keyup', (e) => keys.delete(e.key)); addEventListener('blur', () => { keys.clear(); down = null; });
$('#talk').addEventListener('click', (e) => { if (!e.target.closest('button')) next?.(); }); view.addEventListener('click', () => next?.());
/** What the hand-written label points at: the person or door beside you. */
function near() { const q = cast.filter((p) => p.act && !p.leave && Math.abs(p.x - me.x) < 120).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0]; if (q) return { x: q.x, y: q.z - 205 - (q.l.tall || 0), t: q.l.name, go: () => meet(q) }; if (place !== 'street') return me.x < 150 ? { x: 80, y: -178, t: 'Street', go: () => walk(80, 30, leave) } : null; const b = TOWN.find((t) => Math.abs(t.x + t.door - me.x) < 90); return b ? { x: b.x + b.door, y: -166, t: b.name, go: () => enter(b) } : null; }
function move(dt) {
  if (!busy) { const kx = (keys.has('ArrowRight') || keys.has('d')) - (keys.has('ArrowLeft') || keys.has('a')), kz = (keys.has('ArrowDown') || keys.has('s')) - (keys.has('ArrowUp') || keys.has('w')); if (kx || kz) walk(me.x + kx * 60, me.z + kz * 40); else if (down && now - down.t > .28) { const x = (down.sx - W / 2) / k + cam, z = (down.sy - base) / k; if (Math.abs(x - me.x) > 14) walk(me.x + Math.sign(x - me.x) * 70, z > 0 ? z : me.z); } }
  const stride = (q, x, z, v) => { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz * 1.4), m = v * dt; if (d <= Math.max(m, 2)) { q.x = x; q.z = z; q.walking = false; return true; } q.x += dx / d * m; q.z += dz / d * m; if (Math.abs(dx) > 3) q.dir = Math.sign(dx); q.walking = true; q.step += dt * 11; return false; };
  if (me.to && !busy) { if (stride(me, me.to[0], me.to[1], 250)) { me.to = null; const f = me.then; me.then = null; f?.(); } } else me.walking = false;
  if (s?.dot) { const gap = Math.abs(pal.x - me.x); if (gap > 92 && !busy) stride(pal, me.x - Math.sign(me.x - pal.x) * 74, me.z + 10, 245); else { pal.walking = false; if (!busy) pal.dir = me.dir; } }
  for (const q of cast) if (q.leave) { q.dir = 1; if (stride(q, q.x + 40, 44, 150) || q.x > me.x + W / k + 200 || q.x > LEN) cast = cast.filter((x) => x !== q); }
}
// ---- drawing, a dozen frames a second for the puppets so they move like puppets
function person(q, l) { if (q.off) return; c.save(); c.translate(q.x, q.z); const f = .92 + q.z * .0011; c.fillStyle = 'rgba(16,12,12,.26)'; c.beginPath(); c.ellipse(4, 1, 34 + (l.wide || 0), 7, 0, 0, 7); c.fill(); c.scale(f * q.dir, f); puppet(c, l, { ...q.p, flip: q.dir < 0, step: q.walking ? Math.round(q.step * 1.2) / 1.2 : null, t: tick }); c.restore(); }
function room() { const r = ROOMS[place], top = -base / k - 10, L = cam - W / 2 / k - 10, R = L + W / k + 20, foot = (H - base) / k + 10; c.fillStyle = '#17120f'; c.fillRect(L, top, R - L, foot - top); for (const [n, x] of [['L', -800], ['R', r.w]]) if (n === 'L' ? L < 0 : R > r.w) sheet(c, 'side' + n + r.w, [x, -960, x + 800, 420], (g) => cut(g, box(x, -960, 800, 1380), '#40302b', { print: 'brick', flat: 1 })); sheet(c, 'wall' + place + (place === 'home' ? s.who?.skin : ''), [-20, -960, r.w + 20, 420], (g) => { cut(g, box(0, 0, r.w, 420), r.floor, { print: 'boards' }); cut(g, box(0, -960, r.w, 962), r.wall, { print: r.print }); cut(g, box(0, -20, r.w, 22), mix(r.wall, '#17120f', .45)); cut(g, box(46, -154, 68, 156), '#3a2a22'); cut(g, box(52, -148, 56, 150), '#7a8a8e', { flat: 1 }); cut(g, box(-20, -960, 24, 1400), '#17120f'); cut(g, box(r.w - 4, -960, 24, 1400), '#17120f'); r.draw(g, SKINS[s.who?.skin ?? 1]); }); }
function frame() {
  const d = view.width / W, L = cam - W / 2 / k, R = L + W / k, top = -base / k, foot = (H - base) / k; c.setTransform(d * k, 0, 0, d * k, d * (W / 2 - cam * k), d * base);
  if (place === 'street' || place === 'grave') {
    backdrop(c, L, R, top); if (place === 'grave') { sheet(c, 'lawn', [-400, -120, 1300, 420], (g) => { const r = rng(4), p = [[-400, 420]]; for (let x = -400; x <= 1300; x += 90) p.push([x, -40 - r() * 60]); p.push([1300, 420]); cut(g, p, '#5a6450'); cut(g, box(-400, 6, 1700, 420), '#6a7258'); }); sheet(c, 'stones', [0, -480, 900, 14], ROOMS.grave.draw); }
    else { ground(c, L - 10, R + 10, foot + 10); c.fillStyle = '#4b4440'; if (L < 0) sheet(c, 'endL', [-700, -470, 10, 6], (g) => cut(g, box(-700, -440, 706, 444), '#5c5450', { print: 'brick' })); if (R > 2000) sheet(c, 'endR', [1990, -500, 2700, 6], (g) => cut(g, box(1996, -470, 700, 474), '#5c5450', { print: 'brick' })); harbour(c); for (const b of TOWN) { if (b.x > R + 40 || b.x + b.w < L - 40) continue; c.save(); c.translate(b.x, 0); sheet(c, 'b' + b.k, [-40, -660, b.w + 40, 14], b.draw); c.restore(); } }
  } else room();
  const all = [...cast.map((q) => [q.z, () => person(q, q.l)]), ...(film || []).map((q) => [q.z, () => person(q, q.l || mine())]), ...props().map((q) => [q.z, () => { c.save(); c.translate(q.x, q.z); q.d(c); c.restore(); }])]; if (s && !film && !s.new) { all.push([me.z, () => person(me, mine())]); if (s.dot) all.push([pal.z, () => person(pal, CAST.dot)]); }
  all.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
  G.scene?.(c);
  if (!busy && s) { const [, p, id] = GOAL[s.step], b = place === 'street' && p !== 'street' && TOWN.find((x) => x.k === p), q = place === p && cast.find((x) => x.id === id); if (b || q) marker(b ? b.x + b.door : q.x, b ? -190 : q.z - 216 - (q.l.tall || 0)); const n = near(); if (n) label(n); }
  if (rainOn && (place === 'street' || place === 'grave')) { const r = rng(Math.floor(tick * 12)); c.strokeStyle = 'rgba(232,232,222,.42)'; c.lineWidth = 1.500; c.beginPath(); for (let i = 0; i < (W < 700 ? 34 : 80); i++) { const x = L + r() * (R - L), y = top + r() * (foot - top), h = 13 + r() * 15; c.moveTo(x, y); c.lineTo(x - h * .22, y + h); } c.stroke(); }
}
const marker = (x, y) => { c.save(); c.translate(x, y + Math.round(Math.sin(tick * 4) * 2) * 2.500); sheet(c, 'mark', [-30, -44, 30, 12], (g) => { cut(g, [[-9, -40], [9, -40], [9, -20], [22, -20], [0, 5], [-22, -20], [-9, -20]], '#e0b03c', { lift: 1.2 }); }); c.restore(); };
function label(n) { const [, p, id] = GOAL[s.step]; c.save(); c.translate(n.x, n.y - (place === p && cast.find((x) => x.id === id && x.x === n.x) || (place === 'street' && TOWN.find((b) => b.k === p && b.x + b.door === n.x)) ? 76 : 0)); c.font = '20px "Londrina Solid"'; const w = c.measureText(n.t).width + 26; c.fillStyle = 'rgba(16,12,12,.35)'; c.fillRect(-w / 2 + 2, -13, w, 31); c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(-w / 2, -15); c.lineTo(w / 2 - 1, -16); c.lineTo(w / 2, 14); c.lineTo(-w / 2 + 1, 15); c.fill(); word(c, n.t, 0, 1, 20, '#231d1b'); c.restore(); }
let last = 0;
function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; now += dt; tick = Math.floor(now * 12) / 12; if (s && !film) move(dt); const lim = W / 2 / k, w = wide(); if (!G.hold) { const want = film ? 450 : w < lim * 2 ? w / 2 : Math.max(lim - 40, Math.min(w - lim + 40, me.x + me.dir * 24)); cam += (want - cam) * Math.min(1, dt * 5); } frame(); requestAnimationFrame(loop); }
// ---- making somebody
function create() {
  const m = { ...ME }, opts = { skin: SKINS, hair: HAIRS, style: STYLES, coat: COATS, hat: HATS, wide: [0, 1, 2] }, names = { skin: 'Skin', hair: 'Hair colour', style: 'Hair', coat: 'Coat', hat: 'Hat', wide: 'Build' }, rand = () => { for (const q in opts) m[q] = Math.floor(Math.random() * opts[q].length); }; let cls = 'bruiser', turn = 0; rand(); m.hat = 0;
  s = { new: true, who: m, step: 'lenny' }; place = 'street'; me.x = 200; cam = 200;
  menu(`<h1>Clean Money</h1><p>Your father is being buried this morning. Decide who turns up.</p><div class="maker"><canvas id="doll" width="320" height="460" aria-label="You"></canvas><div>${Object.keys(opts).map((q) => `<button data-a="turn" data-v="${q}">${names[q]}</button>`).join('')}<button data-a="rand" class="pale">Surprise me</button></div></div><h2>What are you?</h2><div class="classes">${Object.entries(CLASSES).map(([q, v]) => `<button data-a="cls" data-v="${q}" aria-pressed="${q === cls}"><b>${v.name}</b>${v.line}</button>`).join('')}</div><button data-a="start">Go to the funeral</button>`, { turn: (q) => { m[q] = (m[q] + 1) % opts[q].length; turn = .3; }, rand, cls: (v) => { cls = v; $('#menu').querySelectorAll('[data-a=cls]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); }, start: () => { s = { who: m, cls, cash: 40, name: 0, step: 'lenny', said: {}, place: 'home' }; $('#menu').hidden = true; funeral(); } }, 'full');
  const doll = () => { const e = $('#doll'); if (!e || $('#menu').hidden) return; const g = e.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 320, 460); g.translate(160, 436); g.scale(2.15, 2.15); turn = Math.max(0, turn - .03); puppet(g, look(m), { t: tick, lean: Math.sin(tick * 1.4) * .02 + turn * .2, arm: .12 + Math.sin(tick * 1.4) * .05 }); requestAnimationFrame(doll); }; doll();
}
async function funeral() { $('#fade').className = 'on'; await wait(300); place = 'grave'; film = [Object.assign(one('me', 300, 104, 1), { l: null }), one('priest', 450, 34, 1), one('hale', 600, 100, -1), one('sal', 690, 80, -1), one('dot', 210, 74, 1), one('seller', 780, 112, -1)]; hud(); cam = 450; const n = $('#card'); n.innerHTML = '<b>Bellmere. November.</b><span>Eleven people came to your father’s funeral. Four of them were selling something.</span>'; n.hidden = false; $('#fade').className = ''; await tap(); n.hidden = true; await say(FUNERAL); film = null; await go('home', 250); await say([['me', 'Forty dollars, his coat, and a room that still smells like him.'], ['me', 'Somebody has been standing outside for ten minutes. I should go and see who.']]); }
$('#card').onclick = () => next?.();
async function boot() { size(); try { await Promise.race([Promise.all([document.fonts.load('30px "Londrina Solid"'), document.fonts.load('16px "Alegreya Sans"')]), wait(2500)]); } catch { /* the fallback font will do */ } let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ } if (old?.who && CLASSES[old.cls]) { s = old; s.said ||= {}; await go(ROOMS[s.place] && s.place !== 'grave' ? s.place : 'street', undefined); } else create(); requestAnimationFrame(loop); $('#load').remove(); }
boot();
