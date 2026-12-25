// The capital and the war room: panels for politics, the race and the map. Each returns [title, body, foot].
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as Q from '../engine/politics.js';
import * as W from '../engine/world.js';
import * as R from '../engine/era.js';

const { usd } = L, pct = (x) => Math.round(x * 100) + '%';
const btn = (act, v, label, off, cls = '') => `<button class="${cls}" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
const two = (b, small) => `<b>${b}</b><small>${small}</small>`;
const bar = (x, cls = '') => `<div class="mood ${cls}"><i style="width:${Math.max(0, Math.min(100, x))}%"></i></div>`;
const tabs = (key, now, list) => `<div class="tabs2">${list.map(([k, n, sub]) => `<button data-act="pick" data-v="${key}:${k}" aria-pressed="${k === now}">${n}<small>${sub}</small></button>`).join('')}</div>`;

// ---- the capital
export function capital(s, sel, face) {
  const p = s.pol, nx = Q.nextRank(s), tab = ['laws', 'race'].includes(sel.pol) ? sel.pol : 'favour', st = Q.standing(s), wk = L.week(s);
  const head = `<div class="rank"><div class="face-lg">${face}</div><div><h3>${Q.rankAt(s)}</h3>${bar(p.influence)}<p>${Math.floor(p.influence)} of 100 influence. ${nx ? `${nx[1]} at ${nx[0]}.` : 'Nobody says no to you.'}</p></div></div>`;
  const top = head + tabs('pol', tab, [['favour', 'Influence', 'Buy favours'], ['laws', 'Laws', `${p.laws.length} passed`], ['race', 'Presidency', p.run ? `${p.run.left} weeks left` : `${Math.min(3, p.laws.length)} of 3 laws`]]);
  if (tab === 'favour') {
    const d = Q.donateCost(s), g = Q.galaCost(s), free = L.hoursLeft(s) >= C.EVENING_HOURS;
    return ['The capital', `${top}<div class="acts pair">${btn('donate', '', two('Fund a campaign', Q.acted(s, 'donate') ? 'Done this week' : `${usd(d)}, +${C.POLITICS.donate.gain} influence`), Q.acted(s, 'donate') || s.clean < d)}${btn('gala', '', two('Host a gala', Q.acted(s, 'gala') ? 'Done this week' : !free ? 'Needs a free evening' : `${usd(g)}, +${C.POLITICS.gala.gain} influence`), Q.acted(s, 'gala') || !free || s.clean < g)}</div>
      <p class="soft">Each once a week. Every law you pass adds ${C.POLITICS.vote.gain}${s.page.followers >= C.POLITICS.fame ? ', and your followers add 1 a week' : `, and 100,000 followers would add 1 a week`}. Now and then somebody sends a gift.</p>
      <div class="own"><div><b>${{ clean: 'A clean record', expunged: 'Record expunged', open: 'A criminal record' }[st]}</b></div><p>${{ clean: 'You were never caught. The presidency will be cheap, and close to certain.', expunged: 'The file is empty, but people remember. Expect accusers now and then, and a dearer race.', open: `Caught ${s.record} time${s.record > 1 ? 's' : ''}. Running with this costs a fortune and you will probably lose. Accusers will keep coming.` }[st]}</p>${st === 'open' ? `<div class="acts">${btn('expunge', '', `Expunge it for ${usd(Q.expungeCost(s))}`, s.clean < Q.expungeCost(s))}</div>` : ''}</div>`];
  }
  if (tab === 'laws') {
    const id = C.LAWS[sel.law] ? sel.law : 'contracts', l = C.LAWS[id], b = p.bill, done = Q.law(s, id), low = p.influence < l.need, c = Q.lawCost(s), pc = Q.pushCost(s);
    return ['The capital', `${top}<div class="tiles four laws">${Object.entries(C.LAWS).map(([k, x]) => `<button data-act="pick" data-v="law:${k}" aria-pressed="${k === id}" class="${Q.law(s, k) ? 'got' : p.influence < x.need ? 'shut' : ''}"><b>${x.name}</b><span>${Q.law(s, k) ? 'Law' : b?.id === k ? 'Before the house' : p.influence < x.need ? `${x.need} influence` : 'Can be brought'}</span></button>`).join('')}</div>
      <div class="detail"><h3>${l.name}</h3><p>${b && !done && b.id !== id ? '' : l.does} ${done ? '<b class="good-t">In force.</b>' : b ? `<b>${b.id === id ? 'It' : C.LAWS[b.id].name} goes to a vote in ${b.due - s.day} day${b.due - s.day > 1 ? 's' : ''}, at ${pct(Q.voteOdds(s))} odds.</b>` : low ? `You need ${l.need} influence to bring this.` : `The vote comes in ${C.POLITICS.vote.weeks} weeks. The odds are ${pct(Q.voteOdds(s))}. Influence raises them.`}</p></div>`,
      b ? btn('push', '', b.push ? 'Every vote is bought' : `Lean on them for ${usd(pc)}, +15%`, b.push || s.clean < pc, 'main') : btn('lobby', id, done ? 'Already law' : `Bring the bill for ${usd(c)}`, done || low || s.clean < c, 'main')];
  }
  const r = p.run, cost = Q.raceCost(s), rec = C.RACE.records;
  if (r) return ['The capital', `${top}<div class="detail"><h3>${Math.round(r.polls)}% in the polls</h3>${bar(r.polls)}<p>Election in ${r.left} week${r.left > 1 ? 's' : ''}. If it were today, your odds would be ${pct(Q.winOdds(r.polls))}. Your rival gains up to ${C.RACE.drift} points a week.</p></div>
      <div class="acts pair">${btn('rally', '', two('Hold a rally', r.rallies >= 3 ? 'No more this week' : L.hoursLeft(s) < 2 ? 'Needs 2 free hours' : `2 hours, +1.5, ${3 - r.rallies} left`), r.rallies >= 3 || L.hoursLeft(s) < 2)}${btn('ads', '', two('Buy the airwaves', r.ads ? 'Done this week' : `${usd(Q.adsCost(s))}, +${C.RACE.ads.gain}`), r.ads || s.clean < Q.adsCost(s))}</div>`];
  const row = (ok, t) => `<div class="${ok ? 'ok' : ''}"><span>${t}</span><b>${ok ? 'Ready' : 'Not yet'}</b></div>`;
  return ['The capital', `${top}<div class="list checks">${row(p.laws.length >= 3, `Three laws passed: ${Math.min(3, p.laws.length)} of 3`)}${row(p.influence >= 100, `Influence: ${Math.floor(p.influence)} of 100`)}<div class="${st === 'open' ? '' : 'ok'}"><span>${{ clean: 'Clean record', expunged: 'Record expunged', open: 'Criminal record still open' }[st]}</span><b>Polls start at ${rec[st].polls}%</b></div></div>
      <p>${{ clean: 'With no record, the race is cheap and close to certain.', expunged: 'An expunged record costs you in the polls. Rallies and airtime win them back.', open: 'Expunge your record first. It more than halves the price and gives you a real chance.' }[st]} The race takes ${C.RACE.weeks} weeks.</p>`, btn('run', '', `Run for president, ${usd(cost)}`, !Q.canRun(s) || s.clean < cost, 'main')];
}

// ---- the map. Countries share corner points, and every border is roughened the same way from both sides.
const V = { a1: [30, 78], a2: [146, 36], a3: [232, 46], a4: [306, 66], a5: [338, 136], a6: [296, 214], a7: [206, 250], a8: [104, 228], a9: [26, 168], b1: [168, 140], b2: [238, 142],
  d1: [430, 88], d2: [516, 40], d3: [612, 44], d4: [702, 46], d5: [778, 104], d6: [764, 190], d7: [690, 256], d8: [590, 268], d9: [492, 244], d0: [424, 170], e1: [532, 134], e2: [634, 122], e3: [662, 186],
  f1: [254, 326], f2: [352, 290], f3: [454, 304], f4: [562, 312], f5: [600, 362], f6: [496, 408], f7: [380, 412], f8: [268, 390] };
const SHAPE = { home: 'a9 b1 b2 a7 a8', bell: 'a1 a2 b1 a9', eska: 'a2 a3 b2 b1', morv: 'a3 a4 a5 b2', doru: 'b2 a5 a6 a7', khar: 'd1 d2 e1 d0', aste: 'd2 d3 d4 e2 e1', quil: 'd4 d5 d6 e3 e2', ilva: 'd0 e1 d8 d9', soll: 'e1 e2 e3 d8', vesh: 'e3 d6 d7 d8', pent: 'f1 f2 f7 f8', tama: 'f2 f3 f6 f7', orse: 'f3 f4 f5 f6' };
const LANES = ['a5 d0', 'a6 d9', 'a7 f1', 'f3 d9', 'f4 d7'];
const edge = (a, b) => { // points from a (exclusive) to b, displaced by a hash of the pair so neighbours agree
  if (a > b) return [...edge(b, a).slice(0, -1).reverse(), V[b]];
  let pts = [V[a], V[b]], h = [...(a + b)].reduce((t, c) => Math.imul(t ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  for (let k = 0; k < 4; k++) pts = pts.flatMap((p, i) => { if (!i) return [p]; const q = pts[i - 1], dx = p[0] - q[0], dy = p[1] - q[1]; h = Math.imul(h ^ (h >>> 13), 1597334677) >>> 0; const j = ((h % 1000) / 1000 - .5) * .42; return [[(p[0] + q[0]) / 2 - dy * j, (p[1] + q[1]) / 2 + dx * j], p]; });
  return pts.slice(1);
};
const NUDGE = { bell: 12, vesh: 6 };
const PATHS = Object.fromEntries(Object.entries(SHAPE).map(([id, str]) => { const c = str.split(' '), pts = c.flatMap((v, i) => edge(v, c[(i + 1) % c.length])); return [id, { d: 'M' + pts.map((p) => p.map((x) => x.toFixed(1)).join(' ')).join('L') + 'Z', at: [0, 1].map((k) => c.reduce((t, v) => t + V[v][k], 0) / c.length) }]; }));
const { nameOf } = R;
export function map(s, sel) {
  const w = s.world, now = s.era?.kind, kind = (id) => (now === 'order' ? 'freed' : now === 'chains' ? 'war' : id === 'home' ? 'home' : w.war?.id === id ? 'war' : w.lands[id].tie);
  return `<svg class="map" viewBox="14 18 786 408" role="group" aria-label="Map of the world"><g class="lanes">${LANES.map((l) => { const [a, b] = l.split(' ').map((v) => V[v]); return `<path d="M${a}L${b}"/>`; }).join('')}</g>${Object.keys(SHAPE).sort((a, b) => (a === sel) - (b === sel)).map((id) => { const p = PATHS[id], x = p.at[0] + (NUDGE[id] || 0), y = p.at[1], k = kind(id);
    return `<a class="land ${k} ${id === sel ? 'on' : ''}" data-act="pick" data-v="land:${id}" role="button" tabindex="0" aria-pressed="${id === sel}" aria-label="${nameOf(id)}, ${WORD[k]}"><path d="${p.d}"/><text x="${x}" y="${y - 6}">${nameOf(id)}</text><text class="n" x="${x}" y="${y + 18}">${now === 'order' ? `$${Math.round(s.era.out[id] / 1e9)}B` : Math.round(id === 'home' ? w.army : w.lands[id].str)}</text></a>`; }).join('')}</svg>`;
}
/** The same map for the Table, coloured and numbered by the caller. */
export const chart = (sel, kind, num, word) => `<svg class="map" viewBox="14 18 786 408" role="group" aria-label="Map of the world"><g class="lanes">${LANES.map((l) => { const [a, b] = l.split(' ').map((v) => V[v]); return `<path d="M${a}L${b}"/>`; }).join('')}</g>${Object.keys(SHAPE).sort((a, b) => (a === sel) - (b === sel)).map((id) => { const p = PATHS[id], x = p.at[0] + (NUDGE[id] || 0), y = p.at[1], n = id === 'home' ? 'Home' : C.LANDS[id].name, inner = `<path d="${p.d}"/><text x="${x}" y="${y - 6}">${n}</text><text class="n" x="${x}" y="${y + 18}">${num(id)}</text>`; return id === 'home' ? `<g class="land home">${inner}</g>` : `<a class="land ${kind(id)} ${id === sel ? 'on' : ''}" data-act="pick" data-v="tland:${id}" role="button" tabindex="0" aria-pressed="${id === sel}" aria-label="${n}, ${word(id)}">${inner}</a>`; }).join('')}</svg>`;
const WORD = { home: 'yours', held: 'held', client: 'client state', ally: 'ally', free: 'independent', war: 'at war with you', freed: 'sovereign' };
/** The world in chains: nothing to order, only the bar filling up. */
function chains(s, id) {
  return ['Your world', `${map(s, id)}<div class="stats"><div><span>Taken weekly</span><b>${usd(R.chainPay(s))}</b></div><div><span>Approval</span><b>None</b></div><div><span>Free countries</span><b>0</b></div><div><span>Weeks so far</span><b>${s.era.weeks}</b></div></div><div class="front"><span>Unrest</span>${bar(R.unrest(s) * 100)}<b>${pct(R.unrest(s))}</b></div><div class="detail brief"><h3>${nameOf(id)}, in chains</h3><p>Everyone here works for you now. Nobody is left to negotiate with, and the soldiers have families too.</p><p>There is no order that fixes this.</p></div>`];
}
/** The new order: free countries, what each earns, and your share. */
export function order(s, sel) {
  const id = sel.land in s.era.out ? sel.land : 'home', e = s.era, cost = R.fundCost(s, id), did = e.did[id];
  return ['The new order', `${map(s, id)}<div class="stats"><div><span>Your share</span><b>${usd(R.cutTotal(s))}</b></div><div><span>Paid so far</span><b>${usd(e.paid)}</b></div><div><span>Given away</span><b>${usd(e.given)}</b></div><div><span>Peace, weeks</span><b>${e.weeks}</b></div></div><div class="detail brief"><h3>${nameOf(id)}, sovereign</h3><p>It earned ${usd(e.out[id])} last week. Your ${C.ERA.share * 100}% is ${usd(R.cutOf(s, id))}, paid every Monday.</p><p>Pay for something it needs and it earns ${usd(R.fundGain(id))} more every week. ${usd(R.fundGain(id) * C.ERA.share)} of that is yours.</p></div>`,
    btn('fund', id, did ? 'Funded this week' : `Fund a project, ${usd(cost)}`, did || s.clean < cost || s.casino.inside, 'main')];
}
export function warRoom(s, sel) {
  if (s.era) return chains(s, C.LANDS[sel.land] ? sel.land : 'home');
  const w = s.world, id = C.LANDS[sel.land] ? sel.land : 'home', c = (x) => W.cost(s, x), none = w.orders < 1, used = W.used(s, id), l = w.lands[id], war = w.war, A = C.WORLD, p = W.power(s), nx = W.nextTitle(s), me = W.might(s);
  const stat = (n, v, cls = '') => `<div class="${cls}"><span>${n}</span><b>${v}</b></div>`, act = (a, name, sub, off, cls = '') => btn(a, id, two(name, sub), off || none || s.casino.inside, cls), pay = (a, name, share, off) => { const x = c(share); return act(a, name, usd(x), off || s.clean < x); };
  let body;
  if (id === 'home' && R.canChoose(s)) body = `<h3>Everything is yours</h3><p>Every country answers to you. Held ones can still revolt, so decide while you have them all.</p><div class="acts pair">${btn('decide', '', two('Decide the world’s future', 'Chains, or a new order'), false, 'gold')}${btn('speak', '', two('Address the nation', used0(w, 'speak') ? 'Done this week' : `Free, +${A.speak.gain} approval`), none || used0(w, 'speak'))}</div>`;
  else if (id === 'home') body = `<h3>${C.HOMELAND}, your country</h3><p>Your army is ${Math.round(w.army)}. With what your friends and holdings lend, you can put ${Math.round(me)} in the field.${nx ? ` At ${pct(nx[0])} of the world you are ${nx[1] === 'Ruler of the world' ? 'its ruler' : `a ${nx[1].toLowerCase()}`}.` : ''}</p><div class="acts tri">${btn('build', '', two('Build the army', used0(w, 'build') ? 'Done this week' : `${usd(c(A.build.cost))}, +${A.build.gain}`), none || used0(w, 'build') || s.clean < c(A.build.cost))}${btn('speak', '', two('Address the nation', used0(w, 'speak') ? 'Done this week' : `Free, +${A.speak.gain} approval`), none || used0(w, 'speak'))}${btn('works', '', two('Public works', used0(w, 'works') ? 'Done this week' : `${usd(c(A.works.cost))}, +${A.works.gain} approval`), none || used0(w, 'works') || s.clean < c(A.works.cost))}</div>`;
  else if (war?.id === id) body = `<h3>At war with ${nameOf(id)}</h3><p>They field ${Math.round(W.enemy(s))} against your ${Math.round(me)}. Lead one battle a week, then the front moves again on Monday. At 100% they surrender. At 0% you are beaten.</p><div class="acts pair">${btn('battle', '', two('Lead the battle', used0(w, 'war') ? 'Fought this week' : 'Moves the front, no order'), used0(w, 'war') || s.casino.inside, 'red')}${btn('peace', '', two('Ask for a ceasefire', 'Costs approval'), false, 'pale')}</div>`;
  else if (W.mine(s, id)) body = `<h3>${nameOf(id)}, ${l.tie === 'held' ? 'under your flag' : 'your client state'}</h3><p>${l.tie === 'held' ? 'Taken by force. It pays tribute and lends you soldiers, but it can revolt, most of all when your approval is under 50.' : 'Bought and paid for. It pays tribute, lends you soldiers and does not revolt.'}</p>`;
  else {
    const no = W.noSale(s, id), bc = W.buyCost(s, id), far = !W.reach(s, id), ratio = me / l.str, odds = ratio > 1.5 ? 'You are far stronger' : ratio > 1.1 ? 'You are stronger' : ratio > .9 ? 'An even fight' : 'They are stronger', al = l.tie === 'ally';
    body = `<h3>${nameOf(id)}${al ? ', your ally' : ''}</h3><p>Strength ${Math.round(l.str)}, against your ${Math.round(me)}. ${al ? 'Allies sell for less, once you are the stronger one.' : `Likes you ${Math.round(l.rel)} of 100.`}${used ? ' <b>You gave an order here this week.</b>' : no && !al && l.rel >= A.buy.rel ? ` ${no}` : ''}</p>
      <div class="acts tri">${al ? '' : pay('court', 'Win them over', A.court.cost, used)}${al ? '' : act('ally', 'Sign an alliance', l.rel < A.ally.rel ? `Needs ${A.ally.rel} liking` : 'Free', used || l.rel < A.ally.rel)}${al ? '' : pay('agents', 'Send agents', A.agents.cost, used)}${act('buyland', 'Buy the country', !al && l.rel < A.buy.rel ? `Needs ${A.buy.rel} liking` : me < l.str ? 'You must be stronger' : usd(bc), used || !!no || s.clean < bc)}${al ? '' : act('invade', 'Invade', war ? 'One war at a time' : far ? 'Out of reach' : odds, used || !!war || far, 'red')}</div>`;
  }
  return ['War room', `${map(s, id)}
    <div class="stats">${stat('Orders left', `${w.orders}`, none ? 'dim' : '')}${stat('Approval', `${Math.round(w.approval)}%`, w.approval < 30 ? 'bad' : '')}${stat('World alarm', `${Math.round(w.alarm)}%`, w.alarm >= A.coalition.alarm ? 'bad' : '')}${stat('World power', pct(p))}</div>
    ${war && id !== war.id ? `<button class="front" data-act="pick" data-v="land:${war.id}"><span>War with ${nameOf(war.id)}</span>${bar(war.front)}<b>${Math.round(war.front)}%</b></button>` : war ? `<div class="front"><span>The front</span>${bar(war.front)}<b>${Math.round(war.front)}%</b></div>` : ''}
    <div class="detail brief">${body}</div>`];
}
const cap = (x) => x[0].toUpperCase() + x.slice(1);
const used0 = (w, k) => !!w.did[k];
/** Every button above, as (state, value) => a line to show. */
export const ACTS = {
  donate: (s) => { Q.donate(s); return `+${C.POLITICS.donate.gain} influence.`; }, gala: (s) => { Q.gala(s); return `+${C.POLITICS.gala.gain} influence.`; },
  lobby: (s, v) => { Q.lobby(s, v); return 'The bill is before the house.'; }, push: (s) => { Q.push(s); return 'A few more hands will go up.'; }, expunge: (s) => { Q.expunge(s); return 'What record?'; },
  rally: (s) => { Q.rally(s); return 'Up 1.5 in the polls.'; }, ads: (s) => { Q.ads(s); return `Up ${C.RACE.ads.gain} in the polls.`; }, run: (s) => { Q.run(s); return 'You are running for president.'; },
  build: (s) => { W.build(s); return `+${C.WORLD.build.gain} army.`; }, speak: (s) => { W.speak(s); return `+${C.WORLD.speak.gain} approval.`; }, works: (s) => { W.works(s); return `+${C.WORLD.works.gain} approval.`; },
  court: (s, v) => { const a = s.world.lands[v].rel; W.court(s, v); return `${nameOf(v)} likes you ${Math.round(s.world.lands[v].rel - a)} more.`; }, ally: (s, v) => { W.ally(s, v); return `${nameOf(v)} is your ally.`; },
  agents: (s, v) => (W.agents(s, v) ? `One of them was caught. ${nameOf(v)} is furious.` : `${nameOf(v)} is 15% weaker.`), buyland: (s, v) => { W.buy(s, v); return `${nameOf(v)} answers to you now.`; },
  invade: (s, v) => { W.invade(s, v); return `You are at war with ${nameOf(v)}.`; }, peace: (s) => { W.peace(s); return 'The guns stopped.'; }, fund: (s, v) => cap(`${R.fund(s, v)}, in ${nameOf(v)}.`),
};
/** Orders worth a second look: [title, text, yes]. */
export const CHECK = {
  run: (s) => ['Run for president?', `It costs ${usd(Q.raceCost(s))} and takes ${C.RACE.weeks} weeks. ${{ clean: 'With a clean record you start far ahead.', expunged: 'You start a little behind, so campaign hard.', open: 'With your record still open, you will probably lose.' }[Q.standing(s)]}${s.ops.drug || s.ops.gun ? ' If you win, your side business closes for good, upgrades and districts included.' : ''}`, 'Announce it'],
  invade: (s, v) => [`Invade ${nameOf(v)}?`, `Your ${Math.round(W.might(s))} against their ${Math.round(s.world.lands[v].str)}. It costs ${-C.WORLD.invade.approval} approval now and ${-C.WORLD.war.approval} a week, and alarms the world.`, 'Give the order'],
  peace: () => ['Ask for a ceasefire?', 'You keep nothing you have fought for, and it costs approval: 3 if you are ahead, 8 if you are behind.', 'Sign it'],
};
