// The chapters: a calendar with seasons and ages, goals, the knock, the price, the move and the jump. No DOM.
// Everything here is off unless a life has `s.saga`, which only the chapters page gives it.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd, week, weekday, tasks, work, runOp, evening, sleep, eveningCost, hoursLeft, spend, billsNight, netWorth, job, dirtyTotal } from './life.js';
import { odds, learn, mod } from './self.js';
import { PEOPLE, sway } from './people.js';
import { caught } from './fate.js';
import { nextRank } from './career.js';
import { hunted } from './box.js';
import { wantsAsking } from './family.js';
import { heatX } from './score.js';
import { bizOf } from './biz.js';
import { level } from './empire.js';
import { MEMORIES, LIES, LIE_IDS } from './memories.js';

// ---- the calendar: 2 weeks a season, 4 seasons a year
export const SEASON = 14, YEAR = 56, START = 21, LAST = 78;
export const seasonAt = (day) => Math.floor((day - 1) / SEASON) % 4;
export const ageAt = (day) => START + Math.floor((day - 1) / YEAR);
export const ageOf = (s) => ageAt(s.day);
const sn = (name, line, m, add = {}) => ({ name, line, mod: m, add });
export const SEASONS = [
  sn('Spring', 'New offers are about. Promotions come sooner and people are easier to meet.', { career: 1.5, meet: 1.4 }),
  sn('Summer', 'Festivals and tourists. Crime and followers pay more, and so does everyone’s temper.', { crime: 1.2, fans: 1.3, bust: 1.1 }),
  sn('Fall', 'Tax letters, trials and title fights. Purses are up by half, and the police have quotas.', { bust: 1.2 }),
  sn('Winter', 'Quiet streets. Fewer busts, thinner takings, and presents cost more.', { crime: .85, bust: .8, price: 1.1 }),
];
export const seasonOf = (s) => SEASONS[seasonAt(s.day)];
export const seasonMods = (s) => (s.saga ? seasonOf(s) : null);
export const purseMod = (s) => (s.saga && seasonAt(s.day) === 2 ? 1.5 : 1);
/** Weeks actually lived through, leaving out the years a jump or a cell skipped. */
export const lived = (s) => week(s) - (s.saga?.gone || 0);
export const dateAt = (day) => `${SEASONS[seasonAt(day)].name}, age ${ageAt(day)}`;

// ---- where you live
const hs = (name, line, price, extra, max, motion) => ({ name, line, price, extra, max, motion });
export const HOUSES = {
  modest: hs('Two rooms over a tailor', 'Riverside, technically. You can see the river if you lean.', 10000, 40, 2500, 6),
  good: hs('Brownstone', 'Four floors, one front door, all yours.', 35000, 120, 4000, 10),
  grand: hs('The corner house', 'Everybody who walks past it wonders who lives there.', 120000, 250, 7500, 20),
};
/** The home as this life has it. Chapters price Riverside for someone on the way up. */
export function homeOf(s, i = s.home) { const h = C.HOMES[i], q = s.saga && i === 2 && HOUSES[s.saga.house]; return q ? { ...h, name: q.name, line: q.line, down: q.price, extra: q.extra, max: Math.round(q.max * (s.saga.path === 'roller' ? 1.5 : 1)), motion: q.motion } : h; }

// ---- the paths
const pt = (name, line, wake, specs) => ({ name, line, wake, specs });
export const PATHS = {
  kingpin: pt('Kingpin', 'Own what people are not supposed to want.', 'A crew, a working operation and a card room, all answering to you.', { drugs: ['Drugs', 'Run the plant, then everything in and out of the city.'], arms: ['Arms', 'A warehouse first. Then crews. Then countries.'], hitman: ['Hitman', 'One name on a card, one payment, no questions.'] }),
  tycoon: pt('Tycoon', 'Own the street, then the bank that lent on it.', 'Two places let out and a food truck that runs itself.', { builder: ['Builder', 'Flip a block. Then own the district.'], raider: ['Raider', 'Buy what is failing, and keep the pieces.'], inventor: ['Inventor', 'Start in a garage. End in everybody’s pocket.'] }),
  athlete: pt('Athlete', 'Make them pay to watch you.', 'A sharper pair of hands and a place on better cards.', { champion: ['Champion', 'The belt, and nobody left to take it.'], fixer: ['Match fixer', 'Decide who wins before the bell.'], owner: ['Owner', 'A gym, a stable, a league.'] }),
  celebrity: pt('Celebrity', 'Be the person everyone is talking about.', 'A following that turns up wherever you do.', { actor: ['Actor', 'Bit parts, then leads, then the studio.'], musician: ['Musician', 'Clubs, tours, a label with your name on it.'], influencer: ['Influencer', 'A brand, then a movement, then something stranger.'] }),
  thief: pt('Master thief', 'Take it, and leave them wondering when.', 'Steady hands, cold nerves and a map of good doors.', { safe: ['Safecracker', 'Shops, banks, and one vault.'], art: ['Art thief', 'Swap the masterpiece. Let them guard the copy.'], hacker: ['Hacker', 'Nobody dusts a keyboard for prints.'] }),
  roller: pt('High roller', 'Let them think the house always wins.', 'Your name on the good tables, at half again the limit.', { shark: ['Card shark', 'Back rooms, then the billion-dollar table.'], cheat: ['Cheat', 'A crew, a signal, and the biggest casino there is.'], house: ['House', 'Stop playing at the table. Own it.'] }),
};
/** How well each path fits what you have done so far. The visitor only offers the best three. */
export function fits(s) {
  const n = { kingpin: 2 + Object.keys(s.rackets).length * 2 + (s.ops.drug ? 2 : 0) + s.turf.own.length * 2, tycoon: s.props.length * 2 + (s.firms.truck ? 4 : 0) + (job(s) ? s.career.rank : 0), athlete: s.box.w * 2 + s.box.tier * 2, celebrity: Math.min(8, s.page.followers / 120) + level(s), thief: (s.stats.heists || 0) * 5 + (s.saga.scores || 0), roller: Math.min(9, (s.saga.night || 0) / 1500) };
  const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 3); if (!top.includes('kingpin')) top[2] = 'kingpin'; return top;
}

