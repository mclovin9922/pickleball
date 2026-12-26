import { nice } from './crew.js';
import * as Bk from './bunker.js';
import * as Bn from '../engine/bunker.js';
import * as Cy from '../engine/city.js';
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as F from '../engine/family.js';
import * as D from '../engine/fate.js';
import * as G from '../engine/page.js';
import * as K from '../engine/casino.js';
import * as E from '../engine/empire.js';
import { wheel } from './art.js';
import * as X from '../engine/box.js';
import { gym, poster, foeArt, guardArt, recordOf } from './box.js';
import * as Fk from '../engine/fork.js';
import * as Bu from '../engine/bureau.js';
import { bureau, mopedArt, van, line as caseLine } from './bureau.js';
import { alley, sideScoot } from './alley.js';
import { street, homeArt, worldWidth, PLACE, placeOf, FEET, H } from './street.js';
import { avatar, portrait, figure, bust, pet, modernise, LOOK, MORE, paperThumb, fullLook, NAMES, randomLook } from './avatar.js';
import { play, about, rig } from './games.js';
import { terminal } from './terminal.js';
import * as T from './tables.js';
import * as Store from './store.js';
import { signIn } from './account.js';
import * as Q from '../engine/politics.js';
import * as W from '../engine/world.js';
import * as V from './world.js';
import * as R from '../engine/era.js';
import * as B from '../engine/trade.js';
import { upgrades, who } from './trade.js';
import * as U from '../engine/turf.js';
import * as Z from '../engine/biz.js';
import { company, drag } from './biz.js';
import { defences, turf, compound } from './turf.js';
import * as M from '../engine/self.js';
import * as Pe from '../engine/people.js';
import * as J from '../engine/career.js';
import * as He from '../engine/heist.js';
import * as Rk from '../engine/racket.js';
import * as St from '../engine/story.js';
import { TALES } from '../engine/tales.js';
import * as Es from '../engine/estate.js';
import * as Mk from '../engine/market.js';
import * as Kn from '../engine/kin.js';
import { you, people, ladder, hunt as huntBtn } from './you.js';
import { heist, rackets, scores, crewmen } from './crew.js';
import * as Lw from '../engine/law.js';
import * as Sc from '../engine/score.js';
import * as Pr from '../engine/prison.js';
import { JP, JPLACE, JNAME, UNIFORM, jailThought, jailHud, jailGoal, jailPrimary, jailDock, pleas, landing } from './jail.js';
import * as Sg from '../engine/saga.js';
import * as Sv from './saga.js';
import { room, hasRoom } from './room.js';
import { PAPER } from './cut.js';
import * as Tn from './town.js';
import * as Ab from '../engine/abroad.js';
import * as Fn from '../engine/fence.js';
import { DOORS, escape } from './doors.js';
import * as Fo from '../engine/folk.js';
import { lookOf, first } from './folk.js';
import { CODE as ADMIN } from '../engine/admin.js';
import * as Sk from '../engine/stash.js';
import { dark as darkDay } from '../engine/house.js';
import { firmIncome } from '../engine/empire.js';
import * as Vn from '../engine/venues.js';
import * as Ck from '../engine/clock.js';
import { dial, turn } from './dial.js';
import * as Gd from '../engine/goods.js';
import { play as playScene } from './scenes.js';
import { goodPic } from './goods.js';
import * as In from './inside.js';
import { phone, phoneIcon, unread } from './phone.js';
import * as Ap from '../engine/apps.js';
import * as Ev from '../engine/events.js';
import * as Gm from './gaming.js';
import { interior, enterable, nameOf, whereOf, garage } from './places.js';
import { FACES as KEEPERS } from './venues.js';
import * as Sh from '../engine/shops.js';
import * as O from '../engine/ops.js';
import * as Tb from '../engine/table.js';
import { PATHS } from '../engine/paths.js';
import { rentals, stocks, family, readChart } from './wealth.js';

const SAGA = !!document.querySelector('[data-saga]'); // the chapters page: same game, its own lives

const { usd, r2 } = L, $ = (q) => document.querySelector(q);
const app = $('#app'), modal = $('#modal'), toastEl = $('#toast');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((f) => setTimeout(f, ms));
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), cap = (x) => x[0].toUpperCase() + x.slice(1);
let s = null, panel = null, busy = false, me = PLACE.home, out = false, at = null, wide = false, sel = { op: 'weed', prop: 'studio', nth: 0, stock: 'GRID', home: 1, firm: 'truck', thing: 'suit', page: 0, pol: 'favour', law: 'contracts', land: 'home', side: 'jobs', good: '', curio: 0, up: 'size', fort: 'wall', turf: 'flats', biz: 'run', biztrack: 'cap', person: 'sam', heist: 'pawn', racket: 'chop', fam: 'us', child: 0 };

// ---- the paper town: the same life, on a map you can walk any way you like. `me` is a point there, and a number on a street.
const inTown = () => PAPER && !!s && !s.jail && !s.office, P0 = (k) => (inTown() ? Tn.spotFor(s, k) : k === 'home' || PLACE[k] ? PLACE[k] : placeOf(s, k)), Pat = (k) => (inTown() ? Tn.spotFor(s, k) : placeOf(s, k));
let zoom = 1, said = null;
if (PAPER) await Promise.race([Promise.all(['Londrina Solid', 'Alegreya Sans'].map((f) => document.fonts.load(`20px "${f}"`))), new Promise((ok) => setTimeout(ok, 3000))]).catch(() => 0); // the signs are painted once, so the lettering has to be here first
const save = () => { if (!Store.save(s)) return elsewhere(); upload(); };
// ---- your account: the same life on every device. ui/account.js has the rules.
let acct = null, signing = 'no', upT = 0, upAt = 0, upKey = '';
/** Sends the life up soon: at once when a day or a life turns, otherwise at most every half minute. */
function upload(now) {
  if (!acct || !s) return; const key = `${s.id}:${s.day}:${s.over || ''}`, soon = now || key !== upKey; upKey = key; if (upT && !soon) return; clearTimeout(upT);
  upT = setTimeout(() => { upT = 0; upAt = Date.now(); acct.push(); }, soon ? 0 : Math.max(0, 30000 - (Date.now() - upAt)));
}
const worthOf = (x) => { try { const c = structuredClone(x); L.upgrade(c); return Math.round(L.netWorth(c)) || 0; } catch { return 0; } };
const aboutLife = (x) => ({ id: x.id || '', name: x.who.name, day: x.day, ch: x.saga?.ch || 0, worth: worthOf(x) });
const lifeLine = (q) => `${q.ch ? `Layer ${+q.ch}, day` : 'Day'} ${+q.day}, worth ${usd(+q.worth || 0)}`;
const since = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} minute${m > 1 ? 's' : ''} ago` : m < 1440 ? `${Math.round(m / 60)} hour${m >= 90 ? 's' : ''} ago` : `${Math.round(m / 1440)} day${m >= 2160 ? 's' : ''} ago`; };
/** Signs in and settles which life to play. Gives up waiting after `ms`, and carries on in the background. */
async function account(ms) {
  signing = 'yes'; const go = (async () => { acct = await signIn({ local: Store.local, about: aboutLife, foreign: () => { Store.halt(); elsewhere(1); } }); if (!acct) { signing = 'none'; return 'none'; } const how = await acct.compare(); signing = 'in'; return how; })().catch(() => { signing = 'late'; return 'late'; });
  const how = await Promise.race([go, new Promise((ok) => setTimeout(ok, ms, 'slow'))]); if (how !== 'slow') return settle(how);
  go.then((h) => { if (h === 'take' || h === 'clash') { Store.halt(); elsewhere(1); } else if (acct && signing === 'in') { acct.listen(); if (s) upload(1); } }); return 'slow';
}
async function settle(how) {
  if (!acct || how === 'late') return how; if (how === 'take') acct.take();
  if (how === 'clash') {
    const a = aboutLife(JSON.parse(Store.local.life())), b = acct.seen, pick = await ask('<h2>Two versions of your life</h2><p>You played on two devices while one was offline. Which one is real? The other is kept in your account.</p>', [['cloud', `${esc(b.sum.name)}, from your account<small>${lifeLine(b.sum)}. Saved ${since(+b.at)}</small>`, 'hot'], ['here', `${esc(a.name)}, on this device<small>${lifeLine(a)}</small>`, 'hot']], 'start answer');
    try { if (pick === 'cloud') { await acct.keep(Store.local.life(), a, 'clash'); acct.take(b); } else { await acct.keep(b.life, b.sum, 'clash', b.at); acct.accept(); } } catch { return 'late'; }
  }
  acct.listen(); if (how === 'same') acct.at = +acct.seen.at; if (Store.local.life()) acct.push(); return how;
}
const WHY = { left: 'The life before this one', chapter: 'When you dug deeper', time: 'Earlier', clash: 'From another device', before: 'Before you went back' };
const savedLine = () => (signing === 'none' ? 'You are not signed in, so this life is only in this browser. Open the game signed in to Claude, as its owner, and it follows you everywhere.' : !acct || signing === 'late' ? 'Your account cannot be reached right now. This browser has your life, and it goes up when the connection is back.' : { ok: `Saved to your Claude account ${since(acct.at)}. Open the game on any device and carry on.`, refused: 'This account can play, but it cannot store lives here. Yours is in this browser only.', full: 'The account store is full. Yours is in this browser only.', big: 'This life has grown too big to store. It is in this browser only.', offline: 'The last save did not reach your account. It tries again by itself.' }[acct.state] || 'Saving to your account now.');
async function accountCard() {
  if (acct) { save(); await Promise.race([acct.push(), wait(4000)]); } let list = []; if (acct) try { list = await Promise.race([acct.earlier(), wait(5000).then(() => [])]); } catch { /* none to show */ }
  const v = await ask(`<h2>Your account</h2><p>${savedLine()}</p>${list.length ? '<p class="soft">Earlier copies. Going back keeps today’s life as a copy too.</p>' : acct?.state === 'ok' ? '<p class="soft">Earlier copies will show up here as you play.</p>' : ''}`, [...list.slice(0, 5).map((x, i) => [String(i), `${esc(x.sum.name)}, ${since(+x.at)}<small>${WHY[x.why] || 'Earlier'}. ${lifeLine(x.sum)}</small>`, 'pale']), ['', 'Close', 'hot']], 'start answer'); if (!v) return;
  const x = list[+v]; if (!await sure('Go back to this one?', `${esc(x.sum.name)}. ${lifeLine(x.sum)}. Today’s life stays in your account as a copy.`, 'Go back')) return;
  await acct.restore(x); acct.push(); s = JSON.parse(x.life); L.upgrade(s); modernise(s.who); panel = null; homeAgain(); save(); toast('Back you go.');
}
/** Another open copy of the game holds the newer life: stop this one before it can do any harm. */
function elsewhere(device) {
  if ($('#away')) return; const d = document.createElement('div'); d.id = 'away'; d.innerHTML = '<div class="sheet start" role="alertdialog" aria-modal="true"><h2>You played on somewhere else</h2><p>' + (device ? 'Your account has a life this device has not seen yet. Nothing is lost.' : 'The game is open in another tab or window, and that copy is further along. Nothing is lost.') + '</p><div class="foot"><button>Load the newest</button></div></div>';
  document.body.append(d); d.querySelector('button').onclick = () => location.reload(); d.querySelector('button').focus();
}
addEventListener('storage', () => { if (s && Store.isStale()) elsewhere(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && s && Store.isStale()) elsewhere(); });
let toastT; const toast = (m) => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };
const pc = (x) => +(x * 100).toFixed(2) + '%';
const amt = (a, kind) => (a ? `<b class="${kind === 'dirty' ? 'dirty-t' : a > 0 ? 'good-t' : 'red-t'}">${a > 0 ? '+' : ''}${usd(a)}</b>` : '');
const btn = (act, v, label, off, cls = '') => `<button class="${cls}" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
const taskName = (t) => (t === 'job' ? 'shift' : `${C.OPS[s.ops[t].tier].name.toLowerCase()} ${Ck.on(s) ? 'batch' : 'run'}`);
const mood = () => (s.mood >= 70 ? 'Great' : s.mood >= 40 ? 'Alright' : s.mood >= 20 ? 'Low' : 'Miserable');
const look = (o = {}) => ({ mood: s.mood, suit: s.things.includes('suit') && !s.jail, ...(s.jail ? { job: UNIFORM } : {}), ...o });

/** Indoors, in the one-room walk-up. `out` means you went through the front door, `at` is the building you are standing in, and `wide` means the feed is open. */
const inside2 = () => (at && enterable(s) ? at : null), indoors = () => hasRoom(s) && !s.where && !out && !inside2(), homeAgain = () => { out = false; if (!s) { at = null; return; } if (Ab.abroad(s)) { at = 'hotel'; me = Pat('hotel'); return; } s.where = null; at = null; me = P0('home'); };
// ---- the insides of buildings on the paper page: `ins` is where you stand in one, `rmk` which room, `lay` that room worked out
let ins = null, insAt = null, rmk = '', lay = null, rz1 = 1;
const place2 = () => inside2() || 'home', roomy = () => PAPER && !!s && !s.jail && !s.office && !s.era && !panel && !s.casino.inside && !!(inside2() || indoors());
/** Steps out onto the street, from wherever you are. */
function outdoors(x) { if (x !== undefined) me = x; else if (inside2()) me = Pat(at); else if (indoors()) me = P0('home'); const had = !panel && !at && $('#world'); at = null; insAt = null; out = true; panel = null; if (!had) draw(); else frame(me); }

// ---- the street
function thought() {
  if (s.jail) return jailThought(s); if (s.fugitive && s.day % 2) return 'Hat down. Do not look at the cameras.';
  const t = L.tasks(s), due = L.billsTotal(s), j = L.job(s);
  if (Fk.due(s) && !t.length) return 'The long way home tonight, I think.';
  if (s.bureau?.on && Bu.canRaid(s) && !t.length && !s.evening) return 'I have enough for a warrant. Tonight, then.';
  if (s.stress >= 75) return 'My chest is tight. I have to slow down.';
  if (s.shark) return `${usd(Math.ceil(s.shark.owe))} to the shark in ${s.shark.due - s.day} days. Think.`;
  if (s.spot && !t.length && (s.day % 2 || s.evening)) return 'Someone is waiting down the street.';
  if (s.heist) return `${He.HEISTS[s.heist.id].name}. I see it when I close my eyes.`;
  if (inTown() && Ev.isEvent(s) && s.sport?.day !== s.day && !t.length) return `${Ev.fixture(s).name} is tonight. Every screen in the casino has it.`;
  if (s.box.hunt) return 'That car has gone past twice.';
  if (s.court) return 'That fine is due Sunday. Stay cool.';
  if (s.strikes === 2) return 'One more missed week and they sell everything I own.';
  if (L.billsNight(s)) return s.clean < due ? `I’m ${usd(r2(due - s.clean))} short tonight.` : 'Bills night. Deep breath.';
  if (s.mood < 25) return 'I can’t keep going like this.';
  if (L.canQuit(s)) return 'A hundred thousand. I never have to clock in again.';
  if (Ck.on(s) && s.clock >= Ck.DAY.warn) return 'I am asleep already. My legs have not noticed.';
  if (Ck.on(s) && t.includes('job') && s.clock > Ck.DAY.late) return `I am late. ${Math.round(Ck.lateBy(s) * 100)}% of today’s pay is gone.`;
  if (t.includes('job')) return ['Mondays.', 'Coffee, then work.', 'Halfway there.', 'Nearly Friday.', 'Payday!'][L.weekday(s)];
  if (t.length) return 'Keep it quiet, be quick.';
  if (L.dirtyTotal(s) > 100 && L.weekday(s) > 3) return 'That cash needs washing before Monday.';
  if (s.partner && !s.evening) return s.partner.bond < 30 ? `${s.partner.name} barely looks at me lately.` : `${s.partner.name} is free tonight.`;
  if (s.pet && !s.evening) return `The ${s.pet} is waiting for me.`;
  if (s.era) return s.office ? 'They stop talking when I walk in.' : 'Thirteen flags, and not one of them mine. Good.';
  if (s.office) return s.world.war ? 'Somewhere, people are dying on my word.' : s.world.approval < 30 ? 'They used to cheer when I walked by.' : s.world.orders ? 'The generals are waiting.' : 'Even I have to sleep.';
  if (s.pol?.run) return `${Math.round(s.pol.run.polls)}% in the polls. Shake every hand.`;
  if (s.quit && !s.bureau) return L.netWorth(s) >= 1e12 ? 'A trillion. So this is what quiet sounds like.' : E.level(s) > 4 ? 'They know my name before I say it.' : 'My time is mine now. Make it count.';
  if (!j && !s.ops.drug && !s.ops.gun) return 'No boss, no plan. Yet.';
  if (Ck.on(s) && !s.evening && Ck.light(s) === 'day') return 'The day is mine. Now what?';
  return s.evening ? 'Time for bed.' : 'What to do tonight?';
}
const sky = () => (Ck.on(s) ? Ck.light(s) : s.jail ? (s.jail.hole || !s.jail.acts ? 'night' : s.jail.acts < Pr.ACTS ? 'dusk' : 'day') : L.tasks(s).length ? 'day' : s.evening ? 'night' : 'dusk');
function frame(x) { // point the camera at x
  if (inTown()) return frameTown();
  const svg = $('#world'), box = $('.scene'); if (!svg) return;
  const vw = box.clientWidth / box.clientHeight * H, W = Math.max(worldWidth(s), vw), cx = Math.max(0, Math.min(W - vw, x - vw / 2));
  svg.setAttribute('viewBox', `${cx} 0 ${vw} ${H}`); $('#me').setAttribute('transform', `translate(${x} ${FEET}) scale(.69)`);
  const b = $('.bubble'), px = (x - cx) / vw * box.clientWidth, half = b.offsetWidth / 2; b.style.left = Math.max(8, Math.min(box.clientWidth - half * 2 - 8, px - half)) + 'px'; b.style.setProperty('--tail', Math.max(14, Math.min(half * 2 - 14, px - parseFloat(b.style.left))) + 'px');
}
async function walk(to) {
  if (inTown()) return walkTown(to);
  if (Math.abs(to - me) > 4 && !calm() && $('#world')) {
    const from = me, t0 = performance.now(), ms = Math.min(1100, 250 + Math.abs(to - from) * 1.5), g = $('#me'); g.classList.add('walk'); $('#flip').setAttribute('transform', to < from ? 'scale(-1 1)' : '');
    await new Promise((ok) => { const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); frame(from + (to - from) * k); k < 1 ? requestAnimationFrame(f) : ok(); }; f(); setTimeout(ok, ms + 400); });
    g.classList.remove('walk');
  }
  me = to; frame(me);
}
let lit = '';
function paint() {
  const box = $('.scene'); if (!box) return; lit = sky(); shade();
  const shown = L.tasks(s).includes('job') ? L.job(s) : null;
  if (roomy()) return paintRoom(box);
  if (inside2()) { box.innerHTML = `${interior(s, box, at, { look: look({ job: at === 'work' ? shown : null, box: at === 'box' ? '#8c2a22' : null }), sky: sky() })}<p class="bubble"><b>${esc(nameOf(s, at))}</b></p>`; return; }
  if (box.classList.contains('apt') && !box.classList.contains('city')) { box.innerHTML = `${room(s, box, { look: look({ job: shown }), sky: sky() })}<p class="bubble">${thought()}</p>`; return; }
  if (inTown()) return paintTown(box);
  const W = Math.max(worldWidth(s), box.clientWidth / box.clientHeight * H);
  const off = !s.jail && !L.tasks(s).length, kin = (w, x, k, o) => `<g transform="translate(${x} 0) scale(${k})">${avatar(w, o)}</g>`;
  box.innerHTML = `<svg id="world" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${s.jail ? 'The prison' : 'Your street'}">${street(s, W, sky(), L.tasks(s))}${passers(W)}${spotArt()}<g id="me">${off && s.partner ? kin(s.partner.look, -50, .96, { mood: 40 + s.partner.bond / 2 }) : ''}${off && s.kid ? kin(s.kid.look, -88, .5, { mood: 70, child: true }) : ''}<ellipse rx="26" ry="5" opacity=".22"/>${s.pet && !s.jail ? `<g transform="translate(50 0)">${pet(s.pet)}</g>` : ''}<g id="flip">${avatar(s.who, look(s.jail ? {} : { job: L.tasks(s).includes('job') ? L.job(s) : null }))}</g></g></svg><p class="bubble">${thought()}</p>`;
  frame(me);
}

