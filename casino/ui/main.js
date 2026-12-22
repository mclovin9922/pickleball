import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
import { street, wheel, worldWidth, PLACE, FEET, H } from './art.js';
import { avatar, portrait, figure, pet, LOOK, NAMES, randomLook } from './avatar.js';
import { play, about } from './games.js';
import * as T from './tables.js';

const { usd, r2 } = L, KEY = 'clean-money-v2', $ = (q) => document.querySelector(q);
const app = $('#app'), modal = $('#modal'), toastEl = $('#toast');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((f) => setTimeout(f, ms));
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), cap = (x) => x[0].toUpperCase() + x.slice(1);
let s = null, panel = null, busy = false, me = PLACE.home, sel = { op: 'weed', prop: 'studio', nth: 0, stock: 'GRID' };

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } };
let toastT; const toast = (m) => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };
const pc = (x) => +(x * 100).toFixed(1) + '%';
const amt = (a, kind) => (a ? `<b class="${kind === 'dirty' ? 'dirty-t' : a > 0 ? 'good-t' : 'red-t'}">${a > 0 ? '+' : ''}${usd(a)}</b>` : '');
const btn = (act, v, label, off, cls = '') => `<button class="${cls}" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
const taskName = (t) => (t === 'job' ? 'shift' : `${C.OPS[s.ops[t].tier].name.toLowerCase()} run`);
const mood = () => (s.mood >= 70 ? 'Great' : s.mood >= 40 ? 'Alright' : s.mood >= 20 ? 'Low' : 'Miserable');
const look = (o = {}) => ({ mood: s.mood, ...o });

// ---- the street
function thought() {
  const t = L.tasks(s), due = L.billsTotal(s), j = L.job(s);
  if (s.court) return 'Court on Sunday. Stay cool.';
  if (s.strikes === 2) return 'One more missed week and I’m out on the street.';
  if (L.billsNight(s)) return s.clean < due ? `I’m ${usd(r2(due - s.clean))} short tonight.` : 'Bills night. Deep breath.';
  if (s.mood < 25) return 'I can’t keep going like this.';
  if (t.includes('job')) return ['Mondays.', 'Coffee, then work.', 'Halfway there.', 'Nearly Friday.', 'Payday!'][L.weekday(s)];
  if (t.length) return 'Keep it quiet, be quick.';
  if (L.dirtyTotal(s) > 100 && L.weekday(s) > 3) return 'That cash needs washing before Monday.';
  if (s.pet && !s.evening) return `The ${s.pet} is waiting for me.`;
  if (!j && !s.ops.drug && !s.ops.gun) return 'No boss, no plan. Yet.';
  return s.evening ? 'Time for bed.' : 'What to do tonight?';
}
const sky = () => (L.tasks(s).length ? 'day' : s.evening ? 'night' : 'dusk');
function frame(x) { // point the camera at x
  const svg = $('#world'), box = $('.scene'); if (!svg) return;
  const vw = box.clientWidth / box.clientHeight * H, W = Math.max(worldWidth(s), vw), cx = Math.max(0, Math.min(W - vw, x - vw / 2));
  svg.setAttribute('viewBox', `${cx} 0 ${vw} ${H}`); $('#me').setAttribute('transform', `translate(${x} ${FEET}) scale(.8)`);
  const b = $('.bubble'), px = (x - cx) / vw * box.clientWidth, half = b.offsetWidth / 2; b.style.left = Math.max(8, Math.min(box.clientWidth - half * 2 - 8, px - half)) + 'px'; b.style.setProperty('--tail', Math.max(14, Math.min(half * 2 - 14, px - parseFloat(b.style.left))) + 'px');
}
async function walk(to) {
  if (Math.abs(to - me) > 4 && !calm() && $('#world')) {
    const from = me, t0 = performance.now(), ms = Math.min(1100, 250 + Math.abs(to - from) * 1.5), g = $('#me'); g.classList.add('walk'); $('#flip').setAttribute('transform', to < from ? 'scale(-1 1)' : '');
    await new Promise((ok) => { const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); frame(from + (to - from) * k); k < 1 ? requestAnimationFrame(f) : ok(); }; f(); setTimeout(ok, ms + 400); });
    g.classList.remove('walk');
  }
  me = to; frame(me);
}
function paint() {
  const box = $('.scene'); if (!box) return;
  const W = Math.max(worldWidth(s), box.clientWidth / box.clientHeight * H);
  box.innerHTML = `<svg id="world" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Your street">${street(s, W, sky(), L.tasks(s))}<g id="me"><ellipse rx="26" ry="5" opacity=".22"/>${s.pet ? `<g transform="translate(48 0)">${pet(s.pet)}</g>` : ''}<g id="flip">${avatar(s.who, look({ job: L.tasks(s).includes('job') ? L.job(s) : null }))}</g></g></svg><p class="bubble">${thought()}</p>`;
  frame(me);
}

