// The gym screen and everything drawn around a fight.
import { daysTo } from '../engine/events.js';
import * as C from '../engine/config.js';
import * as X from '../engine/box.js';
import { usd } from '../engine/life.js';
import { avatar, figure } from './avatar.js';
import { who, rect, many } from './trade.js';

const B = C.BOX, btn = (act, v, label, off, cls = '') => `<button class="${cls}" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
export const foe = (c) => ({ ...who(c.face), build: c.str > 50 ? 'broad' : who(c.face).build });
const KIT = '#1d2a4a';
/** Head to waist, hands up. The fight game lays its targets over this. */
export const guardArt = (w, o) => `<svg viewBox="-46 -186 92 120" aria-hidden="true">${avatar(w, o)}</svg>`;
export const foeArt = (c) => guardArt(foe(c), { mood: 25, box: KIT });
/** Both fighters under the lights. */
export function poster(s, c, mood) {
  const [a, b] = [avatar(s.who, { mood, box: '#8c2a22' }), avatar(foe(c), { mood: 25, box: KIT })];
  return `<svg class="bill" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rect(-200, 0, 720, 150, '#0c1215')}<path d="M70 0L-40 150H190L110 0ZM210 0L130 150H360L250 0Z" fill="#ffe3ae" opacity=".12"/>${many(60, (i) => `<circle cx="${-60 + i * 7.6}" cy="${104 + (i * 37) % 18}" r="7" fill="${i % 3 ? '#1b2529' : '#243035'}"/>`)}
  <g transform="translate(92 236) scale(1.15)">${a}</g><g transform="translate(228 236) scale(-1.15 1.15)">${b}</g>${many(3, (i) => rect(-200, 112 + i * 14, 720, 3, ['#d9d2c3', '#a8302a', '#d9d2c3'][i], 'opacity=".9"'))}</svg>`;
}
export const place = (s) => (s.box.belt ? 'World champion' : X.tierOf(s).name);
export const recordOf = (b) => `${b.w} won, ${b.l} lost, ${b.ko} by knockout`;
export function gym(s) {
  const b = s.box, t = X.tierOf(s), next = B.tiers[b.tier + 1], done = X.trained(s), open = X.canDrill(s), d = daysTo(s), hurt = s.day + d < b.hurt, out = s.day + d < (b.ban || 0) ? Math.ceil((b.ban - s.day) / 7) : 0, n = (x) => x.toLocaleString('en-US');
  const say = b.hunt ? 'You crossed a fixer. His people are asking where you live.' : !b.joined ? 'Train once and you are on the books. After that a contract turns up every five days.' : out ? `Suspended for throwing a fight. ${out} week${out > 1 ? 's' : ''} to go.` : hurt ? 'You were knocked out. The doctor says no to the next card.' : d ? `Next card in ${d} day${d > 1 ? 's' : ''}. It pays about ${X.purseText(s)}, half if you lose.` : 'The next card is in five days.';
  const goal = b.belt ? `${b.def} defence${b.def === 1 ? '' : 's'}. Each one pays more and adds ${B.champ.per} Motion.` : `${b.up} of ${t.wins} win${t.wins > 1 ? 's' : ''} to ${next ? next.name.toLowerCase() : 'the belt'}. A loss sets you back one.`;
  return ['Boxing', `<div class="split gym"><div class="pic">${figure(s.who, { mood: s.mood, box: '#8c2a22' })}</div><div class="say"><h3>${place(s)}</h3><p>${b.w + b.l ? `${recordOf(b)}.` : 'No fights yet.'}</p><p>${goal}</p><p>${say}</p><p><b>${b.joined ? `+${X.boxMotion(s)} Motion from boxing.` : 'Wins bring Motion and followers.'}</b></p></div></div>
    <div class="rungs" aria-label="The climb">${[...B.tiers.map((x) => x.name), 'Champion'].map((x, i) => `<span class="${b.belt || i < b.tier ? 'got' : i === b.tier ? 'now' : ''}">${x}</span>`).join('')}</div>
    <div class="drills">${Object.entries(B.drills).map(([k, x]) => `<button data-act="drill" data-v="${k}" ${open ? '' : 'disabled'}><b>${x.name}</b><small>${x.stat} ${Math.floor(b[k])}</small><i class="mood"><u style="width:${b[k]}%"></u></i></button>`).join('')}</div>
    ${b.trainer ? '' : `<button class="pale" data-act="autotrain" ${open ? '' : 'disabled'}>Auto train ${B.drills[X.weakest(s)].stat.toLowerCase()} for half the gain</button>`}
    <p class="soft">${b.trainer ? `Your trainer works your weakest side every night${done ? '. Done for today.' : ', whether you turn up or not. A good session of your own adds a little more.'}` : done ? 'Trained today. Come back tomorrow.' : open ? 'One session a night, one hour. A professional trainer does it for you every night, for good.' : 'Too late to train tonight.'}</p>`,
    (b.trainer ? '' : btn('trainer', '', `Hire a trainer, ${usd(B.trainer.cost)}`, s.clean < B.trainer.cost, 'main')) + btn('go', 'evening', 'Your evening', false, 'pale')];
}
