// The map test: pick a country, walk a city from above, take cities one by one, then run the country and move things around.
import * as M from './city.js';
import * as G from './scene.js';
import { portrait as face, randomLook } from '../ui/avatar.js';
import { interior } from '../ui/places.js';
import { room } from '../ui/room.js';
import * as L from '../engine/life.js';
import * as Sg from '../engine/saga.js';

const $ = (q) => document.querySelector(q), view = $('#view'), KEY = 'clean-money-map', FULL = 100, TOP = 3;
const usd = (n) => '$' + (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : Math.round(n).toLocaleString('en-US'));
const CASINO = ['LUCKY’S', 'MONARCH', 'PALISADE', 'BELVEDERE', 'AURELIA', 'THE TABLE'];
const FIXED = { 19: 'home', 13: 'work', 21: 'casino', 20: 'hq', 10: 'bank', 25: 'gym', 33: 'property', 29: 'crime' }, LOTS = [9, 17, 18, 22, 32];
const TRADE_OF = { lab: 'drugs', duplex: 'land', chop: 'rackets', shop: 'firms', truck: 'firms' }, SELL = ['truck', 'shop', 'duplex', 'chop', 'lab'];
const SAYS = { truck: 'Cheap, and it never closes.', shop: 'Honest money from a corner everybody passes.', duplex: 'Rent, every week.', chop: 'Cars go in whole.', lab: 'Pays best. Purple lights in every window.' };
const P = { home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6', casino: 'M12 3l8 9-8 9-8-9zM12 8.500v7M8.800 12h6.400', work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', bank: 'M4 19h16M5 15l5-5 3 3 6-7M15 6h4v4', gym: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12', property: 'M9 15a4 4 0 1 1 3-1.500L20 6M17 9l2.500 2.500M14.500 11.500l2 2', crime: 'M4 9c5 2 11 2 16 0 0 6-3 8-5 8-1.500 0-2-1.500-3-1.500S10.500 17 9 17c-2 0-5-2-5-8z', hq: 'M12 3.500l2.600 5.500 6 .8-4.400 4.100 1.100 6L12 17l-5.300 2.900 1.100-6L3.400 9.800l6-.8z', palace: 'M4 20h16M6 20v-8M10 20v-8M14 20v-8M18 20v-8M4 12h16M12 4a5 5 0 0 1 5 5v3H7V9a5 5 0 0 1 5-5z', truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3M17 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3', shop: 'M4 9l1.500-5h13L20 9M4 9h16M5.500 9v11h13V9M9.500 20v-6h5v6', duplex: 'M3 11l4.500-5L12 11l4.500-5L21 11M4.500 10v10h15V10M12 11v9', chop: 'M3 14l2-5h14l2 5v4H3zM6.500 14h.1M17.500 14h.1M5 18v2M19 18v2', lab: 'M12 21V9M12 13C7 13 5 10 5 6c5 0 7 3 7 7zM12 16c4 0 7-2 7-6-4 0-7 2-7 6z', lot: 'M12 5v14M5 12h14', cash: 'M3 7h18v10H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 12h.1M18 12h.1', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', list: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z', bag: 'M4 8h16v12H4zM8.500 8a3.500 3.500 0 0 1 7 0M9 13h6', aim: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14M12 2v4M12 18v4M2 12h4M18 12h4', pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' };
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
let s = null, mode = 'city', design = false, pick = null, me = { x: 10.5, y: 15.5, path: [] }, folk = [], E = G.eye, tag = [], demo = null, carry = null, over = null, at = null, follow = false, glide = null, want = 0;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private windows cannot keep it */ } };
const plan = (city) => { const r = M.rng(city * 131 + 7), pool = city === 5 ? ['villa', 'villa', 'park', 'villa'] : city === 3 ? ['villa', 'flats', 'park', 'villa', 'tower'] : city === 1 || city === 4 ? ['tower', 'flats', 'tower', 'park', 'flats'] : ['flats', 'flats', 'park', 'flats', 'villa']; return Array.from({ length: 36 }, (_, i) => ({ k: FIXED[i] || (LOTS.includes(i) ? 'lot' : pool[Math.floor(r() * pool.length)]), l: 1, v: i })); };
const fresh = (land) => ({ land, prov: M.LANDS[land].provinces[Math.floor(Math.random() * 3)], who: randomLook(), city: 0, now: 0, cash: 250000, week: 1, inf: 0, own: Array(6).fill(null), towns: { 0: plan(0) }, boss: false });
const plots = () => s.towns[s.city] ||= plan(s.city), taken = () => s.own.filter(Boolean).length;
const owned = (q) => !!TRADE_OF[q.k];
const cost = (k, l = 1) => Math.round(M.KINDS[k][2] * (l === 1 ? 1 : l * 1.5) * (s.own.includes('land') ? .8 : 1));
const pay = (q) => M.KINDS[q.k][3] * 7 * q.l * (s.own.includes(TRADE_OF[q.k]) ? 1.5 : 1);
const weekly = () => Object.values(s.towns).flat().reduce((t, q) => t + (owned(q) ? pay(q) : 0), 0) + taken() * 15000;
const img = (k, l = 1) => `<img alt="" src="${G.portrait(k, l, s.land)}">`;

