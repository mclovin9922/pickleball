// The chapters: a calendar with seasons and ages, goals, the knock, the price, the move and the jump. No DOM.
// Everything here is off unless a life has `s.saga`, which only the chapters page gives it.
import { lift as cityLift, left as worksLeft, ENOUGH } from './city.js';
import { ROCK, settle as settleBunk } from './bunker.js';
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd, week, weekday, tasks, work, runOp, evening, sleep, eveningCost, hoursLeft, spend, billsNight, netWorth, job, dirtyTotal, owe, settlePot } from './life.js';
import { odds, learn, mod } from './self.js';
import { PEOPLE, sway } from './people.js';
import { trustee, coming, promote, keepFaith } from './folk.js';
import { caught } from './fate.js';
import { nextRank } from './career.js';
import { hunted } from './box.js';
import { wantsAsking } from './family.js';
import { heatX } from './score.js';
import { bizOf } from './biz.js';
import { level } from './empire.js';
import { MEMORIES, LIES, LIE_IDS } from './memories.js';
import { PATHS, SPECS, VISITOR, EVENTS, RIVALS } from './paths.js';
import { SIZE, newOp, newOthers, opMonday, opMorning, effect, unit, stage, stageOf, HOLD, raise, meterOf, learnSecret, RUNG } from './ops.js';
import { openTable, tableMonday, tableMorning, heirless, ENDINGS } from './table.js';
import { forkScene, forkMorning, forkLand, side } from './fork.js';
import { rank as badge, bureauMorning, bureauMonday, bureauLand, bureauDeal } from './bureau.js';
export { PATHS, VISITOR };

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

// ---- where you work: one city, which gets a grander name, a grander casino and a grander headquarters with every chapter
const ar = (area, casino, max) => ({ area, casino, max });
export const AREAS = [ar('The Flats', 'Lucky’s', 500), ar('New Flats', 'The Monarch', 2500), ar('Flats City', 'The Palisade', 12500), ar('Grand Flats', 'Belvedere', 50000), ar('Royal Flats', 'The Aurelia', 250000), ar('Imperial Flats', 'The Long Room', 2000000)];
export const HQS = { modest: ['Modest', 1, 1, 'A door, a desk, and a radiator that knocks.'], good: ['Good', 3.5, 1.6, 'People straighten their ties on the way in.'], grand: ['Grand', 12, 3, 'They bring visitors past it on purpose.'] }; // price, casino limit
const HQ_PRICE = [0, 0, 10000, 100000, 1000000, 12000000, 200000000];
/** Which district you are in: the one your headquarters is in. In the open game it is the one you live in. */
export const areaOf = (s) => (s.saga ? s.saga.ch - 1 : s.home);
/** The district as this life has it: { area, casino, max }. */
export function quarter(s) { const i = areaOf(s), q = s.saga; return q ? { ...AREAS[i], max: Math.round(AREAS[i].max * (HQS[q.hq]?.[2] || 1) * (q.path === 'roller' ? 1.5 : 1) * cityLift(s)) } : C.HOMES[i]; }
/** The home you sleep in. In a chapter your headquarters adds to its Motion. */
export function homeOf(s, i = s.home) { const h = C.HOMES[i], n = s.saga?.hq && i === s.home ? { modest: 6, good: 10, grand: 20 }[s.saga.hq] * (s.saga.ch - 1) : 0; return n ? { ...h, motion: h.motion + n } : h; }
export const hqName = (s, path = s.saga.path, ch = s.saga.ch) => (ch < 2 ? '' : PATHS[path].hq[ch - 2]);

// ---- the paths
/** Paths that night in the first week closed to you: nobody can deal with a badge on, or join the police off a stolen scooter. */
export const shut = (s, id) => (s.bureau ? ['kingpin', 'thief'].includes(id) && 'Not with a badge.' : id === 'cop' && side(s) === 'crime' && s.saga.path !== 'cop' ? 'They have a drawing of you, on a scooter.' : '') || '';
/** How well each path fits what you have done so far. The visitor only offers the best three. */
export function fits(s) {
  const n = { kingpin: 2 + Object.keys(s.rackets).length * 2 + (s.ops.drug ? 2 : 0) + s.turf.own.length * 2, tycoon: s.props.length * 2 + (s.firms.truck ? 4 : 0) + (job(s) ? s.career.rank : 0), athlete: s.box.w * 2 + s.box.tier * 2, celebrity: Math.min(8, s.page.followers / 120) + level(s), thief: (s.stats.heists || 0) * 5 + (s.saga.scores || 0), roller: Math.min(9, (s.saga.night || 0) / 1500), politician: Object.values(s.people).filter((p) => p.trust >= 60).length * 1.6 + s.skill.charm / 4, cop: (s.people.voss.gone ? 0 : s.people.voss.trust / 14) + s.skill.nerve / 4, explorer: (s.skill.brains + s.skill.hands) / 3 + Math.min(3, (s.stats.evenings || 0) / 20) };
  const law = !!s.bureau, top = Object.keys(n).filter((k) => !shut(s, k)).sort((a, b) => n[b] - n[a]).slice(0, 3), must = law ? 'cop' : 'kingpin'; if (!top.includes(must)) top[2] = must; return top;
}
/** Any other path can be had for the price of an introduction. */
export const INTRO = 5000;

