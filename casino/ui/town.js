// The paper street: walk it left and right, and go in anywhere. plan.js says where things
// are, ground.js paints what is underfoot, facades.js draws what stands up. A person is about 118 units tall and a door 104.
import * as C from '../engine/config.js';
import { rnd } from './cut.js';
import { mix } from './kit.js';
import { facade, board, drawn, forget, sheets, thing, SHOPS, far, waySign } from './facades.js';
import { isLand } from '../engine/abroad.js';
import { QUILL } from '../engine/fence.js';
import { marketOn } from '../engine/harbour.js';
import { isIn } from '../engine/capital.js';
import { ground } from './ground.js';
import { PEOPLE, known } from '../engine/people.js';
import { avatar } from './avatar.js';
import { around, person, spokeToday, FOLK } from '../engine/folk.js';
import { lookOf, first } from './folk.js';
import { who } from './trade.js';
import { job } from '../engine/life.js';
import { quarter, hqName, areaOf } from '../engine/saga.js';
import { spotName } from '../engine/story.js';
import * as Plan from './plan.js';

const VACANT = 4, LOT = { studio: 1, house: 1, duplex: 1, building: 1 }, SC = .69, here = (s) => Plan.plan(s.where ?? areaOf(s)), clear = (x) => x.replace(/[<>&"]/g, '');

/** How big the map you are on is. */
export const size = (s) => here(s);
/** Where the roads out of here go. */
export const ways = (s) => { const P = here(s); return (P.ways || []).map((w) => ({ ...w, name: WAY[w.to][0] })); };
const WAY = { airport: ['The airport', 'AIRPORT'], prison: ['The prison road', 'PRISON'], town: ['Back to town', 'TOWN'], capital: ['The Capital', 'CAPITAL'], harbour: ['The Harbour', 'HARBOUR'] };
/** Where you come in when you arrive from somewhere, a few steps inside the edge. */
export const arrival = (s, from) => { const P = here(s), w = P.ways.find((x) => x.to === (from || 'town')); return w ? Plan.settle(P, { x: w.x + Plan.INWARD[w.side][0], y: w.y }) : s.where && P.ways[0] ? Plan.settle(P, { x: P.ways.at(-1).x + Plan.INWARD[P.ways.at(-1).side][0], y: P.B + 50 }) : spotFor(s, s.where ? P.home : 'home'); };
export const LINE = Plan.LINE;
/** The streets to walk along to get to another one, in order. */
export const road = (s, to) => Plan.way(s.where, to);
/** Everything further down the road, for the map: how far it is, one street after another. */
export const beyond = (s, p) => (LINE.includes(s.where || 'town') ? LINE.filter((k) => k !== (s.where || 'town')).map((k) => { const l = Plan.way(s.where, k), w = here(s).ways.find((q) => q.to === l[0]); let far = Math.abs(w.x - p.x); for (const m of l.slice(0, -1)) far += Plan.plan(m === 'town' ? areaOf(s) : m).W; return { id: 'way:' + k, name: WAY[k][0], go: 'way:' + k, here: false, far, out: true }; }) : []);
/** Walking off the edge of the map takes you down the road. dx and dy are which way you are heading. */
export const leaving = (s, p, dx) => { const P = here(s), side = p.x < 40 && dx < 0 ? 'left' : p.x > P.W - 40 && dx > 0 ? 'right' : '', w = side && P.ways.find((q) => q.side === side); return w ? w.to : undefined; };
const ZONE = { terminal: 'Airport', hangar: 'Hangar', canteen: 'The Last Call', visitors: 'Visitors', bail: 'Bail bonds', gaol: 'The prison', hotel: 'Hotel', freight: 'Freight office', hall: 'Trade hall', villas: 'Villa agent', tavern: 'Bar', market: 'Antiques', cityhall: 'City Hall', courthouse: 'Courthouse', gala: 'The Gala Hall', precinct: 'Police HQ', club: 'The private club', docks: 'The docks', blackmkt: 'The long shed', fishmkt: 'Fish market', marina: 'The marina', lighthouse: 'The lighthouse' };
/** The airport, the prison road, or a country: what stands there, with your own villas on the big plots. */
function zoneSites(s) {
  const P = here(s), clime = P.clime, out = Object.keys(P.spots).filter((id) => id !== 'home').map((id) => ({ id, ...P.spots[id], clime, name: ZONE[id], act: id === 'gaol' ? 'sign' : 'enter', v: id, main: id === 'gaol' ? 0 : 1, open: id === 'blackmkt' ? marketOn(s) : id === 'club' ? isIn(s) : undefined })); out.sort((a, b) => (b.id === P.home) - (a.id === P.home));
  const lets = s.props.filter((p) => C.PROPS[p.type].land === clime && clime), big = P.slots.filter((q) => q.big); P.slots.forEach((q, i) => { const p = q.big ? lets[big.indexOf(q)] : null; out.push(p ? { ...q, id: 'let-' + p.id, name: C.PROPS[p.type].name, act: 'enter', v: 'let-' + p.id, let: p } : { ...q, id: 'house' + (P.n * 100 + i), house: Math.round(q.x / 10 + q.y / 7) % 14, clime, name: 'Somebody’s house', act: 'enter', v: 'house' + (P.n * 100 + i) }); });
  return out;
}
/** Everything standing in town: { id, x, y, w, h, name, act, v }. */
export function sites(s) {
  if (s.where) return zoneSites(s);
  const P = here(s), out = [], add = (id, name, act, v, main) => out.push({ id, ...P.spots[id], name, act, v, main });
  add('home', 'Home', 'go', 'home', 1); add('casino', quarter(s).casino, 'go', 'casino', 1); const first = P.n === 0, j = job(s), fair = !s.quit && !j; add('work', s.quit && !s.bureau ? 'Your office' : fair ? 'Job fair' : j.place, 'go', s.quit ? 'firms' : 'work', 1); if (fair) out.at(-1).fair = true;
  if (first) { add('hq', 'Your garage', 'go', 'crime', 1); out.at(-1).garage = true; } else { add('hq', hqName(s), 'go', 'hq', 1); add('crime', s.bureau ? 'Safe house' : 'Unit 9', 'go', 'crime', 1); if (s.bureau) out.at(-1).fed = true; }
  if (first && !s.market) add('bank', 'The exchange', 'enter', 'bank'); else add('bank', 'The exchange', 'go', 'stocks', 1);
  add('box', 'Gym', 'go', 'box', 1); add('property', 'Rental office', 'go', 'property', 1); add('store', 'Motion store', 'go', 'motion', 1); add('media', 'Media agency', 'go', 'media', 1); add('pawn', 'Pawn shop', 'go', 'pawn', 1);
  for (const [id, name] of [['police', 'Police'], ['church', 'St. Jude’s'], ['pell', 'Pell & Daughters'], ['diner', 'Rosa’s bar'], ['laundry', 'Laundry'], ['doctor', 'Doctor']]) add(id, name, 'enter', id);
  // what you own takes the big plots nearest home, companies and rentals in turn; shops, blocks and houses have the rest
  const big = P.slots.filter((q) => q.big), room = Math.floor((big.length - 10) / 2), firms = Object.entries(s.firms).filter(([, n]) => n).slice(-room), lets = s.props.filter((p) => LOT[p.type]).slice(-room), mine = new Map();
  firms.forEach(([k], i) => mine.set(big[i * 2], { id: 'firm-' + k, name: C.FIRMS[k].name, act: 'enter', v: 'firm-' + k, firm: k })); lets.forEach((p, i) => mine.set(big[i * 2 + 1], { id: 'let-' + p.id, name: C.PROPS[p.type].name, act: 'enter', v: 'let-' + p.id, let: p }));
  // a few plots beside them stay fenced off until you put your name on something
  let vac = Math.min(VACANT - 1, mine.size); for (const q of big) if (vac < VACANT && !mine.has(q)) mine.set(q, { id: 'vac' + vac++, vacant: true, name: 'Vacant lot', act: 'sign', v: 'lot' });
  let shop = 0; P.slots.forEach((q, i) => { const n = Math.round(q.x / 10 + q.y / 7), k = shop; out.push({ ...q, ...(mine.get(q) || (q.big && shop < SHOPS.length ? { id: 'shop' + shop++, shop: k, area: P.n, name: SHOPS[k][0][0] + SHOPS[k][0].slice(1).toLowerCase(), act: 'enter', v: 'shop' + k } : { id: 'house' + i, house: n % 14, area: P.n, name: 'Somebody’s house', act: 'enter', v: 'house' + i })) }); });
  return out;
}
const stand = (s, x, y) => Plan.settle(here(s), { x, y }), front = (P, id, dx) => Plan.settle(P, { x: P.spots[id].x + dx, y: P.spots[id].y + 26 });
const P0 = (s) => areaOf(s) === 0;
/** Where you stand to use a place. */
export const spotFor = (s, id) => { const l = sites(s), q = l.find((x) => x.id === ({ stocks: 'bank', politics: 'bank', firms: 'work', motion: 'store', crime: P0(s) ? 'hq' : 'crime' }[id] || id)) || l[0]; return stand(s, q.x, q.y + 34); };
/** Points along the pavements, for anybody with somewhere to be. */
const kerbside = (P, n) => { const l = P.roads.filter((q) => q.kind === 'road'), q = l[Math.floor(rnd(n, 31) * l.length)], [x, y] = q.line[6 + Math.floor(rnd(n, 32) * (q.line.length - 12))]; return Plan.settle(P, { x, y: y + (n % 2 ? 1 : -1) * (q.w / 2 + 20) }); };
/** The person waiting for you somewhere in town today, never far from the middle of it. */
export function strangerAt(s) { if (!s.spot || s.where) return null; const P = here(s), m = P.spots.home; let p = null; for (let i = 0; i < 12; i++) { p = kerbside(P, s.day * 13 + i + s.spot.x); const d = Math.hypot(p.x - m.x, p.y - m.y); if (d > 220 && d < 1300 && Object.values(P.spots).every((q) => Math.abs(q.x - p.x) > 62)) break; } return p; }
const SEAT = { boss: ['work', -84], teddy: ['casino', -118], okafor: ['home', -92], rosa: ['diner', 74], voss: ['police', 76], cricket: ['crime', -84], sam: ['home', 100], crane: ['bank', -92] };
/** The people you know who are out today, each with a place they keep coming back to. */
export function locals(s) { if (s.where) return []; const P = here(s), at = (k) => (SEAT[k][0] === 'crime' && P0(s) ? ['hq', SEAT[k][1]] : SEAT[k]); return Object.keys(PEOPLE).filter((k, i) => SEAT[k] && known(s, k) && !s.saga?.behind.includes(k) && (s.day * 3 + i * 5) % 4).map((k) => ({ k, ...front(P, ...at(k)) })); }
/** The people of this town, or passing through it, each somewhere on a pavement today. */
let folkAt = ['', []];
export function folk(s) {
  const key = `${s.day}|${s.where}|${areaOf(s)}|${s.folk.team.length}|${s.clock == null}`; if (folkAt[0] === key) return folkAt[1];
  const P = here(s), out = [], m = P.spots[P.home] || P.spots.home || Object.values(P.spots)[0], ids = Object.keys(FOLK), busy = locals(s).map((q) => [q.x, q.y]);
  for (const id of around(s)) { const n = ids.indexOf(id); let p; for (let i = 0; i < 24; i++) { p = kerbside(P, s.day * 17 + n * 101 + i * 7); if (Math.abs(p.x - m.x) < 2000 + i * 90 && Object.values(P.spots).every((q) => Math.abs(q.x - p.x) > 56 || Math.abs(q.y + 34 - p.y) > 44) && [...busy, ...out.map((q) => [q.x, q.y])].every(([x, y]) => Math.hypot(x - p.x, y - p.y) > 90)) break; } out.push({ id, ...p }); }
  folkAt = [key, out]; return out;
}
export const canStand = (s, x, y) => Plan.canStand(here(s), x, y), settle = (s, p) => Plan.settle(here(s), p), route = (s, a, b) => Plan.route(here(s), a, b);
/** The man behind the prison fence. */
const FENCE = { get x() { return Plan.plan('prison').spots.gaol.x - 250; }, y: 402 };
export const fenceman = (s) => stand(s, FENCE.x, 500);
/** The door you are standing at, if any. */
export function near(s, p) {
  if (s.where === 'prison' && Math.abs(FENCE.x - p.x) < 80) return { act: 'fence', v: '', name: s.fence.met ? 'The man at the fence' : 'Somebody is whistling at you' };
  const go = ways(s).find((q) => Math.abs(q.x - p.x) < 70); if (go) return { act: 'way', v: go.to, name: go.name };
  const w = strangerAt(s); if (w && Math.hypot(w.x - p.x, w.y - p.y) < 70) return { act: 'spot', v: '', name: spotName(s) };
  const who = locals(s).find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 48); if (who) return { act: 'local', v: who.k, name: `Talk to ${PEOPLE[who.k].name.split(' ')[0].replace('Det.', 'Voss').replace('Mrs.', 'Mrs. Okafor')}` };
  const f = folk(s).find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 50); if (f) return { act: 'folk', v: f.id, name: s.folk.met[f.id] ? `Talk to ${first(f.id)}` : 'Say hello' };
  const q = sites(s).filter((x) => x.name && p.y > x.y - 6 && p.y < x.y + 96 && Math.abs(x.x - p.x) < x.w / 2).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  return q ? { act: q.act, v: q.v, firm: q.firm, name: q.act === 'sign' ? `Look at: ${q.name}` : `Go in${q.main || q.firm || q.let ? `: ${q.name}` : ''}` } : null;
}