// ---- goals: any three of five bring the knock
const g = (name, how, at, of) => ({ name, how, at, of });
const base = (s, k) => s.saga.base[k] || 0, best = (s) => Math.max(...Object.entries(s.people).filter(([k, q]) => k !== 'crane' && !q.gone).map(([, q]) => q.trust), 0);
const oldest = (s) => Math.max(0, ...Object.values(s.rackets).map((x) => s.day - Math.max(x.since || s.day, s.saga.from)));
const GOALS = {
  senior: g('Make Senior', 'Good shifts, a boss who trusts you.', (s) => (job(s) ? s.career.rank : s.quit ? 2 : 0), 2),
  racket: g('Hold a racket for a season', 'Side jobs, then Rackets.', oldest, SEASON),
  fights: g('Win three fights', 'Join the gym. Fights are Saturdays.', (s) => s.box.w - base(s, 'w'), 3),
  trust: g('Earn someone’s full trust', 'Ring them, say yes, turn up.', best, 100),
  heist: g('Pull off a heist', 'Side jobs, then Heist. Plan it, crew it, go.', (s) => (s.stats.heists || 0) - base(s, 'heists'), 1),
  seen: g('Become a Regular', 'Motion, from things worth looking at.', (s) => level(s), 2),
  worth: g('Be worth $500,000', 'Everything owned, less all owed.', (s) => Math.max(0, netWorth(s)), 500000),
  hits: g('Close two contracts', 'Plan it. Keep your names apart.', (s) => s.saga.closed, 2),
  turf: g('Hold two districts', 'Side jobs, then Turf.', (s) => s.turf.own.length, 2),
  three: g('Run three rackets at once', 'A bigger operation lets you watch more.', (s) => Object.keys(s.rackets).length, 3),
  lets: g('Let out five places', 'Rentals, of any kind.', (s) => s.props.length, 5),
  profit: g('A company making $5,000 a week', 'Grow the one you have.', (s) => Math.max(0, ...Object.keys(s.firms).map((id) => s.biz[id]?.last?.profit || 0)), 5000),
  rich: g('Put $100,000 in the bank', 'Clean, and all at once.', (s) => s.clean, 100000),
  tier: g('Reach the Regional card', 'Keep winning.', (s) => (s.box.belt ? 3 : s.box.tier), 3),
  wins: g('Win eight more fights', 'Fall pays best.', (s) => s.box.w - base(s, 'w'), 8),
  kos: g('Four knockouts', 'Stop them early.', (s) => s.box.ko - base(s, 'ko'), 4),
  fans: g('25,000 followers', 'Post every day. Risky ones travel further.', (s) => s.page.followers, 25000),
  deal: g('Sign a sponsor for 10,000', 'They watch the count.', (s) => s.page.followers, 10000),
  star: g('Become Connected', 'Motion opens doors.', (s) => level(s), 3),
  jobs: g('Six one-night scores', 'Side jobs, then Scores.', (s) => (s.saga.scores || 0) - base(s, 'scores'), 6),
  heists: g('Two more heists', 'Bigger doors, better crew.', (s) => (s.stats.heists || 0) - base(s, 'heists'), 2),
  steady: g('Reach Nerve 7', 'Nerve grows with every risk you take.', (s) => s.skill.nerve, 7),
  barred: g('Be asked to leave', 'Win so much in one night that they stop dealing.', (s) => s.saga.out - base(s, 'out'), 1),
  night: g('Win $75,000 in one night', 'In one casino, before dawn.', (s) => s.saga.nightCh || 0, 75000),
  nights: g('Five winning nights', 'Leave up by a full table limit.', (s) => (s.saga.ups || 0) - base(s, 'ups'), 5),
};
const SETS = { kingpin: ['hits', 'turf', 'three'], tycoon: ['lets', 'profit', 'rich'], athlete: ['tier', 'wins', 'kos'], celebrity: ['fans', 'deal', 'star'], thief: ['jobs', 'heists', 'steady'], roller: ['barred', 'night', 'nights'] };
export const goalIds = (s) => (s.saga.ch === 1 ? ['senior', 'racket', 'fights', 'trust', 'heist'] : [...SETS[s.saga.path], s.saga.path === 'celebrity' ? 'trust' : 'seen', 'worth']);
export const goals = (s) => goalIds(s).map((id) => { const x = GOALS[id], done = s.saga.done.includes(id), at = done ? x.of : Math.min(x.of, Math.max(0, x.at(s))); return { id, ...x, have: at, done, part: at / x.of }; });
export const NEED = 3, SKIP = [0, 25000, 300000];
export const doneCount = (s) => s.saga.done.length + s.saga.head;
export const canSkip = (s) => !s.saga.skipped && !s.saga.knock && !s.saga.ended;
/** Money opens one door a chapter: somebody important hears you did it. */
export function skipGoal(s, id) { away(s); if (!canSkip(s)) fail('Once a chapter.'); if (!goalIds(s).includes(id) || s.saga.done.includes(id)) fail('Not that one.'); const c = SKIP[s.saga.ch]; need(s, c); s.clean = r2(s.clean - c); s.saga.skipped = id; s.saga.done.push(id); note(s, `Paid for a reputation: ${GOALS[id].name.toLowerCase()}.`, -c, 'home'); check(s); }
/** Marks goals as they are met. The third brings somebody to the door. */
export function check(s) {
  const q = s.saga; if (!q || q.jump || q.ended || s.over || s.jail) return;
  for (const x of goals(s)) if (!x.done && x.have >= x.of) { q.done.push(x.id); note(s, `Chapter goal: ${x.name.toLowerCase()}.`, 0, 'good'); feel(s, 6); }
  if (!q.knock && doneCount(s) >= NEED) { q.knock = { day: s.day, path: null, test: null, game: 0, prize: null, late: false }; q.queue.push('knock'); }
}

