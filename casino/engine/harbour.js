// The Harbour, south of town: boats in the night, the market that is not there by day, and the lighthouse. No DOM.
import { barred, r2, rand, note, away, need, fail, feel, usd, dirtyTotal, hoursLeft, spend, week } from './life.js';
import { spendCash } from './score.js';
import { areaOf } from './saga.js';
import { CURIOS, infoOf, going, round, curios, TRADE_IN } from './goods.js';
import { caught } from './fate.js';
import { mod, learn } from './self.js';
import { on, light, pass, clockOf, DAY } from './clock.js';
import { PLACES } from './abroad.js';
import { FOLK } from './cast.js';
import { follow } from './page.js';

export const SCALE = [1, 2, 5, 15, 60, 200];
export const scaleOf = (s) => SCALE[areaOf(s)] || 1;
/** crates: what your unstamped goods would sell for with papers. hid: what is under the lighthouse floor. */
export const newBay = () => ({ crates: 0, runs: 0, day: 0, boat: 0, fake: false, gear: [], stall: false, tip: 0, party: 0, met: 0, got: [], gotDay: 0, hid: { clean: 0, dirty: 0, drug: 0, gun: 0 } });
const B = (s) => (s.bay ||= newBay());
export const dark = (s) => !on(s) || light(s) === 'night';

// ---- the docks
const ship = (name, line, cost, worth, risk, years, runs, games) => ({ name, line, cost, worth, risk, years, runs, games });
export const SHIPS = {
  crate: ship('A few crates', 'Cigarettes, cameras, and a box nobody mentions.', 300, 460, .04, 1, 0, [['balance', 'plates']]),
  box: ship('A container', 'The paperwork says “teapots”.', 1200, 1950, .06, 3, 2, [['drive', 'boat']]),
  hold: ship('The whole hold', 'The captain has gone for a very long walk.', 4000, 7000, .09, 6, 6, [['drive', 'boat'], ['sneak', 'quay']]),
  hijack: ship('Take somebody else’s', 'It is not stealing if they stole it first.', 0, 1300, .13, 8, 3, [['sneak', 'quay'], ['drive', 'boat']]),
};
/** The three boats at the marina. Each makes a night run safer; `far` is how many countries you can reach without a passport. */
export const BOATS = [null, { name: 'Rowing boat with ideas', cost: 2500, safe: .85, far: 2 }, { name: 'Old trawler', cost: 14000, safe: .7, far: 5 }, { name: 'Motor yacht', cost: 90000, safe: .55, far: 13 }];
export const boatCost = (s, n) => BOATS[n].cost * Math.max(1, scaleOf(s) / 5);
export const shipCost = (s, k) => SHIPS[k].cost * scaleOf(s);
export const shipWorth = (s, k) => Math.round(SHIPS[k].worth * scaleOf(s));
export const shipRisk = (s, k, play = .8) => (s.admin?.safe ? 0 : Math.min(.6, SHIPS[k].risk * (1 + s.heat2 / 100) * mod(s, 'bust') * (B(s).boat ? BOATS[B(s).boat].safe : 1) * (B(s).gear.includes('lamp') ? .7 : 1) * (B(s).tip === s.day ? .5 : 1) * (1.6 - .9 * play)));
export const noShip = (s, k) => (barred(s) ? barred(s) : B(s).day === s.day ? 'One boat a night. It has been.' : B(s).runs < SHIPS[k].runs ? `They do not know you yet. Land ${SHIPS[k].runs - B(s).runs} more.` : s.clean < shipCost(s, k) ? `Needs ${usd(shipCost(s, k))}.` : '');
/** Brings a load ashore. Bad play lands less of it; getting caught costs you the load and a day in court. */
export function land(s, k, play) {
  away(s); const x = SHIPS[k] || fail('No such boat.'), no = noShip(s, k), b = B(s); if (no) fail(no); const cost = shipCost(s, k), risk = shipRisk(s, k, play); need(s, cost); s.clean = r2(s.clean - cost); b.day = s.day; pass(s, 60); s.heat2 = Math.min(100, r2(s.heat2 + x.risk * 40)); learn(s, 'nerve', .15);
  if (rand(s) < risk) { const fine = Math.round(shipWorth(s, k) * .15); s.court += fine; note(s, 'The coastguard was waiting behind the wall.', -cost, 'bad'); caught(s, 'Smuggling', x.years); return { how: 'caught', years: x.years, fine }; }
  if (play < .25) { feel(s, -4); note(s, 'Most of it went into the water.', -cost, 'bad'); return { how: 'lost' }; }
  const got = Math.round(shipWorth(s, k) * (.6 + .4 * play)); b.crates = r2(b.crates + got); b.runs++; note(s, `${x.name}: landed. ${usd(got)} of goods, once somebody stamps them.`, -cost, 'crime'); return { how: 'landed', got };
}
/** Unstamped goods sell at the night market for less, in money that needs washing. */
export const UNDER = .72;
export function sellCrates(s) { away(s); const b = B(s), x = r2(b.crates * UNDER); if (b.crates < 1) fail('You have no goods.'); if (!marketOn(s)) fail('There is nobody here to buy them.'); b.crates = 0; s.dirty.loose = r2(s.dirty.loose + x); note(s, 'Sold the goods with no questions and no receipt.', x, 'dirty'); return x; }

