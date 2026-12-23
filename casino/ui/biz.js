// Running a company: the scene, the sliders with a live forecast, the upgrades and the books.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as Z from '../engine/biz.js';
import { avatar } from './avatar.js';
import { many, rect, who } from './trade.js';
import { WASH, WASH_FEE, washCap } from '../engine/racket.js';

const { usd } = L, pct = (x) => Math.round(x * 100) + '%';
const path = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, disc = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, W = '#e9b56c', G = '#22323a';
const panes = (x, y, c, r, dx, dy, w, h) => many(c * r, (i) => rect(x + (i % c) * dx, y + Math.floor(i / c) * dy, w, h, (i * 7 + c) % 4 ? W : G));
/** One location of each kind, standing on y = 0 and about 110 wide. `c` is the company's colour. */
const SITE = {
  truck: (c) => rect(6, -62, 74, 48, c) + path('M80-50h16l10 18v18H80z', c) + path('M84-46h10l7 14H84z', '#bcd3d6') + rect(14, -52, 48, 22, W) + path('M10-52h56l6-10H4z', '#efe6d2') + rect(12, -30, 52, 5, '#efe6d2') + rect(4, -16, 102, 4, '#12181b') + disc(26, -9, 9, '#12181b') + disc(26, -9, 4, '#8c9698') + disc(88, -9, 9, '#12181b') + disc(88, -9, 4, '#8c9698'),
  barber: (c) => rect(6, -92, 98, 92, '#6d4a3a') + rect(6, -92, 98, 8, '#8a6350') + panes(16, -78, 3, 1, 30, 0, 18, 22) + rect(6, -48, 98, 10, c) + rect(16, -34, 44, 28, W) + rect(70, -34, 22, 34, '#2a1c17') + rect(96, -36, 8, 28, '#f1ebde') + path('M96-30l8-6v6l-8 6zM96-18l8-6v6l-8 6z', '#b23a30'),
  club: (c) => rect(4, -84, 102, 84, '#1b1720') + rect(4, -84, 102, 5, c) + rect(20, -70, 70, 20, 'none', `stroke="${c}" stroke-width="3" rx="8"`) + path('M44-65h22L55-54zM54-55h2v6h-2z', c) + rect(40, -40, 30, 40, '#0c0a10') + rect(42, -38, 12, 38, c, 'opacity=".55"') + rect(56, -38, 12, 38, c, 'opacity=".3"') + rect(16, -14, 2, 14, '#d2a24c') + rect(92, -14, 2, 14, '#d2a24c'),
  build: (c) => rect(10, -58, 66, 58, 'none', `stroke="${c}" stroke-width="5"`) + rect(10, -32, 66, 5, c) + rect(40, -58, 5, 58, c) + rect(14, -27, 27, 27, '#59666b') + rect(88, -108, 6, 108, W) + rect(34, -108, 72, 6, W) + path('M91-122l14 16H77z', W) + rect(48, -102, 2, 26, '#cdd3d2') + rect(40, -78, 18, 10, '#8a6350'),
  hotel: (c) => rect(18, -118, 74, 118, c) + rect(80, -118, 12, 118, '#0003') + panes(26, -106, 4, 5, 15, 17, 9, 11) + rect(10, -20, 90, 20, '#1d2629') + rect(44, -17, 22, 17, W) + rect(38, -24, 34, 5, '#d2a24c'),
  studio: (c) => path('M4 0v-62q52-34 104 0V0z', c) + path('M4-62q52-34 104 0v8Q56-88 4-54z', '#0003') + rect(34, -44, 44, 44, '#1d2629') + rect(34, -44, 44, 9, '#efe9dc') + path('M36-35l8-9h8l-8 9zM54-35l8-9h8l-8 9z', '#1d2629') + disc(56, -18, 8, W),
  air: (c) => path('M6-34q4-14 24-14h66q14 4 14 12t-16 9H22Q8-27 6-34z', '#e4e0d4') + path('M88-46l12-28h12l-6 30z', c) + path('M44-32h22L46-10H34z', '#b8b8ae') + many(7, (i) => disc(32 + i * 8, -40, 2, G)) + rect(22, -27, 3, 20, '#8c9698') + rect(72, -27, 3, 20, '#8c9698') + disc(23, -5, 5, '#12181b') + disc(73, -5, 5, '#12181b') + rect(6, -36, 102, 3, c),
  pharma: (c) => rect(4, -56, 104, 56, '#d9ddd8') + rect(4, -56, 104, 7, c) + panes(12, -40, 6, 1, 16, 0, 11, 24) + rect(38, -92, 36, 38, '#c2c9c4') + rect(52, -86, 8, 26, c) + rect(43, -77, 26, 8, c),
  chips: (c) => rect(2, -50, 108, 50, '#a9b4b6') + rect(2, -50, 108, 6, c) + rect(12, -78, 40, 30, '#8f9b9e') + rect(60, -68, 40, 20, '#8f9b9e') + rect(40, -36, 28, 28, '#10201c') + rect(47, -29, 14, 14, c) + many(4, (i) => rect(43 + i * 7, -42, 2, 6, '#d2a24c') + rect(43 + i * 7, -8, 2, 6, '#d2a24c')) + panes(8, -34, 2, 1, 14, 0, 9, 18) + panes(78, -34, 2, 1, 14, 0, 9, 18),
  energy: (c) => path('M6 0q14-46 6-86h42Q46-46 60 0z', '#b9b7ac') + path('M14-86q18 7 40 0v-5H12z', '#8e8d84') + path('M20-96q-6-14 8-16t12-10q14 4 6 18z', '#cfd6d6', 'opacity=".5"') + rect(84, -104, 4, 104, '#d8d8d0') + [0, 120, 240].map((a) => path('M0 0l4-34L-1-38z', '#efefe8', `transform="translate(86 -104) rotate(${a + 15})"`)).join('') + disc(86, -104, 4, c) + rect(56, -26, 26, 26, c),
  space: (c) => path('M42-14v-70q2-26 14-38 12 12 14 38v70z', '#e4e0d4') + path('M42-34L28-10v10l14-8zM70-34l14 24v10l-14-8z', c) + disc(56, -76, 7, '#2b4a54') + rect(42, -50, 28, 5, c) + path('M48-14h16l4 14H44z', '#59666b') + rect(92, -112, 6, 112, '#8a4a2a') + many(6, (i) => rect(88, -106 + i * 18, 14, 3, '#8a4a2a')) + rect(70, -64, 24, 4, '#8a4a2a'),
};
/** Locations for what you own, people for training, a billboard for reach, stars for quality. */
export function scene(s, id) {
  const n = Math.min(5, s.firms[id] || 1), b = Z.bizOf(s, id), k = C.BIZ.kinds[id], F = 138, z = .82 + .035 * b.up.cap, step = 118;
  const x0 = 320 - (n * step) / 2 + (b.up.reach ? 34 : 0);
  return `<svg class="op shop" viewBox="0 0 640 150" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${C.FIRMS[id].name}, ${s.firms[id] || 0} ${k.site}"><defs><linearGradient id="bzs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1c2b3c"/><stop offset="1" stop-color="#8a6350"/></linearGradient></defs>${rect(0, 0, 640, 150, 'url(#bzs)')}
    ${many(16, (i) => rect(i * 42 - 6, F - 26 - (i * 37) % 48, 38, 80, '#1a2530'))}${rect(0, F, 640, 12, '#12181b')}
    ${b.up.reach ? `<g transform="translate(${x0 - 74} ${F})">${rect(10, -60, 4, 60, '#39464b')}${rect(48, -60, 4, 60, '#39464b')}${rect(0, -68 - b.up.reach * 6, 62, 34 + b.up.reach * 6, k.tint)}${rect(4, -64 - b.up.reach * 6, 54, 26 + b.up.reach * 6, '#f1ebde')}<g transform="translate(16 ${-44}) scale(.28)">${SITE[id](k.tint)}</g></g>` : ''}
    ${many(n, (i) => `<g transform="translate(${x0 + i * step} ${F}) scale(${z})">${SITE[id](k.tint)}</g>`)}
    ${many(b.up.crew ? b.up.crew + 1 : 0, (i) => `<g transform="translate(${x0 + 18 + i * (n * step - 20) / 6} ${F + 7}) scale(.36)">${avatar(who(i + 3), { mood: 40 + b.rep / 2 })}</g>`)}
    ${many(b.up.grade, (i) => path('M0-9l2.700 5.700 6.300.7-4.700 4.200 1.300 6.200L0 4.700-5.600 7.800l1.300-6.200L-9-2.600l6.300-.7z', '#e9b56c', `transform="translate(${614 - i * 22} 18)"`))}</svg>`;
}

