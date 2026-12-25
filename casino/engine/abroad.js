// The airport and the thirteen countries behind it: what you ship through them, who you do business with, and where you own a house. No DOM.
// s.where is where you are standing: null in your own town, 'airport', 'prison', or the id of a country.
import { r2, rand, note, away, fail, need, feel, owe, usd } from './life.js';
import * as C from './config.js';
import { pass, clockOf } from './clock.js';
import { mod, learn } from './self.js';
import { CURIOS, curios, round, going, TRADE_IN } from './goods.js';

const p = (city, line, man, goods, wants, curio, office) => ({ city, line, man, goods, wants, curio, office });
/** For each country: its city, what you notice first, the person at the docks, what goes out in the crates, the kind of company they want, and what is cheap there. */
export const PLACES = {
  bell: p('Port Sallow', 'Brick, rain, and a harbor that has buried better men than you.', 'Mr. Tench', 'coal sacks that are not all coal', 'build', 'binocs', 'The Harbor Exchange'),
  eska: p('Eskgate', 'Wind off the moor. Nobody asks why you came.', 'Agna Roy', 'wool bales, slightly heavy', 'barber', 'chess', 'The Wool Hall'),
  doru: p('Dorn', 'Chimneys. The snow comes down already grey.', 'Foreman Ilk', 'machine parts for machines that do not exist', 'truck', 'typer', 'The Works Committee'),
  pent: p('Pentamar', 'Lemon trees, scooters, and a funeral with a brass band.', 'Signora Vale', 'olive oil, and the other thing', 'club', 'guitar', 'The Merchants’ Table'),
  morv: p('Morrow Vale', 'Pine trees up to the roofs. The bells ring for no reason.', 'The Verger', 'church candles, hollow', 'hotel', 'medal', 'The Old Tithe Barn'),
  tama: p('Tamarra Town', 'Hot rain, tin roofs, and a radio in every window.', 'Captain Lune', 'mangoes on top', 'club', 'trumpet', 'The Sugar House'),
  ilva: p('Ilva', 'Everything is white and polite. You are being watched very politely.', 'Dr. Senn', 'medical samples', 'pharma', 'pocket', 'The Clearing House'),
  orse: p('Orsund', 'Boats pulled up on black stones. The sun is somewhere else.', 'Old Marit', 'frozen cod, packed tight', 'energy', 'camera', 'The Fish Auction'),
  khar: p('Khar', 'Heat like a hand on your chest. The walls are older than your country.', 'Hadim the Scale', 'carpets, rolled around something', 'air', 'sabre', 'The House of Weights'),
  vesh: p('Vesht', 'Wide streets built for parades. No parade today.', 'Comrade Oll', 'surplus, from a war nobody finished', 'studio', 'fur', 'The Ministry of Trade'),
  soll: p('Sollande Bay', 'Palms, yachts, and people who have never waited for a bus.', 'Mr. Amaury', 'champagne, by weight', 'hotel', 'pearls', 'The Yacht Club'),
  quil: p('Quill City', 'Glass towers. Every elevator plays the same song.', 'Ms. Ito-Lane', 'circuit boards, some of them', 'chips', 'carriage', 'The Quill Exchange'),
  aste: p('Astermark', 'Snow on palaces. The guards do not blink, and you check.', 'The Chamberlain', 'icons, freshly painted', 'space', 'harp', 'The Winter Bourse'),
};
export const isLand = (x) => !!PLACES[x];
export const abroad = (s) => isLand(s.where);
export const newAbroad = () => ({ been: {}, routes: {}, ties: [], tried: {} });
const size = (id) => C.LANDS[id].str / 16;
/** Nobody stamps your passport until you are somebody: it takes a specialty, or having quit in a life without chapters. */
export const canFly = (s) => (s.saga ? !!s.saga.spec : s.quit);
export const whyNot = (s) => (canFly(s) ? '' : s.saga?.path ? '“Purpose of travel?” You do not have one. Come back when you have chosen a specialty.' : '“Purpose of travel?” You do not have one. Pick a path in life, then a specialty, and ask again.');
export const ticket = (id) => Math.round(C.LANDS[id].str ** 1.6 / 10) * 50;
export const FLIGHT = 150, LAST = 1470; // minutes in the air, and when the desk shuts
/** Flies somewhere, or home with 'home'. */
export function fly(s, to) {
  away(s); if (to !== 'home' && !isLand(to)) fail('No flights there.'); if (!canFly(s)) fail(whyNot(s)); const from = s.where, cost = ticket(to === 'home' ? from : to); if (to === from) fail('You are already here.');
  if (s.clock != null && s.clock >= LAST) fail(`The desk shut at ${clockOf(LAST)}. First flight is in the morning.`);
  const fare = to === 'home' ? 0 : cost; if (fare) need(s, fare); s.clean = r2(s.clean - fare); pass(s, FLIGHT);
  if (to === 'home') { s.where = 'airport'; note(s, 'Flew home.', 0, 'home'); return { first: false }; }
  const first = !s.abroad.been[to]; s.abroad.been[to] ||= s.day; s.where = to; note(s, `Flew to ${C.LANDS[to].name}, and back whenever you like.`, -fare, 'home'); if (first) feel(s, 8); return { first };
}