// ---- screens
function hud() {
  const j = L.job(s), due = L.billsTotal(s), d = 6 - L.weekday(s);
  return `<header class="hud"><button class="who" data-act="go" data-v="home" aria-label="Home">${portrait(s.who, look({ job: j }))}</button>
   <div class="name"><b>${esc(s.who.name)}</b><span>${j ? j.title : s.quit ? 'Self-employed' : 'Unemployed'}</span><div class="mood" title="Mood: ${mood()}" role="img" aria-label="Mood: ${mood()}"><i style="width:${s.mood}%" class="${s.mood < 25 ? 'low' : ''}"></i></div></div>
   <div class="cash"><div><span>Clean</span><b class="big num">${usd(Math.floor(s.clean))}</b></div><div class="dirt"><span>Dirty</span><b class="big num">${usd(Math.floor(L.dirtyTotal(s)))}</b></div></div>
   <div class="day"><b>${C.DAYS[L.weekday(s)]}</b><span>Week ${L.week(s)}</span><button data-act="go" data-v="bills" class="${due && s.clean + s.earned < due ? 'short' : ''}">${due ? `Bills ${usd(Math.ceil(due))}${d ? `, ${d}d` : ' today'}` : 'Bills paid'}</button></div></header>`;
}
function dock() {
  const t = L.tasks(s), ops = ['drug', 'gun'].filter((k) => s.ops[k]), dirty = L.dirtyTotal(s), broken = s.props.filter((p) => p.broken).length, run = t.filter((x) => x !== 'job');
  const items = [['work', 'Work', t.includes('job') ? 'Shift to do' : L.job(s) ? (L.weekday(s) > 4 ? 'Weekend' : 'Done today') : 'No job', t.includes('job')], ['crime', 'Side jobs', run.length ? `${cap(taskName(run[0]))} to do` : ops.length ? ops.map((k) => C.OPS[s.ops[k].tier].name).join(', ') : 'Nothing yet', run.length],
    ['casino', 'Casino', dirty ? `${usd(Math.floor(dirty))} to wash` : 'Try your luck', dirty > 0], ['home', 'Home', s.evening ? 'Settled in' : t.length ? 'After work' : 'Evening free', !s.evening && !t.length], ['property', 'Property', broken ? `${broken} broken` : s.props.length ? `${s.props.length} owned` : 'Buy a place', broken], ['stocks', 'Stocks', s.market ? (L.stockValue(s) ? usd(Math.round(L.stockValue(s))) : 'Open to you') : 'Quit to trade', false]];
  return `<nav class="dock" aria-label="Places">${items.map(([v, n, sub, hot]) => `<button data-act="go" data-v="${v}" class="${hot ? 'hot' : ''}"><b>${n}</b><span>${sub}</span></button>`).join('')}</nav>`;
}
function feed() {
  let day = 0;
  return `<section class="feed" id="feed" tabindex="0" aria-label="What happened">${s.log.slice(-120).reverse().map((l) => `${l.day !== day ? (day = l.day, `<h3>${C.DAYS[(l.day - 1) % 7]}, week ${Math.floor((l.day - 1) / 7) + 1}</h3>`) : ''}<div><span>${l.text}</span>${amt(l.amount, l.kind)}</div>`).join('')}</section>`;
}
function primary() {
  const t = L.tasks(s);
  if (t.length) return btn('start', t[0], t[0] === 'job' ? `Start today's shift` : `Start the ${taskName(t[0])}`, false, 'main');
  if (L.billsNight(s)) return btn('go', 'bills', `Settle the bills, ${usd(Math.ceil(L.billsTotal(s)))}`, false, 'main red');
  return btn('sleep', '', 'Go to sleep', false, 'main');
}