// ---- the black market: some nights
const mix = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const seed = (s) => s.nook?.seed || String(s.id).length * 97;
export const marketDay = (s, d = s.day) => d % 5 === 1 || d % 5 === 3;
export const marketOn = (s) => marketDay(s) && dark(s);
export const nextMarket = (s) => { let d = s.day; while (!marketDay(s, d)) d++; return d - s.day; };
export const GEAR = {
  scanner: ['Police scanner', 'You hear them before they see you. Every police risk down 12%.', 4000],
  lamp: ['Blackout lamps', 'A boat with no lights at all. Smuggling risk down 30%.', 3000],
  picks: ['Old locksmith’s set', 'It opens things. One-night crimes 20% safer.', 5000],
};
export const gearCost = (s, k) => GEAR[k][2] * Math.max(1, scaleOf(s) / 2);
export const FAKE = 6000, fakeCost = (s) => FAKE * Math.max(1, scaleOf(s) / 2);
const pay = (s, cost, text, kind = 'crime') => { need(s, cost); s.clean = r2(s.clean - cost); note(s, text, -cost, kind); };
const trading = (s) => { away(s); if (!marketOn(s)) fail('There is nobody here.'); };
export function buyGear(s, k) { trading(s); if (!GEAR[k]) fail('He does not have that.'); if (B(s).gear.includes(k)) fail('You have one.'); pay(s, gearCost(s, k), `Bought at the night market: ${GEAR[k][0].toLowerCase()}.`); B(s).gear.push(k); }
export function buyFake(s) { trading(s); if (B(s).fake) fail('You are already somebody else.'); pay(s, fakeCost(s), 'A new passport. The photograph is kind.'); B(s).fake = true; }
/** Three stolen things a night, for well under what a pawn shop would give you. */
export function table(s) {
  const area = areaOf(s), all = Object.keys(CURIOS).filter((k) => CURIOS[k].tier <= area && CURIOS[k].tier >= area - 2), out = []; const b = B(s);
  for (let i = 0; i < 3 && all.length; i++) { const k = all.splice(Math.floor(mix(s.day * 7 + i, seed(s)) * all.length), 1)[0]; out.push({ i, k, name: infoOf(k).name, icon: infoOf(k).icon, ask: Math.max(5, round(going(s, k) * (.5 + .22 * mix(s.day + i * 31, seed(s) + 5)))), gone: b.gotDay === s.day && b.got.includes(i) }); }
  return out;
}
export function buyHot(s, i) {
  trading(s); const x = table(s)[i]; if (!x || x.gone) fail('It is gone.'); if (curios(s).length >= TRADE_IN.room) fail('You have nowhere to put it.'); pay(s, x.ask, `Bought at the night market: ${x.name.toLowerCase()}.`, 'asset'); const b = B(s);
  if (b.gotDay !== s.day) { b.gotDay = s.day; b.got = []; } b.got.push(i); s.stuff.push({ id: s.nextStuff = (s.nextStuff || 0) + 1, k: x.k, paid: x.ask, day: s.day }); return x;
}

