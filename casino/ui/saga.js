// The chapters on screen: goals, the visitor's offer, contracts, unfinished business, and the jump.
import { FACES } from '../engine/fork.js';
import { comingRow } from './folk.js';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import { PEOPLE } from '../engine/people.js';
import { SKILLS } from '../engine/self.js';
import { act, meter } from './you.js';
import { nice } from './crew.js';
import { bust, portrait } from './avatar.js';
import { hqArt } from './street.js';
import { about } from './games.js';
import * as O from '../engine/ops.js';
import * as Tb from '../engine/table.js';
import { SPECS, RIVALS, FLAWS, HIDDEN } from '../engine/paths.js';
import { chart } from './world.js';
import { who as stranger } from './trade.js';
import { ROCK, FLOORS as ROCKF } from '../engine/bunker.js';
import * as Cy from '../engine/city.js';
import { workArt } from './works.js';

const { usd } = L, pc = (x) => Math.round(x * 100) + '%';
const row = (key, list, on) => `<div class="tabs2 n${list.length}">${list.map(([k, n, sub]) => `<button data-act="pick" data-v="${key}:${k}" aria-pressed="${k === on}">${n}<small>${sub}</small></button>`).join('')}</div>`;
const face = (k) => `<span class="face-sm">${portrait(PEOPLE[k].look, { mood: 60 })}</span>`, short = (k) => PEOPLE[k].name.replace(/^Det\. Harlan /, 'Det. ').replace(/ (Delacroix|Marsh|Linden|Bellamy|Crane)$/, '');
const TITLE = ['', 'Nobody', 'Up and coming', 'A name', 'A boss', 'Untouchable', 'Playing for the world'];
const low = (x) => x.replace(/^(A|An|The) /, (m) => m.toLowerCase());
const some = (k) => `<span class="face-sm">${portrait(k, { mood: 55 })}</span>`, dim = (x) => `<p class="soft">${x}</p>`;