// ---- starting a life
const fresh = (s, ch) => ({ ch, from: s.day, done: [], head: 0, skipped: null, knock: null, base: { w: s.box.w, ko: s.box.ko, heists: s.stats.heists || 0, scores: s.saga?.scores || 0, out: s.saga?.out || 0, ups: s.saga?.ups || 0 }, nightCh: 0 });
export function begin(s) {
  s.saga = { path: null, spec: null, house: null, plan: 'grow', stake: .1, with: [], behind: [], tried: [], sold: null, owe: null, rival: 0, queue: ['open'], jump: null, lies: [], wake: null, gone: 0, night: 0, out: 0, ups: 0, scores: 0, closed: 0, spared: 0, link: 0, hit: null, offers: [], season: 0, favor: 0, ended: false, seenAt: 0, ...fresh(s, 1) };
  s.home = 0; s.log = s.log.slice(-1); return s;
}
const ALIAS = ['The Florist', 'Mr. Quiet', 'The Lamplighter', 'Nine', 'The Tailor', 'Saint'];
export const alias = (s) => ALIAS[(s.seed || 0) % ALIAS.length];
export const VISITOR = { 1: { name: 'Augie Bell', look: { build: 'broad', skin: '#94603b', hair: 'slick', hairColor: '#8a8578', extra: 'moustache', top: '#5a1c1a' } }, 2: { name: 'Ottoline Marsh-Vane', look: { build: 'lean', skin: '#e8c3a6', hair: 'updo', hairColor: '#b9b6ae', extra: 'earrings', top: '#15110f' } } };
export const visitor = (s) => VISITOR[s.saga.ch];

// ---- scenes: { who, title, text, c: [[label, act]] }
export const WAIT = 2 * SEASON;
export const daysLeft = (s) => s.saga.knock.day + WAIT - s.day;
const some = (s) => PEOPLE[s.saga.with[0]]?.name || 'an old friend';
export const callCost = (s) => Math.max(2000, Math.round(Math.max(0, s.clean) * .15));
const SCENES = {
  open: (s) => ({ title: 'Chapter one', sub: `The Flats, age ${ageOf(s)}`, who: 'me', text: 'Rent is due, nobody knows your name, and the walls are thin enough to hear what everyone thinks about that.', more: 'Do three things people will remember. Then somebody will knock.', c: [['Start', () => '']] }),
  knock: (s) => (s.saga.ch === 1
    ? { title: 'A knock at the door', who: 'visitor', text: 'Augie Bell does not sit down. “I’ve been hearing about you. This street’s too small for it. There’s a place in Riverside, and I know what you could be there.”', more: 'You have two seasons to take the offer. After that he gives it to somebody else.', c: [['Hear him out', () => 'He left a card with nothing on it but an address. Your chapter page has what he wants.'], ['Tell him to get out', (z) => { refuse(z); return 'He smiled all the way down the stairs. Julian Crane was waiting in the car. You can still move, on worse terms.'; }]] }
    : { title: 'A knock at the door', who: 'visitor', text: 'A car as long as the house, and a woman who has never had to hurry. “You did well with what Augie gave you. I would like to see what you do with something real.”', more: 'She wants to know exactly what you are. Your chapter page has the rest.', c: [['Hear her out', () => 'She looked round the room once, and priced it.']] }),
  warn: () => ({ title: 'The offer is cooling', who: 'visitor', text: '“One more season,” says the voice on the phone. “Then I ring Julian Crane. He picks up faster than you do.”', c: [['Understood', () => '']] }),
  late: () => ({ title: 'Somebody else took it', who: 'crane', text: 'Julian Crane bought the drinks. “They said you couldn’t decide. I said I’d decide for you.”', more: 'You can still move, on worse terms: houses cost a third more, and Crane now thinks of you as something to finish.', c: [['Drink up and leave', () => '']] }),
  favor: (s) => ({ title: 'The favor', who: 'augie', text: '“You remember that you owe me one,” says Augie. “I need a car moved tonight. Don’t look in the trunk.”', c: [['Move the car', (z) => { z.heat2 = Math.min(100, z.heat2 + 25); feel(z, -6); learn(z, 'nerve', .5); if (rand(z) < .15) { caught(z, 'Moving a car', 2); return 'Blue lights at the second bridge. They looked in the trunk.'; } return 'You did not look. It knocked once, at the lights.'; }], [`Pay your way out, ${usd(callCost(s))}`, (z) => { const c = callCost(z); need(z, c); z.clean = r2(z.clean - c); note(z, 'Bought back a favor.', -c, 'bad'); return 'He counted it, and looked disappointed.'; }, s.clean < callCost(s)], [`Send ${some(s)} instead`, (z) => { const k = z.saga.with[0]; if (k) sway(z, k, -45); z.saga.rival++; return `${some(z)} did it, came back at dawn, and washed their hands for a long time.`; }]] }),
  exposed: (s) => ({ title: 'Two names, one face', who: 'voss', text: `Detective Voss puts two photographs on your table. One is you at a party. The other is ${alias(s)}, leaving a hotel.`, more: 'You let the two names get too close.', c: [['Say nothing', (z) => { z.saga.link = 40; caught(z, 'Murder', 'life'); return 'He read you your rights very quietly, so as not to wake the house.'; }]] }),
  truth: (s) => { const l = s.saga.lies[0], L = LIES[l.id]; return { title: 'How it really happened', who: 'old', text: L.truth.replaceAll('{by}', l.by), more: 'You had told it the other way for so long that you had started to remember it.', c: [['I know', () => '']] }; },
  end: (s) => { const x = PATHS[s.saga.path].specs[s.saga.spec]; return { title: 'End of chapter two', who: 'visitor', text: `${x[0]}. ${x[1]}`, more: 'Midtown is next, and it is not built yet. You can go on living in Riverside for as long as you like.', c: [['Keep playing', () => '']] }; },
};
export const scene = (s) => (s.saga?.queue.length ? SCENES[s.saga.queue[0]](s) : null);
export function answerScene(s, i) { const x = scene(s) || fail('Nobody is there.'), c = x.c[i] || fail('No such answer.'); if (c[2]) fail('You cannot pay that.'); const r = c[1](s); s.saga.queue.shift(); return r; }
function refuse(s) { const k = s.saga.knock; if (k.late) return; k.late = true; s.saga.rival += 2; note(s, 'Julian Crane took your place in Riverside.', 0, 'bad'); }