const count = (x) => (x < 1e4 ? Math.round(x).toLocaleString('en-US') : usd(x).slice(1).replace(/\.\d+$/, ''));
const SAY = {
  price: (k, v) => `${k.price * v >= 100 ? usd(Math.round(k.price * v)).replace(/,000,000$/, 'M').replace(/,(\d)00,000$/, '.$1M') : usd(Math.round(k.price * v * 100) / 100)} ${k.each}`,
  make: (k, v) => `${pct(v)}${v > 1 ? ', overtime' : ''}`, ads: (k, v) => (v ? pct(v) : 'None'), pay: (k, v) => pct(v),
};
const advice = (f, b) => (f.profit < 0 ? 'This loses money. Make less, or charge a little more.' : f.unmet > .05 ? `You would turn away ${pct(f.unmet)} of customers. Make more, or charge more.` : f.waste > .05 ? `${pct(f.waste)} would go unsold. Make less, or bring in more people.` : f.goal < b.rep - 4 ? 'Good money now, but your name is suffering for it.' : f.goal > b.rep + 4 ? 'Balanced, and your name is growing.' : 'Balanced. You sell what you make.');
/** The part under the sliders that follows them live. */
export function outlook(s, id) {
  const f = Z.forecast(s, id), b = s.biz[id], k = C.BIZ.kinds[id], top = Math.max(f.demand, f.made, 1), bar = (name, x, cls) => `<div class="flow ${cls}"><span>${name}</span><i><u style="width:${(x / top * 100).toFixed(1)}%"></u></i><b>${count(x)}</b></div>`;
  return `${bar(`${k.unit} wanted`, f.demand, 'want')}${bar(`${k.unit} made`, f.made, 'made')}
    <div class="sums"><p><span>Profit next week</span><b class="${f.profit < 0 ? 'bad' : 'good'}">${f.profit < 0 ? '-' : ''}${usd(Math.abs(Math.round(f.profit)))}</b></p><p><span>Reputation</span><b>${Math.round(b.rep)}${Math.abs(f.goal - b.rep) > 1 ? `<small>, heading to ${Math.round(f.goal)}</small>` : ''}</b></p></div><p class="tip">${advice(f, b)}</p>`;
}
const trendSay = (t) => (t > 1.12 ? 'Demand is hot' : t > 1.03 ? 'Demand is up' : t < .88 ? 'Demand is weak' : t < .97 ? 'Demand is down' : 'Demand is normal') + (Math.abs(t - 1) > .03 ? `, ${t > 1 ? '+' : ''}${pct(t - 1)}` : '');
function run(s, id) {
  const b = Z.bizOf(s, id), k = C.BIZ.kinds[id], q = s.bizq?.id === id && C.BIZ.asks[s.bizq.key], can = Z.canAuto(s, id);
  const act = (side) => { const cost = Z.askCost(s, side); return `<button class="${side === 'a' ? 'main' : 'pale'}" data-act="bizask" data-v="${side}" ${cost > s.clean ? 'disabled' : ''}>${q[side][0]}${cost > 0 ? `, ${usd(cost)}` : cost < 0 ? `, +${usd(-cost)}` : ''}</button>`; };
  return [`${q ? `<div class="askbox"><p><b>${q.title}.</b> ${q.text}</p><div class="acts">${act('a')}${act('b')}</div></div>` : scene(s, id)}
    <div class="slides">${Object.entries(C.BIZ.sliders).map(([key, [lo, hi, name]]) => `<label><span><b>${name}</b><em data-out="${key}">${SAY[key](k, b.set[key])}</em></span><input type="range" min="${lo}" max="${hi}" step=".05" value="${b.set[key]}" data-slide="${key}" ${b.auto ? 'disabled' : ''} aria-valuetext="${SAY[key](k, b.set[key])}"></label>`).join('')}</div>
    <div class="outlook" aria-live="off">${outlook(s, id)}</div>`,
  `<p class="trend">${trendSay(b.trend)}</p>${can ? `<button class="${b.auto ? 'pale' : 'main'}" data-act="bizauto" data-v="${b.auto ? '' : 1}">${b.auto ? 'Take the wheel' : 'Let the manager run it'}</button>` : `<button class="pale" data-act="bizreset" data-v="">Reset sliders</button>`}`];
}
/** Called while a slider moves: changes the numbers without redrawing the screen. */
export function drag(s, id, el) {
  const k = el.dataset.slide; Z.slide(s, id, k, el.value); const say = SAY[k](C.BIZ.kinds[id], s.biz[id].set[k]);
  el.setAttribute('aria-valuetext', say); document.querySelector(`[data-out=${k}]`).textContent = say; document.querySelector('.outlook').innerHTML = outlook(s, id);
}

