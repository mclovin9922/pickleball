// The phone in your pocket. Small things happen on it: posting, texting, ordering, looking somewhere up. Anything bigger
// it opens for you, and anything you have to be there for, it takes you to. Returns what to do next: ['open', panel], ['go', place] or null.
import { canAsk } from '../engine/fork.js';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as G from '../engine/page.js';
import * as So from '../engine/social.js';
import * as Dt from '../engine/dating.js';
import * as F from '../engine/family.js';
import * as Gd from '../engine/goods.js';
import * as Ck from '../engine/clock.js';
import * as Vn from '../engine/venues.js';
import { dateCost } from '../engine/family.js';
import { fixture, daysTo } from '../engine/events.js';
import * as Ap from '../engine/apps.js';
import { portrait, bust } from './avatar.js';
import { goodPic } from './goods.js';

const { usd } = L, esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), n = (x) => Math.round(x).toLocaleString('en-US');
const I = (d, bg) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 3l35 1 3 37-4 4L5 44 3 7z" fill="${bg}"/><g fill="none" stroke="#fbf4e2" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export const phoneIcon = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M4 1l17 1 1 27-3 2L3 30 2 3z" fill="#16110e"/><path d="M5 5h14v20H5z" fill="#7fc0c4"/><circle cx="12" cy="28" r="1.400" fill="#cdbd9d"/></svg>';
const ICONS = {
  map: ['#4f6e5c', '<path d="M24 37s10-11 10-18a10 10 0 1 0-20 0c0 7 10 18 10 18z"/><circle cx="24" cy="19" r="3"/>'], social: ['#9a3027', '<path d="M12 13h24v17H23l-7 6v-6h-4z"/><path d="M18 20h12M18 25h7"/>'], people: ['#2f4a5a', '<circle cx="24" cy="18" r="6"/><path d="M12 36c1-8 23-8 24 0"/>'],
  dating: ['#8a3a5a', '<path d="M24 36S11 27 12 19c1-6 9-7 12-1 3-6 11-5 12 1 1 8-12 17-12 17z"/>'], pay: ['#3f6a50', '<path d="M11 15h26v18H11zM11 21h26M16 28h6"/>'], rentals: ['#7a5a30', '<path d="M12 36V22l12-9 12 9v14zM21 36v-8h6v8"/>'], stocks: ['#26424a', '<path d="M11 34l8-9 6 5 12-15M30 15h7v7"/>'], firms: ['#5a4a6a', '<path d="M12 18h24v17H12zM19 18v-5h10v5M12 26h24"/>'],
  bunker: ['#5a4634', '<path d="M10 14h28M24 14v22M20 20h8M20 26h8M20 32h8M10 14v24h28V14"/>'],
  crime: ['#1f1b1a', '<path d="M17 22v-4a7 7 0 0 1 14 0v4M13 22h22v14H13z"/>'], shop: ['#b0662a', '<path d="M12 17h24l-2 19H14zM18 20v-5a6 6 0 0 1 12 0v5"/>'], goals: ['#6a7a3a', '<path d="M15 37V11l18 6-18 7"/>'], family: ['#7a4a4a', '<circle cx="17" cy="19" r="5"/><circle cx="32" cy="23" r="4"/><path d="M8 36c1-9 17-9 18 0M27 35c0-6 12-6 12 0"/>'],
  work: ['#4a5a5e', '<path d="M24 11v8M12 36h24M15 36V24h18v12M20 24v-5h8v5"/>'], news: ['#6b5a44', '<path d="M12 13h24v22H12zM17 19h14M17 25h6M17 30h6M28 25v5h3v-5z"/>'], me: ['#3a5a6a', '<circle cx="24" cy="24" r="12"/><path d="M19 27q5 5 10 0M20 20v1M28 20v1"/>'], settings: ['#55504a', '<path d="M12 17h24M12 24h24M12 31h24M18 14v6M30 21v6M21 28v6"/>'],
};
/** How many things on the phone want looking at. */
const eventLine = (s) => { const f = fixture(s), d = daysTo(s); return s.sport?.day === s.day ? `${esc(s.sport.won)} won tonight.` : `<b>${f.name}</b> ${d ? `in ${d} day${d > 1 ? 's' : ''}` : 'is tonight, on every screen in the casino'}: ${f.sides.map((x) => esc(x.name)).join(f.sides.length > 2 ? ', ' : ' against ')}.`; };
export const badges = (s) => Object.fromEntries(Object.entries(counts(s)).map(([k, x]) => [k, Ap.has(s, k) ? x : 0]));
const counts = (s) => ({ people: (s.fence.met && !s.fence.called && !s.bureau ? 1 : 0) + (canAsk(s) ? 1 : 0) + Object.keys(s.abroad.trouble || {}).length, social: So.fresh(s), dating: Dt.shut(s) ? 0 : Dt.book(s).list.filter((m) => Dt.texts(s, m) && m.day !== s.day).length, pay: L.billsNight(s) ? 1 : 0, rentals: s.props.filter((p) => p.broken).length, firms: s.bizq ? 1 : 0, goals: s.saga?.knock ? 1 : 0, bunker: s.bunk?.rooms.some((r) => r.hurt) ? 1 : 0, crime: L.tasks(s).filter((t) => t !== 'job').length });
export const unread = (s) => { const b = badges(s); return b.people + b.pay + b.rentals + b.firms + b.goals + b.social; };