/** Big enough that the street fills the screen from top to bottom, and no closer than that needs. */
const near0 = (box) => Math.max(.6, Math.min(1.25, box.clientHeight / (box.clientWidth < 700 ? 640 : 610)), box.clientHeight / Tn.size(s).H * 1.001);
function paintTown(box) {
  if (typeof me === 'number') me = P0('home'); me = Tn.settle(s, me); zoom = near0(box);
  const kin = (w, x, k, o) => `<g transform="translate(${x} 0) scale(${k})">${avatar(w, o)}</g>`, off = !L.tasks(s).length, w = Tn.strangerAt(s), u = (v) => `calc(${v.toFixed(1)}px*var(--z))`;
  box.innerHTML = `<div class="town-map ${sky()}" style="--z:${zoom}">${Tn.town(s, sky(), L.tasks(s))}
    ${w ? `<svg class="walker-at" viewBox="-60 -240 120 250" style="left:${u(w.x - 41)};top:${u(w.y - 166)};width:${u(83)};height:${u(172)};z-index:${10 + Math.round(w.y)}"><a data-act="spot" data-v="" role="button" tabindex="0" aria-label="${St.spotName(s)}">${/dog/.test(s.spot.id) ? `<g transform="scale(1.3)">${pet('dog')}</g>` : avatar(who(s.day + 4), { mood: 60 })}<g class="pin" transform="translate(0 ${/dog/.test(s.spot.id) ? -80 : -208})"><circle r="21" fill="#e0b03c" stroke="#fff3d8" stroke-width="2.500"/><path d="M-3.500-13h7l-1.500 15h-4zM-3 6h6v6h-6z" fill="#241813"/></g></a></svg>` : ''}
    <svg id="walker" viewBox="-120 -200 240 210" style="width:${u(166)};height:${u(145)}"><g id="me">${off && s.partner ? kin(s.partner.look, -50, .96, { walk: 1, mood: 40 + s.partner.bond / 2 }) : ''}${off && s.kid ? kin(s.kid.look, -88, .5, { walk: 1, mood: 70, child: true }) : ''}<ellipse rx="30" ry="6" opacity=".25"/>${s.pet ? `<g transform="translate(58 0)">${pet(s.pet)}</g>` : ''}<g id="flip">${avatar(s.who, look({ walk: 1, job: L.tasks(s).includes('job') ? L.job(s) : null }))}${s.where ? '' : s.bureau ? `<g transform="translate(2 3) scale(1.05)">${mopedArt}</g>` : s.flags.scoot ? `<g transform="translate(2 3) scale(.92)">${sideScoot}</g>` : ''}</g></g></svg></div>${Tn.raining(s) ? '<div class="rain"></div>' : ''}
    <p class="bubble">${thought()}</p><div class="quick">${btn('home1', '', Ab.abroad(s) ? 'Hotel' : 'Home')}${btn('mapview', '', 'Map')}</div>`;
  const map = $('.town-map'), { W, H } = Tn.size(s); map.style.width = W * zoom + 'px'; map.style.height = H * zoom + 'px'; frameTown(); Tn.hang(box);
}
/** Draws the room you are in, and puts you in it. */
function paintRoom(box) {
  const id = place2(); if (insAt !== id) { insAt = id; rmk = ''; ins = null; } lay = In.layout(s, id, rmk, sky()); rmk = lay.key; ins = ins ? In.settle(lay, ins) : In.entry(lay);
  const job = L.tasks(s).includes('job') ? L.job(s) : null; rz1 = Math.min(box.clientHeight / In.H, Math.max(box.clientWidth / 410, 1.2)); if (box.clientWidth < 700) rz1 = Math.min(rz1, box.clientWidth / 410);
  box.classList.add('inner'); box.innerHTML = `${In.scene(s, lay, ins, { sky: sky(), look: look({ job: id === 'home' || id === 'work' ? job : null, box: id === 'box' ? '#8c2a22' : null }) })}<p class="bubble"></p><b class="roomname">${esc(lay.name)}</b><div class="quick">${id === 'home' ? '' : btn('home1', '', Ab.abroad(s) ? 'Hotel' : 'Home')}${btn('object', 'door', 'Street')}</div>`;
  $('.room-map').style.setProperty('--z', rz1); reach1(); frameRoom();
}
function frameRoom() {
  const box = $('.scene'), map = $('.room-map'), w = $('#walker2'); if (!w || !ins) return; const vw = box.clientWidth, vh = box.clientHeight, full = lay.W * rz1, x = full <= vw ? (vw - full) / 2 : Math.max(vw - full, Math.min(0, vw / 2 - ins.x * rz1)), tall = lay.H * rz1, y = tall <= vh ? (vh - tall) * .8 : Math.max(vh - tall, Math.min(0, vh * .58 - ins.y * rz1));
  map.style.transform = `translate(${x}px,${y}px)`; w.style.transform = `translate(${(ins.x - 120 * In.SC) * rz1}px,${(ins.y - 220 * In.SC) * rz1}px)`; w.style.zIndex = Math.round(ins.y * 2);
  const b = $('.bubble'), half = b.offsetWidth / 2, px = ins.x * rz1 + x; b.style.left = Math.max(8, Math.min(vw - half * 2 - 8, px - half)) + 'px'; b.style.top = Math.max(8, y + (ins.y - 156) * rz1 - b.offsetHeight) + 'px'; b.style.setProperty('--tail', Math.max(14, Math.min(half * 2 - 14, px - parseFloat(b.style.left))) + 'px');
}
/** The bubble over your head: whatever is within reach, or whatever is on your mind. */
function reach1() {
  const b = $('.bubble'), p = In.near(lay, ins), key = p?.id || 'none'; if (!b || b.dataset.key === key) return; b.dataset.key = key; $('.apt-spot.close')?.classList.remove('close'); if (p) $(`.apt-spot.in-${CSS.escape(p.id)}`)?.classList.add('close');
  b.innerHTML = p ? `<button data-act="object" data-v="${p.id}">${p.leave ? 'Out to the street' : p.door ? `Go in: ${esc(p.label)}` : p.person !== undefined ? 'Say hello' : esc(p.label)}${p.sub && !p.leave ? `<small>${esc(p.sub)}</small>` : ''}</button>` : esc(thought());
}
async function walkRoom(to) {
  const g = $('#me'); if (!g || calm()) { ins = In.settle(lay, to); reach1(); return frameRoom(); } const all = In.route(lay, ins, to), len = all.reduce(([t, a], b) => [t + Math.hypot(b.x - a.x, b.y - a.y), b], [0, ins])[0], speed = Math.max(400, len / 1.3); g.classList.add('walk');
  for (const p of all) { const a = ins, d = Math.hypot(p.x - a.x, p.y - a.y), t0 = performance.now(), ms = d / speed * 1000; face1(p.x - a.x); if (ms > 4) await new Promise((ok) => { let over = false; const end = () => { if (!over) { over = true; ok(); } }, f = () => { if (over) return; const k = Math.min(1, (performance.now() - t0) / ms); ins = { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k }; frameRoom(); k < 1 ? requestAnimationFrame(f) : end(); }; f(); setTimeout(end, ms + 400); }); ins = p; }
  g.classList.remove('walk'); reach1(); frameRoom();
}
async function strollRoom() {
  if (busy || !hold || modal.innerHTML) return; busy = true; swallow = hold.x !== undefined; const box = $('.scene'); let last = performance.now();
  await new Promise((ok) => { const f = (now) => { const el = $('#me'); if (!hold || !el || !roomy()) return ok(); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    let dx = hold.dx || 0, dy = hold.dy || 0; if (hold.x !== undefined) { const r = box.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle($('.room-map')).transform); dx = hold.x - r.left - m.e - ins.x * rz1; dy = hold.y - r.top - m.f - (ins.y - 30) * rz1; if (Math.hypot(dx, dy) < 24) dx = dy = 0; else { if (Math.abs(dx) < Math.abs(dy) * .35) dx = 0; if (Math.abs(dy) < Math.abs(dx) * .35) dy = 0; } }
    const d = Math.hypot(dx, dy) || 1, st = 300 * dt, a = { x: ins.x + dx / d * st, y: ins.y + dy / d * st * .8 }, can = (x, y) => In.canStand(lay, x, y), to = can(a.x, a.y) ? a : dx && can(ins.x + Math.sign(dx) * st, ins.y) ? { x: ins.x + Math.sign(dx) * st, y: ins.y } : dy && can(ins.x, ins.y + Math.sign(dy) * st) ? { x: ins.x, y: ins.y + Math.sign(dy) * st } : ins;
    el.classList.toggle('walk', to !== ins); face1(dx); ins = to; reach1(); frameRoom(); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  $('#me')?.classList.remove('walk'); busy = false;
}
/** Goes through a door inside a building. */
function through(to) { const from = lay.key; rmk = to; ins = null; lay = In.layout(s, place2(), to, sky()); ins = In.entry(lay, from); }
/** Walks up to something in the room and does what it does. */
async function reachFor(k) {
  const id = place2(); let p = In.thing(lay, k);
  if (!p) { const r1 = k === 'door' ? lay.first : In.roomOf(s, id, k); if (k === 'door') { if (lay.key !== lay.first) return outdoors(); } else if (r1) { for (const q of In.doors(lay, r1)) through(q); draw(); p = In.thing(lay, k); } if (!p) return k === 'door' ? outdoors() : undefined; }
  await walkRoom(In.foot(lay, p)); if (p.x !== ins.x) face1(p.x - ins.x);
  if (k === 'host' || (p.door === 'high' && !K.isHigh(s))) { if (await host()) through('high'); return; }
  if (p.door) { through(p.door); return; } if (p.lines) { said = p.lines[(s.day + Math.round(p.x)) % p.lines.length]; return; } if (p.person !== undefined) { said = In.banter(s, p.person); return; }
  if (k.startsWith('ev-')) { const e = k.slice(3), q = C.EVENINGS[e]; if (s.did.includes(e)) return toast('You have done that tonight.'); if (!await sure(q.name + '?', `${hrs(q.hours)} of your evening${q.cost ? `, and ${usd(q.cost)}` : ''}. +${q.mood} mood, -${q.stress} stress.`, 'Yes')) return; return ACT.evening(e); }
  return id === 'home' ? object0(k) : thing2(k);
}
let peeked = '';
/** Puts you on the map and points the camera at you. */
function frameTown() {
  const box = $('.scene'), map = $('.town-map'), w = $('#walker'); if (!map || !w) return; if (typeof me === 'number') me = P0('home');
  const vw = box.clientWidth, vh = box.clientHeight, cam = (p, v, full) => (full <= v ? (v - full) / 2 : Math.max(v - full, Math.min(0, v / 2 - p * zoom)));
  const x = cam(me.x, vw, Tn.size(s).W * zoom), y = cam(me.y - 60, vh, Tn.size(s).H * zoom), z = String(10 + Math.round(me.y)); map.style.transform = `translate(${x}px,${y}px)`; w.style.transform = `translate(${(me.x - 83) * zoom}px,${(me.y - 138) * zoom}px)`; if (w.style.zIndex !== z) w.style.zIndex = z;
  const k = Math.round(me.x / 14) + ',' + Math.round(me.y / 8) + map.dataset.k; if (k !== peeked) { peeked = k; Tn.peek(me); }
  const px = me.x * zoom + x, py = me.y * zoom + y, b = $('.bubble'); if (!b) return; const half = b.offsetWidth / 2, top = py - 140 * zoom - b.offsetHeight; b.style.left = Math.max(8, Math.min(vw - half * 2 - 8, px - half)) + 'px'; b.style.top = Math.max(8, top) + 'px'; b.style.setProperty('--tail', Math.max(14, Math.min(half * 2 - 14, px - parseFloat(b.style.left))) + 'px');
}
const face1 = (dx) => { if (Math.abs(dx) > 1) $('#flip')?.setAttribute('transform', dx < 0 ? 'scale(-1 1)' : ''); };
async function walkTown(to) {
  to = Tn.settle(s, to); if (typeof me === 'number') me = P0('home'); if (calm() || !$('#walker')) { me = to; return frameTown(); }
  const g = $('#me'), all = Tn.route(s, me, to), len = all.reduce(([t, a], b) => [t + Math.hypot(b.x - a.x, b.y - a.y), b], [0, me])[0], speed = Math.max(330, len / 2.6) * pace(); g.classList.add('walk');
  for (const p of all) { const a = me, d = Math.hypot(p.x - a.x, p.y - a.y), t0 = performance.now(), ms = d / speed * 1000; face1(p.x - a.x); if (ms > 4) await new Promise((ok) => { let done = false; const end = () => { if (!done) { done = true; ok(); } }, f = () => { if (done) return; const k = Math.min(1, (performance.now() - t0) / ms); me = { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k }; frameTown(); k < 1 ? requestAnimationFrame(f) : end(); }; f(); setTimeout(end, ms + 400); }); me = p; }
  g.classList.remove('walk'); me = to; frameTown();
}
/** What the bubble says where you are standing: a way in, a person, or whatever is on your mind. */
function doorway() {
  const b = $('.bubble'), d = open1(Tn.near(s, me)), key = d ? d.act + d.v : ''; if (!b || b.dataset.key === key) return; b.dataset.key = key; b.innerHTML = d?.shut ? esc(d.shut) : d ? `<button data-act="${d.act}" data-v="${d.v}">${esc(d.name)}</button>` : thought();
}
/** Down the road, to another map. */
async function travel(to) {
  const from = s.where, name = { airport: 'The airport', prison: 'The prison road', capital: 'The Capital', harbour: 'The Harbour', town: s.saga ? Sg.AREAS[s.saga.ch - 1].area : 'Town' }[to]; letGo(); s.where = to === 'town' ? null : to; at = null; insAt = null; out = true; panel = null; me = Tn.arrival(s, from || 'town'); if (s.clock != null) Ck.pass(s, 10); save();
  if (!calm()) { modal.innerHTML = `<div class="night"><h2>${name}</h2><p>${{ airport: 'The left end of your street', prison: 'As far right as the road goes', capital: 'Everybody here has a driver', harbour: 'Nobody here has a surname', town: 'You know the way' }[to]}</p></div>`; draw(); await wait(700); modal.innerHTML = ''; }
}
/** Back in your own town, wherever you were standing, at the end of the road you left by. */
function backInTown() { if (!s.where || Ab.abroad(s)) return; const from = s.where; s.where = null; at = null; insAt = null; out = true; me = Tn.arrival(s, Tn.LINE.indexOf(from) < 2 ? 'airport' : 'harbour'); }
function say1(text) { const b = $('.bubble'); if (b) { b.dataset.key = 'said'; b.textContent = text; roomy() ? frameRoom() : frameTown(); } else toast(text); }
async function strollTown() {
  if (busy || !hold || !$('#walker') || modal.innerHTML) return; busy = true; swallow = hold.x !== undefined; const g = $('#me'), box = $('.scene'); let last = performance.now(), gone = 0, walked = false, exit = null;
  await new Promise((ok) => { const f = (now) => { if (!hold || !g.isConnected && !$('#me')) return ok(); const el = $('#me'), dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    let dx = hold.dx || 0, dy = hold.dy || 0; if (hold.x !== undefined) { const r = box.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle($('.town-map')).transform); dx = hold.x - r.left - m.e - me.x * zoom; dy = 0; if (Math.abs(dx) < 22) dx = 0; }
    const n = Math.hypot(dx, dy) || 1, st = 275 * pace() * dt, a = { x: me.x + dx / n * st, y: me.y + dy / n * st }, can = (x, y) => Tn.canStand(s, x, y), to = can(a.x, a.y) ? a : dx && can(me.x + Math.sign(dx) * st, me.y) ? { x: me.x + Math.sign(dx) * st, y: me.y } : dy && can(me.x, me.y + Math.sign(dy) * st) ? { x: me.x, y: me.y + Math.sign(dy) * st } : me;
    el.classList.toggle('walk', to !== me); face1(dx); gone += Math.hypot(to.x - me.x, to.y - me.y); me = to; doorway(); frameTown(); const go = Tn.leaving(s, me, dx, dy); if (go) { exit = go; hold = null; return ok(); }
    if (gone > 700 && !walked && s.walked !== s.day && !L.tasks(s).length) { walked = true; L.stroll(s); if (s.meet) hold = null; }
    requestAnimationFrame(f); }; requestAnimationFrame(f); });
  $('#me')?.classList.remove('walk'); if (walked) save(); try { if (exit) { await travel(exit); draw(); } if (s.meet) { await pending(); draw(); } } finally { busy = false; }
}

/** Whoever is waiting on the pavement today. */
const spotArt = () => (s.spot ? `<a data-act="spot" data-v="" role="button" tabindex="0" aria-label="${St.spotName(s)}"><g class="hot" transform="translate(${s.spot.x} ${FEET - 6}) scale(.68)"><ellipse rx="26" ry="5" opacity=".25"/>${/dog/.test(s.spot.id) ? `<g transform="scale(1.3)">${pet('dog')}</g>` : avatar(who(s.day + 4), { mood: 60 })}<g transform="translate(0 ${/dog/.test(s.spot.id) ? -78 : -196})"><circle r="19" fill="#dba04f"/><path d="M-3.500-12h7l-1.500 14h-4zM-3 5h6v6h-6z" fill="#15191b"/></g></g></a>` : '');
/** A few strangers, different every day, ambling along the pavement. */
function passers(W) {
  return [0, 1, 2].map((i) => { const n = s.day * 7 + i * 13, w = Object.fromEntries(Object.entries(LOOK).map(([k, v], j) => [k, v[(n * (j + 3) + i * 5) % v.length]])), a = (n * 97) % (W - 300) + 80, b = a + (i % 2 ? -1 : 1) * 420; return `<g class="folk" style="--a:${a}px;--b:${Math.max(40, Math.min(W - 40, b))}px;animation-duration:${26 + i * 7}s"><g class="walk" transform="translate(0 ${FEET - 9}) scale(.66)">${avatar(w, { mood: s.jail ? 25 : 50, job: s.jail ? UNIFORM : null })}</g></g>`; }).join('');
}
let hold = null, swallow = false;
const doorAt = (x) => { if (s.jail) { const [k, d] = Object.entries(JPLACE).map(([p, q]) => [p, Math.abs(q - x)]).sort((a, b) => a[1] - b[1])[0]; return d > 85 ? null : [k, JNAME[k]]; } if (s.spot && Math.abs(s.spot.x - x) < 45) return ['spot', St.spotName(s)]; const [k, d] = [...Object.keys(PLACE), ...(s.saga?.ch > 1 ? ['hq'] : [])].filter((p) => !(s.office && p === 'box')).map((p) => [p, Math.abs(placeOf(s, p) - x)]).sort((a, b) => a[1] - b[1])[0]; if (d > 85) return null; const v = { bank: 'stocks', work: s.quit ? 'firms' : 'work', crime: s.office ? 'politics' : 'crime' }[k] || k; return [v, s.office && { politics: 'War Office', home: 'The Residence', firms: 'The Treasury', property: 'Land Registry' }[v] || { crime: 'Side jobs', home: 'Home', casino: Sg.quarter(s).casino, stocks: 'Exchange', firms: 'Your office', work: 'Work', box: 'Boxing gym', property: 'Property office', hq: s.saga && Sg.hqName(s) }[v]]; };
/** Walks while a finger, the mouse or an arrow key is held, towards that side of the character. */
async function strollOn() {
  if (roomy()) return strollRoom(); if (inTown()) return strollTown();
  if (busy || !hold || !$('#world') || modal.innerHTML) return;
  busy = true; swallow = hold.x !== undefined; const g = $('#me'), box = $('.scene'), bubble = $('.bubble'); g.classList.add('walk'); let last = performance.now(), gone = 0, shown = null, walked = false;
  await new Promise((ok) => { const f = (now) => {
    if (!hold || !g.isConnected) return ok(); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    const vw = box.clientWidth / box.clientHeight * H, W = Math.max(worldWidth(s), vw), cx = Math.max(0, Math.min(W - vw, me - vw / 2)), mid = box.getBoundingClientRect().left + (me - cx) / vw * box.clientWidth, gap = hold.dir ? hold.dir * 99 : hold.x - mid, dir = Math.abs(gap) < 12 ? 0 : Math.sign(gap);
    g.classList.toggle('walk', !!dir); if (dir) $('#flip').setAttribute('transform', dir < 0 ? 'scale(-1 1)' : '');
    const to = Math.max(40, Math.min(worldWidth(s) - 40, me + dir * 250 * dt)); gone += Math.abs(to - me); me = to;
    const door = doorAt(me), key = door?.[0] || ''; if (key !== shown) { shown = key; bubble.innerHTML = door ? `<button data-act="${door[0] === 'spot' ? 'spot' : 'go'}" data-v="${door[0]}">${door[0] === 'spot' ? '' : 'Go in: '}${door[1]}</button>` : thought(); } frame(me);
    if (gone > 600 && !walked && s.walked !== s.day && !s.jail && !L.tasks(s).length) { walked = true; L.stroll(s); if (s.meet) hold = null; }
    requestAnimationFrame(f); }; requestAnimationFrame(f); });
  g.classList.remove('walk'); if (walked) { save(); const m = $('.hud .mood i'); if (m) m.style.width = s.mood + '%'; }
  try { if (s.meet) { await pending(); draw(); } } finally { busy = false; }
}
const letGo = () => { clearTimeout(hold?.t); hold = null; };

// ---- screens
const hrs = (n) => `${n} hour${n === 1 ? '' : 's'}`;
const count = (n) => `${n.toLocaleString('en-US')} follower${n === 1 ? '' : 's'}`, handle = () => s.who.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') || 'nobody';
function hud() {
  const J1 = s.jail && jailHud(s), j = J1 ? UNIFORM : L.job(s), due = L.billsTotal(s), d = 6 - L.weekday(s);
  return `<header class="hud"><button class="who" data-act="go" data-v="me" aria-label="You">${portrait(s.who, look({ job: j }))}</button>
   <div class="name"><b>${esc(s.who.name)}</b><span>${J1 ? J1.under : s.fugitive ? 'On the run' : s.bureau ? Bu.RANKS[Bu.rank(s)][0] : j ? j.title : s.era ? (s.office ? 'Tyrant' : s.era.heir ? 'Heir to the new order' : 'Founder of the new order') : s.office ? W.titleOf(s) : s.quit ? C.MOTION[E.level(s)].name : 'Unemployed'}</span><div class="mood" title="Mood: ${mood()}" role="img" aria-label="Mood: ${mood()}"><i style="width:${s.mood}%" class="${s.mood < C.STRESS.below ? 'low' : ''}"></i></div>${s.stress >= 1 ? `<div class="mood strain" title="Stress" role="img" aria-label="Stress: ${Math.round(s.stress)} of 100"><i style="width:${s.stress}%"></i></div>` : ''}</div>
   <div class="cash"><div><span>Clean</span><b class="big num">${usd(Math.floor(s.clean))}</b></div><div class="dirt"><span>Dirty</span><b class="big num">${usd(Math.floor(L.dirtyTotal(s)))}</b></div></div>
   <div class="day">${J1 ? `${J1.day}</div></header>` : `<b>${C.DAYS[L.weekday(s)]}</b><span>${s.saga ? Sg.dateAt(s.day) : `Week ${L.week(s)}, ${C.HOMES[s.home].area}`}</span><button data-act="go" data-v="bills" class="${(due && s.clean + s.earned < due) || (!due && s.shark) ? 'short' : ''}">${due ? `Bills ${usd(Math.ceil(due))}${d ? `, ${d}d` : ' today'}` : s.shark ? `Shark ${usd(Math.ceil(s.shark.owe))}` : s.office ? 'State pays' : 'Bills paid'}</button></div></header>`}`;
}
/** Every place there is a way into, as [panel, name, status, wants you]. The street shows them as buttons, the apartment as a menu. */
function places() {
  const t = L.tasks(s), ops = ['drug', 'gun'].filter((k) => s.ops[k]), dirty = L.dirtyTotal(s), broken = s.props.filter((p) => p.broken).length, run = t.filter((x) => x !== 'job');
  const free = s.quit, firms = Object.values(s.firms).reduce((a, b) => a + b, 0);
  const items = [s.era ? ['politics', s.office ? 'Your world' : 'The order', s.office ? `${Math.round(R.unrest(s) * 100)}% unrest` : `${usd(R.cutTotal(s))} a week`, !!s.office] : s.office ? ['politics', 'War room', s.world.orders ? `${s.world.orders} order${s.world.orders > 1 ? 's' : ''} left` : 'Orders given', s.world.orders > 0] : s.pol ? ['politics', 'The capital', s.pol.run ? `${Math.round(s.pol.run.polls)}% in polls` : Q.canRun(s) ? 'You can run' : `${Math.floor(s.pol.influence)} influence`, !!s.pol.run || Q.canRun(s)] : free && !s.bureau ? ['work', 'Deals', s.deals.length ? `${s.deals.length} running` : 'None running', false] : ['work', 'Work', L.canQuit(s) ? 'You can quit' : t.includes('job') ? 'Shift to do' : L.job(s) ? (L.weekday(s) > 4 ? 'Weekend' : 'Done today') : 'No job', t.includes('job') || L.canQuit(s)],
    s.office ? ['work', 'Deals', s.deals.length ? `${s.deals.length} running` : 'None running', false] : s.bureau ? ['crime', 'The bureau', caseLine(s), Bu.canRaid(s)] : ['crime', 'Side jobs', run.length ? 'Run to do' : ops.length ? ops.map((k) => C.OPS[s.ops[k].tier].name).join(', ') : 'Nothing yet', run.length], ['casino', 'Casino', dirty ? `${usd(Math.floor(dirty))} dirty` : `${K.maxBet(s) >= 1e6 ? `$${+(K.maxBet(s) / 1e6).toFixed(2)}M` : usd(K.maxBet(s))} limit`, dirty > 0], ['home', 'Home', s.evening ? 'Settled in' : t.length ? 'After work' : s.hours ? `${hrs(L.hoursLeft(s))} left` : 'Evening free', !s.evening && !t.length && !free],
    ['property', 'Rentals', broken ? `${broken} broken` : s.props.length ? `${s.props.length} owned` : 'None yet', broken], ['stocks', 'Stocks', s.market ? (L.stockValue(s) ? usd(Math.round(L.stockValue(s))) : 'Open') : 'Locked', false], ['firms', 'Companies', s.bizq ? 'Decision to make' : firms ? `${firms} owned` : free ? 'Buy one' : 'Food truck', free && !firms && E.level(s) > 0], ['motion', 'Motion', C.MOTION[E.level(s)].name, free && !E.level(s)]];
  if (s.saga?.ch > 1) items.splice(items.findIndex((x) => x[0] === 'motion'), 1, ['hq', s.saga.ch > 5 ? 'The Table' : 'Headquarters', Sv.hqLine(s), Sv.hqHot(s)]);
  if (!s.office) items.splice(5, 0, ['box', 'Boxing', !s.box.joined ? 'Join the gym' : X.trained(s) ? 'Trained' : s.box.trainer ? 'Trainer’s on it' : 'Train tonight', s.box.joined && X.canDrill(s) && !s.box.trainer && !t.length]);
  return items;
}
function dock() {
  if (s.jail) return `<nav class="dock nine" aria-label="Places">${jailDock(s).map(([v, n, sub, hot]) => `<button data-act="go" data-v="${v}" class="${hot ? 'hot' : ''}"><b>${n}</b><span>${sub}</span></button>`).join('')}</nav>`;
  const items = places();
  return `<nav class="dock ${s.office ? '' : 'nine'}" aria-label="Places">${items.map(([v, n, sub, hot]) => `<button data-act="go" data-v="${v}" class="${hot ? 'hot' : ''}"><b>${n}</b><span>${sub}</span></button>`).join('')}</nav>`;
}
function feed() {
  let day = 0;
  return `<section class="feed" id="feed" tabindex="0" aria-label="What happened">${s.log.slice(-120).reverse().map((l) => `${l.day !== day ? (day = l.day, `<h3>${C.DAYS[(l.day - 1) % 7]}, ${s.saga ? Sg.dateAt(l.day) : `week ${Math.floor((l.day - 1) / 7) + 1}`}</h3>`) : ''}<div><span>${esc(l.text)}</span>${amt(l.amount, l.kind)}</div>`).join('')}</section>`;
}
/** The thin bar indoors: who you are, what you have, what day it is. */
function slim() {
  return `<header class="hud slim"><button class="who" data-act="go" data-v="me" aria-label="You">${portrait(s.who, look())}</button>
   <div class="cash"><div><span>Clean</span><b class="big num">${usd(Math.floor(s.clean))}</b></div><div class="dirt"><span>Dirty</span><b class="big num">${usd(Math.floor(L.dirtyTotal(s)))}</b></div></div>
   <div class="day${Ck.on(s) ? ' dialed' : ''}">${Ck.on(s) ? dial(s) : ''}<b>${C.DAYS[L.weekday(s)]}<small>${Ck.on(s) ? `<time id="now">${Ck.clockOf(s.clock)}</time>` : s.saga ? Sg.dateAt(s.day) : `Week ${L.week(s)}`}</small></b><div class="mood" title="Mood: ${mood()}" role="img" aria-label="Mood: ${mood()}"><i style="width:${s.mood}%" class="${s.mood < C.STRESS.below ? 'low' : ''}"></i></div>${s.stress >= 1 ? `<div class="mood strain" title="Stress" role="img" aria-label="Stress: ${Math.round(s.stress)} of 100"><i style="width:${s.stress}%"></i></div>` : ''}</div></header>`;
}
/** The feed, folded down to its last line until you open it. */
function strip() {
  const l = s.log.at(-1); return `${goal()}<button class="latest" data-act="feedopen" data-v="" aria-expanded="${wide}"><span>${l ? esc(l.text) : 'Nothing has happened yet.'}</span>${wide || !l ? '' : amt(l.amount, l.kind)}<i aria-hidden="true">${wide ? '▾' : '▴'}</i></button>${wide ? feed() : ''}`;
}
function goal() {
  if (s.jail) return jailGoal(s); if (s.saga) return Sv.bar(s);
  if (R.chained(s)) return `<div class="goal"><span>Unrest <b>${Math.round(R.unrest(s) * 100)}%</b></span><i><u style="width:${R.unrest(s) * 100}%"></u></i><span><b>Revolt</b>, 100%</span></div>`;
  if (s.office) { const p = W.power(s), nx = W.nextTitle(s); return `<div class="goal"><span>World power <b>${Math.round(p * 100)}%</b></span><i><u style="width:${p * 100}%"></u></i><span><b>${nx ? nx[1] : W.titleOf(s)}</b>${nx ? `, ${Math.round(nx[0] * 100)}%` : ''}</span></div>`; }
  const n = L.netWorth(s), [m, name] = s.quit ? C.MARKS.find(([x]) => x > n) || C.MARKS.at(-1) : [C.FREEDOM.cash, 'Quit for good'], have = s.quit ? n : s.clean;
  return `<div class="goal"><span>${s.quit ? `Worth <b>${usd(Math.round(n))}</b>` : 'Clean cash'}</span><i><u style="width:${Math.max(0, Math.min(100, have / m * 100))}%"></u></i><span><b>${name}</b>, ${usd(m)}</span></div>`;
}
/** The next thing the day asks of you. A day ends in bed and nowhere else. */
function primary() {
  if (s.jail) return jailPrimary(s);
  const t = L.tasks(s);
  if (t.length && Ab.abroad(s)) return btn('enter', 'terminal', 'Fly home for work', false, 'main');
  if (t.length) return btn('start', t[0], t[0] === 'job' ? `Start today's shift` : `Start the ${taskName(t[0])}`, false, 'main');
  if (L.billsNight(s)) return btn('go', 'bills', `Settle the bills, ${usd(Math.ceil(L.billsTotal(s)))}`, false, 'main red');
  if (!Ck.canBed(s)) return btn('sit', '', 'Sit for an hour', false, 'pale');
  return btn('sleep', '', s.office ? 'Next day' : 'Go to sleep', false, 'main');
}

const P = {
  bunker: () => Bk.bunker(s, sel),
  me: () => you(s, look()), people: () => people(s, sel), property: () => rentals(s, sel), stocks: () => stocks(s, sel, look()), family: () => family(s, sel, look()),
  chapter: () => Sv.chapter(s, sel), hq: () => Sv.hq(s, sel), box() { return gym(s); }, ...Object.fromEntries(Object.entries(JP).map(([k, f]) => [k, () => f(s, sel)])),
  politics() { return R.ordered(s) ? V.order(s, sel) : s.office ? [...V.warRoom(s, sel), primary()] : V.capital(s, sel, portrait(s.who, look())); },
  work() {
    const j = L.job(s), t = L.tasks(s).includes('job');
    const quit = `<p class="lock">${L.canQuit(s) ? '<b>You have the money. No boss, no more shifts or runs, and the market opens.</b>' : `<b>Freedom costs ${usd(C.FREEDOM.cash)} clean.</b> Reach it and you never play another shift.`}</p>`;
    if (s.quit && !s.bureau) return ['Deals', `<div class="detail"><h3>${s.deals.length ? 'Your money is out working' : 'No deals running'}</h3><p>Some Mondays an offer arrives for a tenth of your cash. Each one settles a week later: most pay, some vanish.</p>${s.pol ? '' : `<p class="lock"><b>Politics opens at ${usd(C.POLITICS.worth)}, with the Motion of a ${C.MOTION[C.POLITICS.level].name.toLowerCase()}.</b></p>`}</div><div class="list">${s.deals.map((d) => `<div><span>${cap(d.name)}, settles in ${d.due - s.day} days</span><b>${usd(d.stake)}</b></div>`).join('')}</div><div class="marks">${C.MARKS.map(([m, n], i) => `<span class="${i < s.mark ? 'got' : ''}">${n}</span>`).join('')}</div>`];
    if (!j) return ['Work', `<div class="split"><div class="pic">${figure(s.who, look())}</div><div class="say"><h3>Nobody is hiring.</h3><p>Side jobs and the casino are how you eat, until something turns up.</p>${quit}</div></div>`, huntBtn(s) + btn('askquit', '', 'Go free', !L.canQuit(s), 'main')];
    const g = about(L.gameFor(s, 'job'));
    if (s.bureau) { const r = Bu.rank(s), nx = Bu.nextRank(s), left = J.teamLeft(s); return [j.place, `<div class="split gym"><div class="pic">${figure(s.who, look({ job: j }))}</div><div class="say"><h3>${Bu.RANKS[r][0]}</h3><p>${usd(r2(J.wageOf(s) / 5))} a day before tax, paid Fridays.</p><p><b>Today:</b> ${t ? g.title.toLowerCase() : L.weekday(s) > 4 ? 'day off' : 'done'}.</p><p><b>This week:</b> ${usd(s.earned)} earned.</p></div></div>
      <div class="detail"><h3>${nx ? `Next: ${nx.name.toLowerCase()}` : 'The whole building is yours'}</h3>${nx ? `<div class="mood"><i style="width:${Math.min(100, s.bureau.xp / nx.need * 100)}%"></i></div><p>${nx.gives}</p>` : ''}<p class="soft">Cases count most, then missions, then good shifts.</p></div><div class="tiles two">${[['case', 'The case', caseLine(s)], ['ops', 'Missions', s.bureau.jobbed === s.day ? 'Done tonight' : 'After work'], ['force', 'Task force', `${usd(Math.floor(s.bureau.budget))} budget`], ['badge', 'Your badge', 'Gear and rank']].map(([k, n, x]) => `<button data-act="fedtab" data-v="${k}"><b>${n}</b><span>${x}</span></button>`).join('')}</div>`, `${btn('start', 'job', 'Start the shift', !t, 'main')}${Bu.COVER[r] ? btn('team', '', `Have it covered<small>${left} left this week</small>`, !t || !left, 'pale') : ''}`]; }
    return [j.place, `<div class="split gym"><div class="pic">${figure(s.who, look({ job: j }))}</div><div class="say"><h3>${j.title}</h3><p>${usd(r2(J.wageOf(s) / J.shiftsAWeek(s)))} a day before tax, paid Fridays.</p>
      <p><b>Today:</b> ${t ? g.title.toLowerCase() : L.weekday(s) > 4 || (s.career.track === 'own' && L.weekday(s) === 2) ? 'day off' : 'done'}.</p><p><b>This week:</b> ${usd(s.earned)} earned.</p></div></div>${ladder(s)}${quit}`, `${btn('start', 'job', 'Start the shift', !t, 'main')}${btn('askquit', '', 'Quit for good', !L.canQuit(s), L.canQuit(s) ? 'gold' : 'pale')}`];
  },
  crime() {
    if (s.bureau) return bureau(s, sel);
    if (s.bunk && ['up', 'fort'].includes(sel.side)) sel.side = 'jobs'; const need = (k) => (s.bunk && !Bn.has(s, k) ? btn('dig', k, `Build a ${Bn.ROOMS[k].name.toLowerCase()} first`, false, 'main') : '');
    const o = C.OPS[sel.op], cur = s.ops[o.slot], on = cur?.tier === sel.op, todo = on && L.tasks(s).includes(o.slot), held = L.atRisk(s, o.slot);
    const tabs = `<div class="tabs2 eight ${s.bunk ? 'n61' : ''}">${[['jobs', 'Drugs', 'Products'], ['scores', 'Scores', 'One night'], ['up', 'Upgrades', `${s.trade.size + s.trade.grade + s.trade.auto + s.trade.run} of 15`], ['rackets', 'Rackets', `${Rk.running(s).length} of ${Rk.slots(s)}`], ['heist', 'Heist', s.heist ? `${Math.round(He.ready(s) / .75 * 100)}% ready` : 'The big one'], ['men', 'Crew', `${s.men.length} of ${Sc.manRoom(s)}`], ['fort', 'Compound', 'Defence'], ['turf', 'Turf', `${s.turf.own.length} of 5`]].filter(([k]) => !s.bunk || !['up', 'fort'].includes(k)).map(([k, n, sub]) => `<button data-act="pick" data-v="side:${k}" aria-pressed="${sel.side === k}">${n}<small>${sub}</small></button>`).join('')}</div>`;
    if (sel.side !== 'jobs') { const [body, foot] = sel.side === 'scores' ? scores(s, sel) : sel.side === 'men' ? crewmen(s, sel) : sel.side === 'up' ? upgrades(s, sel, look()) : sel.side === 'fort' ? defences(s, sel, look()) : sel.side === 'heist' ? heist(s, sel) : sel.side === 'rackets' ? rackets(s, sel) : turf(s, sel); return ['Side jobs', tabs + body, sel.side === 'heist' && !s.heist && need('plan') || sel.side === 'rackets' && !s.rackets[sel.racket || 'chop'] && need(Bn.roomFor(Rk.RACKETS[sel.racket] ? sel.racket : 'chop')) || foot]; }
    const drug = o.slot === 'drug', fine = Math.round(o.fine * (drug ? 1 + s.trade.size : 1)), safe = B.shielded(s), own = s.quit ? 'Your people do all of it.' : Sk.stocked(s) ? (s.trade.auto ? 'It gets made without you.' : 'You make it yourself, every day.') : safe && (!drug || s.trade.auto) ? (drug ? 'It runs without you.' : 'Runners make the drops. The rest is on you.') : safe ? 'Runners make the drops. Packing is on you.' : drug && s.trade.auto ? 'The packing is handled. The drops are on you.' : 'You do the work yourself, every day.';
    return ['Side jobs', `${tabs}<div class="tiles">${Object.entries(C.OPS).map(([k, x]) => `<button data-act="pick" data-v="op:${k}" aria-pressed="${k === sel.op}"><b>${x.name}</b><span>${s.ops[x.slot]?.tier === k ? 'Running' : s.lines.includes(k) ? 'Second line' : usd(x.cost)}</span></button>`).join('')}</div>
      <div class="detail"><h3>${o.name}</h3><p>Up to ${usd(Math.round(B.topDay(s, o.slot, sel.op) * (Sk.stocked(s) ? 1 : 1 - B.cut(s))))} ${Sk.stocked(s) ? 'of stock' : 'dirty'} a day${B.cut(s) && !Sk.stocked(s) ? ', after your runners’ cut' : ''}. ${own} ${Sk.stocked(s) ? 'It piles up here until you sell it, and bigger loads pay better.' : 'Paid out on Monday.'}</p>${on && Sk.stocked(s) ? `<p><b>On the shelf: ${usd(Math.floor(Sk.pile(s, o.slot)))}</b>, about ${Math.floor(Sk.daysOf(s, o.slot))} days’ worth.</p><div class="mood"><i style="width:${Math.min(100, Sk.daysOf(s, o.slot) / 14 * 100)}%"></i></div>` : ''}
      <p>${pc(on ? L.bustChance(s, o.slot) : (o.bust + B.extraRisk(s, o.slot)) * B.cover(s))} chance of a bust each Monday${on && s.heat[o.slot] ? ', raised by sloppy runs' : ''}${on && Sk.stocked(s) ? '. A full shelf brings them sooner' : ''}. A bust takes ${on ? `${held ? `the ${usd(Math.floor(held))} ${Sk.stocked(s) ? 'on the shelf or not yet washed' : 'you are owed or have not washed'}` : 'whatever you have not washed'}` : 'whatever you have not washed'}${safe ? '. A runner takes the fall, and stays quiet if you pay the lawyer.' : `, adds a ${usd(fine)} fine, costs a lot of stress, goes on your record, and strips your upgrades.`}</p>${cur && !on ? `<p>${s.lines.includes(sel.op) ? `Sold beside ${C.OPS[cur.tier].name.toLowerCase()}, at ${pc(Rk.LINE.share)} of its usual pay.` : drug && Rk.canLine(s, sel.op) ? `Run it beside ${C.OPS[cur.tier].name.toLowerCase()} for ${pc(Rk.LINE.share)} of its usual pay, or switch to it.` : `Replaces ${C.OPS[cur.tier].name}. Your upgrades carry over.${drug && Rk.lineRoom(s) <= s.lines.length ? ' More Quantity makes room for a second line.' : ''}`}</p>` : ''}</div>`,
      !on && need(drug ? 'lab' : 'arms') || (on ? `${s.quit ? '' : btn('start', o.slot, todo ? (Sk.stocked(s) ? 'Make today’s batch' : 'Make the run') : B.hands(s, o.slot) !== null && !s.done[o.slot] ? 'Handled today' : 'Done today', !todo, 'main')}${Sk.stocked(s) ? btn('sellstock', o.slot, 'Sell', Sk.pile(s, o.slot) < 1, 'gold') : ''}${btn('abandon', o.slot, 'Walk away', false, 'pale')}` : s.lines.includes(sel.op) ? btn('dropline', sel.op, 'Drop this line', false, 'pale') : (drug && Rk.canLine(s, sel.op) ? btn('addline', sel.op, `Add for ${usd(o.cost)}`, s.clean < o.cost, 'main') : '') + btn('op', sel.op, `${cur ? 'Switch' : 'Set up'} for ${usd(o.cost)}`, s.clean < o.cost, 'main'))];
  },
  home() {
    const t = L.tasks(s).length;
    const p = s.partner, why = D.strains(s).map((x) => x[0]), fig = (w, o, k = 100) => `<span style="height:${k}%">${figure(w, o)}</span>`;
    return ['Home', `<div class="pic room d${s.home}"><i class="win ${sky()}"></i>${s.kid ? fig(s.kid.look, { mood: 70, child: true }, 56) : ''}${p ? fig(p.look, { mood: 40 + p.bond / 2 }) : ''}${fig(s.who, look())}${s.pet ? `<svg class="pet" viewBox="-36 -46 70 50">${pet(s.pet)}</svg>` : ''}</div>
      <div class="meters"><div><b>${mood()}</b><div class="mood"><i style="width:${s.mood}%" class="${s.mood < C.STRESS.below ? 'low' : ''}"></i></div></div><div><b>Stress ${Math.round(s.stress)}%</b><div class="mood strain"><i style="width:${s.stress}%"></i></div></div></div>
      <div class="kins">${p || s.kid ? `<button class="kin" data-act="go" data-v="family">${p ? `<span class="face-sm">${portrait(p.look, { mood: 40 + p.bond / 2 })}</span><span><b>${p.name}</b><span class="mood"><i style="width:${p.bond}%" class="${p.bond < C.FAMILY.warn ? 'low' : ''}"></i></span></span>` : `<span><b>Family</b></span>`}</button>` : ''}<button class="kin" data-act="go" data-v="page"><span class="face-sm">${portrait(s.who, look())}</span><span><b>${G.posted(s) ? 'Your page' : 'Post today'}</b><small>${count(s.page.followers)}</small></span></button><button class="kin" data-act="go" data-v="people"><span><b>People</b><small>Call someone</small></span></button></div>
      ${!hasRoom(s) && s.stuff.length ? `<div class="kept">${Object.entries(Gd.shown(s)).flatMap(([k, x]) => (k === 'shelf' ? x : [x])).map((x) => (Gd.GOODS[x.k]?.drink ? `<button data-act="object" data-v="bottle" aria-label="Open the ${Gd.GOODS[x.k].name.toLowerCase()}">${goodPic(x.k)}</button>` : goodPic(x.k, Gd.infoOf(x.k).icon))).join('')}</div>` : ''}<p>${why.length ? `<b class="red-t">Wearing you down: ${why.join(', ').toLowerCase()}.</b>` : s.mood < C.STRESS.below ? '<b class="red-t">Mood this low builds stress, and stress kills.</b>' : s.stress >= 20 ? 'Stress fades while your mood is above 50. An evening well spent takes it down faster.' : 'Evenings are yours. Spend them well and the days go better.'}</p>
      <button class="tonight" data-act="go" data-v="evening" ${t ? 'disabled' : ''}><b>${t ? 'Finish work first' : s.evening ? 'That was your evening' : 'Spend the evening'}</b><span>${t ? 'Your evening starts after that.' : s.did.length ? `Tonight: ${s.did.map((k) => C.EVENINGS[k].name.toLowerCase()).join(', ')}.` : ''} ${t || s.evening ? '' : `${hrs(L.hoursLeft(s))} free.`}</span></button>`, `${btn('go', 'move', 'Move house', false, 'main')}${s.saga?.ch > 1 ? btn('go', 'motion', 'Motion', false, 'pale') : ''}${btn('restyle', '', 'New look', false, 'pale')}${btn('asknew', '', 'New life', false, 'pale')}`];
  },
  move() {
    const i = +sel.home, h = C.HOMES[i], cost = h.down - C.HOMES[s.home].down, here = i === s.home;
    return ['Move house', `<div class="tiles five">${C.HOMES.map((x, k) => `<button data-act="pick" data-v="home:${k}" aria-pressed="${k === i}"><b>${x.area}</b><span>${k === s.home ? 'Home' : x.down ? usd(x.down) : 'Rent only'}</span></button>`).join('')}</div>
      <div class="split"><div class="pic">${homeArt(i)}</div><div class="say"><h3>${h.name}</h3><p>${h.line}</p><p><b>${h.casino}</b> takes ${usd(h.max)} a round${E.perks(s).limit > 1 ? `, ${usd(h.max * E.perks(s).limit * (Q.law(s, 'gaming') ? 5 : 1))} with your Motion` : ''}.</p><p>+${h.motion} Motion${h.mood ? `, +${h.mood} mood a day` : ''}. ${h.extra ? `Bills go up ${usd(h.extra)} a week.` : 'The cheapest bills there are.'}</p>${h.down ? `<p>Your ${usd(h.down)} comes back when you move on.</p>` : ''}</div></div>`, btn('move', i, here ? 'You live here' : cost > 0 ? `Move in for ${usd(cost)}` : `Move down, get ${usd(-cost)} back`, here || cost > s.clean, 'main')];
  },
  biz: () => company(s, sel),
  firms() {
    const id = sel.firm, f = C.FIRMS[id], n = E.firmCount(s, id), lvl = E.level(s), room = E.creditRoom(s), cost = E.priceOf(s, f), inc = E.firmNet(s);
    return ['Companies', `<div class="tiles firms">${Object.entries(C.FIRMS).map(([k, x]) => `<button data-act="pick" data-v="firm:${k}" aria-pressed="${k === id}" class="${x.level > lvl || !E.canOwn(s, k) ? 'shut' : ''}"><b>${x.name}</b><span>${E.firmCount(s, k) ? `${E.firmCount(s, k)} of ${E.roomFor(s, k)}` : !E.canOwn(s, k) ? 'Locked' : x.level > lvl ? C.MOTION[x.level].name : usd(E.priceOf(s, x))}</span></button>`).join('')}</div>
      <div class="detail"><h3>${f.name}</h3><p>${f.line} ${n ? `${n > 1 ? `Your ${n} make` : 'Yours makes'} about <b>${usd(Math.round(Z.forecast(s, id).profit))}</b> a week before tax.` : `The first makes about ${usd(f.weekly * (Q.law(s, 'boom') ? 1.4 : 1))} a week before tax. How far it grows is up to you.`}</p>${s.bizq && s.bizq.id !== id ? `<p class="soft">${C.FIRMS[s.bizq.id].name} needs a decision this week.</p>` : ''}${!s.quit ? `<p class="lock"><b>${f.early ? (n ? 'One truck is all you can run around a job. The rest open when you quit.' : 'The one business you can run around a job. The rest open when you quit.') : `Opens when you quit, at ${usd(C.FREEDOM.cash)} clean.`}</b></p>` : f.level > lvl ? `<p class="lock"><b>Needs the Motion of a ${C.MOTION[f.level].name.toLowerCase()}: ${C.MOTION[f.level].need}. You have ${E.motion(s)}.</b></p>` : ''}
      ${inc ? `<div class="own"><p>All of them bring in about <b>${usd(Math.round(inc))}</b> a week after tax. ${s.credit ? `You owe ${usd(s.credit)} at ${pc(L.loanRate(s))} a week.` : `Credit costs ${pc(L.loanRate(s))} a week.`}</p><div class="acts">${btn('credit', '', room ? `Borrow ${usd(room)}` : 'Fully borrowed', !room, 'pale')}${btn('uncredit', '', `Repay ${usd(Math.min(s.credit, Math.floor(s.clean)))}`, !s.credit || s.clean < 1, 'pale')}</div></div>` : ''}</div>`, (s.pol && !n ? btn('go', 'work', 'Deals', false, 'pale') : '') + (n ? btn('bizopen', id, s.bizq?.id === id ? 'Run it, needs you' : 'Run it', false, 'main') : '') + btn('firm', id, n && n >= E.roomFor(s, id) ? (s.quit ? 'You own them all' : 'One for now') : `Buy for ${usd(cost)}`, !E.canOwn(s, id) || f.level > lvl || n >= E.roomFor(s, id) || s.clean < cost, n ? 'pale' : 'main')];
  },
  motion() {
    const lvl = E.level(s), p = C.MOTION[lvl], nx = C.MOTION[lvl + 1], m = E.motion(s), ids = Object.keys(C.THINGS), pages = Math.ceil(ids.length / 6), id = sel.thing, x = C.THINGS[id], own = s.things.includes(id), cost = E.priceOf(s, x);
    return ['Motion', `<div class="rank"><div class="face-lg">${portrait(s.who, look())}</div><div><h3>${p.name}</h3><div class="mood"><i style="width:${nx ? Math.min(100, (m - p.need) / (nx.need - p.need) * 100) : 100}%"></i></div><p>${m} Motion${s.buzz ? `, ${pc(s.buzz)} of it buzz` : ''}. ${nx ? `${nx.name} at ${nx.need}.` : 'Nobody is above you.'}</p></div></div>
      <table><tr><th></th><th>Now</th>${nx ? `<th>${nx.name}</th>` : ''}</tr>${[['Loan interest', (q) => `${pc(q.loan * (Q.law(s, 'credit') ? .5 : 1))} a week`], ['Casino limit', (q) => usd(Sg.homeOf(s).max * q.limit * (Q.law(s, 'gaming') ? 5 : 1))], ['Discount', (q) => (q.discount ? pc(q.discount) : 'None')]].map(([n, f]) => `<tr><th>${n}</th><td>${f(p)}</td>${nx ? `<td class="up">${f(nx)}</td>` : ''}</tr>`).join('')}</table>
      <div class="tiles things">${ids.slice(sel.page * 6, sel.page * 6 + 6).map((k) => `<button data-act="pick" data-v="thing:${k}" aria-pressed="${k === id}"><b>${C.THINGS[k].name}</b><span>${s.things.includes(k) ? 'Yours' : `${usd(E.priceOf(s, C.THINGS[k]))}, +${C.THINGS[k].motion}`}</span></button>`).join('')}</div>
      <div class="pager">${btn('page', -1, 'Cheaper', !sel.page, 'pale')}<p>${x.line} ${own ? 'It is yours.' : ''}</p>${btn('page', 1, 'Dearer', sel.page >= pages - 1, 'pale')}</div>`, own ? btn('asksellthing', id, `Sell for ${usd(x.cost * C.RESALE.thing)}`, false, 'pale') : btn('thing', id, `Buy for ${usd(cost)}, +${x.motion} Motion`, s.clean < cost, 'main')];
  },
  /** What a shop sells for your home. */
  shop() {
    const key = Vn.venueKey(at), list = Vn.goodsAt(key), id = list.includes(sel.good) ? sel.good : list[0], g = Gd.GOODS[id], have = Gd.own(s, id), n = s.stuff.filter((x) => x.k === id).length, stop = (have && !g.days && !g.drink) || n >= 3;
    const does = g.days ? `Lasts about ${g.days} days.` : g.drink ? `Take it home and open it.${n ? ` You have ${n}.` : ''}` : g.film ? `A little mood every night, and +${g.film} when you watch a film.` : 'A little mood every night.';
    return [Vn.VENUES[key].name, `<div class="tiles goods">${list.map((k) => `<button data-act="pick" data-v="good:${k}" aria-pressed="${k === id}">${goodPic(k)}<b>${Gd.GOODS[k].name}</b><span>${Gd.own(s, k) && !Gd.GOODS[k].drink ? 'At home' : usd(Gd.GOODS[k].cost)}</span></button>`).join('')}</div><div class="detail"><h3>${g.name}</h3><p>${g.line}</p><p class="soft">${does}</p></div>`, btn('buygood', id, stop ? 'You have one' : `Buy for ${usd(g.cost)}`, stop || s.clean < g.cost, 'main') + (g.days && s.partner ? btn('give', id, `Take them to ${esc(s.partner.name)}`, s.clean < g.cost, 'pale') : '')];
  },
  /** The pawnbroker's shelf. */
  curio() {
    const list = Gd.shelf(s), x = list[Math.min(sel.curio, list.length - 1)], room = Gd.TRADE_IN.room - Gd.curios(s).length, wk = Gd.trend(s, x.k);
    return ['The shelf', `<div class="tiles goods">${list.map((q) => `<button data-act="pick" data-v="curio:${q.i}" aria-pressed="${q === x}" ${q.gone ? 'disabled' : ''}>${goodPic(q.k, q.icon)}<b>${q.name}</b><span>${q.gone ? 'Sold' : usd(q.ask)}</span></button>`).join('')}</div>
      <div class="detail"><h3>${x.name}</h3><p>${x.gone ? 'You already took that one home.' : x.seen ? x.seen.text : 'He wants ' + usd(x.ask) + '. He does not say what it is worth, and he watches your face.'}</p>${!x.rare && !x.gone && Math.abs(wk) > .04 ? `<p class="soft">These are going for ${wk > 0 ? 'more' : 'less'} than last week.</p>` : ''}<p class="soft">Prices move every week. The shelf changes every three days. You have room for ${room}.</p></div>`, btn('takecurio', x.i, `Buy for ${usd(x.ask)}`, x.gone || room < 1 || s.clean < x.ask, 'main') + btn('peer', x.i, x.seen ? 'You had your look' : 'Look closer', x.gone || !!x.seen, 'pale')];
  },
  pawn() {
    const b = Sh.bargain(s), p = s.pawn, things = s.things.filter((k) => C.THINGS[k]).slice(-3), mine = s.stuff.filter((x) => Gd.offerFor(s, x)).slice(-9), ids = [...mine.map((x) => 'i' + x.id), ...things], id = ids.includes(sel.pawn) ? sel.pawn : ids[0], t = C.THINGS[id], x = mine.find((q) => 'i' + q.id === id), offer = x && Gd.offerFor(s, x), up = x && offer - x.paid, wk = x && Gd.CURIOS[x.k] ? Gd.trend(s, x.k) : 0;
    const tell = x ? (x.day === s.day ? 'You only bought it today. Come back tomorrow, when he has forgotten your face.' : `He offers <b>${usd(offer)}</b>. ${x.paid ? `You paid ${usd(x.paid)}, so that is ${up >= 0 ? `<b class="green-t">${usd(up)} up</b>` : `<b class="red-t">${usd(-up)} down</b>`}.` : ''}${Math.abs(wk) > .04 ? ` The price ${wk > 0 ? 'rose' : 'fell'} this week.` : ''}`) : t ? `Pawn it for ${usd(Sh.lendOn(id))} and you have ${C.PAWN.days} days to buy it back for ${usd(Sh.oweOn(id))}. Selling pays more, and is for good.` : '';
    return ['The pawn shop', `${b ? `<div class="detail"><h3>In the window: ${C.THINGS[b.id].name.toLowerCase()}</h3><p>${usd(b.cost)} instead of ${usd(C.THINGS[b.id].cost)}, +${C.THINGS[b.id].motion} Motion. Gone on Monday.</p><div class="acts">${btn('bargain', '', `Buy it for ${usd(b.cost)}`, s.clean < b.cost, 'main')}</div></div>` : ''}
      ${p ? `<div class="own"><p>He is holding your ${C.THINGS[p.id].name.toLowerCase()} for ${Math.max(0, p.due - s.day)} more days.</p><div class="acts">${btn('redeem', '', `Buy it back for ${usd(p.owe)}`, s.clean < p.owe, 'main')}</div></div>` : ''}
      ${ids.length ? `<div class="tiles goods">${[...mine.map((q) => `<button data-act="pick" data-v="pawn:i${q.id}" aria-pressed="${'i' + q.id === id}">${goodPic(q.k, Gd.infoOf(q.k).icon)}<b>${q.rare && !q.known ? Gd.infoOf(q.k).plain : Gd.infoOf(q.k).name}</b><span>${usd(Gd.offerFor(s, q))}</span></button>`), ...things.map((k) => `<button data-act="pick" data-v="pawn:${k}" aria-pressed="${k === id}"><b>${C.THINGS[k].name}</b><span>+${C.THINGS[k].motion} Motion</span></button>`)].join('')}</div><p class="soft">${tell}</p>` : '<p class="soft">You own nothing he would want. Start with something off his own shelf.</p>'}`,
      (x ? btn('sellstuff', x.id, `Sell for ${usd(offer)}`, x.day === s.day, 'main') : t ? btn('pledge', id, `Pawn for ${usd(Sh.lendOn(id))}`, !!p, 'main') + btn('asksellthing', id, `Sell for ${usd(t.cost * C.RESALE.thing)}`, false, 'pale') : '') + btn('open', 'curio', 'His shelf', false, 'pale')];
  },
  media() {
    const d = G.nextDeal(s), now = G.sponsor(s), [a, b] = Sh.pushGain(s).map((x) => x.toLocaleString('en-US')), done = Sh.pushed(s);
    return ['The media agency', `<div class="prof"><div class="face-lg">${portrait(s.who, look())}</div><div><h3>@${esc(handle())}</h3><p><b>${count(s.page.followers)}</b></p><p>${now ? `<b>${now.brand}</b> pays you ${usd(now.weekly)} a week.` : 'No sponsor yet.'} ${d ? `Next: ${d.brand}, at ${d.at.toLocaleString('en-US')} followers, for ${usd(d.bonus)} and then ${usd(d.weekly)} a week.` : ''}</p></div></div>
      <div class="detail"><h3>A paid campaign</h3><p>Posters, a photographer and a man who knows a man. ${a} to ${b} new followers, no risk, and it does not use up today’s post. Once a week.</p></div>`, btn('push1', '', done ? 'Running this week' : `Pay ${usd(Sh.pushCost(s))}`, done || s.clean < Sh.pushCost(s), 'main') + btn('go', 'page', G.posted(s) ? 'Your page' : 'Post something', false, 'pale')];
  },
  evening() {
    const tab = ['out', 'weekly'].includes(sel.eve) ? sel.eve : 'home', wk = tab === 'weekly', left = L.hoursLeft(s), k0 = (e) => e !== C.EVENINGS.date, rate = ([, e]) => (e.weekly ? 'weekly' : e.away ? 'out' : 'home') === tab && (!e.pet || s.pet) && (!e.partner || s.partner) && k0(e) && (!e.kid || s.kid) && s.home >= (e.home || 0), fresh = Object.entries(C.EVENINGS).filter(([k, e]) => e.weekly && s.home >= (e.home || 0) && s.weekly[k] !== L.week(s)).length;
    const cell = ([k, e]) => { const c = L.eveningCost(s, e), used = wk ? s.weekly[k] === L.week(s) : s.did.includes(k), off = used || s.evening || e.hours > left || s.clean < c || (e.weekend && L.weekday(s) < 5);
      return `<button data-act="evening" data-v="${k}" class="${used ? 'used' : ''}" ${off ? 'disabled' : ''}><b>${e.pet ? `Play with the ${s.pet}` : e.name}</b><small>${used ? (wk ? 'Done this week' : 'Done tonight') : e.weekend && L.weekday(s) < 5 ? 'Weekends only' : `${e.hours ? hrs(e.hours) : 'Rest of night'}${c ? `, ${usd(c)}` : ''}`}</small><small><i class="up">+${e.mood} mood</i> <i class="dn">-${e.stress} stress</i></small></button>`; };
    return ['Evening', `<div class="meters"><div><b>${mood()}</b><div class="mood"><i style="width:${s.mood}%" class="${s.mood < C.STRESS.below ? 'low' : ''}"></i></div></div><div><b>Stress ${Math.round(s.stress)}%</b><div class="mood strain"><i style="width:${s.stress}%"></i></div></div></div>
      <div class="hours"><b>${s.evening ? 'Time for bed' : `${hrs(left)} left tonight`}</b><span aria-hidden="true">${Array.from({ length: L.hoursMax(s) }, (_, i) => `<i class="${i < s.hours ? 'gone' : ''}"></i>`).join('')}</span></div>
      <div class="tabs2"><button data-act="pick" data-v="eve:home" aria-pressed="${tab === 'home'}">At home<small>Every night</small></button><button data-act="pick" data-v="eve:out" aria-pressed="${tab === 'out'}">Go out<small>Every night</small></button><button data-act="pick" data-v="eve:weekly" aria-pressed="${wk}">Once a week<small>${fresh} left</small></button></div>
      <div class="eve">${Object.entries(C.EVENINGS).filter(rate).map(cell).join('')}${tab !== 'out' ? '' : `<button data-act="seen" data-v="" ${s.hours || s.clean < E.seenCost(s) ? 'disabled' : ''}><b>Be seen</b><small>${hrs(3)}, ${usd(E.seenCost(s))}</small><small><i class="up">+8 mood</i> +Motion</small></button>${s.partner ? `<button data-act="dates" data-v=""><b>Date night</b><small>Pick where to go</small><small><i class="up">+mood, +love</i></small></button>` : ''}${s.office ? '' : `<button data-act="go" data-v="box"><b>Box training</b><small>${X.trained(s) ? 'Done tonight' : hrs(1)}</small><small><i class="up">+3 mood</i> <i class="dn">-3 stress</i></small></button>`}`}</div>`, primary()];
  },
  page() {
    const span = (k) => G.reach(s, k).map((x) => x.toLocaleString('en-US')).join(' to '), g = s.page, d = G.nextDeal(s), now = G.sponsor(s), ops = G.running(s).map((k) => C.OPS[s.ops[k].tier]), prev = now?.at || 0, off = G.posted(s), fine = Math.max(0, ...ops.map((o) => o.fine));
    return ['Your page', `<div class="prof"><div class="face-lg">${portrait(s.who, look())}</div><div><h3>@${esc(handle())}</h3><p><b>${count(g.followers)}</b></p><div class="mood"><i style="width:${d ? Math.min(100, (g.followers - prev) / (d.at - prev) * 100) : 100}%"></i></div>
      <p>${d ? `At ${d.at.toLocaleString('en-US')}: ${usd(d.bonus)}, then ${usd(d.weekly)} a week, from ${d.brand}.` : 'Every sponsor there is has signed you.'}</p>${now ? `<p class="good-t"><b>${now.brand} pays you ${usd(now.weekly)} a week.</b></p>` : ''}</div></div>
      <div class="posts">${off ? '<p><b>Posted today. Come back tomorrow.</b></p>' : ''}<button data-act="post" data-v="safe" ${off ? 'disabled' : ''}><b>Safe post</b><span>${span('safe')} new followers. No risk.</span></button>
      <button class="red" data-act="post" data-v="risky" ${off || !ops.length ? 'disabled' : ''}><b>Risky post</b><span>${ops.length ? `Show off the ${ops.map((o) => o.name.toLowerCase()).join(' and ')} money. ${span('risky')} followers, and a 10% chance to go viral.` : 'Needs a crime running.'}</span></button>
      ${ops.length ? `<p>If it goes viral, it is a coin flip: ${span('boom')} followers, or a bust. A bust shuts ${ops.length > 1 ? 'one operation' : 'the operation'} down until you pay to set it up again, takes its cash, and adds a fine of up to ${usd(fine)} to your bills two weeks running.${B.shielded(s) ? ' <b>Runners cannot cover for a post: this one goes on your record.</b>' : ''}</p>` : ''}</div>
      <div class="wall">${g.posts.length ? g.posts.map((x) => `<article><span class="face-sm">${portrait(s.who, look())}</span><div><p>${esc(x.text)}</p><small>${s.day - x.day ? `${s.day - x.day}d ago` : 'Today'}, ${x.likes.toLocaleString('en-US')} likes${x.busted ? ', <b class="red-t">busted</b>' : `, +${x.gain.toLocaleString('en-US')}${x.viral ? ', <b class="good-t">viral</b>' : ''}`}</small></div></article>`).join('') : '<p class="soft">Nothing posted yet.</p>'}</div>`];
  },
  bills() {
    const due = L.billsTotal(s), night = L.billsNight(s), list = L.bills(s);
    const k = s.shark, owe = k ? `<div class="own"><p><b class="red-t">You owe a loan shark ${usd(k.owe)}, due in ${k.due - s.day} days.</b> If it is not there that Monday, he comes for you.</p></div>` : '', payK = k ? btn('shark', '', s.clean < k.owe ? `Pay him ${usd(Math.floor(s.clean))}` : `Pay him off, ${usd(k.owe)}`, s.clean < 1, 'red') : '';
    if (!due) return ['Bills', `<div class="detail"><h3>${s.office ? 'The state pays' : 'All paid this week'}</h3><p>${s.office ? 'Nobody sends a bill to the president.' : 'The next lot is due on Sunday.'}</p></div>${owe}`, payK];
    return ['Bills', `<div class="list">${list.map((b) => `<div><span>${b.name}</span><b>${usd(b.amount)}</b></div>`).join('')}<div class="sum"><span>Due Sunday night</span><b>${usd(due)}</b></div></div>
      <p class="after">${s.clean >= due ? `You would keep ${usd(r2(s.clean - due))}.` : `You are ${usd(r2(due - s.clean))} short${s.earned ? `, with ${usd(s.earned)} before tax coming on Friday` : ''}.`} ${s.strikes ? `<b class="red-t">You have ${s.strikes} notice${s.strikes > 1 ? 's' : ''}. Three in a row and everything you own is sold.</b>` : ''}</p>${owe}`,
      `${payK}${btn('pay', '', `Pay ${usd(due)}`, s.clean < due, 'main')}${night && s.clean < due ? btn('part', '', s.strikes >= 2 ? 'Let them sell it all' : `Pay ${usd(s.clean)} and take a notice`, false, 'red') : ''}`];
  },
};
/** The button that is always there: the phone on the paper page, a menu everywhere else. */
const pocket = () => { const q = PAPER ? unread(s) : 0; return PAPER ? `<button class="pale menu pocket" data-act="phone" data-v="" aria-label="Phone${q ? `, ${q} new` : ''}">${phoneIcon}<span>Phone</span>${q ? `<i>${q}</i>` : ''}</button>` : '<button class="pale menu" data-act="menu" data-v="">Menu</button>'; };
function draw() { rig.on = !!s?.admin?.ace;
  if (s.casino.inside) app.innerHTML = T.floor(s);
  else if (panel) { const [title, body, foot = ''] = P[panel](); app.innerHTML = `${panel === 'bunker' ? slim() : hud()}<main class="panel"><header>${btn('back', '', panel === 'bunker' ? 'Go up' : 'Back', false, 'pale')}<h2>${title}</h2>${PAPER && !s.jail ? pocket() : ''}</header><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</main>`; if (panel === 'bunker') Bk.mounted(app, s, sel, { who: s.who, o: look() }); }
  else if (indoors() || inside2()) { app.innerHTML = `${slim()}<div class="scene apt"></div><div class="low apt-low">${strip()}<div class="go">${primary()}${pocket()}</div></div>`; paint(); }
  else if (inTown()) { app.innerHTML = `${slim()}<div class="scene apt city"></div><div class="low apt-low">${strip()}<div class="go">${primary()}${pocket()}</div></div>`; paint(); doorway(); frameTown(); }
  else { app.innerHTML = `${hud()}<div class="scene"></div><div class="low">${dock()}<div class="news">${goal()}${feed()}</div><div class="go">${primary()}${PAPER && !s.jail ? pocket() : ''}</div></div>`; paint(); }
  save();
}

// ---- dialogs
function ask(html, buttons, cls = '') {
  return new Promise((ok) => {
    modal.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}<div class="foot">${buttons.map(([v, l, c = '', off]) => `<button class="${c}" data-m="${v}" ${off ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>`;
    app.inert = true; modal.querySelector('.foot button:not(:disabled)')?.focus({ preventScroll: true });
    modal.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; modal.innerHTML = ''; modal.onclick = null; app.inert = false; ok(b.dataset.m); };
  });
}
const sure = async (title, text, yes) => (await ask(`<h2>${title}</h2><p>${text}</p>`, [['y', yes, 'red'], ['n', 'Never mind', 'pale']])) === 'y';

const PARTS = { Body: [['build', 'Build', 1], ['height', 'Height', 1], ['skin', 'Skin']], Face: [['face', 'Shape'], ['nose', 'Nose'], ['eyes', 'Eyes'], ['iris', 'Eye color'], ['brows', 'Brows'], ['mouth', 'Mouth'], ['ears', 'Ears'], ['lines', 'Lines']], Hair: [['hair', 'Style'], ['hairColor', 'Color'], ['beard', 'Beard']], Extras: [['hat', 'Hat'], ['glasses', 'Glasses'], ['jewel', 'Jewelry'], ['mark', 'Marks']], Clothes: [['coat', 'Coat', 1], ['top', 'Color'], ['pattern', 'Pattern', 1], ['neck', 'Neck', 1], ['trou', 'Trousers']] };
/** The character maker on the paper page: every choice is a picture of you with it on. */
function designPaper(who, title, done, hint) {
  who = { name: NAMES[Math.floor(Math.random() * NAMES.length)], ...(who.skin ? fullLook(who) : randomLook()), ...who }; let tab = 'Face', sub = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v[0][0]])), mood = 60;
  const stand = () => figure(who, { mood }) + bust(who, { mood }), tiles = () => { const [k, , whole] = PARTS[tab].find((x) => x[0] === sub[tab]), sw = MORE[k][0][0] === '#'; return MORE[k].map((v, i) => `<button class="${sw ? 'dye' : 'opt'}" data-k="${k}" data-i="${i}" aria-pressed="${who[k] === v}" aria-label="${sw ? `Color ${i + 1}` : v}" ${sw ? `style="background:${v}"` : ''}>${sw ? '' : `<img alt="" src="${paperThumb({ ...who, hat: k === 'hair' ? 'none' : who.hat, [k]: v }, whole)}"><span>${cap(v)}</span>`}</button>`).join(''); };
  return new Promise((ok) => {
    const nav = () => `<div class="tabs2 n5">${Object.keys(PARTS).map((k) => `<button data-t="${k}" aria-pressed="${k === tab}">${k}</button>`).join('')}</div><div class="subs">${PARTS[tab].map(([k, n]) => `<button data-s="${k}" aria-pressed="${k === sub[tab]}">${n}</button>`).join('')}</div>`;
    modal.innerHTML = `<div class="sheet maker fine" role="dialog" aria-modal="true"><h2>${title}</h2>${hint ? `<p class="soft">${hint}</p>` : ''}<div class="look"><div class="stand">${stand()}</div><label class="nm"><span>Name</span><input id="nm" maxlength="14" autocomplete="off" value="${esc(who.name)}"></label></div><div class="pick"><nav>${nav()}</nav><div class="opts">${tiles()}</div></div><div class="foot"><button class="pale" data-r>Surprise me</button><button data-ok>${done}</button></div></div>`;
    const q = (x) => modal.querySelector(x), focus = (x) => q(x)?.focus({ preventScroll: true }); app.inert = true;
    modal.oninput = (e) => { who.name = e.target.value; };
    modal.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { k, i, t, s: part } = b.dataset;
      if ('ok' in b.dataset) { who.name = who.name.trim() || 'Remy'; modal.innerHTML = ''; modal.onclick = modal.oninput = null; app.inert = false; return ok(who); }
      if (t) tab = t; else if (part) sub[tab] = part; else if ('r' in b.dataset) Object.assign(who, randomLook()); else { who[k] = MORE[k][+i]; for (const x of modal.querySelectorAll('.opts button')) x.setAttribute('aria-pressed', x === b); }
      if (!t && !part) q('.stand').innerHTML = stand(); if (t || part) { q('nav').innerHTML = nav(); focus(t ? `[data-t="${t}"]` : `[data-s="${part}"]`); } if (!k) { q('.opts').innerHTML = tiles(); if (t || part) { q('.opts').scrollTop = 0; q('.opts [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); } } };
  });
}
function design(who, title, done, hint = '') { // the character creator
  if (PAPER) return designPaper(who, title, done, hint);
  who = { name: NAMES[Math.floor(Math.random() * NAMES.length)], ...randomLook(), ...who };
  const step = (k, label) => `<div class="step"><span>${label}</span><button class="pale" data-k="${k}" data-d="-1" aria-label="Previous ${label}">‹</button><b>${cap(who[k])}</b><button class="pale" data-k="${k}" data-d="1" aria-label="Next ${label}">›</button></div>`;
  const row = (k, label) => `<div class="sw"><span>${label}</span>${LOOK[k].map((c, i) => `<button data-k="${k}" data-i="${i}" style="background:${c}" aria-label="${label} ${i + 1}" aria-pressed="${who[k] === c}"></button>`).join('')}</div>`;
  return new Promise((ok) => {
    const show = () => { modal.innerHTML = `<div class="sheet maker" role="dialog" aria-modal="true"><h2>${title}</h2>${hint ? `<p class="soft">${hint}</p>` : ''}<div class="stand">${figure(who, { mood: 60 })}${bust(who, { mood: 60 })}</div><label class="nm"><span>Name</span><input id="nm" maxlength="14" autocomplete="off" value="${esc(who.name)}"></label>${step('build', 'Build')}${row('skin', 'Skin')}${step('hair', 'Hair')}${row('hairColor', 'Color')}${step('extra', 'Details')}${row('top', 'Jacket')}<div class="foot"><button class="pale" data-r>Surprise me</button><button data-ok>${done}</button></div></div>`; };
    app.inert = true; show();
    modal.oninput = (e) => { who.name = e.target.value; };
    modal.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { k, i, d } = b.dataset;
      if ('ok' in b.dataset) { who.name = who.name.trim() || 'Remy'; modal.innerHTML = ''; modal.onclick = modal.oninput = null; app.inert = false; return ok(who); }
      if ('r' in b.dataset) Object.assign(who, randomLook()); else who[k] = d ? LOOK[k][(LOOK[k].indexOf(who[k]) + +d + LOOK[k].length) % LOOK[k].length] : LOOK[k][+i];
      const at = [...modal.querySelectorAll('button')].indexOf(b); show(); modal.querySelectorAll('button')[at]?.focus({ preventScroll: true }); };
  });
}
/** Background, two traits and a goal. Goal alone when `just` is set. */
async function origin(just) {
  let step = just ? 2 : 0, arch = 'hustler', traits = [], aim = Object.keys(M.AIMS).find((k) => !s.aims.includes(k)), last = 'nightowl';
  const chip = (g, k, n, on) => `<button data-o="${g}:${k}" aria-pressed="${on}">${n}</button>`, both = (x) => `<p><b class="good-t">${x.up}</b></p><p><b class="red-t">${x.down}</b></p>`;
  const page = () => [() => { const a = M.ARCH[arch]; return `<h2>Where do you come from?</h2><div class="chips">${Object.entries(M.ARCH).map(([k, x]) => chip('arch', k, x.name, k === arch)).join('')}</div><div class="own quote"><p>${a.line}</p>${both(a)}<p class="soft">${Object.entries(a.skill).map(([k, v]) => `${M.SKILLS[k][0]} ${v}`).join(', ')}</p></div>`; },
    () => { const x = M.TRAITS[last]; return `<h2>Two things about you</h2><div class="chips">${Object.entries(M.TRAITS).map(([k, q]) => chip('trait', k, q.name, traits.includes(k))).join('')}</div><div class="own quote"><p><b>${x.name}</b></p>${both(x)}</div>`; },
    () => { const x = M.AIMS[aim]; return `<h2>What is this life for?</h2><div class="chips">${Object.entries(M.AIMS).filter(([k]) => !s.aims.includes(k)).map(([k, q]) => chip('aim', k, q.name, k === aim)).join('')}</div><div class="own quote"><p>${x.line}</p><p><b>${x.goal || `Three payments, ${usd(x.steps.reduce((t, q) => t + q[1], 0))} in all`}.</b></p><p class="soft">Reach it and you gain another trait, and your mood holds better for good.</p></div>`; }][step]();
  await new Promise((ok) => {
    const show = () => { modal.innerHTML = `<div class="sheet orig" role="dialog" aria-modal="true">${page()}<div class="foot">${step && !just ? '<button class="pale" data-o="back:">Back</button>' : ''}<button data-o="next:" ${step === 1 && traits.length < 2 ? 'disabled' : ''}>${step === 1 && traits.length < 2 ? `Pick ${2 - traits.length} more` : step === 2 ? 'That’s the one' : 'Next'}</button></div></div>`; };
    app.inert = true; show();
    modal.onclick = (e) => { const b = e.target.closest('[data-o]'); if (!b) return; const [g, k] = b.dataset.o.split(':');
      if (g === 'arch') arch = k; if (g === 'aim') aim = k; if (g === 'trait') { last = k; traits = traits.includes(k) ? traits.filter((x) => x !== k) : [...traits, k].slice(-2); } if (g === 'back') step--;
      if (g === 'next' && step++ === 2) { modal.innerHTML = ''; modal.onclick = null; app.inert = false; return ok(); }
      show(); modal.querySelector(`[data-o="${b.dataset.o}"]`)?.focus({ preventScroll: true }); };
  });
  if (!just) M.become(s, arch, traits); M.setAim(s, aim); save();
}
const X9 = (build, skin, hair, hairColor, extra, top) => ({ build, skin, hair, hairColor, extra, top });
const PARADE = [[X9('lean', '#e8c3a6', 'crop', '#94693a', 'none', '#55585a'), 30], [X9('curvy', '#bd8257', 'waves', '#15110f', 'earrings', '#5a1c1a'), 80], [X9('broad', '#6b4229', 'bald', '#15110f', 'beard', '#26354a'), 45], [X9('lean', '#d9a47c', 'slick', '#33211a', 'moustache', '#8a7a5f'), 60], [X9('curvy', '#452a1c', 'afro', '#15110f', 'glasses', '#2b3f38'), 75], [X9('broad', '#e8c3a6', 'buzz', '#7c2f1d', 'stubble', '#6a4a2f'), 20], [X9('lean', '#94603b', 'locs', '#15110f', 'none', '#23282c'), 65]];
async function begin(first) {
  app.innerHTML = '<div class="blank"><h1>Clean Money</h1></div>'; panel = null; homeAgain();
  if (PAPER) await ask(`<div class="line-up">${PARADE.map(([w, x]) => figure(w, { mood: x })).join('')}</div><h1>Clean Money</h1>
    <p><b>You are 21, with one bag and a bad address.</b> There are nine kinds of people who get out of the Flats. The kingpin, the tycoon, the champion, the thief, the one everybody votes for.</p><p>Work for it, gamble for it, steal it or marry it. ${PAPER ? 'There is a hatch in the floor of your garage. How far down you go, and what you turn into on the way, is up to you.' : 'Sooner or later somebody knocks on your door and asks which one you are. Then the years go by, and you find out if you were right.'}</p>`, [['ok', 'Start a life', 'red']], 'start overture');
  const who = await design({}, 'Who are you?', 'That’s me', !Store.works() ? 'This browser is blocking saves, so this life will be lost when you close the game.' : first === true && acct ? 'This life is saved to your Claude account. Open the game on any device and carry on.' : first === true ? 'Lives are saved in this browser only. Already have one? Open the game where you last played it.' : '');
  const cheat = !!s?.cheat; s = L.newLife(seed(), who); s.id = seed().toString(36); s.cheat = cheat; if (SAGA) Sg.begin(s); if (PAPER) Bn.settle(s); await origin(); await spinJob(); draw(); if (SAGA) { await pending(); draw(); } if (!PAPER) toast('Hold either side of your character to walk.');
}
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
async function spinJob() {
  const j = L.job(s), p = ask(`<h2>Spin for ${esc(s.who.name)}'s job</h2><div id="jw">${wheel(0)}</div><p id="jr" class="big"></p><p id="jt"></p>`, [['ok', 'Start this life']], 'start'), b = modal.querySelector('[data-m]'); b.disabled = true;
  await T.spinTo(modal.querySelector('.spin'), 0, s.roll); if (calm()) $('#jw').innerHTML = wheel(-K.WHEEL.indexOf(s.roll) * 360 / 37);
  $('#jr').textContent = j ? `${s.roll}: ${j.title}` : '0: Unemployed';
  $('#jt').textContent = j ? `${usd(j.gross)} a week before tax. After tax and bills, about ${usd(C.BILLS.left(s.roll, j.gross * (1 - L.taxRate(j.gross))))} is yours. You have ${usd(s.clean)} saved.` : `No wage and no shifts, but you have ${usd(s.clean)}. Bills run ${usd(L.billsTotal(s))} a week.`;
  b.disabled = false; b.focus(); await p;
}
const ENDS = {
  revolt: ['The revolt', 'They came over the walls at dawn, from every country at once. Nobody on the gate raised a rifle.', 'Dead'],
  age: ['Old age', 'In bed, at home, very old, with the window open. Flags flew low in fourteen capitals.', 'Dead'],
  stress: ['Heart attack', 'Stress reached 100%. The doctors blamed the heart. Everyone who knew you blamed the life.', 'Dead'],
  sharks: ['The loan sharks', 'The money was due and it was not there. Two men, one car, and nobody saw anything.', 'Dead'],
  evicted: ['Out of road', 'Nothing left to sell, and you turned down the last loan. One suitcase, the 6am bus.', 'Gone'],
  cell: ['Old age, behind bars', 'The bed by the window was the best in the block. Nobody else would take it.', 'Dead'],
  throne: ['In the chair', 'The window was open, the map was finished, and nobody dared come in until the evening.', 'Dead'],
  free: ['An empty Table', 'You turned the lamp off, walked down to the water, and never told anyone what you had done.', 'Gone'],
  passed: ['Gave up the chair', 'You put the key on the map and closed the door behind you. Some people get to choose.', 'Gone'],
  chair: ['The chair', 'Health reached nothing. There was coffee on the table, still hot.', 'Dead'],
  left: ['Walked away', 'You started someone new.', 'Left'],
};
const record = (x) => ({ id: s.id, name: s.who.name, weeks: Sg.lived(s), best: Math.round(s.stats.best), end: x, shifts: s.stats.shifts });
/** The death card: who, when, what killed them, and what led up to it. Its buttons wait a moment, so a stray tap cannot skip it. */
async function funeral() {
  const w = Sg.lived(s), [cause, how, verb] = ENDS[s.over] || ENDS.evicted, best = Store.bury(record(s.over));
  panel = null; draw(); if (s.saga?.ch === 6 && !['left', 'cell'].includes(s.over)) await Sv.epilogue(s, tools); const k = R.chained(s) ? null : s.kid, exile = R.chained(s) && s.kid;
  const why = ['age', 'revolt', 'throne', 'free', 'passed'].includes(s.over) ? [] : s.log.filter((l) => l.kind === 'bad' && s.day - l.day < 28).slice(k ? -3 : -5, -1);
  const done = ask(`<div class="reaper ${s.over}"><div class="ends"><i></i>${verb}<i></i></div><div class="cameo">${bust(s.who, look({ mood: 25 }))}</div><h2>${esc(s.who.name)}</h2><p class="span">${s.saga ? `${Sg.START} to ${Sg.ageOf(s)}` : `Week 1 to week ${w}`}</p><h3>${cause}</h3><p>${how}</p>
    ${why.length ? `<div class="why"><b>What led here</b>${why.map((l) => `<div><span>${s.saga ? Sg.SEASONS[Sg.seasonAt(l.day)].name : `Week ${Math.floor((l.day - 1) / 7) + 1}`}</span><span>${esc(l.text)}</span></div>`).join('')}</div>` : ''}
    <div class="tally"><div><b>${usd(Math.round(s.stats.best))}</b><span>most ever worth</span></div><div><b>${s.stats.shifts}</b><span>shifts worked</span></div><div><b>${Math.max(best, w)} wk</b><span>${w > best ? 'your longest life' : 'longest life'}</span></div></div></div>
    ${k ? `<p><b>Years pass. ${esc(k.name)} is grown now, and everything left is theirs${s.saga ? ', held in trust and opened a chapter at a time' : ''}${s.office ? ', the presidency included' : ''}${s.era ? ', in good standing and free of estate tax.' : Q.law(s, 'estate') ? '.' : ', less 40% of the cash in estate tax.'}</b></p>` : exile ? `<p><b>${esc(exile.name)} was put on a boat that night and never allowed back. Your line ends here.</b></p>` : ''}`, [...(k ? [['heir', `Carry on as ${esc(k.name)}`]] : []), ['new', k ? 'Someone new' : 'Start a new life', k ? 'pale' : '']], 'start dead');
  const taps = [...modal.querySelectorAll('.foot button')]; taps.forEach((b) => { b.disabled = true; }); setTimeout(() => { taps.forEach((b) => { b.disabled = false; }); taps[0]?.focus({ preventScroll: true }); }, 1500);
  if (await done !== 'heir') return begin();
  const who = await design({ ...k.look, name: k.name }, `${esc(k.name)}, all grown up`, 'Carry on'); s = D.inherit(s, seed(), who); if (SAGA) Sg.begin(s); if (PAPER) Bn.settle(s); s.id = seed().toString(36); me = P0('home'); save(); await origin(); if (!s.quit) await spinJob(); draw(); if (SAGA) { await pending(); draw(); }
}
const graves = () => ask(`<h2>Past lives</h2><div class="list graves">${Store.lives().slice(0, 8).map((x) => `<div><span><b>${esc(x.name)}</b> ${(ENDS[x.end] || ENDS.evicted)[0]}, week ${+x.weeks}</span><b>${usd(+x.best || 0)}</b></div>`).join('')}</div><p class="soft">What each was worth at best.</p>`, [['ok', 'Close']]);
async function shark() {
  const t = D.sharkTerms(s.sharkOffer);
  D.answerShark(s, await ask(`<div class="stand night-in">${bust({ build: 'broad', skin: '#bd8257', hair: 'slick', hairColor: '#15110f', extra: 'moustache', top: '#5a1c1a' }, { mood: 45 })}</div><h2>A last way out</h2><p>Everything is sold and you still owe ${usd(s.sharkOffer)}. A man in a parked car will lend you <b>${usd(t.loan)}</b>.</p><p>He wants <b>${usd(t.owe)}</b> back in ${C.SHARK.weeks} weeks. There is no second loan, and he does not send letters.</p>`, [['y', 'Take the money', 'red'], ['n', 'Walk away, and leave town', 'pale']], 'start') === 'y');
}
async function alertBox() {
  const a = s.alert; s.alert = a.then || null;
  if (a.kind === 'say') { await ask(`<div class="stand ${a.good ? 'gold' : ''}">${a.folk ? bust(lookOf(a.folk), { mood: 85 }) : bust(s.who, look({ mood: a.good ? 88 : 10 }))}</div><h2>${a.title}</h2><p>${a.text}</p>${a.more ? `<p>${a.more}</p>` : ''}`, [['ok', a.good ? 'Good' : 'Alright']], 'start'); return; }
  const X = { abroad: a.land && [`Trouble in ${C.LANDS[a.land].name}`, Ab.TROUBLES[a.land].line, `It started because nobody has seen you there. Nothing you own there pays until it is settled. Fly out and deal with it, or send money from Contacts at twice the price.`], stress: [a.at > 60 ? 'Chest pains' : 'Something is wrong', a.at > 60 ? 'You woke up on the bathroom floor. If your stress reaches 100% it kills you.' : 'You cannot sleep and your hands shake. Low mood is turning into stress.', 'Get your mood up: go out, see people, pay down debt. A doctor helps too.'], cold: [`${a.name} is pulling away`, 'You are hardly ever there, and it shows.', 'Spend evenings together, or this ends.'], breakup: [`${a.name} is gone`, 'A short message, and the spare key on the table.', ''], divorce: [`${a.name} divorced you`, `Half your clean money went: ${usd(a.cash || 0)}.`, a.lost?.length ? `Also gone: ${a.lost.slice(0, 6).join(', ').toLowerCase()}${a.lost.length > 6 ? ` and ${a.lost.length - 6} more` : ''}. They never found the dirty money.` : 'They never found the dirty money.'],
    caught: [`Busted for ${a.op?.toLowerCase()}`, `They came through the door before sunrise. ${a.lost ? `${usd(a.lost)} in dirty cash is gone, and a` : 'A'} ${usd(a.fine || 0)} fine lands on Sunday’s bills.`, `It rattled you: -${C.STRESS.caught.mood} mood, +${C.STRESS.caught.stress} stress. Take some evenings to come down.${a.gone ? ' The upgrades to your drug operation are gone too.' : ''}`],
    audit: ['The auditors came', `They found ${usd(a.lost)} in the books of your ${a.op?.toLowerCase()} that nobody could explain. It is gone, and a ${usd(a.fine || 0)} fine lands on Sunday’s bills.`, `It is on your record. -${C.STRESS.caught.mood} mood, +${C.STRESS.caught.stress} stress. Wash less, or wash slower.`],
    fall: ['A runner went down', `The police stopped one of yours with the ${a.op?.toLowerCase()}. ${a.lost ? `${usd(a.lost)} is gone, and so are they.` : 'There was no cash on them.'}`, 'They never said your name. No fine, and nothing on your record.'],
    flip: ['Your runner talked', `Two days in a cell, then a full statement about the ${a.op?.toLowerCase()}. It goes on your record, and a ${usd(a.fine || 0)} fine lands on Sunday’s bills.`, `It rattled you: -${C.STRESS.caught.mood} mood, +${C.STRESS.caught.stress} stress. Lawyers are cheaper.${a.gone ? ' The upgrades to your drug operation are gone too.' : ''}`],
    raid: ['Viral, and raided', `Everyone saw your post, including the police. The ${a.op?.toLowerCase()} operation is shut down${a.lost ? ` and ${usd(a.lost)} of its cash is gone` : ''}.`, `A ${usd(a.fine || 0)} fine joins your bills for the next two Sundays. To run it again you have to set it up from scratch.${a.gone ? ' The upgrades to your drug operation are gone too.' : ''} -${C.STRESS.caught.mood} mood, +${C.STRESS.caught.stress} stress.`],
    page: [a.gain ? 'You went viral' : `${a.brand} wants you`, a.gain ? `${a.gain.toLocaleString('en-US')} new followers in a night, and nobody came knocking.` : `You passed ${G.sponsor(s)?.at.toLocaleString('en-US')} followers.`, a.brand ? `${a.brand} signed you: ${usd(a.bonus)} now, and ${usd(a.weekly)} a week.` : ''] }[a.kind];
  await ask(`<div class="stand">${bust(s.who, look({ mood: a.kind === 'page' ? 90 : 10 }))}</div><h2>${X[0]}</h2><p>${X[1]}</p>${X[2] ? `<p>${X[2]}</p>` : ''}`, [['ok', 'Alright']], 'start');
}
async function meeting() {
  if (!s.into) F.hopeFor(s, await ask('<h2>Someone catches your eye</h2><p>Who were you hoping it would be?</p>', [['f', 'A woman'], ['m', 'A man'], ['any', 'Either']], 'start'));
  const m = s.meet; F.answerMeet(s, await ask(`<div class="stand">${bust(m.look, { mood: 75 })}</div><h2>${m.name}</h2><p>${m.name} ${m.line}</p>`, [['y', 'Ask for a number'], ['n', 'Say goodnight', 'pale']], 'start') === 'y'); if (s.partner) toast(`You are seeing ${m.name}.`);
}
async function familyStep() {
  const p = s.partner, pair = `<div class="stand gold">${bust(s.who, look({ mood: 85 }))}${bust(p.look, { mood: 85 })}</div>`;
  if (F.nextStep(s) === 'marry') { F.marry(s, await ask(`${pair}<h2>Marry ${p.name}?</h2><p>You pay half the tax from now on, and your weekly income goes up 10%.</p><p>Neglect it and it ends in divorce: half your clean money and half of everything you own.</p>`, [['y', 'Marry'], ['n', 'Not yet', 'pale']], 'start') === 'y'); return; }
  const list = C.FAMILY.kids, guess = list[s.day % list.length]; let name = guess; const done = ask(`${pair}<h2>You have a child</h2><p>Another 10% off your tax, and someone to carry on after you.</p><label class="nm"><span>Name</span><input id="kid" maxlength="14" autocomplete="off" value="${guess}"></label>`, [['ok', 'Welcome home']], 'start');
  modal.oninput = (e) => { name = e.target.value; }; await done; modal.oninput = null; F.haveKid(s, name.trim() || guess);
}
/** Shows everything waiting for the player, most serious first, until nothing is. */
async function pending() {
  if (s.saga) Sg.check(s);
  for (let i = 0; i < 9; i++) {
    if (s.over) return funeral(); if (s.saga?.jump) { panel = null; homeAgain(); await Sv.jump(s, tools); save(); draw(); continue; }
    if (s.sharkOffer) await shark(); else if (s.alert) await alertBox(); else if (s.charge) await court(); else if (s.jail) return; else if (s.saga?.queue.length) await Sv.visit(s, tools); else if (s.matter) await matter(); else if (s.jailed.length) await runner(); else if (s.raid) await raid(); else if (X.hunted(s)) await hunt(); else if (s.box.card) await contract(); else if (s.crown && R.canChoose(s)) await decide(); else if (s.offer) await offer(); else if (s.event) await event(); else if (s.tale) await tale(s.tale); else if (s.career.offer) await jobOffer(); else if (M.aimDone(s)) await reached(); else if (s.meet) await meeting(); else if (F.wantsAsking(s)) await familyStep(); else return;
    save(); if (!s.over) draw();
  }
}
/** The judge. */
async function court() {
  const c = s.charge, judge = bust({ build: 'curvy', skin: '#94603b', hair: 'bun', hairColor: '#77736e', extra: 'glasses', top: '#15110f' }, { mood: 30 });
  if (Lw.lenient(s)) { await ask(`<div class="stand">${judge}</div><h2>Your first time in court</h2><p>${c.name}. The judge looks at you for a while.</p><p><b>Eight weeks’ probation.</b> Get caught again and it is prison.</p>`, [['ok', 'Thank you, your honour']], 'start'); Lw.trial(s, 'probation'); return; }
  const [how, k] = (await ask(`<div class="stand">${judge}</div><h2>${c.name}</h2><p>${c.life ? 'The state wants <b>life</b>, and it is not offering anything.' : `The charge carries <b>${c.years} year${c.years > 1 ? 's' : ''}</b>. A year inside passes in four turns.`}</p>`, pleas(s), 'start answer')).split(':'), r = Lw.trial(s, how, k); save();
  if (r.free) { draw(); await ask(`<div class="stand gold">${bust(s.who, look({ mood: 92 }))}</div><h2>Not guilty</h2><p>You walked down the courthouse steps in the same suit you wore up them.</p>`, [['ok', 'Go home']], 'start'); return; }
  panel = null; me = JPLACE.gate; draw();
  await ask(`<div class="stand night-in">${bust(s.who, look({ mood: 5 }))}</div><h2>${r.life ? 'Life' : Pr.span(s.jail.total)}</h2><p>${s.clock != null ? 'The van leaves the courthouse and goes east until the road runs out. ' : ''}Blackmere State. They took your watch and your shoelaces.</p><p>${r.life ? 'Nobody is coming to let you out. Earn a name, take the block, and open the gate yourself.' : 'Work and behave to get out sooner, or hustle and make a name.'} You do two things each season. Your job is gone and anything nobody was minding has closed.</p>`, [['ok', 'Walk in']], 'start'); await walk(JPLACE.cell);
}
const FREE = { out: ['The gate opened', 'A paper bag, a bus ticket, and more sky than you remembered.', 'Your record stays. Everything else you can build again.'], riot: ['You are out', 'Smoke behind you, a stolen van, and forty miles of empty road.', `Every week somebody may recognise you. New papers cost ${usd(Lw.PAPERS)}: Side jobs, then Scores.`] };
async function freed(k) { panel = null; homeAgain(); if (s.clock != null && !s.over) { at = null; out = true; s.where = 'prison'; me = Pat('visitors'); save(); } draw(); const [a, b, c] = FREE[k]; await ask(`<div class="stand gold">${bust(s.who, look({ mood: 90 }))}</div><h2>${a}</h2><p>${b}</p><p>${c}</p>`, [['ok', 'Breathe']], 'start'); }
/** Plays one game inside, explained the first time. Returns null when the player backs out. */
async function inside(game, o = {}) {
  if (s.jail && (s.jail.hole || s.jail.acts < 1)) throw new Error('Nothing more this season.'); const a = about(game);
  if (!met(game) && await ask(`<div class="stand">${bust(s.who, look())}</div><h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Start'], ['n', 'Not yet', 'pale']], 'start') !== 'y') return null;
  const at = panel; panel = null; const x = await play(app, game, (m) => portrait(s.who, look({ mood: m })), { brief: true, ...o }); panel = at; return x;
}
async function brawl([name, str], face) {
  const d = Pr.strength(s) - str, f = (n) => Math.exp(Math.max(-40, Math.min(40, d)) / n), at = panel; panel = null;
  const x = await play(app, ['fight', 'ring'], (m) => portrait(s.who, look({ mood: m })), { hit: 4.4 * f(45), hurt: 12 / f(40), open: .92 * f(70), warn: .74 * f(80), art: guardArt(who(face), { mood: 20, box: UNIFORM.top }), name }); panel = at; return x;
}
async function season(quiet) {
  const r = quiet ? { free: Pr.quietYear(s) } : Pr.lightsOut(s); save(); if (s.over) return; if (r.free) return freed('out'); panel = null; me = JPLACE.cell;
  modal.innerHTML = `<div class="night"><h2>${s.saga ? Sg.seasonOf(s).name : ['Spring', 'Summer', 'Autumn', 'Winter'][(s.jail.turn - 1) % 4]}</h2><p>${s.saga ? `Age ${Sg.ageOf(s)}. ${esc(s.jail.news || '')}` : `Year ${Math.floor((s.jail.turn - 1) / 4) + 1}`}</p></div>`; draw(); await wait(calm() ? 200 : s.saga ? 1700 : 650); modal.innerHTML = ''; if (r.found) toast('They searched your cell. The hole.');
}
async function breakout() {
  if (!Pr.riotReady(s)) return; if (await ask(`<div class="stand night-in">${[3, 8, 12].map((i) => bust(who(i), { mood: 10, job: UNIFORM })).join('')}</div><h2>Tonight?</h2><p>Three games in a row: hold the landing, crack the control room, and drive. You need to average half or better.</p>`, [['y', 'Now', 'red'], ['n', 'Not yet', 'pale']], 'start') !== 'y') return;
  let sum = 0; panel = null; for (const g of Pr.RIOT) { const a = about(g); await ask(`<h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Go']], 'start'); sum += await play(app, g, (m) => portrait(s.who, look({ mood: m })), g[1] === 'riot' ? { art: landing(), secs: 3.8, auto: Math.max(2, 6 - s.jail.allies * .5) } : {}); }
  const r = Pr.riot(s, sum / Pr.RIOT.length); save(); if (r.free) { if (s.clock != null) { panel = null; homeAgain(); await escape(s, tools2); return; } return freed('riot'); } draw(); await ask(`<div class="stand">${bust(s.who, look({ mood: 5 }))}</div><h2>It ended at the gate</h2><p>Gas, then dogs, then the hole. The block still answers to you. Build it up and go again.</p>`, [['ok', 'Continue']], 'start');
}
/** How a piece of your path's work came out. */
async function opDone(w, r) { save(); draw(); const d = s.dirty && PATHS[s.saga.path].dirty; await ask(`<div class="stand ${r.ok ? 'gold' : 'night-in'}">${bust(s.who, look({ mood: r.ok ? 85 : 15 }))}</div><h2>${r.ok ? 'It is done' : 'It did not come off'}</h2><p>${r.ok ? `${w.name}. ${usd(r.got)}${d ? ' in dirty cash' : ''}.` : `${w.name} is still there. Try again tomorrow.`}</p><p>${O.meterOf(s).name}: ${Math.round(s.saga.link)} of 100.</p>`, [['ok', 'Continue']], 'start'); }
/** An evening's crime. */
async function score(id) {
  const hit = id === 'hit', no = hit ? Sc.noHit(s) : Sc.noScore(s, id); if (no) throw new Error(no); const x = hit ? null : Sc.SCORES[id];
  if (hit && await ask(`<div class="stand night-in">${bust(s.who, look({ mood: 20 }))}</div><h2>${Sc.target(s)[0]}</h2><p>${usd(Sc.target(s)[1])}, dirty. A ${pc(Sc.hitRisk(s))} chance it goes wrong, and if it does there is only one sentence: <b>life</b>.</p>`, [['y', 'Take the contract', 'red'], ['n', 'Walk away', 'pale']], 'start') !== 'y') return;
  const p = await inside(hit ? ['timing', 'brake'] : x.game); if (p === null) return; const r = hit ? Sc.doHit(s, p) : Sc.doScore(s, id, p); save(); draw();
  await ask(`<div class="stand ${r.got ? hit ? 'night-in' : 'gold' : ''}">${bust(s.who, look({ mood: r.got ? hit ? 30 : 85 : 8 }))}</div><h2>${r.got ? 'You got away with it' : r.life || r.years ? 'Hands where they can see them' : 'It fell apart'}</h2><p>${r.got ? `${usd(r.got)} ${r.clean ? 'clean' : 'in dirty cash'}. Police heat is at ${Math.round(s.heat2)}%.` : r.life || r.years ? 'The judge will see you now.' : 'No money, but nobody saw your face.'}</p>`, [['ok', 'Continue']], 'start');
}
/** A story: who is there, what they want, and what you do about it. */
async function tale(id, spot = false) {
  const t = TALES[id], w = Pe.PEOPLE[t.who], c = St.choices(s, id), kid = /^kid/.test(id), them = w ? bust(w.look, { mood: 20 + s.people[t.who].trust * .7 }) : kid ? figure(s.kid.look, { mood: 40, child: true }) : t.who ? (/dog/.test(id) ? `<svg class="pet" viewBox="-36 -46 70 50">${pet('dog')}</svg>` : bust(who(s.day + 4), { mood: 55 })) : bust(s.partner.look, { mood: 40 + s.partner.bond / 2 }), name = w ? w.name : spot ? St.spotName(s) : kid ? s.kid.name : s.partner.name;
  const v = await ask(`<div class="stand ${L.weekday(s) % 2 ? '' : 'night-in'}">${them}</div><h2>${esc(name)}</h2><p class="tale">${esc(St.tell(s, t.text))}</p>`, c.map((x, i) => [i, `${esc(x.label)}${x.chance === null ? '' : `<small>${M.SKILLS[x.skill][0]}, ${Math.round(x.chance * 100)}%</small>`}`, i ? 'pale' : '', x.off]), 'start answer');
  const r = St.choose(s, id, +v, spot); save(); draw();
  await ask(`<div class="stand ${r.ok ? 'gold' : ''}">${bust(s.who, look({ mood: r.ok === null ? s.mood : r.ok ? 88 : 12 }))}</div><p class="tale">${esc(r.text)}</p>${r.cash || r.dirty ? `<p>${[r.cash && `${amt(r.cash)}${r.cash > 0 ? ' clean' : ''}`, r.dirty && `${amt(r.dirty, 'dirty')} dirty`].filter(Boolean).join(', ')}</p>` : ''}`, [['ok', 'Continue']], 'start');
}
async function jobOffer() {
  const j = C.JOBS[s.career.offer - 1], now = L.job(s), up = !now || j.gross > J.wageOf(s), v = await ask(`<div class="stand">${bust(s.who, look({ job: j }))}</div><h2>${j.title}</h2><p>They can start you tomorrow, at ${usd(j.gross)} a week before tax.</p><p>${now ? `You make ${usd(Math.round(J.wageOf(s)))} now as a ${now.title.toLowerCase()}. You would start at the bottom again.` : 'It beats nothing.'}</p>`, [['y', 'Take the job', up ? '' : 'pale'], ['n', 'Turn it down', up ? 'pale' : '']], 'start'); J.takeJob(s, v === 'y');
}
/** A life goal, reached. */
async function reached() {
  const x = M.AIMS[s.aim], left = Object.keys(M.TRAITS).filter((k) => !s.traits.includes(k)), n = s.day % left.length, three = [0, 1, 2].map((i) => left[(n + i * 5) % left.length]).filter((k, i, a) => k && a.indexOf(k) === i);
  const v = await ask(`<div class="stand gold">${bust(s.who, look({ mood: 95 }))}</div><h2>${x.name}</h2><p class="tale">${x.done}</p><p>It changed you. Into what?</p>`, three.map((k) => [k, `${M.TRAITS[k].name}<small>${M.TRAITS[k].up}. ${M.TRAITS[k].down}.</small>`, 'pale']), 'start answer'); M.claimAim(s, v); save(); draw(); if (s.aims.length < Object.keys(M.AIMS).length) await origin(true);
}
/** The big night: every game in a row, then what came of it. */
async function bigNight() {
  const j = s.heist, x = He.HEISTS[j.id]; if (!He.canGo(s)) return;
  if (await ask(`<div class="stand night-in">${[s.who, ...j.crew.map((k) => Pe.PEOPLE[k].look)].map((w) => bust(w, { mood: 45 })).join('')}</div><h2>${x.name}</h2><p>${x.games.length} games, one after another, with no way back. How you play and how you planned both count.</p><p>Your cut is ${usd(r2(x.take * He.share(s)))}.</p>`, [['y', 'Go', 'red'], ['n', 'Not tonight', 'pale']], 'start') !== 'y') return;
  let sum = 0; panel = null; for (const [i, g] of x.games.entries()) { const a = about(g); await ask(`<h2>${i + 1} of ${x.games.length}: ${a.title}</h2><p>${a.how}</p>`, [['y', 'Start']], 'start'); sum += await play(app, g, (m) => portrait(s.who, look({ mood: m }))); }
  const r = He.pull(s, sum / x.games.length); save(); draw();
  await ask(`<div class="stand ${r.got ? 'gold' : ''}">${bust(s.who, look({ mood: r.end === 'clean' ? 95 : r.got ? 45 : 5 }))}</div><h2>${{ clean: 'Nobody will ever know', messy: 'Messy, but you got out', caught: 'They were waiting' }[r.end]}</h2><p>${r.got ? `${usd(r.got)} in dirty cash is yours.${r.end === 'messy' ? ' Some of it stayed on the floor.' : ''}` : `No money, a ${usd(r.fine)} fine on Sunday’s bills, and it is on your record.`}</p>${r.rat ? `<p>${Pe.PEOPLE[r.rat].name} said something to somebody.</p>` : ''}<p class="soft">Lie low for ${He.RULE.rest} days before the next one.</p>`, [['ok', 'Continue']], 'start');
}
async function runner() {
  const j = s.jailed[0], odds = Math.round(j.flip * 100);
  await ask(`<div class="stand">${bust(who(s.day), { mood: 12 })}</div><h2>A runner went down</h2><p>The police stopped one of yours with the ${j.op.toLowerCase()}. ${j.lost ? `${usd(j.lost)} is gone. ` : ''}They have not said your name yet.</p><p>A good lawyer keeps it that way. Without one, there is a ${odds}% chance they talk, and it goes on your record.</p>`, [['y', `Pay the lawyer, ${usd(j.cost)}`, '', s.clean < j.cost], ['n', 'Take the chance', 'pale']], 'start').then((v) => toast(v === 'y' ? (B.answerRunner(s, true), 'Not a word.') : B.answerRunner(s, false) ? 'They talked.' : 'They kept quiet.'));
}
async function raid() {
  if (s.bunk) {
    const r = s.raid, k = r.kind || 'crew', K = Bn.RAIDERS[k], a = Bn.alone(s, r.str, k), v = await ask(`<h2>${k === 'dig' ? 'Something is scratching at the wall' : k === 'heavy' ? 'Something heavy is on the ladder' : 'Somebody is on the ladder'}</h2><p>${r.who}. ${K.name}, with a strength of ${r.str}. Your bunker stops ${Bn.hold(s, k)} of that kind by itself.</p><p>${a >= .6 ? 'Left alone, the bunker should hold them.' : a > 0 ? 'Left alone, the bunker stops some of them. Not enough.' : 'Left alone, they walk straight to the vault.'}</p>`, [['y', 'Defend it yourself', 'red'], ['n', a >= .6 ? 'Leave it to the bunker' : 'Stay upstairs', 'pale']], 'start');
    panel = null; const g = v === 'y' ? await Bk.raidView(app, s, r.str, r.who, k) : Bn.drill(s, r.str, k), how = Bk.report(g), x = U.settleRaid(s, g.score); save(); draw();
    await ask(`<div class="stand ${x.held ? 'gold' : ''}">${bust(s.who, look({ mood: x.held ? 85 : 8 }))}</div><h2>${x.held ? 'Nobody got near it' : 'They got into the vault'}</h2><p>${x.held ? `They left ${usd(x.got)} behind${s.bureau ? ', and it goes into the budget' : ''}. And one shoe.` : `${x.lost ? `${usd(x.lost)} is gone.` : 'There was nothing in it. They took it personally.'}${x.gone ? ` ${x.gone} went with them.` : ''}${x.broke?.length ? ` Broken on the way: ${x.broke.join(', ').toLowerCase()}.` : ''}`}</p><p class="soft">${how}</p>`, [['ok', 'Continue']], 'start'); if (!x.held) { sel.bk = ''; } return;
  }
  const r = s.raid, d = U.defence(s), v = await ask(`<div class="stand wide">${compound(s, look({ mood: 20 }))}</div><h2>They’re at the gate</h2><p>${r.who}, with a strength of ${r.str} against your ${d}. If they get in, they take the drug money and ${s.turf.own.length ? 'a district' : 'part of the operation'}.</p><p>${d ? `Your guards hold them ${Math.round(U.holdOdds(s) * 100)}% of the time. You can do better.` : 'There is nobody here but you.'}</p>`, [['y', 'Defend it yourself', 'red'], ['n', d ? 'Leave it to the guards' : 'Stay inside', 'pale']], 'start');
  let score = null; if (v === 'y') { const k = d / (d + r.str); panel = null; score = await play(app, ['defend', 'raid'], (m) => portrait(s.who, look({ mood: m })), { secs: 2.6 + 3 * k, auto: s.trade.guard ? 6.5 - s.trade.guard : 0, art: compound(s, look()) }); }
  const x = U.settleRaid(s, score); save(); draw();
  await ask(`<div class="stand ${x.held ? 'gold' : ''}">${bust(s.who, look({ mood: x.held ? 85 : 8 }))}</div><h2>${x.held ? 'You held the compound' : 'They got in'}</h2><p>${x.held ? `${r.who} ran, and left ${usd(x.got)} behind in the street.` : `${x.lost ? `${usd(x.lost)} is gone. ` : ''}${x.gone ? `You lost ${x.turf ? x.gone : `the ${x.gone.toLowerCase()}`}.` : ''} Build the walls higher.`}</p>`, [['ok', 'Continue']], 'start');
}
/** The fight card's contract: fight it by hand, go on the odds, or pass. */
async function contract() {
  const c = s.box.card, b = s.box, odds = X.winOdds(s), stake = b.belt ? 'Your belt is on the line.' : c.last ? (C.BOX.tiers[b.tier + 1] ? `Win and you move up to ${C.BOX.tiers[b.tier + 1].name.toLowerCase()}.` : 'This is for the championship of the world.') : `${b.up} of ${X.tierOf(s).wins} wins so far.`;
  if (c.fix) {
    const F = C.BOX.fix, back = b.belt ? 'You lose the belt.' : b.up ? 'It counts as a loss and sets you back a win.' : 'It goes down as a loss.';
    const v = await ask(`<div class="stand night-in">${bust(who(c.face + 3), { mood: 45, suit: true })}</div><h2>A man by the lockers</h2><p>${usd(c.fix)} in a bag if ${c.name} wins tonight. The honest purse is ${usd(c.purse)}.</p><p>${back} The cash is dirty, and there is a ${pc(F.caught)} chance the commission notices: a ${usd(Math.round(c.fix * F.fine))} fine, ${F.ban} weeks out, a lot of stress and a mark on your record.</p><p>Or take the bag and win anyway. Then his people come for it.</p>`, [['fix', 'Lose on purpose', 'red'], ['cross', 'Take it and win', 'gold'], ['n', 'Tell him no', 'pale']], 'start three');
    if (v === 'cross') { X.doubleCross(s); save(); }
    else if (v === 'fix') {
      const x = X.throwFight(s); save(); outdoors(P0('box'));
      await ask(`<div class="stand wide">${poster(s, c, x.caught ? 5 : 40)}</div><h2>${x.caught ? 'They watched the tape' : 'You made it look good'}</h2><p>${usd(x.fix)} in dirty cash, and ${usd(x.pay)} clean for losing.${x.lost ? ' The belt is gone.' : ''}</p><p>${x.caught ? `The commission saw it. A ${usd(x.fine)} fine lands on Sunday’s bills, you are out for ${F.ban} weeks, and it is on your record.` : 'Nobody said a word. The money still needs washing.'}</p>`, [['ok', 'Continue']], 'start'); return;
    }
    else { X.refuseFix(s); save(); }
  }
  const v = await ask(`<div class="stand wide">${poster(s, c, 45)}</div><h2>${esc(s.who.name)} against ${c.name}</h2><p>${usd(c.purse)} to win, half to lose, a fifth more for a knockout. ${stake}</p><p>You rate <b>${Math.round(X.rating(s))}</b>, they rate <b>${c.str}</b>. <b>${X.styleOf(c).name}.</b> ${X.styleOf(c).line} Left to your training, you win about ${Math.round(odds * 100)}% of the time.${c.cross ? ' <b>Lose, and nobody comes for the bag.</b>' : ''}</p>`, [['y', 'Fight it yourself', 'red'], ['odds', 'Trust your training'], ...(c.cross ? [] : [['n', 'Turn it down', 'pale']])], 'start three');
  if (v === 'n') return X.decline(s);
  let score = null; if (v === 'y') { const d = X.rating(s) - c.str, f = (x, n) => Math.exp(Math.max(-40, Math.min(40, x)) / n); panel = null; score = await play(app, ['fight', 'ring'], (m) => portrait(s.who, look({ mood: m, box: '#8c2a22' })), { ...X.styleOf(c), hit: 3.3 * f(b.power - c.str, 45), hurt: 11 / f(b.guard - c.str, 40), open: .92 * (X.styleOf(c).open || 1) * f(b.speed - c.str, 70), warn: .74 * f(d, 80), art: foeArt(c), name: c.name }); }
  const x = X.settleFight(s, score); save(); outdoors(P0('box'));
  await ask(`<div class="stand wide ${x.win ? 'gold' : ''}">${poster(s, c, x.win ? 92 : 5)}</div><h2>${x.title ? 'Champion of the world' : x.lost ? 'You lost the belt' : x.win ? (x.ko ? 'Knockout' : 'You won on points') : x.ko ? 'You were knocked out' : 'You lost on points'}</h2><p>${usd(x.pay)} and ${x.fans.toLocaleString('en-US')} new followers.${x.motion ? ` ${x.motion > 0 ? '+' : ''}${x.motion} Motion.` : ''}</p><p>${x.title ? 'From here every Saturday is a defence, and every defence pays more.' : x.up ? `You move up: ${x.up.toLowerCase()}.` : x.lost ? 'You can win it back.' : x.win ? recordOf(b) + '.' : x.ko ? 'You miss next Saturday. The doctor insists.' : 'Back to the gym.'}${c.cross ? x.win ? ` <b>You kept the ${usd(c.cross)} too. His people will be round within days: pay it back, or hold the door.</b>` : ` The fixer thinks you kept your word, so the ${usd(c.cross)} is yours.` : ''}</p>`, [['ok', 'Continue']], 'start');
}
/** The fixer's people, after a double-cross. */
async function hunt() {
  const h = s.box.hunt, d = X.nerve(s), k = d / (d + h.str), Q = C.BOX.cross, door = `<div class="porch">${homeArt(s.home)}</div>`;
  const v = await ask(`<div class="stand night-in">${[3, 8, 12].map((i) => bust(who(i), { mood: 8 })).join('')}</div><h2>They found you</h2><p>Three cars outside, and nobody gets out in a hurry. They want the ${usd(h.amount)} back.</p><p>Their strength is ${h.str} against your ${d}. If they get in, they take up to ${usd(r2(h.amount * Q.take))}, your clean money included, and you are out of the ring for three weeks.</p>`, [['y', 'Hold the door', 'red'], ['n', `Pay back ${usd(h.amount)}`, 'pale', X.cashAll(s) < h.amount]], 'start');
  if (v !== 'y') { X.payHunt(s); toast('He counted it twice.'); return; }
  panel = null; const x = X.settleHunt(s, await play(app, ['defend', 'door'], (m) => portrait(s.who, look({ mood: m })), { secs: 2.4 + 3 * k, auto: s.trade.guard ? 6.5 - s.trade.guard : 0, art: door })); save(); draw();
  await ask(`<div class="stand ${x.held ? 'gold' : ''}">${bust(s.who, look({ mood: x.held ? 88 : 5 }))}</div><h2>${x.held ? 'You kept it all' : 'They got in'}</h2><p>${x.held ? 'They drove off with the lights out. The bag is yours, but no fixer will call for a while.' : `${usd(x.lost)} is gone, and so are a few ribs. -${Q.mood} mood, +${Q.stress} stress, and three weeks out of the ring.`}</p>`, [['ok', 'Continue']], 'start');
}
/** Has this game been explained before? The first time gets a page; after that it just starts. */
const met = (g) => { const k = g.join(), was = s.known[k]; s.known[k] = 1; return was; };
async function drill(k) {
  if (!X.canDrill(s)) return; if (inside2() !== 'box') { outdoors(); await walk(P0('box')); at = 'box'; } panel = null;
  const d = C.BOX.drills[k], p1 = X.drillGame(s, k), a = about(p1); if (!met(p1) && await ask(`<div class="stand">${bust(s.who, look({ box: '#8c2a22' }))}</div><h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Start'], ['n', 'Not yet', 'pale']], 'start') !== 'y') { panel = 'box'; return; }
  const score = await play(app, p1, (m) => portrait(s.who, look({ mood: m, box: '#8c2a22' })), { brief: true, me: avatar(s.who, look({ box: '#8c2a22' })), art: foeArt({ face: 41, str: 60 }) }), g = X.drill(s, k, score); save(); panel = 'box'; draw(); toast(`${score >= .8 ? 'Sharp' : score >= .5 ? 'Solid' : 'Rough'}. +${g} ${d.stat}.`);
}
/** One battle a week while a war runs. */
async function fight() {
  const w = s.world.war, name = C.LANDS[w.id].name, k = W.might(s) / (W.might(s) + W.enemy(s)); panel = null;
  const score = await play(app, ['battle', 'field'], (m) => portrait(s.who, look({ mood: m })), { secs: 2.8 + 4 * k, gap: 1.3 + 1.1 * k }), by = W.battle(s, score); save(); panel = 'politics'; sel.land = w.id; draw();
  await ask(`<div class="stand ${by > 0 ? 'gold' : ''}">${bust(s.who, look({ mood: 15 + score * 80 }))}</div><h2>${by > 9 ? 'A clear victory' : by > 0 ? 'You gained ground' : by ? 'You were pushed back' : 'Nobody moved'}</h2><p>The front against ${name} is at ${Math.round(w.front)}%, ${by >= 0 ? 'up' : 'down'} ${Math.abs(by)}. It moves again on Monday.</p>`, [['ok', 'Continue']], 'start');
}
/** The end of the map: chains, a new order, or later. */
async function decide() {
  s.crown = false; const f = usd(R.gift(s));
  const v = await ask(`<div class="stand gold">${bust(s.who, look({ mood: 60 }))}</div><h2>What now?</h2><p>The whole world answers to you. What happens to it is up to one person.</p><div class="fork"><div><b>A new world order</b>Give away ${f}, free every country, and keep ${C.ERA.share * 100}% of what they earn, for good.</div><div><b>Chains</b>Enslave them all and take ten times the tribute, for as long as they let you.</div></div>`, [['order', 'Free the world'], ['chains', 'Enslave it', 'red'], ['later', 'Not yet', 'pale']], 'start three');
  if (v === 'order' && await sure('Free the world?', `Your companies, stocks, rentals and all but ${usd(C.ERA.keep)} of your cash go to the people. You leave office. You keep your home and everything you bought for show, and about $10B a week comes in.`, 'Sign it')) { R.newOrder(s); sel.land = 'home'; panel = 'politics'; }
  else if (v === 'chains' && await sure('Enslave the world?', `People do not stay in chains. When they rise they will kill you${s.kid ? ` and banish ${esc(s.kid.name)}` : ''}, and there is no way back from this.`, 'Do it')) { R.enslave(s); sel.land = 'home'; panel = 'politics'; }
}
async function matter() {
  const q = Q.matterText(s), m = s.matter.kind;
  const line = Q.answerMatter(s, await ask(`<div class="stand">${bust(s.who, look(m === 'accuse' ? { mood: 25 } : {}))}</div><h2>${q.title}</h2><p class="tale">${q.text}</p>${q.hint ? `<p class="soft">${q.hint}</p>` : ''}`, [['a', q.a[0], '', q.a[1] > s.clean], ['b', q.b[0], 'pale']], 'start') === 'a'); if (line) toast(line);
}
async function event() {
  const e = C.EVENTS[s.event], b = (k) => { const [l, cash] = e[k]; return [k, l, k === 'a' ? '' : 'pale', k === 'a' && -cash > s.clean]; };
  L.answer(s, await ask(`<div class="stand">${bust(s.who, look())}${/cat|dog/.test(s.event) ? `<svg class="pet" viewBox="-36 -46 70 50">${pet(s.event)}</svg>` : ''}</div><p class="tale">${e.text.replaceAll('{p}', s.partner?.name)}</p>`, [b('a'), b('b')], 'start'));
}

// ---- actions
async function shift(task) {
  if (!L.tasks(s).includes(task)) return;
  outdoors(); await walk(P0(task === 'job' ? 'work' : 'crime'));
  const j = task === 'job' ? L.job(s) : null, game = L.gameFor(s, task), a = about(game), face = (m) => portrait(s.who, { mood: m, job: j });
  if (!met(game) && await ask(`<div class="stand">${bust(s.who, look({ job: j }))}</div><h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Start'], ['n', 'Not yet', 'pale']], 'start') !== 'y') return;
  const score = await play(app, game, face, { brief: true }); const pay = task === 'job' ? L.work(s, score) : L.runOp(s, task, score); save();
  const stars = score >= .95 ? 3 : score >= .7 ? 2 : score >= .4 ? 1 : 0;
  draw();
  if (stars && !(j && L.weekday(s) === 4)) return toast(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ${usd(pay)} ${j ? 'earned, paid on Friday' : Sk.stocked(s) ? 'more on the shelf' : 'in dirty cash, paid on Monday'}${stars === 3 && j ? ', tip included' : ''}`);
  await ask(`<div class="stand">${bust(s.who, look({ mood: 15 + score * 80, job: j }))}</div><div class="stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map((n) => `<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.800 7.400.9-5.500 5.100 1.500 7.300L12 18l-6.600 3.600 1.500-7.300L1.400 9.200l7.400-.9z" fill="${n <= stars ? '#dba04f' : '#33454a'}"/></svg>`).join('')}</div><h2>${['Rough one', 'Got through it', 'Good work', 'Perfect'][stars]}</h2><p>${j ? `${usd(pay)} earned${stars === 3 ? ', tip included' : ''}.${L.weekday(s) === 4 ? ' It’s payday: the week’s money is in the bank.' : ''}` : `${usd(pay)} ${Sk.stocked(s) ? 'more on the shelf.' : 'in dirty cash, paid on Monday.'}${score < C.SLOPPY.below ? ' It was sloppy, so Monday’s bust risk went up.' : ''}`}</p>`, [['ok', 'Continue']], 'start');
}
async function offer() {
  const d = s.offer; E.answerDeal(s, await ask(`<div class="stand">${bust(s.who, look())}</div><h2>An offer</h2><p>Someone wants ${usd(d.stake)} from you for ${d.name}. It settles in a week.</p><p>Three in ten more than double. One in ten disappears.</p>`, [['y', `Put in ${usd(d.stake)}`, '', d.stake > s.clean], ['n', 'Pass', 'pale']], 'start') === 'y');
}
async function honour() { // a net worth milestone, once each
  const m = !s.over && !s.casino.inside && L.milestone(s); if (!m) return; save();
  const last = m[0] === 1e12;
  await ask(`<div class="stand gold">${bust(s.who, look({ mood: 90 }))}</div><h2>${m[1]}</h2><p>${last ? `${esc(s.who.name)} started with ${usd(s.roll ? C.START.employed : C.START.unemployed)} and a spin of the wheel. ${L.week(s)} weeks, ${s.stats.shifts} shifts and ${s.things.length} very expensive things later, there is no bigger number.${s.pol ? ' Only power is left.' : ''}` : `${esc(s.who.name)} is worth ${usd(m[0])}. Week ${L.week(s)}.${m[0] === C.POLITICS.worth && !s.pol && E.level(s) < C.POLITICS.level ? ` Get your Motion up to ${C.MOTION[C.POLITICS.level].name.toLowerCase()} and politics opens.` : ''}`}</p>`, [['ok', last ? 'Keep living' : 'Keep going']], 'start');
}
async function night(v) {
  if (W.canFight(s) && L.weekday(s) === 6 && await ask(`<h2>The front is waiting</h2><p>You have not led this week’s battle against ${C.LANDS[s.world.war.id].name}. Leave it, and only the armies decide.</p>`, [['y', 'Lead the battle', 'red'], ['n', 'Leave it to the generals', 'pale']]) === 'y') { await fight(); return; }
  if (v !== 'spent' && !Ck.canBed(s)) throw new Error('You are wide awake. Bed is for after 6, or once your free hours are gone.');
  if (v === '' && Ck.on(s) && L.tasks(s).length && !await sure('Turn in now?', `${cap(L.tasks(s).map(cap2).join(' and '))} ${L.tasks(s).length > 1 ? 'are' : 'is'} not done. Sleep now and you are not paid for it${L.tasks(s).includes('job') ? ', and your boss remembers' : ''}.`, 'Sleep anyway')) return;
  if (PAPER && Fk.due(s)) await walkHome();
  const spent = v === 'spent', outside = spent && out; if (spent) v = '';
  const was = s.office; L.sleep(s); const rough = spent ? Ck.rough(s, outside) : 0;
  if (s.office && !was) { sel.land = 'home'; panel = null; } else if (!s.office && was && panel === 'politics') panel = null;
  save(); homeAgain(); if (s.where) { insAt = 'hotel'; rmk = 'back'; ins = { x: 330, y: 420 }; } else if (roomy() || (PAPER && hasRoom(s))) { insAt = 'home'; rmk = 'bed'; ins = { x: 330, y: 420 }; }
  modal.innerHTML = `<div class="night"><h2>${C.DAYS[L.weekday(s)]}</h2><p>${spent ? (outside ? `You wake up on a bench.${rough ? ` ${usd(rough)} is missing.` : ''}` : 'You slept in your shoes.') : s.saga ? Sg.dateAt(s.day) : `Week ${L.week(s)}`}</p></div>`; draw(); await wait(spent ? 2200 : calm() ? 300 : 900); modal.innerHTML = '';
  const news = s.log.filter((l) => l.day === s.day);
  if (news.length && L.weekday(s) === 0 && !s.over) await ask(`<h2>Monday morning</h2><div class="list">${news.slice(0, 8).map((l) => `<div><span>${esc(l.text)}</span>${amt(l.amount, l.kind)}</div>`).join('')}</div>${news.length > 8 ? `<p>${news.length - 8} more in your feed.</p>` : ''}`, [['ok', 'Start the week']]);
}
/** Points a panel at the thing you most likely opened it for. */
function ready(v) {
  if (v === 'bunker') sel.bk = ''; if (v === 'crime') { sel.side = 'jobs'; const cur = s.ops.drug?.tier || s.ops.gun?.tier; if (cur) sel.op = cur; }
  if (v === 'move') sel.home = Math.min(4, s.home + 1); if (v === 'firms' && !s.quit) sel.firm = 'truck';
  if (v === 'motion') { const ids = Object.keys(C.THINGS), k = Math.max(0, ids.findIndex((x) => !s.things.includes(x))); sel.page = Math.floor(k / 6); sel.thing = ids[k]; }
}
const choose = async (title, list, cls = 'start answer') => { const v = await ask(`<h2>${title}</h2>`, [...list.map(([k, n, sub, hot]) => [k, `${n}${sub ? `<small>${sub}</small>` : ''}`, hot ? 'hot' : 'pale']), ['', 'Never mind', 'pale none']], cls); return v; };
const menuList = () => [...places().filter(([v]) => v !== 'stocks' || s.market), ['evening', 'Evening', s.evening ? 'Settled in' : 'What to do tonight'], ['bills', 'Bills', L.billsTotal(s) ? usd(Math.ceil(L.billsTotal(s))) : 'Paid'], ['people', 'Contacts', 'Call someone'], ['page', 'Your page', count(s.page.followers)], ...(s.partner || s.kid ? [['family', 'Family', s.partner?.name || s.kid.name]] : []), ['me', 'You', 'Character sheet'], ['move', 'Move house', 'Somewhere better'], ...(s.saga ? [PAPER ? ['chapter', 'What is next', s.saga.ch < 6 ? `Dig for ${nice(Sg.digPrice(s))}` : 'The city'] : ['chapter', 'Your chapter', s.saga.knock ? 'An offer is waiting' : 'Goals and offers'], ...(s.saga.ch > 1 ? [['motion', PAPER ? 'Motion store' : 'Motion', C.MOTION[E.level(s)].name]] : []), ...(PAPER ? [['media', 'Media agency', Sh.pushed(s) ? 'Campaign running' : 'Grow your page'], ['pawn', 'Pawn shop', s.pawn ? 'Holding something of yours' : 'Sell, pawn, bargains']] : [])] : [])];
/** What each object in a building opens: a panel, and the tab to show in it. */
const OPENS = {
  casino: {}, work: { boss: ['work'], keys: ['firms'], meeting: ['work'], exec: ['firms'], caseboard: ['crime', 'fed', 'case'], files: ['crime', 'fed', 'case'], ops: ['crime', 'fed', 'ops'], force: ['crime', 'fed', 'force'], evid: ['crime', 'fed', 'badge'] }, bank: { ticker: ['stocks'], capital: ['politics'], teller: ['bills'] },
  crime: { hatch: ['bunker'], caseboard: ['crime', 'fed', 'case'], files: ['crime', 'fed', 'case'], evid: ['crime', 'fed', 'badge'], bench: ['crime', 'side', 'jobs'], scores: ['crime', 'side', 'scores'], map: ['crime', 'side', 'turf'], fort: ['crime', 'side', 'fort'], heist: ['crime', 'side', 'heist'], men: ['crime', 'side', 'men'], rackets: ['crime', 'side', 'rackets'], tools: ['crime', 'side', 'up'] },
  box: { ring: ['box'], trainer: ['box'], bag: ['box'], desk1: ['box'] }, property: { listings: ['property'], keywall: ['property'], model: ['move'] },
  store: { till: ['motion'] }, media: { studio: ['page'], brands: ['media'], pitch: ['media'] }, pawn: { shelf1: ['curio'], window: ['pawn'], safe: ['pawn'], till: ['pawn'] },
  hq: { hatch: ['bunker'], caseboard: ['crime', 'fed', 'case'], files: ['crime', 'fed', 'case'], evid: ['crime', 'fed', 'badge'], bench: ['crime', 'side', 'jobs'], scores: ['crime', 'side', 'scores'], map: ['crime', 'side', 'turf'], fort: ['crime', 'side', 'fort'], heist: ['crime', 'side', 'heist'], gang: ['crime', 'side', 'men'], rackets: ['crime', 'side', 'rackets'], tools: ['crime', 'side', 'up'], work: ['hq', 'hq', 'work'], visitor: ['chapter'], rivals: ['hq', 'hq', 'others'], letters: ['hq', 'hq', 'past'], drawer: ['hq', 'hq', 'dirt'], men: ['hq', 'hq', 'team'], phones: ['hq', 'hq', 'powers'], chairs: ['hq', 'hq', 'seats'], world: ['hq', 'hq', 'map'], throne: ['hq', 'hq', 'chair'] },
};
/** Sits down at the casino: at one game, or at the board of all of them. */
const sit = async (game) => { K.enter(s, inTown() && at === 'casino' && rmk === 'high'); draw(); if (game) await T.act(s, 'game', game, draw, save); };
const chips = (g) => (!g ? '' : [g.cash && `${amt(g.cash)}`, g.mood && `Mood ${g.mood > 0 ? '+' : '−'}${Math.abs(g.mood)}`, g.stress && `Stress ${g.stress > 0 ? '+' : '−'}${Math.abs(g.stress)}`].filter(Boolean).map((x) => `<span>${x}</span>`).join(''));
/** Plays a little scene, then shows what came of it. */
const scene = async (id) => { save(); await playScene(id, modal, app, { you: s.who, look: look(), omen: id === 'fortune' ? Vn.omen(s) : '', chips, fin: (i) => { const r = Vn.endScene(s, id, i); save(); return r; } }); };
const say2 = async (art, title, text, got) => ask(`${art ? `<div class="stand">${art}</div>` : ''}<h2>${esc(title)}</h2><p class="tale">${esc(text)}</p>${got ? `<div class="tally">${chips(got)}</div>` : ''}`, [['ok', 'Continue']], 'start');
/** Touching something in a shop, a stranger's house, or a place with your name on it. */
async function venue(k) {
  if (/^house/.test(at)) {
    const n = +at.slice(5), h = Vn.household(s, n), them = () => bust(who(h.who), { mood: 55 });
    if (k === 'odd') return say2('', 'On the wall', h.odd); if (k === 'sit') return toast(['It is still warm.', 'You sit down. Nobody stops you.', 'There is a cat in it. The cat was here first.'][n % 3]);
    if (k === 'person' && Ck.on(s) && s.clock >= 1320) return say2(them(), Ck.clockOf(s.clock), 'They look at you. They look at the clock. They shut the door, and you hear the chain.');
    if (k === 'person') { const r = Vn.knock(s, n); return say2(them(), 'At the door', r.line, r.got); }
    if (h.done) return toast('You have been through these.'); if (!await sure('Go through the drawers?', `Nobody is in. A ${Math.round(Vn.stealOdds(s) * 100)}% chance that it stays that way. If not, there is a fine on Sunday.`, 'Open them')) return; const r = Vn.rummage(s, n); return say2(r.ok ? '' : them(), r.ok ? `${usd(r.x)}, dirty` : 'Caught', r.line);
  }
  if (/^firm-/.test(at)) { sel.firm = at.slice(5); panel = 'firms'; if (k === 'books' || k === 'run') { panel = 'biz'; sel.biz = k === 'books' ? 'books' : 'run'; } return; }
  if (/^let-/.test(at)) { const p = s.props.find((q) => 'let-' + q.id === at); if (!p) return outdoors(); if (k === 'tenant' && !p.broken) return toast(['“The rent is on the table. So is my cat.”', '“It is a lovely place. The wall hums, but it is a lovely wall.”', '“You own this? You look like you live here.”'][(s.day + p.id) % 3]); sel.prop = p.type; sel.nth = s.props.filter((q) => q.type === p.type).indexOf(p); panel = 'property'; return; }
  const v = Vn.venueOf(at); if (k === 'keep') return toast(v.say[(s.day + s.hours) % v.say.length]); if (k === 'odd') return toast('It is very good marble. It does not know you.'); if (k === 'shelf') { panel = 'shop'; return; }
  const id = k.slice(3), a = v.acts.find((q) => q.id === id), no = Vn.noAct(s, a);
  if (DOORS[a.ui]) return DOORS[a.ui](s, tools2);
  if (AWAY[a.ui]) return AWAY[a.ui]();
  if (a.ui === 'restyle') return ACT.restyle(''); if (a.ui === 'wanted') return toast(s.record ? 'Third from the left. It is not even your bad side.' : 'Your photograph is not on the wall. You check twice.');
  if (a.ui === 'ride') { const to = await choose('Where to?', Tn.sites(s).filter((q) => q.main).map((q) => [q.id, q.name])); if (!to) return; Vn.fare(s); at = null; out = true; me = Pat(to); toast('He took the bridge. Both ways.'); return; }
  if (a.ui === 'doctor') { L.evening(s, 'doctor'); return toast(C.EVENINGS.doctor.line); }
  if (a.ui === 'rinse') { const x = Vn.rinseRoom(s); if (x < 1) return toast('He looks at your pockets, and shakes his head.'); if (await sure('Machine six?', `He runs ${usd(x)} of your dirty cash through machine six, and keeps ${Vn.RINSE.cut * 100}%. Once a week.`, 'Put it in')) toast(`${usd(Vn.rinse(s))}, clean and warm.`); return; }
  if (no) return toast(no); if (a.hours && !await sure(a.label + '?', `${Vn.price(s, a) ? usd(Vn.price(s, a)) + ', and ' : ''}${a.hours === 1 ? 'an hour' : a.hours + ' hours'} of your evening.`, 'Go on')) return;
  const r = Vn.visit(s, at, id); if (r.scene) await scene(r.scene); else if (r.got) await say2('', a.label, r.line, r.got); else toast(r.line);
}
const pctOf = (x) => Math.round(x * 100) + '%';
/** What the doors in the Capital and the Harbour need from this page. */
const tools2 = { ask, choose, sure, toast, say2, inside, save, draw: () => draw(), bust, look, usd, pct: pctOf, pic: (icon) => `<div class="big-good">${goodPic('', icon)}</div>`, face: (id, m = 40) => `<div class="stand night-in">${bust(KEEPERS[id], { mood: m })}</div>`, open: (p) => { panel = p; }, gone: (id = 'terminal') => { at = null; insAt = null; out = true; me = Pat(id); save(); draw(); }, trouble: () => troubleHere(), faces: KEEPERS, stranger: (n) => who(n % 12) };
/** What the people behind foreign counters do for you, and the desk at the airport. */
const AWAY = {
  async fly() {
    if (s.bay.sailed && Ab.abroad(s)) return DOORS.sail(s, tools2);
    const no = Ab.whyNot(s), here = s.where; if (no) return say2(bust(KEEPERS.terminal, { mood: 35 }), 'Departures', no);
    const to = await choose(here === 'airport' ? 'Departures' : 'Where next?', [...(here === 'airport' ? [] : [['home', 'Home', 'Your ticket is already paid', true]]), ...Object.keys(Ab.PLACES).filter((k) => k !== here).map((k) => [k, C.LANDS[k].name, `${usd(Ab.ticket(k))} return${Ab.trouble(s, k) ? '. Trouble there' : s.abroad.routes[k] || s.abroad.ties.includes(k) || Ab.villasOf(s, k).length ? '. You have business there' : s.abroad.been[k] ? '. You have been' : ''}`])], 'start answer flights'); if (!to) return;
    const r = Ab.fly(s, to); at = null; insAt = null; out = true; me = Pat('terminal'); save(); const P = Ab.PLACES[to];
    if (r.first) await ask(`<h2>${P.city}</h2><p class="step2">${C.LANDS[to].name}</p><p class="tale">${P.line}</p>`, [['ok', 'Walk out into it']], 'start'); else if (!Ab.abroad(s) || !Ab.trouble(s, to)) toast(to === 'home' ? 'Home. It is smaller than you left it.' : `${P.city}. They stamp the page and look at your shoes.`);
    if (Ab.abroad(s) && Ab.trouble(s, to)) { draw(); await troubleHere(); }
  },
  async bed() { if (!Ck.canBed(s)) return toast('Bed is for after 6, or once your free hours are gone.'); if (L.billsNight(s)) { panel = 'bills'; return; } return night(''); },
  async route() {
    const id = s.where, P = Ab.PLACES[id], r = s.abroad.routes[id], no = Ab.noRoute(s, id), c = Ab.routeCost(s, id), next = Ab.routePays(s, id, { level: (r?.level || 0) + 1, terms: r?.terms || 1 }), him = `<div class="stand night-in">${bust(KEEPERS.freight, { mood: 40 })}</div>`;
    const text = `${r ? `<p>Your line through here pays about <b class="dirty-t">${usd(Ab.routePays(s, id))}</b> a week, dirty.</p>` : `<p>${P.man} moves ${P.goods}. Yours could go in the same crates.</p>`}${c ? `<p>${r ? 'More crates' : 'A line'}: <b>${usd(c)}</b> up front, for about <b class="dirty-t">${usd(next)}</b> a week. Customs takes a week’s worth now and then.</p><p class="soft">Pack a crate first. Do it well and the terms are better.</p>` : ''}`;
    if (no) { await ask(`${him}<h2>${P.man}</h2>${text}<p><b>${no}</b></p>`, [['ok', 'Another time']], 'start'); return; }
    if (await ask(`${him}<h2>${P.man}</h2>${text}`, [['y', 'Pack a crate', 'gold'], ['', 'Not now', 'pale']], 'start') !== 'y') return;
    const x = await inside(['order', 'crate']); if (x === null) return; const got = Ab.openRoute(s, id, x); save(); toast(got ? `Done. About ${usd(Ab.routePays(s, id))} a week, on Mondays.` : 'He puts your money back in your pocket. Come back tomorrow.');
  },
  async tie() {
    const id = s.where, P = Ab.PLACES[id], inc = Math.max(0, firmIncome(s)), no = Ab.noTie(s, id, inc), fit = C.FIRMS[P.wants].name.toLowerCase(), have = s.abroad.ties.includes(id);
    const text = `<p>${have ? `Your office here adds <b>${pctOf(Ab.tieGain(s, id))}</b> to what every company you own makes.` : `An office here adds <b>${pctOf(Ab.tieGain(s, id))}</b> to what every company you own makes, for good. It costs <b>${usd(Ab.tieCost(id, inc))}</b>.`}</p><p>${s.firms[P.wants] ? `They like you: you own ${/^[aeiou]/.test(fit) ? 'an' : 'a'} ${fit}.` : `They are looking for ${/^[aeiou]/.test(fit) ? 'an' : 'a'} ${fit}. Own one, and this is worth ${pctOf(Ab.TIE.fit)}.`}</p><p class="soft">Offices abroad: ${s.abroad.ties.length} of 13, ${pctOf(Ab.reach(s) - 1)} in all.</p>`;
    if (no) { await ask(`<h2>${P.office}</h2>${text}${have ? '' : `<p><b>${no}</b></p>`}`, [['ok', 'Good day']], 'start'); return; }
    if (await ask(`<h2>${P.office}</h2>${text}`, [['y', 'Shake on it', 'gold'], ['', 'Not now', 'pale']], 'start') === 'y') { Ab.openTie(s, id, inc); toast(`You have an office in ${P.city}.`); }
  },
  trouble: () => troubleHere(),
  villa() { sel.prop = Ab.villa(s.where); sel.nth = 0; panel = 'property'; },
  async trinket() { const id = s.where, x = Gd.CURIOS[Ab.PLACES[id].curio], no = Ab.noMarket(s, id); if (await ask(`<div class="big-good">${goodPic('', x.icon)}</div><h2>${x.name}</h2><p>${usd(Ab.priceHere(s, id))}. They are common here. At the pawn shop at home, they are not.</p>${no ? `<p><b>${no}</b></p>` : ''}`, no ? [['ok', 'Close']] : [['y', 'Buy it', 'gold'], ['', 'Leave it', 'pale']], 'start') === 'y') toast(`${Ab.buyMarket(s, id)}: yours.`); },
};
/** Moving the stock: how much, who carries it, and whatever happens at the meeting. */
async function sellStock(slot) {
  const have = ['drug', 'gun'].filter((k) => s.ops[k] && Sk.pile(s, k) >= 1), nm = (k) => C.OPS[s.ops[k].tier].name, odd = (x) => `${Math.max(1, Math.round(x * 100))}%`; if (s.where) return toast('The stock is at home. This is not.'); if (!have.length) return toast('The shelves are empty. Make something first.');
  slot = have.includes(slot) ? slot : have.length > 1 ? await choose('Sell what?', have.map((k) => [k, nm(k), `${usd(Math.floor(Sk.pile(s, k)))} on the shelf`, true])) : have[0]; if (!slot) return;
  const k = await ask(`<h2>Sell the ${nm(slot).toLowerCase()}</h2><p><b>${usd(Math.floor(Sk.pile(s, slot)))}</b> on the shelf. The more you move at once, the more they pay, and the more people notice.</p>`, [...Object.entries(Sk.DEALS).map(([q, x]) => { const no = Sk.noDeal(s, slot, q); return [q, `${x.name}<small>${no || `Pays ${usd(Math.round(Sk.dealPays(s, slot, q)))}${x.x > 1 ? `, ${Math.round((x.x - 1) * 100)}% over street` : ''}. Police ${odd(Sk.dealRisk(s, slot, q))}`}</small>`, no ? 'pale' : 'hot', !!no]; }), ['', 'Keep it', 'pale none']], 'start answer'); if (!k) return;
  const x = Sk.DEALS[k], own = Fo.hand(s, 'stock') ? s.folk.team.find((t) => t.job === 'stock').id : null, games = Sk.gamesOf(s, k), yrs = Math.max(1, Math.round(B.opYears(s, slot) * x.share)), run = B.shielded(s);
  let buyer = null; { const l = Fo.buyers(s, k).slice(0, 4); if (l.length) { const b = await choose('Who is it for?', [...l.map((id) => [id, esc(Fo.person(id).name), `Pays ${usd(Math.round(Sk.dealPays(s, slot, k, null, id)))}. Police ${odd(Sk.dealRisk(s, slot, k, null, id))}. Trusts you ${Math.round(Fo.bond(s, id))}`, true]), ['any', 'Whoever turns up', `Pays ${usd(Math.round(Sk.dealPays(s, slot, k)))}. Police ${odd(Sk.dealRisk(s, slot, k))}`]]); if (!b) return; buyer = b === 'any' ? null : b; } }
  const v = await ask(`${buyer ? `<div class="stand">${bust(lookOf(buyer), { mood: 60 })}</div><h2>${esc(Fo.person(buyer).name)}</h2><p>${esc(Fo.person(buyer).role)}.</p>` : `<h2>${x.name}</h2><p>${x.line}</p>`}<p>${usd(Math.round(Sk.load(s, slot, k)))} of product for up to <b class="dirty-t">${usd(Math.round(Sk.dealPays(s, slot, k, null, buyer)))}</b> dirty, tonight.</p><p>About <b>${odd(Sk.dealRisk(s, slot, k, null, buyer))}</b> chance of police, less if you play it well. Caught is <b class="red-t">${yrs} year${yrs > 1 ? 's' : ''}</b> and the whole load.</p>${games.length > 1 ? `<p class="soft">${games.length === 2 ? 'Two' : 'Three'} parts, scored together.</p>` : ''}`, [['me', `Go yourself${run ? '<small>No cut to pay</small>' : ''}`, 'red'], ...(run ? [['run', `Send a runner<small>${usd(Math.round(Sk.dealPays(s, slot, k, 'run', buyer) * L.quality(B.stepOf(s, 'run').does)))}, police ${odd(Sk.riskAfter(Sk.dealRisk(s, slot, k, 'run', buyer), B.stepOf(s, 'run').does))}, and they take the fall</small>`, 'gold']] : []), ...(own ? [['own', `Send ${esc(first(own))}<small>${usd(Math.round(Sk.dealPays(s, slot, k, 'own', buyer) * L.quality(Fo.hand(s, 'stock'))))}, no cut, and nobody gets caught</small>`, 'gold']] : []), ['', 'Not this one', 'pale']], run || own ? 'start answer' : 'start'); if (!v) return;
  let score = v; if (v === 'me') { for (const g of games) if (!met(g)) { const a = about(g); await ask(`<h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Ready']], 'start'); } const at0 = panel; panel = null; score = 0; for (const g of games) score += await play(app, g, (m) => portrait(s.who, look({ mood: m })), { brief: true, hard: Sk.levelOf(k) }); score /= games.length; panel = at0; }
  const r = Sk.sell(s, slot, k, score, buyer); save(); draw(); const trap = r.who ? ` <b>${esc(r.who)} was police the whole time.</b>` : ''; if (r.how === 'sold' && (Sk.levelOf(k) < 2 || v !== 'me')) return toast(`Sold. ${usd(r.got)} dirty.`); if (r.how === 'runner') { if (r.who) toast(`${r.who} was police the whole time.`); return; } if (r.how === 'lost') return ask(`<h2>The load is gone</h2><p>The police were waiting.${trap} ${esc(first(own))} walked away, said nothing to anybody, and is already sorry about the van.</p>`, [['ok', 'Continue']], 'start'); // the cell has its own page
  await ask(`<div class="stand ${r.got ? 'gold' : 'night-in'}">${bust(s.who, look({ mood: r.got ? 92 : 8 }))}</div><h2>${{ sold: 'Sold', spoiled: 'It fell apart', caught: 'It was the police' }[r.how]}</h2><p>${{ sold: `${k === 'ship' ? 'The boat had no name and neither did they.' : 'He counted it twice and did not smile once.'} <b class="dirty-t">${usd(r.got)}</b>, dirty, in your hands.`, spoiled: `You ran, and ${usd(r.goods)} of it did not. The rest is back on the shelf.`, caught: `${usd(r.goods)} of stock is gone, a ${usd(r.fine || 0)} fine lands on Sunday’s bills, and there is a charge with your name on it: ${r.years} year${r.years > 1 ? 's' : ''}.${trap}` }[r.how]}</p>`, [['ok', 'Continue']], 'start');
}
/** Somebody with a name and an opinion. How you talk to them is most of it. */
async function meet(id) {
  const p = Fo.person(id), q = s.folk.met[id], face = (m) => `<div class="stand">${bust(lookOf(id), { mood: m })}</div>`; if (Fo.spokeToday(s, id) || Fo.trustee(s, id)) return say2(bust(lookOf(id), { mood: 60 }), p.name, `“${p.says[(q?.n || 0) % 2]}”`);
  const tone = await ask(`${face(q ? 30 + q.bond * .6 : 40)}<h2>${esc(p.name)}</h2><p>${esc(p.role)}.${q ? ` Trusts you ${Math.round(q.bond)} of 100.` : ''}${p.at !== Fo.standing(s) ? ` A long way from ${esc(Fo.townOf(p.at))}.` : ''}</p>`, [...Object.entries(Fo.TONES).map(([k, [n, sub]]) => [k, `${n}<small>${q?.right === k ? 'They liked this last time' : sub}</small>`, 'pale']), ['', 'Keep walking', 'pale none']], 'start answer'); if (!tone) return;
  const r = Fo.talk(s, id, tone); if (r.right) s.folk.met[id].right = tone; save();
  await ask(`${face(r.right ? 85 : 35)}<h2>${esc(p.name)}</h2><p class="tale">${/^\(/.test(r.line) ? r.line : `“${esc(r.line)}”`}</p><p>${r.right ? 'That went well.' : 'It was polite.'} Trusts you <b>${Math.round(Fo.bond(s, id))}</b> of 100.${r.number ? ` <b>${esc(first(id))} gave you a number.</b>${p.buys ? ' They buy, too.' : ''}` : ''}</p>${r.turned ? `<p><b>“I should tell you something. I am police.”</b> A long pause. “I would rather be yours.” Their money is clean from here on, and so are their visits.</p>` : ''}`, [['ok', 'Continue']], 'start');
}
/** This week's work at the prison: Marlow's runs, or somebody to bring out. */
async function prisonRun() {
  const row = (k) => { const x = Fn.job(s, k), no = Fn.locked(s, k); return [k, x.man ? x.man.name : x.name, no || `${usd(Fn.runPay(s, k))}${k === 'load' ? ` for ${usd(Fn.stock(s))} of product` : ''}. Caught is ${Fn.term(x.years)}`, !no]; }, bar = `<p class="soft">Marlow trusts you ${Fn.trust(s)} of 100</p><div class="mood"><i style="width:${Fn.trust(s)}%"></i></div>`;
  let id = await ask(`<h2>Prison runs</h2>${bar}${s.fence.ran === L.week(s) ? '<p><b>This week’s run is done.</b></p>' : ''}`, [...Object.keys(Fn.RUNS), 'out'].map((k) => { if (k !== 'out') { const [, n, sub, hot] = row(k); return [k, `${n}<small>${sub}</small>`, hot ? 'hot' : 'pale']; } const ok = !Fn.locked(s, Fn.contracts(s)[0]); return [k, `Bring somebody out<small>${ok ? 'Three contracts a week. The best pay, the worst odds' : Fn.locked(s, Fn.contracts(s)[0])}</small>`, ok ? 'hot' : 'pale']; }).concat([['', 'Never mind', 'pale none']]), 'start answer'); if (!id) return;
  if (id === 'out') { id = await choose('Who comes out?', Fn.contracts(s).map(row)); if (!id) return; }
  const x = Fn.job(s, id), no = Fn.noRun(s, id); if (no) return toast(no); const pay = usd(Fn.runPay(s, id)), art = x.man ? `<div class="stand night-in">${bust(who([...id].reduce((t, c) => t + c.charCodeAt(0), 0)), { mood: 25 })}</div>` : '';
  if (await ask(`${art}<h2>${x.name}</h2><p>${x.line}</p><p>The kit is <b>${usd(Fn.kit(s, id))}</b>. It pays <b class="dirty-t">${pay}</b> on Monday. If it goes badly you lose ${x.man ? 'them' : 'the goods'}. If it goes terribly it is <b class="red-t">${Fn.term(x.years)}</b>.</p><p class="soft">${x.games.length > 1 ? `${x.games.length === 2 ? 'Two' : 'Three'} parts, scored together. ` : ''}One run a week, and no second try.</p>`, [['y', 'Do it', 'red'], ['', 'Not this one', 'pale']], 'start') !== 'y') return;
  for (const g of x.games) if (!met(g)) { const a = about(g); await ask(`<h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Ready']], 'start'); }
  Fn.begin(s, id); save(); const at0 = panel; panel = null; let score = 0; for (const g of x.games) score += await play(app, g, (m) => portrait(s.who, look({ mood: m })), { brief: true }); panel = at0; const r = Fn.finish(s, id, score / x.games.length); save(); draw();
  await ask(`<div class="stand ${r.got ? 'gold' : 'night-in'}">${bust(s.who, look({ mood: r.got ? 90 : 10 }))}</div><h2>${{ clean: 'Like it never happened', good: x.man ? 'Out' : 'It is in', lost: 'Gone', caught: 'Stay where you are' }[r.how]}</h2>${r.after ? `<p>${r.after}</p>` : ''}<p>${{ clean: `Not a sound. ${usd(r.got)} dirty on Monday, with a fifth on top for the quiet.`, good: `${usd(r.got)} dirty on Monday.${x.man ? '' : ' Marlow sends his regards, on toilet paper.'}`, lost: x.man ? 'A siren, and they ran the wrong way. You drive home with the lights off and an empty seat.' : 'The goods are gone and nobody got a good look at you. You drive home with the lights off.', caught: `The lights stop moving, and they are all on you. ${Fn.term(r.years)[0].toUpperCase() + Fn.term(r.years).slice(1)}, it says on the paper.` }[r.how]}</p><p class="soft">Marlow trusts you ${Fn.trust(s)} of 100.</p>`, [['ok', 'Continue']], 'start');
}
/** Whatever is wrong in the country you are standing in, and what you can do about it. */
async function troubleHere() {
  const id = s.where, x = Ab.TROUBLES[id], q = Ab.trouble(s, id), name = C.LANDS[id].name;
  if (!q) return say2(bust(KEEPERS.tavern, { mood: 60 }), 'Local news', Ab.holdings(s, id) ? 'Quiet, he says. Your name keeps it that way. He adds that names fade, if nobody sees the face for a few weeks.' : 'Quiet, he says. Nobody here has heard of you. He makes it sound like good luck.');
  const no = Ab.noTry(s, id), hand = Ab.HANDS[x.kind], c = Ab.fee(s, id, false), him = `<div class="stand night-in">${bust(who(x.who.length * 3), { mood: 12 })}</div>`, left = Ab.TROUBLE.worse - q.weeks % Ab.TROUBLE.worse;
  const v = await ask(`${him}<h2>${x.who}</h2><p>${x.line}</p><p>Nothing you own in ${name} pays until this is settled. In ${left} week${left > 1 ? 's' : ''} you lose something for good.</p>${no ? `<p><b>${no}</b></p>` : ''}`, [...(hand ? [['hand', `${hand[0]}<small>A quick game, and free</small>`, no ? 'pale' : 'red', !!no]] : []), ['talk', `Talk to them<small>Charm, ${pctOf(Ab.talkOdds(s, id))}</small>`, no ? 'pale' : '', !!no], ['pay', `Pay them ${usd(c)}<small>Certain</small>`, 'pale', s.clean < c], ['', 'Later', 'pale none']], 'start answer'); if (!v) return;
  if (v === 'pay') { Ab.payOff(s, id); save(); toast(`${name} is open again.`); return; }
  let won; if (v === 'talk') won = Ab.talkDown(s, id); else { const g = hand[1][0]; if (!met(g)) { const a = about(g); await ask(`<h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Ready']], 'start'); } won = Ab.byHand(s, id, await play(app, g, (m) => portrait(s.who, look({ mood: m })), { brief: true })); } save(); draw();
  await ask(`<div class="stand ${won ? 'gold' : ''}">${bust(s.who, look({ mood: won ? 88 : 12 }))}</div><h2>${won ? 'Settled' : 'Not today'}</h2><p>${won ? `${name} is yours again, and it will stay quiet for a good while. They have told their children about you.` : 'They are still there, and now they are laughing. Try again tomorrow, or pay.'}</p>`, [['ok', 'Continue']], 'start');
}
/** The man at the rope: what it takes, or the way in. True when you go through. */
async function host() {
  const him = `<div class="stand night-in">${bust(Gm.HOST, { mood: 45, suit: true })}</div>`, H = C.HIGH, q = s.high, top = usd(K.floorMax(s) * H.bet);
  if (K.canJoin(s)) { await ask(`${him}<h2>“We have been watching you.”</h2><p>“In a good way. Mostly.” He unhooks the rope. Tables in here take up to <b>${top}</b> a round, and nobody asks you to leave until you are up <b>${usd(K.floorMax(s) * C.WATCH * H.watch)}</b> in a night.</p><p>Your name is good at every casino from now on.</p>`, [['y', 'Walk in', 'gold']], 'start'); K.join(s); save(); return true; }
  if (K.isHigh(s)) return await ask(`${him}<h2>“Good evening.”</h2><p>He does not look at the list. Up to <b>${top}</b> a round in here.</p>`, [['y', 'Go in', 'gold'], ['', 'Not now', 'pale']], 'start') === 'y';
  const bar = (have, need, text) => `<div class="mood"><i style="width:${Math.min(100, have / need * 100)}%"></i></div><p>${text}</p>`;
  await ask(`${him}<h2>“Members only.”</h2><p>He would like to know you are serious. High limits means up to <b>${top}</b> a round.</p>${bar(q.n, H.rounds, `<b>${Math.min(q.n, H.rounds)} of ${H.rounds}</b> bets placed, at any game`)}${bar(q.w, H.limits, `<b>${usd(Math.floor(Math.min(q.w, H.limits) * K.floorMax(s)))} of ${usd(H.limits * K.floorMax(s))}</b> put on the table, won or lost`)}`, [['ok', 'Back to the floor']], 'start'); return false;
}
/** The main event: back somebody, take a seat, or both. */
async function mainEvent() {
  const f = Ev.fixture(s), days = Ev.daysTo(s); if (days || s.sport?.day === s.day) return ask(`<h2>${days ? f.name : 'That was tonight'}</h2><p>${days ? `In ${days} day${days > 1 ? 's' : ''}: ${f.sides.map((x) => esc(x.name)).join(f.sides.length > 2 ? ', ' : ' against ')}.` : `${esc(s.sport.won)} won.`} There is a main event every ${C.EVERY} days.</p>`, [['ok', 'Close']]);
  let side = null, amount = 0; const v = await choose(`Tonight: ${f.name.toLowerCase()}`, [...f.sides.map((x, i) => [String(i), `Back ${esc(x.name)}`, `Pays ${x.pays.toFixed(2)} for 1`]), ['seat', 'Just watch', `${usd(Ev.ticket(s))} and ${Ev.HOURS} hours`]]); if (!v) return;
  if (v !== 'seat') {
    side = +v; const most = Math.floor(Math.min(Ev.topBet(s), K.bankroll(s))); if (most < 1) return toast('You have nothing to bet with.');
    const list = [...new Set([most, Math.floor(most / 2), Math.floor(most / 5), Math.floor(most / 20)])].filter((x) => x >= 1); amount = +await choose(`How much on ${esc(f.sides[side].name)}?`, list.map((x) => [String(x), usd(x), `Wins ${usd(r2(x * (f.sides[side].pays - 1)))}`])); if (!amount) return;
  }
  const free = !L.tasks(s).length && !s.evening && L.hoursLeft(s) >= Ev.HOURS && s.clean - (side === null ? 0 : amount) >= Ev.ticket(s), seat = v === 'seat' || (free && await choose('Watch it from where?', [['seat', 'A seat by the action', `${usd(Ev.ticket(s))} and ${Ev.HOURS} hours. Good for the nerves.`], ['bar', 'The screens at the bar', 'Free']]) === 'seat');
  const r = Ev.attend(s, { side, amount, seat }); save();
  for (const [i, b] of f.beats.entries()) if (await ask(`<h2>${f.name}</h2><p class="step2">${i + 1} of ${f.beats.length}</p><p class="tale">${b}</p>`, [['ok', i + 1 < f.beats.length ? 'Go on' : 'Look'], ['skip', 'Skip to the result', 'pale']]) === 'skip') break;
  await ask(`<div class="stand ${r.net > 0 ? 'gold' : r.net < 0 ? 'night-in' : ''}">${bust(s.who, look({ mood: r.net < 0 ? 12 : 92 }))}</div><h2>${esc(f.sides[r.won].name)} won</h2><p>${side === null ? 'You shouted yourself hoarse for people who will never know it.' : r.net > 0 ? `You are up <b>${usd(r.net)}</b>.` : `That is <b>${usd(-r.net)}</b> gone.`}${seat ? ' +14 mood, -12 stress.' : ''}</p>`, [['ok', 'Continue']], 'start');
}
async function thing2(k) { // touching something in a building
  if (k === 'door') return outdoors(); if (!OPENS[at]) return venue(k);
  if (k === 'runs') return prisonRun(); if (k === 'stock') return sellStock();
  const o = OPENS[at][k]; if (o) { ready(o[0]); if (o[1]) sel[o[1]] = o[2]; if (k === 'work') sel.hq = Sg.openContracts(s) ? 'hits' : 'work'; panel = o[0]; return; }
  if (at === 'store') { const all = Object.keys(C.THINGS), kin = all.filter((x) => (k === 'Travel' ? ['Travel', 'Sport', 'Legacy'] : [k]).includes(C.THINGS[x].kind)), id = kin.find((x) => !s.things.includes(x)) || kin.at(-1); sel.thing = id; sel.page = Math.floor(all.indexOf(id) / 6); panel = 'motion'; return; }
  if (k === 'jobs') { panel = 'work'; return; }
  if (k === 'doorman') return toast(['“We like to see $100,000 and no boss.” He looks at your shoes.', '“You may look at the marble. The marble is free.”'][s.day % 2]);
  if (k === 'clock') return L.tasks(s).includes('job') ? shift('job') : toast('You are clocked out for today.');
  if (k === 'speed' || k === 'power' || k === 'guard') { if (!X.canDrill(s)) { panel = 'box'; return; } return drill(k); }
  if (k === 'board') { await ask(`<h2>Milestones</h2><div class="marks">${C.MARKS.map(([m, n], i) => `<span class="${i < s.mark ? 'got' : ''}">${n}</span>`).join('')}</div><p>You are worth ${usd(Math.round(L.netWorth(s)))}.</p>`, [['ok', 'Close']]); return; }
  if (at === 'casino' && k === 'sports' && inTown() && Ev.isEvent(s) && s.sport?.day !== s.day) { const v = await choose('The screens', [['big', Ev.fixture(s).name, 'Tonight only', true], ['book', 'The sports book', 'Tonight’s games']]); return v === 'big' ? mainEvent() : v ? sit('sports') : undefined; }
  if (at === 'casino' && (k === 'horses' || k === 'sports') && inTown() && darkDay(s)) return mainEvent();
  if (at === 'casino' && Gm.GAMES[k]) return sit(k);
  const pick = { house: ['House games', [['crash', 'Crash'], ['mines', 'Mines'], ['towers', 'Towers'], ['plinko', 'Plinko'], ['dice', 'Dice'], ['hilo', 'Hi-lo'], ['keno', 'Keno']]], cards: ['Card tables', [['blackjack', 'Blackjack'], ['baccarat', 'Baccarat'], ['war', 'War']]], book: ['The race book', [['horses', 'Horse races'], ['sports', 'Sports']]] }[k];
  if (pick) { const v = await choose(...pick); if (v) await sit(v); return; }
  if (k === 'cage') { const d = Math.floor(L.dirtyTotal(s)), q = Sg.quarter(s); if (await ask(`<h2>The cashier</h2><div class="list"><div><span>Clean cash</span><b>${usd(Math.floor(s.clean))}</b></div><div><span>Dirty cash</span><b class="dirty-t">${usd(d)}</b></div><div><span>Most you can bet a round</span><b>${usd(K.maxBet(s))}</b></div></div><p>${d ? `Dirty money buys chips here, and whatever you walk out with is clean. ` : ''}Win more than ${usd(K.watchLine(s))} in a night and ${q.casino} asks you to leave.</p>`, [['y', inTown() ? 'Find a game' : 'See every game'], ['n', 'Back', 'pale']]) === 'y') { if (!inTown()) return sit(); const v = await choose('Which one?', Object.entries(Gm.GAMES).map(([g, [n]]) => [g, n]), 'start answer pairs'); if (v) await reachFor(v); } }
}
/** Touching something in the room. */
async function object(k) { return roomy() ? reachFor(k) : object0(k); }
async function object0(k) {
  if (inside2()) return thing2(k);
  const inside1 = async (title, list) => { const v = await choose(title, list); if (!v) return; if (ACT[v]) await ACT[v](''); else await ACT.go(v); }, by = Object.fromEntries(places().map((x) => [x[0], x])), run = L.tasks(s).find((x) => x !== 'job');
  if (k === 'bottle') { const b = Gd.shown(s).bottle; if (await sure(`Open the ${Gd.GOODS[b.k].name.toLowerCase().replace('bottle of ', '')}?`, 'An hour of your evening, and part of your dignity.', 'Open it')) await scene(Vn.openBottle(s, b.id).scene); return; }
  if (k === 'door') outdoors(); if (k === 'mail') panel = 'bills'; if (k === 'couch') panel = 'home'; if (k === 'bed') { if (L.billsNight(s)) panel = 'bills'; else await night(''); }
  if (k === 'phone') await inside1('The phone', [['crime', 'Side jobs', run ? 'Run to do' : by.crime[2], !!run], ['people', 'Contacts', 'Call someone'], ['page', 'Your page', G.posted(s) ? count(s.page.followers) : 'Post today'], ...(s.saga ? [PAPER ? ['chapter', 'What is next', s.saga.ch < 6 ? `Dig for ${nice(Sg.digPrice(s))}` : 'The city'] : ['chapter', 'Your chapter', s.saga.knock ? 'Somebody wants an answer' : 'Goals', !!s.saga.knock], ...(s.saga.ch > 1 ? [['hq', 'Headquarters', Sv.hqLine(s), Sv.hqHot(s)]] : [])] : [])]);
  if (k === 'paper') await inside1('The newspaper', [['property', 'Rentals', by.property[2]], ['firms', 'Food truck', s.firms.truck ? 'Yours' : 'One for sale'], ['move', 'Homes', 'Somewhere better to live']]);
  if (k === 'closet') await inside1('The closet', [['motion', 'Motion', C.MOTION[E.level(s)].name], ['me', 'Character sheet', 'Skills, traits and goal'], ['restyle', 'New look', 'The mirror is honest']]);
  if (k === 'laptop') await inside1('The laptop', [['stocks', 'Stocks', by.stocks[2]], ['firms', 'Companies', by.firms[2], !!s.bizq], ['work', 'Deals', s.deals.length ? `${s.deals.length} running` : 'None running'], ...(s.pol ? [['politics', 'The capital', by.politics[2]]] : [])]);
  if (k === 'board') { const d = s.dirty, all = Math.floor(L.dirtyTotal(s)), row = (n, x) => (x >= 1 ? `<div><span>${n}</span><b class="dirty-t">${usd(Math.floor(x))}</b></div>` : ''); const v = await ask(`<h2>Under the floor</h2><div class="list">${row('Owed to you on Monday', L.owedDirty(s)) + row('From drugs', d.drug) + row('From guns', d.gun) + row('From everything else', d.loose) || '<div><span>Dust, and a receipt from 1994.</span></div>'}<div class="sum"><span>Dirty cash</span><b>${usd(all)}</b></div></div><p>${all ? 'It has to be washed before it pays for anything. The casino does it chip by chip. A company does it for a cut.' : 'Side jobs would fill it.'}</p>`, [...(all ? [['casino', 'Take it to the casino']] : [['crime', 'Side jobs']]), ['', 'Put the board back', 'pale']]); if (v) await ACT.go(v); }
}
const two = (v) => v.split(':'), tools = { ask, save, esc, look };
let dialed = ''; // a panel opened from the phone goes back to the phone
/** Takes out the phone, and does whatever it says next. */
async function handset(first) {
  const spots = () => { if (!inTown() || !enterable(s)) return places().map(([v, name]) => ({ id: v, go: v, name, here: true })); const from = at ? Pat(at) : out ? me : P0('home'); return Tn.sites(s).filter((q) => q.main || q.firm || q.let).map((q) => ({ id: q.id, name: q.name, go: `${q.act}:${q.v}`, here: at === (q.act === 'enter' ? q.v : whereOf(s, q.v)) || (q.id === 'home' && indoors()), far: Math.hypot(q.x - from.x, q.y - from.y) })).concat(Tn.beyond(s, from)).sort((a, b) => a.far - b.far); };
  const v = await phone({ account: !$('[data-account]') ? '' : acct?.state === 'ok' ? `Saved ${since(acct.at)}` : signing === 'none' ? 'Not signed in' : 'Not saved yet', s, modal, root: app, look, save, toast, handle, ask, towns: spots, all: inTown() ? Tn.sites(s.where ? { ...s, where: null } : s) : [], date: s.saga ? Sg.dateAt(s.day) : `week ${L.week(s)}` }, first); if (!v) return; const [how, k] = v;
  if (how === 'do') return ACT[k](''); if (how === 'open') { ready(k); panel = k === 'chapter' && !s.saga ? 'me' : k; dialed = panel; return; }
  if (how === 'go') { const [a, w] = k.includes(':') ? k.split(':') : ['go', k]; panel = null; return ACT[a](w, true); }
  if (how === 'cab') { Vn.fare(s); if (k.startsWith('way:')) { outdoors(); return travel(k.slice(4)); } const q = Tn.sites(s).find((x) => x.id === k); panel = null; insAt = null; out = true; at = null; me = { x: q.x, y: q.y + 34 }; toast('He took the bridge. Both ways.'); }
}
const ACT = {
  dig: (v) => { sel.bk = v && !Bn.has(s, v) ? 'p:' + v : ''; panel = 'bunker'; }, bkpick: (v) => { if (!v) Bk.forget(); sel.bk = v; }, bkdeep: () => { panel = 'chapter'; sel.saga = 'dig'; },
  bktool: (v) => { const [k, x, y] = v.split(':'); ({ hall: Bn.tunnel, shaft: Bn.ladder, brick: Bn.brick, fill: Bn.fillIn })[k](s, +x, +y); s.bunk.seen = 1; Bk.forget(); }, bkdrill: async (k) => { panel = null; const g = await Bk.raidView(app, s, U.expected(s), 'A drill', k, true); Bk.report(g); sel.bk = 't:' + k; panel = 'bunker'; },
  digdown: async (id) => { const c = Sg.digPrice(s) + Sg.turnPrice(s, id), n = Bn.ROCK[s.saga.ch][0].toLowerCase(); if (!await sure(`Dig down to ${n}?`, `${usd(c)}. It only goes one way.`, 'Dig')) return; const was = Bn.depth(s); Sg.digDown(s, id); save(); homeAgain(); await Sv.landed(s, tools, look()); panel = 'bunker'; sel.bk = ''; Bk.dive(was); },
  digas: (id) => { sel.road = id; }, raisetop: (id) => { Sg.raiseTop(s, id); toast('They have polished the door. You can see yourself in it.'); },
  bkbuild: (v) => { const [k, x, y] = v.split(':'), r = Bn.build(s, k, +x, +y); s.bunk.seen = 1; if (r) { sel.bk = 'r:' + r.id; toast(`${Bn.ROOMS[k].name}: open for business.`); } }, bkplace: (v) => { const [id, x, y] = v.split(':'); Bn.move(s, id, +x, +y); sel.bk = 'r:' + id; },
  bkraise: (v) => Bn.raise(s, v), bkmend: (v) => { Bn.mend(s, v); toast('Good as new. Do not lean on it.'); }, bkfill: async (v) => { if (await sure('Take it out?', 'You get part of the money back. If others need the way through, a tunnel stays behind.', 'Take it out')) { Bn.remove(s, v); sel.bk = ''; } },
  bkwide: async () => { if (await sure('Dig wider?', `${usd(Bn.wideCost(s))}, for four more spaces on every floor, all the way down.`, 'Dig')) Bn.widen(s); }, bkopen: (v) => { if (v === 'force' || v === 'case') { sel.fed = v; } else { ready('crime'); sel.side = v; } panel = 'crime'; },
  cityput: (v) => { Cy.invest(s, v); toast(Cy.WORKS[v][2]); },
  phone: () => handset(),
  way: async (v) => { outdoors(); for (const to of Tn.road(s, v)) { const w = Tn.ways(s).find((q) => q.to === to); if (!w) return backInTown(); await walk(w); await travel(to); draw(); } },
  fence: async () => {
    await walk(Tn.fenceman(s)); const him = bust(Fn.QUILL.look, { mood: 40 }); if (s.fence.met) return say2(him, Fn.QUILL.name, s.fence.called ? ['“Tuesday’s was good. Thursday’s had a hole in it.”', '“Do not wave. Everybody waves. Then everybody gets asked about it.”', '“They changed the lights again. Somebody told them about the lights.”'][s.day % 3] : '“You have the number. Do not say it out loud. Call it.”');
    await say2(him, 'The man at the fence', '“You. With the shoes. Do not look at me, look at the bird.” There is no bird. “I have been in here nine years. You know what a telephone is worth in here? More than a kidney. We had a kidney.”');
    await say2(him, Fn.QUILL.name, 'He pushes a gum wrapper through the wire. There is a number on it. “Ask for Marlow. They will say there is no Marlow. That is me.”'); Fn.meet(s); toast('Marlow’s number is in your contacts.');
  },
  wire: async (id) => { const c = Ab.fee(s, id, true); if (await sure(`Send ${usd(c)}?`, `${Ab.TROUBLES[id].who} will find a reason to stop. In person it would be half that.`, 'Send it')) { Ab.payOff(s, id); toast(`${C.LANDS[id].name} is open again.`); } },
  fedtab: (v) => { sel.fed = v; panel = 'crime'; }, mission: (v) => onMission(+v), takedown: () => goBig(), unitup: (v) => { Bu.fund(s, v); }, pushunit: (v) => { Bu.pushUnit(s, ...v.split(':')); }, gear: (v) => { Bu.buyGear(s, v); toast(`${Bu.GEAR[v][0]}: yours.`); },
  invest: async () => { if (await sure('Own things on the side?', 'Stocks and companies open to you. You keep the badge, the shifts and the salary.', 'Sign it')) { Bu.invest(s); } }, ringnico: async () => { s.saga.queue.unshift('fk:bend'); await pending(); if (s.bureau?.bent) sel.fed = 'nico'; },
  bend: (v) => goBent(v), straight: async () => { if (await sure('Get out?', `${usd(Bu.outCost(s))}, and he forgets your number. What you already did stays done.`, 'Pay him')) { Bu.straighten(s); sel.fed = 'badge'; } },
  opencase: (v) => { Bu.take(s, +v); }, work: (v) => onCase(v), bust: () => bustIn(), letrun: async () => { const c = s.bureau.on; if (await sure('Let them walk?', `You follow them to whoever they work for: ${Bu.SIZES[c.size + 1].toLowerCase()}, worth about ${usd(Bu.worth(s, { ...c, size: c.size + 1 }))}. You keep ${Math.round(c.ev * .3)} of your evidence, and it is slower going.`, 'Follow them')) Bu.follow(s); },
  dropcase: async () => { if (await sure('Drop it?', 'The evidence goes in a box, and the box goes in the basement.', 'Drop it')) Bu.drop(s); }, askfed: async () => { s.saga.queue.unshift('fk:fed'); await pending(); },
  unbadge: async () => { if (await sure('Hand in the badge?', 'The street opens to you again. Amory does not ask twice.', 'Hand it in')) { Bu.resign(s); panel = null; } },
  sellstock: (v) => sellStock(v), quill: async () => { Fn.call(s); const him = bust(Fn.QUILL.look, { mood: 55 }); await say2(him, 'It rings eleven times', '“There is no Marlow here.” A long pause. “All right. Go to your place. There is a plan on the wall now. Do not ask how it got on the wall.”'); await say2(him, 'Prison runs', `Once a week, from ${garage(s) ? 'your garage' : 'your headquarters'}. A phone over the wall to start with. Do it well, and he trusts you with bigger things. Do it badly, and you will be neighbors.`); },
  skipgoal: async (v) => { const x = Sg.goals(s).find((q) => q.id === v); if (await sure('Buy a reputation?', `${usd(Sg.SKIP[s.saga.ch])}, and everyone will say you did it: ${x.name.toLowerCase()}. Once a chapter.`, 'Pay')) Sg.skipGoal(s, v); },
  sagapath: (v) => (s.saga.ch === 1 ? Sg.choosePath(s, v) : Sg.chooseSpec(s, v)), sagaturn: () => Sv.turn(s, tools), sagahq: (v) => Sg.pickHq(s, v), sagabring: (v) => Sg.bring(s, v), sagaplan: (v) => Sg.setPlan(s, v), sagastake: (v) => Sg.setStake(s, +v), sagacard: (v) => Sv.card(s, v, tools),
  sagatest: async (v) => { if (v === 'favor') { if (await sure('Owe a favor?', 'It will be called in when it suits them, and none of the answers will be good.', 'Shake on it')) Sg.testFavor(s); } else if (v === 'sell') await Sv.sell(s, tools); else if (v === 'dirt') { if (await sure('Hand it over?', `${s.saga.dirt[0].on}. Once it is told, it is told.`, 'Slide it across')) Sg.testDirt(s); } else { const x = await inside(Sg.testGame(s)); if (x !== null) toast(Sg.testJob(s, x) ? 'You passed.' : 'Not good enough. Try again when you are ready.'); } },
  sagaleave: async () => { if (s.bunk) { const q = s.saga, c = Sg.hqPrice(s, q.pick || 'modest') + Sg.turnCost(s); if (!await sure('Start digging?', `${usd(c)}, down into ${Bn.ROCK[q.ch][0].toLowerCase()}. Seven to nine years go by before it is finished, and it only goes one way.`, 'Dig')) return; Sg.leave(s); homeAgain(); panel = null; return; } const q = s.saga, c = Sg.hqPrice(s, q.pick || 'modest') + Sg.turnCost(s), here = Sg.AREAS[q.ch - 1].area.replace(/^The /, 'the '); if (!await sure(`Leave ${here}?`, `${s.clean >= c ? `It costs ${usd(c)}.` : `You pay ${usd(Math.max(0, Math.floor(s.clean)))} and borrow the rest.`} Seven to nine years go by, and you cannot come back.`, 'Go')) return; Sg.leave(s); homeAgain(); panel = null; },
  optake: (v) => { O.take(s, +v); toast('Taken. Plan it before you do it.'); }, opdrop: async () => { if (await sure('Drop it?', 'The planning is lost, and it may not come round again.', 'Drop it')) O.drop(s); }, opprep: (v) => { const w = O.current(s); O.prepare(s, v); toast(v === 'watch' ? w.secret : 'One step closer.'); },
  opself: async () => { const no = O.noDo(s, 'self'); if (no) throw new Error(no); const w = O.current(s), x = await inside(O.gameOf(s)); if (x !== null) await opDone(w, O.doSelf(s, x)); },
  opbuy: async () => { const w = O.current(s); if (await sure('Pay for it?', `${usd(O.price(s, w))}, and it is somebody else’s hands.`, 'Pay')) await opDone(w, O.doBuy(s)); }, opsend: async () => { const id = await Sv.sendWho(s, tools); if (id) toast(`Back in ${O.send(s, id)} days.`); },
  opdirt: async () => { const w = O.current(s), i = await Sv.whichSecret(s, tools); if (i !== null) await opDone(w, O.doDirt(s, i)); }, opally: async () => { const w = O.current(s); if (await sure('Ask a friend?', 'They will do it. They will also remember that you asked.', 'Ask')) await opDone(w, O.doAlly(s)); },
  opmeet: (v) => { sel.hand = v; toast(O.interview(s, v).join('. ')); }, opdig: (v) => { sel.hand = v; const x = O.dig(s, v); toast(x ? `${x[0]}. ${x[1]}` : 'Nothing, and they noticed you looking.'); }, ophire: (v) => { sel.hand = v; O.hire(s, v); toast('They start tomorrow.'); }, optreat: (v) => { sel.hand = v; O.treat(s, v); toast('They will remember that.'); }, opfire: async (v) => { if (await sure('Let them go?', 'They take what they know with them.', 'Let go')) O.letGo(s, v); },
  opwoo: async (v) => { const [i, how] = two(v); O.woo(s, +i, how); toast(how === 'dirt' ? 'They have come round to your view.' : 'A very good lunch.'); }, opsell: async (v) => { if (await sure('Sell it?', 'Whoever it is about will know where it came from.', 'Sell')) { toast(`${usd(O.sellSecret(s, +v))}.`); sel.secret = 0; } },
  rivalmeet: (v) => toast(O.meet(s, v) ? 'It went well.' : 'It was a short dinner.'), rivalruin: async (v) => { if (await sure('Ruin them?', 'You use one of your secrets, and they never forgive it.', 'Do it')) { O.expose(s, v); toast('It was in every paper by morning.'); } },
  tland: async (v) => { const no = Tb.noWork(s, v); if (no) throw new Error(no); sel.tland = v; const x = await inside(O.gameOf(s)); if (x !== null) toast(`${C.LANDS[v].name}: +${Tb.workLand(s, v, x)}%.`); }, tbuy: (v) => { sel.tland = v; Tb.buyLand(s, v); toast(`${C.LANDS[v].name}: bought, mostly.`); }, tdirt: (v) => { sel.tland = v; Tb.secretLand(s, v); toast('One letter was enough.'); },
  tcourt: (v) => { sel.seat = v; toast(Tb.court(s, v) ? 'A long, warm evening.' : 'A short, cold lunch.'); }, tpress: (v) => { sel.seat = v; Tb.press(s, v); toast('They have decided to agree.'); }, tremove: async (v) => { sel.seat = v; if (await sure('Take them off the Table?', 'By morning the chair is empty.', 'Remove them')) Tb.remove(s, v); },
  trest: () => { Tb.rest(s); toast('An hour in the sun.'); }, tfind: () => toast(Tb.find(s) ? 'There it was, on page nine.' : 'It was all about the weather.'), tteach: () => { Tb.teach(s); toast(`${s.kid.name} listened, for once.`); }, thand: async () => { if (await sure(s.saga.table.won ? 'Get up from the chair?' : 'Give it up now?', s.saga.table.won ? 'This is where the story ends.' : 'You have not finished. The story ends here anyway.', 'Get up')) Tb.handOver(s); },
  takehit: (v) => { Sg.takeContract(s, v); toast(`${Sg.alias(s)} takes the job.`); }, prephit: (v) => { Sg.prepare(s, v); toast(v === 'watch' ? 'Now you know who they are.' : 'Done.'); }, sparehit: async () => { if (await sure('Let them run?', 'No pay. The client believes it is done, and Crane hears a different story.', 'Let them go')) { Sg.spare(s); toast('The 11:40, platform two.'); } },
  dohit: async () => { const no = Sg.noNight(s); if (no) throw new Error(no); const p = await inside(['timing', 'brake']); if (p === null) return; const r = Sg.doContract(s, p); save(); draw(); await ask(`<div class="stand night-in">${bust(s.who, look({ mood: r.got ? 30 : 8 }))}</div><h2>${r.got ? 'It is done' : r.life ? 'Hands where they can see them' : 'Not tonight'}</h2><p>${r.got ? `${usd(r.got)} in dirty cash. You walked home the long way.` : r.life ? 'There were cameras. There is only one sentence for this.' : 'Someone was with them. Try again tomorrow.'}</p>`, [['ok', 'Continue']], 'start'); },
  payowe: () => Sg.payOwe(s, s.clean >= s.saga.owe.amount ? s.saga.owe.amount : Math.floor(s.clean)), peace: () => { Sg.makePeace(s); toast('He signed something. He even smiled.'); }, ruinhim: () => toast(Sg.ruinHim(s) ? 'He has other problems now.' : 'He saw you coming.'), winback: (v) => toast(Sg.winBack(s, v) ? 'They let you in.' : 'They spoke to you through the door.'),
  score, sethire: (v) => { sel.man = v; }, hire: (v) => { Sc.hire(s, v); toast(`${v} is yours. Give them a racket.`); }, postman: (v) => Sc.assign(s, ...two(v)), bonus: (v) => { Sc.bonus(s, v); toast(`${v} will remember that.`); }, dismiss: async (v) => { if (await sure(`Let ${v} go?`, 'They keep what they were paid and tell nobody. Probably.', 'Let go')) Sc.dismiss(s, v); }, cop: (v) => { Sc.setCop(s, v === '1'); toast(v === '1' ? 'He never saw you.' : 'You are on your own.'); }, papers: () => { Lw.newPapers(s); toast('Someone new, on paper.'); },
  lightsout: () => season(), quietyear: async () => { if (await sure('A quiet year?', 'Four seasons with your head down. Your behaviour goes up and nobody bothers you.', 'Do the time')) await season(true); },
  jwork: async (v) => { const x = await inside(Pr.WORK[v].game); if (x !== null) toast(`${usd(Pr.doWork(s, v, x))} clean.`); }, jhustle: async (v) => { const x = await inside(Pr.HUSTLE[v].game); if (x !== null) toast(`${usd(Pr.doHustle(s, v, x))} dirty.`); },
  jlift: () => { Pr.lift(s); toast('+1.2 to speed, power and guard.'); }, jally: () => toast(Pr.befriend(s) ? 'One of yours now.' : 'They moved tables.'), jbehave: () => { Pr.behave(s); toast('Nothing happened. Perfect.'); }, jbribe: () => { Pr.bribe(s); toast('He looked at the ceiling.'); }, jvisit: () => { Pr.visit(s); toast('An hour is not long.'); }, jappeal: () => toast(Pr.appeal(s) ? 'Almost a third off.' : 'Denied.'), jkeys: () => { Pr.buyKeys(s); toast('The keys are yours.'); }, jriot: breakout,
  jbrawl: async () => { const f = Pr.foeOf(s); if (!f || s.jail.hole || s.jail.acts < 1) return; toast(Pr.settleBrawl(s, await brawl(f, s.jail.foe * 5 + 3)) ? `${f[0]} is finished.` : `${f[0]} won. Infirmary.`); }, jboss: async () => { if (s.jail.hole || s.jail.acts < 1) return; toast(Pr.settleBoss(s, await brawl(Pr.BOSS, 48)) ? 'The block is yours.' : `${Pr.BOSS[0]} is still standing.`); },
  growold: async () => { if (await sure('Grow old in here?', `${esc(s.who.name)}’s story ends behind these walls${s.kid ? `, and ${esc(s.kid.name)} carries on outside` : ''}.`, 'Let the years go')) Pr.growOld(s); },
  spot: async () => { if (!s.spot) return; outdoors(); if (inTown()) { const q = Tn.strangerAt(s); await walk({ x: q.x - 46 * Math.sign(q.x - me.x || 1), y: q.y + 4 }); } else await walk(s.spot.x - 46 * Math.sign(s.spot.x - me || 1)); await tale(s.spot.id, true); },
  code: async () => { let v = ''; const p = ask('<h2>Enter a code</h2><label class="nm"><span>Code</span><input id="cc" maxlength="20" enterkeyhint="go" autocomplete="off" autocapitalize="characters"></label>', [['y', 'Enter'], ['n', 'Never mind', 'pale']], 'start'); modal.oninput = (e) => { v = e.target.value; }; const ok = await p; modal.oninput = null; if (ok !== 'y') return; if (v.trim() === ADMIN) { panel = null; const was = `${s.saga?.ch}|${s.where}|${!!s.jail}`; await terminal(s, modal, app, save); if (`${s.saga?.ch}|${s.where}|${!!s.jail}` !== was) { said = ''; homeAgain(); } return; } if (v.trim().toUpperCase() !== C.CHEAT.code) return toast('Nothing happens.'); s.cheat = !s.cheat; toast(s.cheat ? 'War pays 100 to 1 for you now.' : 'War is back to normal.'); },
  aimstep: () => { M.aimStep(s); toast('One step closer.'); }, newaim: () => origin(true), ring: (v) => { Pe.ring(s, v); toast(`+${Pe.FAVOUR.call} trust or so. It was good to talk.`); }, favour: (v) => toast(Pe.askFavour(s, v)),
  track: async (v) => { if (await sure(`${J.TRACKS[v].name}?`, `${J.TRACKS[v].line} You keep it for as long as you hold this job.`, 'Choose it')) J.chooseTrack(s, v); }, raise: () => toast(J.askRaise(s) ? `A raise. ${Math.round(J.RAISE.step * 100)}% more.` : 'Not this month.'), team: () => toast(`${usd(J.sendTeam(s))} earned, and you never left the house.`),
  lease: (v) => { const [a, b] = two(v); Es.lease(s, +a, b); toast('Twelve weeks, signed.'); }, buildon: (v) => { const [a, b] = two(v); Es.build(s, +a, b); toast(`${Es.BUILD[b].name}: done.`); }, takelot: () => { sel.prop = s.land.lot; Es.takeLot(s); sel.nth = 99; toast('Yours, as seen. Fix it first.'); },
  rise: () => toast(`You are ${/^[aeiou]/i.test(J.rankOf(s).name) ? 'an' : 'a'} ${J.promote(s).name.toLowerCase()} now.`), hunt: () => { J.lookForWork(s); },
  plan: (v) => He.plan(s, v), prep: (v) => toast(He.prepare(s, v) ? 'That part is done.' : 'They got cold feet.'), enlist: (v) => He.enlist(s, v), heistgo: () => bigNight(), burn: async () => { if (await sure('Burn the plans?', 'Everything you prepared is lost.', 'Burn them')) He.dropPlan(s); },
  openracket: (v) => { Rk.openRacket(s, v); toast(`${Rk.RACKETS[v].name}: open.`); }, growracket: (v) => Rk.growRacket(s, v), closeracket: async (v) => { if (await sure(`Close the ${Rk.RACKETS[v].name.toLowerCase()}?`, 'You get nothing back.', 'Close it')) Rk.closeRacket(s, v); }, push: (v) => Rk.pushRacket(s, ...two(v)), addline: (v) => { Rk.addLine(s, v); toast('Two products now.'); }, dropline: (v) => Rk.dropLine(s, v),
  setplan: (v) => Z.setPlan(s, sel.firm, v), project: (v) => { Z.startProject(s, sel.firm, v); toast('Under way.'); }, setwash: (v) => Z.setWash(s, sel.firm, +v),
  ppage: (v) => { sel.prop = v; sel.nth = 0; }, redo: (v) => { Es.redo(s, +v); toast('Worth more, and rents for more.'); }, setask: (v) => { const [a, b] = two(v); Es.setAsk(s, +a, b); }, agent: (v) => { Es.setAgent(s, !!v); toast(v ? 'They fix what breaks, for 8% of the rent.' : 'You fix it yourself again.'); },
  short: (v) => { Mk.short(s, sel.stock, Math.floor(Math.floor(s.clean) * v)); toast('Now you want it to fall.'); }, uncover: (v) => { const x = Mk.cover(s, v); toast(`${x >= 0 ? 'Up' : 'Down'} ${usd(Math.abs(x))}.`); },
  dates: () => { sel.fam = 'dates'; panel = 'family'; }, dateout: async (v) => { const r = Kn.goOut(s, v); save(); draw(); await ask(`<div class="stand ${r.loves ? 'gold' : 'night-in'}">${bust(s.who, look({ mood: r.hates ? 30 : 85 }))}${bust(s.partner.look, { mood: r.hates ? 15 : 90 })}</div><h2>${Kn.DATES[v].name}</h2><p class="tale">${r.text}</p><p>${r.loves ? `${s.partner.name} loves this.` : r.hates ? `${s.partner.name} hates this. Now you know.` : `${s.partner.name} had a good time.`}</p>`, [['ok', 'Go home']], 'start'); },
  talk: () => toast(Kn.talk(s)), gift: () => { Kn.gift(s); toast(`${s.partner.name} put it where everyone can see it.`); }, back2: () => toast(`${s.partner.name} makes ${usd(Kn.back(s))} a week now.`),
  outing: (v) => { const [i, q] = two(v); Kn.outing(s, +i, q); toast(Kn.OUTINGS[q][2]); }, school: (v) => { const [i, n] = two(v); Kn.setSchool(s, +i, +n); }, role: (v) => { const [i, q] = two(v); Kn.setRole(s, +i, q); }, heir: (v) => { Kn.setHeir(s, +v); sel.child = 0; },
  another: async () => { const list = C.FAMILY.kids.filter((n) => !Kn.kids(s).some((k) => k.name === n)); let name = list[s.day % list.length]; const guess = name, p = ask(`<div class="stand gold">${bust(s.who, look({ mood: 85 }))}${bust(s.partner.look, { mood: 90 })}</div><h2>Another child</h2><label class="nm"><span>Name</span><input id="kid" maxlength="14" autocomplete="off" value="${esc(name)}"></label>`, [['y', 'Welcome home'], ['n', 'Not yet', 'pale']], 'start'); modal.oninput = (e) => { name = e.target.value; }; const ok = await p; modal.oninput = null; if (ok === 'y') Kn.another(s, name.trim() || guess); },
  drill, trainer: async () => { if (await sure('Hire a trainer?', `${usd(C.BOX.trainer.cost)}, once. From tonight you train every night without the game or the hour. You can still do a session yourself.`, 'Hire')) { X.hireTrainer(s); toast('You train every night now.'); } },
  autotrain: () => { const [k, g] = X.autoTrain(s); toast(`+${g} ${C.BOX.drills[k].stat}, without breaking a sweat.`); }, battle: () => fight(), taketurf: async (v) => { const d = C.TURF.districts[v]; if (await sure(`Take ${d.name}?`, `Your ${U.muscle(s)} against their ${d.str}: a ${Math.round(U.takeOdds(s, v) * 100)}% chance. It costs ${usd(U.takeCost(v))}, and they will probably hit back.`, 'Send them')) toast(U.takeTurf(s, v) ? `${d.name} is yours.` : `${d.crew} held on.`); },
  decide: async () => { await decide(); await pending(); },
  improve: (v) => { B.improve(s, v); toast(`${(C.TRADE[v] || C.COMPOUND[v]).name}: ${B.stepOf(s, v).name.toLowerCase()}.`); },
  ...Object.fromEntries(Object.entries(V.ACTS).map(([k, f]) => [k, async (v) => { const c = V.CHECK[k]?.(s, v); if (c && !await sure(...c)) return; toast(f(s, v)); }])),
  bizopen: () => { panel = 'biz'; sel.biz = 'run'; }, bizup: (v) => { const id = sel.firm, had = s.biz[id]?.auto; Z.improveBiz(s, id, v); toast(!had && s.biz[id].auto ? 'Your manager runs it from here.' : `${C.BIZ.kinds[id].up[v]}: step ${s.biz[id].up[v]}.`); },
  bizauto: (v) => { Z.setAuto(s, sel.firm, !!v); toast(v ? 'Your manager sets the sliders every Monday.' : 'You are back in charge.'); }, bizask: (v) => { const x = Z.answerBiz(s, v); toast(x[0].toUpperCase() + x.slice(1)); }, bizreset: () => { for (const k in C.BIZ.sliders) Z.slide(s, sel.firm, k, 1); },
  back: () => { if (panel === 'bunker') Bk.closed(); if (dialed && dialed === panel) { dialed = ''; panel = null; draw(); return handset(); } panel = panel === 'biz' && !/^firm-/.test(at) ? 'firms' : panel === 'biz' ? null : panel === 'people' ? 'me' : null; }, pick: (v) => { const [k, x] = v.split(':'); sel[k] = x; if (k === 'prop') sel.nth = 0; }, move: (v) => { L.moveHome(s, +v); panel = null; homeAgain(); toast(s.saga ? `Home is ${C.HOMES[s.home].name.replace(/^[AT]\w* /, (x) => x.toLowerCase())} now.` : `Welcome to ${C.HOMES[s.home].area}.`); }, seen: () => { E.beSeen(s); toast('People noticed.'); },
  firm: (v) => { E.buyFirm(s, v); toast(`${C.FIRMS[v].name}: yours.`); }, credit: () => E.takeCredit(s, E.creditRoom(s)), uncredit: () => E.payCredit(s, Math.floor(s.clean)), asksellfirm: async (v) => { if (await sure(`Sell one ${C.FIRMS[v].name.toLowerCase()}?`, `A quick sale brings ${usd(Math.round(Z.unitCost(s, v) * C.RESALE.firm))}${s.credit ? ', less what the bank is owed' : ''}.${s.firms[v] === 1 && Z.spent(s, v) ? ' It is your last one, so its upgrades go with it.' : ''}`, 'Sell')) { E.sellFirm(s, v); if (!s.firms[v]) panel = 'firms'; } },
  shark: () => D.payShark(s, Math.floor(s.clean) >= s.shark.owe ? s.shark.owe : Math.floor(s.clean)), propose: async () => { await familyStep(); }, leave1: async () => { const p = s.partner; if (await sure(p.married ? 'Divorce?' : 'Break it off?', p.married ? `${p.name} takes half your clean money and half of everything you own.` : `You and ${p.name} go your own ways.`, p.married ? 'Divorce' : 'End it')) { const x = F.part(s); if (x) D.tell(s, { kind: 'divorce', ...x }); panel = null; } },
  thing: (v) => { const a = E.level(s); E.buyThing(s, v); toast(E.level(s) > a ? `Your Motion rose: ${C.MOTION[E.level(s)].name}.` : `+${C.THINGS[v].motion} Motion.`); }, asksellthing: async (v) => { if (await sure(`Sell the ${C.THINGS[v].name.toLowerCase()}?`, `You get ${usd(C.THINGS[v].cost * C.RESALE.thing)}, and your Motion drops by ${C.THINGS[v].motion}.`, 'Sell')) E.sellThing(s, v); }, page: (v) => { sel.page += +v; sel.thing = Object.keys(C.THINGS)[sel.page * 6]; },
  nth: () => { sel.nth = (sel.nth + 1) % s.props.filter((p) => p.type === sel.prop).length; },
  /** Goes to a place and opens it. `look1` only steps inside, for a building touched on the street. */
  go: async (v, look1) => {
    if (s.where && enterable(s)) {
      if (['me', 'people', 'page', 'bills', 'chapter'].includes(v)) { ready(v); panel = v; return; }
      if (Ab.abroad(s)) { if (v === 'home') return ACT.enter('hotel'); throw new Error('That is at home. Fly back first.'); }
      backInTown(); draw();
    }
    if (v === 'page' && !Ap.has(s, 'social')) throw new Error('You need Loudr for that. The media agency puts it on your phone.'); const b = enterable(s) && whereOf(s, v), hand = ['me', 'people', 'page', 'bills', 'chapter'].includes(v), apt1 = indoors();
    if (b) { // a building: walk there, and go in
      if (at !== b) { outdoors(); await walk(Pat(b)); at = b; }
      panel = null; if (look1 || v === 'casino') return; ready(v); if (v === 'hq') { if (s.saga.ch < 2 || s.bunk) return; sel.hq = ''; } panel = v; return;
    }
    if (enterable(s) && (inside2() || apt1) && (hand || apt1)) { ready(v); panel = v === 'home' && apt1 && !panel ? null : v; return; } // what is in your pocket, or already in the room
    if (enterable(s)) { outdoors(); await walk(P0('home')); const r1 = hasRoom(s); homeAgain(); if (r1 && look1) return; if (!r1) out = true; ready(v); panel = r1 && v === 'home' ? null : v; return; }
    panel = null; ready(v); if (!$('#world')) draw(); await walk(Pat(s.jail ? v : { stocks: 'bank', bills: 'home', me: 'home', people: 'home', move: 'home', family: 'home', page: 'home', evening: 'home', chapter: 'home', motion: 'home', firms: 'work', politics: s.office ? 'crime' : 'bank' }[v] || v)); if (v === 'casino') K.enter(s); else panel = v;
  },
  clock: passTime, sit: () => { Ck.pass(s, 60); toast(`${Ck.clockOf(s.clock)}. The pigeons went by.`); }, enter: async (v) => { if (s.where && !Tn.sites(s).some((q) => q.v === v)) { if (Ab.abroad(s)) throw new Error('That is at home. Fly back first.'); backInTown(); draw(); } const k = Vn.venueKey(v); if (!Ck.isOpen(s, k)) return toast(`Closed. Opens at ${Ck.opensAt(k)}.`); if (at !== v) { outdoors(); await walk(Pat(v)); at = v; } panel = null; }, door: async (v) => { await walk(Pat(v)); }, open: (v) => { panel = v; },
  buygood: (v) => { const g = Gd.buyGood(s, v); toast(`${g.name}: on the way home.`); }, give: (v) => { const x = Gd.giveFlowers(s, v); toast(`${s.partner.name} put them in water straight away. +${x}`); },
  peer: (v) => { const r = Gd.lookAt(s, +v); if (r.good === 2) toast('Do not change your face.'); }, takecurio: (v) => { const x = Gd.pickUp(s, +v); toast(`${x.name}: yours. He looks pleased.`); },
  sellstuff: async (v) => { const r = Gd.sellStuff(s, v); if (r.rare) await say2(`<div class="big-good">${goodPic('', Object.values(Gd.RARES).find((q) => q.name === r.rare).icon)}</div>`, r.rare, `He takes it from you, and then he sits down. “Where did you get this?” You tell him. He bought it for you, in a way. He pays ${usd(r.got)}.`); else toast(r.fake ? `It was a fake. ${usd(r.got)}, and he laughs.` : r.up >= 0 ? `${usd(r.got)}. ${usd(r.up)} up.` : `${usd(r.got)}. ${usd(-r.up)} down.`); },
  own: async (v) => { outdoors(); await walk(Pat(v)); if (v.startsWith('firm-')) { sel.firm = v.slice(5); panel = 'firms'; } else { const p = s.props.find((q) => 'let-' + q.id === v); if (p) { sel.prop = p.type; sel.nth = s.props.filter((q) => q.type === p.type).indexOf(p); } panel = 'property'; } },
  bargain: () => { const id = Sh.buyBargain(s); toast(`${C.THINGS[id].name}: yours.`); }, redeem: () => { Sh.redeem(s); toast('Yours again.'); }, pledge: (v) => toast(`${usd(Sh.pledge(s, v))} in your hand.`), push1: () => { const x = Sh.push(s); if (!s.alert) toast(`${x.toLocaleString('en-US')} new followers.`); },
  object, menu: async () => { const v = await choose('Where to?', menuList(), 'menu'); if (v) await ACT.go(v); }, feedopen: () => { wide = !wide; },
  start: async (v) => { if (Ab.abroad(s)) return ACT.enter('terminal'); if (s.where) { backInTown(); draw(); } return shift(v); }, sleep: night, post: (v) => { const x = G.post(s, v === 'risky'); if (!s.alert) toast(`${x.gain.toLocaleString('en-US')} new followers.`); },
  op: async (v) => { const c = s.ops[C.OPS[v].slot]; if (c && !await sure(`Switch to ${C.OPS[v].name}?`, `You walk away from ${C.OPS[c.tier].name} with nothing back and pay ${usd(C.OPS[v].cost)}.`, 'Switch')) return; L.startOp(s, v); },
  abandon: async (v) => { if (await sure('Walk away?', 'No refund. Its cash stays with you, and a bust can no longer reach it.', 'Walk away')) L.abandonOp(s, v); },
  buy: (v) => { L.buyProp(s, v); toast('It’s yours. Go and look at it.'); }, repair: (v) => L.repair(s, +v), borrow: (v) => { const p = s.props.find((q) => q.id === +v); L.borrow(s, +v, L.maxLoan(p) - p.loan); }, repay: (v) => L.repay(s, +v, Math.floor(s.clean)),
  asksell: async (v) => { const p = s.props.find((q) => q.id === +v), d = C.PROPS[p.type]; if (await sure(`Sell the ${d.name.toLowerCase()}?`, `You get ${usd(r2(Es.worth(p) - p.loan - (p.broken ? d.repair : 0)))} back${p.loan ? ' after clearing the loan' : ''}.`, 'Sell')) L.sellProp(s, +v); },
  bstock: (v) => L.buyStock(s, sel.stock, Math.floor(Math.floor(s.clean) * v)), sstock: (v) => { const p = s.market.pos[sel.stock]; L.sellStock(s, sel.stock, +v === 1 ? Infinity : p.shares * s.market.price[sel.stock] * v); },
  evening: (v) => { L.evening(s, v); toast(C.EVENINGS[v].line); }, pay: () => { L.payBills(s); panel = null; toast('Paid up for another week.'); },
  part: async () => { if (await sure(s.strikes >= 2 ? 'Let them sell it all?' : 'Take a notice?', s.strikes >= 2 ? 'This is the third notice in a row. Whatever you own is sold until the bills are covered. If that is not enough, there is one place left to borrow.' : `All your clean cash goes, and the rest rolls into next week with a 10% late fee. You can still gamble or sell something tonight instead.`, s.strikes >= 2 ? 'Let them' : 'Take it')) { L.payPart(s); panel = null; } },
  askquit: async () => { if (await sure('Quit for good?', `${L.job(s) ? `No more ${usd(L.job(s).gross)} a week. ` : ''}No more shifts, your people make the runs, and the stock market and companies open. You cannot go back.`, 'Quit')) { L.quitJob(s); panel = null; toast('You are free.'); } },
  home1: async () => { if (indoors()) return; if (Ab.abroad(s)) return at === 'hotel' ? undefined : ACT.enter('hotel'); if (s.where) { backInTown(); draw(); } if (!$('#walker')) { outdoors(); } else paint(); await walk(P0('home')); if (hasRoom(s)) homeAgain(); else panel = 'home'; }, mapview: () => handset('map'),
  local: async (k) => { const q = Tn.locals(s).find((x) => x.k === k); if (q) await walk({ x: q.x - 44 * Math.sign(q.x - me.x || 1), y: q.y + 14 }); sel.person = k; panel = 'people'; },
  folk: async (id) => { const q = Tn.folk(s).find((x) => x.id === id); if (!q) return; await walk({ x: q.x - 44 * Math.sign(q.x - me.x || 1), y: q.y + 10 }); await meet(id); },
  ringfolk: async (id) => { Fo.call(s, id); said = ''; toast(`${first(id)}: ${Fo.person(id).says[s.day % 2]}`); }, favcome: () => { s.folk.come = !s.folk.come; },
  fav: (id) => { Fo.setFav(s, id); toast(s.folk.fav ? PAPER ? `${first(id)} will start working for you the next time you dig deeper.` : `${first(id)} can come with you when the chapter ends.` : 'No favorite for now.'); },
  handjob: async (id) => { const now = Fo.jobOf(s, id), k = await choose(`What does ${esc(first(id))} look after?`, Object.entries(Fo.JOBS).map(([j, [n, line]]) => { const who1 = s.folk.team.find((t) => t.job === j); return [j, n, `${line}${Fo.person(id).good === j ? ' <b>Born for it.</b>' : ''}${who1 && who1.id !== id ? ` Swaps with ${esc(first(who1.id))}.` : ''}`, j === now]; }), 'start answer'); if (k) Fo.assign(s, id, k); },
  sign: async (k) => { await walk(P0(k)); const l = Tn.SIGNS[k]; said = l[(s.day + Math.round(me.x)) % l.length]; }, bark: (i) => { const l = Tn.barks(s); said = l[(s.day * 5 + +i * 3) % l.length]; },
  restyle: async () => { s.who = await design(s.who, 'A new look', 'Done'); }, asknew: async () => { if (await sure('Leave this life?', `${esc(s.who.name)}'s story ends here and you make someone new.`, 'Leave')) { Store.bury(record('left')); await begin(); } }, graves, account: accountCard,
};
/** The first time you walk into a building, its app goes on your phone. */
function download() { if (!inTown() || !at) return; const got = Ap.visit(s, at); if (got.length) toast(`${got.join(' and ')}: on your phone now.`); }
async function press(el) {
  if (busy) return; busy = true; const { act, v } = el.dataset, look1 = !!el.closest('.scene');
  try {
    if (T.isCasino(act)) { const r = await T.act(s, act, v, draw, save); if (r?.barred) await ask(`<div class="stand night-in">${bust({ build: 'broad', skin: '#8d5a3a', hair: 'bald', hairColor: '#15110f', extra: 'beard', top: '#15191b' }, { mood: 30, suit: true })}</div><h2>“That is enough for tonight.”</h2><p>You are up <b class="good-t">${usd(r.won)}</b> at ${Sg.quarter(s).casino}, and they have you down as an advantage player. Two men walk you to the door.</p><p>You keep every cent. ${usd(r.out)} is clean. They will deal to you again tomorrow.</p>`, [['ok', 'Take the money and go']], 'start'); else if (r) (s.clock == null || r.diff || r.out) && toast(`You leave ${r.diff >= 0 ? 'up' : 'down'} ${usd(Math.abs(r.diff))}. ${usd(r.out)} is clean.${K.rakeback(s.table, s) ? ` ${usd(K.rakeback(s.table, s))} rakeback on Monday.` : ''}`); if (r) { await pending(); await honour(); draw(); } }
    else if (ACT[act]) { await ACT[act](v, act === 'go' && look1); download(); if (s.saga) Sg.check(s); save(); await pending(); await honour(); draw(); if (said) { say1(said); said = null; } const same = [...app.querySelectorAll('[data-act]')].find((e) => e.dataset.act === act && e.dataset.v === v); (same || app.querySelector('.main'))?.focus({ preventScroll: true }); }
  } catch (e) { if (e instanceof TypeError || e instanceof ReferenceError) console.error(e); toast(e.message); } finally { busy = false; }
}
// By position, not target: just after a walk, Chromium can report a touch on the street as landing on <html>.
const onStreet = (e) => { const r = $('.scene')?.getBoundingClientRect(); return !!r && !modal.innerHTML && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && (!e.target.closest?.('button') || !!e.target.closest('.room-map .apt-spot')); };
addEventListener('pointerdown', (e) => { swallow = false; if (busy || e.button || !onStreet(e)) return; letGo(); hold = { x: e.clientX, y: e.clientY, t: setTimeout(strollOn, 170) }; });
addEventListener('pointermove', (e) => { if (hold && hold.x !== undefined) { hold.x = e.clientX; hold.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, letGo);
app.addEventListener('contextmenu', (e) => { if (e.target.closest('.scene')) e.preventDefault(); });
addEventListener('keydown', (e) => { const go4 = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key]; if (go4 && ($('#walker') || $('#walker2')) && !modal.innerHTML && !e.target.closest('input')) { e.preventDefault(); keys.add(e.key); steer(); return; } const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (dir && $('#world') && !modal.innerHTML && !hold && !e.target.closest('input')) { e.preventDefault(); hold = { dir }; strollOn(); } });
const keys = new Set(), KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
function steer() { let dx = 0, dy = 0; for (const k of keys) { dx += KEYS[k][0]; dy += KEYS[k][1]; } if (!dx && !dy) return letGo(); if (hold) { hold.dx = dx; hold.dy = dy; } else { hold = { dx, dy }; strollOn(); } }
addEventListener('blur', () => keys.clear());
addEventListener('keyup', (e) => { if (keys.delete(e.key)) return steer(); if (/^Arrow(Left|Right)$/.test(e.key)) letGo(); });
app.addEventListener('click', (e) => { if (swallow) { swallow = false; if (e.target.closest('.scene')) return; }  const el = e.target.closest('[data-act]'); if (el?.dataset.firm) sel.firm = el.dataset.firm; if (el) press(el); else if (roomy() && $('#walker2') && e.target.closest('.scene') && !busy) stepIn(e); else if (inTown() && $('#walker') && e.target.closest('.scene') && !busy) stepTo(e); });
async function stepIn(e) { busy = true; try { const r = $('.scene').getBoundingClientRect(), m = new DOMMatrix(getComputedStyle($('.room-map')).transform); await walkRoom({ x: (e.clientX - r.left - m.e) / rz1, y: (e.clientY - r.top - m.f) / rz1 }); } finally { busy = false; } }
async function stepTo(e) { busy = true; try { const r = $('.scene').getBoundingClientRect(), m = new DOMMatrix(getComputedStyle($('.town-map')).transform), p = { x: (e.clientX - r.left - m.e) / zoom, y: (e.clientY - r.top - m.f) / zoom }; await walkTown(p); doorway(); frameTown(); } finally { busy = false; } }
app.addEventListener('input', (e) => { if (e.target.dataset.slide && panel === 'biz') drag(s, sel.firm, e.target); });
app.addEventListener('pointermove', (e) => { const b = e.target.closest?.('[data-chart]'); if (b) readChart(b, e.clientX); });
app.addEventListener('change', (e) => { if (e.target.dataset.slide) save(); });
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('a[data-act]')) { e.preventDefault(); press(e.target); } });

// ---- the turning day
const cap2 = (t) => (t === 'job' ? 'your shift' : `the ${taskName(t)}`);
/** A door that is shut at this hour says so. */
function open1(d) { if (!d || d.act !== 'enter' || /^(house|firm|let)/.test(d.v)) return d; const k = Vn.venueKey(d.v); return Ck.isOpen(s, k) ? d : { ...d, v: d.v + '!', shut: `Closed. Opens at ${Ck.opensAt(k)}.` }; }
/** Sets the darkness and the hand of the dial to the time, without drawing anything again. */
function shade() { if (!s || !Ck.on(s)) return; const box = $('.scene'), d = Ck.dim(s); box?.style.setProperty('--dim', (d * .56).toFixed(3)); box?.style.setProperty('--late', Math.round(d * 100) + '%'); box?.style.setProperty('--lamps', Math.min(1, d * 2.2).toFixed(2)); }
async function passTime() {
  const t = L.tasks(s).includes('job'), slow = s.flags.slow, bed = Ck.canBed(s);
  const v = await choose(`${C.DAYS[L.weekday(s)]}, ${Ck.clockOf(s.clock)}`, [['sit', 'Sit for an hour', t && s.clock + 60 > Ck.DAY.shut ? 'You would miss work' : 'Watch the street go by'], ...(bed ? [['bed', 'Go to sleep', 'Until 7 in the morning']] : []), ['pace', slow ? 'Normal days' : 'Slower days', slow ? 'An hour takes 20 seconds' : 'An hour takes 40 seconds']]);
  if (!v) return; if (v === 'pace') { s.flags.slow = !slow; return toast(slow ? 'An hour takes 20 seconds.' : 'An hour takes 40 seconds.'); } if (v === 'bed') { if (L.billsNight(s)) { panel = 'bills'; return; } return night(''); } ACT.sit();
}
const CALLS = [[570, () => L.tasks(s).includes('job') && 'Work by 10, or they dock you.'], [Ck.DAY.shut + 1, () => L.job(s) && L.weekday(s) < 5 && !s.done.job && 'You missed work.'], [Ck.DAY.warn, () => 'You are asleep on your feet. Be home by 3.']];
let ticked = 0, stored = 0, stuck = 0;
/** The day only turns while you are on your feet or at a table: never in a menu, a message, a shift, or another tab. */
async function tick() {
  const now = performance.now(), dt = Math.min(1, (now - ticked) / 1000); ticked = now;
  if (PAPER && s && !s.over && (s.clock == null || !s.flags.clocked) && !busy && !modal.innerHTML && $('.scene')) { busy = true; try { await newDays(); draw(); } finally { busy = false; } return; } if (!PAPER || !s || !Ck.on(s) || document.hidden || modal.innerHTML) return;
  const table = s.casino.inside, live = table || (!panel && $('.scene')); if (!live) return;
  const was = s.clock; Ck.pass(s, dt * 60 / (s.flags.slow ? 40 : 20) * (table ? .5 : 1)); turn(s); shade();
  for (const [t, f] of CALLS) if (was < t && s.clock >= t) { const m = f(); if (m) toast(m); if (t === Ck.DAY.shut + 1 && !busy && !table) draw(); }
  if (now - stored > 12000 && !busy) { stored = now; save(); }
  if (busy || table) return;
  if (lit !== sky()) { const b = $('.bubble')?.dataset.key; draw(); if (b) doorway(); }
  const hour = Math.floor(was / 60) !== Math.floor(s.clock / 60);
  if (out && !at && hour && Ck.prowler(s)) { busy = true; try { await mugged(); save(); draw(); } finally { busy = false; } return; }
  if (out && !at && !panel && Fk.now(s)) { busy = true; letGo(); try { await walkHome(); homeAgain(); save(); await pending(); draw(); } finally { busy = false; } return; }
  if (s.clock >= Ck.DAY.end && now > stuck) { busy = true; letGo(); try { await night('spent'); await pending(); draw(); } catch (e) { stuck = performance.now() + 15000; if (L.billsNight(s)) { panel = 'bills'; draw(); } toast(e.message); } finally { busy = false; } }
}
/** How fast you get about town: better shoes help, and so does a child's scooter. */
const pace = () => (s.flags.kicks ? 1.25 : 1) * (s.where ? 1 : Math.max(s.flags.scoot ? 1.25 : 1, Bu.moped(s)));
/** The night at the end of the first week. What you do here decides who comes to your door tomorrow. */
async function walkHome() {
  const v = await alley(modal, app, { you: s.who, look: look(), calm: calm(), first: `${C.DAYS[L.weekday(s)]}, late. ${s.day < 8 ? 'Your first week is over.' : 'It has been a long week.'} You take the long way home.` }); Fk.decide(s, v); save();
  toast(v === 'save' ? 'You did the right thing. Somebody will have noticed.' : 'You have a scooter now. You get about town 25% faster.');
}
/** A run of quick games, each explained the first time. Returns the average. */
async function gauntlet(games, o = {}) {
  for (const g of games) if (!met(g)) { const a = about(g); if (await ask(`<h2>${a.title}</h2><p>${a.how}</p>`, [['y', 'Ready'], ['n', 'Not yet', 'pale']], 'start') !== 'y') return null; }
  const at0 = panel; panel = null; let t = 0; for (const g of games) t += await play(app, g, (m) => portrait(s.who, look({ mood: m })), { brief: true, ...o }); panel = at0; return t / games.length;
}
/** An hour on the case. */
async function onCase(k) {
  const no = Bu.noWay(s, k); if (no) throw new Error(no); const x = k === 'rest' ? 1 : await gauntlet([Bu.WAYS[k].game], { hard: s.bureau.on.size + 1 }); if (x == null) return; const c = Bu.CASES[s.bureau.on.k].name, r = Bu.workCase(s, k, x); save(); draw();
  if (r.rest) return toast('They have stopped looking out of the window.'); if (r.ran) return say2('', 'They are gone', `${c}: the lights are off, the drawers are out, and somebody has left you a biscuit.`); if (r.blown) return say2(bust(who(s.day % 12), { mood: 10 }), 'They made you', '“Funny,” says the big one. “You have been standing there for an hour and you have not asked what we do.”'); toast(`${r.got} evidence.${Bu.canRaid(s) ? ' That is enough for a warrant.' : ''}`);
}
/** One night's work for Amory. */
async function onMission(i) {
  const no = Bu.noMission(s, i); if (no) throw new Error(no); const m = Bu.MISSIONS[s.bureau.jobs[i]], x = await gauntlet(m.games, { secs: 3.6 - .3 * m.tier, art: van, hard: m.tier + 1 }); if (x == null) return; const r = Bu.mission(s, i, x); save(); draw();
  await say2(bust(s.who, look({ mood: r.ok ? 88 : 12 })), r.ok ? 'Everybody home' : 'It went wrong', r.ok ? `${usd(r.pay)} clean, and ${usd(r.pay * 2)} for the task force.` : 'Everybody is alive. You are told that several times, by people who are not looking at you.'); if (r.rank) await promoted(r.rank);
}
const promoted = (r) => say2(bust(Fk.FACES.fed, { mood: 70 }), r[0], `“Do not frame it,” says Amory. ${r[2]}`);
/** The name at the top of the board. */
async function goBig() {
  const no = Bu.noBig(s); if (no) throw new Error(no); const [name, about1] = Bu.wanted(s);
  if (await ask(`<div class="stand night-in">${bust(s.who, look({ mood: 30 }))}</div><h2>${name}</h2><p>${about1}</p><p>Tonight, for the first time, you know exactly where to stand. Four quick games, and they are hard.</p><p>About <b>${usd(Bu.bigPay(s))}</b> of it is yours.</p>`, [['y', 'Go in', 'red'], ['n', 'Not tonight', 'pale']], 'start') !== 'y') return;
  const x = await gauntlet(Bu.BIG.games, { secs: 2.7, art: van, hard: 4 }); if (x == null) return; const r = Bu.takeDown(s, x); save(); draw();
  await say2(bust(s.who, look({ mood: r.ok ? 95 : 10 })), r.ok ? 'The top of the board' : 'An empty chair', r.ok ? `${name} asks for a glass of water, drinks it, and says that you took your time. ${usd(r.pay)} is yours on Monday, and there is already a new name on the board.` : 'It is still warm. You have most of the trail, and one very good fingerprint.'); if (r.rank) await promoted(r.rank);
}
/** A favour for Nico. */
async function goBent(k) {
  const no = Bu.noBend(s, k); if (no) throw new Error(no); const q = Bu.BENT[k]; if (k === 'file' && !await sure('Sell the file?', `The case goes, and everybody in it. ${usd(Bu.bendPay(s, k))} dirty.`, 'Sell it')) return;
  const x = q.game ? await gauntlet([q.game], { hard: 2 }) : 1; if (x == null) return; const r = Bu.bendWork(s, k, x); save(); toast(r.pay ? `${usd(r.pay)} dirty. The hunt is at ${Math.round(s.bureau.ia)}.` : r.ok ? 'It is in the file now, as if it had always been there.' : 'You put it back. Somebody saw you.');
}
/** Through the door. */
async function bustIn() {
  const no = Bu.noRaid(s); if (no) throw new Error(no); const c = s.bureau.on, n = c.size, armed = Bu.traitOf(c).hard;
  if (await ask(`<div class="stand night-in">${bust(s.who, look({ mood: 30 }))}</div><h2>Tonight, then</h2><p>${Bu.CASES[c.k].name}. ${['One door', 'One door, and then the street', 'One door, the street, and whatever they are burning'][n]}.</p><p>About <b>${usd(Bu.worth(s, c))}</b> inside, and ${Math.round(Bu.shareOf(s) * 100)}% of it is yours. The charges stick ${Math.round(Bu.holds(s) * 100)}% of the time.</p>`, [['y', 'Knock', 'red'], ['n', 'Wait for more', 'pale']], 'start') !== 'y') return;
  const x = await gauntlet(Bu.RAID[n], { secs: 3.5 - .35 * (n + armed), art: van, hard: n + 1 + armed }); if (x == null) return; const r = Bu.raid(s, x); save(); draw();
  if (r.how === 'fled') return say2(bust(s.who, look({ mood: 12 })), 'Out of the back', 'You got the door, the kettle and somebody’s coat. Most of the evidence went out of the window. The file stays open.');
  const t = s.bureau.table, v = await ask(`<div class="stand ${r.how === 'held' ? 'gold' : ''}">${bust(s.who, look({ mood: r.how === 'held' ? 90 : 45 }))}</div><h2>${r.how === 'held' ? 'Case closed' : 'It did not stick'}</h2><p>${r.how === 'held' ? 'All of them, in one van. One asks if he can sit by the window.' : 'Their lawyer is very good and very tired. They walk, but the money stays.'}</p><p><b>${usd(r.took)}</b> seized. <b>${usd(r.mine)}</b> of it is yours on Monday.</p><p>There is ${usd(t.cash)} on the kitchen table, and nobody has counted it yet.</p>`, [['log', 'Log all of it'], ['take', `Pocket it<small>Dirty, and somebody might count</small>`, 'pale']], 'start answer');
  Bu.pocket(s, v === 'take'); save();
  if (s.bureau.cell) { const k = await ask(`<div class="stand night-in">${bust(who((s.day + n) % 12), { mood: 12 })}</div><h2>The one in charge</h2><p>He has asked for a lawyer, a blanket, and a biscuit. You have a few minutes before any of them arrive.</p>`, Object.entries(Bu.ANSWERS).map(([k2, [l, f]], i2) => [k2, `${l}<small>${f(s)}</small>`, i2 ? 'pale' : '', !!Bu.noAnswer(s, k2)]), 'start answer'); Bu.interview(s, k); save(); }
  draw(); if (r.rank) await promoted(r.rank);
}
async function mugged() {
  const x = Ck.wants(s), v = await ask(`<div class="stand night-in">${bust({ ...who(s.day % 12), hat: 'beanie', mouth: 'grim' }, { mood: 10 })}</div><h2>“Wallet.”</h2><p class="tale">He has a small knife and a large coat. It is ${Ck.clockOf(s.clock)}, and nobody else is out.</p>`, [['pay', `Hand over ${usd(x)}`], ['run', `Run, ${Math.round(Ck.runOdds(s) * 100)}%`, 'red']], 'start');
  if (v === 'pay') { Ck.handOver(s); return say2('', 'Gone', 'He says thank you. That is the part that stays with you.'); } const r = Ck.legIt(s); return say2('', r.ok ? 'Gone' : 'Caught', r.ok ? 'You run until the streetlights start again. You had no idea you could still do that.' : `He was faster, and he was offended. It costs you ${usd(r.x)}.`);
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden && s && !Store.isStale()) { if (!busy) save(); upload(1); } else if (acct && s && !Store.isStale()) comeBack(); });
/** Back on this page after a while away: if you played on another device meanwhile and nothing happened here, just pick up there. */
async function comeBack() { const clean = Store.local.get('-dirty') === '0'; try { const how = await acct.compare(); if (how === 'take' || (how === 'clash' && clean)) { Store.halt(); if (clean) { acct.take(); location.reload(); } else elsewhere(1); } } catch { /* offline: the next push looks again */ } }

let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (s) paint(); }, 120); });

/** Gives a life on this page its clock, and says once how it works. */
async function newDays() {
  if (!PAPER || !s || s.over) return; if (s.clock == null) s.clock = Ck.DAY.wake; if (s.flags.clocked) return; s.flags.clocked = s.day; save();
  await ask(`<div class="stand">${dial(s, 1)}</div><h2>The day turns by itself now</h2><p>Be at work by 10 AM. Dusk and night come when they come, sooner in winter.</p><p>Wages land on Friday. Everything else pays on Monday.</p><p>Shops shut in the evening, and late streets are not safe. Get to bed by 3 AM, or you fall asleep where you stand.</p><p class="soft">Menus, shifts and messages stop the clock. Tap the dial to sit for an hour or slow it down.</p>`, [['ok', 'Got it']], 'start');
}
async function start(data) {
  let got = Store.load(data);
  if (globalThis.claude?.use && $('[data-account]')) {
    let how = await account(got.s ? 5000 : 12000); while (!got.s && !got.lost && (how === 'slow' || how === 'late')) { if (Store.isStale() || await ask('<h2>Still looking for your life</h2><p>Your account is not answering yet. If you have played before, wait for it.</p>', [['y', 'Keep looking'], ['n', 'Start a new life', 'pale']], 'start') !== 'y') break; how = how === 'late' || !acct ? await account(12000) : await acct.compare().then(settle).catch(() => 'late'); }
    if (how === 'take' || how === 'clash') got = Store.load(); else if (!got.s) got = Store.load();
  }
  s = got.s; window.claude?.hot?.snapshot?.(() => Store.snapshot(s));
  if (got.old) toast('Your last save would not open. This is the day before.');
  busy = true; try { if (s?.v === 2) { L.upgrade(s); if (PAPER) Bn.settle(s); modernise(s.who); draw(); if (!s.arch && !s.over) await origin(); await pending(); await newDays(); draw(); } else { s = null; if (got.lost) await ask('<h2>Your save would not open</h2><p>This is a fault, not a death. A copy of it has been kept in this browser.</p>', [['ok', 'Start a new life']], 'start'); await begin(!got.lost); } } finally { busy = false; }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