// ---- the fish market
export const STALL = { cost: 3500, cap: 500, cut: .1, earn: 60 }, stallCost = (s) => STALL.cost * scaleOf(s), stallCap = (s) => STALL.cap * scaleOf(s);
export function buyStall(s) { away(s); if (B(s).stall) fail('It is already yours.'); pay(s, stallCost(s), 'You own a fish stall now. Nobody counts fish.', 'asset'); B(s).stall = true; }
export const RUMOUR = 25;
const poisons = (s) => Object.keys(s.folk?.met || {}).filter((id) => FOLK[id]?.cop && !s.folk.met[id].turned && !s.folk.met[id].burnt && !(B(s).told || []).includes(id));
/** Always true. That is why it costs money. */
export function rumour(s) {
  away(s); if (s.weekly['b-talk'] === s.day) fail('That is all she knows today.'); const cost = RUMOUR * scaleOf(s); need(s, cost); s.clean = r2(s.clean - cost); s.weekly['b-talk'] = s.day; pass(s, 20); const p = poisons(s), n = rand(s);
  if (p.length && n < .4) { const id = p[Math.floor(rand(s) * p.length)]; (B(s).told ||= []).push(id); return { cop: id, text: `“${FOLK[id].name}? Buys nothing. Asks everything. My sister cleans at the station, and there is a locker with that name on it.”` }; }
  if (n < .75 && B(s).day !== s.day) { B(s).tip = s.day; return { text: '“The patrol boat has a hole in it. Do not ask who made the hole.” Tonight’s boat is half the risk.' }; }
  const d = nextMarket(s); return { text: d ? `“There is a market ${d === 1 ? 'tomorrow night' : `in ${d} nights`}. You did not hear it from a woman holding a cod.”` : '“Tonight, after dark, behind the long shed. Bring cash and no friends.”' };
}
/** Monday: the stall turns a little dirty money into fish. */
export function bayMonday(s) {
  const b = B(s); if (b.stall && !s.office) { const x = Math.min(Math.floor(dirtyTotal(s)), stallCap(s)), had = s.clean, extra = STALL.earn * scaleOf(s); if (x > 0) spendCash(s, x); const got = r2(x * (1 - STALL.cut)); s.clean = r2(had + got + extra); note(s, x ? 'The fish stall had a very good week, on paper.' : 'The fish stall sold some actual fish.', r2(got + extra), 'good'); }
  if (b.crates > 0 && rand(s) < .1 * (s.admin?.safe ? 0 : 1)) { const x = r2(b.crates / 2); b.crates = r2(b.crates - x); note(s, `Customs opened the shed and took ${usd(x)} of unstamped goods.`, 0, 'bad'); }
}

// ---- the marina
export function buyBoat(s, n) { away(s); const b = B(s), x = BOATS[n] || fail('No such boat.'); if (b.boat >= n) fail('Yours is better.'); pay(s, boatCost(s, n), `${x.name}: yours.`, 'asset'); b.boat = n; feel(s, 6); }
export const partyCost = (s) => 1500 * scaleOf(s);
export const noParty = (s) => (B(s).boat < 3 ? 'Nobody dresses up for a trawler. It needs the yacht.' : B(s).party === week(s) ? 'Once a week. The neighbours are also boats.' : hoursLeft(s) < 2 ? 'Too late tonight.' : s.clean < partyCost(s) ? `Needs ${usd(partyCost(s))}.` : '');
export function party(s) { away(s); const no = noParty(s); if (no) fail(no); spend(s, 2); pay(s, partyCost(s), 'A party on the water. One man went home by swimming.', 'home'); B(s).party = week(s); feel(s, 16); s.stress = Math.max(0, r2(s.stress - 10)); s.buzz = Math.min(.2, r2(s.buzz + .06)); s.social = s.day; const fans = Math.round(20 + s.page.followers * .02); if (s.page.open !== false) follow(s, fans); return fans; }
/** The countries your boat can reach. Nobody out there asks for a passport. */
export const reachable = (s) => Object.keys(PLACES).slice(0, B(s).boat ? BOATS[B(s).boat].far : 0);
export const SAIL = 240, LEAVE = 1380;
export function sail(s, to) {
  away(s); const b = B(s); if (to === 'home') { if (!b.sailed) fail('Your boat is not here.'); s.where = 'harbour'; b.sailed = false; pass(s, SAIL); note(s, 'Sailed home, with the lights off.', 0, 'home'); return { first: false }; }
  if (!reachable(s).includes(to)) fail('Your boat would not make it.'); if (s.clock != null && s.clock >= LEAVE) fail(`The tide is wrong after ${clockOf(LEAVE)}.`);
  const first = !s.abroad.been[to]; s.abroad.been[to] ||= s.day; (s.abroad.seen ||= {})[to] = s.day; s.where = to; b.sailed = true; pass(s, SAIL); note(s, 'Left the country without telling the country.', 0, 'crime'); if (first) feel(s, 8); return { first };
}

