// The map test: pick a country, walk a city from above, take cities one by one, then run the country and move things around.
import * as M from './city.js';
import { figure, randomLook } from '../ui/avatar.js';
import { interior, nameOf } from '../ui/places.js';
import * as L from '../engine/life.js';
import * as Sg from '../engine/saga.js';

const $ = (q) => document.querySelector(q), view = $('#view'), c = view.getContext('2d'), KEY = 'clean-money-map', FULL = 100, TOP = 3;
const usd = (n) => '$' + (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : Math.round(n).toLocaleString('en-US'));
const CASINO = ['LUCKY’S', 'MONARCH', 'PALISADE', 'BELVEDERE', 'AURELIA', 'THE TABLE'];
const FIXED = { 19: 'home', 13: 'work', 21: 'casino', 20: 'hq', 10: 'bank', 25: 'gym', 33: 'property', 29: 'crime' }, LOTS = [9, 17, 18, 22, 32];
const TRADE_OF = { lab: 'drugs', duplex: 'land', chop: 'rackets', shop: 'firms', truck: 'firms' }, SELL = ['truck', 'shop', 'duplex', 'chop', 'lab'];
const SAYS = { truck: 'Cheap, and it never closes.', shop: 'Honest money from a corner everybody passes.', duplex: 'Rent, every week.', chop: 'Cars go in whole.', lab: 'Pays best. Purple lights in every window.' };
let s = null, mode = 'city', design = false, pick = null, me = { x: 10.5, y: 15.5, path: [] }, folk = [], cam = { x: 0, y: 256, z: 1 }, W = 1, H = 1, bump = null, tag = [], demo = null, carry = null, over = null, at = null, follow = false;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private windows cannot keep it */ } };
const plan = (city) => { const r = M.rng(city * 131 + 7), pool = city === 5 ? ['villa', 'villa', 'park', 'villa'] : city === 3 ? ['villa', 'flats', 'park', 'villa', 'tower'] : city === 1 || city === 4 ? ['tower', 'flats', 'tower', 'park', 'flats'] : ['flats', 'flats', 'park', 'flats', 'villa']; return Array.from({ length: 36 }, (_, i) => ({ k: FIXED[i] || (LOTS.includes(i) ? 'lot' : pool[Math.floor(r() * pool.length)]), l: 1, v: i })); };
const fresh = (land) => ({ land, prov: M.LANDS[land].provinces[Math.floor(Math.random() * 3)], who: randomLook(), city: 0, now: 0, cash: 250000, week: 1, inf: 0, own: Array(6).fill(null), towns: { 0: plan(0) }, boss: false });
const plots = () => s.towns[s.city] ||= plan(s.city), taken = () => s.own.filter(Boolean).length;
const owned = (q) => !!TRADE_OF[q.k];
const cost = (k, l = 1) => Math.round(M.KINDS[k][2] * (l === 1 ? 1 : l * 1.5) * (s.own.includes('land') ? .8 : 1));
const pay = (q) => M.KINDS[q.k][3] * 7 * q.l * (s.own.includes(TRADE_OF[q.k]) ? 1.5 : 1);
const weekly = () => Object.values(s.towns).flat().reduce((t, q) => t + (owned(q) ? pay(q) : 0), 0) + taken() * 15000;

