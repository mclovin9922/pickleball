// The chapters on screen: goals, the visitor's offer, contracts, unfinished business, and the jump.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as S from '../engine/saga.js';
import { PEOPLE } from '../engine/people.js';
import { SKILLS } from '../engine/self.js';
import { act, meter } from './you.js';
import { nice } from './crew.js';
import { bust, portrait } from './avatar.js';
import { homeArt } from './street.js';
import { about } from './games.js';

const { usd } = L, pc = (x) => Math.round(x * 100) + '%';
const row = (key, list, on) => `<div class="tabs2 n${list.length}">${list.map(([k, n, sub]) => `<button data-act="pick" data-v="${key}:${k}" aria-pressed="${k === on}">${n}<small>${sub}</small></button>`).join('')}</div>`;
const face = (k) => `<span class="face-sm">${portrait(PEOPLE[k].look, { mood: 60 })}</span>`, short = (k) => PEOPLE[k].name.replace(/^Det\. Harlan /, 'Det. ').replace(/ (Delacroix|Marsh|Linden|Bellamy|Crane)$/, '');
const TITLE = ['', 'Nobody', 'Up and coming'];

/** The bar under the buttons: how close the knock is, or what the visitor is still waiting for. */
export function bar(s) {
  const q = s.saga, k = q.knock, n = S.doneCount(s), late = k && q.ch === 1 && !k.late;
  const [a, x, b] = q.ended ? ['Chapter two', 100, '<b>Finished</b>'] : k ? [late ? `<b>${S.daysLeft(s)} days</b> to answer` : 'The offer stands', late ? S.daysLeft(s) / S.WAIT * 100 : 100, `<b>${S.notReady(s) || 'Ready to go'}</b>`] : [`Chapter ${q.ch}`, Math.min(1, n / S.NEED) * 100, `<b>${n} of ${S.NEED}</b> goals`];
  return `<button class="goal" data-act="go" data-v="chapter"><span>${a}</span><i><u style="width:${x}%"></u></i><span>${b}</span></button>`;
}
function goalsTab(s) {
  const q = s.saga, c = S.SKIP[q.ch], skip = S.canSkip(s);
  return [`<div class="aims">${S.goals(s).map((g) => `<div class="${g.done ? 'done' : ''}"><div><b>${g.name}</b><p>${g.how}</p>${meter(g.part * 100)}</div>${g.done ? '<em>Done</em>' : skip ? act('skipgoal', g.id, `Buy, ${nice(c)}`, s.clean < c, 'pale') : `<em>${pc(g.part)}</em>`}</div>`).join('')}</div>
    <p class="soft">${q.ended ? 'Midtown is the next thing to be built. Riverside is yours until then.' : `Any three bring somebody to your door${q.head ? ', and one is already won' : ''}. ${skip ? 'Money can stand in for one.' : 'You have already paid for one.'}`}</p>`, ''];
}
const STEPS = {
  path(s) {
    const q = s.saga, k = q.knock, one = q.ch === 1, all = one ? S.fits(s).map((id) => [id, S.PATHS[id].name, S.PATHS[id].line]) : Object.entries(S.PATHS[q.path].specs).map(([id, x]) => [id, ...x]), now = all.find(([id]) => id === k.path);
    return [`<div class="visit"><div class="pic">${bust(S.visitor(s).look, { mood: 55 })}</div><p>${one ? '“I’ve watched you. There are three people you could turn into.”' : '“Nobody pays for a bit of everything. What are you?”'}</p></div><div class="picks">${all.map(([id, n, line]) => `<button data-act="sagapath" data-v="${id}" aria-pressed="${k.path === id}" ${k.test ? 'disabled' : ''}><b>${n}</b><small>${line}</small></button>`).join('')}</div><p class="soft">${now && one ? `You would wake up with this running: ${S.PATHS[k.path].wake.charAt(0).toLowerCase()}${S.PATHS[k.path].wake.slice(1)}` : one ? 'These three fit what you have done so far.' : 'This decides what the next chapter is about.'}</p>`, ''];
  },
  test(s) {
    const k = s.saga.knock, ok = !!k.path && !k.test, wait = S.jobWait(s), who = S.marks(s), pickd = who.length ? who : [];
    if (k.test) return ['<div class="detail"><h3>That is settled</h3><p>' + { job: 'You did what was asked, and did it well.', favor: 'You owe a favor. It will be called in.', sell: 'You made one phone call. You remember the room.' }[k.test] + '</p></div>', ''];
    return [`<div class="picks">${Object.entries(S.TESTS).map(([id, [n, line]]) => `<button data-act="sagatest" data-v="${id}" ${!ok || (id === 'job' && wait) || (id === 'sell' && !pickd.length) ? 'disabled' : ''}><b>${n}</b><small>${id === 'job' && wait ? `He will ask again in ${wait} day${wait > 1 ? 's' : ''}.` : id === 'sell' && !pickd.length ? 'Nobody trusts you enough to be worth selling.' : line}</small></button>`).join('')}</div><p class="soft">${k.path ? `The job on offer is “${about(S.testGame(s)).title}”. You choose which test to take.` : 'Choose what you want to be first.'}</p>`, ''];
  },
  house(s) {
    const q = s.saga, k = q.knock, id = q.house || 'modest', h = S.HOUSES[id], c = S.housePrice(s, id);
    return [`<div class="tiles three">${Object.entries(S.HOUSES).map(([x, y]) => `<button data-act="sagahouse" data-v="${x}" aria-pressed="${q.house === x}"><b>${{ modest: 'Modest', good: 'Good', grand: 'Grand' }[x]}</b><span>${usd(S.housePrice(s, x))}</span></button>`).join('')}</div>
      <div class="split house2"><div class="pic">${homeArt(2)}</div><div class="say"><h3>${h.name}</h3><p>${h.line}</p><p>The Palisade takes <b>${usd(h.max)}</b> a round. +${h.motion} Motion.${id === 'grand' ? ' <b>Room for a third person.</b>' : ''}</p><p>${s.clean >= c ? `You have ${usd(Math.floor(s.clean))}.` : id === 'modest' ? `<b class="red-t">You are ${usd(Math.ceil(c - s.clean))} short.</b> Augie lends it at half as much again, and collects weekly.` : `<b class="red-t">You are ${usd(Math.ceil(c - s.clean))} short.</b>`}</p></div></div>
      ${k.late ? '<p class="soft">Late offers cost a third more, and nobody is playing cards.</p>' : k.game ? `<p class="soft">${k.game > 0 ? (k.prize === 'house' ? 'You won the card game. The house is half price.' : 'You won the card game. The next chapter starts one goal ahead.') : 'You lost the card game. Augie is owed a favor.'}</p>` : `<div class="own tight"><p><b>One game, ${pc(S.cardOdds(s))} yours.</b> Lose, and you owe a favor you cannot refuse.</p><div class="acts">${act('sagacard', 'house', 'Play for half price', false, 'gold')}${act('sagacard', 'head', 'Play for a head start', false, 'gold')}</div></div>`}`, ''];
  },
  who(s) {
    const q = s.saga, can = S.canCome(s), kin = [s.partner?.name, s.kid?.name].filter(Boolean);
    return [`<p><b>Choose ${S.seats(s)}.</b> The rest stay in the Flats, and most of them will not forgive you.</p><div class="peeps">${can.map((k) => `<button data-act="sagabring" data-v="${k}" aria-pressed="${q.with.includes(k)}">${face(k)}<span><b>${short(k)}</b>${meter(s.people[k].trust)}<small>${PEOPLE[k].role}</small></span></button>`).join('')}</div><p class="soft">${kin.length ? `${kin.join(' and ')} come${kin.length > 1 ? '' : 's'} with you anyway.` : 'Someone you love would come without taking a place.'}</p>`, ''];
  },
  plan(s) {
    const q = s.saga, put = L.r2(Math.max(0, s.clean) * q.stake);
    return [`<p>Seven to nine years will go by. What will you do with them?</p><div class="acts grid2">${Object.entries(S.PLANS).map(([k, [n, line]]) => `<button class="pale" data-act="sagaplan" data-v="${k}" aria-pressed="${q.plan === k}"><b>${n}</b><small>${line}</small></button>`).join('')}</div><p><b>Put away ${usd(put)}</b> for the plan to work on.</p><div class="tabs2 n4">${S.STAKES.map((x) => `<button data-act="sagastake" data-v="${x}" aria-pressed="${q.stake === x}">${x ? pc(x) : 'None'}<small>of your cash</small></button>`).join('')}</div><p class="soft">Chance never takes more than about an eighth of what you have. Bigger losses need a reason.</p>`, ''];
  },
};
function contracts(s, sel) {
  const q = s.saga, h = q.hit, x = S.target(s), names = `<div class="own tight"><div><b>${S.alias(s)}</b><span>${q.link < 40 ? 'Nobody connects you' : q.link < 75 ? 'People are starting to wonder' : 'One more mistake'}</span></div>${meter(q.link, q.link > 60)}<p class="soft">At 100, your street name and your real one meet, and it means life. It fades a little every week.</p></div>`;
  if (!h) { const b = S.board(s), wait = s.hitDay - s.day; return [`${names}${b.length ? `<div class="picks">${b.map((c) => `<button data-act="takehit" data-v="${c.id}" ${wait > 0 ? 'disabled' : ''}><b>${c.name}, ${usd(c.pay)}</b><small>${c.line}</small></button>`).join('')}</div><p class="soft">${wait > 0 ? `Let the last one go cold for ${wait} more day${wait > 1 ? 's' : ''}.` : 'Take one, then plan it over a few evenings.'}</p>` : '<p>The phone has stopped ringing. You have closed everything in Riverside.</p>'}`, '']; }
  const no = S.noNight(s);
  return [`${names}<div class="detail"><h3>${x.name}</h3><p>${h.prep.includes('watch') ? `<b>${x.secret}</b>` : x.line}</p><p><b>${usd(x.pay)}</b> dirty. About ${pc(S.hitRisk(s))} to be caught, and it carries <b class="red-t">life</b>. Brings your names ${S.linkGain(s)} closer.</p></div><div class="acts tri">${Object.entries(S.PREPS).map(([k, [n, line, sk]]) => { const w = S.noPrep(s, k); return act('prephit', k, `<b>${n}</b><small>${w && w !== 'Done.' ? w : w ? 'Done' : `${line.split('. ')[1] || line} +${SKILLS[sk][0]}`}</small>`, !!w, 'pale'); }).join('')}</div>${no ? `<p class="soft">${no}</p>` : ''}`, `${act('dohit', '', 'Tonight', !!no, 'red')}${h.prep.includes('watch') ? act('sparehit', '', 'Let them run', !!no, 'pale') : ''}`];
}
function past(s) {
  const q = s.saga, busy = L.tasks(s).length ? 'After work.' : s.evening || L.hoursLeft(s) < 2 ? 'Needs two hours.' : '', o = q.owe;
  return [`${!s.home ? `<div class="own tight"><p>You lost the house.</p><div class="acts">${act('sagaback', '', `Back to Riverside, ${usd(S.HOUSES.modest.price)}`, s.clean < S.HOUSES.modest.price, 'main')}</div></div>` : ''}${o ? `<div class="own tight"><div><b>Augie Bell owns a piece of you</b><span>${usd(o.amount)}</span></div><p>4% a week, collected in person. </p><div class="acts">${act('payowe', '', s.clean >= o.amount ? 'Pay it all' : `Pay ${usd(Math.max(0, Math.floor(s.clean)))}`, s.clean < 1, 'gold')}</div></div>` : ''}
    <div class="own tight"><div><b>Julian Crane</b><span>${q.rival > 0 ? ['', 'A grudge', 'An enemy', 'Out for blood'][Math.min(3, q.rival)] : 'Not interested in you'}</span></div>${q.rival > 0 ? `<p>Most weeks he does something small. Going after him takes an evening: ${pc(S.ruinOdds(s))}.</p><div class="acts">${act('ruinhim', '', 'Ruin him', !!busy || q.seenAt === Math.floor((s.day - 1) / S.SEASON) + 1, 'red')}${act('peace', '', `Buy peace, ${nice(S.peaceCost(s))}`, s.clean < S.peaceCost(s), 'pale')}</div>` : ''}</div>
    <p><b>The people you left.</b> One try each this chapter${busy || !q.behind.length ? '' : `, about ${pc(S.backOdds(s, q.behind[0]))}`}.</p>${q.behind.length ? `<div class="picks two">${q.behind.map((k) => { const t = q.tried.includes(k); return `<button data-act="winback" data-v="${k}" ${t || busy ? 'disabled' : ''}>${face(k)}<span><b>${short(k)}</b><small>${t ? 'Not this chapter' : busy || 'Knock on their door'}</small></span></button>`; }).join('')}</div>` : '<p class="soft">Nobody is waiting for an apology.</p>'}`, ''];
}
export function chapter(s, sel) {
  const q = s.saga, k = q.knock, live = k && !q.ended, tick = (ok) => (ok ? 'Done' : 'To do'), tabs = [];
  if (live) { tabs.push(['path', q.ch === 1 ? 'Path' : 'Specialty', tick(k.path)], ['test', 'Test', tick(k.test)]); if (q.ch === 1) tabs.push(['house', 'House', tick(q.house)], ['who', 'People', `${q.with.length} of ${S.seats(s)}`], ['plan', 'Plan', S.PLANS[q.plan][0]]); }
  else tabs.push(['goals', 'Goals', `${Math.min(S.NEED, S.doneCount(s))} of ${S.NEED}`]);
  if (S.openContracts(s)) tabs.push(['hits', 'Contracts', q.hit ? 'One open' : `${q.closed} closed`]); if (q.ch === 2) tabs.push(['past', 'Past', q.owe ? 'You owe' : q.rival > 0 ? 'An enemy' : 'Quiet']);
  const on = tabs.some(([t]) => t === sel.saga) ? sel.saga : tabs[0][0], [body, foot] = on === 'goals' ? goalsTab(s) : on === 'hits' ? contracts(s, sel) : on === 'past' ? past(s) : STEPS[on](s), no = live && S.notReady(s);
  return [`Chapter ${q.ch === 1 ? 'one' : 'two'}: ${TITLE[q.ch]}`, `${tabs.length > 1 ? row('saga', tabs, on) : ''}${on === 'goals' ? `<p>${S.seasonOf(s).name}, age ${S.ageOf(s)}. ${S.seasonOf(s).line}</p>` : ''}${body}`, foot || (live ? act('sagaleave', '', no || (L.tasks(s).length ? 'Finish work first' : q.ch === 1 ? 'Close the door behind you' : 'Tell her who you are'), !!no || L.tasks(s).length > 0, 'main') : '')];
}