// ---- the price: one test, your choice
export function choosePath(s, id) { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (s.saga.ch !== 1 || !fits(s).includes(id)) fail('That is not on offer.'); if (k.test) fail('That is settled.'); k.path = id; }
export function chooseSpec(s, id) { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (s.saga.ch !== 2 || !PATHS[s.saga.path].specs[id]) fail('No such thing.'); if (k.test) fail('That is settled.'); k.path = id; }
export const TESTS = {
  job: ['Do a job', 'One game, under pressure. You need a solid score, and each failure costs you a week.'],
  favor: ['Owe a favor', 'Nothing to pay today. Augie will ring, and you will not like it.'],
  sell: ['Betray somebody', 'Hand over a person who trusts you. It works every time.'],
};
export const JOBGAME = { kingpin: ['drive', 'getaway'], tycoon: ['change', 'chips'], athlete: ['lamps', 'board'], celebrity: ['simon', 'safe'], thief: ['code', 'locks'], roller: ['match', 'stuff'] };
export const testGame = (s) => JOBGAME[s.saga.ch === 1 ? s.saga.knock.path : s.saga.path];
export const PASS = .6;
/** Who you could hand over: anybody around who thinks well of you. */
export const marks = (s) => Object.keys(s.people).filter((k) => !['crane', 'boss'].includes(k) && !s.people[k].gone && s.people[k].trust >= 45);
const ready1 = (s) => { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (!k.path) fail(s.saga.ch === 1 ? 'Choose a path first.' : 'Choose a specialty first.'); if (k.test) fail('That is settled.'); return k; };
export const jobWait = (s) => Math.max(0, (s.saga.knock?.again || 0) - s.day);
export function testJob(s, score) { const k = ready1(s); if (jobWait(s)) fail(`Not for another ${jobWait(s)} days.`); if (score >= PASS) { k.test = 'job'; learn(s, 'nerve', .5); note(s, 'Passed the test.', 0, 'good'); return true; } k.again = s.day + 7; feel(s, -5); note(s, 'Failed the test. Another chance in a week.', 0, 'bad'); return false; }
export function testFavor(s) { const k = ready1(s); k.test = 'favor'; s.saga.favor = s.saga.ch === 1 ? 1 : s.day + 9; note(s, 'You owe a favor now. He did not say what.', 0, 'crime'); }
export function testSell(s, who) { const k = ready1(s); if (!marks(s).includes(who)) fail('Not them.'); k.test = 'sell'; s.saga.sold = who; s.people[who].gone = true; s.people[who].trust = 0; s.saga.with = s.saga.with.filter((x) => x !== who); s.saga.rival++; feel(s, -20); s.stress = Math.min(90, s.stress + 12); note(s, `Gave up ${PEOPLE[who].name}. It took one phone call.`, 0, 'bad'); }

// ---- the visitor's game: three cards, one night
export const cardOdds = (s) => Math.min(.62, .5 + (odds(s, 'nerve', 5) - .5) * .2);
export function cardGame(s, prize) { const k = ready2(s); if (k.game) fail('He only plays once.'); if (!['house', 'head'].includes(prize)) fail('No such prize.'); const won = rand(s) < cardOdds(s); k.game = won ? 1 : -1; if (won) k.prize = prize; else s.saga.favor = 1; note(s, won ? `Turned the right card. ${prize === 'house' ? 'The house is half price.' : 'The next chapter starts one goal ahead.'}` : 'Turned the wrong card. You owe him a favor you cannot refuse.', 0, won ? 'good' : 'bad'); return won; }
const ready2 = (s) => { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (s.saga.ch !== 1 || k.late) fail('He is not in the mood.'); return k; };

// ---- the move
export const housePrice = (s, id) => { const k = s.saga.knock; return Math.round(HOUSES[id].price * (k?.late ? 1.33 : 1) * (k?.prize === 'house' ? .5 : 1)); };
export const seats = (s) => (s.saga.house === 'grand' ? 3 : 2);
export const canCome = (s) => Object.keys(s.people).filter((k) => !['crane', 'boss'].includes(k) && !s.people[k].gone);
export function pickHouse(s, id) { if (!HOUSES[id]) fail('No such house.'); s.saga.house = id; s.saga.with = s.saga.with.slice(0, seats(s)); }
export function bring(s, k) { if (!canCome(s).includes(k)) fail('They are not coming.'); const w = s.saga.with; if (w.includes(k)) s.saga.with = w.filter((x) => x !== k); else if (w.length >= seats(s)) fail(`There is room for ${seats(s)}.`); else w.push(k); }
export const PLANS = { grow: ['Grow', 'Big swings. It could treble, or halve.'], safe: ['Play it safe', 'Comes back worth half as much again.'], low: ['Lie low', 'Close what is illegal. The police and Crane forget you.'], family: ['Family first', 'Whoever you love is still there, and so are your people.'] };
export const STAKES = [0, .1, .25, .5];
export function setPlan(s, k) { if (!PLANS[k]) fail('No such plan.'); s.saga.plan = k; }
export function setStake(s, x) { if (!STAKES.includes(x)) fail('No such amount.'); s.saga.stake = x; }
/** What still stands between you and the door, or ''. */
export function notReady(s) {
  const q = s.saga, k = q.knock; if (!k) return 'Nobody has knocked yet.'; if (!k.path) return q.ch === 1 ? 'Choose a path.' : 'Choose a specialty.'; if (!k.test) return 'Pass the test.'; if (q.ch === 2) return '';
  if (!q.house) return 'Choose a house.'; const n = Math.min(seats(s), canCome(s).length); if (q.with.length < n) return `Choose ${n - q.with.length} more to bring.`; if (s.shark) return 'Not with a loan shark behind you.'; if (s.clean < housePrice(s, q.house) && q.house !== 'modest') return `The house needs ${usd(housePrice(s, q.house))}.`; return '';
}
/** Buys the house and closes the door on the Flats. Short of the cheapest one, the visitor lends it. */
export function leave(s) {
  away(s); const no = notReady(s); if (no) fail(no); if (tasks(s).length) fail('Finish today’s work first.'); const q = s.saga, k = q.knock;
  if (q.ch === 2) { q.spec = k.path; q.ended = true; q.queue.push(...(q.lies.length ? ['truth'] : []), 'end'); note(s, `End of chapter two: ${PATHS[q.path].specs[q.spec][0]}.`, 0, 'good'); return; }
  const c = housePrice(s, q.house), pay = Math.min(c, Math.max(0, s.clean)); s.clean = r2(s.clean - pay); if (pay < c) { q.owe = { amount: r2((c - pay) * 1.5) }; note(s, () => `${visitor(s).name} lent the rest. You owe ${usd(q.owe.amount)}, and he owns a little of you.`, 0, 'bad'); }
  note(s, `Bought ${HOUSES[q.house].name.toLowerCase()} in Riverside.`, -pay, 'home'); q.path = k.path; q.head = k.prize === 'head' ? 1 : 0; q.behind = canCome(s).filter((x) => !q.with.includes(x));
  for (const x of q.behind) s.people[x].gone = true; startJump(s);
}

