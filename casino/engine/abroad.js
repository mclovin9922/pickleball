// The airport and the thirteen countries behind it: what you ship through them, who you do business with, and where you own a house. No DOM.
// s.where is where you are standing: null in your own town, 'airport', 'prison', or the id of a country.
import { barred, r2, rand, note, away, fail, need, feel, owe, usd } from './life.js';
import * as C from './config.js';
import { pass, clockOf } from './clock.js';
import { mod, learn, odds } from './self.js';
import { tell } from './fate.js';
import { hand } from './folk.js';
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
export const canFly = (s) => (!s.fugitive || !!s.bay?.fake) && (s.saga ? !!s.saga.spec : s.quit);
export const whyNot = (s) => (canFly(s) ? '' : s.fugitive && !s.bay?.fake ? 'He looks at your face, then at a sheet of paper, then at your face. You need another passport first.' : s.saga?.path ? '“Purpose of travel?” You do not have one. Come back when you have dug deep enough to know what you are.' : '“Purpose of travel?” You do not have one. Dig down twice, find out what you are, and ask again.');
export const ticket = (id) => Math.round(C.LANDS[id].str ** 1.6 / 10) * 50;
export const FLIGHT = 150, LAST = 1470; // minutes in the air, and when the desk shuts
/** Flies somewhere, or home with 'home'. */
export function fly(s, to) {
  away(s); if (to !== 'home' && !isLand(to)) fail('No flights there.'); if (to !== 'home' && !canFly(s)) fail(whyNot(s)); const from = s.where, cost = ticket(to === 'home' ? from : to); if (to === from) fail('You are already here.');
  if (s.clock != null && s.clock >= LAST) fail(`The desk shut at ${clockOf(LAST)}. First flight is in the morning.`);
  const fare = to === 'home' ? 0 : cost; if (fare) need(s, fare); s.clean = r2(s.clean - fare); pass(s, FLIGHT);
  if (to === 'home') { s.where = 'airport'; s.bay.sailed = false; note(s, 'Flew home.', 0, 'home'); return { first: false }; }
  const first = !s.abroad.been[to]; s.abroad.been[to] ||= s.day; (s.abroad.seen ||= {})[to] = s.day; s.where = to; if (s.fugitive) s.bay.fake = false; note(s, `Flew to ${C.LANDS[to].name}, and back whenever you like.`, -fare, 'home'); if (first) feel(s, 8); return { first };
}

