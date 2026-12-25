// The map test: pick a country, walk a city from above, take cities one by one, then run the country and move things around.
import * as M from './city.js';
import { layout } from './layout.js';
import { ORIGIN, LORDS, WHAT, ENDS, REIGN } from './story.js';
import * as G from './scene.js';
import { portrait as face, randomLook } from '../ui/avatar.js';
import { interior } from '../ui/places.js';
import { room } from '../ui/room.js';
import * as L from '../engine/life.js';
import * as Sg from '../engine/saga.js';

const $ = (q) => document.querySelector(q), view = $('#view'), KEY = 'clean-money-map-2', FULL = 100, TOP = 3;
const usd = (n) => '$' + (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : Math.round(n).toLocaleString('en-US'));
const CASINO = ['LUCKY’S', 'MONARCH', 'PALISADE', 'BELVEDERE', 'AURELIA', 'THE TABLE'];
const FIXED = ['hq', 'casino', 'home', 'work', 'bank', 'gym', 'property', 'crime'], CORE = 13;
const TRADE_OF = { lab: 'drugs', duplex: 'land', chop: 'rackets', shop: 'firms', truck: 'firms' }, SELL = ['truck', 'shop', 'duplex', 'chop', 'lab'];
const SAYS = { truck: 'Cheap, and it never closes.', shop: 'Honest money from a corner everybody passes.', duplex: 'Rent, every week.', chop: 'Cars go in whole.', lab: 'Pays best. Keep the curtains shut.' };
const P = { home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6', casino: 'M12 3l8 9-8 9-8-9zM12 8.500v7M8.800 12h6.400', work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', bank: 'M4 19h16M5 15l5-5 3 3 6-7M15 6h4v4', gym: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12', property: 'M9 15a4 4 0 1 1 3-1.500L20 6M17 9l2.500 2.500M14.500 11.500l2 2', crime: 'M4 9c5 2 11 2 16 0 0 6-3 8-5 8-1.500 0-2-1.500-3-1.500S10.500 17 9 17c-2 0-5-2-5-8z', hq: 'M12 3.500l2.600 5.500 6 .8-4.400 4.100 1.100 6L12 17l-5.300 2.900 1.100-6L3.400 9.800l6-.8z', palace: 'M4 20h16M6 20v-8M10 20v-8M14 20v-8M18 20v-8M4 12h16M12 4a5 5 0 0 1 5 5v3H7V9a5 5 0 0 1 5-5z', truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3M17 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3', shop: 'M4 9l1.500-5h13L20 9M4 9h16M5.500 9v11h13V9M9.500 20v-6h5v6', duplex: 'M3 11l4.500-5L12 11l4.500-5L21 11M4.500 10v10h15V10M12 11v9', chop: 'M3 14l2-5h14l2 5v4H3zM6.500 14h.1M17.500 14h.1M5 18v2M19 18v2', lab: 'M12 21V9M12 13C7 13 5 10 5 6c5 0 7 3 7 7zM12 16c4 0 7-2 7-6-4 0-7 2-7 6z', lot: 'M12 5v14M5 12h14', cash: 'M3 7h18v10H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 12h.1M18 12h.1', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', list: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z', bag: 'M4 8h16v12H4zM8.500 8a3.500 3.500 0 0 1 7 0M9 13h6', aim: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14M12 2v4M12 18v4M2 12h4M18 12h4', pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' };
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
let s = null, mode = 'city', design = false, pick = null, me = { x: 8, y: 8, path: [] }, folk = [], E = G.eye, tag = [], demo = null, carry = null, over = null, at = null, follow = false, glide = null, want = 0;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private windows cannot keep it */ } };
/** Who gets which plot: the headquarters looks down on the town, the casino is in the middle, and your room is near the front. */
const plan = (city, land = s.land) => {
  const S = layout(land, city).sites, left = S.map((_, i) => i), out = S.map((_, i) => ({ k: '', l: 1, v: i })), by = { hq: (q) => q.x + q.z + Math.hypot(q.x - 8, q.z - 8) * .3, casino: (q) => Math.hypot(q.x - 8, q.z - 8), home: (q) => Math.hypot(q.x - 10.5, q.z - 11) };
  for (const k of FIXED) { left.sort((a, b) => (by[k] ? by[k](S[a]) - by[k](S[b]) : a - b)); out[left.shift()].k = k; } left.sort((a, b) => Math.hypot(S[a].x - 9, S[a].z - 9) - Math.hypot(S[b].x - 9, S[b].z - 9)); left.forEach((i, n) => { out[i].k = n < CORE - FIXED.length ? 'lot' : n % 2 ? 'park' : 'villa'; }); return out;
};
const here = () => layout(s.land, s.city), site = (i) => here().sites[i], fill = (t) => t.replaceAll('{prov}', s.prov).replaceAll('{lord}', LORDS[s.land][s.city]);
const fresh = (land) => ({ land, prov: M.LANDS[land].provinces[Math.floor(Math.random() * 3)], who: randomLook(), city: 0, now: 0, cash: 60000, week: 1, inf: 0, own: Array(6).fill(null), ends: [], towns: { 0: plan(0, land) }, boss: false });
const plots = () => s.towns[s.city] ||= plan(s.city), taken = () => s.own.filter(Boolean).length;
const owned = (q) => !!TRADE_OF[q.k];
const cost = (k, l = 1) => Math.round(M.KINDS[k][2] * (l === 1 ? 1 : l * 1.5) * (s.own.includes('land') ? .8 : 1));
const pay = (q) => M.KINDS[q.k][3] * 7 * q.l * (s.own.includes(TRADE_OF[q.k]) ? 1.5 : 1);
const weekly = () => Object.values(s.towns).flat().reduce((t, q) => t + (owned(q) ? pay(q) : 0), 0) + tribute();
const tribute = () => s.own.reduce((n, o, i) => n + (o ? (s.ends[i] === 'buried' ? 25000 : 15000) : 0), 0);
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
  const x = M.LANDS[k]; s = fresh(k); s.trial = true; mode = 'city'; design = false; load(); G.clearMovers(); folk = []; me.g = null; Object.assign(E, { x: 7, z: 7, d: 38, low: 17, yaw: -.12, y: 0 }); want = 38; drift = null; if (view.clientWidth < 700) { E.x += 3; E.z += 3; E.d = want = 46; } G.power(.12); $('#hud').innerHTML = $('#side').innerHTML = $('#dock').innerHTML = ''; $('#dock').hidden = true; tag = []; $('#tags').replaceChildren();
  sheet(`<h2>Where were you born?</h2><div class="flags">${Object.entries(M.LANDS).map(([q, v]) => `<button data-a="see" data-v="${q}" aria-pressed="${q === k}">${v.name}</button>`).join('')}</div><p>${x.line}</p><p class="small soft">${x.good}. ${x.bad}. These are not switched on in this test.</p><div class="row"><button class="gold" data-a="land">Begin</button></div>`, { see: (v) => choose(v), land: () => { s = fresh(k); s.trial = true; close(); tell(); } }, 'land');
}
// ---- the opening
let drift = null, beat = 0;
const spotOf = (k) => { const L = here(); if (k === 'mid') return [8, 8]; if (k === 'water') { let b = [8, 13], m = 1e9; for (let x = -2; x < 19; x++) for (let z = -2; z < 19; z++) { const d = L.wet(x, z), c = Math.abs(d + 1) * 3 + Math.hypot(x - 9, z - 9) * .3; if (c < m) { m = c; b = [x, z]; } } return b; } const i = plots().findIndex((q) => q.k === k), p = site(Math.max(0, i)); return [p.x, p.z]; };
function shoot([, k, d, low, yaw]) { const [x, z] = spotOf(k), w = wide() ? 1 : 1.25; Object.assign(E, { x, z, d: d * w, low, yaw, y: k === 'mid' ? 1.6 : .7 }); want = d * w; drift = { yaw: yaw > 0 ? -.012 : .012, d: -.22 }; }
function tell() {
  const o = ORIGIN[s.land]; beat = 0; G.power(.06); const e = $('#film'); e.hidden = false; const show = () => { const b = o.beats[beat]; shoot(b); e.innerHTML = `<p>${fill(b[0])}</p><div><button data-a="skip">Skip</button><button data-a="on">Continue</button></div>`; e.querySelector('[data-a=on]').focus({ preventScroll: true }); };
  const end = () => { e.hidden = true; e.innerHTML = ''; shoot(['', 'hq', 15, 16, 0]); sheet(`<h2>${LORDS[s.land][0]}</h2><p>${o.ask}</p><div class="opts plain"><button data-a="take"><span><b>Take the envelope</b>You will take the money first, and everything else later.</span><em>${usd(120000)}</em></button><button data-a="no"><span><b>Leave it on the desk</b>People hear that you said no. You start with less money and some respect.</span><em>${usd(60000)}</em></button></div>`, { take: () => open(120000, 0, 'took'), no: () => open(60000, 15, 'refused') }, 'land'); };
  e.onclick = (ev) => { if (ev.target.closest('[data-a=skip]') || beat >= o.beats.length - 1) return end(); beat++; show(); }; show();
}
function open(cash, inf, how) { s.cash = cash; s.inf = inf; s.start = how; delete s.trial; $('#sheet').hidden = $('#shade').hidden = true; begin(); sheet(`<h2>${how === 'took' ? 'You work for the enemy now' : 'You start with nothing of theirs'}</h2><p>${how === 'took' ? `${LORDS[s.land][0]} thinks you were bought.` : `${LORDS[s.land][0]} laughed, and then stopped.`} You have a room, ${usd(cash)}, and one city that belongs to somebody else. Six stand between you and the country.</p><p class="soft">Most of the windows here are dark. They come on as the city becomes yours.</p><div class="row"><button class="gold" data-a="ok">Go outside</button></div>`); }
const buildable = (i) => sheet(`<h2>Empty lot</h2><p class="soft">You choose what this becomes.</p><div class="opts">${SELL.map((k) => `<button data-a="b" data-v="${k}" ${s.cash < cost(k) ? 'disabled' : ''}>${img(k)}<span><b>${M.KINDS[k][0]}</b>${SAYS[k]} ${usd(pay({ k, l: 1 }))} a week.</span><em>${usd(cost(k))}</em></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not now</button></div>`, { b: (k) => { s.cash -= cost(k); Object.assign(plots()[i], { k, l: 1, due: 0 }); gain(14); sync(); G.bump(i); close(); say(`${M.KINDS[k][0]} open. It pays from next week.`); } });
function mine(i) {
  const q = plots()[i], next = q.l < TOP, up = next ? cost(q.k, q.l + 1) : 0, name = M.KINDS[q.k][0];
  sheet(`<h2>${name}, level ${q.l}</h2><p>${usd(pay(q))} a week.${q.due ? ` ${usd(q.due)} is waiting in the till.` : ''}</p>${next ? `<div class="opts"><button data-a="up" ${s.cash < up ? 'disabled' : ''}>${img(q.k, q.l + 1)}<span><b>Upgrade to level ${q.l + 1}</b>${usd(pay({ ...q, l: q.l + 1 }))} a week, and the building grows.</span><em>${usd(up)}</em></button></div>` : '<p class="soft">It is as big as it gets.</p>'}<div class="row">${q.due ? '<button class="gold" data-a="due">Collect</button>' : ''}<button class="pale" data-a="x">Leave</button></div>`, { up: () => { s.cash -= up; q.l++; gain(12); sync(); G.bump(i); close(); say(`${name} is now level ${q.l}.`); }, due: () => { collect(i); close(); } });
}
function collect(i) { const q = plots()[i]; if (!q.due) return; s.cash += q.due; say(`${usd(q.due)} collected.`); q.due = 0; sync(); G.bump(i); save(); hud(); label(); }
function gain(n) { if (s.city !== s.now || s.own[s.city]) return save(); s.inf = Math.min(FULL, s.inf + n); save(); }
function hq() {
  const name = M.CITIES[s.city][0], o = s.own[s.city], has = new Set(plots().map((q) => TRADE_OF[q.k]).filter(Boolean));
  if (o) return sheet(`<h2>${name} is yours</h2><p>You run ${M.TRADE[o][0].toLowerCase()} here. The city pays ${usd(s.ends[s.city] === 'buried' ? 25000 : 15000)} a week for the privilege.</p><div class="row"><button class="gold" data-a="map">See the province</button><button class="pale" data-a="x">Leave</button></div>`, { map: () => { close(); go('land'); } });
  if (s.inf < FULL) return sheet(`<h2>Your headquarters</h2><p>You have ${s.inf} of ${FULL} influence in ${name}. ${LORDS[s.land][s.city]} ${WHAT[s.city]}. Build and upgrade here until people come to you instead.</p><div class="row"><button class="pale" data-a="x">Leave</button></div>`);
  if (!s.ends[s.city]) return face2face();
  const line = { drugs: 'Grow houses pay half again, in every city.', land: 'Everything you build costs 20% less.', rackets: 'Chop shops pay half again, in every city.', firms: 'Food trucks and stores pay half again, in every city.' };
  sheet(`<h2>What do you run in ${name}?</h2><p class="soft">The whole city works for one trade. You need a foothold in it first.</p><div class="opts">${Object.entries(M.TRADE).map(([k, x]) => `<button data-a="t" data-v="${k}" ${has.has(k) ? '' : 'disabled'}>${img(x[2], 2)}<span><b>${x[0]}</b>${has.has(k) ? line[k] : `Build a ${M.KINDS[x[2]][0].toLowerCase()} here first.`}</span></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Not yet</button></div>`, { t: (k) => { close(); take(k); } });
}
/** The person who ran the city, and what you do about them. */
function face2face() {
  const n = LORDS[s.land][s.city], bribe = 40000 * (s.city + 1); sheet(`<h2>${n}</h2><p>${n} ${WHAT[s.city]}. Tonight the city stopped answering ${s.city ? 'them' : 'the phone'}. ${s.city ? 'They have come to see you alone.' : 'You have waited a long time for this meeting.'}</p><div class="opts plain">${ENDS.map((e) => `<button data-a="e" data-v="${e.k}" ${e.k === 'paid' && s.cash < bribe ? 'disabled' : ''}><span><b>${e.name}</b>${e.does}</span>${e.k === 'paid' ? `<em>${usd(bribe)}</em>` : ''}</button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Let them wait</button></div>`, { e: (k) => { if (k === 'paid') s.cash -= bribe; s.ends[s.city] = k; save(); sheet(`<h2>${M.CITIES[s.city][0]}</h2><p>${fill(ENDS.find((e) => e.k === k).after)}</p><div class="row"><button class="gold" data-a="go">Take the chair</button></div>`, { go: hq }); } });
}
function take(k) {
  const name = M.CITIES[s.city][0]; s.own[s.city] = k; s.inf = 0; s.now = s.own.indexOf(null); save(); go('land');
  if (s.now < 0) return crown(); const next = M.CITIES[s.now][0];
  sheet(`<h2>${name} belongs to you</h2><p>${M.TRADE[k][0]} there answers to you now, and it goes on working while you are away. ${next} is next.</p><div class="row"><button class="gold" data-a="go">Go to ${next}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(s.now); } });
}
function crown() { s.boss = true; s.now = -1; for (const i of [0, 1, 2, 3, 4, 5]) s.towns[i] ||= plan(i); s.towns[0].forEach((q) => { if (q.k === 'hq') q.k = 'palace'; }); save(); draw(); sheet(`<h2>You run ${M.LANDS[s.land].name}</h2><p>All six cities of ${s.prov} are yours, and so is the country. ${REIGN(s.ends)}</p><p class="soft">Your old headquarters in ${M.CITIES[0][0]} is Government House now. You can redesign your home province as you like.</p><div class="row"><button class="gold" data-a="go">Design ${M.CITIES[0][0]}</button><button class="pale" data-a="x">Look at the map</button></div>`, { go: () => { close(); visit(0); startDesign(); } }); }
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
function walk(tx, ty, then, fast) {
  const path = here().path([me.x, me.y], [tx, ty]); let far = 0, o = me; for (const [x, y] of path) { far += Math.hypot(x - o.x, y - o.y); o = { x, y }; } me.path = path; me.then = then; me.drive = far > 8; me.v = me.drive ? Math.max(6, far / (fast ? 1.8 : 2.6)) : 2.8; follow = true; glide = null; me.car.visible = me.drive; me.g.visible = !me.drive;
}
/** Go to a building and in through its door. */
function visitPlot(i, fast) {
  const q = plots()[i], d = site(i).door, name = M.KINDS[q.k]?.[0] || M.LOOKS[q.k]; if (design) return redo(i);
  if (q.due && !fast) return collect(i); if (M.LOOKS[q.k] ) return say(q.k === 'park' ? 'A park. Nobody asks questions in it.' : `${name}. Nothing for you here.`);
  pick = i; walk(...d, () => { pick = null; label(); q.k === 'lot' ? buildable(i) : owned(q) ? mine(i) : enter(q.k); }, fast); label();
}
const find = (k) => plots().findIndex((q) => q.k === k);
/** One tap: straight into your apartment, from anywhere. */
function home() { const back = s.boss ? 0 : s.city; if (mode === 'land' || s.city !== back) visit(back); const i = find('home'), d = site(i).door; me.path = []; me.then = null; [me.x, me.y] = d; me.car.visible = false; me.g.visible = true; look(me.x, me.y, 18); enter('home'); }
function places() {
  const list = plots().map((q, i) => ({ q, i })).filter(({ q }) => !M.LOOKS[q.k]), rank = ({ q }) => (q.due ? 0 : q.k === 'home' ? 1 : q.k === 'hq' || q.k === 'palace' ? 2 : q.k === 'casino' ? 3 : owned(q) ? 5 : q.k === 'lot' ? 6 : 4); list.sort((a, b) => rank(a) - rank(b));
  sheet(`<h2>Where to?</h2><div class="opts spots">${list.map(({ q, i }) => `<button data-a="go" data-v="${i}">${img(q.k, q.l)}${M.KINDS[q.k][0]}<small>${q.due ? usd(q.due) + ' waiting' : owned(q) ? 'Level ' + q.l : q.k === 'lot' ? 'Build here' : q.k === 'hq' && !s.own[s.city] && s.inf >= FULL ? 'Take the city' : ''}</small></button>`).join('')}</div><div class="row"><button class="pale" data-a="x">Close</button></div>`, { go: (i) => { close(); if (plots()[i].due) collect(+i); visitPlot(+i, true); } });
}
function assets() {
  const rows = Object.entries(s.towns).flatMap(([c, t]) => t.map((q, i) => ({ q, i, c: +c })).filter(({ q }) => owned(q)));
  sheet(`<h2>What you own</h2><p>${usd(weekly())} a week, from ${rows.length} ${rows.length === 1 ? 'business' : 'businesses'} and ${taken()} ${taken() === 1 ? 'city' : 'cities'}.</p>${rows.length ? `<div class="opts">${rows.map(({ q, i, c }) => `<button data-a="go" data-v="${c},${i}">${img(q.k, q.l)}<span><b>${M.KINDS[q.k][0]}, level ${q.l}</b>${M.CITIES[c][0]}</span><em>${usd(pay(q))}</em></button>`).join('')}</div>` : '<p class="soft">Nothing yet. Empty lots have a sign that says For Sale.</p>'}<div class="row"><button class="pale" data-a="x">Close</button></div>`, { go: (v) => { const [c, i] = v.split(',').map(Number); close(); if (c !== s.city || mode === 'land') visit(c); visitPlot(i, true); } });
}
function step(o, dt, v) { let left = v * dt; while (left > 0 && o.path.length) { const [x, y] = o.path[0], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > .01) o.face = Math.atan2(-dy, dx); if (d <= left) { o.x = x; o.y = y; o.path.shift(); left -= d; } else { o.x += dx / d * left; o.y += dy / d * left; left = 0; } } }
const COATS = ['#2a2d30', '#3a342e', '#4a4440', '#33393c', '#514a40'];
/** A few people and fewer cars, going about their evening along the roads. */
function crowd() {
  G.clearMovers(); const r = M.rng(s.city + 40), any = (a) => a[Math.floor(r() * a.length)], L = here(), lines = L.roads.map((l) => l.filter((p) => Math.hypot(p[0] - 8, p[1] - 8) < 12)).filter((l) => l.length > 12);
  folk = Array.from({ length: 11 }, (_, i) => { const drive = i < 3, line = any(lines), w = randomLook(), side = r() < .5 ? 1 : -1; return { line, u: r() * (line.length - 2), dir: side, off: drive ? .17 : .36 * (r() < .5 ? 1 : -1), v: drive ? 1.500 + r() * .5 : .38 + r() * .2, drive, x: 0, y: 0, g: G.mover(drive ? { car: ['#3c4448', '#5c5648', '#40302c'][i] } : { look: { skin: w.skin, top: any(COATS), hair: w.hairColor, hat: any(['#2a2624', null, null]) }, size: 1 }) }; });
  me.g = G.mover({ look: { skin: s.who.skin, top: '#1c1e21', hair: s.who.hairColor, hat: '#26221f', ribbon: '#7a2a28' }, size: 1.3 }); me.car = G.mover({ car: '#1d1f22', size: 1.1 }); me.car.visible = false;
}

