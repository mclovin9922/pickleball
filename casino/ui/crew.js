// The rest of the underworld: planning a heist, and the rackets.
import * as L from '../engine/life.js';
import * as H from '../engine/heist.js';
import * as R from '../engine/racket.js';
import * as Sc from '../engine/score.js';
import * as Lw from '../engine/law.js';
import { who } from './trade.js';
import { PEOPLE, known, trustOf } from '../engine/people.js';
import { portrait } from './avatar.js';
import { act, meter } from './you.js';

const { usd } = L, pc = (x) => +(x * 100).toFixed(1) + '%';
export const nice = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `$${Math.round(n / 1e3)}K` : usd(n));
export function heist(s, sel) {
  const j = s.heist, wait = (s.cool || 0) - s.day;
  if (!j) {
    const id = H.HEISTS[sel.heist] ? sel.heist : 'pawn', x = H.HEISTS[id], can = H.canPlan(s, id);
    return [`<div class="tiles">${Object.entries(H.HEISTS).map(([k, q]) => `<button data-act="pick" data-v="heist:${k}" aria-pressed="${k === id}" class="${H.canPlan(s, k) ? '' : 'shut'}"><b>${nice(q.take)}</b><span>${H.canPlan(s, k) ? 'Within reach' : `Nerve ${q.nerve}`}</span></button>`).join('')}</div>
      <div class="detail"><h3>${x.name}</h3><p>${x.line}</p><p><b>${usd(x.take)}</b> in dirty cash, over ${x.games.length} games in a row. The kit costs ${usd(x.kit)}.</p><p>Plan it over a week or so, one step a night, and bring people who trust you. A bad night means a fine of ${usd(Math.round(x.take * .08))} and your record.</p>${can ? '' : `<p class="lock"><b>Needs ${x.nerve} Nerve. You have ${s.skill.nerve.toFixed(1)}.</b> Runs, heists and hard choices build it.</p>`}${s.lead ? '<p class="soft">Someone gave you a head start: part of the watching is done.</p>' : ''}</div>`,
    act('plan', id, wait > 0 ? `Too hot for ${wait} more day${wait > 1 ? 's' : ''}` : 'Start planning', !can || wait > 0, 'main')];
  }
  const x = H.HEISTS[j.id], r = H.ready(s), late = L.tasks(s).length > 0 || s.evening || L.hoursLeft(s) < 1 || j.day === s.day, good = Math.max(0, (H.RULE.clean - r) / .55);
  return [`<div class="detail"><h3>${x.name}, ${nice(x.take)}</h3><p>${good >= 1 ? 'Even a perfect night would be messy. Keep planning.' : `Play it at ${Math.round(good * 100)}% or better and nobody will ever know.`}</p>${meter(r / .75 * 100)}</div>
    <div class="acts grid2">${Object.entries(H.PREP).map(([k, [n, , , max]]) => { const d = j.did[k] || 0; return act('prep', k, `<b>${n}</b><small>${d >= max ? 'Done' : k === 'kit' ? usd(x.kit) : k === 'inside' ? `${Math.round(H.insideOdds(s) * 100)}% chance` : `${d} of ${max}`}</small>`, d >= max || late || (k === 'kit' && s.clean < x.kit)); }).join('')}</div>
    <p class="soft">${j.day === s.day ? 'That is enough for one day.' : L.tasks(s).length ? 'After today’s work.' : 'One step a night, an hour each.'} ${j.did.scout && j.did.kit ? '' : 'You have to watch it and buy the kit.'} Each of your crew takes ${pc(H.RULE.cut)}.</p>
    <div class="peeps crew">${Object.entries(H.CREW).map(([k, [role]]) => { const ok = known(s, k) && trustOf(s, k) >= H.RULE.trust, on = j.crew.includes(k); return `<button data-act="enlist" data-v="${k}" aria-pressed="${on}" ${ok || on ? '' : 'disabled'}><span class="face-sm">${portrait(PEOPLE[k].look, { mood: 60 })}</span><span><b>${PEOPLE[k].name.split(' ').at(k === 'okafor' ? 1 : 0)}</b><small>${ok ? role : 'Wants more trust'}</small></span></button>`; }).join('')}</div>`,
  `${act('heistgo', '', !(j.did.scout && j.did.kit) ? 'Not ready yet' : 'Do it tonight', !H.canGo(s), 'red')}${act('burn', '', 'Burn the plans', false, 'pale')}`];
}
export function rackets(s, sel) {
  const id = R.RACKETS[sel.racket] ? sel.racket : 'chop', x = R.RACKETS[id], on = s.rackets[id], no = R.noRacket(s, id), up = on && R.levelCost(s, id), next = R.TITLES.find(([n]) => n > R.points(s)), all = R.running(s).reduce((t, k) => t + R.weeklyOf(s, k), 0);
  return [`<div class="own tight"><div><b>${R.title(s)}, ${R.points(s)} steps</b><span>${R.running(s).length} of ${R.slots(s)} running${all ? `, ${nice(all)} a week` : ''}</span></div>${meter(next ? R.points(s) / next[0] * 100 : 100)}</div>
    <div class="tiles firms slim">${Object.entries(R.RACKETS).map(([k, q]) => `<button data-act="pick" data-v="racket:${k}" aria-pressed="${k === id}" class="${s.rackets[k] ? 'got' : R.points(s) < q.pts ? 'shut' : ''}"><b>${q.name}</b><span>${s.rackets[k] ? `${nice(R.weeklyOf(s, k))} a week` : R.points(s) < q.pts ? `${q.pts} steps` : nice(q.cost)}</span></button>`).join('')}</div>
    <div class="detail"><h3>${x.name}${on ? `, size ${on.level}` : ''}</h3>${on ? '' : `<p>${x.line}</p>`}<p>${usd(R.weeklyOf(s, id))} dirty every Monday, with a ${pc(R.racketRisk(s, id))} chance of a raid.</p>${on ? `<div class="tabs2 three">${Object.entries(R.PUSH).map(([k, [n, m]]) => `<button data-act="push" data-v="${id}:${k}" aria-pressed="${on.push === k}">${n}<small>${Math.round(m * 100)}% pay</small></button>`).join('')}</div>` : no ? `<p class="lock"><b>${no}</b></p>` : ''}</div>`,
  on ? `${act('growracket', id, up ? `Grow it for ${nice(up)}` : 'As big as it gets', !up || s.clean < up, 'main')}${act('closeracket', id, 'Close it', false, 'pale')}` : act('openracket', id, `Open for ${usd(x.cost)}`, !!no || s.clean < x.cost, 'main')];
}