/** What the town says back. Nothing here does anything, which is also true of the town. */
export const SIGNS = {
  gaol: ['Forty windows, and somebody at every one.', 'They paint it every spring. It does not help.', 'You can hear a radio. It is playing something about home.'],
  lot: ['Buy a house or a company, and it goes up on a lot like this one.', 'Somebody will put their name on this lot. It might as well be you.', 'The rental office has the keys to half of this street.'],
};
export const BARKS = ['I am not lost. I live here. It feels the same.', 'My landlord sent me a card. It was a bill, but it had a robin on it.', 'I quit smoking. Now I just stand outside.', 'You have the walk of somebody who owes money.', 'They fixed the streetlight. Now I can see the street.', 'I had a dream once. Then the rent went up.', 'My cousin made it out. He sends pictures of parking.', 'Do not look at the van. There is no van.', 'If you see my wife, you have not seen me.', 'The bus is coming. It has been coming since Tuesday.', 'I voted. It did not take.', 'Eleven years on the same job. They gave me a pen.', 'Nice coat. Whose was it?', 'My horoscope just said “no”.', 'I used to be somebody. The paperwork fell through.', 'I put everything on red. My wife was on the other one.'];

const MARBLE = ['I am his chief of staff. He does not know what I do either.', 'Smile. There are four cameras on this lamp post.', 'It is a public inquiry. The public may not come in.', 'I only vote for people I have had lunch with.', 'That is not a protest. That is the queue for permits.', 'He resigned to spend more time with his lawyers.', 'These steps are imported. So is the mayor.', 'I had a principle once. It tested badly.'];
const QUAY = ['You did not see a boat.', 'It is only fog. It has always been only fog.', 'My wife left with a man from the lighthouse. There is no man at the lighthouse.', 'Everything here fell off something.', 'I came to buy a fish. That was nineteen years ago.', 'If it is wrapped in newspaper, it is a fish. That is what we say.', 'Do not whistle down here. Somebody will answer.', 'The tide brings things back. That is the trouble with it.'];
const ABROAD = ['You are not from here. Your shoes said so.', 'Everybody who comes here is running from something. The food is good, though.', 'I had a cousin in your country. He came back.', 'Welcome. Do not drink from that one.', 'You are the third foreigner this week. The other two were also “on business”.', 'We are a proud people. Would you like to buy a hat?', 'The government changed on Tuesday. Same men, new hats.', 'Photograph? Two coins. No photograph? One coin.'], INSIDE = ['My brother is in there. He says the soup has improved.', 'Visiting is on Sundays. Today is not Sunday. It is never Sunday.', 'I just like the quiet.'], GATE = ['My flight was yesterday. I am waiting to see if it comes back.', 'They lost my bag. I never had a bag. They paid me anyway.', 'Somewhere warm. That is all I told the desk.', 'He said he would meet me here in 1981.'];
export const barks = (s) => (isLand(s.where) ? ABROAD : s.where === 'prison' ? INSIDE : s.where === 'airport' ? GATE : s.where === 'capital' ? MARBLE : s.where === 'harbour' ? QUAY : BARKS);
const GREEN = ['#7f8a63', '#96905c', '#9a7a4c', '#d3d3c8']; // open ground, spring to winter
const year = (s) => (s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0), season = (s) => { const P = here(s), n = year(s); return P.winter ? 3 : P.trees && n === 3 && P.trees.includes('palm') ? 1 : n; }, u = (v) => `calc(${v.toFixed(1)}px*var(--z))`, Z = (y) => 10 + Math.round(y);
const plans = new Map(), pics = new Map(), put = (key, x, y, b, draw, z, k = SC, o = '', res) => { key = encodeURIComponent(key); plans.set(key, [b, draw, res]); return `<i data-board="${key}" ${o} style="left:${u(x + b[0] * k)};top:${u(y + b[1] * k)};width:${u((b[2] - b[0]) * k)};height:${u((b[3] - b[1]) * k)};z-index:${z}"></i>`; };
const slab = (bg, x, y, w, h, tw, th, z, e = '') => `<i class="slab" style="left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)};background:url(${bg}) 0 0/${u(tw)} ${u(th)};z-index:${z};${e}"></i>`;
/** Swaps every placeholder in the town for its drawing: what you are looking at first, the rest a few at a time. */
let beat = 0; const walking = () => !!document.querySelector('#me.walk'); // what is still being drawn waits its turn while you are on the move
export function hang(box, again) {
  const view = box.getBoundingClientRect(), mx = view.left + view.width / 2, my = view.top + view.height / 2, one = (i) => { const key = i.dataset.board; if (i.firstChild) return; if (pics.has(key)) { i.append(Object.assign(new Image(), { src: pics.get(key), alt: '' })); return; }
    const v = board(key, ...plans.get(key)), first = !v.isConnected, own = first ? v : Object.assign(document.createElement('canvas'), { width: v.width, height: v.height }); if (!first) own.getContext('2d').drawImage(v, 0, 0); i.append(own); if (!first) return;
    // a finished drawing becomes a plain picture: dozens of live canvases make a phone stack them all again on every frame of a walk
    v.toBlob((b) => { if (!b) return; forget(key); pics.set(key, URL.createObjectURL(b)); for (const q of document.querySelectorAll(`i[data-board="${CSS.escape(key)}"]`)) { const m = Object.assign(new Image(), { src: pics.get(key), alt: '' }); m.decode().then(() => q.replaceChildren(m), () => {}); } }, key.startsWith('ground') ? 'image/jpeg' : 'image/png', .86); }
  const wait = [...box.querySelectorAll('i[data-board]:empty')].map((i) => { const q = i.getBoundingClientRect(), seen = q.right > view.left && q.left < view.right && q.bottom > view.top && q.top < view.bottom, under = i.dataset.board.startsWith('ground'); return [i, seen && (under || q.height > view.height * .3) ? 0 : seen ? 1 : 1 + Math.hypot((q.left + q.right) / 2 - mx, (q.top + q.bottom) / 2 - my) - (under ? 400 : 0), pics.has(i.dataset.board) || drawn(i.dataset.board)]; }).sort((a, b) => a[1] - b[1]);
  const turn = box.dataset.turn = (+box.dataset.turn || 0) + 1, late = wait.filter(([i, d, old]) => { if (old || (!d && !again)) one(i); return !old && (d || again); }), step = () => { if (!box.isConnected || +box.dataset.turn !== turn || !late.length || !late[0][0].isConnected) return; if (walking() && ++beat % 14) return void requestAnimationFrame(step); const t = performance.now(); while (late.length && performance.now() - t < 9) { const i = late.shift()[0]; i.className = 'late'; one(i); } requestAnimationFrame(step); }; requestAnimationFrame(step);
}
/** Fades whatever building you have walked behind. */
export function peek(p) { for (const i of document.querySelectorAll('#world i[data-f]')) { const [x, y, w, h] = i.dataset.f.split(',').map(Number), on = p.y < y - 10 && p.y > y - h - 10 && Math.abs(p.x - x) < w / 2 + 30; if (on !== i.classList.contains('thin')) i.classList.toggle('thin', on); } }

