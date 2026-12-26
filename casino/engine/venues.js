// Every other door in town: the shops, the bar, the church, the houses, and the places with your name on them.
import { barred, r2, rand, note, away, fail, need, feel, spend, hoursLeft, tasks, week, dirtyTotal, usd } from './life.js';
import * as C from './config.js';
import { areaOf } from './saga.js';
import { sway, known } from './people.js';
import { learn, odds, mod } from './self.js';
import { follow } from './page.js';
import { spendCash } from './score.js';
import { GOODS, shelf, buyGood } from './goods.js';
import { SCENES, SETS } from './nights.js';

const SCALE = [1, 2, 5, 15, 60, 200], act = (id, label, o) => ({ id, label, hours: 0, ...o });
/** In the order the shop fronts go up along the street. `say` is what the person behind the counter tells you. */
export const VENUES = {
  florist: { name: 'The florist', keeper: 'Bettina', say: ['“Birthday, funeral or apology?” She already has the paper out.', '“Lilies are for the dead and for hotels.”', '“Water them. That is the whole secret. Nobody does it.”'] },
  liquor: { name: 'The liquor store', keeper: 'Abe', say: ['“I do not judge. I do keep a list.”', '“That one is for cooking. That one is for cooking badly.”', '“You want a bag? Everybody wants a bag.”'], acts: [act('kerb', 'The kerb', { cost: 14, hours: 2, sub: 'Drink it here', from: 'kerb', art: 'bottle' })] },
  tvs: { name: 'The television shop', keeper: 'Mr. Oslo', say: ['Forty screens, one weather man. He looks tired on all of them.', '“This one is the same as that one, but you will like yourself more.”', '“The guarantee is that it is a television.”'] },
  hardware: { name: 'The hardware store', keeper: 'Dolores', say: ['“Rope, tape, shovel. No, I do not ask. I just add it up.”', '“You are holding it backwards, love.”'] },
  fortunes: { name: 'The fortune teller', keeper: 'Zofia', say: ['“I knew you would come. I also knew you would not wipe your feet.”', '“The spirits take cash.”'], acts: [act('fortune', 'Have it read', { cost: 20, hours: 1, daily: true, scene: 'fortune', art: 'cards' })] },
  shoes: { name: 'The shoe shop', keeper: 'Renzo', say: ['“They will stretch. Or you will.”', '“I sold a man one shoe last week. I think about him a lot.”'], acts: [act('kicks', 'Good shoes', { cost: 95, once: true, sub: 'You walk faster', art: 'shoes' })] },
  fish: { name: 'The fish shop', keeper: 'Big Carlo', say: ['“Fresh? It winked at me this morning.”', '“Do not name them. That is how it starts.”'], acts: [act('supper', 'Buy supper', { cost: 16, hours: 1, daily: true, e: { mood: 6, stress: -2 }, line: 'You fry it in butter with the window open. Every cat in the Flats writes down your address.', art: 'fishes' })] },
  tailor: { name: 'The tailor', keeper: 'Mr. Abruzzi', say: ['“Black. For any occasion. For the last occasion.”', '“You have one long arm. It is fine. Nobody has two good ones.”'], acts: [act('dress', 'New outfit', { ui: 'restyle', sub: 'A new outfit', art: 'rack' })] },
  bingo: { name: 'The bingo hall', keeper: 'Lorraine', say: ['“Eyes down, love. Not at me. At the card.”', '“Nobody here is lucky. They are just early.”'], acts: [act('bingo', 'Play a card', { cost: 12, scales: true, hours: 1, daily: true, scene: ['bingowin', 'bingolose', .18], art: 'bingo' })] },
  keys: { name: 'The key cutter', keeper: 'Ignatius', say: ['“Yours, or anybody’s?” He is only half joking.', '“Every key opens something. That is what keeps me up.”'], acts: [act('oddkey', 'Odd keys', { cost: 8, scales: true, daily: true, scene: ['lucky', 'unlucky', .05], art: 'keys2' })] },
  dentist: { name: 'The dentist', keeper: 'Dr. Mold', say: ['“This will not hurt. Me.”', 'There is a fish tank in the waiting room. The fish have perfect teeth.'], acts: [act('teeth', 'A cleaning', { cost: 85, hours: 1, weekly: true, scene: 'dentist', art: 'chair' })] },
  taxi: { name: 'The taxi office', keeper: 'Yusuf', say: ['“Two minutes,” he says, to every phone in the room.', '“We know a longer way. It is scenic. It is mostly bridges.”'], acts: [act('ride', 'Get a ride', { cost: 6, ui: 'ride', sub: 'Anywhere in town', art: 'phones' }), act('scenic', 'The long way', { cost: 22, hours: 1, weekly: true, scene: 'taxi', art: 'carkeys' })] },
  diner: { name: 'Rosa’s bar', keeper: 'Rosa', who: 'rosa', say: ['“You look like you want to talk. It is two dollars more.”', '“Closing time is when the last person stops crying.”'], acts: [act('drinks', 'Drink', { cost: 26, hours: 2, sub: 'Make a night of it', from: 'bar', social: true, art: 'taps' }), act('pie', 'The special', { cost: 9, daily: true, scene: 'pie', art: 'pie' })] },
  laundry: { name: 'The laundry', keeper: 'Mr. Pike', say: ['“We clean anything,” he says, and looks at your pockets.', '“Machine two is broken. Machine three is worse. Four is religious.”'], acts: [act('spin', 'Do a wash', { cost: 4, hours: 1, daily: true, scene: 'spin', art: 'washer' }), act('rinse', 'Machine six', { ui: 'rinse', weekly: true, art: 'washer2' })] },
  church: { name: 'St. Jude’s', keeper: 'Father Nolan', say: ['“God sees everything.” He looks up. “So does Mrs. Okafor.”', '“The roof fund is at eleven dollars. It has been a strong year.”'], acts: [act('candle', 'Light a candle', { cost: 5, daily: true, e: { mood: 3, stress: -4 }, line: 'You light one for the people you miss, and one for the people you owe.', art: 'candles' }), act('confess', 'Confession', { hours: 1, weekly: true, scene: 'confess', art: 'booth' })] },
  police: { name: 'The police station', keeper: 'The sergeant', say: ['He is asleep with his eyes open. It is a skill.', '“Is this about the thing, or the other thing?” You say neither. He writes that down.'], acts: [act('wanted', 'The wall', { ui: 'wanted', art: 'wanted' }), act('lost', 'Lost property', { weekly: true, scene: 'lost', art: 'lostbox' })] },
  pell: { name: 'Pell & Daughters', keeper: 'Mrs. Pell', say: ['“You have your father’s shoulders,” she says. “Forty-four long.”', '“Economy, Respectable or Guilty. Most families go with Guilty.”'], acts: [act('measure', 'Try one', { hours: 1, weekly: true, scene: 'funeral', art: 'casket' })] },
  doctor: { name: 'The clinic', keeper: 'Dr. Abara', say: ['“How are you sleeping?” You laugh. She writes down the laugh.', '“Cash only.” That is the first thing she says about your health.'], acts: [act('checkup', 'Check-up', { cost: 150, ui: 'doctor', weekly: true, hours: 1, art: 'chair' })] },
  // outside town: the airport, the prison road, and the seven doors every foreign city has
  terminal: { name: 'The airport', keeper: 'The desk', say: ['“Anything to declare?” Not out loud.', '“Window or aisle?” There is only one seat left. It is neither.', '“Your flight is on time.” She sounds as surprised as you.'], acts: [act('fly', 'Departures', { ui: 'fly', sub: 'Where to?', art: 'flights' }), act('coffee', 'Bad coffee', { cost: 9, scales: true, daily: true, e: { mood: 2, stress: -2 }, line: 'It is four times the price and half the coffee. You feel like a man going somewhere.', art: 'taps' })] },
  hangar: { name: 'The hangar', keeper: 'Dot', say: ['“She flies. Do not ask me how. I just take off the bits that rattle.”', '“If you hear a bang, that is normal. If you hear two, look at me.”'], acts: [act('wing', 'Sit in one', { hours: 1, daily: true, e: { mood: 5, stress: -5, skill: { hands: .08 } }, line: 'Dot lets you hold the stick. You go nowhere, very well.', art: 'carkeys' })] },
  canteen: { name: 'The Last Call', keeper: 'Captain Bru', say: ['“I have never missed a landing. I have been early to a few.”', '“Fly you? I am off duty. I am always off duty.”'], acts: [act('lastcall', 'Drink with pilots', { cost: 26, hours: 2, sub: 'Miss a flight', from: 'bar', social: true, art: 'taps' })] },
  visitors: { name: 'The visitor centre', keeper: 'Officer Lund', say: ['“Name of inmate?” You do not have one. “Give it time.”', '“You cannot bring that in.” You were not holding anything.'], acts: [act('leaflet', 'Leaflets', { daily: true, e: { mood: 1 }, line: '“So You Know Somebody Inside.” The photograph is of a duck pond. Somebody has drawn a tiny ladder on it.', art: 'bingo' })] },
  bail: { name: 'Bail bonds', keeper: 'Sweet Lou', say: ['“Everybody is innocent for ten percent.”', '“I had your picture up once. Wrong man. Nice picture.”'], acts: [act('advice', 'Free advice', { daily: true, e: { mood: 2, stress: -3, skill: { brains: .05 } }, line: '“Never run in good shoes, never lie in a short sentence, and never use my brother.”', art: 'phones' })] },
  hotel: { name: 'The hotel', keeper: 'The porter', say: ['He carries your bag eleven feet, and waits.', '“The hot water is between six and six ten.”'], acts: [act('bed', 'Your room', { ui: 'bed', sub: 'Sleep here', art: 'armchair' }), act('bath', 'The baths', { cost: 60, scales: true, hours: 1, daily: true, e: { mood: 6, stress: -12 }, line: 'Hot water, cold tiles, and an old man who sings. For an hour nobody knows your name.', art: 'washer' })] },
  freight: { name: 'The freight office', keeper: 'Your contact', say: ['“We had never met before today.” You had not. It still sounds like a lie.', '“You ship. I sign. Nobody reads.”'], acts: [act('route', 'Ship crates', { ui: 'route', sub: 'For your side of things', art: 'crates' })] },
  hall: { name: 'The trade hall', keeper: 'The secretary', say: ['“They will see you now.” Nobody comes for forty minutes.', 'She has written your name wrong. It is a better name.'], acts: [act('tie', 'Shake hands', { ui: 'tie', sub: 'For your companies', art: 'marble' })] },
  villas: { name: 'The villa agent', keeper: 'Valentina', say: ['“It has character.” It has no roof.', '“The last owner left in a hurry. He was very clean about it.”'], acts: [act('villa', 'What is for sale', { ui: 'villa', sub: 'Dear, and worth it', art: 'keys2' })] },
  tavern: { name: 'The bar', keeper: 'The barman', say: ['He pours before you point.', 'He says something long, and everybody laughs. Then he buys you one.'], acts: [act('abroad', 'Drink', { cost: 26, scales: true, hours: 2, sub: 'You know the word for it', from: 'bar', social: true, art: 'taps' }), act('word', 'Local news', { ui: 'trouble', sub: 'Who runs this town', art: 'phones' })] },
  market: { name: 'The antique shop', keeper: 'The dealer', say: ['“Very old.” It is still warm.', '“For you, a special price.” It is written on the wall.'], acts: [act('trinket', 'The good shelf', { ui: 'trinket', sub: 'Cheap here, not at home', art: 'stand1' })] },
  docks: { name: 'The docks', keeper: 'Harbourmaster Quy', say: ['“Which boat?” There are nine. “There are no boats.”', '“Sign here. Not your name.”'], acts: [act('ship', 'Tonight’s boat', { ui: 'ship', sub: 'One a night', art: 'crates' }), act('goods', 'Your goods', { ui: 'goods', sub: 'What came ashore', art: 'drawers' })] },
  blackmkt: { name: 'The long shed', keeper: 'Mr. Nobody', say: ['“We are not here.” He is quite clearly here.', '“No refunds, no names, no flash photography.”'], acts: [act('hot', 'The blanket', { ui: 'hot', sub: 'Fell off things', art: 'stand1' }), act('gear', 'Tools and papers', { ui: 'gear', sub: 'For the careful', art: 'keys2' }), act('fence1', 'Sell your goods', { ui: 'fence1', sub: 'No stamp needed', art: 'crates' })] },
  fishmkt: { name: 'The fish market', keeper: 'Old Bettina', say: ['“That one was alive this morning. So was I.”', '“You are holding it wrong.” It is a fish.'], acts: [act('rumour', 'Ask what she heard', { ui: 'rumour', sub: 'Never wrong', art: 'fishes' }), act('stall', 'The empty stall', { ui: 'stall', sub: 'Nobody counts fish', art: 'stand1' })] },
  marina: { name: 'The marina', keeper: 'Commodore Pell-Hughes', say: ['“She is not a boat, she is a decision.”', '“The sea does not ask for a passport. It is one of its better qualities.”'], acts: [act('boats', 'Boats for sale', { ui: 'boats', sub: 'Slightly used', art: 'flights' }), act('sail', 'Cast off', { ui: 'sail', sub: 'No passport needed', art: 'carkeys' }), act('yacht', 'Throw a party', { ui: 'yacht', sub: 'On the water', art: 'bottle' })] },
  lighthouse: { name: 'The lighthouse', keeper: 'The keeper', say: ['He nods. That is the whole conversation, and it was a good one.', '“I keep the light. I do not keep records.”'], acts: [act('meetup', 'Somebody upstairs', { ui: 'meetup', sub: 'After dark', art: 'candles' }), act('floor', 'The loose floorboard', { ui: 'floor', sub: 'What is not found', art: 'drawers' })] },
  cityhall: { name: 'City Hall', keeper: 'Mrs. Dray', say: ['“You need form nine.” Where is form nine? “You need form eight.”', '“The mayor is in a meeting.” He waves at you from the meeting.'], acts: [act('stamp', 'Permits', { ui: 'stamp', sub: 'Make it legal', art: 'drawers' }), act('council', 'The council votes', { ui: 'council', sub: 'Once a week', art: 'phones' })] },
  courthouse: { name: 'The courthouse', keeper: 'The clerk of the court', say: ['“Name?” You give it. “Oh,” she says. “You.”', '“Silence in court.” Nobody had said anything.'], acts: [act('record', 'Your record', { ui: 'record', sub: 'Read it, or lose it', art: 'drawers' }), act('retain', 'Hire a lawyer early', { ui: 'retain', sub: 'Before you need one', art: 'phones' }), act('watch', 'Watch a trial', { daily: true, hours: 1, e: { mood: 2, skill: { brains: .12 } }, line: 'A man is accused of stealing a horse. The horse is in court. The horse looks guilty.', art: 'candles' })] },
  gala: { name: 'The Gala Hall', keeper: 'Madame Orlova', say: ['“You are on the list. You are at the bottom of it, but it is a very good list.”', '“Tonight we are raising money. It is not clear what for.”'], acts: [act('gala', 'Tonight’s gala', { ui: 'gala', sub: 'After dark', art: 'bottle' })] },
  precinct: { name: 'Police headquarters', keeper: 'Commissioner Haas', say: ['“We have met,” he says. You have not.', '“Take a seat. Not that one. That one is evidence.”'], acts: [act('file', 'Your file', { ui: 'file', sub: 'See what they have', art: 'drawers' }), act('losefile', 'The evidence room', { ui: 'losefile', sub: 'Ask nicely', art: 'phones' })] },
  club: { name: 'The private club', keeper: 'Mr. Sterne', say: ['“We do not have members. We have friends. There is a fee.”', '“Somebody died in that chair. Sir is still in it.”'], acts: [act('word', 'A word over lunch', { ui: 'word', sub: 'One favor a week', art: 'armchair' }), act('backroom', 'The back room', { ui: 'backroom', sub: 'The door has no handle', art: 'booth' })] },
};
export const SHOPLINE = Object.keys(VENUES).slice(0, 12);
export const venueOf = (at) => (/^shop\d/.test(at) ? VENUES[SHOPLINE[+at.slice(4)]] : VENUES[at]);
export const venueKey = (at) => (/^shop\d/.test(at) ? SHOPLINE[+at.slice(4)] : at);
export const goodsAt = (key) => Object.keys(GOODS).filter((k) => GOODS[k].shop === key);
export const price = (s, a) => (a.cost || 0) * (a.scales ? SCALE[areaOf(s)] : 1);