// ---- views
const wide = () => view.clientWidth >= 700, CLOSE = 11, FAR = () => (wide() ? 38 : 48);
const look = (x, y, d) => { glide = { x, y, d }; follow = false; };
function sync() { G.power(s.trial ? .1 : s.own[s.city] ? 1 : .06 + s.inf / FULL * .6); G.setPlots(plots(), { name: CASINO[s.city], tint: M.TRADE[s.own[s.city]]?.[1] || '#7a2a28' }); }
function load() { G.loadCity(s.land, s.city); sync(); }
const landview = () => { Object.assign(E, { low: null, yaw: 0, y: 0 }); drift = null; G.loadIsle(s); const q = M.SEATS[Math.max(0, s.now)]; if (wide()) { E.x = 7.7; E.z = 5.8; E.d = want = 40; } else { E.x = q[0] * .3 + 5.4; E.z = q[1] * .3 + 4.4; E.d = want = 60; } };
function go(m) { mode = m; design = false; pick = null; me.path = []; me.then = null; glide = null; if (m === 'land') landview(); else { load(); if (!me.g?.parent) crowd(); me.car.visible = false; me.g.visible = true; Object.assign(E, { x: me.x * .6 + 3, z: me.y * .6 + 3, d: 40, low: null, yaw: 0, y: 0 }); drift = null; want = wide() ? 25 : 31; } draw(); }
function visit(i) { s.city = i; plots(); plots(); [me.x, me.y] = site(find('home')).door; me.path = []; load(); crowd(); go('city'); save(); if (!s.own[i]) say(`${M.CITIES[i][0]}. ${LORDS[s.land][i]} ${WHAT[i]}.`); }
function clamp() { const land = mode === 'land', b = land ? [1, 15, 1, 10] : [0, 17, 0, 17]; E.x = Math.max(b[0], Math.min(b[1], E.x)); E.z = Math.max(b[2], Math.min(b[3], E.z)); want = Math.max(land ? 20 : CLOSE, Math.min(land ? 62 : FAR(), want)); }
function zoom(k, px, py) { if (px === undefined) { want *= k; return clamp(); } const a = G.toGround(px, py); want = E.d * k; clamp(); E.d = want; G.aim(); const b = G.toGround(px, py); E.x += a[0] - b[0]; E.z += a[1] - b[1]; clamp(); follow = false; glide = null; }

