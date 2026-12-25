// The people you meet: what they look like, your contacts, and the few who run things for you.
import * as Fo from '../engine/folk.js';
import { MORE } from './cast.js';
import { portrait } from './avatar.js';
import { act, meter } from './you.js';

const looks = new Map(), WOMEN = ['waves', 'pixie', 'bob', 'fringe', 'shag', 'long', 'flowing', 'ponytail', 'updo', 'topknot', 'braids', 'locs', 'afro'], MEN = ['crop', 'side part', 'slick', 'messy', 'pompadour', 'undercut', 'buzz', 'receding', 'bald on top', 'bald', 'waves', 'mullet', 'cornrows', 'locs', 'afro'], PALE = ['bell', 'eska', 'doru', 'orse', 'vesh', 'aste', 'ilva', 'morv'], SUN = ['khar', 'tama'];
/** The same face every time, worked out from who they are. */
export function lookOf(id) {
  const p = Fo.person(id); if (p.look) return p.look; if (looks.has(id)) return looks.get(id);
  let h = 7; for (const c of id + p.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const r = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }; for (let i = 0; i < 6; i++) r();
  const pick = (l) => l[Math.floor(r() * l.length)], some = (l, odds) => (r() < odds ? pick(l.slice(1)) : l[0]), f = p.sex === 'f', old = p.age === 'o', l = Object.fromEntries(Object.entries(MORE).map(([k, v]) => [k, pick(v)]));
  Object.assign(l, { build: pick(f ? ['average', 'lean', 'curvy', 'heavy', 'curvy'] : ['average', 'lean', 'broad', 'heavy', 'strong']), height: some(MORE.height, .5), skin: pick(MORE.skin.slice(SUN.includes(p.at) ? 3 : 0, PALE.includes(p.at) ? 5 : 10)), face: pick(f ? ['oval', 'round', 'long', 'heart', 'pointed'] : MORE.face), hair: pick(f ? WOMEN : MEN), hairColor: old ? pick(['#77736e', '#c9c4bb']) : pick(MORE.hairColor.slice(0, 8)), beard: f ? 'none' : some(MORE.beard, old ? .7 : .5), lines: old ? 'deep' : p.age === 'y' ? 'none' : some(MORE.lines, .4), glasses: some(MORE.glasses, .3), jewel: f ? some(MORE.jewel, .6) : 'none', mark: some(MORE.mark, .22), hat: some(MORE.hat, .34), coat: pick(f ? ['long coat', 'jacket', 'cardigan', 'raincoat', 'dress', 'dress'] : MORE.coat.slice(0, -1)) });
  if (l.hat === 'headscarf' && !f) l.hat = 'flat cap'; l.extra = 'none'; looks.set(id, l); return l;
}
export const first = (id) => { const n = Fo.person(id).name, w = n.split(' '); return /^(Old|Mr\.|Mrs\.|Ms\.|Dr\.|Det\.|The|Auntie|Comrade|Captain|Countess|Judge|Sir|Brother)$/.test(w[0]) ? w.slice(0, w[0] === 'Dr.' ? 3 : 2).join(' ') : w[0]; };
const SIZE = { corner: 'small loads', regular: 'up to three days of stock', bulk: 'up to a week of stock', ship: 'whole shipments' }, cap = (x) => x[0].toUpperCase() + x.slice(1);
const card = (s, id, on, sub) => `<button data-act="pick" data-v="folk:${id}" aria-pressed="${on}"><span class="face-sm">${portrait(lookOf(id), { mood: 30 + Fo.bond(s, id) * .6 })}</span><span><b>${Fo.person(id).name}</b>${meter(Fo.bond(s, id))}<small>${sub}</small></span></button>`;
const PER = 6;
const heart = (s, id, room = true) => { const no = Fo.noFav(s, id), on = s.folk.fav === id; return act('fav', id, on ? 'Your favorite' : no ? no : 'Make them your favorite', !!no || !room, on ? 'gold' : 'pale'); };
export const favButton = heart;
/** Everybody whose number you have. */
export function contactsTab(s, sel) {
  const all = Fo.contacts(s).sort((a, b) => (s.folk.fav === b) - (s.folk.fav === a) || Fo.bond(s, b) - Fo.bond(s, a)), n = Math.max(1, Math.ceil(all.length / PER)), pg = Math.min(n - 1, +sel.folkpage || 0), list = all.slice(pg * PER, pg * PER + PER), id = all.includes(sel.folk) ? sel.folk : list[0];
  if (!all.length) return ['<div class="detail"><h3>Nobody yet</h3><p>Every town has its own people, here and abroad. The ones with something to say have three dots over their heads. Talk to them, and if it goes well they give you a number.</p><p>Some of them buy. One of them each chapter can come with you when you leave.</p></div>', ''];
  const p = Fo.person(id), q = s.folk.met[id], at = Fo.whereIs(s, id), here = at === Fo.standing(s), spoke = Fo.spokeToday(s, id);
  return [`<div class="peeps">${list.map((x) => card(s, x, x === id, s.folk.fav === x ? 'Your favorite' : s.folk.met[x].burnt ? 'Police' : p2(x))).join('')}</div>${n > 1 ? `<div class="pager">${act('pick', `folkpage:${pg - 1}`, 'Back', !pg, 'pale')}<p>${pg + 1} of ${n}</p>${act('pick', `folkpage:${pg + 1}`, 'More', pg >= n - 1, 'pale')}</div>` : ''}
    <div class="detail"><h3>${p.name}</h3><p>${p.role}. From ${Fo.townOf(p.at)}, ${here ? '<b>and here this week.</b>' : `this week in <b>${Fo.townOf(at)}</b>.`}</p><p>${q.burnt ? '<b class="red-t">Police, all along.</b>' : `Trusts you <b>${Math.round(q.bond)}</b> of 100.${p.buys ? ` Buys ${SIZE[p.buys]}, at ${Math.round((Fo.priceOf(s, id) - 1) * 100)}% more than a stranger.` : ''}${q.turned ? ' Police, and yours.' : ''}`}</p><p class="soft">Would be good with ${Fo.JOBS[p.good][0].toLowerCase()}.</p></div>`,
  `${act('ringfolk', id, spoke ? 'Talked today' : 'Call', spoke || q.burnt, 'main')}${heart(s, id)}`];
}
const p2 = (id) => { const p = Fo.person(id); return p.buys ? `Buys ${{ corner: 'a little', regular: 'regularly', bulk: 'in bulk', ship: 'by the boat' }[p.buys]}` : cap(Fo.townOf(p.at)); };
/** The ones who came with you. */
export function teamTab(s) {
  const t = s.folk.team, fav = s.folk.fav; return [`${t.length ? `<div class="peeps one">${t.map((x) => { const p = Fo.person(x.id), j = Fo.JOBS[x.job]; return `<button data-act="handjob" data-v="${x.id}"><span class="face-sm">${portrait(lookOf(x.id), { mood: 85 })}</span><span><b>${p.name}: ${j[0].toLowerCase()}</b><small>${j[1]}${p.good === x.job ? ' Born for it.' : ''}</small></span></button>`; }).join('')}</div><p class="soft">Tap somebody to give them different work. They never sell you out, and they never leave.</p>` : '<div class="detail"><h3>Nobody runs anything for you yet</h3><p>Pick one favorite each chapter, from your friends or your contacts. When you move on, you can bring them. From then on they look after one part of your life, and they never break your trust.</p></div>'}
    <div class="own"><div><b>This chapter’s favorite</b><span>${fav ? Fo.person(fav).name : 'Nobody yet'}</span></div><p>${fav ? `${first(fav)} comes with you at the end of the chapter, if you still want that.` : `Somebody has to trust you at least ${Fo.TALK.fav} of 100.`}</p></div>`, ''];
}
/** The favorite, on the page where you choose who comes along. */
export function comingRow(s) {
  if (s.clock == null) return ''; const id = s.folk.fav, no = id && Fo.noFav(s, id);
  return id && !no ? `<div class="own tight"><div><b>${Fo.person(id).name}, your favorite</b><span>${s.folk.come ? 'Comes for good' : 'Stays'}</span></div><p>${s.folk.come ? 'Takes no seat, and will look after part of your life from now on.' : 'You would leave without them.'}</p><div class="acts">${act('favcome', '', s.folk.come ? 'Leave them behind' : 'Bring them', false, 'pale')}</div></div>` : `<p class="soft">You have no favorite this chapter. Choose one from Contacts, and they come too, for good.</p>`;
}