const today = (s) => { if (s.errands?.day !== s.day) s.errands = { day: s.day, did: [] }; return s.errands.did; };
/** Why something in a shop is not on offer right now, or ''. */
export function noAct(s, a) {
  if (a.once && s.flags[a.id]) return 'You have a pair.'; if (a.daily && today(s).includes(a.id)) return 'Once a day is enough.'; if (a.weekly && s.weekly['v-' + a.id] === week(s)) return 'Once a week is enough.';
  if (a.hours && tasks(s).length) return 'Finish work first.'; if (a.hours && hoursLeft(s) < a.hours) return 'It is too late tonight.'; if (price(s, a) > s.clean) return `You need ${usd(price(s, a))}.`; return '';
}
/** Does what a scene or a visit does to you. Returns what changed, for the screen. */
export function land(s, e) {
  const cash = e.cash ? Math.max(-Math.floor(s.clean), Math.round(e.cash * SCALE[areaOf(s)])) : 0; if (cash) s.clean = r2(s.clean + cash);
  if (e.mood) feel(s, e.mood); if (e.stress) s.stress = Math.max(0, Math.min(95, s.stress + e.stress * (e.stress > 0 ? mod(s, 'stress') : 1))); if (e.buzz) s.buzz = Math.min(C.BUZZ.max, r2(s.buzz + e.buzz * C.BUZZ.night)); if (e.fans) follow(s, e.fans);
  if (e.bond && s.partner) s.partner.bond = Math.max(1, Math.min(100, s.partner.bond + e.bond)); for (const [k, d] of Object.entries(e.skill || {})) learn(s, k, d); for (const [k, d] of Object.entries(e.trust || {})) if (known(s, k)) sway(s, k, d);
  if (e.good) try { buyGood(s, e.good, true); } catch { /* you have one */ }
  return { cash, mood: e.mood || 0, stress: e.stress || 0 };
}
/** The scene that comes next from a set: one you have not seen lately. */
export function draw1(s, set) { s.nights ||= []; const all = SETS[set], fresh = all.filter((x) => !s.nights.includes(x)), pool = fresh.length ? fresh : all.filter((x) => x !== s.nights.at(-1)), id = pool[Math.floor(rand(s) * pool.length)]; s.nights = [...s.nights.filter((x) => (fresh.length ? true : !all.includes(x))), id]; return id; }
/** Pays for something and does it. Returns { scene } to play, or { line, got }. */
export function visit(s, at, id) {
  away(s); const v = venueOf(at), a = v?.acts?.find((x) => x.id === id) || fail('Not here.'), no = noAct(s, a); if (no) fail(no); if (a.ui) fail('Ask at the counter.');
  const cost = price(s, a); if (cost) { need(s, cost); s.clean = r2(s.clean - cost); note(s, `${v.name}: ${a.label.toLowerCase()}.`, -cost, 'home'); }
  if (a.daily) today(s).push(a.id); if (a.weekly) s.weekly['v-' + a.id] = week(s); if (a.once) s.flags[a.id] = s.day; if (a.hours) spend(s, a.hours); if (a.social) s.social = s.day;
  const scene = a.from ? draw1(s, a.from) : Array.isArray(a.scene) ? a.scene[rand(s) < a.scene[2] ? 0 : 1] : a.scene; if (scene) return { scene };
  return { line: a.line || 'They squeak, but they squeak quickly.', got: a.e ? land(s, a.e) : null };
}
/** Opens a bottle you have at home. */
export function openBottle(s, id) {
  away(s); const x = s.stuff.find((q) => q.id === id) || fail('It is empty.'), d = GOODS[x.k]; if (!d?.drink) fail('You cannot drink that.'); if (tasks(s).length) fail('Finish work first.'); if (hoursLeft(s) < 1) fail('It is too late tonight.');
  spend(s, 1); s.stuff = s.stuff.filter((q) => q !== x); feel(s, d.drink * 2); if (d.drink > 2 && s.partner) s.partner.bond = Math.min(100, s.partner.bond + 6); note(s, `Opened the ${d.name.toLowerCase().replace('bottle of ', '')}.`, 0, 'home'); return { scene: draw1(s, 'home') };
}
/** Ends a scene: its own outcome, or the one you picked. */
export function endScene(s, id, i) { const x = SCENES[id], p = x.pick?.[i]; return { line: p?.[1] || '', got: land(s, p ? p[2] : x.e || {}) }; }
/** The one true thing a fortune teller says: whether there is something on the pawn shop's shelf. */
export const omen = (s) => { const r = shelf(s).find((x) => x.rare && !x.gone); return r ? `“Somebody poor is sitting on somebody rich. Go to the pawn shop. Ask about the ${r.name.toLowerCase()}.”` : ['“You will come into money. Then it will come out of you.”', '“I see a tall stranger. He is lost. He asks you for directions.”', '“Nothing at the pawn shop today. The spirits checked.”', '“You worry about the wrong man. The right man is worse.”'][s.day % 4]; };