// ---- the jump
export const SETTINGS = { cell: ['A prison visiting room', 'Bolted chairs, a clock behind wire.'], ward: ['A hospital bed', 'A drip, a window, the good pillow.'], tower: ['A penthouse, late', 'Every light in the city, and nobody to turn them off.'] };
function startJump(s) {
  const q = s.saga, pick = (src, n) => { const ids = Object.keys(MEMORIES).filter((k) => MEMORIES[k].src === src && MEMORIES[k].when(s)), out = []; while (ids.length && out.length < n) out.push(src === 'deed' && !out.length ? ids.shift() : ids.splice(Math.floor(rand(s) * ids.length), 1)[0]); return out; };
  const lie = 'lie:' + LIE_IDS[Math.floor(rand(s) * LIE_IDS.length)], list = [pick('deed', 1)[0], pick('path', 1)[0], pick('fire', 1)[0], lie, pick('chance', 1)[0]].filter(Boolean);
  const wed = MEMORIES.wed.when(s) ? 'wed' : MEMORIES.drift.when(s) ? 'drift' : null; if (wed && !list.includes(wed)) list[list.length - 1] = wed;
  q.jump = { years: Math.max(7, Math.min(9, 29 - ageOf(s))), at: s.record ? 'cell' : s.stress >= 45 || s.box.l > 2 ? 'ward' : 'tower', list, i: 0, cash: 0, dollars: 0, had: s.clean };
}
const fill = (s, t) => t.replaceAll('{a}', PEOPLE[s.saga.with[0]]?.name || 'someone').replaceAll('{b}', PEOPLE[s.saga.with[1]]?.name || 'someone').replaceAll('{p}', s.partner?.name || 'They').replaceAll('{sold}', PEOPLE[s.saga.sold]?.name || 'them').replaceAll('{left}', PEOPLE[s.saga.behind[0]]?.name || 'them');
/** The memory on screen: { text, c } or { text, by, say } for one that somebody disputes. */
export function memory(s) {
  const j = s.saga?.jump; if (!j || j.i >= j.list.length) return null; const id = j.list[j.i];
  if (id.startsWith('lie:')) { const l = LIES[id.slice(4)], k = s.saga.with[0]; return { id, src: 'lie', text: l.text, say: l.say, by: k || null, c: [['It is how I remember it', '']] }; }
  const m = MEMORIES[id]; return { id, src: m.src, text: fill(s, m.text), play: !!m.c, c: m.c ? m.c.map(([a, b]) => [fill(s, a), fill(s, b)]) : [['Go on', '']] };
}
export function answerMemory(s, i) {
  const j = s.saga.jump, m = memory(s) || fail('That is all of it.'), c = m.c[i] || fail('No such answer.');
  if (m.src === 'lie') s.saga.lies.push({ id: m.id.slice(4), ch: s.saga.ch, by: PEOPLE[m.by]?.name || 'Somebody' }); else recall(s, m.play ? MEMORIES[m.id].c[i][2] : MEMORIES[m.id].eff || {});
  j.i++; return c[1];
}
function recall(s, e) {
  const j = s.saga.jump, [a, b] = s.saga.with; j.cash += e.cash || 0; j.dollars += e.dollars || 0; if (e.mood) j.mood = (j.mood || 0) + e.mood; if (e.stress) j.stress = (j.stress || 0) + e.stress;
  for (const [k, d] of Object.entries(e.skill || {})) s.skill[k] = Math.min(10, r2(s.skill[k] + d)); if (e.trust) for (const k of s.saga.with) sway(s, k, e.trust); if (a && e.trustA) sway(s, a, e.trustA); if (b && e.trustB) sway(s, b, e.trustB);
  if (e.heat) j.heat = e.heat; if (e.fans) s.page.followers = Math.round(s.page.followers * e.fans); if (e.box) for (const k of ['speed', 'power', 'guard']) s.box[k] = Math.min(100, r2(s.box[k] + e.box)); if (e.grudge) s.saga.rival += e.grudge;
  if (e.wed && s.partner) Object.assign(s.partner, { married: true, since: s.day, level: level(s), floor: 0, bond: 80 }); if (e.left) s.partner = null;
}
/** The years are over. Settles the money, the plan and the path, and opens chapter two on a Monday morning. */
export function land(s) {
  const q = s.saga, j = q.jump || fail('Nothing to wake from.'); if (j.i < j.list.length) fail('There is more to remember.'); const was = s.clean, wake = [], w0 = week(s);
  const put = r2(was * q.stake), roll = rand(s), x = q.plan === 'grow' ? (roll < .25 ? .5 : roll < .75 ? 2 : 3) : q.plan === 'safe' ? 1.5 : 1, share = Math.max(-.12, Math.min(.2, j.cash)); // chance never takes more than an eighth
  s.clean = Math.max(500, r2((was - put) * (1 + share) + put * x + j.dollars)); if (put) wake.push([`The ${usd(put)} you put away ${x > 1 ? 'grew to' : x === 1 ? 'is still' : 'shrank to'} ${usd(r2(put * x))}`, x >= 1]);
  s.day += j.years * YEAR; s.day -= weekday(s); q.gone += week(s) - w0; wake.unshift([`${j.years} years went by. You are ${ageOf(s)}`, true]);
  // plans, debts and old business
  if (q.plan === 'low') { Object.assign(s, { ops: { drug: null, gun: null }, rackets: {}, lines: [], heat2: 0, fugitive: false, record: 0, past: false, men: [] }); s.dirty = { drug: 0, gun: 0, loose: r2(dirtyTotal(s)) }; q.rival = Math.max(0, q.rival - 2); wake.push(['The police have no file on you any more', true]); }
  if (q.plan === 'family') { for (const k of q.with) sway(s, k, 25); if (s.partner) s.partner.bond = 90; for (const k of [s.kid, ...s.kids].filter(Boolean)) k.skill && Object.keys(k.skill).forEach((n) => { k.skill[n] = Math.min(10, r2(k.skill[n] + 1)); }); wake.push(['Everyone you brought is still close', true]); } else if (s.partner) s.partner.bond = Math.max(55, Math.min(75, s.partner.bond));
  if (job(s) && nextRank(s) && s.career.rank < 4) { s.career.rank++; s.career.marks = Math.max(s.career.marks, { 1: 8, 2: 22, 3: 42, 4: 62 }[s.career.rank] || 0); wake.push([`You were promoted to ${['', 'trusted hand', 'senior', 'supervisor', 'manager'][s.career.rank]} at work`, true]); }
  const later = (d) => Math.max(1, d - (w0 * 7)) + s.day; for (const d of s.deals) d.due = later(d.due); for (const p of s.props) { p.broken = false; p.until = 0; p.mkt = s.land.index; }
  Object.assign(s, { home: 2, mood: Math.max(35, Math.min(90, 62 + (j.mood || 0))), stress: Math.max(0, Math.min(60, (j.stress || 0) + 5)), heat2: q.plan === 'low' ? 0 : Math.min(40, j.heat || 0), heat: { drug: 0, gun: 0 }, court: 0, fines: null, owed: 0, strikes: 0, paidWeek: week(s) - 1, social: s.day, walked: 0, weekly: {}, later: [], told: {}, tale: null, spot: null, event: null, offer: null, heist: null, raid: null, jailed: [], meet: null, evening: false, hours: 0, did: [], done: {}, cool: 0, hitDay: 0, earned: 0, probation: 0, table: 0, tonight: null, bizq: null });
  Object.assign(s.box, { card: null, hunt: null, hurt: 0, ban: 0, burnt: 0 }); for (const x of Object.values(s.rackets)) x.since = s.day;
  kit(s); wake.push([PATHS[q.path].wake.replace(/\.$/, ''), true]); if (q.behind.length) wake.push([`${q.behind.map((k) => (k === 'okafor' || k === 'voss' ? PEOPLE[k].name.replace('Harlan ', '') : PEOPLE[k].name.split(' ')[0])).join(', ')} stayed behind`, false]); if (q.owe) wake.push([`You still owe Augie Bell ${usd(q.owe.amount)}`, false]); if (q.rival > 0) wake.push(['Julian Crane has not forgotten you', false]);
  Object.assign(q, fresh(s, 2), { head: q.head, jump: null, wake, season: Math.floor((s.day - 1) / SEASON) }); if (q.favor) q.favor = s.day + 9; s.people.crane.trust = Math.min(s.people.crane.trust, 25); note(s, `Chapter two. Riverside, age ${ageOf(s)}.`, 0, 'good'); s.stats.best = Math.max(s.stats.best, netWorth(s)); return wake;
}
/** The operation your older self left running. */
function kit(s) {
  const q = s.saga, up = (k, n) => { s.skill[k] = Math.max(s.skill[k], n); };
  if (q.path === 'kingpin') { Object.assign(s.trade, { size: Math.max(s.trade.size, 2), grade: Math.max(s.trade.grade, 1), auto: Math.max(s.trade.auto, 1), run: Math.max(s.trade.run, 1), guard: Math.max(s.trade.guard, 1) }); s.ops.drug = { tier: s.ops.drug?.tier || 'weed', start: s.day - 9 }; s.rackets.cards ||= { level: 1, push: 'steady', since: s.day }; if (!s.men.length) s.men.push({ name: 'Bishop', face: 11, skill: 2, loyal: 70, post: 'cards' }); up('nerve', 4); }
  if (q.path === 'tycoon') { for (const type of ['studio', 'locker']) s.props.push({ id: s.nextId++, type, loan: 0, broken: false, mkt: s.land.index }); if (!s.firms.truck) s.firms.truck = 1; const b = bizOf(s, 'truck'); for (const k of ['cap', 'reach', 'grade']) b.up[k] = Math.max(b.up[k], 2); b.rep = Math.max(b.rep, 65); up('brains', 4); }
  if (q.path === 'athlete') { s.box.joined = true; for (const k of ['speed', 'power', 'guard']) s.box[k] = Math.min(100, r2(s.box[k] + 12)); s.box.tier = Math.max(s.box.tier, 1); up('nerve', 4); }
  if (q.path === 'celebrity') { s.page.followers = Math.max(2400, Math.min(9000, s.page.followers * 3)); s.buzz = 6; up('charm', 5); }
  if (q.path === 'thief') { up('nerve', 5); up('hands', 5); s.lead = 2; }
  if (q.path === 'roller') { up('nerve', 4); up('charm', 4); }
}