/** The bar under the buttons: how close the knock is, or what the visitor is still waiting for. */
export function bar(s) {
  const q = s.saga, k = q.knock, n = S.doneCount(s);
  if (q.ch > 5) { const x = q.table; return `<button class="goal" data-act="go" data-v="hq"><span>The Table</span><i><u style="width:${x.mine.length / 13 * 100}%"></u></i><span><b>${x.mine.length} of ${Tb.AIM}</b> countries</span></button>`; }
  if (s.bunk) { const c = S.digPrice(s); return `<button class="goal" data-act="go" data-v="chapter"><span>Next: ${ROCK[q.ch][0].toLowerCase()}</span><i><u style="width:${Math.min(1, Math.max(0, s.clean) / c) * 100}%"></u></i><span>${s.clean >= c ? '<b>You can dig</b>' : `<b>${nice(c)}</b>`}</span></button>`; }
  const [a, x, b] = k ? ['The offer stands', 100, `<b>${S.notReady(s) || 'Ready to go'}</b>`] : [`Chapter ${q.ch}`, Math.min(1, n / S.NEED) * 100, `<b>${n} of ${S.NEED}</b> goals`];
  return `<button class="goal" data-act="go" data-v="chapter"><span>${a}</span><i><u style="width:${x}%"></u></i><span>${b}</span></button>`;
}
function goalsTab(s) {
  const q = s.saga, c = S.SKIP[q.ch], skip = S.canSkip(s);
  if (q.ch > 5) return ['<div class="detail"><h3>No more knocks</h3><p>Nobody comes to your door now. What is left happens at the Table.</p></div>', act('go', 'hq', 'Go to the Table', false, 'main')];
  return [`<div class="aims">${S.goals(s).map((g) => `<div class="${g.done ? 'done' : ''}"><div><b>${g.name}</b><p>${g.how}</p>${meter(g.part * 100)}</div>${g.done ? '<em>Done</em>' : skip ? act('skipgoal', g.id, `Buy, ${nice(c)}`, s.clean < c, 'pale') : `<em>${pc(g.part)}</em>`}</div>`).join('')}</div>
    <p class="soft">Any three bring somebody to your door${q.head ? ', and one is already won' : ''}. ${skip ? 'Money can stand in for one.' : 'You have already paid for one.'}</p>`, ''];
}
const STEPS = {
  path(s, sel) {
    const q = s.saga, k = q.knock, v = S.visitor(s);
    if (q.ch === 1) {
      const fit = S.fits(s), id = S.PATHS[sel.path] ? sel.path : k.path || fit[0], p = S.PATHS[id], free = fit.includes(id) || k.intro?.includes(id);
      return [`<div class="tiles three nine9">${Object.entries(S.PATHS).map(([x, y]) => `<button data-act="pick" data-v="path:${x}" aria-pressed="${x === id}"><b>${y.name}</b><span>${k.path === x ? 'Chosen' : fit.includes(x) ? 'Fits you' : nice(S.INTRO)}</span></button>`).join('')}</div>
        <div class="detail"><h3>${p.name}</h3><p>${p.line}</p><p>You would wake up with this: ${p.wake.charAt(0).toLowerCase()}${p.wake.slice(1)}</p><p class="soft">Later: ${Object.values(p.specs).map((x) => x.name.toLowerCase()).join(', ')}.</p></div>`, k.test || k.path === id ? '' : act('sagapath', id, free ? 'Choose this' : `Buy an introduction, ${usd(S.INTRO)}`, !free && s.clean < S.INTRO, 'main')];
    }
    const own = Object.entries(S.PATHS[q.path].specs), turned = k.path && SPECS[k.path] !== q.path, next = Math.min(3, q.stage + 1);
    return [`<div class="visit"><div class="pic">${bust(v.look, { mood: 55 })}</div><p>${q.spec ? '“Deeper, or something else? Both are doors.”' : '“Nobody pays for a bit of everything. What are you?”'}</p></div><div class="picks">${own.map(([id, x]) => { const c = S.turnCost(s, id), st = id === q.spec ? next : 1; return `<button data-act="sagapath" data-v="${id}" aria-pressed="${k.path === id}" ${k.test ? 'disabled' : ''}><b>${x.name}${id === q.spec ? ', go deeper' : c ? `, ${nice(c)}` : ''}</b><small>${x.stages[st - 1].name}. ${x.stages[st - 1].line}</small></button>`; }).join('')}</div>
      <div class="own tight anew"><div><b>${turned ? `${S.PATHS[SPECS[k.path]].name}: ${S.PATHS[SPECS[k.path]].specs[k.path].name}` : 'Become somebody else'}</b><span>${q.changed ? 'Done once' : nice(O.SIZE[q.ch] * 4)}</span></div><p>${q.changed ? 'You have already changed your life once.' : 'A new path, once in a life. You start it from the first stage.'}</p>${q.changed || k.test ? '' : `<div class="acts">${act('sagaturn', '', 'Choose a new path', false, 'pale')}</div>`}</div>`, ''];
  },
  test(s) {
    const k = s.saga.knock, ok = !!k.path && !k.test, who = S.marks(s), no = { sell: !who.length && 'Nobody trusts you enough to be worth selling.', dirt: !s.saga.dirt.length && (s.saga.ch > 1 ? 'You know nothing worth having yet.' : 'You do not know anything yet.') };
    if (k.test) return ['<div class="detail"><h3>That is settled</h3><p>' + { job: 'You did what was asked, and did it well.', favor: 'You owe a favor. It will be called in.', sell: 'You made one phone call. You remember the room.', dirt: 'You slid an envelope across the table. It was not opened in front of you.' }[k.test] + '</p></div>', ''];
    return [`<div class="picks">${Object.entries(S.TESTS).map(([id, [n, line]]) => `<button data-act="sagatest" data-v="${id}" ${!ok || no[id] ? 'disabled' : ''}><b>${n}</b><small>${no[id] || line}</small></button>`).join('')}</div>${dim(k.path ? `The job on offer is “${about(S.testGame(s)).title}”. You choose which test to take.` : 'Choose what you want to be first.')}`, ''];
  },
  city: (s) => [`<p>${s.bunk ? (s.saga.ch > 5 ? 'It is your street. It may as well look like it.' : 'It is your street, and it can look like it. The first three things you pay for here each take a tenth off the next dig.') + '</p><p hidden>' : ''}${Cy.left(s) ? `<b>Pay for ${Cy.left(s)} more${s.saga.ch < 6 ? ' before you can dig deeper' : ''}.</b> ` : '<b>The city has what it needs for now.</b> '}${s.saga.ch < 6 ? 'Nobody digs under a street they have not paid for.' : 'It is your street. It may as well look like it.'}</p><div class="tiles three works6">${Object.entries(Cy.WORKS).map(([k, [n, line]]) => { const no = Cy.noWork(s, k), lv = Cy.levelOf(s, k); return `<button data-act="cityput" data-v="${k}" ${no ? 'disabled' : ''} class="${no === 'Done' ? 'got' : ''}">${workArt(k, lv)}<b>${n}</b><span>${no === 'Done' ? 'Done' : nice(Cy.cost(s))}</span><small>${line}</small></button>`; }).join('')}</div>${dim(`Everything you pay for raises rents and the casino’s limit by ${pc(Cy.LIFT)}. So far: ${pc(Cy.lift(s) - 1)}.`)}`, ''],
  house(s) {
    const q = s.saga, k = q.knock, id = q.pick || 'modest', h = S.HQS[id], c = S.hqPrice(s, id), turn = S.turnCost(s), v = S.visitor(s), nx = q.ch + 1, path = q.ch === 1 ? k.path || 'tycoon' : SPECS[k.path] || q.path, max = Math.round(S.AREAS[q.ch].max * h[2] * (path === 'roller' ? 1.5 : 1)), have = s.clean - turn;
    return [`<div class="tiles three">${Object.entries(S.HQS).map(([x, y]) => `<button data-act="sagahq" data-v="${x}" aria-pressed="${q.pick === x}"><b>${y[0]}</b><span>${nice(S.hqPrice(s, x))}</span></button>`).join('')}</div>
      <div class="split house2"><div class="pic">${hqArt(path, nx, id)}</div><div class="say"><h3>${k.path || q.ch > 1 ? S.hqName(s, path, nx) : 'A building of your own'}</h3><p>${h[3]}</p><p>${S.AREAS[q.ch].casino} takes <b>${usd(max)}</b> a round.${id === 'grand' ? ' <b>Room for a third person.</b>' : ''}</p>${turn ? `<p>Changing direction costs <b>${nice(turn)}</b> on top.</p>` : ''}${s.bunk ? `<p><b>Three floors down, into ${ROCK[q.ch][0].toLowerCase()}.</b> The price covers the digging and what stands on top.</p>` : ''}<p>${have >= c ? `You have ${usd(Math.floor(s.clean))}.` : `<b class="red-t">You are ${usd(Math.ceil(c - have))} short.</b>${id === 'modest' && have >= 0 && !s.bunk ? ` ${v.name} lends it at half as much again, and collects weekly.` : ''}`}</p></div></div>
      ${k.game ? dim(k.game > 0 ? (k.prize === 'hq' ? 'You won the card game. The building is half price.' : 'You won the card game. The next chapter starts one goal ahead.') : 'You lost the card game. A favor is owed.') : `<div class="own tight"><p><b>One game, ${pc(S.cardOdds(s))} yours.</b> Lose, and you owe a favor you cannot refuse.</p><div class="acts">${act('sagacard', 'hq', 'Play for half price', false, 'gold')}${act('sagacard', 'head', 'Play for a head start', false, 'gold')}</div></div>`}`, ''];
  },
  who(s) {
    const q = s.saga, can = S.canCome(s), kin = [s.partner?.name, s.kid?.name].filter(Boolean);
    return [`<p><b>Choose ${Math.min(can.length, S.seats(s))}${s.bunk ? ' to run it with you' : ''}.</b> ${s.bunk ? 'The others stay your friends. They only hear the digging.' : `The rest stay in ${low(S.AREAS[q.ch - 1].area)}, and most of them will not forgive you.`}</p><div class="peeps">${can.map((k) => `<button data-act="sagabring" data-v="${k}" aria-pressed="${q.with.includes(k)}">${face(k)}<span><b>${short(k)}</b>${meter(s.people[k].trust)}<small>${PEOPLE[k].role}</small></span></button>`).join('')}</div>${dim(kin.length ? `${kin.join(' and ')} come${kin.length > 1 ? '' : 's'} with you anyway.` : 'Someone you love would come without taking a place.')}${comingRow(s)}`, ''];
  },
  plan(s) {
    const q = s.saga, put = L.r2(Math.max(0, s.clean) * q.stake);
    return [`<p>Seven to nine years will go by. What will you do with them?</p><div class="acts grid2">${Object.entries(S.PLANS).map(([k, [n, line]]) => `<button class="pale" data-act="sagaplan" data-v="${k}" aria-pressed="${q.plan === k}"><b>${n}</b><small>${line}</small></button>`).join('')}</div><p><b>Put away ${usd(put)}</b> for the plan to work on.</p><div class="tabs2 n4">${S.STAKES.map((x) => `<button data-act="sagastake" data-v="${x}" aria-pressed="${q.stake === x}">${x ? pc(x) : 'None'}<small>of your cash</small></button>`).join('')}</div>${dim('Chance never takes more than about an eighth of what you have. Bigger losses need a reason.')}`, ''];
  },
};
/** In the city: what is under you, what it costs, and everything that has made it cheaper. */
const NEW = ['', 'Bigger districts, richer casinos, and rackets that need a dock.', 'Gas, false vaults and people who sell secrets by weight.', 'Whole industries. The police start sending cards at Christmas.', 'Things that are not illegal yet, because nobody has heard of them.', 'A door, already open, and a table with a map on it.'];
const RISE = {
  dig(s, sel) {
    const q = s.saga, all = S.turns(s), id = all.includes(sel.road) ? sel.road : all[0], one = q.ch === 1, p = one ? S.PATHS[id] : S.PATHS[SPECS[id]].specs[id], extra = S.turnPrice(s, id), c = S.digPrice(s) + extra, off = Math.round(S.known(s) * 100), no = S.noDig(s, id), fit = one ? S.fits(s) : [], next = Math.min(3, q.stage + 1);
    return [`<div class="under-next" style="--rock:${ROCK[q.ch][1]}"><div><b>${ROCK[q.ch][0]}</b><span>${NEW[q.ch]}</span></div><div class="price">${off ? `<s>${nice(S.digFull(s))}</s>` : ''}<b>${nice(S.digPrice(s))}</b></div></div>
      <p>${off ? `<b>${off}% off</b> for what you have done and what you gave the city.` : 'Everything people remember you for, and everything you pay for in the city, takes a tenth off.'}</p>
      <p><b>${one ? 'What are people starting to call you?' : 'And what kind, exactly?'}</b></p><div class="${one ? 'tiles three nine9' : 'picks'}">${all.map((x) => { const y = one ? S.PATHS[x] : S.PATHS[q.path].specs[x], t = S.turnPrice(s, x), st = x === q.spec ? next : 1; return one ? `<button data-act="digas" data-v="${x}" aria-pressed="${x === id}"><b>${y.name}</b><span>${fit.includes(x) ? 'Sounds like you' : 'If you like'}</span></button>` : `<button data-act="digas" data-v="${x}" aria-pressed="${x === id}"><b>${y.name}${x === q.spec ? ', go deeper' : t ? `, ${nice(t)} more` : ''}</b><small>${y.stages[st - 1].name}. ${y.stages[st - 1].line}</small></button>`; }).join('')}</div>${one ? `<div class="detail"><h3>${p.name}</h3><p>${p.line}</p><p>${p.wake}</p></div>` : ''}`,
    act('digdown', id, no || `Dig, ${nice(c)}`, !!no, 'main')];
  },
  goals: (s) => [`<p>Nobody asks for any of this. People just notice. Each one takes a tenth off the next dig, up to ${pc(S.MOST)} with the city.</p><div class="aims">${S.goals(s).map((g) => `<div class="${g.done ? 'done' : ''}"><div><b>${g.name}</b><p>${g.how}</p>${meter(g.part * 100)}</div><em>${g.done ? '10% off' : pc(g.part)}</em></div>`).join('')}</div>`, ''],
  city: (s) => STEPS.city(s),
  top(s) { const q = s.saga, at = q.hq || 'modest'; return [`<div class="split house2"><div class="pic">${hqArt(q.path, q.ch, at)}</div><div class="say"><h3>${S.hqName(s)}</h3><p>${S.HQS[at][3]}</p><p>A better building raises what the casino will take, and what people will do for you.</p></div></div><div class="picks">${Object.entries(S.HQS).map(([k, h]) => { const c = S.topPrice(s, k); return `<button data-act="raisetop" data-v="${k}" ${!c || s.clean < c ? 'disabled' : ''} aria-pressed="${k === at}"><b>${h[0]}${k === at ? '' : c ? `, ${nice(c)}` : ''}</b><small>${h[3]} Casino limit ×${h[2]}.</small></button>`; }).join('')}</div>`, '']; },
};
function rise(s, sel) {
  const q = s.saga, last = q.ch > 5, tabs = [...(last ? [] : [['dig', 'Dig deeper', nice(S.digPrice(s))], ['goals', 'Your name', `${q.done.length} of ${S.goalIds(s).length}`]]), ['city', 'The city', `${Cy.did(s).length} of ${Cy.ENOUGH}`], ...(q.ch > 1 && !last ? [['top', 'On top', S.HQS[q.hq || 'modest'][0]]] : [])], on = tabs.some(([t]) => t === sel.saga) ? sel.saga : tabs[0][0], [body, foot] = RISE[on](s, sel);
  return [S.AREAS[q.ch - 1].area, (tabs.length > 1 ? row('saga', tabs, on) : '') + body, foot || (last ? act('go', 'hq', 'Go to the Table', false, 'main') : '')];
}
/** The floor gives way. One card, and then you are looking at it. */
export async function landed(s, { ask }, o) {
  const q = s.saga, r = ROCK[q.ch - 1]; await ask(`<div class="stand gold">${bust(s.who, { ...o, mood: 70 })}</div><h2>${r[0]}</h2><p class="tale">Somebody’s shovel went through at four in the morning. There are ${ROCKF} more floors under you, and you can hear water a long way off.</p><p>Upstairs they have started calling it <b>${S.AREAS[q.ch - 1].area}</b>, and calling you ${q.ch === 2 ? `<b>${S.PATHS[q.path].name.toLowerCase()}</b>` : `<b>${S.PATHS[q.path].specs[q.spec].name.toLowerCase()}</b>`}. ${S.AREAS[q.ch - 1].casino} takes ${usd(S.quarter(s).max)} a round now.</p>`, [['ok', 'Have a look']], 'start');
}
export function chapter(s, sel) {
  if (s.bunk) return rise(s, sel);
  const q = s.saga, k = q.knock, tick = (ok) => (ok ? 'Done' : 'To do'), tabs = k ? [['path', q.ch === 1 ? 'Path' : 'Specialty', tick(k.path)], ['test', 'Test', tick(k.test)], ...(s.city ? [['city', 'The city', Cy.left(s) ? `${Cy.did(s).length} of ${Cy.ENOUGH}` : 'Done']] : []), ['house', s.bunk ? 'Dig' : 'Building', tick(q.pick)], ['who', 'People', `${q.with.length} of ${Math.min(S.canCome(s).length, S.seats(s))}`], ['plan', 'Plan', S.PLANS[q.plan][0]]] : s.city ? [['goals', q.ch > 5 ? 'The end' : 'Goals', q.ch > 5 ? '' : `${S.doneCount(s)} of ${S.NEED}`], ['city', 'The city', Cy.left(s) ? `${Cy.did(s).length} of ${Cy.ENOUGH}` : 'Done']] : [];
  const on = !k && !tabs.length ? 'goals' : tabs.some(([t]) => t === sel.saga) ? sel.saga : tabs[0][0], [body, foot] = on === 'goals' ? goalsTab(s) : STEPS[on](s, sel), no = k && S.notReady(s);
  return [`Chapter ${S.NUM[q.ch]}: ${TITLE[q.ch]}`, `${tabs.length ? row('saga', tabs, on) : ''}${k || on === 'city' ? '' : `<p>${S.seasonOf(s).name}, age ${S.ageOf(s)}. ${S.seasonOf(s).line}</p>`}${body}`, foot || (k ? act('sagaleave', '', no || (L.tasks(s).length ? 'Finish work first' : s.bunk ? 'Start digging' : 'Close the door behind you'), !!no || L.tasks(s).length > 0, 'main') : '')];
}