const heatBar = (s) => `<div class="own tight"><div><b>Police heat ${Math.round(s.heat2)}%</b><span>${s.fugitive ? `${pc(Lw.spotted(s))} a week to be recognised` : s.day < s.probation ? 'On probation' : s.heat2 >= 1 ? `All risks ${Math.round(s.heat2)}% higher` : 'Nobody is looking'}</span></div>${meter(s.heat2, s.heat2 > 60)}</div>`;
/** One night, one crime. */
export function scores(s, sel) {
  const hit = sel.score === 'hit', id = hit || Sc.SCORES[sel.score] ? sel.score : 'lift', x = Sc.SCORES[id], no = hit ? Sc.noHit(s) : Sc.noScore(s, id), [who1, pay, nerve] = Sc.target(s), need = (q) => q.needs && s.skill[q.needs[0]] < q.needs[1];
  return [`${heatBar(s)}<div class="tiles firms slim">${Object.entries(Sc.SCORES).map(([k, q]) => `<button data-act="pick" data-v="score:${k}" aria-pressed="${k === id}" class="${need(q) ? 'shut' : ''}"><b>${q.name}</b><span>${need(q) ? `${q.needs[0][0].toUpperCase() + q.needs[0].slice(1)} ${q.needs[1]}` : nice(Sc.scorePay(s, k))}</span></button>`).join('')}<button data-act="pick" data-v="score:hit" aria-pressed="${hit}" class="${s.skill.nerve < nerve ? 'shut' : ''}"><b>A contract</b><span>${s.skill.nerve < nerve ? `Nerve ${nerve}` : nice(pay)}</span></button></div>
    <div class="detail"><h3>${hit ? who1 : x.name}</h3>${hit ? '' : `<p>${x.line}</p>`}<p><b>${usd(hit ? pay : Sc.scorePay(s, id))}</b> ${!hit && x.clean ? 'clean' : 'dirty'}. About ${pc(hit ? Sc.hitRisk(s) : Sc.scoreRisk(s, id))} to be caught, and it carries <b class="red-t">${hit ? 'life' : `${x.years} year${x.years > 1 ? 's' : ''}`}</b>.</p>${no ? '' : `<p>${hit ? 'No rival dares raid you for four weeks after.' : x.why || 'An hour of your evening. Playing well lowers the risk.'}</p>`}${no ? `<p class="lock"><b>${no}</b></p>` : ''}</div>`,
  `${act('score', id, hit ? 'Take the call' : 'Do it tonight', !!no, 'red')}${s.fugitive ? act('papers', '', `New papers, ${nice(Lw.PAPERS)}`, s.clean < Lw.PAPERS) : ''}`];
}
/** Lieutenants, and the sergeant. */
export function crewmen(s, sel) {
  const look = Sc.lookers(s), all = [...s.men, ...look], m = all.find((x) => x.name === sel.man) || all[0], mine = s.men.includes(m), stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n), run = R.running(s), c = Sc.copCost(s);
  return [`${heatBar(s)}<div class="tiles firms">${all.map((x) => `<button data-act="pick" data-v="man:${x.name}" aria-pressed="${x === m}" class="${s.men.includes(x) ? 'got' : ''}"><b>${x.name}</b><span>${s.men.includes(x) ? (x.post ? R.RACKETS[x.post].name : 'Idle') : `${stars(x.skill)} for hire`}</span></button>`).join('')}</div>
    ${m ? `<div class="split men"><div class="pic">${portrait(who(m.face), { mood: mine ? 15 + m.loyal * .7 : 50 })}</div><div class="say"><h3>${m.name} ${stars(m.skill)}</h3>${mine ? `<p>Loyalty ${Math.round(m.loyal)}${m.loyal < 25 ? ', <b class="red-t">about to walk</b>' : ''}. Costs ${usd(Sc.wage(s, m))} a week.</p>${meter(m.loyal, m.loyal < 25)}` : ''}<p>Adds ${m.skill * 15}% to a racket, cuts its risk by ${m.skill * 15}%, and takes the fall if it is raided. Keeps it running if you go to prison.</p></div></div>${mine ? run.length ? `<div class="chips">${run.map((k) => `<button data-act="postman" data-v="${m.name}:${m.post === k ? '' : k}" aria-pressed="${m.post === k}">${R.RACKETS[k].name}</button>`).join('')}</div>` : '<p class="soft">Open a racket to give them something to run.</p>' : ''}` : ''}`,
  `${m ? mine ? act('bonus', m.name, `Bonus, ${nice(Sc.bonusCost(s, m))}`, m.treated === L.week(s) || Sc.cash(s) < Sc.bonusCost(s, m), 'main') + act('dismiss', m.name, 'Let go', false, 'pale') : act('hire', m.name, s.men.length >= Sc.manRoom(s) ? `Room for ${Sc.manRoom(s)}` : `Hire, ${usd(Sc.hireCost(m.skill))}`, s.men.length >= Sc.manRoom(s) || s.clean < Sc.hireCost(m.skill), 'main') : ''}${act('cop', s.cop ? '0' : '1', s.cop ? 'Drop the sergeant' : `Pay a sergeant, ${nice(c)}/wk`, false, 'pale')}`];
}