export function fare(s) { away(s); need(s, 6); s.clean = r2(s.clean - 6); }

/** The laundry's other machine: a little dirty money a week, for a cut. */
export const RINSE = { top: 600, cut: .15 };
export const rinseRoom = (s) => Math.min(Math.floor(dirtyTotal(s)), RINSE.top * SCALE[areaOf(s)]);
export function rinse(s) { away(s); if (s.weekly['v-rinse'] === week(s)) fail('He runs it once a week.'); const x = rinseRoom(s); if (x < 1) fail('You have nothing that needs it.'); s.weekly['v-rinse'] = week(s); const had = s.clean; spendCash(s, x); const got = r2(x * (1 - RINSE.cut)); s.clean = r2(had + got); note(s, 'Your money came out of machine six, still warm.', got, 'good'); return got; }

// ---- other people's houses
const TALK = [
  ['“You are not the plumber.” You agree. You stay for coffee anyway.', { mood: 3 }], ['He shows you his model railway. All the tiny passengers are waiting. None of the trains run.', { mood: 3, stress: -2 }], ['She thinks you are her nephew. She gives you ten dollars and tells you to stand up straight.', { cash: 10, mood: 2 }],
  ['Nine cats. One chair. You do not get the chair.', { mood: 3 }], ['He is writing a novel. He reads you the first line. He has been on it since spring.', { mood: 2, skill: { brains: .06 } }], ['They are in the middle of an argument and ask you to settle it. You say “the blue one”. There is a long silence.', { mood: 2, skill: { charm: .06 } }],
  ['A man you have never met cries on your shoulder, thanks you, and shuts the door.', { stress: -4 }], ['“Are you here about the smell?” You are now.', { mood: 1 }], ['She is moving out and cannot carry the lamp. You can.', { mood: 3, good: 'lamp' }], ['He teaches you one chord, and then he teaches it to you again.', { mood: 4 }],
  ['The baby looks at you like a customs officer.', { mood: 3 }], ['He asks if you believe in God, and then if you believe in magnets.', { mood: 2, stress: -1 }], ['There is soup. Nobody explains the soup. It is wonderful.', { mood: 5 }], ['A very old man beats you at chess in nine moves and apologises.', { mood: 1, skill: { brains: .08 } }],
];
const ODDITY = ['A photograph of eleven brothers. One has been cut out.', 'A trophy for second place. There is no first place on the shelf either.', 'The clock is right. Everything else in here is wrong.', 'A jar labelled “buttons”. They are not buttons.', 'Seven umbrellas. It is a small family.', 'A framed letter: “We regret to inform you.” It has pride of place.', 'A phone off the hook. Somebody on the other end is snoring.', 'A half-finished jigsaw of a half-finished jigsaw.'];
const roll = (a, b, n) => { const x = Math.sin(a * 91.7 + b * 47.3 + n * 13.1) * 9187.33; return x - Math.floor(x); };
/** Who is in behind a front door today. */
export function household(s, n) { const d = (k) => roll(n, s.day, k); return { n, empty: d(1) < .26, who: Math.floor(roll(n, 0, 2) * 12), talk: Math.floor(d(3) * TALK.length), odd: ODDITY[(n * 3) % ODDITY.length], done: today(s).includes('house' + n) }; }
export function knock(s, n) { away(s); const h = household(s, n); if (h.empty) fail('Nobody is in.'); if (h.done) return { line: '“You again.” The door closes, politely.', got: null }; const many = today(s).filter((x) => /^house/.test(x)).length; today(s).push('house' + n); s.social = s.day; const [line, e] = TALK[h.talk]; return { line, got: land(s, many < 3 ? e : {}) }; }
export const STEAL = { hard: 4, cash: [25, 95], fine: 120 };
export const stealOdds = (s) => odds(s, 'nerve', STEAL.hard);
/** Goes through the drawers while nobody is in. */
export function rummage(s, n) {
  away(s); if (s.bureau) fail(barred(s)); const h = household(s, n); if (!h.empty || h.done) fail('Not now.'); if (today(s).filter((x) => /^rob/.test(x)).length >= 2) fail('Two in a day is how people get a nickname.'); today(s).push('house' + n, 'rob' + n);
  if (rand(s) < stealOdds(s)) { const x = Math.round((STEAL.cash[0] + rand(s) * (STEAL.cash[1] - STEAL.cash[0])) * SCALE[areaOf(s)]); s.dirty.loose = r2(s.dirty.loose + x); feel(s, -3); learn(s, 'nerve', .1); note(s, 'Went through a stranger’s kitchen drawers.', x, 'dirty'); return { ok: true, x, line: 'It was in the tea tin. It is always in the tea tin.' }; }
  const x = STEAL.fine * SCALE[areaOf(s)]; s.court += x; feel(s, -8); note(s, 'A neighbour saw you in the wrong kitchen. The fine lands on Sunday.', 0, 'bad'); return { ok: false, x, line: 'The front door opens. She is holding shopping. You are holding her spoons.' };
}
