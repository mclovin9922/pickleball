// Who you are and who you know: the character sheet, the people, and the work ladder.
import { canAsk } from '../engine/fork.js';
import { QUILL, trust as marlow } from '../engine/fence.js';
import { TROUBLES, troubled, fee } from '../engine/abroad.js';
import { LANDS } from '../engine/config.js';
import { lives } from './store.js';
import * as L from '../engine/life.js';
import * as M from '../engine/self.js';
import * as P from '../engine/people.js';
import * as J from '../engine/career.js';
import * as F from '../engine/family.js';
import { portrait } from './avatar.js';
import { contactsTab, teamTab, favButton } from './folk.js';
import { contacts, OLD } from '../engine/folk.js';

const { usd } = L, esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const act = (a, v, label, off, cls = '') => `<button class="${cls}" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
export const meter = (x, low) => `<span class="mood"><i style="width:${Math.max(0, Math.min(100, x))}%" class="${low ? 'low' : ''}"></i></span>`;
export const skillBars = (q) => `<div class="skills">${Object.entries(M.SKILLS).map(([k, [n, d]]) => `<div title="${d}"><b>${n}<em>${Math.floor(q[k] * 10) / 10}</em></b>${meter(q[k] * 10)}</div>`).join('')}</div>`;
export function you(s, look) {
  const a = M.ARCH[s.arch], x = M.AIMS[s.aim], at = M.aimAt(s), step = x?.steps?.[s.aimed || 0], trait = (n, u, d) => `<div><b>${n}</b><span><i class="good-t">${u}</i>. <i class="red-t">${d}</i>.</span></div>`;
  return ['You', `<div class="rank"><div class="face-lg">${portrait(s.who, look)}</div><div><h3>${esc(s.who.name)}</h3><p>${a ? `${a.name}. ${a.line}` : 'Nobody in particular.'}</p></div></div>
    ${skillBars(s.skill)}
    <div class="rows">${a ? trait(a.name, a.up, a.down) : ''}${s.traits.map((k) => trait(M.TRAITS[k].name, M.TRAITS[k].up, M.TRAITS[k].down)).join('')}</div>
    ${x ? `<div class="own"><div><b>${x.name}</b><span>${Math.round(at * 100)}%</span></div>${meter(at * 100)}<p>${x.line} ${x.goal ? `${x.goal}.` : ''}</p>${step ? `<div class="acts">${act('aimstep', '', `${step[0]}, ${usd(step[1])}`, s.clean < step[1])}</div>` : ''}</div>` : s.aims.length ? `<p class="soft">${s.aims.length === 1 ? 'One promise' : `${s.aims.length} promises`} kept.${s.aims.length < 6 ? ' There is room for another.' : ''}</p>` : ''}`,
  `${act('go', 'people', 'People', false, 'main')}${!x && s.aims.length < 6 ? act('newaim', '', 'Choose a goal', false, '') : ''}${lives().length ? act('graves', '', 'Past lives', false, 'pale') : ''}${globalThis.document?.querySelector('[data-account]') ? act('account', '', 'Account', false, 'pale') : ''}${act('code', '', 'Code', false, 'pale')}`];
}
const feelsLike = (t) => (t >= 80 ? 'Would take a bullet' : t >= 60 ? 'Trusts you' : t >= 40 ? 'Knows you' : t >= 20 ? 'Wary of you' : 'Done with you');
export function people(s, sel) {
  const tab = s.clock == null ? 'old' : ['met', 'yours'].includes(sel.ppl) ? sel.ppl : 'old', tabs = s.clock == null ? '' : `<div class="tabs2 three">${[['old', 'Friends'], ['met', 'Contacts', contacts(s).length], ['yours', 'Your people', s.folk.team.length]].map(([k, n, x]) => `<button data-act="pick" data-v="ppl:${k}" aria-pressed="${tab === k}">${n}${x ? ` (${x})` : ''}</button>`).join('')}</div>`;
  if (tab !== 'old') { const [body, foot] = tab === 'met' ? contactsTab(s, sel) : teamTab(s); return ['People', tabs + body, foot]; }
  const list = Object.keys(P.PEOPLE), k = list.includes(sel.person) ? sel.person : 'sam', x = P.PEOPLE[k], q = s.people[k], ok = P.known(s, k), no = P.noFavour(s, k), busy = L.tasks(s).length > 0, called = q.rungOn === s.day;
  const f = s.fence, quill = f?.met && !s.bureau ? `<div class="own quill"><div><b>${QUILL.name}</b><span>${f.called ? `Trusts you ${marlow(s)} of 100. Runs are at your headquarters, once a week.` : 'The man at the prison fence. He said to call.'}</span></div>${f.called ? '' : act('quill', '', 'Call him', false, 'gold')}</div>` : '';
  const fed = canAsk(s) ? `<div class="own quill"><div><b>Ruth Amory</b><span>Federal police. She said you would call.</span></div>${act('askfed', '', 'Call her', false, 'gold')}</div>` : '';
  return ['People', `${tabs}${fed}${quill}${troubled(s).map((id) => `<div class="own quill"><div><b>Trouble in ${LANDS[id].name}</b><span>${TROUBLES[id].who}. Fly out, or send money.</span></div>${act('wire', id, `Send ${usd(fee(s, id, true))}`, s.clean < fee(s, id, true), 'pale')}</div>`).join('')}<div class="peeps">${list.map((id) => { const w = P.PEOPLE[id], t = s.people[id]; return `<button data-act="pick" data-v="person:${id}" aria-pressed="${id === k}" class="${P.known(s, id) ? '' : 'away'}"><span class="face-sm">${portrait(w.look, { mood: 20 + t.trust * .7 })}</span><span><b>${w.name.replace(/^Det\. Harlan /, 'Det. ').replace(/ (Delacroix|Marsh|Linden|Bellamy|Crane)$/, '')}</b>${meter(t.trust, t.trust < 25)}</span></button>`; }).join('')}</div>
    <div class="detail"><h3>${x.name}</h3><p>${x.role}. ${x.about}</p><p>${ok ? `<b>${feelsLike(q.trust)}</b>, ${Math.round(q.trust)} of 100.` : q.gone ? (s.saga?.behind.includes(k) ? `<b>You left them in the Flats.</b> ${s.clock == null ? 'Your chapter page has their address.' : 'You still have their address.'}` : '<b>Gone, and not coming back.</b>') : '<b>You have not got a job, so you never see them.</b>'}${k === 'crane' ? ` Worth ${usd(P.craneWorth(s))}. You are worth ${usd(Math.round(L.netWorth(s)))}.` : ''}</p>
    ${ok ? `<p><b>${x.favour}:</b> ${x.gives.charAt(0).toLowerCase() + x.gives.slice(1)} Costs ${P.FAVOUR.cost} trust. ${no ? `<span class="soft">${no}</span>` : ''}</p>` : ''}</div>`,
  ok ? `${act('ring', k, called ? 'Caught up today' : busy ? 'After work' : 'Catch up, 1 hour', called || busy || s.evening || L.hoursLeft(s) < 1, 'main')}${act('favour', k, 'Ask the favour', !!no, 'gold')}${s.clock != null && OLD[k] ? favButton(s, k) : ''}` : ''];
}
/** The ladder under the job: what you are, what the next step takes, and what the boss thinks. */
export function ladder(s) {
  const n = J.nextRank(s), c = s.career, t = P.trustOf(s, 'boss'), left = J.teamLeft(s), no = J.noRaise(s), avg = J.average(s), pick = c.rank >= 2 && !c.track, pct = (x) => Math.round(x * 100) + '%';
  return `<div class="rungs seven">${J.RANKS.map((r, i) => `<span class="${i < c.rank ? 'got' : i === c.rank ? 'now' : ''}">${r.name}</span>`).join('')}</div>
    <div class="own job"><div><b>${J.rankOf(s).name}${c.track ? `, ${J.TRACKS[c.track].name.toLowerCase()}` : ''}</b><span>${n ? `${n.name}: +${Math.round((n.pay / J.rankOf(s).pay - 1) * 100)}% pay` : 'Top of the ladder'}</span></div>
    ${pick ? `<p><b>What kind of ${J.rankOf(s).name.toLowerCase()}?</b> You choose once.</p><div class="acts tri">${Object.entries(J.TRACKS).map(([k, x]) => act('track', k, `<b>${x.name}</b><small>${x.line}</small>`, false, 'pale')).join('')}</div>`
      : `${n ? `<div class="bars3 two"><div><b>Good shifts<em>${Math.min(n.marks, Math.floor(c.marks))} of ${n.marks}</em></b>${meter(c.marks / n.marks * 100)}</div><div><b>Marge<em>${Math.round(t)} of ${n.trust}</em></b>${meter(t / n.trust * 100, t < 20)}</div></div>` : ''}
    <p>${J.BONUS[c.rank] ? `Average ${pct(J.TARGET)} this week for a ${pct(J.BONUS[c.rank])} bonus${avg ? `. You are at ${pct(avg)}` : ''}.` : 'Senior brings a weekly bonus and a choice of path. Supervisor brings a team.'}${c.rank ? ` When you quit, this rank adds ${pct(J.LEGACY * c.rank)} to company profit.` : ''}</p>
    <div class="acts">${n && J.canRise(s) ? act('rise', '', 'Take the promotion', false, 'gold') : act('raise', '', no || `Ask for a raise, ${pct(J.raiseOdds(s))}`, !!no)}${J.TEAM[c.rank] ? act('team', '', `Send the team, ${left} left`, !left || !L.tasks(s).includes('job')) : ''}${hunt(s)}</div>`}</div>`;
}
export const hunt = (s) => act('hunt', '', c1(s) ? 'Asked around' : 'Look for other work, 1 hour', c1(s) || L.tasks(s).length > 0 || s.evening || L.hoursLeft(s) < 1, 'pale');
const c1 = (s) => s.career.hunted === s.day;
export { F };