let sayT; const say = (t) => { $('#say').textContent = t; $('#say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('#say').classList.remove('on'), 2900); };
const face = (w, o) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(figure(w, o).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="144" height="392" ')); return i; };

// ---- sheets
function sheet(html, acts = {}, full) {
  const e = $('#sheet'); e.className = full ? 'full' : ''; e.innerHTML = html; e.hidden = false; e.scrollTop = 0;
  e.onclick = (ev) => { const b = ev.target.closest('button[data-a]'); if (b && !b.disabled) (acts[b.dataset.a] || close)(b.dataset.v); }; e.querySelector('button')?.focus({ preventScroll: true });
}
const close = () => { $('#sheet').hidden = true; pick = null; draw(); };
function thumb(e, k, l = 1, land = s.land) { const q = e.clientWidth || 60, h = e.clientHeight || 60; e.width = q * 2; e.height = h * 2; const x = e.getContext('2d'), im = M.sprite(k, l, land, 3, 1, 'LUCKY’S', '#e0a33d'), z = e.width / im.width * 1.08; x.drawImage(im, (e.width - im.width * z) / 2, e.height - im.height * z * .97, im.width * z, im.height * z); }
const thumbs = () => $('#sheet').querySelectorAll('canvas[data-k]').forEach((e) => thumb(e, e.dataset.k, +e.dataset.l || 1));

function choose() {
  sheet(`<h1>Where do you start?</h1><p class="soft">You choose the country. It gives you a province.</p><div class="lands">${Object.entries(M.LANDS).map(([k, x]) => `<button data-a="land" data-v="${k}"><canvas data-land="${k}"></canvas><p><b>${x.name}</b>${x.line}<br><span class="good-t">${x.good}</span><br><span class="red-t">${x.bad}</span></p></button>`).join('')}</div><p class="small soft">This is a test of the map. The strengths and weaknesses are not switched on yet.</p>`, {
    land: (k) => { s = fresh(k); begin(); sheet(`<h2>${s.prov}, ${M.LANDS[k].name}</h2><p>You have been sent to ${s.prov}. It has six cities, and none of them knows your name. You start in ${M.CITIES[0][0]}.</p><div class="row"><button class="gold" data-a="ok">Get off the bus</button></div>`); },
  }, true);
  document.querySelectorAll('[data-land]').forEach((e) => { const q = e.clientWidth, h = e.clientHeight, k = e.dataset.land, x = e.getContext('2d'), z = 2; e.width = q * z; e.height = h * z; x.scale(z, z); x.fillStyle = M.LANDS[k].sea; x.fillRect(0, 0, q, h); x.translate(q / 2, h * .36); x.fillStyle = M.LANDS[k].ground; x.beginPath(); x.moveTo(0, -36); x.lineTo(150, 39); x.lineTo(0, 114); x.lineTo(-150, 39); x.fill(); for (const [b, a, d] of [['flats', -.6, -1.4], ['villa', -2.5, .7], ['casino', .9, .5], ['park', 3, -.3], ['shop', -.3, 2.4]].sort((m, n) => m[1] + m[2] - n[1] - n[2])) M.put(x, M.sprite(b, 1, k, 3, 1, 'LUCKY’S', '#e0a33d'), a, d); });
}
const buildable = (i) => sheet(`<h2>Empty lot</h2><p class="soft">This city keeps its shape. You choose what the lot becomes.</p><div class="opts">${SELL.map((k) => `<button data-a="b" data-v="${k}" ${s.cash < cost(k) ? 'disabled' : ''}><canvas data-k="${k}"></canvas><span><b>${M.KINDS[k][0]}</b>${SAYS[k]} ${usd(pay({ k, l: 1 }))} a week.</span><em>${usd(cost(k))}</em></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not now</button></div>`, { b: (k) => { s.cash -= cost(k); Object.assign(plots()[i], { k, l: 1, due: 0 }); gain(14); bump = [i, performance.now()]; close(); say(`${M.KINDS[k][0]} open. It pays from next week.`); } }) || thumbs();
function mine(i) {
  const q = plots()[i], next = q.l < TOP, up = next ? cost(q.k, q.l + 1) : 0, name = M.KINDS[q.k][0];
  sheet(`<h2>${name}, level ${q.l}</h2><p>${usd(pay(q))} a week.${q.due ? ` ${usd(q.due)} is waiting in the till.` : ''}</p>${next ? `<div class="opts"><button data-a="up" ${s.cash < up ? 'disabled' : ''}><canvas data-k="${q.k}" data-l="${q.l + 1}"></canvas><span><b>Upgrade to level ${q.l + 1}</b>${usd(pay({ ...q, l: q.l + 1 }))} a week, and the building grows.</span><em>${usd(up)}</em></button></div>` : '<p class="soft">It is as big as it gets.</p>'}<div class="row">${q.due ? '<button class="gold" data-a="due">Collect</button>' : ''}<button class="pale" data-a="x">Leave</button></div>`, { up: () => { s.cash -= up; q.l++; gain(12); bump = [i, performance.now()]; close(); say(`${name} is now level ${q.l}.`); }, due: () => { collect(i); close(); } }); thumbs();
}
function collect(i) { const q = plots()[i]; if (!q.due) return; s.cash += q.due; say(`${usd(q.due)} collected.`); q.due = 0; bump = [i, performance.now()]; save(); hud(); label(); }
function gain(n) { if (s.city !== s.now || s.own[s.city]) return save(); const was = s.inf; s.inf = Math.min(FULL, s.inf + n); save(); if (s.inf >= FULL && was < FULL) setTimeout(() => say(`${M.CITIES[s.city][0]} is ready to fall. Go to your headquarters.`), 1200); }
function hq() {
  const name = M.CITIES[s.city][0], o = s.own[s.city], has = new Set(plots().map((q) => TRADE_OF[q.k]).filter(Boolean));
  if (o) return sheet(`<h2>${name} is yours</h2><p>You run ${M.TRADE[o][0].toLowerCase()} here. The city pays ${usd(15000)} a week for the privilege.</p><div class="row"><button class="gold" data-a="map">See the province</button><button class="pale" data-a="x">Leave</button></div>`, { map: () => { close(); go('land'); } });
  if (s.inf < FULL) return sheet(`<h2>Your headquarters</h2><p>You have ${s.inf} of ${FULL} influence in ${name}. Build and upgrade here until the city answers to you.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>`);
  const line = { drugs: 'Grow houses pay half again, in every city.', land: 'Everything you build costs 20% less.', rackets: 'Chop shops pay half again, in every city.', firms: 'Food trucks and stores pay half again, in every city.' };
  sheet(`<h2>What do you run in ${name}?</h2><p class="soft">The whole city works for one trade. You need a foothold in it first.</p><div class="opts">${Object.entries(M.TRADE).map(([k, x]) => `<button data-a="t" data-v="${k}" ${has.has(k) ? '' : 'disabled'}><canvas data-k="${x[2]}" data-l="2"></canvas><span><b>${x[0]}</b>${has.has(k) ? line[k] : `Build a ${M.KINDS[x[2]][0].toLowerCase()} here first.`}</span></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not yet</button></div>`, { t: (k) => { close(); take(k); } }); thumbs();
}
function take(k) {
  const name = M.CITIES[s.city][0]; s.own[s.city] = k; s.inf = 0; s.now = s.own.indexOf(null); save(); go('land');
  if (s.now < 0) return crown(); const next = M.CITIES[s.now][0];
  sheet(`<h2>${name} belongs to you</h2><p>${M.TRADE[k][0]} there answers to you now, and it goes on working while you are away. ${next} is next.</p><div class="row"><button class="gold" data-a="go">Go to ${next}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(s.now); } });
}
function crown() { s.boss = true; s.now = -1; for (const i of [0, 1, 2, 3, 4, 5]) s.towns[i] ||= plan(i); s.towns[0].forEach((q) => { if (q.k === 'hq') q.k = 'palace'; }); save(); draw(); sheet(`<h2>You run ${M.LANDS[s.land].name}</h2><p>All six cities of ${s.prov} are yours, and so is the country. Your old headquarters in ${M.CITIES[0][0]} is Government House. From now on you can redesign your home province.</p><div class="row"><button class="gold" data-a="go">Design ${M.CITIES[0][0]}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(0); design = true; draw(); say('Drag a building to swap it. Tap one to change it.'); } }); }
function redo(i) {
  const q = plots()[i]; if (!M.LOOKS[q.k] && q.k !== 'lot') return say(`Drag ${M.KINDS[q.k][0]} to move it.`);
  pick = i; sheet(`<h2>What stands here?</h2><div class="opts looks">${Object.entries(M.LOOKS).map(([k, n]) => `<button data-a="l" data-v="${k}"><canvas data-k="${k}"></canvas>${n}</button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Leave it</button></div>`, { l: (k) => { q.k = k; q.l = 1; bump = [i, performance.now()]; save(); close(); } }); thumbs();
}
function menu() {
  sheet(`<h2>Test shortcuts</h2><p class="soft">For looking around. None of this would be in the game.</p><div class="row"><button data-a="cash">Add ${usd(1e6)}</button>${s.boss ? '' : `<button data-a="fill">Fill my influence</button><button data-a="boss">Run the country now</button>`}<button class="red" data-a="new">Start again in a new country</button></div><div class="row"><button class="pale" data-a="x">Close</button></div>`, {
    cash: () => { s.cash += 1e6; save(); close(); }, fill: () => { if (s.city !== s.now) { close(); return say('Go to the city you are working on first.'); } s.inf = FULL; save(); close(); say('Go to your headquarters.'); },
    boss: () => { const all = Object.keys(M.TRADE); s.own = s.own.map((o, i) => o || all[i % 4]); close(); go('land'); crown(); }, new: () => { close(); choose(); } });
}

// ---- rooms
function enter(k) {
  if (k === 'hq') return hq();
  if (k === 'palace') return sheet('<h2>Government House</h2><p>In the full game, this is where the war room, the laws and the other countries would be.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>');
  if (k === 'home') return sheet('<h2>Your apartment</h2><p>In the full game, this opens the apartment you already have: phone, couch, closet and mail.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>');
  const id = M.KINDS[k][1]; if (!demo) { demo = Sg.begin(L.newLife(5, { name: 'You', ...s.who })); Sg.answerScene(demo, 0); demo.roll ||= 4; } demo.who = { name: 'You', ...s.who };
  const e = $('#room2'); e.hidden = false; e.innerHTML = `<header><h2>${k === 'casino' ? 'The casino' : M.KINDS[k][0]}</h2><button class="gold" id="leave">Back to the street</button></header><div class="apt"></div>`;
  const box = e.querySelector('.apt'); box.innerHTML = interior(demo, box, id, { look: {}, sky: '#1c2f3a' }); e.onclick = (ev) => { if (ev.target.closest('#leave')) { e.hidden = true; e.innerHTML = ''; } else { const b = ev.target.closest('.apt-spot'); if (b) say(`In the full game, this opens ${b.querySelector('b').textContent.toLowerCase()}.`); } }; $('#leave').focus();
}

// ---- walking
const road = (x, y) => x >= 0 && y >= 0 && x < M.N && y < M.N && (x % 5 === 0 || y % 5 === 0);
function walk(tx, ty, then) {
  const from = [Math.floor(me.x), Math.floor(me.y)], to = [Math.floor(tx), Math.floor(ty)], key = (a) => a[0] + a[1] * 16, prev = new Map([[key(from), null]]), q = [from];
  while (q.length) { const a = q.shift(); if (a[0] === to[0] && a[1] === to[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = [a[0] + dx, a[1] + dy]; if (road(...b) && !prev.has(key(b))) { prev.set(key(b), a); q.push(b); } } }
  const path = [[tx, ty]]; let a = prev.get(key(to)); while (a) { path.unshift([a[0] + .5, a[1] + .5]); a = prev.get(key(a)); } if (path.length > 1) path.shift(); if (path.length > 1 && Math.abs(path.at(-1)[0] - path.at(-2)[0]) && Math.abs(path.at(-1)[1] - path.at(-2)[1])) path.splice(-1, 0, [to[0] % 5 ? tx : to[0] + .5, to[1] % 5 ? ty : to[1] + .5]);
  me.path = path; me.then = then; me.drive = path.length > 9; follow = true;
}
function visitPlot(i) {
  const q = plots()[i], d = M.doorOf(i), name = M.KINDS[q.k]?.[0] || M.LOOKS[q.k]; if (design) return redo(i);
  if (q.due) return collect(i); if (M.LOOKS[q.k] || !d) return say(name === 'Park' ? 'A park. Nobody asks questions in it.' : `${name}. Nothing for you here.`);
  if (q.k === 'lot' && s.own[s.city] === undefined) return; pick = i; walk(...d, () => { pick = null; q.k === 'lot' ? buildable(i) : owned(q) ? mine(i) : enter(q.k); }); label();
}
function step(o, dt, v) { let left = v * dt; while (left > 0 && o.path.length) { const [x, y] = o.path[0], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > .01) { o.axis = Math.abs(dy) > Math.abs(dx); o.left = dx - dy < 0; } if (d <= left) { o.x = x; o.y = y; o.path.shift(); left -= d; } else { o.x += dx / d * left; o.y += dy / d * left; left = 0; } } o.go = o.path.length > 0; }
function crowd() { const r = M.rng(s.city + 40), R4 = [0, 5, 10, 15]; folk = Array.from({ length: 15 }, (_, i) => { const drive = i < 6, axis = r() < .5, q = R4[Math.floor(r() * 4)] + (drive ? .5 : r() < .5 ? .12 : .88), p = r() * 15 + .5, side = r() < .5; return { x: axis ? q : p, y: axis ? p : q, axis, q, path: [], v: drive ? 2.2 + r() : .55 + r() * .4, side, car: drive ? ['#3f7f8c', '#d9d2c0', '#e0a33d', '#5c656b', '#7a5238', '#2c3d49'][i] : null, img: drive ? null : face(randomLook(), {}) }; }); }

// ---- views
const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = view.clientWidth; H = view.clientHeight; view.width = W * d; view.height = H * d; view.d = d; };
const fit = () => (mode === 'land' ? Math.max(.8, Math.min(1.5, W / 940, H / 640)) : Math.max(.55, Math.min(1.25, W / 760)));
function centre() { if (mode === 'land') { const [x, y] = W < 760 ? M.iso(...M.SEATS[Math.max(0, s.now)]) : M.iso(7.7, 5.3); cam = { x, y: y - 10, z: fit() }; } else { const [x, y] = M.iso(me.x, me.y); cam = { x, y: y - 105, z: Math.max(.95, fit()) }; } }
function go(m) { mode = m; design = false; pick = null; me.path = []; centre(); draw(); }
function visit(i) { s.city = i; plots(); me.x = 10.5; me.y = 15.5; me.path = []; crowd(); go('city'); save(); if (!s.own[i]) say(`${M.CITIES[i][0]}. Tap a building to walk there.`); }
const toScreen = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2], toWorld = (x, y) => [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y];
function clamp() { const lim = mode === 'land' ? [520, -80, 460] : [560, -60, 580], lo = mode === 'land' ? Math.min(W / 940, H / 640) * .9 : .42; cam.z = Math.max(lo, Math.min(2.4, cam.z)); cam.x = Math.max(-lim[0], Math.min(lim[0], cam.x)); cam.y = Math.max(lim[1], Math.min(lim[2], cam.y)); }
function zoom(k, px = W / 2, py = H / 2) { const [a, b] = toWorld(px, py); cam.z *= k; clamp(); const [d, e] = toWorld(px, py); cam.x += a - d; cam.y += b - e; clamp(); follow = false; }

function hud() {
  const name = M.CITIES[s.city][0], o = s.own[s.city];
  $('#hud').innerHTML = mode === 'land' ? `<div><span>${M.LANDS[s.land].name}</span><b>${s.prov}</b></div><div><span>Cash</span><b class="num">${usd(s.cash)}</b></div><div><span>Your cities</span><b>${taken()} of 6</b></div><div><span>Every week</span><b class="num">${usd(weekly())}</b></div>`
    : `<div><span>Week ${s.week}</span><b>${name}</b></div><div><span>Cash</span><b class="num">${usd(s.cash)}</b></div>${o ? `<div><span>You run</span><b>${M.TRADE[o][0]}</b></div>` : `<div class="inf"><span>Influence, ${s.inf} of ${FULL}</span><i style="--p:${s.inf}%"></i></div>`}`;
  $('#bar').innerHTML = `<button class="pale zoom" data-a="in" aria-label="Zoom in">+</button><button class="pale zoom" data-a="out" aria-label="Zoom out">−</button>${mode === 'land' ? `<button data-a="back">Back to ${name}</button>` : design ? '<button class="gold" data-a="done">Done</button>' : `<button data-a="land">Province</button><button class="gold" data-a="week">Next week</button>${s.boss ? '<button data-a="design">Design</button>' : ''}`}<button class="pale" data-a="menu">Test</button>`;
}
$('#bar').onclick = (e) => { const a = e.target.closest('button')?.dataset.a; ({ in: () => zoom(1.3), out: () => zoom(1 / 1.3), back: () => go('city'), land: () => go('land'), design: () => { design = true; me.path = []; draw(); say('Drag a building to swap it. Tap one to change it.'); }, done: () => { design = false; draw(); }, menu, week }[a])?.(); };
function week() { let away = 0; for (const [i, t] of Object.entries(s.towns)) t.forEach((q) => { if (!owned(q)) return; if (+i === s.city) q.due = (q.due || 0) + pay(q); else away += pay(q); }); away += taken() * 15000; s.cash += away; s.week++; save(); draw(); say(away ? `Week ${s.week}. Your other cities sent ${usd(away)}.` : plots().some((q) => q.due) ? `Week ${s.week}. Tap the money to collect it.` : `Week ${s.week}. Build something and it will pay you.`); }
/** Name tags are real buttons, so a keyboard can reach every place on the map. */
function label() {
  tag = []; if (mode === 'land') M.SEATS.forEach((q, i) => { const o = s.own[i]; tag.push([M.iso(...q), -52, `<b>${M.CITIES[i][0]}</b><small>${o ? M.TRADE[o][0] : i === s.now ? 'You are working on it' : 'Not yours yet'}</small>`, `big ${o ? 'mine' : ''}`, () => town(i), 0]); });
  else plots().forEach((q, i) => { if (M.LOOKS[q.k]) return; const p = M.plotAt(i), at = M.iso(p.x + 1, p.y + 1), l = owned(q); if (q.due) tag.push([at, 62, usd(q.due), 'cash', () => collect(i), 0]); tag.push([at, -20, l ? `${M.KINDS[q.k][0]} ${q.l}` : M.KINDS[q.k][0], l ? 'mine' : '', () => visitPlot(i), .75]); });
  $('#tags').replaceChildren(...tag.map((t) => { const b = document.createElement('button'); b.className = `tag ${t[3]}`; b.innerHTML = t[2]; b.onclick = t[4]; t.e = b; return b; }));
}
const draw = () => { if (s) { hud(); label(); } };
function town(i) { if (s.own[i] || i === s.now) return visit(i); say(`${M.CITIES[i][0]} comes later. Finish ${M.CITIES[s.now][0]} first.`); }

let last = performance.now(), mineImg;
function frame(t) {
  requestAnimationFrame(frame); if (!s || document.hidden) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (!$('#room2').hidden) return;
  if (mode === 'city') {
    if (me.path.length) { step(me, dt, me.drive ? 8 : 3.4); if (follow) { const [x, y] = M.iso(me.x, me.y); cam.x += (x - cam.x) * Math.min(1, dt * 5); cam.y += (y - 20 - cam.y) * Math.min(1, dt * 5); } if (!me.path.length) { me.drive = false; const f = me.then; me.then = null; f?.(); } }
    for (const w of folk) { const k = w.axis ? 'y' : 'x'; w[k] += (w.side ? 1 : -1) * w.v * dt; if (w[k] > 15.5 || w[k] < .5) { w[k] = Math.max(.5, Math.min(15.5, w[k])); w.side = !w.side; } w.go = true; w.left = w.axis ? w.side : !w.side; }
  }
  const d = view.d; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = M.LANDS[s.land].sea; c.fillRect(0, 0, view.width, view.height); c.setTransform(d * cam.z, 0, 0, d * cam.z, (W / 2 - cam.x * cam.z) * d, (H / 2 - cam.y * cam.z) * d);
  if (mode === 'land') M.drawProvince(c, land, t); else { me.img = mineImg; M.drawCity(c, { land: s.land, city: s.city, plots: plots(), folk: design ? [] : folk, me: design ? null : me, pick, carry, over, at, bump, casino: CASINO[s.city], tint: M.TRADE[s.own[s.city]]?.[1] || '#dba04f' }, still ? 0 : t); }
  c.setTransform(d, 0, 0, d, 0, 0); if (!still) M.weather(c, M.LANDS[s.land].sky, W, H, t);
  for (const [p, up, , , , min, e] of tag.map((q) => [...q, q.e])) { const [x, y] = toScreen(p[0], p[1]); e.style.transform = `translate(${x.toFixed(1)}px,${(y - up * cam.z).toFixed(1)}px) translate(-50%,-50%)`; e.style.visibility = cam.z < min ? 'hidden' : ''; }
}
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, land = { get land() { return s.land; }, get own() { return s.own; }, get now() { return s.now; } };

// ---- fingers
/** The plot under a point: the front-most building whose picture is solid there, or the ground it stands on. */
function hit(px, py) {
  const [wx, wy] = toWorld(px, py), list = plots().map((q, i) => ({ q, i, p: M.plotAt(i) })).sort((a, b) => b.p.x + b.p.y - a.p.x - a.p.y), tall = M.CITIES[s.city][1];
  for (const { q, i, p } of list) { const [ox, oy] = M.iso(p.x, p.y), im = M.sprite(q.k, q.l || 1, s.land, q.v, ['casino', 'hq', 'flats', 'tower'].includes(q.k) ? +(tall * (p.px + p.py < 5 ? 1.25 : .85)).toFixed(2) : 1, CASINO[s.city], M.TRADE[s.own[s.city]]?.[1] || '#dba04f'), ix = (wx - ox + 74) * 2.5, iy = (wy - oy + 170) * 2.5; if (ix >= 0 && iy >= 0 && ix < im.width && iy < im.height && im.getContext('2d').getImageData(ix, iy, 1, 1).data[3] > 60) return i; }
  return null;
}
const pts = new Map(); let moved = 0, gap = 0;
view.onpointerdown = (e) => { if (!s) return; try { view.setPointerCapture(e.pointerId); } catch { /* it already lifted */ } pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 1) { moved = 0; if (design && mode === 'city') { const i = hit(e.offsetX, e.offsetY); view.grab = i; } } else { moved = 99; carry = over = at = null; view.grab = null; } gap = 0; };
view.onpointermove = (e) => {
  const o = pts.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY], dx = n[0] - o[0], dy = n[1] - o[1]; pts.set(e.pointerId, n); moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = g; return; } if (moved < 8) return;
  if (view.grab !== null && view.grab !== undefined && design) { carry = view.grab; at = M.uniso(...toWorld(...n)); over = drop(at); return; }
  follow = false; cam.x -= dx / cam.z; cam.y -= dy / cam.z; clamp();
};
const drop = ([x, y]) => { for (let i = 0; i < 36; i++) { const p = M.plotAt(i); if (x >= p.x && y >= p.y && x < p.x + 2 && y < p.y + 2) return i; } return null; };
const needs = (q) => !M.LOOKS[q.k]; // anything you walk into has to face a road
view.onpointerup = view.onpointercancel = (e) => {
  if (!pts.delete(e.pointerId)) return; gap = 0; const [px, py] = [e.offsetX, e.offsetY];
  if (carry !== null) { const a = carry, b = over, P = plots(); carry = over = at = null; view.grab = null; if (e.type === 'pointercancel' || b === null || b === a) return; if ((needs(P[a]) && !M.doorOf(b)) || (needs(P[b]) && !M.doorOf(a))) return say('That one needs a door on a road.'); [P[a], P[b]] = [P[b], P[a]]; bump = [b, performance.now()]; save(); label(); return; }
  view.grab = null; if (moved >= 8 || pts.size || e.type === 'pointercancel') return;
  if (mode === 'land') { const [x, y] = M.uniso(...toWorld(px, py)), i = M.SEATS.findIndex((_, k) => M.inside(k, x, y)); if (i >= 0) town(i); return; }
  const i = hit(px, py); if (i !== null) return visitPlot(i); if (design) return; const [x, y] = M.uniso(...toWorld(px, py)).map(Math.floor); if (road(x, y)) walk(x + .5, y + .5);
};
view.onwheel = (e) => { e.preventDefault(); if (s) zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); };
addEventListener('resize', () => { size(); if (s) clamp(); }); addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !s) return; if (!$('#room2').hidden) $('#leave').click(); else if (!$('#sheet').hidden && !$('#sheet').classList.contains('full')) close(); });

function begin() { mineImg = face(s.who, {}); demo = null; me = { x: 10.5, y: 15.5, path: [] }; crowd(); save(); go('city'); }
size(); await Promise.all(['700 9px "Barlow Condensed"', '400 9px Limelight'].map((f) => document.fonts.load(f).catch(() => 0))).catch(() => 0);
try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
if (s?.land in M.LANDS && Array.isArray(s?.own)) begin(); else { s = null; choose(); }
requestAnimationFrame(frame);