// ---- contracts: planned one evening at a time, under another name
const ct = (id, name, line, secret, pay, risk) => ({ id, name, line, secret, pay, risk });
export const CONTRACTS = [
  ct('ledger', 'The accountant', 'Copied one ledger too many. Walks the same dog at the same hour.', 'He copied it to give to the police. He has a ticket out for Thursday.', 18000, .24),
  ct('ring', 'The jeweler', 'Swapped the stones and sold them twice.', 'The stones were his wife’s to begin with.', 24000, .26),
  ct('coach', 'The trainer', 'Took money to throw a fight, then won it.', 'He won it because they had threatened the fighter.', 32000, .28),
  ct('judge', 'The magistrate', 'Changed his price after shaking hands.', 'Nobody will miss him. You checked twice.', 45000, .32),
  ct('singer', 'The driver', 'Heard everything from the front seat for eleven years.', 'She only wants to go home. She has never said a word.', 60000, .34),
  ct('twin', 'The other one', 'There is somebody in the city using your street name.', 'They are nineteen, and they are terrible at it.', 80000, .38),
];
export const PREPS = { watch: ['Watch them', 'You learn who they are. Lowers the risk.', 'brains'], way: ['Choose the way', 'The door, the hour, the road home. Lowers the risk a lot.', 'hands'], cover: ['Build an alibi', 'Forty people see you somewhere else. Keeps your names apart.', 'charm'] };
export const openContracts = (s) => s.saga?.ch === 2 && s.saga.path === 'kingpin';
export const target = (s) => CONTRACTS.find((c) => c.id === s.saga.hit?.id);
export const board = (s) => CONTRACTS.filter((c) => !s.saga.offers.includes(c.id)).slice(0, 2);
export function takeContract(s, id) { away(s); if (!openContracts(s)) fail('Nobody calls you for that.'); if (s.saga.hit) fail('One at a time.'); if (s.day < s.hitDay) fail('Let the last one go cold.'); if (!board(s).some((c) => c.id === id)) fail('That one is gone.'); s.saga.hit = { id, prep: [], day: 0 }; s.saga.offers.push(id); note(s, `${alias(s)} took a contract.`, 0, 'crime'); }
export const noPrep = (s, k) => (!s.saga.hit ? 'No contract.' : s.saga.hit.prep.includes(k) ? 'Done.' : tasks(s).length ? 'After work.' : s.saga.hit.day === s.day ? 'One step a night.' : s.evening || hoursLeft(s) < 1 ? 'Too late tonight.' : '');
export function prepare(s, k) { away(s); if (!PREPS[k]) fail('No such step.'); const no = noPrep(s, k); if (no) fail(no); spend(s, 1); s.saga.hit.prep.push(k); s.saga.hit.day = s.day; learn(s, PREPS[k][2], .3); note(s, `${PREPS[k][0]}: done.`, 0, 'crime'); }
export const hitRisk = (s, play = .8) => { const h = s.saga.hit, x = target(s); return Math.max(.02, Math.min(.8, (x.risk - (h.prep.includes('watch') ? .06 : 0) - (h.prep.includes('way') ? .14 : 0)) * heatX(s) * mod(s, 'bust') * (1.8 - play))); };
export const linkGain = (s) => Math.round((s.saga.hit?.prep.includes('cover') ? 8 : 32) + level(s) * 3 + Math.min(12, s.page.followers / 2500));
export const noNight = (s) => (!s.saga.hit ? 'No contract.' : !s.saga.hit.prep.length ? 'Plan at least one step first.' : s.saga.hit.day === s.day ? 'Tomorrow, at the earliest.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 2 ? 'It needs two hours of the evening.' : '');
const closeUp = (s) => { s.saga.closed++; s.saga.hit = null; s.hitDay = s.day + 7; if (s.saga.link >= 100) s.saga.queue.push('exposed'); };
export function doContract(s, play) {
  away(s); const no = noNight(s); if (no) fail(no); const x = target(s), risk = hitRisk(s, play); spend(s, 2); learn(s, 'nerve', .5); s.heat2 = Math.min(100, s.heat2 + 20);
  if (rand(s) < risk) { s.saga.hit = null; note(s, 'The contract went wrong, and there were cameras.', 0, 'bad'); caught(s, 'Murder', 'life'); return { life: true, got: 0 }; }
  if (play < .4) { s.saga.hit.day = s.day; feel(s, -6); note(s, 'You could not get close. Another night.', 0, 'crime'); return { got: 0 }; }
  s.saga.link = Math.min(100, s.saga.link + linkGain(s)); s.dirty.loose = r2(s.dirty.loose + x.pay); s.hits++; feel(s, -10); note(s, `${alias(s)} closed a contract: ${x.name.toLowerCase()}.`, x.pay, 'dirty'); closeUp(s); return { got: x.pay };
}
/** Let them run. It still counts as closed, but only you know how. */
export function spare(s) { away(s); const h = s.saga.hit || fail('No contract.'); if (!h.prep.includes('watch')) fail('You do not know enough about them.'); const no = noNight(s); if (no) fail(no); spend(s, 2); s.saga.spared++; s.saga.rival++; feel(s, 10); note(s, 'You drove them to the station and told the client it was done.', 0, 'home'); closeUp(s); }

// ---- old debts, old friends, one enemy
export function payOwe(s, x) { away(s); const o = s.saga.owe || fail('You owe him nothing.'), y = r2(Math.min(x, o.amount, s.clean)); need(s, y); s.clean = r2(s.clean - y); o.amount = r2(o.amount - y); note(s, 'Paid Augie Bell.', -y, 'loan'); if (o.amount < .01) { s.saga.owe = null; feel(s, 15); note(s, 'Augie tore up the paper. You belong to yourself again.', 0, 'good'); } }
export const backOdds = (s, k) => Math.min(.85, odds(s, 'charm', 4) + (s.saga.plan === 'family' ? .15 : 0));
/** One try a chapter to win back somebody you left. */
export function winBack(s, k) { away(s); if (s.saga.ch < 2 || !s.saga.behind.includes(k)) fail('They were never yours to lose.'); if (s.saga.tried.includes(k)) fail('You had your chance this chapter.'); if (tasks(s).length) fail('After work.'); if (s.evening || hoursLeft(s) < 2) fail('It takes two hours of the evening.'); spend(s, 2); s.saga.tried.push(k); const ok = rand(s) < backOdds(s, k); learn(s, 'charm', .3); if (ok) { s.saga.behind = s.saga.behind.filter((x) => x !== k); Object.assign(s.people[k], { gone: false, trust: 40, rang: week(s), asked: 0 }); feel(s, 12); } else feel(s, -6); note(s, ok ? `${PEOPLE[k].name} let you in, eventually.` : `${PEOPLE[k].name} spoke to you through the door.`, 0, ok ? 'good' : 'bad'); return ok; }
/** Lost the house to a debt? The way back in is the cheapest door there is. */
export function buyBack(s) { away(s); if (s.saga.ch < 2 || s.home) fail('You have a home.'); need(s, HOUSES.modest.price); s.clean = r2(s.clean - HOUSES.modest.price); s.saga.house = 'modest'; s.home = 2; feel(s, 12); note(s, 'Back in Riverside.', -HOUSES.modest.price, 'home'); }
export const peaceCost = (s) => Math.round(Math.max(5000, netWorth(s) * .04) * s.saga.rival / 100) * 100;
export function makePeace(s) { away(s); if (s.saga.rival < 1) fail('There is no quarrel.'); const c = peaceCost(s); need(s, c); s.clean = r2(s.clean - c); s.saga.rival = 0; note(s, 'Paid Julian Crane to find a new hobby.', -c, 'bad'); }
export const ruinOdds = (s) => Math.min(.8, odds(s, 'brains', 3 + s.saga.rival));
/** Going after him, once a season. */
export function ruinHim(s) { away(s); if (s.saga.rival < 1) fail('There is no quarrel.'); if (s.saga.seenAt === Math.floor((s.day - 1) / SEASON) + 1) fail('He is watching for you. Next season.'); if (tasks(s).length) fail('After work.'); if (s.evening || hoursLeft(s) < 2) fail('It takes two hours of the evening.'); spend(s, 2); s.saga.seenAt = Math.floor((s.day - 1) / SEASON) + 1; const ok = rand(s) < ruinOdds(s); learn(s, 'brains', .3); if (ok) { s.saga.rival = 0; feel(s, 15); } else s.saga.rival++; note(s, ok ? 'Julian Crane’s books reached somebody honest. He has other problems now.' : 'Julian Crane saw you coming, and waved.', 0, ok ? 'good' : 'bad'); return ok; }

// ---- time
/** Once a week in a chapter: the enemy, the debt, the tax letter. */
export function sagaMonday(s) {
  const q = s.saga; if (!q) return; q.link = Math.max(0, q.link - 4);
  if (q.owe) { const i = r2(q.owe.amount * .04), pay = Math.min(i, Math.max(0, s.clean)); s.clean = r2(s.clean - pay); if (pay < i) q.owe.amount = r2(q.owe.amount + i - pay); note(s, 'Interest, collected by Augie Bell in person.', -pay, 'loan'); }
  if (seasonAt(s.day) === 2 && Math.floor((s.day - 1) / 7) % 2 === 0 && s.clean > 10000) { const t = r2((s.clean - 10000) * .06); s.clean = r2(s.clean - t); note(s, 'Fall taxes.', -t, 'bill'); }
  if (q.ch === 2 && q.rival > 0 && rand(s) < Math.min(.45, .13 * q.rival)) {
    const k = q.with.filter((x) => !s.people[x].gone), n = rand(s), lost = r2(Math.min(s.clean * .06, 250000));
    if (n < .4 && lost > 50) { s.clean = r2(s.clean - lost); note(s, 'Julian Crane got to a customer of yours first.', -lost, 'bad'); }
    else if (n < .75 || !k.length) { s.heat2 = Math.min(100, s.heat2 + 25); note(s, 'Somebody who sounds like Julian Crane rang the police about you.', 0, 'bad'); }
    else { sway(s, k[0], -15); note(s, `Julian Crane told ${PEOPLE[k[0]].name} a story about you. Most of it was true.`, 0, 'bad'); }
  }
}
/** Every morning: a new season, the visitor's patience, favors called in. */
export function sagaMorning(s) {
  const q = s.saga; if (!q || s.over) return; const n = Math.floor((s.day - 1) / SEASON); if (n !== q.season) { q.season = n; note(s, `${seasonOf(s).name}. ${seasonOf(s).line}`, 0, 'home'); }
  if (s.jail) return; const k = q.knock; check(s);
  if (k && q.ch === 1 && !k.late) { if (daysLeft(s) <= 0) { refuse(s); q.queue.push('late'); } else if (!k.warned && daysLeft(s) <= SEASON) { k.warned = true; q.queue.push('warn'); } }
  if (q.ch === 2 && q.favor && s.day >= q.favor) { q.favor = 0; q.queue.push('favor'); }
}
export const night = (s, won, barred) => { const q = s.saga; if (!q) return; q.night = Math.max(q.night, won); q.nightCh = Math.max(q.nightCh || 0, won); if (barred) q.out++; if (won >= homeOf(s).max) q.ups++; };

/** Is anything waiting that a person has to answer? */
export const waiting = (s) => !!(s.over || s.jail || s.charge || s.alert || s.tale || s.event || s.offer || s.matter || s.meet || s.raid || s.sharkOffer || s.jailed.length || s.box.card || hunted(s) || s.casino.inside || s.saga?.queue.length || s.saga?.jump || wantsAsking(s));
/** Lives routine days on their own, at half effort, until Sunday's bills or anything that matters. Returns the days that passed. */
export function liveWeek(s) {
  away(s); if (waiting(s)) fail('Something is waiting for you.'); if (billsNight(s)) fail('The bills are due tonight.'); const hasty = s.hasty, from = s.day; let done = s.saga.done.length;
  do {
    for (const t of tasks(s)) t === 'job' ? work(s, .5) : runOp(s, t, .5); if (waiting(s)) break;
    for (const id of [s.partner?.bond < 70 && 'date', s.partner && 'stay', 'cook', 'film', 'read', 'bath', 'rest']) { const e = id && C.EVENINGS[id]; if (!e || s.evening || (e.hours || 0) > hoursLeft(s) || eveningCost(s, e) > s.clean / 4) continue; try { evening(s, id); } catch { /* not in this home */ } }
    s.hasty = true; try { sleep(s); } finally { s.hasty = hasty; }
  } while (!waiting(s) && !billsNight(s) && weekday(s) && s.saga.done.length === done && !s.later.some((x) => x.day <= s.day));
  return s.day - from;
}

// ---- a cell: every day inside is a season outside
const NEWS = [
  [(s) => !!s.kid, (s) => `A drawing from ${s.kid.name}. You are in it, but small.`, 2], [(s) => !!s.kid, (s) => `${s.kid.name} turned ${Math.max(1, Math.floor((s.day - s.kid.born) / YEAR))}. There was cake. There was a chair.`, -4], [(s) => !!s.partner, (s) => `${s.partner.name} wrote two pages about the weather.`, 1],
  [(s) => !s.people.sam.gone, () => 'Sam sent a photograph of the old step, with nobody on it.', 1], [(s) => !s.people.okafor.gone, () => 'Mrs. Okafor sent biscuits. The guards sent the tin.', 3], [() => true, () => 'Julian Crane bought another building. It was in the paper they line the trays with.', -2], [() => true, () => 'Somebody painted over your name on the wall at the corner.', -2], [() => true, () => 'No letter this season.', -3],
];
export function newsFromHome(s) { const list = NEWS.filter(([w]) => w(s)), [, t, m] = list[Math.floor(rand(s) * list.length)], text = t(s); feel(s, m); note(s, text, 0, 'home'); s.jail && (s.jail.news = text); if (ageOf(s) >= LAST && rand(s) < .1) { s.over = 'cell'; note(s, 'You grew old in there.', 0, 'bad'); } return text; }