// ---- goals: any three of five bring the knock
const g = (name, how, at, of) => ({ name, how, at, of });
const base = (s, k) => s.saga.base[k] || 0, best = (s) => Math.max(...Object.entries(s.people).filter(([k, q]) => k !== 'crane' && !q.gone).map(([, q]) => q.trust), 0);
const biggest = (s) => Math.max(0, ...Object.values(s.rackets).map((x) => x.level));
const GOALS = {
  senior: g('Make Senior', 'Good shifts, a boss who trusts you.', (s) => (job(s) ? s.career.rank : s.quit ? 2 : 0), 2),
  badge: g('Make Special agent', 'Shifts, cases and missions all count.', (s) => (s.bureau ? badge(s) : 0), 2),
  racket: g('Grow a racket to size 2', 'Side jobs, then Rackets. Open one, then put money in.', biggest, 2),
  fights: g('Win three fights', 'Join the gym. There is a card every five days.', (s) => s.box.w - base(s, 'w'), 3),
  trust: g('Earn someone’s full trust', 'Ring them, say yes, turn up.', best, 100),
  heist: g('Pull off a heist', 'Side jobs, then Heist. Plan it, crew it, go.', (s) => (s.stats.heists || 0) - base(s, 'heists'), 1),
  seen: g('Become a Regular', 'Motion, from things worth looking at.', (s) => level(s), 2),
  worth: g('Be worth $500,000', 'Everything owned, less all owed.', (s) => Math.max(0, netWorth(s)), 500000),
  cases: g('Close three cases', 'The bureau, any evening. Build a case, then knock.', (s) => s.bureau?.closed || 0, 3),
  ring: g('Bring down a ring', 'Let a case run until it leads somewhere bigger.', (s) => s.bureau?.rings || 0, 1),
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
  work: g('Finish five jobs', 'The three big ones among them, at your headquarters.', (s) => s.saga.op.done.length + Math.min(2, s.saga.op.count - s.saga.op.done.length), 5),
  quiet: g('Three jobs, unnoticed', 'Finish them with your meter under 30.', (s) => s.saga.op.low, 3),
  team: g('A team of three you can trust', 'Three people, each at 60 loyalty or more.', (s) => s.saga.crew.filter((m) => m.loyal >= 60).length, 3),
  powers: g('Three powers on your side', 'Every job moves two of them.', (s) => s.saga.op.stand.filter((x) => x >= 60).length, 3),
  peer: g('Settle a rival', 'Win one of them over to 60, or use a secret and ruin them.', (s) => (s.saga.op.ruined ? 60 : Math.max(0, ...Object.values(s.saga.others).map((o) => o.feel))), 60),
};
const WORTH = [0, 0, 500000, 3000000, 40000000, 600000000], HOLDS = [0, 0, 5, 9, 11, 13];
const special = (s, id) => (id === 'worth' ? { ...GOALS.worth, name: `Be worth ${usd(WORTH[s.saga.ch])}`, of: WORTH[s.saga.ch] } : id === 'hold' ? { name: `Control ${HOLDS[s.saga.ch]} ${unit(s)}`, how: 'Every finished job adds some.', at: (z) => z.saga.op.hold, of: HOLDS[s.saga.ch] } : GOALS[id]);
const SETS = { kingpin: ['hits', 'turf', 'three'], tycoon: ['lets', 'profit', 'rich'], athlete: ['tier', 'wins', 'kos'], celebrity: ['fans', 'deal', 'star'], thief: ['jobs', 'heists', 'steady'], roller: ['barred', 'night', 'nights'] };
export const goalIds = (s) => (s.saga.ch === 1 ? s.bureau ? ['badge', 'cases', 'fights', 'trust', 'ring'] : ['senior', 'racket', 'fights', 'trust', 'heist'] : s.saga.ch > 5 ? [] : s.saga.ch === 2 ? [...(SETS[s.saga.path] || ['work', 'hold', 'peer']), s.saga.path === 'celebrity' ? 'trust' : 'seen', 'worth'] : ['work', 'hold', ['quiet', 'team', 'powers'][stageOf(s) - 1], 'peer', 'worth']);
export const goals = (s) => goalIds(s).map((id) => { const x = special(s, id), done = s.saga.done.includes(id), at = done ? x.of : Math.min(x.of, Math.max(0, x.at(s))); return { id, ...x, have: at, done, part: at / x.of }; });
export const NEED = 3, SKIP = [0, 25000, 300000, 2500000, 30000000, 400000000];
export const doneCount = (s) => s.saga.done.length + s.saga.head;
export const canSkip = (s) => !s.saga.skipped && !s.saga.knock && s.saga.ch < 6;
/** Money opens one door a chapter: somebody important hears you did it. */
export function skipGoal(s, id) { away(s); if (!canSkip(s)) fail('Once a chapter.'); if (!goalIds(s).includes(id) || s.saga.done.includes(id)) fail('Not that one.'); const c = SKIP[s.saga.ch]; need(s, c); s.clean = r2(s.clean - c); s.saga.skipped = id; s.saga.done.push(id); note(s, `Paid for a reputation: ${special(s, id).name.toLowerCase()}.`, -c, 'home'); check(s); }
/** Marks goals as they are met. The third brings somebody to the door. */
export function check(s) {
  const q = s.saga; if (!q || q.jump || q.ch > 5 || s.over || s.jail) return;
  for (const x of goals(s)) if (!x.done && x.have >= x.of) { q.done.push(x.id); note(s, s.bunk ? `People noticed: ${x.name.toLowerCase()}. The next dig costs a tenth less.` : `Chapter goal: ${x.name.toLowerCase()}.`, 0, 'good'); feel(s, 6); }
  if (!s.bunk && !q.knock && doneCount(s) >= NEED) { q.knock = { day: s.day, path: null, test: null, game: 0, prize: null }; if (untold(s)) q.queue.push('truth'); q.queue.push('knock'); }
}

// ---- starting a life
const untold = (s) => s.saga.lies.find((l) => !l.told && l.ch < s.saga.ch);
const fresh = (s, ch) => ({ ch, from: s.day, done: [], head: 0, skipped: null, knock: null, base: { w: s.box.w, ko: s.box.ko, heists: s.stats.heists || 0, scores: s.saga?.scores || 0, out: s.saga?.out || 0, ups: s.saga?.ups || 0 }, nightCh: 0 });
const more = () => ({ hq: null, stage: 1, op: newOp(), dirt: [], crew: [], others: newOthers(), built: [], story: [], seen: [], changed: false, trust: 0, table: null, met: null });
export function begin(s) {
  const heir = s.gen > 1, kept = heir ? Math.max(0, netWorth(s)) : 0;
  s.saga = { path: null, spec: null, plan: 'grow', stake: .1, with: [], behind: [], tried: [], sold: null, owe: null, rival: 0, queue: ['open'], jump: null, lies: [], wake: null, gone: 0, night: 0, out: 0, ups: 0, scores: 0, closed: 0, spared: 0, link: 0, hit: null, offers: [], season: 0, favor: 0, seenAt: 0, ...more(), ...fresh(s, 1) };
  // an heir starts where everybody does; the fortune is in trust, and each chapter opens some of it
  if (heir && kept > 250000) { Object.assign(s, { firms: {}, biz: {}, props: [], deals: [], credit: 0, quit: false, things: s.things.slice(0, 2), clean: 25000 }); if (s.market?.pos) s.market.pos = {}; s.saga.trust = Math.round(kept); note(s, `The lawyers opened ${usd(25000)} of it. The rest is in trust, a little for every layer of rock.`, 0, 'home'); }
  s.home = 0; s.log = s.log.slice(heir ? -2 : -1); return s;
}
/** Lives from before the later chapters: the brownstone becomes a headquarters in Midtown, and a finished chapter two becomes an open door. */
export function upgradeSaga(s) {
  const q = s.saga; if (q && s.clock != null) { if (q.knock) { if (q.knock.test) q.head++; q.knock = null; } q.queue = q.queue.filter((x) => x !== 'knock' && x !== 'truth'); }
  if (!q || q.op) return; for (const [k, v] of Object.entries(more())) q[k] ??= v; const h = q.house; delete q.house; q.queue = q.queue.filter((x) => !['end', 'warn', 'late'].includes(x));
  if (q.ch === 2) { q.hq = h || 'modest'; if (s.home === 2) s.home = h === 'grand' ? 2 : 1; q.lies = q.lies.map((l) => ({ ...l, ch: Math.min(l.ch, 1) })); if (!PATHS[q.path].start && q.path !== 'kingpin') q.path = 'kingpin'; if (q.ended && !q.knock) q.knock = { day: s.day, path: q.spec, test: 'job', game: 0, prize: null }; if (q.ended) q.knock.test ||= 'job'; } else if (q.knock?.house !== undefined) delete q.knock.house;
  if (q.ch === 1 && h) q.pick = h; if (q.knock?.prize === 'house') q.knock.prize = 'hq'; q.ended = false; q.spec = q.ch < 3 ? null : q.spec;
}
const ALIAS = ['The Florist', 'Mr. Quiet', 'The Lamplighter', 'Nine', 'The Tailor', 'Saint'];
export const alias = (s) => ALIAS[(s.seed || 0) % ALIAS.length];
export const visitor = (s) => VISITOR[s.saga.ch];