let sayT; const say = (t) => { $('#say').textContent = t; $('#say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('#say').classList.remove('on'), 2900); };

// ---- sheets
function sheet(html, acts = {}, full) {
  const e = $('#sheet'); e.className = full || ''; e.innerHTML = html; e.hidden = false; $('#shade').hidden = full === 'land'; e.scrollTop = 0;
  e.onclick = (ev) => { const b = ev.target.closest('button[data-a]'); if (b && !b.disabled) (acts[b.dataset.a] || close)(b.dataset.v); }; e.querySelector('button')?.focus({ preventScroll: true });
}
const close = () => { $('#sheet').hidden = $('#shade').hidden = true; if (s?.trial) return; pick = null; draw(); };
/** Choosing a country shows the real city behind the choice. */
function choose(k = 'bell') {
  const x = M.LANDS[k]; s = fresh(k); s.trial = true; mode = 'city'; design = false; load(); G.clearMovers(); folk = []; me.g = null; E.x = 8.5; E.z = 10; E.d = want = view.clientWidth < 700 ? 31 : 27; if (view.clientWidth < 700) { E.x += 4; E.z += 4; } $('#hud').innerHTML = $('#side').innerHTML = $('#dock').innerHTML = ''; $('#dock').hidden = true; tag = []; $('#tags').replaceChildren();
  sheet(`<h2>Where do you start?</h2><div class="flags">${Object.entries(M.LANDS).map(([q, v]) => `<button data-a="see" data-v="${q}" aria-pressed="${q === k}">${v.name}</button>`).join('')}</div><p>${x.line}<br><span class="good-t">${x.good}</span><br><span class="red-t">${x.bad}</span></p><p class="small soft">You choose the country. It gives you a province. Strengths and weaknesses are not switched on in this test.</p><div class="row"><button class="gold" data-a="land">Start in ${x.name}</button></div>`, {
    see: (v) => choose(v), land: () => { s = fresh(k); close(); begin(); sheet(`<h2>${s.prov}, ${x.name}</h2><p>You have been sent to ${s.prov}. It has six cities, and none of them knows your name. You start in ${M.CITIES[0][0]}.</p><div class="row"><button class="gold" data-a="ok">Get off the bus</button></div>`); },
  }, 'land');
}
const buildable = (i) => sheet(`<h2>Empty lot</h2><p class="soft">This city keeps its shape. You choose what the lot becomes.</p><div class="opts">${SELL.map((k) => `<button data-a="b" data-v="${k}" ${s.cash < cost(k) ? 'disabled' : ''}>${img(k)}<span><b>${M.KINDS[k][0]}</b>${SAYS[k]} ${usd(pay({ k, l: 1 }))} a week.</span><em>${usd(cost(k))}</em></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not now</button></div>`, { b: (k) => { s.cash -= cost(k); Object.assign(plots()[i], { k, l: 1, due: 0 }); gain(14); sync(); G.bump(i); close(); say(`${M.KINDS[k][0]} open. It pays from next week.`); } });
function mine(i) {
  const q = plots()[i], next = q.l < TOP, up = next ? cost(q.k, q.l + 1) : 0, name = M.KINDS[q.k][0];
  sheet(`<h2>${name}, level ${q.l}</h2><p>${usd(pay(q))} a week.${q.due ? ` ${usd(q.due)} is waiting in the till.` : ''}</p>${next ? `<div class="opts"><button data-a="up" ${s.cash < up ? 'disabled' : ''}>${img(q.k, q.l + 1)}<span><b>Upgrade to level ${q.l + 1}</b>${usd(pay({ ...q, l: q.l + 1 }))} a week, and the building grows.</span><em>${usd(up)}</em></button></div>` : '<p class="soft">It is as big as it gets.</p>'}<div class="row">${q.due ? '<button class="gold" data-a="due">Collect</button>' : ''}<button class="pale" data-a="x">Leave</button></div>`, { up: () => { s.cash -= up; q.l++; gain(12); sync(); G.bump(i); close(); say(`${name} is now level ${q.l}.`); }, due: () => { collect(i); close(); } });
}
function collect(i) { const q = plots()[i]; if (!q.due) return; s.cash += q.due; say(`${usd(q.due)} collected.`); q.due = 0; sync(); G.bump(i); save(); hud(); label(); }
function gain(n) { if (s.city !== s.now || s.own[s.city]) return save(); s.inf = Math.min(FULL, s.inf + n); save(); }
function hq() {
  const name = M.CITIES[s.city][0], o = s.own[s.city], has = new Set(plots().map((q) => TRADE_OF[q.k]).filter(Boolean));
  if (o) return sheet(`<h2>${name} is yours</h2><p>You run ${M.TRADE[o][0].toLowerCase()} here. The city pays ${usd(15000)} a week for the privilege.</p><div class="row"><button class="gold" data-a="map">See the province</button><button class="pale" data-a="x">Leave</button></div>`, { map: () => { close(); go('land'); } });
  if (s.inf < FULL) return sheet(`<h2>Your headquarters</h2><p>You have ${s.inf} of ${FULL} influence in ${name}. Build and upgrade here until the city answers to you.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>`);
  const line = { drugs: 'Grow houses pay half again, in every city.', land: 'Everything you build costs 20% less.', rackets: 'Chop shops pay half again, in every city.', firms: 'Food trucks and stores pay half again, in every city.' };
  sheet(`<h2>What do you run in ${name}?</h2><p class="soft">The whole city works for one trade. You need a foothold in it first.</p><div class="opts">${Object.entries(M.TRADE).map(([k, x]) => `<button data-a="t" data-v="${k}" ${has.has(k) ? '' : 'disabled'}>${img(x[2], 2)}<span><b>${x[0]}</b>${has.has(k) ? line[k] : `Build a ${M.KINDS[x[2]][0].toLowerCase()} here first.`}</span></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not yet</button></div>`, { t: (k) => { close(); take(k); } });
}
function take(k) {
  const name = M.CITIES[s.city][0]; s.own[s.city] = k; s.inf = 0; s.now = s.own.indexOf(null); save(); go('land');
  if (s.now < 0) return crown(); const next = M.CITIES[s.now][0];
  sheet(`<h2>${name} belongs to you</h2><p>${M.TRADE[k][0]} there answers to you now, and it goes on working while you are away. ${next} is next.</p><div class="row"><button class="gold" data-a="go">Go to ${next}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(s.now); } });
}
function crown() { s.boss = true; s.now = -1; for (const i of [0, 1, 2, 3, 4, 5]) s.towns[i] ||= plan(i); s.towns[0].forEach((q) => { if (q.k === 'hq') q.k = 'palace'; }); save(); draw(); sheet(`<h2>You run ${M.LANDS[s.land].name}</h2><p>All six cities of ${s.prov} are yours, and so is the country. Your old headquarters in ${M.CITIES[0][0]} is Government House. From now on you can redesign your home province.</p><div class="row"><button class="gold" data-a="go">Design ${M.CITIES[0][0]}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(0); startDesign(); } }); }
function redo(i) {
  const q = plots()[i]; if (!M.LOOKS[q.k] && q.k !== 'lot') return say(`Drag ${M.KINDS[q.k][0]} to move it.`);
  pick = i; sheet(`<h2>What stands here?</h2><div class="opts looks">${Object.entries(M.LOOKS).map(([k, n]) => `<button data-a="l" data-v="${k}">${img(k)}${n}</button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Leave it</button></div>`, { l: (k) => { q.k = k; q.l = 1; sync(); G.bump(i); save(); close(); } });
}

// ---- rooms
function enter(k) {
  if (k === 'hq') return hq();
  if (k === 'palace') return sheet('<h2>Government House</h2><p>In the full game, this is where the war room, the laws and the other countries would be.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>');
  if (!demo) { demo = Sg.begin(L.newLife(5, { name: 'You', ...s.who })); Sg.answerScene(demo, 0); demo.roll ||= 4; } demo.who = { name: 'You', ...s.who };
  const e = $('#room2'); e.hidden = false; e.innerHTML = `<header><h2>${M.KINDS[k][0]}</h2><button id="leave">Back outside</button></header><div class="apt"></div>`;
  const box = e.querySelector('.apt'), o = { look: {}, sky: '#1c2f3a' }; box.innerHTML = k === 'home' ? room(demo, box, { ...o, sky: 'night' }) : interior(demo, box, M.KINDS[k][1], o);
  e.onclick = (ev) => { const b = ev.target.closest('.apt-spot'); if (ev.target.closest('#leave') || /street|front door/i.test(b?.querySelector('b')?.textContent || '')) { e.hidden = true; e.innerHTML = ''; } else if (b) say(`In the full game, this opens ${(b.querySelector('b')?.textContent || 'this').toLowerCase()}.`); }; $('#leave').focus();
}

// ---- walking
const road = (x, y) => x >= 0 && y >= 0 && x < M.N && y < M.N && (x % 5 === 0 || y % 5 === 0);
function walk(tx, ty, then, fast) {
  const from = [Math.floor(me.x), Math.floor(me.y)], to = [Math.floor(tx), Math.floor(ty)], key = (a) => a[0] + a[1] * 16, prev = new Map([[key(from), null]]), q = [from];
  while (q.length) { const a = q.shift(); if (a[0] === to[0] && a[1] === to[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = [a[0] + dx, a[1] + dy]; if (road(...b) && !prev.has(key(b))) { prev.set(key(b), a); q.push(b); } } }
  const path = [[tx, ty]]; let a = prev.get(key(to)); while (a) { path.unshift([a[0] + .5, a[1] + .5]); a = prev.get(key(a)); } if (path.length > 1) path.shift(); if (path.length > 1 && Math.abs(path.at(-1)[0] - path.at(-2)[0]) && Math.abs(path.at(-1)[1] - path.at(-2)[1])) path.splice(-1, 0, [to[0] % 5 ? tx : to[0] + .5, to[1] % 5 ? ty : to[1] + .5]);
  let far = 0, o = me; for (const [x, y] of path) { far += Math.hypot(x - o.x, y - o.y); o = { x, y }; } me.path = path; me.then = then; me.drive = far > 7; me.v = me.drive ? Math.max(8, far / (fast ? 1.6 : 2.4)) : 3.6; follow = true; glide = null; me.car.visible = me.drive; me.g.visible = !me.drive;
}
/** Go to a building and in through its door. */
function visitPlot(i, fast) {
  const q = plots()[i], d = M.doorOf(i), name = M.KINDS[q.k]?.[0] || M.LOOKS[q.k]; if (design) return redo(i);
  if (q.due && !fast) return collect(i); if (M.LOOKS[q.k] || !d) return say(q.k === 'park' ? 'A park. Nobody asks questions in it.' : `${name}. Nothing for you here.`);
  pick = i; walk(...d, () => { pick = null; label(); q.k === 'lot' ? buildable(i) : owned(q) ? mine(i) : enter(q.k); }, fast); label();
}
const find = (k) => plots().findIndex((q) => q.k === k);
/** One tap: straight into your apartment, from anywhere. */
function home() { const back = s.boss ? 0 : s.city; if (mode === 'land' || s.city !== back) visit(back); const i = find('home'), d = M.doorOf(i); me.path = []; me.then = null; [me.x, me.y] = d; me.car.visible = false; me.g.visible = true; look(me.x, me.y - 1, 20); enter('home'); }
function places() {
  const list = plots().map((q, i) => ({ q, i })).filter(({ q }) => !M.LOOKS[q.k]), rank = ({ q }) => (q.due ? 0 : q.k === 'home' ? 1 : q.k === 'hq' || q.k === 'palace' ? 2 : q.k === 'casino' ? 3 : owned(q) ? 5 : q.k === 'lot' ? 6 : 4); list.sort((a, b) => rank(a) - rank(b));
  sheet(`<h2>Where to?</h2><div class="opts spots">${list.map(({ q, i }) => `<button data-a="go" data-v="${i}">${img(q.k, q.l)}${M.KINDS[q.k][0]}<small>${q.due ? usd(q.due) + ' waiting' : owned(q) ? 'Level ' + q.l : q.k === 'lot' ? 'Build here' : q.k === 'hq' && !s.own[s.city] && s.inf >= FULL ? 'Take the city' : ''}</small></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Close</button></div>`, { go: (i) => { close(); if (plots()[i].due) collect(+i); visitPlot(+i, true); } });
}
function assets() {
  const rows = Object.entries(s.towns).flatMap(([c, t]) => t.map((q, i) => ({ q, i, c: +c })).filter(({ q }) => owned(q)));
  sheet(`<h2>What you own</h2><p>${usd(weekly())} a week, from ${rows.length} ${rows.length === 1 ? 'business' : 'businesses'} and ${taken()} ${taken() === 1 ? 'city' : 'cities'}.</p>${rows.length ? `<div class="opts">${rows.map(({ q, i, c }) => `<button data-a="go" data-v="${c},${i}">${img(q.k, q.l)}<span><b>${M.KINDS[q.k][0]}, level ${q.l}</b>${M.CITIES[c][0]}</span><em>${usd(pay(q))}</em></button>`).join('')}</div>` : '<p class="soft">Nothing yet. Empty lots are marked with a plus on the map.</p>'}<div class="row"><button class="pale" data-a="x">Close</button></div>`, { go: (v) => { const [c, i] = v.split(',').map(Number); close(); if (c !== s.city || mode === 'land') visit(c); visitPlot(i, true); } });
}
function step(o, dt, v) { let left = v * dt; while (left > 0 && o.path.length) { const [x, y] = o.path[0], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > .01) o.face = Math.atan2(-dy, dx); if (d <= left) { o.x = x; o.y = y; o.path.shift(); left -= d; } else { o.x += dx / d * left; o.y += dy / d * left; left = 0; } } }
const HATS = ['#23282c', '#4a3524', '#5a1c1a', '#55585a', null, null];
function crowd() {
  G.clearMovers(); const r = M.rng(s.city + 40), R4 = [0, 5, 10, 15], any = (a) => a[Math.floor(r() * a.length)];
  folk = Array.from({ length: 21 }, (_, i) => { const drive = i < 7, axis = r() < .5, side = r() < .5, q = R4[Math.floor(r() * 4)] + (drive ? (side === axis ? .3 : .7) : r() < .5 ? .06 : .94), p = r() * 15 + .5, w = randomLook(); return { x: axis ? q : p, y: axis ? p : q, axis, v: drive ? 1.8 + r() : .45 + r() * .35, side, drive, g: G.mover(drive ? { car: ['#1f6a80', '#c9b98a', '#7a1420', '#3a4a52', '#5a3a28', '#23282c', '#2f6a50'][i] } : { look: { skin: w.skin, top: w.top, hair: w.hairColor, hat: any(HATS) }, size: 1.1 }) }; });
  me.g = G.mover({ look: { skin: s.who.skin, top: '#a3131f', hair: s.who.hairColor, hat: '#f0e4cc', ribbon: '#a3131f' }, size: 1.75 }); me.car = G.mover({ car: '#c2202c', size: 1.15 }); me.car.visible = false;
}

// ---- views
const wide = () => view.clientWidth >= 700, CLOSE = 12, FAR = () => (wide() ? 40 : 52);
const look = (x, y, d) => { glide = { x, y, d }; follow = false; };
function sync() { G.setPlots(plots(), { name: CASINO[s.city], tint: M.TRADE[s.own[s.city]]?.[1] || '#e0ae55' }); }
function load() { G.loadCity(s.land, s.city); sync(); }
const landview = () => { G.loadIsle(s); const q = M.SEATS[Math.max(0, s.now)]; if (wide()) { E.x = 7.7; E.z = 5.8; E.d = want = 40; } else { E.x = q[0] * .3 + 5.4; E.z = q[1] * .3 + 4.4; E.d = want = 60; } };
function go(m) { mode = m; design = false; pick = null; me.path = []; me.then = null; glide = null; if (m === 'land') landview(); else { load(); if (!me.g?.parent) crowd(); me.car.visible = false; me.g.visible = true; E.x = me.x - 2.200; E.z = me.y - 4; E.d = 44; want = wide() ? 27 : 31; } draw(); }
function visit(i) { s.city = i; plots(); me.x = 10.5; me.y = 15.5; me.path = []; load(); crowd(); go('city'); save(); if (!s.own[i]) say(`${M.CITIES[i][0]}. Tap a building to go there.`); }
function clamp() { const land = mode === 'land', b = land ? [1, 15, 1, 10] : [-1, 17, -1, 19]; E.x = Math.max(b[0], Math.min(b[1], E.x)); E.z = Math.max(b[2], Math.min(b[3], E.z)); want = Math.max(land ? 20 : CLOSE, Math.min(land ? 62 : FAR(), want)); }
function zoom(k, px, py) { if (px === undefined) { want *= k; return clamp(); } const a = G.toGround(px, py); want = E.d * k; clamp(); E.d = want; G.aim(); const b = G.toGround(px, py); E.x += a[0] - b[0]; E.z += a[1] - b[1]; clamp(); follow = false; glide = null; }

/** The one thing worth doing now, and a button that does it. */
function advice() {
  const t = plots(), lot = t.findIndex((q) => q.k === 'lot'), due = t.some((q) => q.due), up = t.findIndex((q) => owned(q) && q.l < TOP && cost(q.k, q.l + 1) <= s.cash), cheap = SELL.some((k) => cost(k) <= s.cash);
  if (s.boss) return ['Your country. Rearrange it.', 'Design', startDesign]; if (due) return ['Money is waiting for you.', 'Collect', all];
  if (s.own[s.city]) return [`${M.CITIES[s.city][0]} is yours. ${M.CITIES[s.now][0]} is next.`, 'Go', () => visit(s.now)]; if (s.inf >= FULL) return ['The city is ready to fall.', 'Take it', () => visitPlot(find('hq'), true)];
  if (lot >= 0 && cheap) return ['Build on an empty lot.', 'Show me', () => visitPlot(lot, true)]; if (up >= 0) return ['Upgrade a business to gain influence.', 'Show me', () => visitPlot(up, true)]; return ['Short of cash. Let a week go by.', 'Next week', week];
}
const all = () => { const t = plots(), sum = t.reduce((n, q) => n + (q.due || 0), 0); if (!sum) return; t.forEach((q, i) => { if (q.due) { q.due = 0; G.bump(i); } }); s.cash += sum; save(); draw(); say(`${usd(sum)} collected.`); };
const startDesign = () => { if (mode === 'land') visit(s.city); design = true; me.path = []; draw(); say('Drag a building to swap it. Tap one to change it.'); };
let shown = 0;
function hud() {
  const name = M.CITIES[s.city][0], o = s.own[s.city], land = mode === 'land', a = design ? null : land ? null : advice();
  $('#hud').innerHTML = `<button class="me" data-a="me" aria-label="You">${face(s.who, {})}</button><div class="plate">${land ? `<p><b>${s.prov}</b><span>${taken()} of 6</span></p><i style="--p:${taken() / 6 * 100}%"></i>` : `<p><b>${name}</b><span>${o ? { drugs: 'Drugs', land: 'Property', rackets: 'Rackets', firms: 'Business' }[o] : `${s.inf}% yours`}</span></p><i style="--p:${o ? 100 : s.inf}%"></i>`}</div><div class="purse"><b class="num">${usd(shown || s.cash)}</b><span class="num">+${usd(weekly())} a week</span></div>${a ? `<button class="next" data-a="next"><span>${a[0]}</span><em>${a[1]}</em></button>` : ''}`;
  $('#side').innerHTML = `${s.boss && !design && !land ? `<button data-a="design" aria-label="Design your city">${icon('pen')}</button>` : ''}<button class="zoom" data-a="in" aria-label="Zoom in">${icon('plus')}</button><button class="zoom" data-a="out" aria-label="Zoom out">${icon('minus')}</button>${land || design ? '' : `<button data-a="find" aria-label="Find me">${icon('aim')}</button>`}`;
  const d = $('#dock'); d.hidden = false; d.className = design ? 'plain' : ''; d.innerHTML = design ? '<span>Drag to swap. Tap to change.</span><button data-a="done">Done</button>' : [['home', 'home', 'Home'], ['places', 'list', 'Places'], ['week', 'moon', 'Next week'], ['assets', 'bag', 'Assets'], land ? ['city', 'hq', 'City'] : ['land', 'map', 'Province']].map(([k, i, n]) => `<button data-a="${k}" ${k === 'week' ? 'class="turn"' : ''}>${icon(i)}${n}</button>`).join('');
}
function you() {
  sheet(`<h2>You, week ${s.week}</h2><p>${s.boss ? `You run ${M.LANDS[s.land].name}.` : `${s.prov}, ${M.LANDS[s.land].name}. ${taken()} of 6 cities are yours.`}</p><p class="soft small">Shortcuts for testing. They would not be in the game.</p><div class="row"><button data-a="cash">Add ${usd(1e6)}</button>${s.boss ? '' : `<button data-a="fill">Fill my influence</button><button data-a="boss">Run the country now</button>`}</div><div class="row"><button class="red" data-a="new">Start again in a new country</button><button class="pale" data-a="x">Close</button></div>`, {
    cash: () => { s.cash += 1e6; save(); close(); }, fill: () => { if (s.city !== s.now) { close(); return say('Go to the city you are working on first.'); } s.inf = FULL; save(); close(); },
    boss: () => { const k = Object.keys(M.TRADE); s.own = s.own.map((o, i) => o || k[i % 4]); close(); go('land'); crown(); }, new: () => { close(); choose(); } });
}
const DO = { in: () => zoom(.75), out: () => zoom(1.33), home, places: () => { if (mode === 'land') go('city'); places(); }, week: () => week(), assets, land: () => go('land'), city: () => go('city'), design: startDesign, done: () => { design = false; draw(); }, me: you, next: () => advice()[2](), find: () => { look(me.x, me.y - .5, 18); } };
for (const id of ['#hud', '#side', '#dock']) $(id).onclick = (e) => DO[e.target.closest('button')?.dataset.a]?.(); $('#shade').onclick = () => close();
function week() { let away = 0, here = 0; for (const [i, t] of Object.entries(s.towns)) t.forEach((q) => { if (!owned(q)) return; if (+i === s.city) { q.due = (q.due || 0) + pay(q); here += pay(q); } else away += pay(q); }); away += taken() * 15000; s.cash += away; s.week++; save(); draw(); say(away ? `Week ${s.week}. Your other cities sent ${usd(away)}.` : here ? `Week ${s.week}. Tap the money to collect it.` : `Week ${s.week}. Build something and it will pay you.`); }
/** Pins are real buttons, so a keyboard can reach every place on the map. */
function label() {
  tag = []; if (mode === 'land') M.SEATS.forEach((q, i) => { const o = s.own[i]; tag.push([q[0], 1.1 + M.CITIES[i][1] * .8, q[1], `<span>${M.CITIES[i][0]}<small>${o ? M.TRADE[o][0] : i === s.now ? 'Working on it' : 'Not yours yet'}</small></span>`, `city full ${o ? 'mine' : i === s.now ? 'now' : ''}`, () => town(i)]); });
  else plots().forEach((q, i) => { if (M.LOOKS[q.k]) return; const p = M.plotAt(i), l = owned(q), y = G.topOf(i) + .25; if (design && q.k === 'lot') return; if (q.due) return tag.push([p.x + 1, y, p.y + 1, `${icon('cash')}${usd(q.due)}`, 'cash', () => collect(i), usd(q.due) + ' to collect']); tag.push([p.x + 1, y, p.y + 1, `<i>${icon(q.k)}</i><span>${l ? `${M.KINDS[q.k][0]} ${q.l}` : M.KINDS[q.k][0]}</span>`, `${l ? 'mine' : q.k === 'lot' ? 'lot' : ''} ${pick === i ? 'full' : ''}`, () => visitPlot(i), M.KINDS[q.k][0], q.k !== 'lot']); });
  $('#tags').replaceChildren(...tag.map((t) => { const b = document.createElement('button'); b.className = `tag ${t[4]}`; b.innerHTML = t[3]; if (t[6]) b.setAttribute('aria-label', t[6]); b.onclick = t[5]; t.e = b; return b; }));
}
const draw = () => { if (s && !s.trial) { if (mode === 'city') sync(); else G.loadIsle(s); hud(); label(); } };
function town(i) { if (s.own[i] || i === s.now) return visit(i); say(`${M.CITIES[i][0]} comes later. Finish ${M.CITIES[s.now][0]} first.`); }

let last = performance.now(); const spot = {};
function frame(t) {
  requestAnimationFrame(frame); if (!s || document.hidden) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (!$('#room2').hidden) return; const ease = (k) => 1 - Math.exp(-dt * k);
  if (mode === 'city' && me.g) {
    const moving = me.path.length > 0; if (moving) { step(me, dt, me.v); if (follow) { E.x += (me.x - .4 - E.x) * ease(6); E.z += (me.y - .4 - E.z) * ease(6); } if (!me.path.length) { me.drive = me.car.visible = false; me.g.visible = true; const f = me.then; me.then = null; f?.(); } }
    const pose = (g, w, gait) => { g.position.x = w.x; g.position.z = w.y; let d = (w.face || 0) - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * ease(12); if (g.legs) { const a = gait ? Math.sin(t / 1000 * gait) * .6 : 0; g.legs[0].rotation.z = a; g.legs[1].rotation.z = -a; g.position.y = gait ? Math.abs(Math.cos(t / 1000 * gait)) * .018 : 0; } };
    pose(me.g, me, moving ? 13 : 0); pose(me.car, me, 0); if (!moving && !me.spun) me.face = -.8;
    for (const w of folk) { w.g.visible = !design; const k = w.axis ? 'y' : 'x'; w[k] += (w.side ? 1 : -1) * w.v * dt; const far = w.drive ? [-6, 22] : [.1, 15.9]; if (w[k] > far[1] || w[k] < far[0]) { if (w.drive && (w[k === 'y' ? 'x' : 'y'] | 0) % 15) w[k] = w.side ? far[0] : far[1]; else { w[k] = Math.max(.3, Math.min(15.7, w[k])); w.side = !w.side; } } w.face = w.axis ? (w.side ? -Math.PI / 2 : Math.PI / 2) : w.side ? 0 : Math.PI; if (w.drive) { const lane = w.axis === w.side ? .3 : .7, o = w.axis ? 'x' : 'y'; w[o] += (Math.floor(w[o]) + lane - w[o]) * ease(4); } pose(w.g, w, w.drive ? 0 : 7 + w.v * 6); }
    if (design) me.g.visible = false; else if (!me.drive) me.g.visible = true;
  }
  if (glide) { E.x += (glide.x - E.x) * ease(6); E.z += (glide.y - E.z) * ease(6); want = glide.d; if (Math.hypot(glide.x - E.x, glide.y - E.z) < .05) glide = null; } E.d += (want - E.d) * ease(5);
  if (!s.trial && shown !== s.cash) { shown = Math.abs(s.cash - shown) < 60 ? s.cash : shown + (s.cash - shown) * ease(9); const b = $('.purse b'); if (b) b.textContent = usd(shown); }
  view.info = G.frame(t, mode, { me: design || s.trial ? null : me, pick, carry, over, at });
  const near = E.d < 19; for (const q of tag) { G.toScreen(q[0], q[1], q[2], spot); const off = spot.x < -40 || spot.y < 40 || spot.x > view.clientWidth + 40 || spot.y > view.clientHeight + 40; q.e.style.visibility = off ? 'hidden' : ''; if (!off) q.e.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px) translate(-50%,-100%)`; if (q[7]) q.e.classList.toggle('full', near || q[4].includes('full')); }
}

// ---- fingers
const pts = new Map(); let moved = 0, gap = 0, grab = null, hold = null;
view.onpointerdown = (e) => { if (!s || s.trial) return; try { view.setPointerCapture(e.pointerId); } catch { /* it already lifted */ } pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 1) { moved = 0; hold = G.toGround(e.offsetX, e.offsetY); if (design && mode === 'city') grab = G.hit(e.offsetX, e.offsetY); } else { moved = 99; carry = over = at = grab = null; } gap = 0; };
view.onpointermove = (e) => {
  const o = pts.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY]; moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]); pts.set(e.pointerId, n);
  if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = g; hold = null; return; } if (moved < 8) return;
  if (grab !== null && design) { carry = grab; at = G.toGround(...n); over = drop(at); return; }
  follow = false; glide = null; if (!hold) hold = G.toGround(...n); const g = G.toGround(...n); E.x += hold[0] - g[0]; E.z += hold[1] - g[1]; clamp(); G.aim();
};
const drop = ([x, y]) => { for (let i = 0; i < 36; i++) { const p = M.plotAt(i); if (x >= p.x && y >= p.y && x < p.x + 2 && y < p.y + 2) return i; } return null; };
const needs = (q) => !M.LOOKS[q.k]; // anything you walk into has to face a road
view.onpointerup = view.onpointercancel = (e) => {
  if (!pts.delete(e.pointerId)) return; gap = 0; const [px, py] = [e.offsetX, e.offsetY], gone = e.type === 'pointercancel'; hold = null;
  if (carry !== null) { const a = carry, b = over, T = plots(); carry = over = at = grab = null; if (gone || b === null || b === a) return; if ((needs(T[a]) && !M.doorOf(b)) || (needs(T[b]) && !M.doorOf(a))) return say('That one needs a door on a road.'); [T[a], T[b]] = [T[b], T[a]]; sync(); G.bump(b); save(); label(); return; }
  grab = null; if (moved >= 8 || pts.size || gone) return; const [x, y] = G.toGround(px, py);
  if (mode === 'land') { const i = M.SEATS.findIndex((_, k) => M.inside(k, x, y)); if (i >= 0) town(i); return; }
  const pin = tag.findIndex((q) => { const r = q.e.getBoundingClientRect(); return q.e.style.visibility !== 'hidden' && px > r.left - 5 && px < r.right + 5 && py > r.top - 5 && py < r.bottom + 5; }); if (pin >= 0 && !design) return tag[pin][5]();
  const i = G.hit(px, py); if (i !== null) return visitPlot(i); if (design) return; if (road(Math.floor(x), Math.floor(y))) walk(Math.floor(x) + .5, Math.floor(y) + .5);
};
view.onwheel = (e) => { e.preventDefault(); if (s && !s.trial) zoom(Math.exp(e.deltaY * .0013), e.offsetX, e.offsetY); };
const size = () => G.resize(view.clientWidth || 1, view.clientHeight || 1);
addEventListener('resize', size); addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !s) return; if (!$('#room2').hidden) $('#leave').click(); else if (!$('#sheet').hidden && !s.trial) close(); });

function begin() { demo = null; me = { x: 10.5, y: 15.5, path: [] }; shown = s.cash; load(); crowd(); save(); go('city'); }
try {
  G.start(view); size(); view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  await Promise.race([Promise.all(['700 62px "Barlow Condensed"', '400 58px Limelight'].map((f) => document.fonts.load(f).catch(() => 0))), new Promise((f) => setTimeout(f, 3500))]);
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
  if (s?.land in M.LANDS && Array.isArray(s?.own) && !s.trial) begin(); else choose();
  requestAnimationFrame((t) => { frame(t); $('#load').classList.add('off'); });
} catch (e) { console.error(e); $('#load span').textContent = 'This page needs 3D graphics, and this browser has them turned off.'; }