const TRACK = { cap: 'Capacity', reach: 'Reach', grade: 'Quality', kit: 'Equipment', crew: 'Training', boss: 'Management' };
const DOES = {
  cap: () => `${pct(C.BIZ.up.cap)} more output. Worth it when people are being turned away.`, reach: () => `${pct(C.BIZ.up.reach)} more people want it. Worth it when goods go unsold.`,
  grade: () => `People will pay ${pct(C.BIZ.up.grade)} more, and reputation settles 5 higher.`, kit: () => `Goods cost ${pct(C.BIZ.up.kit)} less.`, crew: () => `Wages cost ${pct(C.BIZ.up.crew)} less, with no pay cut.`,
  boss: (l) => `${pct(C.BIZ.up.boss)} fewer bad weeks.${l < C.BIZ.auto ? ` At step ${C.BIZ.auto} they can set the sliders for you every week.` : ''}`,
};
function grow(s, id, k) {
  const b = Z.bizOf(s, id), names = C.BIZ.kinds[id].up, cost = Z.stepCost(s, id, k), now = Z.forecast(s, id).profit;
  let gain = 0; if (cost && k !== 'boss') { const was = Z.forecast(s, id, Z.tuned(s, id), b.rep, 1).profit; b.up[k]++; gain = Z.forecast(s, id, Z.tuned(s, id), b.rep, 1).profit - was; b.up[k]--; }
  return [`${scene(s, id)}<div class="tiles two n6">${Object.keys(TRACK).map((q) => `<button data-act="pick" data-v="biztrack:${q}" aria-pressed="${q === k}"><b>${TRACK[q]}</b><span>${names[q]}</span><i class="pips">${many(5, (i) => `<u class="${i < b.up[q] ? 'got' : ''}"></u>`)}</i></button>`).join('')}</div>
    <div class="detail"><h3>${names[k]}</h3><p>${cost ? `<b>Next step:</b> ${DOES[k](b.up[k])}` : 'As good as it gets.'}</p>${gain > 1 ? `<p>With the sliders set well, worth about <b>${usd(Math.round(gain))}</b> a week.</p>` : ''}<p class="soft">Making ${now < 0 ? 'a loss' : usd(Math.round(now))} a week now. Covers every location.</p></div>`,
  `<button class="main" data-act="bizup" data-v="${k}" ${!cost || s.clean < cost ? 'disabled' : ''}>${cost ? `Upgrade for ${usd(cost)}` : 'Nothing better to buy'}</button>`];
}
function books(s, id) {
  const b = Z.bizOf(s, id), x = b.last, k = C.BIZ.kinds[id], line = (n, v, c = '') => `<div class="${c}"><span>${n}</span><b class="num">${v < 0 ? '-' : ''}${usd(Math.abs(Math.round(v)))}</b></div>`;
  return [x ? `<h3 class="cap">Last week, before tax</h3><div class="list books">${line(`${count(x.sold)} ${k.unit.toLowerCase()} sold`, x.sales)}${line(k.goods, -x.goods)}${line('Wages', -x.wages)}${line('Marketing', -x.ads)}${line('Rent and power', -x.rent)}${Math.abs(x.luck) > 1 ? line(x.say ? x.say[0].toUpperCase() + x.say.slice(1) : 'New law', x.luck) : ''}${line('Profit', x.profit, 'sum')}</div>
      <p class="tip">Best week so far ${usd(Math.round(b.best))}. ${usd(b.spent)} spent on upgrades.</p>` : '<div class="detail"><h3>No books yet</h3><p>Your first full week lands on Monday. Until then, set your prices and see what the forecast says.</p></div>',
  `<button class="pale" data-act="asksellfirm" data-v="${id}">Sell one</button>`];
}
/** The slower choices: how it sells, projects, partners, and how much dirty money its tills can hide. */
function strategy(s, id) {
  const b = Z.bizOf(s, id), wait = b.planned ? 4 - (L.week(s) - b.planned) : 0, sales = b.last?.sales || Z.forecast(s, id).sales, cap = washCap(s, id, sales), near = Z.partners(s, id), w = WASH[b.wash || 0];
  return [`<h3 class="cap">How it sells</h3><div class="tabs2 three">${Object.entries(Z.PLANS).map(([k, p]) => `<button data-act="setplan" data-v="${k}" aria-pressed="${(b.plan || 'steady') === k}" ${wait > 0 && b.plan !== k ? 'disabled' : ''}>${{ steady: 'Steady', volume: 'Volume', premium: 'Premium' }[k]}<small>${p[0]}</small></button>`).join('')}</div><p class="soft">${Z.PLANS[b.plan || 'steady'][5]}${wait > 0 ? ` You can change it in ${wait} week${wait > 1 ? 's' : ''}.` : ''}</p>
    <h3 class="cap">Projects</h3><div class="acts tri">${Object.entries(Z.PROJECTS).map(([k, p]) => { const c = Z.projectCost(s, id, k), on = b.project?.k === k; return `<button data-act="project" data-v="${k}" ${b.project || s.clean < c || (k === 'lean' && (b.lean || 0) >= 5) ? 'disabled' : ''}><b>${p[0]}</b><small>${on ? `${b.project.left} week${b.project.left > 1 ? 's' : ''} left` : usd(c)}</small></button>`; }).join('')}</div><p class="soft">${b.project ? Z.PROJECTS[b.project.k][3] : 'A launch usually hits. The others always work.'}</p>
    <h3 class="cap">Washing money</h3><div class="tabs2 four">${WASH.map(([n, x], i) => `<button data-act="setwash" data-v="${i}" aria-pressed="${(b.wash || 0) === i}" ${s.office && i ? 'disabled' : ''}>${['Off', 'A little', 'Plenty', 'All it can'][i]}<small>${x * 100}% of sales</small></button>`).join('')}</div><p class="soft">${b.wash ? `Turns up to ${usd(cap)} of dirty cash clean every Monday, less ${WASH_FEE * 100}%. ${+(w[2] * 100).toFixed(1)}% chance a week of an audit.` : 'Clean dirty cash here, not at the casino.'}</p>
    <p>${near.length ? `Sells more beside ${near.map((k) => `${s.firms[k] ? '<b class="good-t">' : ''}${C.FIRMS[k].name.toLowerCase()}${s.firms[k] ? '</b>' : ''}`).join(' and ')}, +6% each.` : ''}</p>`, ''];
}
/** The company screen, as [title, body, foot]. */
export function company(s, sel) {
  const id = sel.firm, t = sel.biz, [body, foot] = t === 'grow' ? grow(s, id, sel.biztrack) : t === 'plan' ? strategy(s, id) : t === 'books' ? books(s, id) : run(s, id), b = Z.bizOf(s, id), steps = Object.values(b.up).reduce((a, x) => a + x, 0);
  const tab = (k, name, sub) => `<button data-act="pick" data-v="biz:${k}" aria-pressed="${k === t}">${name}<small>${sub}</small></button>`;
  return [C.FIRMS[id].name, `<div class="tabs2 four">${tab('run', 'Run it', b.auto ? 'Manager' : s.bizq?.id === id ? 'Needs you' : 'Sliders')}${tab('grow', 'Upgrades', `${steps} of 30`)}${tab('plan', 'Strategy', b.wash ? 'Washing' : b.project ? 'Project on' : 'Long game')}${tab('books', 'Books', 'Last week')}</div>${body}`, foot];
}