// ---- scenes: { who, title, text, c: [[label, act]] }
const some = (s) => PEOPLE[s.saga.with[0]]?.name || 'an old friend';
export const callCost = (s) => Math.max(2000, Math.round(Math.max(0, s.clean) * .15));
const SCENES = {
  open: (s) => ({ title: s.bunk ? 'The Flats' : 'Chapter one', sub: s.bunk ? `Age ${ageOf(s)}` : `The Flats, age ${ageOf(s)}`, who: 'me', text: 'Rent is due, nobody knows your name, and the walls are thin enough to hear what everyone thinks about that.', more: s.bunk ? 'Make some money, however you like. There is a hatch in the garage floor, and nobody has asked where it goes.' : 'Do three things people will remember. Then somebody will knock.', c: [['Start', () => '']] }),
  knock: (s) => { const v = visitor(s); return { title: 'A knock at the door', who: 'visitor', text: `${v.first} ${v.line}`, more: `The offer stands until you answer it. Nobody is counting the days but you.`, c: [['Hear them out', () => 'Your chapter page has what they want from you.'], ['Turn it down, rudely', (z) => { z.saga.rival += 2; return 'Julian Crane was waiting in the car outside, and heard all of it. The offer stands. So does Crane.'; }]] }; },
  favor: (s) => ({ title: 'The favor', who: 'augie', text: '“You remember that you owe me one,” says Augie Bell. “I need a car moved tonight. Don’t look in the trunk.”', c: [['Move the car', (z) => { z.heat2 = Math.min(100, z.heat2 + 25); feel(z, -6); learn(z, 'nerve', .5); if (rand(z) < .15) { caught(z, 'Moving a car', 2); return 'Blue lights at the second bridge. They looked in the trunk.'; } return 'You did not look. It knocked once, at the lights.'; }], [`Pay your way out, ${usd(callCost(s))}`, (z) => { const c = callCost(z); need(z, c); z.clean = r2(z.clean - c); note(z, 'Bought back a favor.', -c, 'bad'); return 'He counted it, and looked disappointed.'; }, s.clean < callCost(s)], [`Send ${some(s)} instead`, (z) => { const k = z.saga.with[0]; if (k) sway(z, k, -45); z.saga.rival++; return `${some(z)} did it, came back at dawn, and washed their hands for a long time.`; }]] }),
  exposed: (s) => { const hit = s.saga.path === 'kingpin' && (s.saga.ch === 2 || s.saga.spec === 'hitman'), m = s.saga.ch === 2 && s.saga.path === 'kingpin' ? PATHS.kingpin.meter : meterOf(s), c = r2(Math.max(0, s.clean) * .25);
    return { title: m.title, who: m.cost === 'cell' ? 'voss' : 'old', text: hit ? `Detective Voss puts two photographs on your table. One is you at a party. The other is ${alias(s)}, leaving a hotel.` : m.text, more: { cell: 'You let it get too close.', cash: 'It will take a third of your cash, and some of what you control.', hold: 'Half of what you control goes tonight.', body: 'You will be no use to anyone for two weeks.', fans: 'Half your followers are gone by morning.' }[m.cost], c: [
      [m.cost === 'cell' ? 'Say nothing' : 'Take it', (z) => { z.saga.link = 40; return pay(z, m.cost, hit); }],
      [`Make it go away, ${usd(c)}`, (z) => { z.clean = r2(z.clean - c); note(z, 'Paid for a silence.', -c, 'bad'); z.saga.link = 55; return 'It went away. You know where it went, and so does the man you paid.'; }, c < s.saga.ch * 1000],
      ['Use a secret', (z) => { const d = z.saga.dirt.shift(); z.saga.link = 45; return `You said four words about ${d.on.replace(/^The /, 'the ')}, and everybody remembered another appointment.`; }, !s.saga.dirt.length]] }; },
  truth: (s) => { const l = untold(s) || s.saga.lies[0], L = LIES[l.id]; return { title: 'How it really happened', who: 'old', text: L.truth.replaceAll('{by}', l.by), more: 'You had told it the other way for so long that you had started to remember it.', c: [['I know', () => { l.told = true; return ''; }]] }; },
};
/** What being found out costs, by path. */
function pay(s, kind, hit) {
  const o = s.saga.op; if (kind === 'cell') { caught(s, hit ? 'Murder' : s.saga.path === 'thief' ? 'Grand theft' : 'Racketeering', hit ? 'life' : 6 + s.saga.ch); return 'They read you your rights very quietly, so as not to wake the building.'; }
  if (kind === 'cash') { const c = r2(Math.max(0, s.clean) * .33); s.clean = r2(s.clean - c); o.hold = Math.max(0, o.hold - 2); if (c >= 1) note(s, 'They called it all in.', -c, 'bad'); return 'By evening the desks were gone as well.'; }
  if (kind === 'hold') { o.hold = Math.floor(o.hold / 2); feel(s, -15); note(s, 'It came out, and half of it walked away from you.', 0, 'bad'); return 'The phone rang until midnight, and then it did not ring at all.'; }
  if (kind === 'fans') { s.page.followers = Math.floor(s.page.followers / 2); o.hold = Math.max(0, o.hold - 2); feel(s, -15); note(s, 'They turned on you, all at once.', 0, 'bad'); return 'Somebody who had your face tattooed on an arm has had it made into a horse.'; }
  o.laid = s.day + 14; o.job = null; feel(s, -20); s.stress = Math.min(90, s.stress + 15); note(s, 'Laid up for two weeks.', 0, 'bad'); return 'The ceiling has forty-one tiles. One is loose.';
}
const evScene = (k) => { const [, p, i] = k.split(':'), e = EVENTS[p][+i]; return { title: e.title, who: 'me', text: e.text, c: e.c.map(([label, said, eff]) => [label, (z) => { effect(z, eff); return said; }]) }; };
export const scene = (s) => { const k = s.saga?.queue[0]; return !k ? null : k.startsWith('fk:') ? forkScene(s, k) : k.startsWith('ev:') ? evScene(k) : k in ENDINGS ? ENDINGS[k](s) : SCENES[k](s); };
export function answerScene(s, i) { const x = scene(s) || fail('Nobody is there.'), c = x.c[i] || fail('No such answer.'); if (c[2]) fail('You cannot pay that.'); const r = c[1](s); s.saga.queue.shift(); return r; }