const P = {
  work() {
    const j = L.job(s), t = L.tasks(s).includes('job');
    if (!j) return ['Work', `<div class="split"><div class="pic">${figure(s.who, look())}</div><div class="say"><h3>${s.quit ? 'You quit.' : 'Nobody is hiring.'}</h3><p>${s.quit ? 'No alarm, no wage. The market and the street pay you now.' : 'You rolled 0. Side jobs, stocks and the casino are how you eat.'}</p></div></div>`];
    const g = about(L.gameFor(s, 'job'));
    return [j.place, `<div class="split"><div class="pic">${figure(s.who, look({ job: j }))}</div><div class="say"><h3>${j.title}</h3><p>${usd(r2(j.gross / 5))} a day before tax, paid Fridays. Good work earns more, a perfect shift earns a tip.</p>
      <p><b>Today:</b> ${t ? g.title.toLowerCase() : L.weekday(s) > 4 ? 'day off' : 'done'}.</p><p><b>This week:</b> ${usd(s.earned)} earned.</p><p><b>So far:</b> ${s.stats.shifts} shifts, ${s.stats.perfect} perfect.</p></div></div>`, `${btn('start', 'job', 'Start the shift', !t, 'main')}${btn('askquit', '', 'Quit for good', false, 'pale')}`];
  },
  crime() {
    const o = C.OPS[sel.op], cur = s.ops[o.slot], on = cur?.tier === sel.op, todo = on && L.tasks(s).includes(o.slot), left = cur ? cur.start + C.OPS[cur.tier].delay - s.day : 0;
    return ['Side jobs', `<div class="tiles">${Object.entries(C.OPS).map(([k, x]) => `<button data-act="pick" data-v="op:${k}" aria-pressed="${k === sel.op}"><b>${x.name}</b><span>${s.ops[x.slot]?.tier === k ? 'Running' : usd(x.cost)}</span></button>`).join('')}</div>
      <div class="detail"><h3>${o.name}</h3><p>Up to ${usd(o.daily)} dirty a day, and you make the run yourself every day.${o.delay && !on ? ` Takes ${o.delay} day${o.delay > 1 ? 's' : ''} to set up.` : ''}</p>
      <p>${pc(on ? L.bustChance(s, o.slot) : o.bust)} chance of a bust each Monday${on && s.heat[o.slot] ? ', raised by sloppy runs' : ''}. A bust takes ${on ? `the ${usd(s.dirty[o.slot])} you have not washed` : 'whatever you have not washed'} and adds a ${usd(o.fine)} fine.</p>${on && left > 0 ? `<p><b>First run in ${left} day${left > 1 ? 's' : ''}.</b></p>` : ''}${cur && !on ? `<p>Replaces ${C.OPS[cur.tier].name}. You can run one drug and one gun job at a time.</p>` : ''}</div>`,
      on ? `${btn('start', o.slot, todo ? 'Make the run' : left > 0 ? 'Setting up' : 'Done today', !todo, 'main')}${btn('abandon', o.slot, 'Walk away', false, 'pale')}` : btn('op', sel.op, `${cur ? 'Switch' : 'Set up'} for ${usd(o.cost)}`, s.clean < o.cost, 'main')];
  },
  property() {
    const d = C.PROPS[sel.prop], mine = s.props.filter((p) => p.type === sel.prop), p = mine[sel.nth = Math.min(sel.nth, Math.max(0, mine.length - 1))], room = p ? r2(L.maxLoan(p) - p.loan) : 0;
    return ['Property', `<div class="tiles four">${Object.entries(C.PROPS).map(([k, x]) => { const n = s.props.filter((q) => q.type === k); return `<button data-act="pick" data-v="prop:${k}" aria-pressed="${k === sel.prop}"><b>${x.name}</b><span>${n.some((q) => q.broken) ? 'Broken' : n.length ? `${n.length} owned` : usd(x.down) + ' down'}</span></button>`; }).join('')}</div>
      <div class="detail"><h3>${d.name}, worth ${usd(d.value)}</h3><p>${usd(d.down)} down and the tenants cover the mortgage. You clear ${usd(d.rent - d.upkeep)} a week. Things break ${pc(d.breaks)} of weeks and cost ${usd(d.repair)}. Selling returns your ${usd(d.down)}.</p>
      ${p ? `<div class="own"><div><b>${mine.length > 1 ? `Yours, ${sel.nth + 1} of ${mine.length}` : 'Yours'}</b>${mine.length > 1 ? btn('nth', '', 'Next one', false, 'pale') : ''}</div><p>${p.broken ? `<b class="red-t">Broken. No rent until it is fixed.</b> ` : ''}${p.loan ? `Owes ${usd(p.loan)}, ${usd(r2(p.loan * C.LOAN.weekly))} interest each Monday.` : 'No loan on it.'}</p><div class="acts">${p.broken ? btn('repair', p.id, `Fix, ${usd(d.repair)}`, s.clean < d.repair) : ''}${btn('borrow', p.id, room ? `Borrow ${usd(room)}` : 'Fully borrowed', !room, 'pale')}${btn('repay', p.id, `Repay ${usd(Math.min(p.loan, Math.floor(s.clean)))}`, !p.loan || s.clean < 1, 'pale')}${btn('asksell', p.id, 'Sell', false, 'pale')}</div></div>` : ''}</div>`, btn('buy', sel.prop, `Buy for ${usd(d.down)} down`, s.clean < d.down, 'main')];
  },
  stocks() {
    if (!s.market) return ['Stocks', `<div class="split"><div class="pic">${figure(s.who, look())}</div><div class="say"><h3>Trading is a full-time job</h3><p>Quit yours and the market opens. You lose the wage forever, but your bills drop to the cheapest living there is.</p><p>Steady stocks pay about 0.5% a week. Wild ones can jump 50% or drop 30%.</p></div></div>`, btn('askquit', '', 'Quit for good', false, 'red main')];
    const k = sel.stock, x = C.STOCKS[k], c = C.STOCK_CLASSES[x.cls], pos = s.market.pos[k], v = pos ? r2(pos.shares * s.market.price[k]) : 0, m = c.table.map((q) => q[0]), cash = Math.floor(s.clean);
    return ['Stocks', `<div class="tiles">${Object.keys(C.STOCKS).map((q) => { const ch = s.market.last[q]; return `<button data-act="pick" data-v="stock:${q}" aria-pressed="${q === k}"><b>${q} ${usd(s.market.price[q])}</b><span>${ch === undefined ? C.STOCK_CLASSES[C.STOCKS[q].cls].name : `${ch >= 0 ? '▲' : '▼'} ${pc(Math.abs(ch))}`}${s.market.pos[q] ? ', held' : ''}</span></button>`; }).join('')}</div>
      <div class="detail"><h3>${x.name}</h3><p>${c.name}: moves ${pc(Math.min(...m))} to +${pc(Math.max(...m))} every Monday.${c.div ? ` Pays ${pc(c.div)} a week.` : ' No dividend.'}</p><p>${pos ? `You hold <b>${usd(v)}</b>, ${v >= pos.cost ? 'up' : 'down'} ${usd(Math.abs(r2(v - pos.cost)))}.` : 'You hold none.'}</p>
      <div class="acts">${[[.1, 'Buy 10%'], [.5, 'Buy half'], [1, 'Buy max']].map(([f, l]) => btn('bstock', f, `${l}<br>${usd(Math.floor(cash * f))}`, cash * f < 1)).join('')}${btn('sstock', .5, `Sell half<br>${usd(r2(v / 2))}`, !pos, 'pale')}${btn('sstock', 1, `Sell all<br>${usd(v)}`, !pos, 'pale')}</div></div>`];
  },
  home() {
    const t = L.tasks(s).length;
    return ['Home', `<div class="split"><div class="pic room"><i class="win ${sky()}"></i>${figure(s.who, look())}${s.pet ? `<svg class="pet" viewBox="-36 -46 70 50">${pet(s.pet)}</svg>` : ''}</div><div class="say"><h3>${mood()}</h3><p>${s.mood >= C.MOOD.high ? 'A good mood adds 5% to your pay.' : s.mood < C.MOOD.low ? 'Feeling this low takes 15% off your pay.' : 'Mood slips a little every day. A great one lifts your pay.'}</p><p><b>${t ? 'Finish work first.' : s.evening ? 'That was your evening.' : 'How do you spend the evening?'}</b></p>
      <div class="acts two">${Object.entries(C.EVENINGS).filter(([, e]) => !e.pet || s.pet).map(([k, e]) => btn('evening', k, `${e.pet ? `Play with the ${s.pet}` : e.name}<br><small>${e.cost ? usd(e.cost) : 'Free'}, +${e.mood} mood</small>`, t || s.evening || s.clean < e.cost || (e.weekly && s.called === L.week(s)))).join('')}</div></div></div>`, `${btn('restyle', '', 'Change your look', false, 'pale')}${btn('asknew', '', 'Start a new life', false, 'pale')}`];
  },
  bills() {
    const due = L.billsTotal(s), night = L.billsNight(s), list = L.bills(s);
    if (!due) return ['Bills', '<div class="detail"><h3>All paid this week</h3><p>The next lot is due on Sunday.</p></div>'];
    return ['Bills', `<div class="list">${list.map((b) => `<div><span>${b.name}</span><b>${usd(b.amount)}</b></div>`).join('')}<div class="sum"><span>Due Sunday night</span><b>${usd(due)}</b></div></div>
      <p class="after">${s.clean >= due ? `You would keep ${usd(r2(s.clean - due))}.` : `You are ${usd(r2(due - s.clean))} short${s.earned ? `, with ${usd(s.earned)} before tax coming on Friday` : ''}.`} Costs creep up every week. ${s.strikes ? `<b class="red-t">You have ${s.strikes} notice${s.strikes > 1 ? 's' : ''}. Three in a row and you are evicted.</b>` : ''}</p>`,
      `${btn('pay', '', `Pay ${usd(due)}`, s.clean < due, 'main')}${night && s.clean < due ? btn('part', '', s.strikes >= 2 ? 'Give up the flat' : `Pay ${usd(s.clean)} and take a notice`, false, 'red') : ''}`];
  },
};
function draw() {
  if (s.casino.inside) app.innerHTML = T.floor(s);
  else if (panel) { const [title, body, foot = ''] = P[panel](); app.innerHTML = `${hud()}<main class="panel"><header>${btn('back', '', 'Back', false, 'pale')}<h2>${title}</h2></header><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</main>`; }
  else { app.innerHTML = `${hud()}<div class="scene"></div><div class="low">${dock()}${feed()}<div class="go">${primary()}</div></div>`; paint(); }
  save();
}