// ---- headquarters
const gauge = (s, m) => { const x = s.saga.link; return `<div class="own tight"><div><b>${m.name}</b><span>${x < 40 ? m.calm : x < 75 ? m.warm : m.hot}</span></div>${meter(x, x > 60)}</div>`; };
const prepRow = (s, list, no, name) => `<div class="acts tri">${Object.entries(list).map(([k, [n, line, sk]]) => { const w = no(s, k); return act(name, k, `<b>${n}</b><small>${w === 'Done.' ? 'Done' : w || `${line} +${SKILLS[sk][0]}`}</small>`, !!w, 'pale'); }).join('')}</div>`;
function contracts(s) {
  const q = s.saga, h = q.hit, x = S.target(s), names = `<div class="own tight"><div><b>${S.alias(s)}</b><span>${q.link < 40 ? 'Nobody connects you' : q.link < 75 ? 'People are starting to wonder' : 'One more mistake'}</span></div>${meter(q.link, q.link > 60)}<p class="soft">At 100, your street name and your real one meet, and it means life. It fades a little every week.</p></div>`;
  if (!h) { const b = S.board(s); return [`${names}${b.length ? `<div class="picks">${b.map((c) => `<button data-act="takehit" data-v="${c.id}"><b>${c.name}, ${usd(c.pay)}</b><small>${c.line}</small></button>`).join('')}</div>${dim('Take one, then plan it. Each step is an hour of your evening.')}` : '<p>The phone has stopped ringing. There is nobody left to call about.</p>'}`, '']; }
  const no = S.noNight(s);
  return [`${names}<div class="detail"><h3>${x.name}</h3><p>${h.prep.includes('watch') ? `<b>${x.secret}</b>` : x.line}</p><p><b>${usd(x.pay)}</b> dirty. About ${pc(S.hitRisk(s))} to be caught, and it carries <b class="red-t">life</b>. Brings your names ${S.linkGain(s)} closer.</p></div>${prepRow(s, S.PREPS, S.noPrep, 'prephit')}${no ? dim(no) : ''}`, `${act('dohit', '', 'Tonight', !!no, 'red')}${h.prep.includes('watch') ? act('sparehit', '', 'Let them run', !!no, 'pale') : ''}`];
}
function work(s) {
  const q = s.saga, o = q.op, d = O.stage(s), w = O.current(s), three = O.stageOf(s) === 3, P2 = O.powers(s), pays = O.weekly(s), top = `${gauge(s, O.meterOf(s))}<p class="soft"><b>${d.name}.</b> ${o.hold} ${O.unit(s)} here, ${nice(pays)} a week in all${O.laundry(s) ? `. It washes ${nice(O.laundry(s))} for 12%` : ''}.</p>`, feel2 = (id) => { const [a, b] = O.sides(s, id); return three ? ` Pleases ${low(P2[a])}, insults ${low(P2[b])}.` : ''; };
  if (!w) {
    const away = o.away.map((a) => { const m = q.crew.find((x) => x.id === a.id); return m ? `${m.name} is back in ${Math.max(1, a.due - s.day)} day${a.due - s.day > 1 ? 's' : ''}` : ''; }).filter(Boolean);
    return [`${top}<div class="picks">${O.board(s).map((x) => `<button data-act="optake" data-v="${x.id}" ${x.gone ? 'disabled' : ''}><b>${x.name}, ${nice(x.pay)}</b><small>${x.gone ? 'Somebody else got to it this season.' : x.line + feel2(x.id)}</small></button>`).join('')}</div>${dim(away.length ? away.join('. ') + '.' : 'Take one, plan it, then choose how it gets done.')}`, ''];
  }
  const r = (k, name, sub) => { const no = O.noDo(s, k); return act('op' + k, '', `<b>${name}</b><small>${no || sub}</small>`, !!no, 'pale'); }, friend = O.ally(s), risk = (k) => { const n = O.rise(s, k); return n ? `+${n} ${O.meterOf(s).name.toLowerCase()}` : 'Leaves no trace'; }, self = O.noDo(s, 'self');
  return [`${gauge(s, O.meterOf(s))}<div class="detail"><h3>${w.name}, ${nice(w.pay)}</h3><p>${o.job.prep.includes('watch') ? `<b>${w.secret}</b>` : w.line}${feel2(w.id)}</p></div>${prepRow(s, O.PREPS, O.noPrep, 'opprep')}
    <div class="acts grid2 ways">${r('buy', `Pay, ${nice(O.price(s, w))}`, risk('buy'))}${O.hasTeam(s) ? r('send', 'Send someone', 'Two to five days') : ''}${r('dirt', 'Use a secret', 'Leaves no trace')}${friend ? r('ally', `Ask ${RIVALS[friend].name.split(' ')[0]}`, 'Costs a friendship') : ''}</div>${dim(self || `“${about(O.gameOf(s)).title}”, two hours. ${risk('self')}.`)}`, act('opself', '', 'Do it yourself', !!self, 'main') + act('opdrop', '', 'Drop it', false, 'pale')];
}
function team(s, sel) {
  const q = s.saga, here = O.hopefuls(s), all = [...q.crew, ...here], m = all.find((x) => x.id === sel.hand) || all[0], mine = q.crew.includes(m), away = q.op.away.some((a) => a.id === m?.id), busy = L.tasks(s).length ? 'After work' : s.evening || L.hoursLeft(s) < 1 ? 'Too late tonight' : '';
  const cell = (x) => `<button data-act="pick" data-v="hand:${x.id}" aria-pressed="${x === m}">${some(stranger(x.face))}<span><b>${x.name}</b><small>${q.crew.includes(x) ? (q.op.away.some((a) => a.id === x.id) ? 'Out on a job' : `Loyalty ${Math.round(x.loyal)}`) : `Asks ${nice(O.fee(s, x))}`}</small></span></button>`;
  return [`<p><b>Working for you: ${q.crew.length} of ${O.room(s)}</b></p>${q.crew.length ? `<div class="peeps crew">${q.crew.map(cell).join('')}</div>` : dim('Nobody yet. You are still doing it all with your own hands.')}<p><b>Looking for work this season</b></p><div class="peeps crew">${here.map(cell).join('') || dim('Nobody until next season.')}</div>
    ${m ? `<div class="detail"><h3>${m.name}</h3><div class="pips">${[1, 2, 3, 4, 5, 6].map((i) => `<u class="${i <= m.skill ? "got" : ""}"></u>`).join('')}<span>Skill ${m.skill}</span></div><p>${m.met ? FLAW(m) : 'You have only read the letter.'} ${m.known ? `<b>${HID(m)}</b>` : 'You do not know what they are hiding.'}</p><div class="acts">${m.met ? '' : act('opmeet', m.id, busy || 'Interview, 1 hour', !!busy, 'pale')}${m.known ? '' : act('opdig', m.id, busy || `Dig, ${pc(O.digOdds(s))}`, !!busy, 'pale')}${mine ? act('optreat', m.id, m.treated === s.day ? 'Treated' : `Bonus, ${nice(O.bonus(s))}`, m.treated === s.day || s.clean < O.bonus(s), 'gold') + act('opfire', m.id, 'Let go', away, 'pale') : ''}</div></div>` : ''}`, m && !mine ? act('ophire', m.id, q.crew.length >= O.room(s) ? 'No room' : `Hire for ${nice(O.fee(s, m))}`, q.crew.length >= O.room(s) || s.clean < O.fee(s, m), 'main') : ''];
}
const said = (x) => `${x[0]}. ${x[1]}`, FLAW = (m) => said(FLAWS[m.flaw]), HID = (m) => said(HIDDEN[m.hidden]);
function powersTab(s) {
  const o = s.saga.op, done = o.wooed === s.day, c = O.court(s);
  return [`<div class="aims">${O.powers(s).map((n, i) => { const v = o.stand[i]; return `<div class="${v >= O.YOURS ? 'done' : ''}"><div><b>${n}</b><p>${v >= O.YOURS ? 'With you' : v <= -O.YOURS ? 'Working against you' : v > 15 ? 'Warming to you' : v < -15 ? 'Cold' : 'Undecided'}</p>${meter((v + 100) / 2, v <= -O.YOURS)}</div><div class="pair2">${act('opwoo', `${i}:money`, 'Lunch', done || s.clean < c, 'pale')}${act('opwoo', `${i}:dirt`, 'Secret', done || !s.saga.dirt.length, 'pale')}</div></div>`; }).join('')}</div>${dim(`${done ? 'One a day.' : `Lunch costs ${nice(c)}.`} Every job pleases one of them and insults another. At -${O.YOURS} they move against you each week.`)}`, ''];
}
function drawer(s, sel) {
  const d = s.saga.dirt, i = Math.min(d.length - 1, Math.max(0, +sel.secret || 0)), x = d[i];
  if (!x) return ['<div class="detail"><h3>Empty</h3><p>Look into a job before you finish it, and what you find out ends up in here.</p><p>A secret can finish a job without a trace, pass a test, ruin a rival, or turn a power around. You can also just sell it.</p></div>', ''];
  return [`<div class="picks two">${d.map((y, k) => `<button data-act="pick" data-v="secret:${k}" aria-pressed="${k === i}"><b>${y.on}</b></button>`).join('')}</div><div class="detail"><h3>${x.on}</h3><p>${x.t}</p>${dim(`${s.bunk ? `You learned this when you were in ${ROCK[x.ch - 1][0].toLowerCase()}` : `You learned this in chapter ${S.NUM[x.ch]}`}. Secrets are worth more the longer you keep them.`)}</div>`, act('opsell', i, `Sell it for ${nice(O.worthOf(s, x))}`, false, 'pale')];
}
function rivals(s) {
  const q = s.saga, busy = L.tasks(s).length ? 'After work.' : s.evening || L.hoursLeft(s) < 1 ? 'Needs an hour of the evening.' : '';
  return [`<div class="aims rivals">${Object.entries(RIVALS).map(([k, r]) => { const o = q.others[k], met = o.seen === s.day; return `<div class="${o.feel >= 60 ? 'done' : ''}"><div><b>${r.name}</b><p>${O.RUNG[o.rung]}. ${r.line}</p>${meter((o.feel + 100) / 2, o.feel < -20)}</div><div class="pair2">${act('rivalmeet', k, met ? 'Seen' : `Dinner, ${pc(O.meetOdds(s, k))}`, !!busy || met, 'pale')}${act('rivalruin', k, 'Ruin', !!busy || !q.dirt.length, 'red')}</div></div>`; }).join('')}</div>${dim(`${busy} They started when you did, and they are climbing too. At 80% they are allies who do you favors. Ruining one takes a secret.`)}`, ''];
}
function past(s) {
  const q = s.saga, busy = L.tasks(s).length ? 'After work.' : s.evening || L.hoursLeft(s) < 2 ? 'Needs two hours.' : '', o = q.owe;
  return [`${o ? `<div class="own tight"><div><b>${o.to || 'Augie Bell'} owns a piece of you</b><span>${usd(o.amount)}</span></div><p>4% a week, collected in person.</p><div class="acts">${act('payowe', '', s.clean >= o.amount ? 'Pay it all' : `Pay ${usd(Math.max(0, Math.floor(s.clean)))}`, s.clean < 1, 'gold')}</div></div>` : ''}
    <div class="own tight"><div><b>Julian Crane</b><span>${q.rival > 0 ? ['', 'A grudge', 'An enemy', 'Out for blood'][Math.min(3, q.rival)] : 'Not interested in you'}</span></div>${q.rival > 0 ? `<p>Most weeks he does something small. Going after him takes an evening: ${pc(S.ruinOdds(s))}.</p><div class="acts">${act('ruinhim', '', 'Ruin him', !!busy || q.seenAt === Math.floor((s.day - 1) / S.SEASON) + 1, 'red')}${act('peace', '', `Buy peace, ${nice(S.peaceCost(s))}`, s.clean < S.peaceCost(s), 'pale')}</div>` : ''}</div>
    ${q.built.length ? `<div class="own tight"><div><b>What you built before</b><span>${nice(q.built.reduce((x, b) => x + b.weekly, 0))} a week</span></div></div>` : ''}
    ${s.bunk && !q.behind.length ? '' : `<p><b>The people you left.</b> One try each${s.bunk ? '' : ' this chapter'}${busy || !q.behind.length ? '' : `, about ${pc(S.backOdds(s, q.behind[0]))}`}.</p>${q.behind.length ? `<div class="picks two">${q.behind.map((k) => { const x = q.tried.includes(k); return `<button data-act="winback" data-v="${k}" ${x || busy ? 'disabled' : ''}>${face(k)}<span><b>${short(k)}</b>${x ? '<small>Not again for now</small>' : ''}</span></button>`; }).join('')}</div>` : dim('Nobody is waiting for an apology.')}`}`, ''];
}