// ---- crates: a line for the criminal side
export const ROUTE = { cost: 40000, back: .09, top: 3, lost: .06, up: [1, 1.5, 2.25] };
const crooked = (s) => !!(s.ops.drug || s.ops.gun || Object.keys(s.rackets).length);
const base = (id) => Math.round(ROUTE.cost * size(id) ** 3 / 500) * 500;
export const routeCost = (s, id) => { const n = s.abroad.routes[id]?.level || 0; return n >= ROUTE.top ? 0 : Math.round(base(id) * ROUTE.up[n]); };
/** What is wrong in a country, or null. Nothing you own there pays while it lasts. */
export const trouble = (s, id) => s.abroad?.trouble?.[id] || null;
export const routePays = (s, id, r = s.abroad.routes[id]) => (r ? Math.round(base(id) * ROUTE.up.slice(0, r.level).reduce((a, b) => a + b, 0) * ROUTE.back * r.terms * mod(s, 'crime')) : 0);
export function noRoute(s, id) {
  if (s.where !== id) return 'You have to be there.'; if (trouble(s, id)) return 'Not until the trouble here is settled.'; if (s.bureau) return barred(s); if (!crooked(s)) return 'You have nothing to ship. Get something crooked running at home first.'; if (!routeCost(s, id)) return 'This is as big as it gets.';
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
export const reach = (s) => 1 + (s.abroad?.ties || []).reduce((t, id) => t + (trouble(s, id) ? 0 : tieGain(s, id)), 0) + hand(s, 'firms');
/** income: what all your companies clear in a normal week, before tax. */
export const tieCost = (id, income) => Math.round(Math.max(TIE.floor * size(id) ** 2, income * TIE.share) / 500) * 500;
export function noTie(s, id, income) { if (s.where !== id) return 'You have to be there.'; if (trouble(s, id)) return 'Not until the trouble here is settled.'; if (s.abroad.ties.includes(id)) return 'You have an office here.'; if (!Object.keys(s.firms).length) return 'You need a company before anybody here wants to meet it.'; const c = tieCost(id, income); return s.clean < c ? `It takes ${usd(c)}.` : ''; }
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

// ---- trouble: a country you stop visiting stops being yours
const w = (kind, who, line, hand) => ({ kind, who, line, hand });
/** kind decides what you can do about it yourself: a gang is fought, police are robbed of their file, a ministry has a safe, and a strike is talked down. */
export const TROUBLES = {
  bell: w('strike', 'The dock union', 'The docks are out. They have a list of demands, and you are the third one.'),
  eska: w('gang', 'The Moor Boys', 'Four cousins and a tractor. They have been telling people your crates are theirs.'),
  doru: w('strike', 'The Works Committee', 'Nobody has worked since Tuesday. They say it is about soup. It is not about soup.'),
  pent: w('gang', 'The Vale family', 'The Signora died. There are two sons, and each has sent you the same bill.'),
  morv: w('police', 'Inspector Prosper', 'A new inspector with a clean desk. Your name is the only thing on it.'),
  tama: w('gang', 'The Harbor Kings', 'They took the pier in the night. They wave at your boats now.'),
  ilva: w('state', 'The Office of Manners', 'Your papers are in order. That is what worries them. Everything is frozen, politely.'),
  orse: w('police', 'The coast guard', 'Somebody counted the cod. There were too many cod.'),
  khar: w('gang', 'The Well Men', 'They have closed the road to anybody who does not pay for the shade.'),
  vesh: w('state', 'The new Minister', 'There was a parade after all. Everybody you paid is in a photograph with a line through it.'),
  soll: w('police', 'The yacht squad', 'Two officers, one very fast boat, and a warrant with your middle name on it.'),
  quil: w('state', 'The Compliance Board', 'An algorithm has flagged you. Nobody can explain it, and nobody can stop it.'),
  aste: w('state', 'The Palace', 'The Chamberlain has been replaced by a man who writes everything down.'),
};
export const HANDS = { gang: ['Face them', [['defend', 'door']]], police: ['Steal the file', [['sneak', 'yard']]], state: ['Open the safe', [['code', 'locks']]], strike: null };
export const TROUBLE = { quiet: 2, each: .1, most: .45, atOnce: 2, worse: 4, peace: 8, fame: .65, fee: 2, floor: 3000, wire: 2, good: .6 };
export const holdings = (s, id) => (s.abroad.routes[id] ? 1 : 0) + (s.abroad.ties.includes(id) ? 1 : 0) + villasOf(s, id).length;
export const troubled = (s) => Object.keys(s.abroad.trouble || {});
/** Weeks since you last showed your face there. */
export const gone = (s, id) => Math.floor((s.day - (s.abroad.seen?.[id] ?? s.day)) / 7);
export const troubleOdds = (s, id) => { const c = s.abroad.calm?.[id]; return !holdings(s, id) || trouble(s, id) || s.where === id || (c && s.day < c.until) ? 0 : Math.min(TROUBLE.most, Math.max(0, gone(s, id) - TROUBLE.quiet) * TROUBLE.each) * TROUBLE.fame ** (c?.n || 0); };
/** Settling it with money: about two weeks of what you make there. By wire from home it is double. */
export const fee = (s, id, wire) => Math.round(Math.max(TROUBLE.floor * size(id) ** 2, (routePays(s, id) + villasOf(s, id).reduce((t, x) => t + C.PROPS[x.type].rent, 0)) * TROUBLE.fee) * (wire ? TROUBLE.wire : 1) / 100) * 100;
export function settle(s, id, text, cost = 0) { const c = (s.abroad.calm ||= {}); c[id] = { n: (c[id]?.n || 0) + 1, until: s.day + TROUBLE.peace * 7 }; delete s.abroad.trouble[id]; note(s, text, -cost, 'good'); }
const real = (s, id) => trouble(s, id) || fail('It is quiet there.');
export function payOff(s, id) { away(s); real(s, id); const c = fee(s, id, s.where !== id); need(s, c); s.clean = r2(s.clean - c); settle(s, id, `${TROUBLES[id].who}: paid. ${C.LANDS[id].name} is open again.`, c); }
export const noTry = (s, id) => (s.where !== id ? 'You have to be there.' : s.abroad.tried['t-' + id] === s.day ? 'You have had your try today.' : '');
export const talkOdds = (s, id) => odds(s, 'charm', Math.min(8, 3 + size(id)) + (TROUBLES[id].kind === 'strike' ? -1.5 : 0));
function tried(s, id, won, text) { s.abroad.tried['t-' + id] = s.day; if (won) { settle(s, id, text); feel(s, 8); } else { feel(s, -6); s.stress = Math.min(100, s.stress + 4); note(s, `${TROUBLES[id].who} did not budge.`, 0, 'bad'); } return won; }
export function talkDown(s, id) { away(s); real(s, id); const no = noTry(s, id); if (no) fail(no); learn(s, 'charm', .2); return tried(s, id, rand(s) < talkOdds(s, id), `You talked ${TROUBLES[id].who.replace(/^The /, 'the ')} round. ${C.LANDS[id].name} is open again.`); }
export function byHand(s, id, play) { away(s); real(s, id); const no = noTry(s, id); if (no) fail(no); learn(s, 'nerve', .2); return tried(s, id, play >= TROUBLE.good, `You dealt with ${TROUBLES[id].who.replace(/^The /, 'the ')} yourself. ${C.LANDS[id].name} remembers.`); }
/** What goes when you leave it too long: a step of the route, then the state of a villa, then the office. */
function worse(s, id) {
  const q = s.abroad.routes[id], v = villasOf(s, id).find((x) => !x.broken), name = C.LANDS[id].name;
  if (q) { if (--q.level < 1) delete s.abroad.routes[id]; return `${name}: they took ${q.level < 1 ? 'the whole line' : 'half your crates'} while you were not looking.`; }
  if (v) { v.broken = true; return `${name}: somebody has been living in your ${C.PROPS[v.type].name.toLowerCase()}. It needs work.`; }
  if (s.abroad.ties.includes(id)) { s.abroad.ties = s.abroad.ties.filter((x) => x !== id); return `${name}: your office is a shoe shop now.`; } return '';
}
export function troubleMonday(s) {
  const all = (s.abroad.trouble ||= {}), seen = (s.abroad.seen ||= {}); if (abroad(s)) seen[s.where] = s.day;
  for (const id of Object.keys(all)) { if (!holdings(s, id)) { delete all[id]; continue; } if (++all[id].weeks % TROUBLE.worse === 0) { const text = worse(s, id); if (text) { note(s, text, 0, 'bad'); feel(s, -5); } } }
  for (const id of Object.keys(PLACES)) if (holdings(s, id)) seen[id] ??= s.day;
  if (Object.keys(all).length >= TROUBLE.atOnce) return;
  for (const id of Object.keys(PLACES)) { const p1 = troubleOdds(s, id); if (!p1 || rand(s) >= p1) continue; all[id] = { since: s.day, weeks: 0 }; note(s, `Trouble in ${C.LANDS[id].name}: ${TROUBLES[id].who.replace(/^The /, 'the ')}.`, 0, 'bad'); if (!hand(s, 'abroad')) tell(s, { kind: 'abroad', land: id }); return; }
}

/** Monday: the crates that got through. */
export function abroadMonday(s) {
  troubleMonday(s);
  for (const id of Object.keys(s.abroad.routes)) { if (trouble(s, id)) continue;
    const x = routePays(s, id); if (rand(s) < ROUTE.lost * mod(s, 'bust')) { note(s, `Customs opened the wrong crate in ${C.LANDS[id].name}. Nothing from there this week.`, 0, 'bad'); continue; }
    owe(s, 'loose', x); note(s, `The line through ${C.LANDS[id].name} paid.`, x, 'dirty');
  }
}
export const weeklyIn = (s) => Object.keys(s.abroad.routes).reduce((t, id) => t + (trouble(s, id) ? 0 : routePays(s, id)), 0);