// ---- dialogs
function ask(html, buttons, cls = '') {
  return new Promise((ok) => {
    modal.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}<div class="foot">${buttons.map(([v, l, c = '', off]) => `<button class="${c}" data-m="${v}" ${off ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>`;
    app.inert = true; modal.querySelector('.foot button:not(:disabled)')?.focus({ preventScroll: true });
    modal.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; modal.innerHTML = ''; modal.onclick = null; app.inert = false; ok(b.dataset.m); };
  });
}
const sure = async (title, text, yes) => (await ask(`<h2>${title}</h2><p>${text}</p>`, [['y', yes, 'red'], ['n', 'Never mind', 'pale']])) === 'y';

function design(who, title, done) { // the character creator
  who = { name: NAMES[Math.floor(Math.random() * NAMES.length)], ...randomLook(), ...who };
  const step = (k, label) => `<div class="step"><span>${label}</span><button class="pale" data-k="${k}" data-d="-1" aria-label="Previous ${label}">‹</button><b>${cap(who[k])}</b><button class="pale" data-k="${k}" data-d="1" aria-label="Next ${label}">›</button></div>`;
  const row = (k, label) => `<div class="sw"><span>${label}</span>${LOOK[k].map((c, i) => `<button data-k="${k}" data-i="${i}" style="background:${c}" aria-label="${label} ${i + 1}" aria-pressed="${who[k] === c}"></button>`).join('')}</div>`;
  return new Promise((ok) => {
    const show = () => { modal.innerHTML = `<div class="sheet maker" role="dialog" aria-modal="true"><h2>${title}</h2><div class="stand">${figure(who, { mood: 80 })}</div><label class="nm"><span>Name</span><input id="nm" maxlength="14" autocomplete="off" value="${esc(who.name)}"></label>${row('skin', 'Skin')}${step('hair', 'Hair')}${row('hairColor', 'Colour')}${step('extra', 'Details')}${row('top', 'Top')}<div class="foot"><button class="pale" data-r>Surprise me</button><button data-ok>${done}</button></div></div>`; };
    app.inert = true; show();
    modal.oninput = (e) => { who.name = e.target.value; };
    modal.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { k, i, d } = b.dataset;
      if ('ok' in b.dataset) { who.name = who.name.trim() || 'Remy'; modal.innerHTML = ''; modal.onclick = modal.oninput = null; app.inert = false; return ok(who); }
      if ('r' in b.dataset) Object.assign(who, randomLook()); else who[k] = d ? LOOK[k][(LOOK[k].indexOf(who[k]) + +d + LOOK[k].length) % LOOK[k].length] : LOOK[k][+i];
      const at = [...modal.querySelectorAll('button')].indexOf(b); show(); modal.querySelectorAll('button')[at]?.focus({ preventScroll: true }); };
  });
}
async function begin() {
  app.innerHTML = '<div class="blank"><h1>Clean Money</h1></div>'; panel = null; me = PLACE.home;
  const who = await design({}, 'Who are you?', 'That’s me');
  s = L.newLife(crypto.getRandomValues(new Uint32Array(1))[0], who); const j = L.job(s);
  const p = ask(`<h2>Spin for ${esc(who.name)}'s job</h2><div id="jw">${wheel(0)}</div><p id="jr" class="big"></p><p id="jt"></p>`, [['ok', 'Start this life']], 'start'), b = modal.querySelector('[data-m]'); b.disabled = true;
  await T.spinTo(modal.querySelector('.spin'), 0, s.roll); if (calm()) $('#jw').innerHTML = wheel(-K.WHEEL.indexOf(s.roll) * 360 / 37);
  $('#jr').textContent = j ? `${s.roll}: ${j.title}` : '0: Unemployed';
  $('#jt').textContent = j ? `${usd(j.gross)} a week before tax. After tax and bills, about ${usd(C.BILLS.left(s.roll))} is yours. You have ${usd(s.clean)} saved.` : `No wage, but the stock market is open and you have ${usd(s.clean)}. Bills run ${usd(L.billsTotal(s))} a week.`;
  b.disabled = false; b.focus(); await p; draw();
}
async function funeral() {
  let best = 0; const w = L.week(s); try { best = +localStorage.getItem(KEY + '-best') || 0; localStorage.setItem(KEY + '-best', Math.max(best, w)); } catch { /* no storage, no record */ }
  panel = null; draw();
  await ask(`<div class="stand">${figure(s.who, { mood: 5 })}</div><h2>${esc(s.who.name)} leaves town</h2><p>Three notices, one suitcase, the 6am bus. ${w} weeks, ${s.stats.shifts} shifts and ${s.stats.perfect} perfect ones. At best, worth ${usd(Math.round(s.stats.best))}.</p><p><b>${w > best ? 'Your longest life so far.' : `Your longest life is ${best} weeks.`}</b></p>`, [['y', 'Someone new']], 'start');
  await begin();
}
async function event() {
  const e = C.EVENTS[s.event], b = (k) => { const [l, cash] = e[k]; return [k, l, k === 'a' ? '' : 'pale', k === 'a' && -cash > s.clean]; };
  L.answer(s, await ask(`<div class="stand">${figure(s.who, look())}${/cat|dog/.test(s.event) ? `<svg class="pet" viewBox="-36 -46 70 50">${pet(s.event)}</svg>` : ''}</div><p class="tale">${e.text}</p>`, [b('a'), b('b')], 'start'));
}

