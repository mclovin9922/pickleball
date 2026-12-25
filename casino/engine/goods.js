// Things you buy in town and keep at home, and the pawn shop's shelf, where some of them are worth more than he thinks.
import { r2, rand, note, away, fail, need, feel, usd } from './life.js';
import { areaOf } from './saga.js';
import { learn, odds } from './self.js';

const g = (name, shop, cost, spot, mood, line, o = {}) => ({ name, shop, cost, spot, mood, line, ...o });
/** Each has a place at home, and only the newest thing in a place is on show. `mood` is what living with it does every night. */
export const GOODS = {
  daisies: g('Daisies', 'florist', 12, 'vase', .6, 'Picked this morning. By somebody.', { days: 5 }), roses: g('A dozen roses', 'florist', 38, 'vase', 1.2, 'The traditional way to say you forgot.', { days: 7 }),
  lilies: g('White lilies', 'florist', 55, 'vase', 1.4, 'Popular at both ends of a marriage.', { days: 9 }), orchid: g('Orchid', 'florist', 140, 'vase', 1.6, 'It will die if you look at it wrong.', { days: 21 }), cactus: g('Cactus', 'florist', 9, 'sill', .3, 'For people who know themselves.'),
  portable: g('Portable television', 'tvs', 90, 'tv', .5, 'Four channels. Three are the same man.', { film: 1 }), colour: g('Big colour television', 'tvs', 420, 'tv', 1, 'Now the bad news has skin tones.', { film: 2 }), console: g('Walnut console television', 'tvs', 1600, 'tv', 1.6, 'It is mostly furniture, and proud of it.', { film: 4 }), wall: g('Television the size of a wall', 'tvs', 9000, 'tv', 2.4, 'The actors are larger than your family.', { film: 6 }), radio: g('Radio', 'tvs', 35, 'radio', .4, 'Jazz until midnight, then a man breathing.'),
  wine: g('Cheap red', 'liquor', 9, 'bottle', 0, 'Best before the lid comes off.', { drink: 1 }), whisky: g('Bottle of whisky', 'liquor', 42, 'bottle', 0, 'Older than your boss’s last apology.', { drink: 2 }), champagne: g('Champagne', 'liquor', 130, 'bottle', 0, 'For when there is something to celebrate, or nothing.', { drink: 3 }),
  goldfish: g('Goldfish', 'fish', 15, 'bowl', .6, 'He was next to the cod. You could not leave him there.'), lamp: g('Reading lamp', 'hardware', 28, 'lamp', .4, 'Now you can see the walls. Sorry.'), rug: g('Red rug', 'hardware', 75, 'rug', .6, 'It covers the stain. You did not ask which.'), heater: g('Electric heater', 'hardware', 60, 'heater', .5, 'Both bars work. The smell is normal, he says.'),
  coffin: g('Economy coffin', 'pell', 300, 'chest', .8, 'As a coffee table it is a bargain. As a coffin it is honest.'), clock: g('Cuckoo clock', 'shoes', 48, 'clock', .3, 'The cuckoo is on strike, except at four in the morning.'),
};
const c = (name, base, tier, icon) => ({ name, base, tier, icon }), q = (plain, name, base, tier, icon) => ({ plain, name, base, tier, icon });
/** Second-hand things: what they usually go for, and the first part of town where they turn up. */
export const CURIOS = {
  ring: c('Somebody’s wedding ring', 60, 0, 'ring'), trumpet: c('Dented trumpet', 45, 0, 'horn'), camera: c('Folding camera', 85, 0, 'camera'), typer: c('Typewriter, no E', 40, 0, 'box'), guitar: c('Five-string guitar', 95, 0, 'guitar'), medal: c('Medal for bravery', 70, 0, 'medal'), teeth: c('Gold tooth', 55, 0, 'medal'), bear: c('Stuffed badger', 30, 0, 'beast'), globe: c('Globe with two Bellmeres', 65, 0, 'globe'),
  sax: c('Good saxophone', 420, 1, 'horn'), fur: c('Fur coat, one owner', 520, 1, 'box'), chess: c('Ivory chess set', 380, 1, 'box'), pocket: c('Silver pocket watch', 610, 1, 'watch'), binocs: c('Racing binoculars', 260, 1, 'camera'),
  carriage: c('Carriage clock', 2400, 2, 'clock'), harp: c('Small harp', 3100, 2, 'guitar'), pearls: c('String of pearls', 4200, 2, 'ring'), sabre: c('Officer’s sabre', 1900, 2, 'blade'),
  emerald: c('Loose emerald', 16000, 3, 'gem'), bronze: c('Bronze horse', 21000, 3, 'beast'), folio: c('First edition', 12000, 3, 'book'), tiara: c('Duchess’s tiara', 90000, 4, 'gem'), icon: c('Gilt icon', 70000, 4, 'canvas'), clockwork: c('Clockwork nightingale', 420000, 5, 'beast'), sceptre: c('Sceptre, slightly bent', 600000, 5, 'blade'),
};
/** The ones he has not recognised. On the shelf they look like nothing. */
export const RARES = {
  violin: q('Old violin, no label', 'Cremona violin', 5200, 0, 'guitar'), stamp: q('Envelope of old stamps', 'Inverted Swan stamp', 3600, 0, 'book'), comic: q('Box of comics', 'Captain Harbor, issue one', 2800, 0, 'book'), daub: q('Ugly little painting', 'Lost harbour study by Vantongen', 7400, 0, 'canvas'),
  watch: q('Watch, stopped', 'Admiral’s chronometer', 26000, 1, 'watch'), vase: q('Umbrella stand', 'Imperial vase', 120000, 2, 'box'), stone: q('Paperweight', 'Uncut blue diamond', 900000, 3, 'gem'), map: q('Framed place mat', 'First map of Kharos', 6e6, 4, 'canvas'), egg: q('Enamel egg timer', 'The missing Orlov egg', 4e7, 5, 'gem'),
};
export const TRADE_IN = { cut: .88, rare: .72, fake: .12, used: .4, room: 8, slots: 6, turn: 3, rare1: .018, fake1: .12 };
const T = TRADE_IN, hash = (...a) => { let h = 2166136261; for (const ch of a.join()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const book = (s) => { s.nook ||= { seed: Math.floor(rand(s) * 1e6), turn: -1, got: [], seen: {} }; const t = Math.floor((s.day - 1) / T.turn); if (s.nook.turn !== t) Object.assign(s.nook, { turn: t, got: [], seen: {} }); return s.nook; };
export const infoOf = (k) => GOODS[k] || CURIOS[k] || RARES[k], round = (x) => (x < 200 ? Math.round(x) : x < 5000 ? Math.round(x / 5) * 5 : Number(x.toPrecision(3)));
/** What a second-hand thing goes for in a given week: it drifts between about 60% and 140% of its usual price. */
export function going(s, k, w = Math.floor(s.day / 7)) { const n = book(s), a = hash(n.seed, k, 'a') * 6.283, b = hash(n.seed, k, 'b') * 6.283; return (CURIOS[k] || RARES[k]).base * (1 + .28 * Math.sin(w * .7 + a) + .13 * Math.sin(w * 1.9 + b)); }
export const trend = (s, k) => { const w = Math.floor(s.day / 7); return w ? going(s, k, w) / going(s, k, w - 1) - 1 : 0; };
/** What is on his shelf. It turns over every three days. */
export function shelf(s) {
  const n = book(s), area = areaOf(s), all = Object.keys(CURIOS).filter((k) => CURIOS[k].tier <= area && CURIOS[k].tier >= area - 2), out = [];
  for (let i = 0; i < T.slots; i++) {
    const h = (x) => hash(n.seed, n.turn, i, x), odd = Object.keys(RARES).filter((k) => RARES[k].tier <= area && RARES[k].tier >= area - 1), rare = odd.length > 0 && h('r') < T.rare1;
    const pool = all.filter((k) => !out.some((o) => o.k === k)), k = rare ? odd[Math.floor(h('k') * odd.length)] : pool[Math.floor(h('k') * pool.length)], v = going(s, k), fake = !rare && v > 50 && h('f') < T.fake1;
    out.push({ i, k, rare, fake, icon: infoOf(k).icon, name: rare ? RARES[k].plain : CURIOS[k].name, ask: round(rare ? v * (.05 + .12 * h('p')) : v * (.82 + .5 * h('p'))), gone: n.got.includes(i), seen: n.seen[i] || null });
  }
  return out;
}
export const curios = (s) => s.stuff.filter((x) => !GOODS[x.k]);
export function pickUp(s, i) {
  away(s); const x = shelf(s)[i] || fail('It is gone.'); if (x.gone) fail('It is gone.'); if (curios(s).length >= T.room) fail(`You have nowhere to put it. ${T.room} is the most you can store.`); need(s, x.ask);
  s.clean = r2(s.clean - x.ask); s.nook.got.push(i); s.stuff.push({ id: s.nextStuff = (s.nextStuff || 0) + 1, k: x.k, paid: x.ask, day: s.day, ...(x.fake ? { fake: 1 } : {}), ...(x.rare ? { rare: 1 } : {}), ...(x.seen?.sure ? { known: 1 } : {}) }); note(s, `Bought at the pawn shop: ${x.name.toLowerCase()}.`, -x.ask, 'asset'); return x;
}
/** Turns something over in your hands. One look each: brains decide whether you see what it is. */
export function lookAt(s, i) {
  away(s); const x = shelf(s)[i] || fail('It is gone.'); if (x.seen) return x.seen; const sure = rand(s) < Math.max(.25, odds(s, 'brains', 3.5)); learn(s, 'brains', .05);
  const v = usd(round(going(s, x.k))), text = !sure ? 'You turn it over twice and nod, like somebody who knows.' : x.rare ? `You stop breathing. This is the ${RARES[x.k].name}, and it is worth about ${v}. Put it down slowly.` : x.fake ? 'Painted, glued, and stamped “geniune”. It is a fake.' : `It is real. These go for about ${v} this week.`;
  return s.nook.seen[i] = { sure, text, good: sure ? (x.rare ? 2 : x.fake ? -1 : 0) : null };
}
/** What he gives you for something you own, or 0 if he will not have it. */
export function offerFor(s, x) { const k = x.k, d = GOODS[k]; if (d) return d.days || d.drink ? 0 : round(d.cost * T.used); return Math.max(1, round(going(s, k) * (x.fake ? T.fake : x.rare ? T.rare : T.cut))); }
export function sellStuff(s, id) {
  away(s); const x = s.stuff.find((q2) => q2.id === +id) || fail('You do not have that.'); if (x.day === s.day) fail('He will not buy it back the same day. It is a matter of pride.'); const got = offerFor(s, x) || fail('He does not want that.');
  s.stuff = s.stuff.filter((q2) => q2 !== x); s.clean = r2(s.clean + got); const d = infoOf(x.k); note(s, `Sold: ${d.name.toLowerCase()}.`, got, 'asset'); return { got, up: r2(got - x.paid), fake: !!x.fake, rare: x.rare ? d.name : '', name: d.name };
}

export const own = (s, k) => s.stuff.some((x) => x.k === k);
export function buyGood(s, k, free = false) {
  away(s); const d = GOODS[k] || fail('Not for sale.'); if (!d.days && !d.drink && own(s, k)) fail('You already have one at home.'); if (d.drink && s.stuff.filter((x) => x.k === k).length >= 3) fail('Three is a cellar. Four is a cry for help.');
  if (!free) { need(s, d.cost); s.clean = r2(s.clean - d.cost); } if (d.days) s.stuff = s.stuff.filter((x) => GOODS[x.k]?.spot !== d.spot); s.stuff.push({ id: s.nextStuff = (s.nextStuff || 0) + 1, k, paid: free ? 0 : d.cost, day: s.day }); note(s, `${d.name}, for the house.`, free ? 0 : -d.cost, 'home'); return d;
}
/** The same shops, from your phone: they charge a fifth more to climb your stairs, and they never close. */
export const DROP = 1.2, dropCost = (k) => Math.ceil(GOODS[k].cost * DROP);
export function orderIn(s, k) { away(s); const d = GOODS[k] || fail('Not for sale.'), fee = dropCost(k) - d.cost; need(s, dropCost(k)); buyGood(s, k); s.clean = r2(s.clean - fee); note(s, 'Delivery.', -fee, 'home'); return d; }
export const FOOD = { noodles: ['Noodles', 14, 4, 'There were two forks in the bag. That hurt a little.'], pizza: ['Pizza for four', 26, 6, 'It was not for four.'], good: ['The good place', 60, 9, 'They drew a small heart on the box.'] };
export const ate = (s) => s.weekly.takeout === s.day;
export function eatIn(s, k) { away(s); const [n, cost, mood, line] = FOOD[k] || fail('They do not make that.'); if (ate(s)) fail('You have eaten.'); need(s, cost); s.clean = r2(s.clean - cost); s.weekly.takeout = s.day; feel(s, mood); note(s, `${n}, delivered.`, -cost, 'home'); return line; }
/** What is on show at home: the newest thing in each place, and the best of what you picked up second-hand. */
export function shown(s) { const out = {}; for (const x of s.stuff) { const d = GOODS[x.k]; if (d) out[d.spot] = { ...x, wilted: !!d.days && s.day - x.day > d.days }; } const cu = curios(s).slice(-3); if (cu.length) out.shelf = cu; return out; }
/** Flowers bought at the counter can go straight to the person you should have bought them for. */
export function giveFlowers(s, k) { away(s); const d = GOODS[k]; if (!d?.days || !s.partner) fail('There is nobody to give them to.'); need(s, d.cost); if (s.weekly.bouquet === Math.floor(s.day / 7)) fail('Twice in a week looks like guilt.'); s.weekly.bouquet = Math.floor(s.day / 7); s.clean = r2(s.clean - d.cost); const up = Math.round(3 + Math.sqrt(d.cost)); s.partner.bond = Math.min(100, s.partner.bond + up); feel(s, 4); note(s, `Took ${s.partner.name} ${d.name.toLowerCase()}.`, -d.cost, 'home'); return up; }
/** What the television adds to an evening in front of it. */
export const filmBonus = (s) => { const t = shown(s).tv; return t ? GOODS[t.k].film : 0; };
export const comfort = (s) => Math.min(4, Object.entries(shown(s)).reduce((n, [spot, x]) => n + (spot === 'shelf' || x.wilted ? 0 : GOODS[x.k].mood), 0));
export function stuffNight(s) {
  if (!s.stuff?.length) return; feel(s, comfort(s)); const dead = s.stuff.find((x) => GOODS[x.k]?.days && s.day - x.day > GOODS[x.k].days + 6); if (dead) { s.stuff = s.stuff.filter((x) => x !== dead); note(s, `You finally threw out the ${GOODS[dead.k].name.toLowerCase().replace(/^a /, '')}.`, 0, 'home'); }
}