/** Does a road run more across the map than down it? Poles, bus stops and billboards stand along its top edge, so only then. */
const level = (q) => { const a = q.line[0], b = q.line.at(-1); return q.loop || Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); };
const strewn = new Map();
/** How the city is getting on: the chapter, and what you have paid for. The countries are nobody's business but their own. */
const looks = (s) => { const abroad = s.where && !LINE.includes(s.where), g = abroad || !s.saga ? 0 : s.saga.ch - 1, at = abroad ? {} : s.city?.at || {}; return { pomp: g, ...Object.fromEntries(['road', 'lamps', 'park', 'fronts', 'statue', 'tower'].map((k) => [k, at[k] || 0])) }; };
/** Everything small, worked out once a season for each town: [thing, x, y, layer, scale, which]. */
function bits(s, P, se, lk) {
  const key = P.n + ':' + se + JSON.stringify(lk); if (strewn.has(key)) return strewn.get(key); const out = [], r = (() => { let i = 0; return () => rnd(P.n * 1000 + ++i, 7 + (i % 13)); })(), all = P.taken, busy = [];
  const room = (x, y, d) => busy.every(([a, b, e]) => Math.hypot(a - x, (b - y) * 1.5) > d + e), door = (x, y) => all.some((t) => Math.abs(t.x - x) < (t.id ? 62 : 34) && y > t.y - 10 && y < t.y + 64), hid = (x, y) => all.some((t) => Math.abs(t.x - x) < t.w / 2 + 4 && y < t.y + 4 && y > t.y - t.h * .85);
  const { W, H } = P, add = (k, x, y, m = SC, n = 0, d = 20, z) => { if ((P.fence && y < P.fence + 40) || x < 40 || x > W - 40 || y < P.TOP + 6 || y > H - 4 || !room(x, y, d) || door(x, y) || hid(x, y)) return false; busy.push([x, y, d]); out.push([k, x, y, z ?? Z(y), m, n]); return true; };
  for (const [x, y, a, b, k] of P.greens) { if (k) add(P.n === 5 ? 'statue' : 'fountain', x, y + 8, .74, 0, 60); for (let i = 0; i < 9; i++) { const t = i * .698 + .3, q = ['bench', 'bed', se === 3 ? 'bare' : 'tree'][i % 3]; if (se === 3 && q === 'bed') continue; add(q, x + Math.cos(t) * a * (k ? .82 : .8), y + Math.sin(t) * b * .9, q === 'bench' ? .64 : .52, i % 3, 30); } if (!k) { add('swings', x - a * .3, y - b * .28, .56, 0, 50); add('table', x + a * .32, y + b * .34, .56, 0, 40); } }
  // pavements: a lamp every so often, and whatever else a street collects
  const kerb = ['hydrant', 'bin', 'post', 'meter', 'news', 'bike', ...(lk.road + lk.pomp > 1 ? ['urn', 'bed'] : ['crates', 'bags']), 'phone', lk.park + lk.pomp > 1 ? 'urn' : 'meter', lk.pomp > 2 ? 'urn' : 'pigeons', 'bin', 'bed']; let c = 0;
  for (const q of P.roads) if (q.kind !== 'path' && !q.quiet) for (let i = 3; i < q.line.length - 2; i += 3) { const [a, b] = q.line[i - 1], [x, y] = q.line[i], d = Math.hypot(x - a, y - b) || 1, e = i % 2 ? 1 : -1, o = (q.kind === 'road' ? q.w / 2 + 30 : q.w / 2 + 12) * e, X = x - (y - b) / d * o, Y = y + (x - a) / d * o; if (P.roads.some((v) => v !== q && P.onRoad(X, Y, 8) && v.line.some(([m, n]) => Math.hypot(m - X, n - Y) < v.w / 2 + 16)) || P.wet(X, Y, 4) || P.taken.some((t) => e < 0 && Math.abs(t.x - X) < 34)) continue;
    if (i % 12 === 3) { add('lamp', X, Y, SC, lk.lamps > 1 || lk.pomp > 3 ? 3 : lk.lamps ? 2 : i % 24 === 3 ? 1 : 0, 26); continue; } if (r() < .62) { const k = kerb[c++ % 13]; if (se !== 3 || k !== 'bed') add(k, X, Y, k === 'phone' ? .66 : k === 'bed' ? .4 : .6, 0, k === 'phone' || k === 'bed' ? 40 : 28); } }
  if (!P.fence && !P.runway && P.n !== 14) P.gaps.forEach((g, i) => lk.statue && Math.abs(g.x - P.spots.home?.x) < 300 ? 0 : add(i % 2 ? 'stop' : 'board', g.x, P.B - 6, i % 2 ? .7 : .72, i, 60)); { const q = P.roads[0]; for (const f of [.17, .43, .68, .9]) { const [x, y] = q.line[Math.floor(q.line.length * f)]; if (!P.wet(x, y, 90)) out.push(['car', x, y - q.w * .5 + 24, 3, .62, Math.round(f * 10) % 4]); } }
  for (const id of ['diner', 'casino', 'laundry', 'tavern', 'canteen']) { const q = P.spots[id]; if (q) for (const d of [-1, 1]) add('cafe', q.x + d * (q.w / 2 - 18), q.y + 22, .58, d > 0 ? 1 : 0, 34); } if (P.spots.work) { add('cat', P.spots.laundry.x + 80, P.spots.laundry.y + 12, SC, 0, 10); }
  // what the money bought: a statue by your own door, bunting, and beds wherever there is bare ground
  if (lk.statue && P.spots.home && !P.fence) { const q = P.spots.home, x = P.n < 6 ? q.x + q.w / 2 + 110 : q.x + q.w / 2 + 14; busy.push([x, P.B + 26, 60]); out.push(['you', x, P.B + 24, Z(P.B + 24), .62 + .05 * Math.min(4, lk.statue), Math.min(3, lk.statue)]); }
  for (let i = 0; i < lk.park * 14; i++) { const x = 60 + r() * (W - 120), y = P.B - 20 + r() * 24; if (P.open(x, y, 26)) add(i % 3 && se !== 3 ? 'bed' : i % 2 ? 'urn' : 'tree', x, y, i % 3 ? .5 : .56, i % 3, 34); }
  const G = P.gaps, set = (k, x, y, m, n) => { busy.push([x, y, 100]); out.push([k, x, y, Z(y), m, n]); };
  if (P.n === 14) { G.forEach((g, i) => (i % 2 ? add('stack', g.x, P.B - 6, .86, i, 80) : set('crane', g.x, P.B - 12, .86, i % 3))); for (const f of [.3, .62]) set('crane', W * f, H - 4, .7, 1); }
  if (P.n === 13) { for (const id of Object.keys(P.spots)) if (id !== 'home') for (const d of [-1, 1]) add('camera', P.spots[id].x + d * (P.spots[id].w / 2 + 4), P.B + 14, .72, d > 0 ? 1 : 0, 20); for (const id of ['cityhall', 'gala', 'club']) out.push(['limo', P.spots[id].x + 120, P.B + 78, 4, .62, 0]); }
  if (P.runway) for (const [f, n] of [[.2, 0], [.78, 1]]) set('plane', W * f, P.runway + 14, .82, n);
  if (P.fence) { for (let x = 104; x < W + 100; x += 208) out.push(['mesh', x, P.fence, Z(P.fence), SC, 0]); add('notice', P.spots.gaol.x + 60, P.B - 4, .8, 0, 50); }
  // back yards and gardens
  for (const t of P.slots) { const e = r() < .5 ? -1 : 1, x = t.x + e * (t.w / 2 + 62), y = t.y - 26 + r() * 26; if (P.open(x, y, 30)) add(['fence', 'line', 'hedge', 'table', 'crates', 'swings'][Math.floor(r() * 6)], x, y, .5, Math.floor(r() * 2), 46); }
  // trees grow in company
  const green = P.trees || (P.sort === 'isle' ? ['palm', 'palm', 'tree'] : P.sort === 'bay' ? ['palm', 'tree', 'palm'] : P.sort === 'hill' ? ['pine', 'pine', 'tree'] : ['tree', 'tree', 'pine']), wood = (x, y) => Math.sin(x / 210 + P.n) + Math.sin(y / 170 + P.n * 2) + Math.sin((x + y) / 330);
  for (let i = 0, n = 0; i < 1500 && n < 90; i++) { const x = 40 + r() * (W - 80), y = P.TOP + 8 + r() * (P.B - P.TOP - 12); if ( !P.open(x, y, 36)) continue; const k = green[Math.floor(r() * 3)]; if (add(se === 3 && k === 'tree' ? 'bare' : k, x, y, .5 + r() * .16, i % 3, 38)) n++; }
  for (let i = 0; i < 90; i++) { const x = 60 + r() * (W - 120), y = P.B - 30 + r() * 30; if (P.open(x, y, 30)) add(['hedge', 'fence', 'bed', 'bench', 'crates', 'bags'][i % 6 === 2 && se === 3 ? 0 : i % 6], x, y, .5, i % 2 + 1, 60); }
  { const sea = P.water.find((q) => q.area); if (sea) for (let x = 340, n = 0; x < W - 200; x += 420 + r() * 380) out.push(['boat', x, sea.y + 50 + r() * 26, Z(sea.y + 60), .74, n++]); }
  strewn.set(key, out); return out;
}
/** The whole town as sheets of card on a table. Positions are in town units, times --z. */
export function town(s, light, ready) {
  const se = season(s), P = here(s), { W, H } = P, green = P.clime ? P.ground : se === 3 ? GREEN[3] : mix(GREEN[se], P.tint, .45), sky = sheets(GREEN[0]), lk = looks(s), list = sites(s), home = list[0], out = [], wide = 700, tall = 650;
  const top = P.TOP - 26; out.push(`<i class="slab" style="left:0;top:0;width:${u(W)};height:${u(H)};z-index:0;background:${green}"></i>`);
  for (let y = P.TOP - 30; y < H; y += tall) for (let x = 0; x < W; x += wide) { const b = [x, y, Math.min(W, x + wide) + 1, Math.min(H, y + tall) + 1]; out.push(put(`ground${P.n}-${se}-${x}-${y}-${Math.min(3, lk.road)}${lk.pomp}`, 0, 0, b, (c) => ground(c, P, b, green, se === 3, lk), 0, 1, '', Math.min(1.5, .75 * Math.max(1, Math.min(2, globalThis.devicePixelRatio || 1))))); }
  out.push(slab(sky.sky, 0, 0, W, top, 828, 290, 1)); out.push(slab(sky.back(P.n % 3), 0, P.TOP - 290, W, 290, 828, 290, 1));
  if (lk.tower + lk.pomp) out.push(slab(sky.tall(Math.min(8, lk.tower + lk.pomp)), 0, P.TOP - 330, W, 330, 1100, 330, 1));
  for (const q of list) { const [w, h, key, draw] = facade(s, q, s.where && !LINE.includes(s.where) ? 0 : Math.min(5, lk.pomp + Math.min(1, lk.fronts))), art = put(key, q.x - w * SC / 2, q.y, [-24, -h - 74, w + 24, 12], draw, Z(q.y), SC, `data-f="${Math.round(q.x)},${q.y},${Math.round(w * SC)},${Math.round(h * SC)}"`); const small = q.act === 'enter' && !q.firm && !q.let && !q.main; out.push(q.act ? `<a class="hot" data-act="${small ? 'door' : q.act}" data-v="${q.v}" ${q.firm ? `data-firm="${q.firm}"` : ''} ${small ? 'tabindex="-1"' : 'role="button" tabindex="0"'} aria-label="${clear(q.name)}">${art}</a>` : art); }
  for (const [k, x, y, z, m, n] of bits(s, P, se, lk)) { const [b, d] = far[k] || thing(k, n); out.push(put(k + n, x, y, b, d, z, m)); }
  for (let i = 0; i < Math.max(4, 34 - 9 * lk.road - 5 * lk.pomp); i++) { const l = P.roads.filter((q) => q.kind === 'road'), q = l[i % l.length], p = q.line[Math.floor(rnd(i, 71 + P.n) * q.line.length)], y = p[1] + (rnd(i, 72) - .5) * q.w * .7, k = i % 3 ? 'litter' : raining(s) ? 'puddle' : 'pigeons'; if (p[0] > 60 && p[0] < W - 60 && y < H - 30 && !P.wet(p[0], y, 10)) { const [b, d] = thing(k); out.push(put(k, p[0], y, b, d, 2, .66)); } }
  for (const w of ways(s)) { const [b, d] = waySign(WAY[w.to][1], w.side), x = w.x + (w.side === 'left' ? 96 : -96), y = P.B + 12; out.push(`<a class="hot" data-act="way" data-v="${w.to}" role="button" tabindex="0" aria-label="${w.name}">${put('way' + w.to + w.side, x, y, b, d, Z(y), .8)}</a>`); }
  if (s.where === 'prison') out.push(`<a class="hot townie" data-act="fence" data-v="" role="button" tabindex="0" aria-label="The man at the fence" style="left:${u(FENCE.x - 41)};top:${u(FENCE.y - 138)};width:${u(83)};height:${u(145)};z-index:${Z(FENCE.y)}"><svg viewBox="-60 -200 120 210"><ellipse rx="27" ry="5" opacity=".28"/>${avatar(QUILL.look, { mood: 40 })}</svg></a>`);
  const mine = s.where ? -1 : s.things.includes('super') ? 1 : s.things.includes('saloon') ? 3 : s.things.includes('coupe') ? 2 : -1; if (mine >= 0) { const [b, d] = thing('car', mine); out.push(put('car' + mine, home.x + 40, home.y + 76, b, d, 4, .62)); }
  // traffic, on the roads that only go one way across the map
  const across = P.roads.filter((q) => q.kind === 'road' && !q.loop && !q.quiet && q.line.every((p, i) => !i || p[0] > q.line[i - 1][0] - 2) && q.line.at(-1)[0] - q.line[0][0] > 1500); across.push(...across);
  across.forEach((q, i) => { const l = i % 2 ? [...q.line].reverse() : q.line, e = (i % 2 ? -1 : 1) * q.w * .2, [b, d] = thing('car', i + 2), T = Math.round(l.length * 22 / 190); out.push(`<div class="drive" style="z-index:5;transform:scale(var(--z))"><div style="offset-path:path('M${l.filter((_, j) => j % 2 === 0).map(([x, y]) => `${x.toFixed(0)} ${(y + e).toFixed(0)}`).join('L')}');animation-duration:${T}s;animation-delay:${-Math.round(T * rnd(s.day, i + 3))}s">${put('car' + (i + 2), 0, 14, b, d, 5, .62).replaceAll('*var(--z)', '')}</div></div>`.replace('<i ', i % 2 ? '<i ' : '<i data-r="1" ')); });
  { const q = P.roads.find((x) => x.kind === 'road' && level(x) && !x.loop), at = []; for (let i = 6; i < q.line.length; i += 17) { const [x, y] = q.line[i], Y = y - q.w / 2 - 14; if (!P.wet(x, Y, 10) && x > 60 && x < W - 60 && !P.taken.some((t) => Math.abs(t.x - x) < 44 && Math.abs(t.y - Y) < 60)) at.push([x, Y]); } const [b, d] = thing('pole'); at.forEach(([x, y], i) => { out.push(put('pole', x, y, b, d, Z(y), .72)); const n = at[i + 1]; if (n && Math.hypot(n[0] - x, n[1] - y) < 560) out.push(`<svg class="wires" viewBox="0 0 ${Math.abs(n[0] - x).toFixed(0)} ${(Math.abs(n[1] - y) + 60).toFixed(0)}" style="left:${u(Math.min(x, n[0]))};top:${u(Math.min(y, n[1]) - 212)};width:${u(Math.abs(n[0] - x))};height:${u(Math.abs(n[1] - y) + 60)}">${[0, 15].map((v) => { const a = y - Math.min(y, n[1]) + v, e = n[1] - Math.min(y, n[1]) + v, w = Math.abs(n[0] - x), f = n[0] > x; return `<path d="M0 ${f ? a : e}Q${w / 2} ${(a + e) / 2 + 58} ${w} ${f ? e : a}" fill="none" stroke="#1c1a1c" stroke-width="1.6" opacity=".7"/>`; }).join('')}</svg>`); }); }
  if (light !== 'day') { out.push(`<i class="dark ${light}${s.clock != null ? ' turning' : ''}"></i>`); for (const q of list.filter((q) => q.main)) out.push(`<i class="glow" style="left:${u(q.x - q.w * .8)};top:${u(q.y - 190)};width:${u(q.w * 1.6)};height:${u(270)}"></i>`); for (const [k, x, y] of bits(s, P, se, lk)) if (k === 'lamp') out.push(`<i class="glow" style="left:${u(x - 105)};top:${u(y - 222)};width:${u(210)};height:${u(250)}"></i>`); }
  if (P.n === 14) { for (const [i, y] of [[0, 360], [1, 500], [2, 620]]) out.push(`<i class="fog" style="left:0;top:${u(y - 150)};width:${u(W)};height:${u(300)};animation-delay:${-i * 13}s"></i>`); if (light !== 'day') for (const [x, y, k] of [.08, .2, .33, .48, .62, .77, .9].map((f, i) => [W * f, 604, ['#e6b95c', '#c9594a', '#5f9a94'][i % 3]])) out.push(`<i class="gleam" style="left:${u(x - 26)};top:${u(y)};width:${u(52)};height:${u(64)};--k:${k}"></i>`); }
  const man = (x, y, w, o, act, v, name, d, z) => `<a class="hot townie" data-act="${act}" data-v="${v}" role="button" tabindex="0" aria-label="${name}" style="left:${u(x - 41)};top:${u(y - 138)};width:${u(83)};height:${u(145)};z-index:${z ?? Z(y)}"><svg viewBox="-60 -200 120 210"><ellipse rx="27" ry="5" opacity=".28"/><g ${d < 0 ? 'transform="scale(-1 1)"' : ''}>${avatar(w, o)}</g></svg></a>`;
  for (const q of locals(s)) out.push(man(q.x, q.y, PEOPLE[q.k].look, { mood: 20 + s.people[q.k].trust * .7 }, 'local', q.k, PEOPLE[q.k].name, Math.round(q.x) % 2 ? 1 : -1));
  for (const q of folk(s)) { const new1 = !spokeToday(s, q.id); out.push(man(q.x, q.y, lookOf(q.id), { mood: 30 + (s.folk.met[q.id]?.bond || 10) * .6 }, 'folk', q.id, person(q.id).name, Math.round(q.x) % 2 ? 1 : -1)); if (new1) out.push(`<svg class="says" viewBox="0 0 44 34" style="left:${u(q.x - 17)};top:${u(q.y - 168)};width:${u(38)};height:${u(29)};z-index:${Z(q.y)}"><path d="M4 3H40V24H25L20 32 17 24H4Z" fill="${s.folk.met[q.id]?.num ? '#e0b03c' : '#f6eedb'}" stroke="#241813" stroke-width="2"/><path d="M12 13.500h.1M22 13.500h.1M32 13.500h.1" stroke="#241813" stroke-width="5" stroke-linecap="round"/></svg>`); }
  for (let i = 0, N = s.where === 'prison' ? 3 : s.where === 'airport' || s.where === 'harbour' ? 7 : s.clock != null ? 10 : 15; i < N; i++) { const p = kerbside(P, s.day * 31 + i); if (Object.values(P.spots).some((q) => Math.abs(q.x - p.x) < 50 && Math.abs(q.y + 34 - p.y) < 40)) continue; out.push(man(p.x, p.y, who((s.day + i * 3) % 12), { mood: 26 + (i * 17) % 60 }, 'bark', i, 'Somebody passing', i % 4 < 2 ? 1 : -1)); }
  if (!s.where) for (const id of ready) { const q = list.find((x) => x.id === (id === 'job' ? 'work' : P0(s) ? 'hq' : 'crime')); out.push(`<svg class="pinned" viewBox="-24 -60 48 62" style="left:${u(q.x - 24)};top:${u(q.y - 196)};width:${u(48)};height:${u(62)}"><path d="M0 0L-15-19A21 21 0 1 1 15-19Z" fill="#e0b03c" stroke="#fff3d8" stroke-width="2"/><path d="M-3-49H4L2-31H-2ZM-3-26H3V-20H-3Z" fill="#241813"/></svg>`); }
  return `<div id="world" role="group" aria-label="The town. Tap a building or a person to go to them.">${out.join('')}</div>`;
}
/** Rain for about one day in three, more in spring and autumn, never in winter. Other countries have their own weather. */
export const raining = (s) => { const P = here(s); if (P.clime) return rnd(s.day, 77 + P.n) < P.rain; const se = s.saga ? Math.floor((s.day - 1) / 14) % 4 : 0; return s.day > 1 ? rnd(s.day, 77) < [.45, .15, .5, 0][se] : true; };
