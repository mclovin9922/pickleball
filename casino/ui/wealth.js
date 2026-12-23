// Rentals, the market and the family pages.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as Es from '../engine/estate.js';
import * as Mk from '../engine/market.js';
import * as K from '../engine/kin.js';
import * as F from '../engine/family.js';
import { portrait, figure, bust } from './avatar.js';
import { act, meter, skillBars } from './you.js';
import { nice } from './crew.js';

const { usd, r2 } = L, pc = (x) => +(x * 100).toFixed(2) + '%', esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PER = 6;
export function rentals(s, sel) {
  const ids = Object.keys(C.PROPS), page = Math.floor(ids.indexOf(sel.prop) / PER), pages = Math.ceil(ids.length / PER), d = C.PROPS[sel.prop], mine = s.props.filter((p) => p.type === sel.prop), p = mine[sel.nth = Math.min(sel.nth, Math.max(0, mine.length - 1))], room = p ? Math.max(0, r2(L.maxLoan(p) - p.loan)) : 0, cost = p && Es.redoCost(p);
  const all = s.props.reduce((t, x) => t + (x.broken ? 0 : Es.rentOf(s, x)), 0);
  return ['Rentals', `<div class="tiles firms">${ids.slice(page * PER, page * PER + PER).map((k) => { const n = s.props.filter((q) => q.type === k); return `<button data-act="pick" data-v="prop:${k}" aria-pressed="${k === sel.prop}" class="${n.length ? 'got' : ''}"><b>${C.PROPS[k].name}</b><span>${n.some((q) => q.broken) ? 'Broken' : n.length ? `${n.length} owned` : nice(C.PROPS[k].down)}</span></button>`; }).join('')}</div>
    <div class="pager">${act('ppage', ids[(page - 1) * PER] || '', 'Cheaper', !page, 'pale')}<p>${s.props.length ? `${s.props.length} owned, ${nice(Math.round(all))} a week` : 'Rent comes in every Monday.'}</p>${act('ppage', ids[(page + 1) * PER] || '', 'Dearer', page >= pages - 1, 'pale')}</div>
    <div class="detail">${p ? '' : `<h3>${d.name}</h3><p>${d.value > d.down ? `Worth ${nice(d.value)}. ${nice(d.down)} down, and the tenants cover the mortgage.` : `${usd(d.down)}, and it is yours.`} Clears about ${usd(d.rent - d.upkeep)} a week.</p><p>Something breaks ${pc(d.breaks)} of weeks, and costs ${nice(d.repair)} to fix.</p>`}
    ${p ? `<div class="own"><div><b>${mine.length > 1 ? `${d.name} ${sel.nth + 1} of ${mine.length}` : d.name}: ${Es.REDO.names[p.redo || 0].toLowerCase()}</b>${mine.length > 1 ? act('nth', '', 'Next one', false, 'pale') : ''}</div><p>${p.broken ? '<b class="red-t">Broken. No rent until it is fixed.</b>' : `Clears <b>${usd(Math.round(Es.rentOf(s, p)))}</b> a week, and would sell for ${nice(Math.round(Es.worth(p) - p.loan))}.`}${p.loan ? ` Owes ${usd(p.loan)}, ${usd(r2(p.loan * L.loanRate(s)))} interest each Monday.` : ''}</p>
      <div class="tabs2 three">${Object.entries(Es.ASK).map(([k, [n, m]]) => `<button data-act="setask" data-v="${p.id}:${k}" aria-pressed="${(p.ask || 'fair') === k}">${n} rent<small>${{ low: 'Fewer repairs', fair: 'Normal', high: 'Empty 1 in 10' }[k]}</small></button>`).join('')}</div>
      <div class="acts">${p.broken ? act('repair', p.id, `Fix, ${nice(d.repair)}`, s.clean < d.repair) : act('redo', p.id, cost ? `Renovate, ${nice(cost)}` : 'Fully renovated', !cost || s.clean < cost)}${act('borrow', p.id, room ? `Borrow ${nice(room)}` : 'Fully borrowed', !room, 'pale')}${p.loan ? act('repay', p.id, `Repay ${nice(Math.min(p.loan, Math.floor(s.clean)))}`, s.clean < 1, 'pale') : ''}${act('asksell', p.id, 'Sell', false, 'pale')}</div></div>` : ''}</div>`,
  `${act('buy', sel.prop, `Buy ${p ? 'another' : 'it'} for ${nice(d.down)}`, s.clean < d.down, 'main')}${s.props.length ? act('agent', s.agent ? '' : 1, s.agent ? 'Let the agent go' : `Hire an agent, ${pc(Es.AGENT)}`, false, 'pale') : ''}`];
}