// ---- the lighthouse
export const keeps = (s) => { const h = B(s).hid; return h.clean + h.dirty + h.drug + h.gun; };
/** Nothing down there can be fined, raided, divided or found. It does not earn anything either. */
export function hide(s, what, share = 1) {
  away(s); const h = B(s).hid; let x = 0;
  if (what === 'clean') { x = Math.floor(Math.max(0, s.clean) * share); s.clean = r2(s.clean - x); h.clean = r2(h.clean + x); }
  else if (what === 'dirty') { x = Math.floor(dirtyTotal(s) * share); let left = x; for (const k of ['loose', 'gun', 'drug']) { const t = Math.min(s.dirty[k], left); s.dirty[k] = r2(s.dirty[k] - t); left = r2(left - t); } h.dirty = r2(h.dirty + x); }
  else if (what === 'drug' || what === 'gun') { x = Math.floor((s.stash[what] || 0) * share); s.stash[what] = r2(s.stash[what] - x); h[what] = r2(h[what] + x); } else fail('Not that.');
  if (x < 1) fail('There is nothing to hide.'); note(s, `${usd(x)} went under the lighthouse floor.`, 0, 'crime'); return x;
}
export function dig(s, what) {
  away(s); const h = B(s).hid, x = h[what] || 0; if (x < 1) fail('The hole is empty.'); if ((what === 'drug' || what === 'gun') && !s.ops[what]) fail('You have nowhere to sell it from.'); h[what] = 0;
  if (what === 'clean') s.clean = r2(s.clean + x); else if (what === 'dirty') s.dirty.loose = r2(s.dirty.loose + x); else s.stash[what] = r2(s.stash[what] + x); note(s, `${usd(x)} came back up, slightly damp.`, 0, 'crime'); return x;
}
/** Who is up there tonight. One a night, and never the same offer twice running. */
export const MEETS = {
  file: ['A sergeant with a folder', '“This is you,” he says. “It is quite thick.”', 'Buy the folder', 'Police heat down 30', 900],
  stamp: ['A clerk from City Hall', '“I have a stamp in my bag. I am not supposed to have a stamp in my bag.”', 'Borrow the stamp', 'Your next goods are stamped for nothing', 500],
  pilot: ['The harbour pilot', '“I decide which boats I see.”', 'Buy him glasses', 'Tomorrow’s boat is half the risk, and the docks count it as a landing', 700],
};
export const tonight = (s) => Object.keys(MEETS)[s.day % 3], meetCost = (s) => MEETS[tonight(s)][4] * scaleOf(s);
export const noMeet = (s) => (!dark(s) ? 'Nobody comes up before dark.' : B(s).met === s.day ? 'They have gone.' : '');
export function meetUp(s) {
  away(s); const no = noMeet(s); if (no) fail(no); const k = tonight(s); pay(s, meetCost(s), `Met somebody at the lighthouse: ${MEETS[k][0].toLowerCase()}.`); const b = B(s); b.met = s.day; pass(s, 40); learn(s, 'charm', .1);
  if (k === 'file') s.heat2 = Math.max(0, r2(s.heat2 - 30)); else if (k === 'stamp') s.hill.stamp++; else { b.tip = b.day === s.day ? s.day + 1 : s.day; b.runs++; } return k;
}

// ---- on the run
export const RUN = { cover: 22 };
/** Out of the riot and south: slow, dark and wet, and by morning far fewer people are looking. */
export function runSouth(s, play) { if (!s.fugitive) fail('Nobody is after you.'); s.where = 'harbour'; s.heat2 = Math.max(15, Math.round(70 - 50 * play)); if (s.clock != null) s.clock = Math.max(s.clock, DAY.danger - 60); note(s, 'You lay under nets until the lights stopped moving.', 0, 'crime'); return s.heat2; }
/** Or west: with somebody else’s passport it is simply a flight. Without one, you are betting on a tired man at a desk. */
export const westOdds = (s, play) => (B(s).fake ? 1 : .2 + .45 * play);
export function runWest(s, to, play) {
  if (!s.fugitive) fail('Nobody is after you.'); const b = B(s), ok = b.fake || rand(s) < westOdds(s, play); if (!ok) { s.heat2 = 100; s.where = 'airport'; note(s, 'He looked at the photograph for too long. You ran.', 0, 'bad'); return false; }
  b.fake = false; s.where = to; s.abroad.been[to] ||= s.day; (s.abroad.seen ||= {})[to] = s.day; s.heat2 = 20; note(s, 'By breakfast you were in another country.', 0, 'good'); return true;
}