// ---- the Table
const strip = (s) => { const x = s.saga.table; return `<div class="own tight"><div><b>${x.acts} thing${x.acts === 1 ? '' : 's'} left in you today</b><span>Health ${Math.round(x.health)}, alarm ${Math.round(x.alarm)}</span></div>${meter(x.health, x.health < 32)}</div>`; };
function mapTab(s, sel) {
  const x = s.saga.table, id = x.lands[sel.tland] === undefined ? Object.keys(x.lands).find((k) => !Tb.noWork(s, k)) || 'bell' : sel.tland, l = C.LANDS[id], mine = Tb.isMine(s, id), no = Tb.noWork(s, id), h = Tb.holderOf(s, id), [verb, line] = Tb.VERB[s.saga.path];
  return [`${strip(s)}${chart(id, (k) => (Tb.isMine(s, k) ? 'held' : Tb.canReach(s, k) ? 'free' : 'far'), (k) => (Tb.isMine(s, k) ? 'Yours' : `${x.lands[k]}%`), (k) => (Tb.isMine(s, k) ? 'yours' : `${x.lands[k]}% yours`))}<div class="detail"><h3>${l.name}</h3><p>${mine ? `Pays you ${nice(l.str * 1e6)} a week.` : `${line} About +${Tb.pull(s, id)}%.`}</p><p class="soft">${h ? `${h.name} ${Tb.withUs(h) ? 'will not get in your way' : 'thinks of it as theirs'}.` : ''} ${mine ? '' : no}</p></div>`, mine ? '' : act('tland', id, verb, !!no, 'main') + act('tbuy', id, `Buy in, ${nice(Tb.buyCost(s, id))}`, !!no || s.clean < Tb.buyCost(s, id), 'pale') + act('tdirt', id, 'Secret', !!no || !s.saga.dirt.length, 'pale')];
}
const seatFace = (x) => (PEOPLE[x.face] ? face(x.face) : some(stranger([...x.face].reduce((a, c) => a + c.charCodeAt(0), 0))));
function seatsTab(s, sel) {
  const all = Tb.seatsOf(s), x = all.find((y) => y.id === sel.seat) || all.find((y) => !Tb.withUs(y)) || all[0], no = Tb.noSeat(s, x.id), n = Tb.proof(s);
  return [`${strip(s)}<div class="peeps">${all.map((y) => `<button data-act="pick" data-v="seat:${y.id}" aria-pressed="${y.id === x.id}">${seatFace(y)}<span><b>${y.name}</b>${meter(y.out ? 0 : (y.feel + 100) / 2)}<small>${y.out ? 'Gone' : Tb.withUs(y) ? 'With you' : y.feel < 0 ? 'Against you' : 'Listening'}</small></span></button>`).join('')}</div><div class="detail"><h3>${x.name}</h3><p>${x.line} Watches over ${x.lands.map((k) => C.LANDS[k].name).join(' and ')}.</p><p class="soft">${no || `Removing someone takes ${n > 1 ? 'two secrets' : 'a secret'}. You have ${s.saga.dirt.length}.`}</p></div>`, act('tcourt', x.id, `Dinner, ${pc(Tb.seatOdds(s, x.id))}`, !!no || Tb.withUs(x), 'main') + act('tpress', x.id, 'Press them', !!no || !s.saga.dirt.length || Tb.withUs(x), 'pale') + act('tremove', x.id, 'Remove', !!no || s.saga.dirt.length < n, 'red')];
}
function chair(s) {
  const x = s.saga.table, tired = x.acts < 1, wk = s.day, k = s.kid;
  return [`${strip(s)}<div class="acts grid2">${act('trest', '', `<b>Rest</b><small>${x.rested === s.day ? 'Done today' : 'A little health back'}</small>`, tired || x.rested === s.day, 'pale')}${act('tfind', '', `<b>Read old letters</b><small>${x.dug === wk ? 'Done this week' : 'You might find a secret'}</small>`, tired || x.dug === wk, 'pale')}${k ? act('tteach', '', `<b>Teach ${k.name}</b><small>${x.taught === wk ? 'Done this week' : 'Patience, and a skill'}</small>`, tired || x.taught === wk, 'pale') : ''}</div>
    ${k ? `<div class="own tight"><div><b>${k.name}</b><span>${x.heir < 40 ? 'Content to wait' : x.heir < 75 ? 'Getting restless' : 'Tired of waiting'}</span></div>${meter(x.heir, x.heir > 74)}</div>` : ''}<div class="detail"><h3>${x.won ? 'It is done' : 'How this ends'}</h3><p>${x.won ? 'Sit here until it ends, or get up while you still can.' : `Hold ${Tb.AIM} countries with ${Tb.SIDE} of the six beside you, or take all six off the Table. ${x.mine.length} held, ${Tb.seatsOf(s).filter(Tb.withUs).length} beside you.`}</p><p>${Tb.tribute(s) ? `The world pays you ${nice(Tb.tribute(s))} a week.` : 'Nobody pays you yet.'} Every week costs you some health.</p></div>`, act('thand', '', k ? `Give the chair to ${k.name}` : 'Get up from the chair', false, x.won ? 'main' : 'pale')];
}
const TABS = { work, hits: contracts, team, powers: powersTab, dirt: drawer, others: rivals, past, map: mapTab, seats: seatsTab, chair };
export function hq(s, sel) {
  const q = s.saga, st = O.stageOf(s), last = q.ch === 6, d = `${q.dirt.length} kept`, tabs = last ? [['map', 'The map', `${q.table.mine.length} of 13`], ['seats', 'The others', `${Tb.seatsOf(s).filter(Tb.withUs).length} of 6`], ['chair', 'Your chair', q.table.won ? 'Done' : 'The day'], ['dirt', 'Secrets', d], ['past', 'Past', '']] : [...(S.openContracts(s) ? [['hits', 'Contracts', q.hit ? 'One open' : `${q.closed} closed`]] : [['work', 'Work', q.op.job ? 'One open' : 'Pick one']]), ...(st >= 2 ? [['team', 'Team', `${q.crew.length} of ${O.room(s)}`]] : []), ...(st >= 3 ? [['powers', 'Powers', `${O.withYou(s)} of 5`]] : []), ['dirt', 'Secrets', d], ['others', 'Rivals', ''], ['past', 'Past', q.owe ? 'You owe' : q.rival > 0 ? 'An enemy' : 'Quiet']];
  const on = tabs.some(([x]) => x === sel.hq) ? sel.hq : tabs[0][0], [body, foot] = TABS[on](s, sel); return [last ? 'The Table' : S.hqName(s), row('hq', tabs, on) + body, foot];
}
/** What headquarters is waiting for, in a few words. */
export function hqLine(s) {
  const q = s.saga; if (q.ch < 2) return ''; if (q.ch === 6) return `${q.table.mine.length} of 13 countries`; if (S.openContracts(s)) return q.hit ? 'A contract open' : 'Cards waiting'; return q.op.job ? 'Work in hand' : 'Pick some work';
}
export const hqHot = (s) => { const q = s.saga; return q.ch === 6 ? q.table.acts > 0 : S.openContracts(s) ? !q.hit : !q.op.job; };
/** Whom to send, or which secret to spend. Null when the player thinks better of it. */
export const sendWho = async (s, { ask }) => { const v = await ask('<h2>Who goes?</h2>', [...O.free(s).map((m) => [m.id, `${m.name}<small>Skill ${m.skill}, about ${pc(O.sendOdds(s, m))}</small>`, 'pale']), ['', 'Nobody', 'pale none']], 'start answer'); return v || null; };
export const whichSecret = async (s, { ask }) => { const v = await ask('<h2>Which secret?</h2><p>You only get to use it once.</p>', [...s.saga.dirt.slice(0, 6).map((d, i) => [i, d.on, 'pale']), ['n', 'Keep them', 'pale none']], 'start answer'); return v === 'n' ? null : +v; };
/** A whole new path, once in a life. */
export async function turn(s, { ask }) {
  const p = await ask('<h2>Become somebody else</h2><p>What you built keeps paying, at half.</p>', [...Object.entries(S.PATHS).filter(([k]) => k !== s.saga.path).map(([k, x]) => [k, x.name, 'pale']), ['', 'Stay as you are', 'pale none']], 'menu'); if (!p) return;
  const v = await ask(`<h2>${S.PATHS[p].name}</h2><p>${S.PATHS[p].line}</p>`, [...Object.entries(S.PATHS[p].specs).map(([k, x]) => [k, `${x.name}<small>${x.line}</small>`, 'pale']), ['', 'Never mind', 'pale none']], 'start answer'); if (v) S.chooseSpec(s, v);
}
/** The last look back, before the card. */
export async function epilogue(s, { ask }) {
  for (const x of Tb.epilogue(s)) await ask(`${room(s, x.at, x.who)}<h2>${x.title}</h2><p class="tale">${x.text}</p>`, [['ok', 'Go on']], 'start mem');
}