/** The building the advice is about, which gets the only bright marker. */
const goalOf = () => { const t = plots(); if (s.boss || s.own[s.city]) return -1; if (s.inf >= FULL) return find('hq'); const lot = t.findIndex((q) => q.k === 'lot'); if (lot >= 0 && SELL.some((k) => cost(k) <= s.cash)) return lot; return t.findIndex((q) => owned(q) && q.l < TOP && cost(q.k, q.l + 1) <= s.cash); };
/** The one thing worth doing now, and a button that does it. */
function advice() {
  const t = plots(), lot = t.findIndex((q) => q.k === 'lot'), due = t.some((q) => q.due), up = t.findIndex((q) => owned(q) && q.l < TOP && cost(q.k, q.l + 1) <= s.cash), cheap = SELL.some((k) => cost(k) <= s.cash);
  if (s.boss) return ['Your country. Rearrange it.', 'Design', startDesign]; if (due) return ['Money is waiting for you.', 'Collect', all];
  if (s.own[s.city]) return [`${M.CITIES[s.city][0]} is yours. ${M.CITIES[s.now][0]} is next.`, 'Go', () => visit(s.now)]; if (s.inf >= FULL) return [`${LORDS[s.land][s.city]} is alone now.`, 'Finish it', () => visitPlot(find('hq'), true)];
  if (lot >= 0 && cheap) return ['Build on an empty lot.', 'Show me', () => visitPlot(lot, true)]; if (up >= 0) return ['Upgrade a business to gain influence.', 'Show me', () => visitPlot(up, true)]; return ['Short of cash. Let a week go by.', 'Next week', week];
}
const all = () => { const t = plots(), sum = t.reduce((n, q) => n + (q.due || 0), 0); if (!sum) return; t.forEach((q, i) => { if (q.due) { q.due = 0; G.bump(i); } }); s.cash += sum; save(); draw(); say(`${usd(sum)} collected.`); };
const startDesign = () => { if (mode === 'land') visit(s.city); design = true; me.path = []; draw(); say('Drag a building to swap it. Tap one to change it.'); };
let shown = 0;
function hud() {
  const name = M.CITIES[s.city][0], o = s.own[s.city], land = mode === 'land', a = design ? null : land ? null : advice();
  $('#hud').innerHTML = `<button class="me" data-a="me" aria-label="You">${face(s.who, {})}</button><div class="plate">${land ? `<p><b>${s.prov}</b><span>${taken()} of 6</span></p><i style="--p:${taken() / 6 * 100}%"></i>` : `<p><b>${name}</b><span>${o ? 'Yours' : `${s.inf}% yours`}</span></p><i style="--p:${o ? 100 : s.inf}%"></i>`}</div><div class="purse"><b class="num">${usd(shown || s.cash)}</b><span class="num">${weekly() ? '+' + usd(weekly()) + ' a week' : 'Week ' + s.week}</span></div>${a ? `<button class="next" data-a="next"><span>${a[0]}</span><em>${a[1]}</em></button>` : ''}`;
  $('#side').innerHTML = `${s.boss && !design && !land ? `<button data-a="design" aria-label="Design your city">${icon('pen')}</button>` : ''}<button class="zoom" data-a="in" aria-label="Zoom in">${icon('plus')}</button><button class="zoom" data-a="out" aria-label="Zoom out">${icon('minus')}</button>${land || design ? '' : `<button data-a="find" aria-label="Find me">${icon('aim')}</button>`}`;
  const d = $('#dock'); d.hidden = false; d.className = design ? 'plain' : ''; d.innerHTML = design ? '<span>Drag to swap. Tap to change.</span><button data-a="done">Done</button>' : [['home', 'home', 'Home'], ['places', 'list', 'Places'], ['assets', 'bag', 'Assets'], land ? ['city', 'hq', 'City'] : ['land', 'map', 'Province'], ['week', 'moon', 'Next week']].map(([k, i, n]) => `<button data-a="${k}" ${k === 'week' ? 'class="turn"' : ''}>${icon(i)}${n}</button>`).join('');
}
function you() {
  sheet(`<h2>You, week ${s.week}</h2><p>${s.start === 'took' ? `You took ${LORDS[s.land][0]}’s money.` : `You refused ${LORDS[s.land][0]}’s money.`} ${s.boss ? `You run ${M.LANDS[s.land].name}.` : `${s.prov}, ${M.LANDS[s.land].name}. ${taken()} of 6 cities are yours.`}</p><p class="soft small">Shortcuts for testing. They would not be in the game.</p><div class="row"><button data-a="cash">Add ${usd(1e6)}</button>${s.boss ? '' : `<button data-a="fill">Fill my influence</button><button data-a="boss">Run the country now</button>`}</div><div class="row"><button class="red" data-a="new">Start again somewhere else</button><button class="pale" data-a="x">Close</button></div>`, {
    cash: () => { s.cash += 1e6; save(); close(); }, fill: () => { if (s.city !== s.now) { close(); return say('Go to the city you are working on first.'); } s.inf = FULL; save(); close(); },
    boss: () => { const k = Object.keys(M.TRADE); s.own = s.own.map((o, i) => o || k[i % 4]); s.ends = s.own.map((_, i) => s.ends[i] || ENDS[i % 3].k); close(); go('land'); crown(); }, new: () => { close(); choose(); } });
}
const DO = { in: () => zoom(.75), out: () => zoom(1.33), home, places: () => { if (mode === 'land') go('city'); places(); }, week: () => week(), assets, land: () => go('land'), city: () => go('city'), design: startDesign, done: () => { design = false; draw(); }, me: you, next: () => advice()[2](), find: () => { look(me.x, me.y - .5, 18); } };
for (const id of ['#hud', '#side', '#dock']) $(id).onclick = (e) => DO[e.target.closest('button')?.dataset.a]?.(); $('#shade').onclick = () => close();
function week() { let away = 0, here = 0; for (const [i, t] of Object.entries(s.towns)) t.forEach((q) => { if (!owned(q)) return; if (+i === s.city) { q.due = (q.due || 0) + pay(q); here += pay(q); } else away += pay(q); }); away += tribute(); s.cash += away; s.week++; save(); draw(); say(away ? `Week ${s.week}. Your other cities sent ${usd(away)}.` : here ? `Week ${s.week}. Tap the money to collect it.` : `Week ${s.week}. Build something and it will pay you.`); }
/** Pins are real buttons, so a keyboard can reach every place on the map. */
function label() {
  const aimAt = mode === 'city' ? goalOf() : -1; tag = []; if (mode === 'land') M.SEATS.forEach((q, i) => { const o = s.own[i]; tag.push([q[0], 1.1 + M.CITIES[i][1] * .8, q[1], `<span>${M.CITIES[i][0]}<small>${o ? M.TRADE[o][0] : i === s.now ? LORDS[s.land][i] : ''}</small></span>`, `city full ${o ? 'mine' : i === s.now ? 'now' : ''}`, () => town(i)]); });
  else plots().forEach((q, i) => { if (M.LOOKS[q.k]) return; const p = site(i), l = owned(q), y = G.topOf(i) + .22, goal = !design && i === aimAt; if (design && q.k === 'lot') return; if (q.due) return tag.push([p.x, y, p.z, `${icon('cash')}${usd(q.due)}`, 'cash', () => collect(i), usd(q.due) + ' to collect']); tag.push([p.x, y, p.z, `<i>${icon(q.k)}</i><span>${l ? `${M.KINDS[q.k][0]} ${q.l}` : M.KINDS[q.k][0]}</span>`, `${goal ? 'aim' : l ? 'mine' : 'dim'} ${pick === i || goal || q.k === 'home' ? 'full' : ''}`, () => visitPlot(i), M.KINDS[q.k][0], true]); });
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
    for (const w of folk) { w.g.visible = !design; const L = w.line, i = Math.floor(w.u), a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || .1, f = w.u - i, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, o = w.drive ? w.off * w.dir : w.off; w.x = a[0] + (b[0] - a[0]) * f + nx * o; w.y = a[1] + (b[1] - a[1]) * f + ny * o; w.face = Math.atan2(-(b[1] - a[1]) * w.dir, (b[0] - a[0]) * w.dir); w.u += w.dir * w.v * dt / l; if (w.u < 0 || w.u >= L.length - 1.01) { w.dir *= -1; w.u = Math.max(0, Math.min(L.length - 1.02, w.u)); } pose(w.g, w, w.drive ? 0 : 7 + w.v * 6); }
    if (design) me.g.visible = false; else if (!me.drive) me.g.visible = true;
  }
  if (drift && !matchMedia('(prefers-reduced-motion:reduce)').matches) { E.yaw += drift.yaw * dt; want = Math.max(8, want + drift.d * dt); }
  if (glide) { E.x += (glide.x - E.x) * ease(6); E.z += (glide.y - E.z) * ease(6); want = glide.d; if (Math.hypot(glide.x - E.x, glide.y - E.z) < .05) glide = null; } E.d += (want - E.d) * ease(5);
  if (!s.trial && shown !== s.cash) { shown = Math.abs(s.cash - shown) < 60 ? s.cash : shown + (s.cash - shown) * ease(9); const b = $('.purse b'); if (b) b.textContent = usd(shown); }
  view.info = G.frame(t, mode, { me: design || s.trial ? null : me, pick, carry, over, at });
  const near = E.d < 21; for (const q of tag) { G.toScreen(q[0], q[1], q[2], spot); const off = spot.x < -40 || spot.y < 40 || spot.x > view.clientWidth + 40 || spot.y > view.clientHeight + 40; q.e.style.visibility = off ? 'hidden' : ''; if (!off) q.e.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px) translate(-50%,-100%)`; if (q[7]) { q.e.classList.toggle('full', near || q[4].includes('full')); q.e.classList.toggle('near', near); }; }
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
const drop = ([x, y]) => { let k = null, m = 2.2; here().sites.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - y); if (d < m) { m = d; k = i; } }); return k; };
view.onpointerup = view.onpointercancel = (e) => {
  if (!pts.delete(e.pointerId)) return; gap = 0; const [px, py] = [e.offsetX, e.offsetY], gone = e.type === 'pointercancel'; hold = null;
  if (carry !== null) { const a = carry, b = over, T = plots(); carry = over = at = grab = null; if (gone || b === null || b === a) return; [T[a], T[b]] = [T[b], T[a]]; sync(); G.bump(b); save(); label(); return; }
  grab = null; if (moved >= 8 || pts.size || gone) return; const [x, y] = G.toGround(px, py);
  if (mode === 'land') { const i = M.SEATS.findIndex((_, k) => M.inside(k, x, y)); if (i >= 0) town(i); return; }
  const pin = tag.findIndex((q) => { const r = q.e.getBoundingClientRect(); return q.e.style.visibility !== 'hidden' && px > r.left - 5 && px < r.right + 5 && py > r.top - 5 && py < r.bottom + 5; }); if (pin >= 0 && !design) return tag[pin][5]();
  const i = G.hit(px, py); if (i !== null) return visitPlot(i); if (design) return; const [k, m] = here().nearest(x, y); if (m < 1.2) walk(...here().nodes[k]);
};
view.onwheel = (e) => { e.preventDefault(); if (s && !s.trial) zoom(Math.exp(e.deltaY * .0013), e.offsetX, e.offsetY); };
const size = () => G.resize(view.clientWidth || 1, view.clientHeight || 1);
addEventListener('resize', size); addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !s) return; if (!$('#room2').hidden) $('#leave').click(); else if (!$('#sheet').hidden && !s.trial) close(); });

function begin() { demo = null; const d = layout(s.land, s.city).sites[plots().findIndex((q) => q.k === 'home')].door; me = { x: d[0], y: d[1], path: [] }; shown = s.cash; load(); crowd(); save(); go('city'); }
try {
  G.start(view); size(); view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  await Promise.race([Promise.all(['700 62px "Barlow Condensed"', '400 58px Limelight'].map((f) => document.fonts.load(f).catch(() => 0))), new Promise((f) => setTimeout(f, 3500))]);
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
  if (s?.land in M.LANDS && Array.isArray(s?.own) && !s.trial) begin(); else choose();
  requestAnimationFrame((t) => { frame(t); $('#load').classList.add('off'); });
} catch (e) { console.error(e); $('#load span').textContent = 'This page needs 3D graphics, and this browser has them turned off.'; }