// ---- the price: one test, your choice
export function choosePath(s, id) { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (s.saga.ch !== 1 || !PATHS[id]) fail('That is not on offer.'); if (shut(s, id)) fail(shut(s, id)); if (k.test) fail('That is settled.'); if (!fits(s).includes(id) && !(k.intro ||= []).includes(id)) { need(s, INTRO); s.clean = r2(s.clean - INTRO); k.intro.push(id); note(s, `An introduction: ${PATHS[id].name.toLowerCase()}.`, -INTRO, 'home'); } k.path = id; }
export function chooseSpec(s, id) { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (s.saga.ch < 2 || !SPECS[id]) fail('No such thing.'); if (shut(s, SPECS[id])) fail(shut(s, SPECS[id])); if (k.test) fail('That is settled.'); if (SPECS[id] !== s.saga.path && s.saga.changed) fail('You have already changed your life once.'); k.path = id; }
/** What it costs to become something else at a knock. Going deeper is free. */
export const turnCost = (s, id = s.saga.knock?.path) => (!id || s.saga.ch < 2 ? 0 : SPECS[id] !== s.saga.path ? SIZE[s.saga.ch] * 4 : s.saga.spec && id !== s.saga.spec ? SIZE[s.saga.ch] * 2 : 0);
export const TESTS = {
  job: ['Do a job', 'One game, under pressure. You need a solid score, and each failure costs you a week.'],
  favor: ['Owe a favor', 'Nothing to pay today. Somebody will ring, and you will not like it.'],
  sell: ['Betray somebody', 'Hand over a person who trusts you. It works every time.'],
  dirt: ['Show what you know', 'Hand over a secret worth having.'],
};
export const testGame = (s) => (s.saga.ch === 1 ? PATHS[s.saga.knock.path].test : PATHS[SPECS[s.saga.knock.path]].specs[s.saga.knock.path].game);
export function testDirt(s) { const k = ready1(s); if (!s.saga.dirt.length) fail('You know nothing worth having.'); const d = s.saga.dirt.shift(); k.test = 'dirt'; note(s, `Handed over what you knew about ${d.on.replace(/^The /, 'the ')}.`, 0, 'crime'); }
export const PASS = .6;
/** Who you could hand over: anybody around who thinks well of you. */
export const marks = (s) => Object.keys(s.people).filter((k) => !trustee(s, k) && !['crane', 'boss'].includes(k) && !s.people[k].gone && s.people[k].trust >= 45);
const ready1 = (s) => { away(s); const k = s.saga.knock || fail('Nobody has asked.'); if (!k.path) fail(s.saga.ch === 1 ? 'Choose a path first.' : 'Choose a specialty first.'); if (k.test) fail('That is settled.'); return k; };
export function testJob(s, score) { const k = ready1(s); if (score >= PASS) { k.test = 'job'; learn(s, 'nerve', .5); note(s, 'Passed the test.', 0, 'good'); return true; } feel(s, -5); note(s, 'Failed the test. Try again when you are ready.', 0, 'bad'); return false; }
export function testFavor(s) { const k = ready1(s); k.test = 'favor'; s.saga.favor = s.saga.ch === 1 ? 1 : s.day + 9; note(s, 'You owe a favor now. He did not say what.', 0, 'crime'); }
export function testSell(s, who) { const k = ready1(s); if (!marks(s).includes(who)) fail('Not them.'); k.test = 'sell'; s.saga.sold = who; s.people[who].gone = true; s.people[who].trust = 0; s.saga.with = s.saga.with.filter((x) => x !== who); s.saga.rival++; feel(s, -20); s.stress = Math.min(90, s.stress + 12); note(s, `Gave up ${PEOPLE[who].name}. It took one phone call.`, 0, 'bad'); }

// ---- the visitor's game: three cards, one night
export const cardOdds = (s) => Math.min(.62, .5 + (odds(s, 'nerve', 5) - .5) * .2);
export function cardGame(s, prize) { const k = ready2(s); if (k.game) fail('He only plays once.'); if (!['hq', 'head'].includes(prize)) fail('No such prize.'); const won = rand(s) < cardOdds(s); k.game = won ? 1 : -1; if (won) k.prize = prize; else s.saga.favor = 1; note(s, won ? `Turned the right card. ${prize === 'hq' ? 'The building is half price.' : 'The next chapter starts one goal ahead.'}` : 'Turned the wrong card. You owe him a favor you cannot refuse.', 0, won ? 'good' : 'bad'); return won; }
const ready2 = (s) => { away(s); const k = s.saga.knock || fail('Nobody has asked.'); return k; };

// ---- the move
export const hqPrice = (s, id) => { const k = s.saga.knock; return Math.round(HQ_PRICE[s.saga.ch + 1] * HQS[id][1] * (k?.prize === 'hq' ? .5 : 1)); };
export const seats = (s) => (s.saga.pick === 'grand' ? 3 : 2);
export const canCome = (s) => Object.keys(s.people).filter((k) => !trustee(s, k) && coming(s) !== k && !['crane', 'boss'].includes(k) && !s.people[k].gone);
export function pickHq(s, id) { if (!HQS[id]) fail('No such building.'); s.saga.pick = id; s.saga.with = s.saga.with.slice(0, seats(s)); }
export function bring(s, k) { if (!canCome(s).includes(k)) fail('They are not coming.'); const w = s.saga.with; if (w.includes(k)) s.saga.with = w.filter((x) => x !== k); else if (w.length >= seats(s)) fail(`There is room for ${seats(s)}.`); else w.push(k); }
export const PLANS = { grow: ['Grow', 'Big swings. It could treble, or halve.'], safe: ['Play it safe', 'Comes back worth half as much again.'], low: ['Lie low', 'Close what is illegal. The police and Crane forget you.'], family: ['Family first', 'Whoever you love is still there, and so are your people.'] };
export const STAKES = [0, .1, .25, .5];
export function setPlan(s, k) { if (!PLANS[k]) fail('No such plan.'); s.saga.plan = k; }
export function setStake(s, x) { if (!STAKES.includes(x)) fail('No such amount.'); s.saga.stake = x; }
/** What still stands between you and the door, or ''. */
export function notReady(s) {
  const q = s.saga, k = q.knock; if (!k) return 'Nobody has knocked yet.'; if (!k.path) return q.ch === 1 ? 'Choose a path.' : 'Choose a specialty.'; if (!k.test) return 'Pass the test.'; const turn = turnCost(s);
  if (s.city && worksLeft(s)) return `Pay for ${worksLeft(s)} more thing${worksLeft(s) > 1 ? 's' : ''} in the city.`; if (!q.pick) return s.bunk ? 'Choose what stands on top.' : 'Choose a building.'; const w = q.with.filter((x) => canCome(s).includes(x)).length, n = Math.min(seats(s), canCome(s).length); if (w < n) return `Choose ${n - w} more to bring.`; if (s.shark) return 'Not with a loan shark behind you.'; if (s.clean < turn + (q.pick === 'modest' && !s.bunk ? 0 : hqPrice(s, q.pick))) return `You need ${usd(turn + (q.pick === 'modest' && !s.bunk ? 0 : hqPrice(s, q.pick)))}.`; return '';
}
/** Buys the headquarters and closes the door on this district. Short of the cheapest one, the visitor lends it. */
export function leave(s) {
  away(s); const no = notReady(s); if (no) fail(no); if (tasks(s).length) fail('Finish today’s work first.'); s.where = null; const q = s.saga, k = q.knock, v = visitor(s), turn = turnCost(s), was = q.path;
  if (turn) { s.clean = r2(s.clean - turn); note(s, 'The price of becoming somebody else.', -turn, 'bill'); }
  const c = hqPrice(s, q.pick), pay = Math.min(c, Math.max(0, s.clean)); s.clean = r2(s.clean - pay); if (pay < c) { q.owe = { amount: r2((q.owe?.amount || 0) + (c - pay) * 1.5), to: v.name }; note(s, () => `${v.name} lent the rest. You owe ${usd(q.owe.amount)}, and they own a little of you.`, 0, 'bad'); }
  if (stage(s) && q.op.hold) q.built.push({ name: unit(s), weekly: Math.round(q.op.hold * SIZE[q.ch] * HOLD * .5) });
  if (q.ch === 1) q.path = k.path; else { const p = SPECS[k.path], first = !q.spec; if (p !== was) { q.path = p; q.changed = true; q.stage = 1; q.crew = []; q.renew = true; for (const b of q.built) b.weekly = Math.round(b.weekly / 2); } else q.stage = first ? 1 : Math.min(3, q.stage + 1); q.spec = k.path; }
  q.hq = q.pick; q.pick = null; note(s, s.bunk ? `Dug down to the ${ROCK[q.ch][0].toLowerCase().replace(/^the /, '')}, and put ${hqName(s, q.path, q.ch + 1).replace(/^(A|An|The) /, (m) => m.toLowerCase())} on top.` : `Took ${hqName(s, q.path, q.ch + 1).replace(/^(A|An|The) /, (m) => m.toLowerCase())} in ${AREAS[q.ch].area}.`, -pay, 'home'); q.head = k.prize === 'head' ? 1 : 0;
  const left = s.bunk ? [] : canCome(s).filter((x) => !q.with.includes(x)); q.behind = [...new Set([...q.behind, ...left])]; q.story.push({ ch: q.ch, age: ageOf(s), path: was, spec: q.ch > 1 ? k.path : null, left: left.map((x) => PEOPLE[x].name), sold: q.sold && PEOPLE[q.sold].name, lent: !!q.owe }); q.left = left; q.sold = null;
  for (const x of left) s.people[x].gone = true; promote(s); keepFaith(s); startJump(s);
}