// ---- the jump
const older = (s) => ({ ...s.who, hairColor: '#b9b6ae' });
const SCENERY = {
  cell: () => `<rect width="400" height="200" fill="#1c2528"/><rect y="150" width="400" height="50" fill="#2b3437"/>${Array.from({ length: 21 }, (_, i) => `<rect x="${i * 20}" width="3" height="150" fill="#46545a"/>`).join('')}<circle cx="330" cy="38" r="20" fill="#d9d2c0"/><path d="M330 38V25M330 38l9 5" stroke="#15191b" stroke-width="2.500"/>`,
  ward: () => '<rect width="400" height="200" fill="#26383d"/><rect x="250" y="20" width="110" height="90" fill="#8fa9ad"/><path d="M305 20v90M250 65h110" stroke="#26383d" stroke-width="4"/><path d="M60 14v140M46 14h28" stroke="#8a989b" stroke-width="4"/><rect x="50" y="26" width="20" height="36" rx="5" fill="#c9d6d2"/><rect y="156" width="400" height="44" fill="#c8c4b6"/><rect x="120" y="138" width="160" height="40" rx="14" fill="#e4e0d3"/>',
  tower: () => `<rect width="400" height="200" fill="#0b1220"/>${Array.from({ length: 16 }, (_, i) => { const h = 40 + (i * 53) % 90; return `<rect x="${i * 26}" y="${170 - h}" width="22" height="${h}" fill="#162133"/>${[0, 1, 2, 3].map((j) => `<rect x="${i * 26 + 4 + (j % 2) * 9}" y="${178 - h + (j >> 1) * 16}" width="5" height="8" fill="${(i * 3 + j) % 4 ? '#e3a860' : '#22304a'}"/>`).join('')}`; }).join('')}<path d="M133 0v170M266 0v170" stroke="#000" stroke-width="6"/><rect y="168" width="400" height="32" fill="#15191b"/>`,
};
const room = (s, at) => `<div class="then"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENERY[at]()}</svg>${bust(older(s), { mood: 35, suit: at === 'tower' })}</div>`;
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
  await ask(`<div class="stand gold">${bust(s.who, { mood: 60 })}</div><h2>Chapter two</h2><p><b>Riverside, age ${S.ageOf(s)}. Up and coming.</b></p><div class="list wake">${wake.map(([t, ok]) => `<div><span>${esc(t)}.</span><b class="${ok ? 'good-t' : 'red-t'}">${ok ? '✓' : '!'}</b></div>`).join('')}</div>`, [['ok', 'Wake up']], 'start');
}
/** Somebody at the door, or on the phone. */
export async function visit(s, { ask, save, esc, look }) {
  const x = S.scene(s), w = { me: s.who, old: older(s), visitor: S.visitor(s).look, augie: S.VISITOR[1].look, crane: PEOPLE.crane.look, voss: PEOPLE.voss.look }[x.who];
  const v = await ask(`<div class="stand ${x.who === 'me' ? 'gold' : 'night-in'}">${bust(w, x.who === 'me' ? look({ mood: 55 }) : { mood: x.who === 'old' ? 25 : 55, suit: x.who === 'crane' })}</div><h2>${x.title}</h2>${x.sub ? `<p><b>${x.sub}</b></p>` : ''}<p class="tale">${esc(x.text)}</p>${x.more ? `<p>${esc(x.more)}</p>` : ''}`, x.c.map((c, i) => [i, esc(c[0]), i ? 'pale' : '', c[2]]), 'start answer');
  const said = S.answerScene(s, +v); save(); if (said) await ask(`<p class="tale">${esc(said)}</p>`, [['ok', 'Continue']], 'start');
}
/** Three cards, face down. */
export async function card(s, prize, { ask, save }) {
  const back = '<svg viewBox="0 0 60 84"><rect x="1" y="1" width="58" height="82" rx="6" fill="#7c2620" stroke="#e9e0cd" stroke-width="2"/><path d="M12 14h36v56H12z" fill="none" stroke="#dba04f" stroke-width="2"/></svg>';
  if (await ask(`<div class="stand night-in">${bust(S.visitor(s).look, { mood: 75 })}</div><h2>Find the lady</h2><p>${prize === 'house' ? 'Win, and the house is half price.' : 'Win, and one goal of the next chapter is already done.'} Lose, and you owe him a favor you cannot refuse.</p>`, [['y', 'Deal'], ['n', 'Not today', 'pale']], 'start') !== 'y') return;
  const v = +await ask(`<h2>Which one?</h2><div class="lady">${back.repeat(3)}</div>`, [[0, 'Left'], [1, 'Middle'], [2, 'Right']], 'start'), won = S.cardGame(s, prize), at = won ? v : (v + 1 + (s.day % 2)) % 3; save();
  const open = (q) => `<svg viewBox="0 0 60 84"><rect x="1" y="1" width="58" height="82" rx="6" fill="#efe8d8" stroke="${q ? '#dba04f' : '#8d8a7e'}" stroke-width="${q ? 3 : 1}"/><text x="30" y="52" text-anchor="middle" font-size="30" font-weight="700" fill="${q ? '#9a2b23' : '#15191b'}">${q ? 'Q' : '7'}</text></svg>`;
  await ask(`<h2>${won ? 'There she is' : 'Not that one'}</h2><div class="lady">${[0, 1, 2].map((i) => open(i === at)).join('')}</div><p>${won ? 'He laughs, and means it.' : '“I’ll ring you,” he says.'}</p>`, [['ok', 'Continue']], 'start');
}
/** Whom to hand over. */
export async function sell(s, { ask }) {
  const v = await ask(`<h2>Who do you give him?</h2><p>They will know it was you.</p>`, [...S.marks(s).slice(0, 5).map((k) => [k, `${PEOPLE[k].name}<small>Trusts you ${Math.round(s.people[k].trust)} of 100</small>`, 'red']), ['n', 'Nobody', 'pale']], 'start answer'); if (v !== 'n') S.testSell(s, v);
}
