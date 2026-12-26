// The bureau on a screen: the case, tonight's missions, the task force, your badge, and a page nobody else can see.
import * as B from '../engine/bureau.js';
import { usd } from '../engine/life.js';

const btn = (a, v, l, off, c = 'main') => `<button class="${c}" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${l}</button>`, cap = (t) => t[0].toUpperCase() + t.slice(1);
const bar = (n, cls = '', tick = 0) => `<div class="mood ${cls}"><i style="width:${n}%"></i>${tick ? `<u style="left:${tick}%"></u>` : ''}</div>`, nice = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `$${Math.round(n / 1e3)}K` : usd(n));
const tile = (act, v, name, sub, o = {}) => `<button data-act="${act}" data-v="${v}" ${o.off ? 'disabled' : ''} ${o.on !== undefined ? `aria-pressed="${o.on}"` : ''} class="${o.cls || ''}"><b>${name}</b><span>${sub}</span></button>`;
export const line = (s) => { const c = s.bureau.on; return !B.noBig(s) ? 'The big one is ready' : !c ? 'Pick a case' : B.canRaid(s) ? 'Ready to raid' : `${c.ev} evidence`; };
const LEFT = { seen: '#5f8f86', said: '#dba04f', paper: '#8f6a8a' };

function theCase(s, sel) {
  const b = s.bureau, c = b.on;
  if (!c) { const i = Math.min(2, +sel.lead || 0), l = b.leads[i], q = B.CASES[l.k], t = B.traitOf(l); return [`<div class="tiles">${b.leads.map((x, k) => tile('pick', `lead:${k}`, B.CASES[x.k].name, `${nice(B.worth(s, x))}${x.t ? `, ${B.traitOf(x).name.toLowerCase()}` : ''}`, { on: k === i })).join('')}</div><div class="detail"><h3>${q.name}</h3><p>${q.at[l.size]}</p><p><b>${B.SIZES[l.size]}</b>, with about ${usd(B.worth(s, l))} inside.</p><p><b>${t.name}.</b> ${t.line}</p>${b.tip ? `<p>You already have ${b.tip} evidence for whichever you open.</p>` : ''}<p class="soft">At ${B.READY} evidence you can get a warrant, or let them walk and see who they work for.</p></div>`, btn('opencase', i, 'Open the file')]; }
  const q = B.CASES[c.k], no = B.noRaid(s), grow = B.canGrow(s), t = B.traitOf(c), sum = Math.max(1, c.mix.seen + c.mix.said + c.mix.paper), short = Object.keys(B.KINDS).filter((k) => c.mix[k] < B.ENOUGH);
  return [`<div class="detail case"><h3>${q.name}</h3><p>${B.SIZES[c.size]}, about <b>${usd(B.worth(s, c))}</b> inside. <b>${t.name}.</b> ${t.line}</p>
    <p class="cbar"><span>Evidence</span><b>${c.ev}</b></p><div class="mood mixed">${Object.keys(B.KINDS).map((k) => `<i style="width:${c.ev * c.mix[k] / sum}%;background:${LEFT[k]}"></i>`).join('')}<u style="left:${B.READY}%"></u></div><p class="keys">${Object.entries(B.KINDS).map(([k, n]) => `<span class="${c.mix[k] >= B.ENOUGH ? 'ok' : ''}"><i style="background:${LEFT[k]}"></i>${n} ${c.mix[k]}</span>`).join('')}</p>
    <p class="cbar"><span>Their nerves</span><b>${c.wind}</b></p>${bar(c.wind, 'strain')}<p class="soft">${c.wind >= 70 ? 'One more bad night and they are gone.' : c.ev >= B.READY ? `The charges stick ${Math.round(B.holds(s) * 100)}% of the time.${short.length ? ` More ${B.KINDS[short[0]].toLowerCase()} would help.` : ''}` : 'At 100 nerves they pack up and leave.'}</p></div>
    <div class="tiles ways">${Object.entries(B.WAYS).map(([k, w]) => { const x = B.noWay(s, k), [lo, hi] = B.finds(s, k), f = B.wayCost(s, k); return tile('work', k, w.name, x || (k === 'rest' ? '30 less nerves, 1 hour' : `${B.KINDS[w.kind]}, ${lo} to ${hi}${w.hours > 1 ? ', 2 hours' : ''}${f ? `, ${nice(f)}` : ''}`), { off: x }); }).join('')}${tile('dropcase', '', 'Drop it', 'Pick another')}</div>`,
  `${btn('bust', '', !no ? 'Knock the door in' : B.canRaid(s) ? cap(no.split('.')[0]) : `Raid at ${B.READY} evidence`, !!no)}${grow ? btn('letrun', '', 'Let them walk', false, 'pale') : ''}`];
}
function missions(s, sel) {
  const b = s.bureau, i = Math.min(2, +sel.mis || 0), m = B.MISSIONS[b.jobs[i]], no = B.noMission(s, i), [who, about] = B.wanted(s), nb = B.noBig(s);
  return [`<div class="tiles">${b.jobs.map((k, n) => tile('pick', `mis:${n}`, B.MISSIONS[k].name, `${nice(B.missionPay(s, B.MISSIONS[k]))}, ${B.TIERS[B.MISSIONS[k].tier].toLowerCase()}`, { on: n === i })).join('')}</div>
    <div class="detail"><h3>${m.name}</h3><p>${m.line}</p><p><b>${usd(B.missionPay(s, m))}</b> clean, tonight, and ${nice(B.missionPay(s, m) * 2)} for the task force. ${m.games.length > 1 ? `${m.games.length} quick games` : 'One quick game'}, ${B.missionHours(m)} hour${m.tier ? 's' : ''}.</p>${m.tier ? `<p class="soft">${m.tier > 1 ? 'If this goes wrong, you will feel it for a week.' : 'If it goes wrong, it costs you mood and stress.'}</p>` : ''}</div>
    <div class="detail wanted"><h3>Most wanted: ${who}</h3><p>${about}</p><p class="cbar"><span>The trail</span><b>${Math.floor(b.trail)}</b></p>${bar(b.trail)}<p class="soft">Arrests, missions and interviews all add to it. At 100 you go in: about <b>${nice(B.bigPay(s))}</b>, and ${B.BIG.motion} Motion.</p>${b.trail >= 100 ? btn('takedown', '', nb ? cap(nb.replace(/\.$/, '')) : `Go and get ${who.startsWith('The') || who === 'Uncle' ? 'him' : 'them'}`, !!nb, 'red') : ''}</div>`,
  btn('mission', i, no ? cap(no.replace(/\.$/, '')) : 'Take the mission', !!no)];
}
function force(s, sel) {
  const b = s.bureau, k = B.UNITS[sel.unit] ? sel.unit : 'street', u = B.UNITS[k], on = b.units[k], no = B.noUnit(s, k), c = B.unitCost(s, k), all = B.forceWeekly(s), r = B.rank(s);
  return [`<div class="own tight"><div><b>${nice(b.budget)} budget</b><span>${all ? `Seizes ${nice(all)} a week, ${nice(all * B.shareOf(s))} of it yours` : 'Whatever you seize pays for this'}</span></div></div>
    <div class="tiles firms slim">${Object.entries(B.UNITS).map(([id, q]) => tile('pick', `unit:${id}`, q.name, b.units[id] ? `${nice(B.unitWeekly(s, id))} a week` : r < q.rank ? B.RANKS[q.rank][0] : nice(q.cost), { on: id === k, cls: b.units[id] ? 'got' : r < q.rank ? 'shut' : '' })).join('')}</div>
    <div class="detail"><h3>${u.name}${on ? `, size ${on.level}` : ''}</h3><p>${u.line}</p><p>Seizes <b>${usd(B.unitWeekly(s, k))}</b> a week. You get <b>${usd(Math.round(B.unitWeekly(s, k) * B.shareOf(s)))}</b> of it on Monday, clean, and the budget gets the rest.</p>${u.perk ? `<p>${u.perk}.</p>` : ''}${on ? `<div class="tabs2 three">${Object.entries(B.PUSH).map(([p, [n, m]]) => `<button data-act="pushunit" data-v="${k}:${p}" aria-pressed="${on.push === p}">${n}<small>${Math.round(m * 100)}%</small></button>`).join('')}</div><p class="soft">${on.push === 'hard' ? 'Internal affairs gets a little closer every week.' : on.push === 'quiet' ? 'Internal affairs loses a little interest every week.' : 'Nobody complains. Nobody is thrilled.'}</p>` : ''}</div>`,
  btn('unitup', k, no ? cap(no.replace(/\.$/, '')) : on ? `Grow it for ${nice(c)} of budget` : `Set it up for ${nice(c)} of budget`, !!no)];
}
function badge(s) {
  const b = s.bureau, r = B.rank(s), nx = B.nextRank(s);
  return [`<div class="detail"><h3>${B.RANKS[r][0]}</h3><p><b>${usd(B.salary(s))}</b> a week before tax, ${Math.round(B.shareOf(s) * 100)}% of whatever you seize, 20% off your bills and seized property.${s.quit ? '' : ' Companies and stocks open at $100,000 clean, as a field agent.'}</p>${nx ? `<p><b>Next: ${nx.name.toLowerCase()}.</b> ${nx.gives}</p>${bar(Math.min(100, b.xp / nx.need * 100))}` : '<p>There is nobody left to report to.</p>'}</div>
    <div class="list"><div><span>Cases closed, ${nice(b.seized)} seized</span><b>${b.closed}</b></div><div><span>Informants</span><b>${b.men} of ${B.room(s)}</b></div>${b.juno ? '<div><span>Partner</span><b>Juno Reyes</b></div>' : ''}</div>
    <div class="tiles two">${Object.entries(B.GEAR).map(([k, [n, what]]) => { const got = b.gear.includes(k), c = B.gearCost(s, k); return tile('gear', k, n, `${got ? 'Yours' : nice(c)}<br>${what}`, { off: got || s.clean < c, cls: got ? 'got' : '' }); }).join('')}</div>
    <div class="detail"><h3>Internal affairs</h3>${bar(b.ia, 'strain')}<p>${b.ia < 15 ? 'They could not pick you out of a line.' : b.ia < 50 ? 'Somebody has asked for your last few forms.' : 'There is a car outside your house, and it is one of ours.'}</p></div>`,
  `${!s.quit ? btn('invest', '', B.canInvest(s) ? 'Own companies too' : 'Companies: $100K', !B.canInvest(s), B.canInvest(s) ? 'gold' : 'pale') : ''}${b.asked && !b.bent ? btn('ringnico', '', 'Nico’s number', false, 'pale') : ''}${btn('unbadge', '', 'Hand in the badge', false, 'pale')}`];
}
function nico(s, sel) {
  const b = s.bureau, k = B.BENT[sel.bend] ? sel.bend : 'call', q = B.BENT[k], no = B.noBend(s, k), pay = B.bendPay(s, k);
  return [`<div class="own tight"><div><b>The mole hunt</b><span>${Math.round(B.huntOdds(s) * 100)}% that they come on Monday</span></div>${bar(b.ia, 'strain')}</div>
    <div class="tiles firms slim">${Object.entries(B.BENT).map(([id, x]) => tile('pick', `bend:${id}`, x.name, id === 'plant' ? '60 evidence' : id === 'file' && !b.on ? 'No case open' : nice(B.bendPay(s, id)), { on: id === k })).join('')}</div>
    <div class="detail"><h3>${q.name}</h3><p>${q.line}</p><p>${k === 'plant' ? 'No money in it. The case is yours, and so is the lie.' : `<b>${usd(pay)}</b> dirty, tonight.`} The hunt gets about ${Math.round(q.ia * (s.bureau.units.cyber ? .5 : 1))} closer, less if you do it well.</p><p class="soft">If they find you: ${B.YEARS} years, the badge, and every envelope.</p></div>
    <div class="list"><div><span>Under the mat, every Monday</span><b>${usd(B.envelope(s))}</b></div><div><span>He has paid you</span><b>${nice(b.bent.made)}</b></div></div>`,
  `${btn('bend', k, no ? cap(no.replace(/\.$/, '')) : 'Do it tonight', !!no, 'red')}${btn('straight', '', `Get out, ${nice(B.outCost(s))}`, s.clean < B.outCost(s), 'pale')}`];
}
export function bureau(s, sel) {
  const b = s.bureau, tab = ['ops', 'force', 'badge', b.bent && 'nico'].includes(sel.fed) ? sel.fed : 'case', r = B.rank(s), all = B.forceWeekly(s);
  const T = [['case', 'Case', !b.on ? 'Pick one' : B.canRaid(s) ? 'Ready' : `${b.on.ev} of ${B.READY}`], ['ops', 'Missions', b.trail >= 100 ? 'The big one' : b.jobbed === s.day ? 'Done tonight' : 'Three tonight'], ['force', 'Task force', all ? `${nice(all)} a week` : 'Nobody yet'], ['badge', 'Badge', B.RANKS[r][0]], ...(b.bent ? [['nico', 'Nico', `${Math.round(B.huntOdds(s) * 100)}% risk`]] : [])];
  const [body, foot] = { case: theCase, ops: missions, force, badge, nico }[tab](s, sel);
  return ['The bureau', `<div class="tabs2 n${T.length} fed">${T.map(([k, n, sub]) => `<button data-act="pick" data-v="fed:${k}" aria-pressed="${tab === k}">${n}<small>${sub}</small></button>`).join('')}</div>${body}`, foot];
}
/** What the bureau gives you to get about on. */
export const mopedArt = '<g class="ss"><path d="M-46-14q0-24 22-26l22 0 6 16h12l14-48h12" fill="none" stroke="#26354a" stroke-width="9" stroke-linejoin="round"/><path d="M-50-16q2-26 28-28h24l8 26z" fill="#2f4763"/><path d="M-44-46h42q5 0 5 5v3h-52q0-8 5-8z" fill="#1c1917"/><path d="M18-24l12-46 10 0 4 44z" fill="#2f4763"/><path d="M30-72h24" stroke="#26282b" stroke-width="6" stroke-linecap="round"/><path d="M40-62h10v9H40z" fill="#ffe6ac"/><circle cx="-34" cy="-10" r="12" fill="#15181c"/><circle cx="40" cy="-10" r="12" fill="#15181c"/><circle cx="-34" cy="-10" r="4" fill="#c9d0d0"/><circle cx="40" cy="-10" r="4" fill="#c9d0d0"/><path d="M-52-46v-16" stroke="#26282b" stroke-width="3"/><circle class="blink" cx="-52" cy="-66" r="6" fill="#5fa8e0"/><path d="M-38-32h34" stroke="#efe6d2" stroke-width="5"/></g>';
/** The van they are all running for. */
export const van = '<svg viewBox="-70 -90 140 96" aria-hidden="true"><ellipse rx="64" ry="6" cy="1" opacity=".4"/><path d="M-60-12v-58q0-8 8-8h72q6 0 9 5l18 26 11 5q4 3 4 9v21z" fill="#4a5a52"/><path d="M-60-34H62v8H-60z" fill="#2c3832"/><path d="M24-70l17 25H12v-25z" fill="#182228"/><path d="M-52-68h26v44h-26zM-22-68h26v44h-26z" fill="#1a2226"/><circle cx="-36" cy="-10" r="12" fill="#101316"/><circle cx="38" cy="-10" r="12" fill="#101316"/><circle cx="-36" cy="-10" r="5" fill="#8b9296"/><circle cx="38" cy="-10" r="5" fill="#8b9296"/></svg>';