// ---- digging deeper: how a life in the city moves on. Nobody knocks and no years go by. You go down when you can pay for it.
const DIG = [0, 50000, 500000, 5e6, 6e7, 8e8];
export const OFF = .1, MOST = .7;
/** How much of the price you have already earned, by what you have done and what you gave the city. */
export const known = (s) => Math.min(MOST, OFF * (s.saga.done.length + s.saga.head + (s.city ? ENOUGH - worksLeft(s) : 0)));
export const digPrice = (s) => (s.saga.ch > 5 ? 0 : Math.round(DIG[s.saga.ch] * (1 - known(s)) / 100) * 100);
export const digFull = (s) => DIG[s.saga.ch] || 0;
/** What you can become this time, best fit first: any path at first, then what your path leads to. */
export function turns(s) { const q = s.saga; if (q.ch === 1) { const f = fits(s); return [...f, ...Object.keys(PATHS).filter((k) => !f.includes(k))].filter((k) => !shut(s, k)); } const own = Object.keys(PATHS[q.path].specs); return q.spec && own.includes(q.spec) ? [q.spec, ...own.filter((k) => k !== q.spec)] : own; }
export const turnPrice = (s, id) => (s.saga.ch < 2 || !id ? 0 : SPECS[id] !== s.saga.path ? SIZE[s.saga.ch] * 4 : s.saga.spec && id !== s.saga.spec ? SIZE[s.saga.ch] * 2 : 0);
export const noDig = (s, id = turns(s)[0]) => { const q = s.saga, c = digPrice(s) + turnPrice(s, id); return q.ch > 5 ? 'There is nothing under this.' : s.jail ? 'Not from in here.' : s.shark ? 'Not with a loan shark behind you.' : s.clean < c ? `You need ${usd(c)}.` : ''; };
/** One layer down, the same day. The city gets a grander name, and you get a clearer one. */
export function digDown(s, id = turns(s)[0]) {
  away(s); const q = s.saga, was = q.path; if (!s.bunk) fail('Not in this life.'); if (q.ch === 1 ? !PATHS[id] : !SPECS[id]) fail('No such thing.'); if (shut(s, q.ch === 1 ? id : SPECS[id])) fail(shut(s, q.ch === 1 ? id : SPECS[id])); if (q.ch > 1 && SPECS[id] !== was && q.changed) fail('You have already changed your life once.'); const no = noDig(s, id); if (no) fail(no);
  const c = digPrice(s) + turnPrice(s, id), nx = q.ch + 1; s.clean = r2(s.clean - c); note(s, `Dug down to ${ROCK[q.ch][0].toLowerCase()}.`, -c, 'home');
  if (stage(s) && q.op.hold) q.built.push({ name: unit(s), weekly: Math.round(q.op.hold * SIZE[q.ch] * HOLD * .5) }); const first = q.ch === 1 || SPECS[id] !== was;
  if (q.ch === 1) q.path = id; else { if (SPECS[id] !== was) { q.path = SPECS[id]; q.changed = true; q.stage = 1; q.crew = []; for (const b of q.built) b.weekly = Math.round(b.weekly / 2); } else q.stage = !q.spec ? 1 : id === q.spec ? Math.min(3, q.stage + 1) : 1; q.spec = id; }
  q.story.push({ ch: q.ch, age: ageOf(s), path: was, spec: q.ch > 1 ? id : null, left: [], sold: null, lent: false }); q.hq = q.hq === 'grand' ? 'good' : 'modest'; q.with = Object.keys(s.people).filter((k) => !['crane', 'boss'].includes(k) && !s.people[k].gone).sort((a, b) => s.people[b].trust - s.people[a].trust).slice(0, 2); promote(s); keepFaith(s);
  if (first) kit(s); if (q.trust > 0) { const x = Math.min(q.trust, SKIP[nx] || 1e9); q.trust = r2(q.trust - x); s.clean = r2(s.clean + x); note(s, 'The lawyers opened a little more of the family trust.', x, 'home'); }
  for (const o of Object.values(q.others)) { if (rand(s) < .7) o.rung = Math.min(6, Math.max(o.rung + 1, Math.min(nx - 1, o.rung + 1))); o.seen = 0; }
  q.tried = []; Object.assign(q, fresh(s, nx), { op: newOp(), knock: null, jump: null }); if (first) q.op.hold = 2; if (nx === 6) openTable(s); settleBunk(s); if (s.bureau) { s.bureau.xp += 5; bureauDeal(s); } forkLand(s); feel(s, 15); note(s, `People have started calling this place ${AREAS[nx - 1].area}.`, 0, 'good'); s.stats.best = Math.max(s.stats.best, netWorth(s)); check(s); return nx;
}
/** What stands on top can be made finer whenever you like. */
export const topPrice = (s, id) => { const at = s.saga.hq || 'modest', L0 = Object.keys(HQS); return s.saga.ch < 2 || L0.indexOf(id) <= L0.indexOf(at) ? 0 : Math.round(HQ_PRICE[s.saga.ch] * (HQS[id][1] - (at === 'modest' ? 0 : HQS[at][1]))); };
export function raiseTop(s, id) { away(s); const c = topPrice(s, id); if (!HQS[id] || !c) fail('You have that, or better.'); need(s, c); s.clean = r2(s.clean - c); s.saga.hq = id; feel(s, 5); note(s, `${hqName(s)}: ${HQS[id][0].toLowerCase()} now.`, -c, 'home'); }