/** Twenty-six weeks of one price. One series, so no legend: the ends and the highest point are labelled. */
export function chart(s, k) {
  const h = s.market.hist[k], W = 600, H = 120, lo = Math.min(...h), hi = Math.max(...h), span = hi - lo || hi || 1, x = (i) => 8 + i * (W - 92) / Math.max(1, h.length - 1), y = (v) => 14 + (hi - v) / span * (H - 28), end = h.at(-1);
  if (h.length < 2) return '<div class="chartbox none"><p>Prices move every Monday. The chart starts then.</p></div>';
  return `<div class="chartbox" data-chart="${h.join()}"><div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M8 ${y(lo)}H${W - 84}M8 ${y(hi)}H${W - 84}" stroke="#3a4d54" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="M${h.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#6bb3bd" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
    <i class="dot" style="left:${x(h.length - 1) / W * 100}%;top:${y(end) / H * 100}%"></i><b style="top:${y(end) / H * 100}%">${usd(end)}</b></div><span class="read" role="img" aria-label="${h.length} weeks: from ${usd(h[0])} to ${usd(end)}, low ${usd(lo)}, high ${usd(hi)}">Low ${usd(lo)}, high ${usd(hi)}, last ${h.length} weeks</span></div>`;
}
/** Reads the price under the pointer. */
export function readChart(box, clientX) {
  const h = box.dataset.chart.split(',').map(Number), r = box.getBoundingClientRect(), f = ((clientX - r.left) / r.width * 600 - 8) / 508, i = Math.max(0, Math.min(h.length - 1, Math.round(f * (h.length - 1)))), ago = h.length - 1 - i;
  box.querySelector('.read').textContent = `${usd(h[i])}, ${ago ? `${ago} week${ago > 1 ? 's' : ''} ago` : 'now'}`;
}
export function stocks(s, sel, look) {
  if (!s.market) return ['Stocks', `<div class="split"><div class="pic">${figure(s.who, look)}</div><div class="say"><h3>The floor is for free people</h3><p>The market opens the day you quit, and quitting takes ${usd(C.FREEDOM.cash)} clean in the bank.</p><p>You have ${usd(Math.floor(s.clean))}.</p><p>Twelve companies, news that is usually right, and the chance to bet on a fall.</p></div></div>`];
  const m = s.market, k = sel.stock, x = C.STOCKS[k], c = C.STOCK_CLASSES[x.cls], pos = m.pos[k], v = pos ? r2(pos.shares * m.price[k]) : 0, sh = m.short[k], sv = sh ? Mk.shortValue(s, k) : 0, cash = Math.floor(s.clean), cyc = Mk.CYCLES[m.cycle], tip = Mk.tipped(s) ? m.next[k] : null, arrow = (n) => `${n >= 0 ? '▲' : '▼'} ${pc(Math.abs(n))}`;
  return ['Stocks', `<div class="news1"><b>${cyc[0]}.</b> ${m.news ? `${m.news.text}.` : cyc[2]}</div>
    <div class="tiles firms four3">${Object.keys(C.STOCKS).map((q) => { const ch = m.last[q]; return `<button data-act="pick" data-v="stock:${q}" aria-pressed="${q === k}" class="${m.pos[q] || m.short[q] ? 'got' : ''}"><b>${q} ${nice(m.price[q])}</b><span>${ch === undefined ? C.STOCK_CLASSES[C.STOCKS[q].cls].name : arrow(ch)}</span></button>`; }).join('')}</div>
    ${chart(s, k)}
    <div class="detail"><p><b>${x.name}.</b> ${c.name}, ${pc(Math.min(...c.table.map((q) => q[0])))} to +${pc(Math.max(...c.table.map((q) => q[0])))} a week.${c.div ? ` Pays ${pc(c.div)}.` : ''} ${tip !== null ? `<b class="good-t">Crane’s tip: ${arrow(tip)} on Monday.</b>` : ''}</p><p>${pos ? `You hold <b>${usd(v)}</b>, ${v >= pos.cost ? 'up' : 'down'} ${usd(Math.abs(r2(v - pos.cost)))}. ` : ''}${sh ? `Your bet on a fall is worth <b>${usd(sv)}</b>, from ${usd(sh.stake)}.` : pos ? '' : 'You hold none. A bet on a fall pays when the price drops.'}</p>
    <div class="acts tri">${act('bstock', .25, `<b>Buy 25%</b><small>${nice(Math.floor(cash * .25))}</small>`, cash < 4)}${act('bstock', 1, `<b>Buy max</b><small>${nice(cash)}</small>`, cash < 1)}${act('sstock', 1, `<b>Sell all</b><small>${nice(v)}</small>`, !pos, 'pale')}${act('sstock', .5, `<b>Sell half</b><small>${nice(r2(v / 2))}</small>`, !pos, 'pale')}${sh ? act('uncover', k, `<b>Close the bet</b><small>${nice(sv)}</small>`, false, 'red') + '<span></span>' : act('short', .1, `<b>Bet on a fall</b><small>${nice(Math.floor(cash * .1))}</small>`, cash < 10, 'red') + act('short', .5, `<b>Bet big</b><small>${nice(Math.floor(cash * .5))}</small>`, cash < 10, 'red')}</div></div>`];
}

