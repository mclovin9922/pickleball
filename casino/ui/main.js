import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as K from '../engine/casino.js';
import { BOTS, simulate } from '../engine/bots.js';
import { street, wheel } from './art.js';
import * as T from './tables.js';

const { usd, r2 } = L, KEY = 'clean-money-v1', $ = (q) => document.querySelector(q);
const app = $('#app'), modal = $('#modal'), toastEl = $('#toast');
const TABS = { week: 'This week', crime: 'Crime', property: 'Property', market: 'Market', ledger: 'Ledger', lab: 'Lab' };
const STEPS = ['', 'Bust checks', 'Loan interest', 'Properties', 'Stock market', 'Payday'];
let s = null, tab = 'week', running = false, lab = { bot: 'crime', weeks: 52, lives: 200, out: null };

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } };
let toastT; const toast = (m) => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2800); };
const pc = (x, d = 0) => (x * 100).toFixed(d) + '%';
const amt = (a) => (a ? `<b class="${a > 0 ? 'good-t' : 'red-t'}">${a > 0 ? '+' : ''}${usd(a)}</b>` : '');
const btn = (act, v, label, off, cls = '') => `<button class="${cls}" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;

// ---- status, visible on every screen
function hud() {
  const count = {}; s.props.forEach((p) => { count[C.PROPS[p.type].name] = (count[C.PROPS[p.type].name] || 0) + 1; });
  const own = Object.entries(count).map(([n, c]) => (c > 1 ? `${c} × ${n}` : n)).join(', ') || 'none';
  const ops = Object.values(s.ops).filter(Boolean).map((o) => C.OPS[o.tier].name).join(', ') || 'none';
  const pos = s.market ? Object.entries(s.market.pos).map(([k, p]) => `${k} ${usd(Math.round(p.shares * s.market.price[k]))}`).join(', ') || 'none' : 'locked';
  return `<header class="hud"><div class="in"><div class="cash"><div><span>Clean cash</span><b class="big num">${usd(s.clean)}</b></div><div class="dirt"><span>Dirty cash</span><b class="big num">${usd(L.dirtyTotal(s))}</b></div></div>
   <div class="facts">${L.gateOwed(s) ? `<span>Due Sunday <b class="${s.clean < L.gateOwed(s) ? 'due' : ''}">${usd(L.gateOwed(s))}</b></span>` : ''}<span>Job <b>${s.quit ? 'quit' : s.job.wage ? `${s.job.title}, ${usd(s.job.wage)}/day` : 'unemployed'}</b></span><span>Property <b>${own}</b></span><span>Loans <b>${L.debt(s) ? usd(L.debt(s)) : 'none'}</b></span><span>Crime <b>${ops}</b></span><span>Stocks <b>${pos}</b></span></div>
   <div class="day"><b>${C.DAYS[L.weekday(s)]}</b>Week ${L.week(s)}, day ${s.day}</div></div></header>`;
}

function weekView() {
  const rents = s.props.reduce((t, p) => t + C.PROPS[p.type].rent * 7, 0), up = s.props.reduce((t, p) => t + C.PROPS[p.type].upkeep, 0), int = r2(L.debt(s) * C.LOAN.weekly), pay = r2(L.wage(s) * 7);
  const div = s.market ? r2(Object.entries(s.market.pos).reduce((t, [k, p]) => t + p.shares * s.market.price[k] * C.STOCK_CLASSES[C.STOCKS[k].cls].divDaily * 7, 0)) : 0;
  const left = 7 - L.weekday(s), fineDays = s.fineDays + (s.fine ? Math.min(left, s.fine.until - s.day) : 0), cut = r2((pay + rents) * C.FINE.cut * fineDays / 7);
  const bill = (n, a) => (a ? `<div class="bill"><span>${n}</span>${amt(a)}</div>` : '');
  const net = r2(pay + rents + div - up - int - cut - 140);
  const w = L.week(s), owed = L.gateOwed(s), share = Math.round(L.gateShare(s) * 100);
  const recent = s.log.slice(-9).reverse();
  return `<div class="cols"><section><h2>The Boss's cut</h2>${owed ? `<p class="big" style="font-size:32px">${usd(owed)}</p><p>Due Sunday night in clean cash, or Monday never comes. ${s.clean >= owed ? 'You have it.' : `You are ${usd(r2(owed - s.clean))} short.`}</p>${L.atGate(s) ? '' : `<p style="margin-top:10px">${btn('gate', '', 'Pay it early', s.clean < owed, 'pale')}</p>`}` : `<p>${w <= s.gate.from ? 'Nothing due this week. He starts collecting next Sunday.' : 'Paid for this week.'}</p>`}
    <div style="margin-top:12px">${[1, 2, 3].map((i) => `<div class="bill"><span>Week ${w + i}</span><b>${usd(L.gatePrice(s, w + i))}</b></div>`).join('')}</div>
    <p class="small soft" style="margin-top:8px">${share ? `This week's cut is ${share}% of your job's weekly take-home. ` : ''}It climbs to ${Math.round(C.GATE.cap * 100)}%, so wages alone will not cover it.</p></section>
    <section><h2>Next Monday, in ${left} day${left > 1 ? 's' : ''}</h2>
    ${bill('Wages, 7 days', pay)}${bill('Rent, if every renter behaves', rents)}${bill('Dividends, if prices hold', div)}${bill('Loan interest, due first', -int)}${bill('Property maintenance', -up)}${bill(`Fine, ${fineDays} day${fineDays > 1 ? 's' : ''} at half income`, -cut)}${bill('Base apartment', -140)}
    <div class="bill total"><span>Expected change</span>${amt(net) || '<b>$0</b>'}</div>
    ${Object.values(s.ops).filter(Boolean).map((o) => `<p class="small" style="margin-top:8px">${C.OPS[o.tier].name} has a ${pc(C.OPS[o.tier].bust)} chance of a bust on Monday, which would take ${usd(s.dirty[C.OPS[o.tier].slot])} as it stands.</p>`).join('')}
    ${int > s.clean ? `<p class="red-t" style="margin-top:8px"><b>You are short of the ${usd(int)} interest. Property will be seized.</b></p>` : ''}
   </section><section><h2>Your job</h2>${s.quit ? `<p>You quit as ${s.job.title}. The market is your day job now.</p>` : s.job.wage ? `<p class="lead">${s.job.title}, rolled on ${s.job.roll}. ${usd(s.job.wage)} a day, paid each Monday. Quitting is permanent, drops this week's wages, and opens the stock market.</p>${btn('askquit', '', 'Quit for good', false, 'red')}` : '<p>You rolled 0, so there is no wage, and no job to quit.</p>'}
    <h2 style="margin-top:28px">Net worth</h2><p class="big" style="font-size:32px">${usd(L.netWorth(s))}</p><p class="small soft">Clean cash, property and stock, less loans. Dirty cash not counted.</p>
    <p style="margin-top:20px">${btn('asknew', '', 'Start a new life', false, 'pale')}</p>
   </section><section><h2>Lately</h2><div class="log">${recent.map((l) => `<div><span>${l.text}</span>${amt(l.amount)}</div>`).join('')}</div></section></div>`;
}
function crimeView() {
  const group = (slot, title) => { const cur = s.ops[slot];
    return `<section><h2>${title}</h2>${cur ? `<div class="now"><h3>Running: ${C.OPS[cur.tier].name}</h3><p>${L.opReady(s, cur) ? `Earning ${usd(C.OPS[cur.tier].daily)} a day.` : `First money in ${cur.start + C.OPS[cur.tier].delay - s.day} day(s).`} ${usd(s.dirty[slot])} of its dirty cash is exposed to a bust.</p><p style="margin-top:10px">${btn('abandon', slot, 'Abandon, no refund', false, 'pale')}</p></div>` : ''}
    <div class="rows">${Object.entries(C.OPS).filter(([, o]) => o.slot === slot).map(([k, o]) => `<div class="row"><div class="grow"><b class="n">${o.name}</b><br><span class="small">${usd(o.daily)} dirty a day. ${pc(o.bust)} bust chance each Monday. ${o.delay ? `Pays after ${o.delay} day${o.delay > 1 ? 's' : ''}.` : 'Pays today.'}</span></div>${cur?.tier === k ? '<b>Running</b>' : btn('op', k, `${cur ? 'Switch' : 'Start'} for ${usd(o.cost)}`, s.clean < o.cost)}</div>`).join('')}</div></section>`; };
  return `<p class="lead">Dirty cash buys nothing until you bet it at the casino. A bust takes that operation's unspent dirty cash and halves wages and rent for 7 days, so wash it before Monday.</p><div class="cols">${group('drug', 'Drugs, one at a time')}${group('gun', 'Guns')}</div>`;
}
function propertyView() {
  const mine = s.props.map((p) => { const d = C.PROPS[p.type], room = r2(L.maxLoan(p) - p.loan);
    return `<div class="row"><div class="grow"><b class="n">${d.name}</b> <span class="small">sells for ${usd(d.price)}</span><br><span class="small">${p.loan ? `Owes ${usd(p.loan)}, ${usd(r2(p.loan * C.LOAN.weekly))} interest every Monday. ` : ''}Can borrow ${usd(room)} more.</span></div>
     <div class="form"><input id="loan${p.id}" inputmode="decimal" aria-label="Loan amount for ${d.name}" placeholder="Amount" value="${p.loan ? '' : room}">${btn('borrow', p.id, 'Borrow', !room)}${btn('repay', p.id, 'Repay', !p.loan, 'pale')}${btn('sell', p.id, 'Sell', false, 'pale')}</div></div>`; }).join('');
  return `<div class="cols"><section><h2>For sale</h2><div class="rows">${Object.entries(C.PROPS).map(([k, d]) => `<div class="row"><div class="grow"><b class="n">${d.name}</b><br><span class="small">${usd(d.rent * 7)} rent a week. ${pc(d.badRenter)} chance of a ${usd(d.repair)} repair.${d.upkeep ? ` ${usd(d.upkeep)} weekly maintenance.` : ''}</span></div>${btn('buy', k, `Buy for ${usd(d.price)}`, s.clean < d.price)}</div>`).join('')}</div></section>
   <section><h2>Yours</h2>${mine ? `<div class="rows">${mine}</div>` : '<p>Nothing yet. Property sells back for exactly what you paid, any day.</p>'}<p class="small soft" style="margin-top:12px">Loans go up to 60% of the price at 8% a week. Miss one Monday's interest and the property is seized.</p></section></div>`;
}
function marketView() {
  if (!s.market) return `<section><h2>The market is closed to you</h2><p class="lead">${s.job.wage ? 'It opens when you quit your job. That is permanent: no more wages, ever.' : 'It opens only to people who quit a job, and you rolled unemployed.'}</p>${s.job.wage ? btn('askquit', '', 'Quit for good', false, 'red') : ''}</section>`;
  return `<p class="lead">Prices move only on Monday. In between, you trade at the locked price.</p><div class="cols">${Object.entries(C.STOCK_CLASSES).map(([ck, c]) => { const m = c.table.map((x) => x[0]);
    return `<section><h2>${c.name}</h2><p class="small">Moves ${pc(Math.min(...m))} to +${pc(Math.max(...m))} a week. ${c.divDaily ? `Pays ${pc(c.divDaily * 7, 2)} a week in dividends.` : 'No dividend.'}</p><div class="rows" style="margin-top:10px">${Object.entries(C.STOCKS).filter(([, x]) => x.cls === ck).map(([k, x]) => { const p = s.market.pos[k], ch = s.market.last[k], val = p ? r2(p.shares * s.market.price[k]) : 0;
      return `<div class="row"><div class="grow"><b class="n">${k}</b> ${x.name}<br><span class="small">${p ? `You hold ${usd(val)}, ${val >= p.cost ? 'up' : 'down'} ${usd(Math.abs(r2(val - p.cost)))}` : 'None held'}</span></div><div class="amt">${usd(s.market.price[k])}${ch === undefined ? '' : ` <span class="${ch < 0 ? 'red-t' : 'good-t'}">${ch >= 0 ? '+' : ''}${pc(ch)}</span>`}</div><div class="form" style="flex:1 1 100%"><input id="st${k}" inputmode="decimal" placeholder="Dollars" aria-label="Dollars of ${k}">${btn('bstock', k, 'Buy', s.clean <= 0)}${btn('sstock', k, 'Sell', !p, 'pale')}${btn('sall', k, 'Sell all', !p, 'pale')}</div></div>`; }).join('')}</div></section>`; }).join('')}</div>`;
}
function ledgerView() {
  let o = '', last = 0;
  for (const l of s.log.slice(-400).reverse()) { if (l.day !== last) { o += `<h3>${C.DAYS[(l.day - 1) % 7]}, day ${l.day}</h3>`; last = l.day; } o += `<div><span>${l.step ? `<b>${STEPS[l.step]}.</b> ` : ''}${l.text}</span>${amt(l.amount)}</div>`; }
  return `<section style="max-width:860px"><h2>Ledger</h2><p class="small soft">Newest day first. Life seed ${s.seed}. Shows the last 400 entries.</p><div class="log">${o}</div></section>`;
}
function labView() {
  const r = lab.out;
  return `<section><h2>Economy lab</h2><p class="lead">Runs scripted lives through the same rules and shows where their net worth lands. Your own life is not touched.</p>
   <div class="ctl"><label>Strategy<select id="lbot">${Object.entries(BOTS).map(([k, b]) => `<option value="${k}" ${k === lab.bot ? 'selected' : ''}>${b.name}</option>`).join('')}</select></label><label>Weeks<input id="lweeks" type="number" min="4" max="260" value="${lab.weeks}"></label><label>Lives<input id="llives" type="number" min="10" max="500" value="${lab.lives}"></label>${btn('lab', '', 'Run')}</div>
   ${r ? `<h3 style="margin-bottom:10px">${BOTS[r.bot].name}: ${pc(r.rows.at(-1).alive)} still alive after ${r.rows.length - 1} weeks, median ${usd(Math.round(r.rows.at(-1).mid))}</h3><div class="chart"><svg id="chart" role="img" aria-label="Net worth by week, median line with 10th to 90th percentile band"></svg></div><p class="small soft" style="margin-top:6px">Line: median life. Band: 10th to 90th percentile. Net worth leaves out dirty cash and counts as $0 once a life ends. Scripts never pay repairs.</p>
   <details><summary>Show as a table</summary><table><thead><tr><th>Week</th><th>10th</th><th>Median</th><th>90th</th><th>Alive</th></tr></thead><tbody>${r.rows.map((x, i) => (i % Math.ceil(r.rows.length / 14) && i !== r.rows.length - 1 ? '' : `<tr><td>${i}</td><td>${usd(Math.round(x.lo))}</td><td>${usd(Math.round(x.mid))}</td><td>${usd(Math.round(x.hi))}</td><td>${pc(x.alive)}</td></tr>`)).join('')}</tbody></table></details>` : ''}
   <h2 style="margin-top:32px">Fast-forward your life</h2><p class="lead">Skips ahead for real. Operations keep running, dirty cash stays unwashed, repairs go unpaid, and the Boss is paid each Sunday. It stops if you cannot pay him.</p><div class="form">${[4, 12, 52].map((w) => btn('ff', w, `${w} weeks`, false, 'pale')).join('')}</div></section>`;
}
function drawChart() {
  const svg = $('#chart'); if (!svg || !lab.out) return;
  const rows = lab.out.rows, W = svg.clientWidth, H = 300, l = 62, b = 26, max = Math.max(1, ...rows.map((r) => r.hi)), raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) * mag, top = Math.ceil(max / step) * step;
  const x = (i) => l + i * (W - l - 12) / (rows.length - 1), y = (v) => 10 + (H - b - 10) * (1 - Math.max(0, v) / top), line = (k) => rows.map((r, i) => `${x(i).toFixed(1)} ${y(r[k]).toFixed(1)}`);
  const short = (v) => '$' + (v >= 1e6 ? +(v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? +(v / 1e3).toFixed(1) + 'k' : v);
  let g = ''; for (let v = 0; v <= top + 1e-6; v += step) g += `<line x1="${l}" x2="${W - 12}" y1="${y(v)}" y2="${y(v)}" stroke="#dbe8e6"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="#47626a">${short(v)}</text>`;
  svg.innerHTML = `${g}<path d="M${line('hi').join('L')}L${line('lo').reverse().join('L')}Z" fill="#0b5563" opacity=".16"/><path d="M${line('mid').join('L')}" fill="none" stroke="#0b5563" stroke-width="2.5"/><text x="${l}" y="${H - 6}" font-size="13" fill="#47626a">Start</text><text x="${W - 12}" y="${H - 6}" text-anchor="end" font-size="13" fill="#47626a">Week ${rows.length - 1}</text><line id="hair" y1="10" y2="${H - b}" stroke="#10272d" visibility="hidden"/>`;
  svg.onpointermove = (e) => { const i = Math.max(0, Math.min(rows.length - 1, Math.round((e.clientX - svg.getBoundingClientRect().left - l) / (W - l - 12) * (rows.length - 1)))), r = rows[i], h = $('#hair'); h.setAttribute('x1', x(i)); h.setAttribute('x2', x(i)); h.setAttribute('visibility', 'visible');
    let t = $('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; svg.parentNode.append(t); }
    t.innerHTML = `<b>${usd(Math.round(r.mid))}</b> median<br>${usd(Math.round(r.lo))} to ${usd(Math.round(r.hi))}<br>Week ${i}`; t.style.left = (x(i) > W / 2 ? x(i) - t.offsetWidth : x(i) + 26) + 'px'; };
  svg.onpointerleave = () => { $('.tip')?.remove(); $('#hair')?.setAttribute('visibility', 'hidden'); };
}

function gateBar() {
  if (!L.atGate(s) || s.clean >= L.gateOwed(s)) return '';
  const short = r2(L.gateOwed(s) - s.clean), more = r2(L.canRaise(s) - s.clean);
  return `<div class="alert"><p><b>You are ${usd(short)} short for the Boss.</b> ${more > 0 ? `You have ${usd(more)} more in dirty cash, property and stock to sell, borrow on or gamble.` : s.clean > 0 ? 'All you can do is try to win it at the casino.' : 'There is nothing left to sell or bet.'}</p>${btn('giveup', '', 'Give up this life', false, 'red')}</div>`;
}
async function funeral() {
  const w = L.week(s); let best = 0;
  try { best = +localStorage.getItem(KEY + '-best') || 0; localStorage.setItem(KEY + '-best', Math.max(best, w)); } catch { /* no storage, no record */ }
  await ask(`<h2>The Boss collects</h2><p style="margin-top:10px">You owed ${usd(L.gateOwed(s))} and did not have it. You made it to week ${w}${s.job.wage ? ` as ${s.job.title}` : ' without a job'}.</p><p style="margin-top:8px"><b>${w > best ? 'That is your longest life so far.' : `Your longest life is ${best} weeks.`}</b></p>`, [['y', 'Spin for a new life']]);
  await begin();
}

const VIEWS = { week: weekView, crime: crimeView, property: propertyView, market: marketView, ledger: ledgerView, lab: labView };
function draw() {
  const f = document.activeElement, keep = app.contains(f) && f.dataset?.act ? [f.dataset.act, f.dataset.v] : null, sx = $('.street')?.scrollLeft || 0, nx = $('nav .in')?.scrollLeft || 0;
  if (s.casino.inside) app.innerHTML = T.floor(s);
  else {
    app.innerHTML = `${hud()}<div class="wrap"><div class="street"></div><h1 class="title">Clean Money</h1></div>
     <nav aria-label="Sections"><div class="in">${Object.entries(TABS).map(([k, n]) => `<button data-act="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</div></nav>
     <main class="in">${gateBar()}${s.fine ? `<div class="alert"><p><b>Fined until day ${s.fine.until}.</b> Wages and rent earned meanwhile are halved.</p>${btn('fine', '', `Pay ${usd(C.FINE.buyout)} to end it`, s.clean < C.FINE.buyout, 'red')}</div>` : ''}${VIEWS[tab]()}</main>
     <div class="daybar"><div class="in">${btn('enter', '', 'Casino', false, 'red')}${L.atGate(s) ? btn('gate', '', `Pay ${usd(L.gateOwed(s))} to open Monday`, s.clean < L.gateOwed(s)) : btn('day', '', 'Next day') + btn('monday', '', L.gateOwed(s) ? 'To Sunday' : 'To Monday')}</div></div>`;
    paintStreet(sx); drawChart();
  }
  if ($('nav .in')) $('nav .in').scrollLeft = nx;
  if (keep) [...app.querySelectorAll('[data-act]')].find((e) => e.dataset.act === keep[0] && e.dataset.v === keep[1])?.focus({ preventScroll: true });
  save();
}
function paintStreet(sx = $('.street')?.scrollLeft || 0) { const el = $('.street'); if (!el) return; el.innerHTML = street(s, el.clientWidth, Math.max(220, Math.min(330, innerHeight * .34))); el.scrollLeft = sx; }

// ---- dialogs
function ask(html, buttons, toEnd) { // resolves with the pressed button's value
  return new Promise((ok) => {
    const back = document.activeElement;
    modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}<div class="foot">${buttons.map(([v, l, c = '', off]) => `<button class="${c}" data-m="${v}" ${off ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>`;
    app.inert = true; const sh = modal.firstChild; modal.querySelector('.foot button:not(:disabled)').focus({ preventScroll: true }); sh.scrollTop = toEnd ? sh.scrollHeight : 0;
    modal.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; modal.innerHTML = ''; app.inert = false; back?.isConnected && back.focus(); ok(b.dataset.m); };
  });
}
const steps = (lines) => [1, 2, 3, 4, 5].map((n) => { const x = lines.filter((l) => l.step === n); return x.length ? `<div class="step"><h3>${n}. ${STEPS[n]}</h3><div class="log">${x.map((l) => `<div><span>${l.text}</span>${amt(l.amount)}</div>`).join('')}</div></div>` : ''; }).join('');

async function nextDay() {
  const before = s.clean, run = L.advance(s); let r = run.next();
  const today = () => s.log.filter((l) => l.day === s.day);
  while (!r.done) { // nothing is saved until Monday is finished, so a reload replays the same rolls
    const q = r.value, d = C.PROPS[q.prop.type];
    const a = await ask(`<h2>Monday, week ${L.week(s)}</h2>${steps(today())}<div class="step"><h3>Bad renter at the ${d.name}</h3><p>The repair costs ${usd(q.cost)} and you have ${usd(s.clean)}. Skip it and you keep the property, but lose this week's ${usd(q.rent)} rent.</p></div>`, [['skip', 'Skip the repair', ''], ['pay', `Pay ${usd(q.cost)}`, 'pale', !q.canPay]], true);
    r = run.next(a === 'pay');
  }
  save();
  if (L.weekday(s) === 0) { const diff = r2(s.clean - before); await ask(`<h2>Monday, week ${L.week(s)}</h2>${steps(today())}<div class="bill total" style="margin-top:16px"><span>Clean cash ${usd(s.clean)}</span>${amt(diff) || '<b>no change</b>'}</div>`, [['ok', 'Start the week']]); }
}
async function begin() {
  s = L.newLife(crypto.getRandomValues(new Uint32Array(1))[0]); tab = 'week'; draw();
  const p = ask(`<div class="start"><h2>Spin for your job</h2><p>0 leaves you unemployed with $2,000. 1 to 36 pays $100 to $700 a day. From week 2 the Boss wants a growing cut every Sunday, and wages will not cover it for long.</p><div id="jw">${wheel(0)}</div><p id="jr" class="big" style="font-size:22px;min-height:52px"></p></div>`, [['ok', 'Take it']]);
  const b = modal.querySelector('[data-m]'); b.disabled = true;
  await T.spinTo(modal.querySelector('.spin'), 0, s.job.roll);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#jw').innerHTML = wheel(-K.WHEEL.indexOf(s.job.roll) * 360 / 37);
  $('#jr').textContent = s.job.roll ? `${s.job.roll}: ${s.job.title}, ${usd(s.job.wage)} a day` : `0: unemployed, with ${usd(2000)}`;
  b.disabled = false; b.focus(); await p;
}

const field = (id) => { const v = r2(+$('#' + id).value.replace(/[$,]/g, '')); if (!(v > 0)) throw new Error('Enter an amount above zero.'); return v; };
const ACT = {
  tab: (v) => { tab = v; }, enter: () => { K.enter(s); scrollTo(0, 0); },
  op: async (v) => { const c = s.ops[C.OPS[v].slot]; if (c && await ask(`<h2>Switch to ${C.OPS[v].name}?</h2><p style="margin-top:8px">You abandon ${C.OPS[c.tier].name} with no refund and pay ${usd(C.OPS[v].cost)}.</p>`, [['y', 'Switch'], ['n', 'Keep it', 'pale']]) !== 'y') return; L.startOp(s, v); },
  abandon: async (v) => { if (await ask(`<h2>Abandon ${C.OPS[s.ops[v].tier].name}?</h2><p style="margin-top:8px">No refund. You keep its dirty cash, and a bust can no longer reach it.</p>`, [['y', 'Abandon', 'red'], ['n', 'Keep it', 'pale']]) === 'y') L.abandonOp(s, v); },
  fine: () => L.payFine(s), buy: (v) => L.buyProp(s, v), sell: (v) => L.sellProp(s, +v),
  borrow: (v) => L.borrow(s, +v, field('loan' + v)), repay: (v) => L.repay(s, +v, field('loan' + v)),
  bstock: (v) => L.buyStock(s, v, field('st' + v)), sstock: (v) => L.sellStock(s, v, field('st' + v)), sall: (v) => L.sellStock(s, v, Infinity),
  askquit: async () => { if (await ask(`<h2>Quit for good?</h2><p style="margin-top:8px">You lose ${usd(s.job.wage)} a day forever, including the days worked since Monday. The stock market opens.</p>`, [['y', 'Quit', 'red'], ['n', 'Stay', 'pale']]) === 'y') { L.quitJob(s); tab = 'market'; } },
  asknew: async () => { if (await ask('<h2>Start over?</h2><p style="margin-top:8px">This life is erased and you spin for a new job.</p>', [['y', 'New life', 'red'], ['n', 'Keep playing', 'pale']]) === 'y') await begin(); },
  day: nextDay, monday: async () => { do await nextDay(); while (L.weekday(s) !== 0 && !L.atGate(s)); },
  gate: () => { const early = !L.atGate(s); L.payGate(s); if (!early) return nextDay(); },
  giveup: async () => { if (await ask('<h2>Give up this life?</h2><p style="margin-top:8px">You cannot pay, so it ends here and you spin again.</p>', [['y', 'Give up', 'red'], ['n', 'Keep trying', 'pale']]) === 'y') { L.endLife(s); save(); await funeral(); } },
  ff: (v) => { const a = L.netWorth(s); let i = 0; for (; i < v * 7; i++) { if (L.atGate(s)) { if (s.clean < L.gateOwed(s)) break; L.payGate(s); } L.advanceAuto(s); } toast(`${i < v * 7 ? 'Stopped: you cannot pay the Boss.' : `${v} weeks later.`} Net worth ${usd(a)} to ${usd(L.netWorth(s))}.`); },
  lab: async () => {
    const lim = (id, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+$(id).value) || lo));
    Object.assign(lab, { bot: $('#lbot').value, weeks: lim('#lweeks', 4, 260), lives: lim('#llives', 10, 500) });
    $('[data-act=lab]').textContent = 'Running…'; await new Promise((f) => setTimeout(f, 30));
    lab.out = { bot: lab.bot, rows: simulate(lab.bot, lab.weeks, lab.lives, 1) };
  },
};
async function press(el) {
  if (running) return; running = true;
  const { act, v } = el.dataset;
  try {
    if (T.isCasino(act)) { const r = await T.act(s, act, v, draw, save); if (r) toast(`You leave ${r.diff >= 0 ? 'up' : 'down'} ${usd(Math.abs(r.diff))}. ${usd(r.out)} is clean.`); }
    else if (ACT[act]) { await ACT[act](v); draw(); }
  } catch (e) { toast(e.message); } finally { running = false; }
}
app.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) press(el); });
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('a[data-act]')) { e.preventDefault(); press(e.target); } });
app.addEventListener('input', (e) => { if (e.target.id === 'bet') T.onInput(e.target); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (s && !s.casino.inside) { paintStreet(); drawChart(); } }, 120); });

async function start(data) {
  try { s = data?.s || JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
  if (s) { s.gate ??= { from: L.week(s), paid: 0 }; s.over ??= false; } // lives saved before the gate existed get a free week
  if (data?.tab) tab = data.tab;
  window.claude?.hot?.snapshot?.(() => ({ s, tab }));
  if (s?.v === 1 && !s.over) draw(); else { running = true; try { await begin(); draw(); } finally { running = false; } }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