// ---- the jump
export const SETTINGS = { cell: ['A prison visiting room', 'Bolted chairs, a clock behind wire.'], ward: ['A hospital bed', 'A drip, a window, the good pillow.'], tower: ['A penthouse, late', 'Every light in the city, and nobody to turn them off.'] };
function startJump(s) {
  const q = s.saga, pick = (src, n) => { const ids = Object.keys(MEMORIES).filter((k) => MEMORIES[k].src === src && !s.saga.seen.includes(k) && MEMORIES[k].when(s)), out = []; while (ids.length && out.length < n) out.push(src === 'deed' && !out.length ? ids.shift() : ids.splice(Math.floor(rand(s) * ids.length), 1)[0]); return out; };
  const fibs = LIE_IDS.filter((l) => !q.lies.some((x) => x.id === l)), lie = 'lie:' + (fibs.length ? fibs : LIE_IDS)[Math.floor(rand(s) * (fibs.length || LIE_IDS.length))], list = [pick('deed', 1)[0], pick('path', 1)[0], pick('fire', 1)[0], lie, pick('chance', 1)[0]].filter(Boolean);
  for (const id of list) q.seen.push(id);
  const wed = MEMORIES.wed.when(s) ? 'wed' : MEMORIES.drift.when(s) ? 'drift' : null; if (wed && !list.includes(wed)) list[list.length - 1] = wed;
  q.jump = { years: Math.max(7, Math.min(9, [0, 29, 38, 47, 57, 67][q.ch] - ageOf(s))), at: s.record ? 'cell' : s.stress >= 45 || s.box.l > 2 ? 'ward' : 'tower', list, i: 0, cash: 0, dollars: 0, had: s.clean };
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
/** The years are over. Settles the money, the plan and the path, and opens the next chapter on a Monday morning. */
export function land(s) {
  settlePot(s); const q = s.saga, j = q.jump || fail('Nothing to wake from.'); if (j.i < j.list.length) fail('There is more to remember.'); const was = s.clean, wake = [], w0 = week(s);
  const put = r2(was * q.stake), roll = rand(s), x = q.plan === 'grow' ? (roll < .25 ? .5 : roll < .75 ? 2 : 3) : q.plan === 'safe' ? 1.5 : 1, share = Math.max(-.12, Math.min(.2, j.cash)); // chance never takes more than an eighth
  s.clean = Math.max(500, r2((was - put) * (1 + share) + put * x + j.dollars)); if (put) wake.push([`The ${usd(put)} you put away ${x > 1 ? 'grew to' : x === 1 ? 'is still' : 'shrank to'} ${usd(r2(put * x))}`, x >= 1]);
  s.day += j.years * YEAR; s.day -= weekday(s); q.gone += week(s) - w0; wake.unshift([`${j.years} years went by. You are ${ageOf(s)}`, true]);
  // plans, debts and old business
  if (q.plan === 'low') { Object.assign(s, { ops: { drug: null, gun: null }, stash: { drug: 0, gun: 0 }, rackets: {}, lines: [], heat2: 0, fugitive: false, record: 0, past: false, men: [] }); s.dirty = { drug: 0, gun: 0, loose: r2(dirtyTotal(s)) }; q.rival = Math.max(0, q.rival - 2); wake.push(['The police have no file on you any more', true]); }
  if (q.plan === 'family') { for (const k of q.with) sway(s, k, 25); if (s.partner) s.partner.bond = 90; for (const k of [s.kid, ...s.kids].filter(Boolean)) k.skill && Object.keys(k.skill).forEach((n) => { k.skill[n] = Math.min(10, r2(k.skill[n] + 1)); }); wake.push(['Everyone you brought is still close', true]); } else if (s.partner) s.partner.bond = Math.max(55, Math.min(75, s.partner.bond));
  if (job(s) && !s.bureau && nextRank(s) && s.career.rank < 4) { s.career.rank++; s.career.marks = Math.max(s.career.marks, { 1: 8, 2: 22, 3: 42, 4: 62 }[s.career.rank] || 0); wake.push([`You were promoted to ${['', 'trusted hand', 'senior', 'supervisor', 'manager'][s.career.rank]} at work`, true]); }
  const later = (d) => Math.max(1, d - (w0 * 7)) + s.day; for (const d of s.deals) d.due = later(d.due); for (const p of s.props) { p.broken = false; p.until = 0; p.mkt = s.land.index; }
  Object.assign(s, { mood: Math.max(35, Math.min(90, 62 + (j.mood || 0))), stress: Math.max(0, Math.min(60, (j.stress || 0) + 5)), heat2: q.plan === 'low' ? 0 : Math.min(40, j.heat || 0), heat: { drug: 0, gun: 0 }, court: 0, fines: null, owed: 0, strikes: 0, paidWeek: week(s) - 1, social: s.day, walked: 0, weekly: {}, later: [], told: {}, tale: null, spot: null, event: null, offer: null, heist: null, raid: null, jailed: [], meet: null, evening: false, hours: 0, did: [], done: {}, cool: 0, hitDay: 0, earned: 0, probation: 0, table: 0, tonight: null, bizq: null });
  Object.assign(s.box, { card: null, hunt: null, hurt: 0, ban: 0, burnt: 0 }); for (const x of Object.values(s.rackets)) x.since = s.day;
  const nx = q.ch + 1, first = q.ch === 1 || q.renew; if (first) kit(s); wake.push([first ? PATHS[q.path].wake.replace(/\.$/, '') : `${hqName(s, q.path, nx)} is yours, and it is busy`, true]); if (q.left?.length) wake.push([`${q.left.map((k) => (k === 'okafor' || k === 'voss' ? PEOPLE[k].name.replace('Harlan ', '') : PEOPLE[k].name.split(' ')[0])).join(', ')} stayed behind`, false]); if (q.owe) wake.push([`You still owe ${q.owe.to || 'Augie Bell'} ${usd(q.owe.amount)}`, false]); if (q.rival > 0) wake.push(['Julian Crane has not forgotten you', false]);
  if (nx === 5) { q.hair = s.who.hairColor; } if (nx === 5) s.who.hairColor = '#8a8781'; if (nx === 6) s.who.hairColor = '#c4c1b8'; // the years show
  if (q.trust > 0) { const c = Math.min(q.trust, SKIP[nx] || 1e9); q.trust = r2(q.trust - c); s.clean = r2(s.clean + c); wake.push([`${usd(c)} came to you out of the family trust`, true]); }
  let up = null; for (const [k, o] of Object.entries(q.others)) { o.rung = Math.min(6, Math.max(o.rung + (rand(s) < .7 ? 1 : 0), Math.min(nx - 1, o.rung + 1))); o.feel = Math.round(o.feel * .35); o.seen = 0; if (!up || o.rung > q.others[up].rung) up = k; } if (nx > 2) wake.push([`${RIVALS[up].name} is ${RUNG[q.others[up].rung].toLowerCase().replace('at the table', 'at the Table')} now`, false]);
  for (const m of q.crew) { m.loyal = Math.max(40, Math.min(80, m.loyal)); } q.renew = false; q.link = Math.min(30, q.link); q.tried = [];
  Object.assign(q, fresh(s, nx), { op: newOp(), head: q.head, left: null, jump: null, wake, season: Math.floor((s.day - 1) / SEASON) }); if (q.favor) q.favor = s.day + 9; s.people.crane.trust = Math.min(s.people.crane.trust, 25); if (first && nx > 1) q.op.hold = 2; if (nx === 6) openTable(s); if (s.bunk) { settleBunk(s); wake.push([`The bunker reaches ${ROCK[nx - 1][0].toLowerCase()}, three floors further down`, true]); } bureauLand(s); forkLand(s); note(s, `Chapter ${NUM[nx]}. ${AREAS[nx - 1].area}, age ${ageOf(s)}.`, 0, 'good'); s.stats.best = Math.max(s.stats.best, netWorth(s)); return wake;
}
export const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
/** The operation your older self left running. */
function kit(s) {
  const q = s.saga, up = (k, n) => { s.skill[k] = Math.max(s.skill[k], n); };
  if (q.path === 'kingpin') { Object.assign(s.trade, { size: Math.max(s.trade.size, 2), grade: Math.max(s.trade.grade, 1), auto: Math.max(s.trade.auto, 1), run: Math.max(s.trade.run, 1), guard: Math.max(s.trade.guard, 1) }); s.ops.drug = { tier: s.ops.drug?.tier || 'weed', start: s.day - 9 }; s.rackets.cards ||= { level: 1, push: 'steady', since: s.day }; if (!s.men.length) s.men.push({ name: 'Bishop', face: 11, skill: 2, loyal: 70, post: 'cards' }); up('nerve', 4); }
  if (q.path === 'tycoon') { for (const type of ['studio', 'locker']) s.props.push({ id: s.nextId++, type, loan: 0, broken: false, mkt: s.land.index }); if (!s.firms.truck) s.firms.truck = 1; const b = bizOf(s, 'truck'); for (const k of ['cap', 'reach', 'grade']) b.up[k] = Math.max(b.up[k], 2); b.rep = Math.max(b.rep, 65); up('brains', 4); }
  if (q.path === 'athlete') { s.box.joined = true; for (const k of ['speed', 'power', 'guard']) s.box[k] = Math.min(100, r2(s.box[k] + 12)); s.box.tier = Math.max(s.box.tier, 1); up('nerve', 4); }
  if (q.path === 'celebrity') { s.page.followers = Math.max(2400, Math.min(9000, s.page.followers * 3)); s.buzz = 6; up('charm', 5); }
  if (q.path === 'thief') { up('nerve', 5); up('hands', 5); s.lead = 2; }
  if (q.path === 'roller') { up('nerve', 4); up('charm', 4); }
  if (q.path === 'politician') { up('charm', 5); s.buzz = 4; for (const k of q.with) sway(s, k, 10); }
  if (q.path === 'cop') { up('nerve', 5); up('charm', 4); s.heat2 = 0; learnSecret(s, 'The fourteenth precinct', 'Two of them are on somebody’s payroll. One of the two recruited you.'); }
  if (q.path === 'explorer') { up('hands', 5); up('brains', 4); learnSecret(s, 'The harbor museum', 'Half the labels are wrong, and one of them is wrong on purpose.'); }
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
export const openContracts = (s) => s.saga?.ch === 2 && s.saga.path === 'kingpin'; // the first contracts; from chapter three they are run from headquarters
export const target = (s) => CONTRACTS.find((c) => c.id === s.saga.hit?.id);
export const board = (s) => CONTRACTS.filter((c) => !s.saga.offers.includes(c.id)).slice(0, 2);
export function takeContract(s, id) { away(s); if (!openContracts(s)) fail('Nobody calls you for that.'); if (s.saga.hit) fail('One at a time.'); if (!board(s).some((c) => c.id === id)) fail('That one is gone.'); s.saga.hit = { id, prep: [], day: 0 }; s.saga.offers.push(id); note(s, `${alias(s)} took a contract.`, 0, 'crime'); }
export const noPrep = (s, k) => (!s.saga.hit ? 'No contract.' : s.saga.hit.prep.includes(k) ? 'Done.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 1 ? 'Too late tonight.' : '');
export function prepare(s, k) { away(s); if (!PREPS[k]) fail('No such step.'); const no = noPrep(s, k); if (no) fail(no); spend(s, 1); s.saga.hit.prep.push(k); s.saga.hit.day = s.day; learn(s, PREPS[k][2], .3); note(s, `${PREPS[k][0]}: done.`, 0, 'crime'); }
export const hitRisk = (s, play = .8) => { const h = s.saga.hit, x = target(s); return Math.max(.02, Math.min(.8, (x.risk - (h.prep.includes('watch') ? .06 : 0) - (h.prep.includes('way') ? .14 : 0)) * heatX(s) * mod(s, 'bust') * (1.8 - play))); };
export const linkGain = (s) => Math.round((s.saga.hit?.prep.includes('cover') ? 8 : 32) + level(s) * 3 + Math.min(12, s.page.followers / 2500));
export const noNight = (s) => (!s.saga.hit ? 'No contract.' : !s.saga.hit.prep.length ? 'Plan at least one step first.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < 2 ? 'It needs two hours of the evening.' : '');
const closeUp = (s) => { s.saga.closed++; s.saga.hit = null; if (s.saga.link >= 100) s.saga.queue.push('exposed'); };
export function doContract(s, play) {
  away(s); const no = noNight(s); if (no) fail(no); const x = target(s), risk = hitRisk(s, play); spend(s, 2); learn(s, 'nerve', .5); s.heat2 = Math.min(100, s.heat2 + 20);
  if (rand(s) < risk) { s.saga.hit = null; note(s, 'The contract went wrong, and there were cameras.', 0, 'bad'); caught(s, 'Murder', 'life'); return { life: true, got: 0 }; }
  if (play < .4) { s.saga.hit.day = s.day; feel(s, -6); note(s, 'You could not get close. Another night.', 0, 'crime'); return { got: 0 }; }
  s.saga.link = Math.min(100, s.saga.link + linkGain(s)); owe(s, 'loose', x.pay); s.hits++; feel(s, -10); note(s, `${alias(s)} closed a contract: ${x.name.toLowerCase()}. Paid on Monday.`, x.pay, 'dirty'); closeUp(s); return { got: x.pay };
}
/** Let them run. It still counts as closed, but only you know how. */
export function spare(s) { away(s); const h = s.saga.hit || fail('No contract.'); if (!h.prep.includes('watch')) fail('You do not know enough about them.'); const no = noNight(s); if (no) fail(no); spend(s, 2); s.saga.spared++; s.saga.rival++; feel(s, 10); note(s, 'You drove them to the station and told the client it was done.', 0, 'home'); closeUp(s); }

// ---- old debts, old friends, one enemy
export function payOwe(s, x) { away(s); const o = s.saga.owe || fail('You owe nothing.'), y = r2(Math.min(x, o.amount, s.clean)); need(s, y); s.clean = r2(s.clean - y); o.amount = r2(o.amount - y); note(s, `Paid ${o.to || 'Augie Bell'}.`, -y, 'loan'); if (o.amount < .01) { s.saga.owe = null; feel(s, 15); note(s, 'The paper was torn up in front of you. You belong to yourself again.', 0, 'good'); } }
export const backOdds = (s, k) => Math.min(.85, odds(s, 'charm', 4) + (s.saga.plan === 'family' ? .15 : 0));
/** One try a chapter to win back somebody you left. */
export function winBack(s, k) { away(s); if (s.saga.ch < 2 || !s.saga.behind.includes(k)) fail('They were never yours to lose.'); if (s.saga.tried.includes(k)) fail(s.bunk ? 'You had your chance.' : 'You had your chance this chapter.'); if (tasks(s).length) fail('After work.'); if (s.evening || hoursLeft(s) < 2) fail('It takes two hours of the evening.'); spend(s, 2); s.saga.tried.push(k); const ok = rand(s) < backOdds(s, k); learn(s, 'charm', .3); if (ok) { s.saga.behind = s.saga.behind.filter((x) => x !== k); Object.assign(s.people[k], { gone: false, trust: 40, rang: week(s), asked: 0 }); feel(s, 12); } else feel(s, -6); note(s, ok ? `${PEOPLE[k].name} let you in, eventually.` : `${PEOPLE[k].name} spoke to you through the door.`, 0, ok ? 'good' : 'bad'); return ok; }
export const peaceCost = (s) => Math.round(Math.max(5000, netWorth(s) * .04) * s.saga.rival / 100) * 100;
export function makePeace(s) { away(s); if (s.saga.rival < 1) fail('There is no quarrel.'); const c = peaceCost(s); need(s, c); s.clean = r2(s.clean - c); s.saga.rival = 0; note(s, 'Paid Julian Crane to find a new hobby.', -c, 'bad'); }
export const ruinOdds = (s) => Math.min(.8, odds(s, 'brains', 3 + s.saga.rival));
/** Going after him, once a season. */
export function ruinHim(s) { away(s); if (s.saga.rival < 1) fail('There is no quarrel.'); if (s.saga.seenAt === Math.floor((s.day - 1) / SEASON) + 1) fail('He is watching for you. Next season.'); if (tasks(s).length) fail('After work.'); if (s.evening || hoursLeft(s) < 2) fail('It takes two hours of the evening.'); spend(s, 2); s.saga.seenAt = Math.floor((s.day - 1) / SEASON) + 1; const ok = rand(s) < ruinOdds(s); learn(s, 'brains', .3); if (ok) { s.saga.rival = 0; feel(s, 15); } else s.saga.rival++; note(s, ok ? 'Julian Crane’s books reached somebody honest. He has other problems now.' : 'Julian Crane saw you coming, and waved.', 0, ok ? 'good' : 'bad'); return ok; }

// ---- time
/** Once a week in a chapter: the enemy, the debt, the tax letter. */
export function sagaMonday(s) {
  const q = s.saga; if (!q) return; if (openContracts(s)) q.link = Math.max(0, q.link - 4); opMonday(s); tableMonday(s); if (!s.jail) bureauMonday(s);
  if (q.owe) { const pay = r2(Math.min(q.owe.amount * .04, Math.max(0, s.clean) * .15)); s.clean = r2(s.clean - pay); if (pay >= .01) note(s, `Interest, collected by ${q.owe.to || 'Augie Bell'} in person.`, -pay, 'loan'); }
  if (seasonAt(s.day) === 2 && Math.floor((s.day - 1) / 7) % 2 === 0 && s.clean > 10000) { const t = r2((s.clean - 10000) * .06); s.clean = r2(s.clean - t); note(s, 'Fall taxes.', -t, 'bill'); }
  if (q.ch >= 2 && q.rival > 0 && rand(s) < Math.min(.45, .13 * q.rival)) {
    const k = q.with.filter((x) => !s.people[x].gone), n = rand(s), lost = r2(Math.min(s.clean * .06, 250000));
    if (n < .4 && lost > 50) { s.clean = r2(s.clean - lost); note(s, 'Julian Crane got to a customer of yours first.', -lost, 'bad'); }
    else if (n < .75 || !k.length) { s.heat2 = Math.min(100, s.heat2 + 25); note(s, 'Somebody who sounds like Julian Crane rang the police about you.', 0, 'bad'); }
    else { sway(s, k[0], -15); note(s, `Julian Crane told ${PEOPLE[k[0]].name} a story about you. Most of it was true.`, 0, 'bad'); }
  }
}
/** Every morning: a new season, favors called in. */
export function sagaMorning(s) {
  const q = s.saga; if (!q || s.over) return; const n = Math.floor((s.day - 1) / SEASON); if (n !== q.season) { q.season = n; note(s, `${seasonOf(s).name}. ${seasonOf(s).line}`, 0, 'home'); }
  if (s.jail) return; bureauMorning(s); forkMorning(s); check(s);
  if (q.ch >= 2 && q.favor && s.day >= q.favor) { q.favor = 0; q.queue.push('favor'); }
  opMorning(s); tableMorning(s);
}
export const night = (s, won, barred) => { const q = s.saga; if (!q) return; q.night = Math.max(q.night, won); q.nightCh = Math.max(q.nightCh || 0, won); if (barred) q.out++; if (won >= quarter(s).max && q.upOn !== s.day) { q.ups++; q.upOn = s.day; } };

/** Is anything waiting that a person has to answer? */
export const waiting = (s) => !!(s.over || s.jail || s.charge || s.alert || s.tale || s.event || s.offer || s.matter || s.meet || s.raid || s.sharkOffer || s.jailed.length || s.box.card || hunted(s) || s.casino.inside || s.saga?.queue.length || s.saga?.jump || wantsAsking(s));

// ---- a cell: every day inside is a season outside
const NEWS = [
  [(s) => !!s.kid, (s) => `A drawing from ${s.kid.name}. You are in it, but small.`, 2], [(s) => !!s.kid, (s) => `${s.kid.name} turned ${Math.max(1, Math.floor((s.day - s.kid.born) / YEAR))}. There was cake. There was a chair.`, -4], [(s) => !!s.partner, (s) => `${s.partner.name} wrote two pages about the weather.`, 1],
  [(s) => !s.people.sam.gone, () => 'Sam sent a photograph of the old step, with nobody on it.', 1], [(s) => !s.people.okafor.gone, () => 'Mrs. Okafor sent biscuits. The guards sent the tin.', 3], [() => true, () => 'Julian Crane bought another building. It was in the paper they line the trays with.', -2], [() => true, () => 'Somebody painted over your name on the wall at the corner.', -2], [() => true, () => 'No letter this season.', -3],
];
export function newsFromHome(s) { const list = NEWS.filter(([w]) => w(s)), [, t, m] = list[Math.floor(rand(s) * list.length)], text = t(s); feel(s, m); note(s, text, 0, 'home'); s.jail && (s.jail.news = text); if (ageOf(s) >= LAST && rand(s) < .1) { s.over = 'cell'; note(s, 'You grew old in there.', 0, 'bad'); } return text; }