// ---- the jump
const older = (s) => ({ ...s.who, hairColor: '#b9b6ae' });
const SCENERY = {
  flat: () => `<path d="M0 0h400v200H0z" fill="#33272a"/><path d="M0 165h400v35H0z" fill="#23191a"/><path d="M34 26h86v90H34z" fill="#121c2e" stroke="#5b4034" stroke-width="6"/><path d="M77 26v90M34 70h86" stroke="#5b4034" stroke-width="4"/>${[[46, 84], [60, 92], [92, 78], [104, 96]].map(([x, y]) => `<path d="M${x} ${y}h8v10h-8z" fill="#e0a24e"/>`).join('')}<path d="M296 34h66v131h-66z" fill="#6b4530"/><path d="M306 46h46v44h-46zM306 102h46v50h-46z" fill="#5a3827"/><circle cx="304" cy="104" r="4" fill="#dba04f"/><path d="M200 0v22" stroke="#111" stroke-width="2"/><circle cx="200" cy="28" r="7" fill="#f3cf86"/><circle cx="200" cy="28" r="34" fill="#f3cf86" opacity=".12"/>`,
  cell: () => `<rect width="400" height="200" fill="#1c2528"/><rect y="150" width="400" height="50" fill="#2b3437"/>${Array.from({ length: 21 }, (_, i) => `<rect x="${i * 20}" width="3" height="150" fill="#46545a"/>`).join('')}<circle cx="330" cy="38" r="20" fill="#d9d2c0"/><path d="M330 38V25M330 38l9 5" stroke="#15191b" stroke-width="2.500"/>`,
  ward: () => '<rect width="400" height="200" fill="#26383d"/><rect x="250" y="20" width="110" height="90" fill="#8fa9ad"/><path d="M305 20v90M250 65h110" stroke="#26383d" stroke-width="4"/><path d="M60 14v140M46 14h28" stroke="#8a989b" stroke-width="4"/><rect x="50" y="26" width="20" height="36" rx="5" fill="#c9d6d2"/><rect y="156" width="400" height="44" fill="#c8c4b6"/><rect x="120" y="138" width="160" height="40" rx="14" fill="#e4e0d3"/>',
  tower: () => `<rect width="400" height="200" fill="#0b1220"/>${Array.from({ length: 16 }, (_, i) => { const h = 40 + (i * 53) % 90; return `<rect x="${i * 26}" y="${170 - h}" width="22" height="${h}" fill="#162133"/>${[0, 1, 2, 3].map((j) => `<rect x="${i * 26 + 4 + (j % 2) * 9}" y="${178 - h + (j >> 1) * 16}" width="5" height="8" fill="${(i * 3 + j) % 4 ? '#e3a860' : '#22304a'}"/>`).join('')}`; }).join('')}<path d="M133 0v170M266 0v170" stroke="#000" stroke-width="6"/><rect y="168" width="400" height="32" fill="#15191b"/>`,
};
const room = (s, at, who) => `<div class="then"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENERY[at]()}</svg>${bust(who || older(s), { mood: who ? 60 : 35, suit: at === 'tower' })}</div>`;
/** Plays the whole jump, one memory at a time. It can be left and picked up again. */
export async function jump(s, { ask, save, esc }) {
  const j = s.saga.jump, [place, line] = S.SETTINGS[j.at];
  if (!j.i) await ask(`${room(s, j.at)}<h2>Years later</h2><p>${place}. ${line}</p><p class="tale">“You want to know how I got from there to here,” says ${esc(s.who.name)}, much older. “Alright. Some of this I am sure about.”</p>`, [['ok', 'Listen']], 'start mem');
  while (S.memory(s)) {
    const m = S.memory(s), last = j.i, v = await ask(`${room(s, j.at)}<p class="step2">${last + 1} of ${j.list.length}${m.play ? ', yours to decide' : ''}</p><p class="tale">“${m.text.replaceAll('“', '‘').replaceAll('”', '’')}”</p>`, m.play ? m.c.map((c, i) => [i, esc(c[0]), 'pale']) : [['0', 'Go on']], `start mem ${m.play ? 'answer' : ''}`);
    if (m.src === 'lie') await ask(`<div class="stand night-in">${m.by ? bust(PEOPLE[m.by].look, { mood: 20 }) : bust(older(s), { mood: 10 })}</div><h2>${m.say}</h2><p>${m.by ? `${PEOPLE[m.by].name} has been standing in the doorway.` : 'You said it to yourself, out loud.'} Neither of you says anything else about it.</p>`, [['ok', 'It is how I remember it']], 'start mem');
    const said = S.answerMemory(s, m.play ? +v : 0); save(); if (said) await ask(`${room(s, j.at)}<p class="tale">“${said}”</p>`, [['ok', 'Go on']], 'start mem');
  }
  const wake = S.land(s); save();
  await ask(`<div class="stand gold">${bust(s.who, { mood: 60 })}</div><h2>Chapter ${S.NUM[s.saga.ch]}</h2><p><b>${S.AREAS[s.saga.ch - 1].area}, age ${S.ageOf(s)}. ${TITLE[s.saga.ch]}.</b></p><div class="list wake">${wake.map(([t, ok]) => `<div><span>${esc(t)}.</span><b class="${ok ? 'good-t' : 'red-t'}">${ok ? '✓' : '!'}</b></div>`).join('')}</div>`, [['ok', 'Wake up']], 'start');
}
/** Somebody at the door, or on the phone. */
export async function visit(s, { ask, save, esc, look }) {
  const x = S.scene(s), w = { me: s.who, old: older(s), visitor: S.visitor(s)?.look, augie: S.VISITOR[1].look, crane: PEOPLE.crane.look, voss: PEOPLE.voss.look, ...FACES }[x.who];
  const v = await ask(`<div class="stand ${x.who === 'me' ? 'gold' : 'night-in'}">${bust(w, x.who === 'me' ? look({ mood: 55 }) : { mood: x.who === 'old' ? 25 : 55, suit: x.who === 'crane' })}</div><h2>${x.title}</h2>${x.sub ? `<p><b>${x.sub}</b></p>` : ''}<p class="tale">${esc(x.text)}</p>${x.more ? `<p>${esc(x.more)}</p>` : ''}`, x.c.map((c, i) => [i, esc(c[0]), i ? 'pale' : '', c[2]]), 'start answer');
  const said = S.answerScene(s, +v); save(); if (said) await ask(`<p class="tale">${esc(said)}</p>`, [['ok', 'Continue']], 'start');
}
/** Three cards, face down. */
export async function card(s, prize, { ask, save }) {
  const back = '<svg viewBox="0 0 60 84"><rect x="1" y="1" width="58" height="82" rx="6" fill="#7c2620" stroke="#e9e0cd" stroke-width="2"/><path d="M12 14h36v56H12z" fill="none" stroke="#dba04f" stroke-width="2"/></svg>';
  if (await ask(`<div class="stand night-in">${bust(S.visitor(s).look, { mood: 75 })}</div><h2>Find the lady</h2><p>${prize === 'hq' ? 'Win, and the building is half price.' : 'Win, and one goal of the next chapter is already done.'} Lose, and you owe a favor you cannot refuse.</p>`, [['y', 'Deal'], ['n', 'Not today', 'pale']], 'start') !== 'y') return;
  const v = +await ask(`<h2>Which one?</h2><div class="lady">${back.repeat(3)}</div>`, [[0, 'Left'], [1, 'Middle'], [2, 'Right']], 'start'), won = S.cardGame(s, prize), at = won ? v : (v + 1 + (s.day % 2)) % 3; save();
  const open = (q) => `<svg viewBox="0 0 60 84"><rect x="1" y="1" width="58" height="82" rx="6" fill="#efe8d8" stroke="${q ? '#dba04f' : '#8d8a7e'}" stroke-width="${q ? 3 : 1}"/><text x="30" y="52" text-anchor="middle" font-size="30" font-weight="700" fill="${q ? '#9a2b23' : '#15191b'}">${q ? 'Q' : '7'}</text></svg>`;
  await ask(`<h2>${won ? 'There she is' : 'Not that one'}</h2><div class="lady">${[0, 1, 2].map((i) => open(i === at)).join('')}</div><p>${won ? 'He laughs, and means it.' : '“I’ll ring you,” he says.'}</p>`, [['ok', 'Continue']], 'start');
}
/** Whom to hand over. */
export async function sell(s, { ask }) {
  const v = await ask(`<h2>Who do you give him?</h2><p>They will know it was you.</p>`, [...S.marks(s).slice(0, 5).map((k) => [k, `${PEOPLE[k].name}<small>Trusts you ${Math.round(s.people[k].trust)} of 100</small>`, 'red']), ['n', 'Nobody', 'pale']], 'start answer'); if (v !== 'n') S.testSell(s, v);
}