// ---- crates: a line for the criminal side
export const ROUTE = { cost: 40000, back: .09, top: 3, lost: .06, up: [1, 1.5, 2.25] };
const crooked = (s) => !!(s.ops.drug || s.ops.gun || Object.keys(s.rackets).length);
const base = (id) => Math.round(ROUTE.cost * size(id) ** 3 / 500) * 500;
export const routeCost = (s, id) => { const n = s.abroad.routes[id]?.level || 0; return n >= ROUTE.top ? 0 : Math.round(base(id) * ROUTE.up[n]); };
export const routePays = (s, id, r = s.abroad.routes[id]) => (r ? Math.round(base(id) * ROUTE.up.slice(0, r.level).reduce((a, b) => a + b, 0) * ROUTE.back * r.terms * mod(s, 'crime')) : 0);
export function noRoute(s, id) {
  if (s.where !== id) return 'You have to be there.'; if (!crooked(s)) return 'You have nothing to ship. Get something crooked running at home first.'; if (!routeCost(s, id)) return 'This is as big as it gets.';
  if (s.abroad.tried[id] === s.day) return 'They have had enough of you today.'; const c = routeCost(s, id); return s.clean < c ? `It takes ${usd(c)} up front.` : '';
}
/** Opens a line, or makes it bigger. How well you handled the crates decides the terms. */
export function openRoute(s, id, play) {
  away(s); const no = noRoute(s, id); if (no) fail(no); s.abroad.tried[id] = s.day; const who = PLACES[id].man;
  if (play < .3) { note(s, `${who} watched you work, and put the money back in your pocket.`, 0, 'crime'); return null; }
  const c = routeCost(s, id), old = s.abroad.routes[id], terms = r2(Math.max(old?.terms || 0, .8 + .4 * Math.min(1, play))); s.clean = r2(s.clean - c); s.abroad.routes[id] = { level: (old?.level || 0) + 1, terms }; learn(s, 'nerve', .2);
  note(s, `${old ? 'A bigger' : 'A new'} line through ${C.LANDS[id].name}.`, -c, 'crime'); return s.abroad.routes[id];
}

// ---- handshakes: business abroad
export const TIE = { each: .03, fit: .06, share: .6, floor: 25000 };
export const tieGain = (s, id) => (s.firms[PLACES[id].wants] ? TIE.fit : TIE.each);
export const reach = (s) => 1 + (s.abroad?.ties || []).reduce((t, id) => t + tieGain(s, id), 0);
/** income: what all your companies clear in a normal week, before tax. */
export const tieCost = (id, income) => Math.round(Math.max(TIE.floor * size(id) ** 2, income * TIE.share) / 500) * 500;
export function noTie(s, id, income) { if (s.where !== id) return 'You have to be there.'; if (s.abroad.ties.includes(id)) return 'You have an office here.'; if (!Object.keys(s.firms).length) return 'You need a company before anybody here wants to meet it.'; const c = tieCost(id, income); return s.clean < c ? `It takes ${usd(c)}.` : ''; }
export function openTie(s, id, income) { away(s); const no = noTie(s, id, income); if (no) fail(no); const c = tieCost(id, income); s.clean = r2(s.clean - c); s.abroad.ties.push(id); learn(s, 'charm', .2); note(s, `Opened an office in ${C.LANDS[id].name}.`, -c, 'asset'); }

// ---- a house in the sun, or the snow
export const villa = (id) => 'v_' + id;
export const villasOf = (s, id) => s.props.filter((x) => x.type === villa(id));
/** What rentals can be seen from here: the ones at home, the ones where you are, and any you own. */
export const listings = (s) => Object.keys(C.PROPS).filter((k) => { const l = C.PROPS[k].land; return l ? s.where === l || s.props.some((x) => x.type === k) : !abroad(s); });

// ---- the market: one thing that is cheap here, once a week
export const priceHere = (s, id) => round(going(s, PLACES[id].curio) * .7);
export const noMarket = (s, id) => (s.weekly['m-' + id] === Math.floor((s.day - 1) / 7) ? 'One a week. He makes them last.' : curios(s).length >= TRADE_IN.room ? 'You have nowhere to put it.' : s.clean < priceHere(s, id) ? `You need ${usd(priceHere(s, id))}.` : '');
export function buyMarket(s, id) { away(s); if (s.where !== id) fail('You have to be there.'); const no = noMarket(s, id); if (no) fail(no); const k = PLACES[id].curio, x = priceHere(s, id); s.weekly['m-' + id] = Math.floor((s.day - 1) / 7); s.clean = r2(s.clean - x); s.stuff.push({ id: s.nextStuff = (s.nextStuff || 0) + 1, k, paid: x, day: s.day }); note(s, `Bought abroad: ${CURIOS[k].name.toLowerCase()}.`, -x, 'home'); return CURIOS[k].name; }

/** Monday: the crates that got through. */
export function abroadMonday(s) {
  for (const id of Object.keys(s.abroad.routes)) {
    const x = routePays(s, id); if (rand(s) < ROUTE.lost * mod(s, 'bust')) { note(s, `Customs opened the wrong crate in ${C.LANDS[id].name}. Nothing from there this week.`, 0, 'bad'); continue; }
    owe(s, 'loose', x); note(s, `The line through ${C.LANDS[id].name} paid.`, x, 'dirty');
  }
}
export const weeklyIn = (s) => Object.keys(s.abroad.routes).reduce((t, id) => t + routePays(s, id), 0);