// ---- actions
async function shift(task) {
  if (!L.tasks(s).includes(task)) return;
  panel = null; draw(); await walk(PLACE[task === 'job' ? 'work' : 'crime']);
  const j = task === 'job' ? L.job(s) : null, game = L.gameFor(s, task), a = about(game), face = (m) => portrait(s.who, { mood: m, job: j });
  if (await ask(`<div class="stand">${figure(s.who, look({ job: j }))}</div><h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Start'], ['n', 'Not yet', 'pale']], 'start') !== 'y') return;
  const score = await play(app, game, face), pay = task === 'job' ? L.work(s, score) : L.runOp(s, task, score); save();
  const stars = score >= .95 ? 3 : score >= .7 ? 2 : score >= .4 ? 1 : 0;
  draw();
  await ask(`<div class="stand">${figure(s.who, { mood: 15 + score * 80, job: j })}</div><div class="stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map((n) => `<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.800 7.400.9-5.500 5.100 1.500 7.300L12 18l-6.600 3.600 1.500-7.300L1.400 9.200l7.400-.9z" fill="${n <= stars ? '#f2b430' : '#d5e3e1'}"/></svg>`).join('')}</div><h2>${['Rough one', 'Got through it', 'Good work', 'Perfect'][stars]}</h2><p>${j ? `${usd(pay)} earned${stars === 3 ? ', tip included' : ''}.${L.weekday(s) === 4 ? ' It’s payday: the week’s money is in the bank.' : ''}` : `${usd(pay)} in dirty cash.${score < C.SLOPPY.below ? ' It was sloppy, so Monday’s bust risk went up.' : ''}`}</p>`, [['ok', 'Continue']], 'start');
}
async function night() {
  L.sleep(s); save(); me = PLACE.home;
  modal.innerHTML = `<div class="night"><h2>${C.DAYS[L.weekday(s)]}</h2><p>Week ${L.week(s)}</p></div>`; draw(); await wait(calm() ? 300 : 900); modal.innerHTML = '';
  const news = s.log.filter((l) => l.day === s.day);
  if (news.length) await ask(`<h2>Monday morning</h2><div class="list">${news.slice(0, 8).map((l) => `<div><span>${l.text}</span>${amt(l.amount, l.kind)}</div>`).join('')}</div>${news.length > 8 ? `<p>${news.length - 8} more in your feed.</p>` : ''}`, [['ok', 'Start the week']]);
  if (s.event) await event();
}
const ACT = {
  back: () => { panel = null; }, pick: (v) => { const [k, x] = v.split(':'); sel[k] = x; if (k === 'prop') sel.nth = 0; }, nth: () => { sel.nth = (sel.nth + 1) % s.props.filter((p) => p.type === sel.prop).length; },
  go: async (v) => { panel = null; if (!$('#world')) draw(); const cur = v === 'crime' ? s.ops.drug?.tier || s.ops.gun?.tier : null; if (cur) sel.op = cur; await walk(PLACE[{ stocks: 'bank', bills: 'home' }[v] || v]); if (v === 'casino') K.enter(s); else panel = v; },
  start: shift, sleep: night,
  op: async (v) => { const c = s.ops[C.OPS[v].slot]; if (c && !await sure(`Switch to ${C.OPS[v].name}?`, `You walk away from ${C.OPS[c.tier].name} with nothing back and pay ${usd(C.OPS[v].cost)}.`, 'Switch')) return; L.startOp(s, v); },
  abandon: async (v) => { if (await sure('Walk away?', 'No refund. Its cash stays with you, and a bust can no longer reach it.', 'Walk away')) L.abandonOp(s, v); },
  buy: (v) => { L.buyProp(s, v); toast('It’s yours. Go and look at it.'); }, repair: (v) => L.repair(s, +v), borrow: (v) => { const p = s.props.find((q) => q.id === +v); L.borrow(s, +v, L.maxLoan(p) - p.loan); }, repay: (v) => L.repay(s, +v, Math.floor(s.clean)),
  asksell: async (v) => { const p = s.props.find((q) => q.id === +v), d = C.PROPS[p.type]; if (await sure(`Sell the ${d.name.toLowerCase()}?`, `You get ${usd(r2(d.down - p.loan - (p.broken ? d.repair : 0)))} back${p.loan ? ' after clearing the loan' : ''}.`, 'Sell')) L.sellProp(s, +v); },
  bstock: (v) => L.buyStock(s, sel.stock, Math.floor(Math.floor(s.clean) * v)), sstock: (v) => { const p = s.market.pos[sel.stock]; L.sellStock(s, sel.stock, +v === 1 ? Infinity : p.shares * s.market.price[sel.stock] * v); },
  evening: (v) => { L.evening(s, v); toast(C.EVENINGS[v].line); panel = null; }, pay: () => { L.payBills(s); panel = null; toast('Paid up for another week.'); },
  part: async () => { if (await sure(s.strikes >= 2 ? 'Give up the flat?' : 'Take a notice?', s.strikes >= 2 ? 'This is the third notice in a row. You will be evicted and this life ends.' : `All your clean cash goes, and the rest rolls into next week with a 10% late fee. You can still gamble or sell something tonight instead.`, s.strikes >= 2 ? 'It’s over' : 'Take it')) { L.payPart(s); panel = null; save(); if (s.over) await funeral(); } },
  askquit: async () => { if (await sure('Quit for good?', `No more ${usd(L.job(s).gross)} a week, ever. You move somewhere cheaper, and the stock market opens.`, 'Quit')) { L.quitJob(s); panel = 'stocks'; } },
  restyle: async () => { s.who = await design(s.who, 'A new look', 'Done'); }, asknew: async () => { if (await sure('Leave this life?', `${esc(s.who.name)}'s story ends here and you make someone new.`, 'Leave')) await begin(); },
};
async function press(el) {
  if (busy) return; busy = true; const { act, v } = el.dataset;
  try {
    if (T.isCasino(act)) { const r = await T.act(s, act, v, draw, save); if (r) toast(`You leave ${r.diff >= 0 ? 'up' : 'down'} ${usd(Math.abs(r.diff))}. ${usd(r.out)} is clean.`); }
    else if (ACT[act]) { await ACT[act](v); draw(); const same = [...app.querySelectorAll('[data-act]')].find((e) => e.dataset.act === act && e.dataset.v === v); (same || app.querySelector('.main'))?.focus({ preventScroll: true }); }
  } catch (e) { toast(e.message); } finally { busy = false; }
}
app.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) press(el); });
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('a[data-act]')) { e.preventDefault(); press(e.target); } });
app.addEventListener('input', (e) => { if (e.target.id === 'bet') T.onInput(e.target); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (s) paint(); }, 120); });

async function start(data) {
  try { s = data?.s?.v === 2 ? data.s : JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
  window.claude?.hot?.snapshot?.(() => ({ s }));
  busy = true; try { if (s?.v === 2 && !s.over) { draw(); if (s.event) { await event(); draw(); } } else { s = null; await begin(); } } finally { busy = false; }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