export function family(s, sel, look) {
  const p = s.partner, all = K.kids(s), t = p ? (sel.fam === 'kids' && !all.length ? 'us' : sel.fam) : 'kids'; if (!p && !all.length) return ['Family', '<div class="detail"><p>There is nobody here but you.</p></div>'];
  const tab = (k, n, sub, off) => `<button data-act="pick" data-v="fam:${k}" aria-pressed="${t === k}" ${off ? 'disabled' : ''}>${n}<small>${sub}</small></button>`, tabs = `<div class="tabs2 three">${tab('us', p ? p.name : 'Nobody', p ? (p.married ? `Your ${F.spouse(s)}` : 'Seeing you') : 'Single', !p)}${tab('dates', 'Dates', p ? `${p.dates || 0} so far` : 'None', !p)}${tab('kids', 'Children', all.length ? `${all.length}` : 'None yet', !all.length)}</div>`;
  if (t === 'kids') {
    const i = Math.min(+sel.child || 0, all.length - 1), k = all[i], at = K.stage(s, k), [stage, next] = [K.STAGES[at][1], K.STAGES[at + 1]], late = L.tasks(s).length > 0 || s.evening || L.hoursLeft(s) < 1 || k.out === s.day;
    return ['Family', `${tabs}${all.length > 1 ? `<div class="tabs2 three">${all.map((q, n) => `<button data-act="pick" data-v="child:${n}" aria-pressed="${n === i}">${esc(q.name)}<small>${n ? K.STAGES[K.stage(s, q)][1] : 'Your heir'}</small></button>`).join('')}</div>` : ''}
      <div class="rank"><div class="face-lg">${portrait(k.look, { mood: 75 })}</div><div><h3>${esc(k.name)}, ${stage.toLowerCase()}</h3><p>${i ? '' : 'Carries on if you die, with these skills. '}${next ? `${next[1]} in ${next[0] - K.weeksOld(s, k)} weeks.` : K.ROLES[k.role || 'none'] + '.'}</p></div></div>
      ${skillBars(K.kidSkill(k))}
      ${at === 0 ? '<p>Mostly sleeps. So could you, if they let you.</p>' : at < 3 ? `<div class="acts grid2">${Object.entries(K.OUTINGS).map(([q, [n, sk]]) => act('outing', `${i}:${q}`, `<b>${n}</b><small>+${sk}, 1 hour</small>`, late)).join('')}</div><div class="tabs2 three">${K.SCHOOL.map(([n, c], q) => `<button data-act="school" data-v="${i}:${q}" aria-pressed="${(k.school || 0) === q}">${n}<small>${c ? `${usd(c)} a week` : 'Free'}</small></button>`).join('')}</div>` : `<div class="tabs2 three">${[['none', 'Own life', 'No bonus'], ['firm', 'Companies', '+profit'], ['crew', 'The crew', '+crime pay']].map(([q, n, sub]) => `<button data-act="role" data-v="${i}:${q}" aria-pressed="${(k.role || 'none') === q}">${n}<small>${sub}</small></button>`).join('')}</div>`}`,
    `${i ? act('heir', i, `Make ${esc(k.name)} your heir`, false, 'main') : ''}${p && K.canHaveMore(s) ? act('another', '', 'Have another child', false, i ? '' : 'main') : ''}`];
  }
  K.flesh(s); const step = F.nextStep(s), next = C.MOTION[p.level + 1]?.name, full = s.evening || L.hoursLeft(s) < C.EVENING_HOURS || L.tasks(s).length > 0;
  const bond = `<div class="mood bond"><i style="width:${p.bond}%" class="${p.bond < C.FAMILY.warn ? 'low' : ''}"></i></div>`;
  if (t === 'dates') return ['Family', `${tabs}${bond}<div class="acts grid2">${Object.entries(K.DATES).map(([k, x]) => { const c = K.datePrice(s, k), seen = p.known.includes(k), tag = seen ? (p.likes.includes(k) ? 'Loves this' : p.hates === k ? 'Hates this' : 'Likes it') : 'Never tried'; return act('dateout', k, `<b>${x.name}</b><small>${c ? nice(c) : 'Free'}. ${tag}</small>`, full || s.clean < c); }).join('')}</div>
    <p class="soft">${full ? 'A date takes a whole evening, after work.' : `${p.name} loves two of these, and hates one. Talking helps you find out which.`}</p>`, ''];
  return ['Family', `${tabs}<div class="stand short">${bust(s.who, look)}${bust(p.look, { mood: 40 + p.bond / 2 })}</div>
    <div class="detail">${bond}<p>${p.name} works as a ${p.work}${p.married && p.wage ? `, and brings home ${usd(p.wage)} a week` : ''}. Love fades daily, faster with mood under ${C.FAMILY.mood}${p.floor ? ` or Motion below ${C.MOTION[p.floor].name}` : ''}.</p>
    <p>${p.married ? `Half the tax, 10% more income. ${s.kid ? '' : `${next ? `Reach ${next}` : 'Four more weeks'} together and there may be a child.`} If it dies, ${p.name} leaves with half of what you own.` : step ? 'You could ask.' : `${next ? `Reach ${next}` : 'Give it four weeks'} together and you could marry.`}</p></div>
    <div class="acts grid2">${act('talk', '', `<b>Ask about their day</b><small>${p.talked === s.day ? 'Done today' : 'Free'}</small>`, p.talked === s.day)}${act('gift', '', `<b>Bring a gift</b><small>${p.gift === L.week(s) ? 'Done this week' : nice(K.giftCost(s))}</small>`, p.gift === L.week(s) || s.clean < K.giftCost(s))}${p.married ? act('back2', '', `<b>Back their career</b><small>${(p.backed || 0) >= 6 ? 'At the top' : `${nice(K.backCost(s))}, raises their pay`}</small>`, (p.backed || 0) >= 6 || s.clean < K.backCost(s)) : ''}</div>`,
  `${step === 'marry' ? act('propose', '', 'Propose', false, 'main') : ''}${act('leave1', '', p.married ? 'Divorce' : 'Break it off', false, 'pale')}`];
}
export { meter };