export async function phone(x, app = 'home') {
  const { account, s, modal, root, look, save, toast, handle, towns, shown, ask } = x; let tab = 'feed', kind = 'life', cap = 0, note = '', talkTo = 0, busy = false, want = '';
  const btn = (a, v, l, off, c = '') => `<button class="${c}" data-p="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${l}</button>`, tabs = (l, on, a = 'tab') => `<div class="ptabs ${l.length > 5 ? 'wrap' : ''}">${l.map(([k, t, dot]) => `<button data-p="${a}" data-v="${k}" aria-pressed="${k === on}">${t}${dot ? `<i>${dot}</i>` : ''}</button>`).join('')}</div>`;
  const face = (w, m = 60) => `<span class="face-sm">${portrait(w, { mood: m })}</span>`, bubble = (t, me) => `<p class="txt ${me ? 'mine' : ''}">${esc(t)}</p>`;
  const S = {
    home() {
      const b = badges(s), apps = [['map', 'Map'], ['social', 'Loudr'], ['people', 'Contacts'], ['dating', 'Kindling'], ['pay', 'Bank'], ['rentals', 'Rentals'], ['stocks', 'Stocks'], ['firms', 'Business'], ['work', L.job(s) ? 'Work' : 'Jobs'], ['crime', s.bureau ? 'Bureau' : 'Side jobs'], ...(s.bunk ? [['bunker', 'Bunker']] : []), ['shop', 'Delivery'], ['family', 'Family'], ['goals', s.saga ? 'Goals' : 'Goal'], ['news', 'News'], ['me', 'You'], ['settings', 'Settings']];
      return ['', `<div class="pclock"><b>${Ck.on(s) ? Ck.clockOf(s.clock) : C.DAYS[L.weekday(s)]}</b><span>${C.DAYS[L.weekday(s)]}${x.date ? `, ${x.date}` : ''}</span></div><div class="apps">${apps.map(([k, t]) => `<button data-p="${Ap.has(s, k) ? 'app' : 'get'}" data-v="${k}" class="${Ap.has(s, k) ? '' : 'absent'}" ${Ap.has(s, k) ? '' : `aria-label="${t}, not on your phone yet"`}>${I(ICONS[k][1], ICONS[k][0])}<b>${t}</b>${b[k] ? `<i aria-label="${b[k]} new">${b[k]}</i>` : ''}</button>`).join('')}</div>`];
    },
    get() {
      const [, col] = [0, ICONS[want]], from = Ap.source(s, want, x.all), a = Ap.APPS[want];
      return ['Not installed', `<div class="getapp">${I(col[1], col[0])}<h3>${a.name}</h3><p>Go inside ${esc(Ap.whereIs(s, want))} once, and it goes on your phone.</p></div>`, from ? btn('go', `${from.act}:${from.v}`, 'Walk there', false, 'main') : ''];
    },
    map() {
      const list = towns(), fare = Vn.VENUES.taxi.acts[0], f = Vn.price(s, fare), mins = (q) => Math.max(2, Math.round(q.far / 60));
      return ['Map', `<p class="soft">Tap a place and you walk there. A cab is ${usd(f)}, and quicker.</p><div class="plist">${list.map((q) => `<div class="prow"><button data-p="go" data-v="${q.go}"><b>${esc(q.name)}</b><small>${q.here ? 'You are here' : `${mins(q)} minutes on foot`}</small></button>${q.here ? '' : btn('cab', q.id, 'Cab', s.clean < f, 'pale')}</div>`).join('')}</div>`];
    },
    social() {
      const g = s.page, nt = So.net(s), dl = G.nextDeal(s), now = G.sponsor(s), cs = So.comments(s), ad = So.advert(s), prev = now?.at || 0;
      const head = `<div class="prof">${face(s.who, s.mood)}<div><b>@${esc(handle())}</b><small>${n(g.followers)} followers. ${nt.real > 65 ? 'People think you are genuine' : nt.real > 35 ? 'People think you are fine' : 'People think you are selling something'}.</small></div></div>${tabs([['feed', 'Feed', cs.filter((c) => !c.done).length], ['post', 'Post', G.posted(s) ? 0 : 1], ['live', 'Live'], ['deals', 'Deals', ad ? 1 : 0]], tab)}`;
      if (tab === 'post') {
        const tr = So.trending(s), ks = Object.entries(So.KINDS).filter(([, q]) => q.can(s)); if (!ks.some(([k]) => k === kind)) kind = 'life'; const [a, b] = So.gains(s, kind), off = G.posted(s), ops = G.running(s), rk = G.reach(s, 'risky');
        return ['Loudr', `${head}${off ? '<p class="soft">You posted today. Read the comments, or go live tonight.</p>' : ''}<div class="kinds">${ks.map(([k, q]) => `<button data-p="kind" data-v="${k}" aria-pressed="${k === kind}">${q.name}${k === tr ? '<small>Trending</small>' : ''}</button>`).join('')}</div>
          <div class="caps">${So.captions(s, kind).map((t, i) => `<button data-p="cap" data-v="${i}" aria-pressed="${i === cap}">${esc(t)}</button>`).join('')}</div><p class="soft">${So.KINDS[kind].sub}. About ${n(a)} to ${n(b)} new followers${nt.last === kind && nt.run ? ', less each time you repeat yourself' : ''}.</p>${ops.length ? `<div class="risk"><p><b>Show off the street money.</b> ${n(rk[0])} to ${n(rk[1])} followers. One in ten goes viral, and half of those end in a bust.</p>${btn('risky', '', 'Risk it', off, 'red')}</div>` : ''}`, btn('share', '', off ? 'Posted today' : 'Post it', off, 'main')];
      }
      if (tab === 'live') { const no = So.noLive(s); return ['Loudr', `${head}<div class="lens">${bust(s.who, look({ mood: 80 }))}<b>LIVE</b></div><p>Talk to a phone for an hour. Strangers send tips, about ${usd(So.liveTip(s))}, and a few stay.</p><p class="soft">Charm decides how it goes.</p>`, btn('live', '', no || 'Go live, 1 hour', !!no, 'main')]; }
      if (tab === 'deals') return ['Loudr', `${head}${now ? `<p><b>${now.brand}</b> pays you ${usd(now.weekly)} a week.</p>` : '<p>No sponsor yet.</p>'}${dl ? `<div class="mood"><i style="width:${Math.min(100, (g.followers - prev) / (dl.at - prev) * 100)}%"></i></div><p class="soft">${dl.brand} signs you at ${n(dl.at)}: ${usd(dl.bonus)} up front and ${usd(dl.weekly)} a week.</p>` : ''}${ad ? `<div class="risk"><p><b>${ad.brand}</b> will pay you <b>${usd(ad.pay)}</b> to hold up ${esc(ad.what)}. ${ad.shady ? 'People will not like it.' : 'People will roll their eyes.'}</p><div class="two">${btn('ad', 'y', 'Take it', false, 'main')}${btn('ad', '', 'Turn it down', false, 'pale')}</div></div>` : `<p class="soft">${g.followers < 250 ? 'Brands write to you from 250 followers.' : 'No more offers this week.'}</p>`}`, btn('open', 'media', 'Pay for a campaign', false, 'pale')];
      const mine = g.posts[0], w = So.wall(s);
      return ['Loudr', `${head}${cs.length ? `<div class="post">${bubble(mine.text, 1)}<small>${n(mine.likes)} likes, +${n(mine.gain)} followers</small>${cs.map((c, i) => `<div class="cmt"><p><b>${c.who}</b> ${esc(c.text)}</p>${c.done ? `<small>${esc(c.done)}</small>` : `<div class="two">${btn('reply', i + ':nice', 'Be nice', false, 'pale')}${btn('reply', i + ':sharp', 'Bite back', false, 'pale')}</div>`}</div>`).join('')}</div>` : ''}
        ${w.map((p) => `<div class="post">${p.look ? face(p.look) : ''}<div><b>${esc(p.name)}</b><p>${esc(p.text)}</p>${p.look ? btn('like', p.id, So.liked(s, p.id) ? 'Liked' : 'Like', So.liked(s, p.id), 'pale') : ''}</div></div>`).join('')}${g.posts.slice(cs.length ? 1 : 0, 6).map((p) => `<div class="post old"><div><p>${esc(p.text)}</p><small>${s.day - p.day ? `${s.day - p.day} days ago` : 'Today'}, ${n(p.likes)} likes${p.busted ? ', busted' : `, +${n(p.gain)}`}</small></div></div>`).join('')}`];
    },
    dating() {
      const no = Dt.shut(s), bk = Dt.book(s); if (no) return ['Kindling', `<p>${esc(no)}</p>${s.partner ? '<p class="soft">Kindling wishes you well, and has kept your photographs.</p>' : ''}`, s.partner ? btn('open', 'family', 'Family', false, 'pale') : ''];
      if (!s.into) return ['Kindling', '<p>Who are you hoping to meet?</p>', btn('into', 'f', 'Women') + btn('into', 'm', 'Men') + btn('into', 'any', 'Either')];
      const m = bk.list.find((q) => q.id === talkTo), strip = tabs([['faces', 'Faces'], ['chats', 'Messages', bk.list.length]], m || tab === 'chats' ? 'chats' : 'faces');
      if (m) { const left = Dt.texts(s, m), nd = Dt.noDate(s, m); return ['Kindling', `<div class="prof">${face(m.look, 40 + m.heat / 2)}<div><b>${m.name}, ${m.age}</b><small>${esc(m.work[0].toUpperCase() + m.work.slice(1))}. ${Dt.VIBES[m.vibe][0]}.</small></div></div><div class="mood" role="img" aria-label="Interest ${Math.round(m.heat)} of 100"><i style="width:${m.heat}%"></i></div><p class="soft">${esc(m.bio)}</p>${bubble(m.last)}<div class="two three">${Object.entries(Dt.TONES).map(([k, t]) => btn('chat', k, t, !left, 'pale')).join('')}</div><p class="soft">${left ? `${left} message${left > 1 ? 's' : ''} left today.` : 'Enough for today. Nobody likes keen.'}</p>`, btn('meet', '', nd || `Ask them out, ${usd(dateCost(s))}`, !!nd, 'main')]; }
      if (tab === 'chats') return ['Kindling', `${strip}<div class="plist">${bk.list.map((q) => `<button class="chat" data-p="talk" data-v="${q.id}">${face(q.look, 40 + q.heat / 2)}<span><b>${q.name}, ${q.age}</b><small>${esc(q.last)}</small></span></button>`).join('') || '<p class="soft">Nobody yet. Keep looking.</p>'}</div>`];
      const c = Dt.next(s); if (!c) return ['Kindling', `${strip}<p>That is everybody within ten miles. New faces tomorrow.</p>`];
      return ['Kindling', `${strip}<div class="card2">${bust(c.look, { mood: 65 })}<div><b>${c.name}, ${c.age}</b><small>${esc(c.work[0].toUpperCase() + c.work.slice(1))}, ${c.away} mile${c.away > 1 ? 's' : ''} away</small><p>${esc(c.bio)}</p></div></div>`, btn('swipe', '', 'No', false, 'pale') + btn('swipe', 'y', 'Yes', false, 'main')];
    },
    pay() {
      const due = L.billsTotal(s), dirt = Math.floor(L.dirtyTotal(s));
      return ['Bank', `<div class="big2"><span>Clean cash</span><b>${usd(Math.floor(s.clean))}</b></div><div class="list">${L.bills(s).map((b) => `<div><span>${b.name}</span><b>${usd(b.amount)}</b></div>`).join('')}<div class="sum"><span>${due ? 'Due Sunday night' : 'All paid'}</span><b>${usd(due)}</b></div></div><div class="list">${s.earned ? `<div><span>Wages on Friday, before tax</span><b>${usd(s.earned)}</b></div>` : ''}${s.pot.clean ? `<div><span>Owed on Monday</span><b>${usd(s.pot.clean)}</b></div>` : ''}${L.owedDirty(s) ? `<div><span>Dirty, on Monday</span><b class="dirty-t">${usd(L.owedDirty(s))}</b></div>` : ''}<div><span>Dirty cash, not in here</span><b class="dirty-t">${usd(dirt)}</b></div><div><span>Worth</span><b>${usd(Math.round(L.netWorth(s)))}</b></div></div>`, btn('open', 'bills', due ? 'Bills' : 'Details', false, 'main')];
    },
    shop() {
      const key = Object.keys(Gd.GOODS).filter((k) => !Gd.GOODS[k].drink || 1), shops = [['food', 'Food'], ...[...new Set(key.map((k) => Gd.GOODS[k].shop))].filter((k) => Vn.VENUES[k]).map((k) => [k, { florist: 'Flowers', liquor: 'Drinks', tvs: 'Screens', hardware: 'Home', fish: 'Fish', pell: 'Coffins', shoes: 'Shoes' }[k] || Vn.VENUES[k].name.replace('The ', '')])], on = shops.some(([k]) => k === tab) ? tab : 'food';
      const body = on === 'food' ? Object.entries(Gd.FOOD).map(([k, [t, c, m]]) => `<div class="prow"><span><b>${t}</b><small>+${m} mood</small></span>${btn('eat', k, Gd.ate(s) ? 'You ate' : usd(c), Gd.ate(s) || s.clean < c, 'main')}</div>`).join('') : key.filter((k) => Gd.GOODS[k].shop === on).map((k) => { const d = Gd.GOODS[k], have = Gd.own(s, k) && !d.days && !d.drink; return `<div class="prow">${goodPic(k)}<span><b>${d.name}</b><small>${esc(d.line)}</small></span>${btn('order', k, have ? 'Yours' : usd(Gd.dropCost(k)), have || s.clean < Gd.dropCost(k), 'main')}</div>`; }).join('');
      return ['Delivery', `<p class="soft">To your door for a fifth more, at any hour.</p>${tabs(shops, on)}<div class="plist">${body}</div>`];
    },
    news: () => ['News', `<p class="soft">${eventLine(s)}</p><div class="plist log">${s.log.slice(-60).reverse().map((l) => `<div><small>${s.day - l.day ? `${s.day - l.day}d` : 'Today'}</small><span>${esc(l.text)}</span>${l.amount ? `<b class="${l.kind === 'dirty' ? 'dirty-t' : l.amount > 0 ? 'good-t' : 'red-t'}">${l.amount > 0 ? '+' : ''}${usd(l.amount)}</b>` : ''}</div>`).join('')}</div>`],
    settings: () => ['Settings', `<div class="plist">${account ? `<div class="prow"><span><b>Your account</b><small>${account}</small></span>${btn('do', 'account', 'Open', false, 'main')}</div>` : ''}<div class="prow"><span><b>Speed of the day</b><small>An hour takes ${s.flags.slow ? 40 : 20} seconds</small></span>${btn('slow', '', s.flags.slow ? 'Normal' : 'Slower', false, 'pale')}</div><div class="prow"><span><b>Your look</b><small>Face, hair and clothes</small></span>${btn('do', 'restyle', 'Change', false, 'pale')}</div><div class="prow"><span><b>Move house</b><small>${C.HOMES[s.home].name}</small></span>${btn('open', 'move', 'Look', false, 'pale')}</div><div class="prow"><span><b>Past lives</b><small>Everyone you have been</small></span>${btn('do', 'graves', 'Open', false, 'pale')}</div><div class="prow"><span><b>Code</b><small>If somebody gave you one</small></span>${btn('do', 'code', 'Enter', false, 'pale')}</div><div class="prow"><span><b>Start again</b><small>Leave this life</small></span>${btn('do', 'asknew', 'New life', false, 'red')}</div></div>`],
  };
  const OPEN = { people: 'people', rentals: 'property', stocks: 'stocks', firms: 'firms', crime: 'crime', bunker: 'bunker', family: 'family', goals: 'chapter', work: 'work', me: 'me' };
  return new Promise((done) => {
    const show = (keep) => { const [title, body, foot = ''] = S[app](), old = modal.querySelector('.pbody')?.scrollTop || 0; modal.innerHTML = `<div class="handset on-${app}" role="dialog" aria-modal="true" aria-label="Phone"><header>${title ? btn('back', '', '‹ Back', false, 'pale') + `<h2>${title}</h2>` : `<h2>${esc(s.who.name)}</h2>`}${btn('close', '', 'Put away', false, 'pale')}</header><div class="pbody">${note ? `<p class="pnote" role="status">${esc(note)}</p>` : ''}${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`; note = ''; if (keep) modal.querySelector('.pbody').scrollTop = old; };
    const end = (v = null) => { modal.innerHTML = ''; modal.onclick = null; root.inert = false; done(v); };
    const A = {
      close: () => end(), back: () => { if (app === 'dating' && talkTo) { talkTo = 0; tab = 'chats'; } else app = 'home'; }, app: (v) => { if (S[v]) { app = v; tab = v === 'social' ? 'feed' : ''; talkTo = 0; } else end(['open', OPEN[v]]); }, tab: (v) => { tab = v; talkTo = 0; }, open: (v) => end(['open', v]), do: (v) => end(['do', v]),
      get: (v) => { want = v; app = 'get'; }, go: (v) => end(['go', v]), cab: (v) => end(['cab', v]), kind: (v) => { kind = v; cap = 0; }, cap: (v) => { cap = +v; },
      share: () => { const r = So.share(s, kind, cap); note = `${r.how ? r.how + ' ' : ''}${r.gain ? `+${n(r.gain)} followers.` : ''}`; tab = 'feed'; }, risky: () => { const r = So.shareRisky(s); if (s.alert) return end(); note = `+${n(r.gain)} followers.${r.viral ? ' It went everywhere.' : ''}`; tab = 'feed'; },
      reply: (v) => { const [i, t] = v.split(':'), r = So.reply(s, +i, t); note = r.gain ? `+${n(r.gain)} followers.` : 'Nobody followed you for that.'; }, like: (v) => So.like(s, v), live: () => { const r = So.goLive(s); note = `${r.text} ${usd(r.tip)} in tips on Monday, +${n(r.gain)} followers.`; }, ad: (v) => { const p = So.answerAd(s, !!v); note = p ? `${usd(p)}, paid on Monday.` : 'People respect that. Quietly.'; },
      into: (v) => { F.hopeFor(s, v); tab = 'faces'; }, swipe: (v) => { const m = Dt.swipe(s, !!v); if (m) { note = `It is a match. ${m.name} wrote first.`; talkTo = m.id; } }, talk: (v) => { talkTo = +v; }, chat: (v) => { const r = Dt.chat(s, talkTo, v); if (r.gone) { note = r.text; talkTo = 0; tab = 'chats'; } },
      meet: async () => { const r = Dt.firstDate(s, talkTo); save(); await ask(`<div class="stand">${bust(r.m.look, { mood: r.ok ? 90 : 25 })}${bust(s.who, look({ mood: r.ok ? 90 : 30 }))}</div><h2>${r.ok ? `You and ${r.m.name}` : 'It was only dinner'}</h2><p class="tale">${esc(r.text)}</p>`, [['ok', r.ok ? 'Walk them home' : 'Walk home']], 'start'); end(); },
      eat: (v) => { note = Gd.eatIn(s, v); }, order: (v) => { note = `${Gd.orderIn(s, v).name}: left at your door.`; }, slow: () => { s.flags.slow = !s.flags.slow; },
    };
    root.inert = true; show(); modal.querySelector('.apps button')?.focus({ preventScroll: true });
    modal.onclick = async (e) => { const b = e.target.closest('[data-p]'); if (!b || busy) return; busy = true; const { p, v } = b.dataset; try { await A[p](v); save(); } catch (er) { if (er instanceof TypeError || er instanceof ReferenceError) console.error(er); note = er.message; } finally { busy = false; } if (modal.querySelector('.handset')) show(!['app', 'get', 'back', 'tab', 'share', 'talk'].includes(p)); };
  });
}
