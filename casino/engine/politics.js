// Influence, laws, gifts, the criminal record and the race for president. No DOM.
import * as C from './config.js';
import { r2, usd, rand, note, need, away, fail, feel, week, netWorth, hoursLeft, spend } from './life.js';
import { level, firmMax, firmCount } from './empire.js';
import { tell } from './fate.js';
import { takeOffice, scandal, answerAffair } from './world.js';

const P = C.POLITICS, R = C.RACE;
const round = (x) => +Math.max(0, x).toPrecision(2);
/** What `share` of your worth comes to today, as a round number. */
export const price = (s, share) => round(share * Math.max(P.worth, netWorth(s)));
export const law = (s, id) => !!s.pol?.laws.includes(id);
export const rankAt = (s) => P.ranks.filter(([n]) => s.pol.influence >= n).at(-1)[1];
export const nextRank = (s) => P.ranks.find(([n]) => n > s.pol.influence);
export const standing = (s) => (s.record ? 'open' : s.past ? 'expunged' : 'clean');
export const isOpen = (s) => !!s.pol;
const sway = (s, n) => { s.pol.influence = Math.max(0, Math.min(P.max, r2(s.pol.influence + n))); };
const inside = (s) => s.pol || fail('Nobody in the capital knows you yet.');
const pay = (s, cost, text) => { need(s, cost); s.clean = r2(s.clean - cost); note(s, text, -cost, 'home'); };
const once = (s, k) => { if (s.pol.acts[k] === week(s)) fail('You did that this week.'); s.pol.acts[k] = week(s); };
export const acted = (s, k) => s.pol.acts[k] === week(s);

/** Opens politics once you are rich and known enough. It never closes again. */
export function checkPolitics(s) {
  if (s.pol || s.saga || !s.quit || netWorth(s) < P.worth || level(s) < P.level) return;
  s.pol = { influence: 0, laws: [], bill: null, acts: {}, gift: week(s), run: null };
  note(s, 'The capital has noticed you. Politics is open.', 0, 'good');
  tell(s, { kind: 'say', good: true, title: 'A car from the capital', text: 'A senator would like a word. Then so would four others. With this much money and a name people know, you can start buying influence.', more: 'Politics is open. Pass three laws, reach 100 influence, and you can run for president.' });
}

export const donateCost = (s) => price(s, P.donate.cost);
export function donate(s) { away(s); inside(s); if (acted(s, 'donate')) fail('You did that this week.'); pay(s, donateCost(s), 'Funded a campaign or two. Both sides, naturally.'); once(s, 'donate'); sway(s, P.donate.gain); }
export const galaCost = (s) => price(s, P.gala.cost);
export function gala(s) {
  away(s); inside(s); if (acted(s, 'gala')) fail('You did that this week.'); if (hoursLeft(s) < C.EVENING_HOURS) fail('That takes the whole evening.');
  pay(s, galaCost(s), 'Hosted the capital for a night. Everyone owes you something now.'); once(s, 'gala'); spend(s, C.EVENING_HOURS); s.social = s.day; feel(s, P.gala.mood); sway(s, P.gala.gain);
}

// ---- laws: one bill at a time, voted on two Mondays later
export const lawCost = (s) => price(s, P.vote.cost);
export const pushCost = (s) => price(s, P.vote.pushCost);
export const voteOdds = (s) => Math.min(P.vote.best, P.vote.base + s.pol.influence * P.vote.per + (s.pol.bill?.push ? P.vote.push : 0));
export function lobby(s, id) {
  away(s); inside(s); const l = C.LAWS[id] || fail('No such law.');
  if (law(s, id)) fail('That is already law.'); if (s.pol.bill) fail('One bill at a time.'); if (s.pol.influence < l.need) fail(`That takes ${l.need} influence.`);
  pay(s, lawCost(s), `Put money behind a bill: ${l.name.toLowerCase()}.`); s.pol.bill = { id, due: s.day - (s.day - 1) % 7 + 7 * P.vote.weeks, push: false };
}
export function push(s) { away(s); const b = inside(s).bill || fail('No bill to push.'); if (b.push) fail('Every vote that can be bought has been.'); pay(s, pushCost(s), 'Leaned on the undecided.'); b.push = true; }
function vote(s) {
  const b = s.pol.bill; if (!b || s.day < b.due) return; const l = C.LAWS[b.id], yes = rand(s) < voteOdds(s); s.pol.bill = null;
  if (yes) { s.pol.laws.push(b.id); sway(s, P.vote.gain); }
  note(s, yes ? `Passed: ${l.name.toLowerCase()}.` : `Voted down: ${l.name.toLowerCase()}.`, 0, yes ? 'good' : 'bad');
  tell(s, { kind: 'say', good: yes, title: yes ? `${l.name}: passed` : `${l.name}: voted down`, text: yes ? l.does : 'You were a few votes short. The money is gone, but the bill can come back.', more: yes && s.pol.laws.length === R.laws ? 'That is three. With 100 influence, you can run for president.' : '' });
}

// ---- the past
export const expungeCost = (s) => price(s, Math.min(P.expunge.max, P.expunge.base + P.expunge.per * s.record));
export function expunge(s) { away(s); inside(s); if (!s.record) fail('Your record is clean.'); pay(s, expungeCost(s), 'A judge found some errors in your file. All of it, as it turned out.'); s.record = 0; s.past = true; }
/** What an accuser wants. Paying ends it; refusing is even odds that it sticks. */
function accuse(s) { s.matter = { kind: 'accuse', line: Math.floor(rand(s) * P.accuse.lines.length), cost: price(s, P.accuse.cost * (law(s, 'press') ? .5 : 1)) }; }

// ---- the race
export const raceCost = (s) => price(s, R.records[standing(s)].cost);
export const canRun = (s) => !!s.pol && !s.fugitive && !s.era && !s.office && !s.pol.run && s.pol.laws.length >= R.laws && s.pol.influence >= P.max;
export const winOdds = (polls) => Math.max(.02, Math.min(.97, .5 + (polls - 50) / 50));
export function run(s) {
  if (s.saga) fail('In this life, presidents are chosen by the Table.');
  away(s); inside(s); if (!canRun(s)) fail(`You need ${R.laws} laws and ${P.max} influence.`);
  const r = R.records[standing(s)]; pay(s, raceCost(s), 'Announced it on the courthouse steps. You are running for president.');
  s.pol.run = { polls: r.polls, left: R.weeks, rallies: 0, ads: false, asks: [] };
}
const poll = (s, n) => { const r = s.pol.run; r.polls = Math.max(1, Math.min(99, r2(r.polls + n))); };
export function rally(s) {
  away(s); const r = s.pol?.run || fail('You are not running.'); if (r.rallies >= R.rally.max) fail('Your voice is gone until Monday.'); if (hoursLeft(s) < R.rally.hours) fail(`A rally takes ${R.rally.hours} hours.`);
  spend(s, R.rally.hours); s.social = s.day; r.rallies++; poll(s, R.rally.gain); note(s, 'Spoke to a full square.', 0, 'home');
}
export const adsCost = (s) => price(s, R.ads.cost);
export function ads(s) { away(s); const r = s.pol?.run || fail('You are not running.'); if (r.ads) fail('Every slot this week is already yours.'); pay(s, adsCost(s), 'Bought the airwaves for a week.'); r.ads = true; poll(s, R.ads.gain); }
function raceWeek(s) {
  const r = s.pol.run; if (!r) return; r.left--; r.rallies = 0; r.ads = false; poll(s, -rand(s) * R.drift);
  if (r.left > 0) { const left = R.asks.map((_, i) => i).filter((i) => !r.asks.includes(i)), i = left[Math.floor(rand(s) * left.length)]; r.asks.push(i); s.matter = { kind: 'press', i }; return; }
  s.pol.run = null;
  if (rand(s) < winOdds(r.polls)) return takeOffice(s);
  sway(s, -R.lose); feel(s, -20); note(s, 'You lost the election.', 0, 'bad');
  tell(s, { kind: 'say', title: 'You lost', text: `The last count had you at ${Math.round(r.polls)}%. You made the call, and shook the hand.`, more: `You are down ${R.lose} influence. Build it back and you can run again.` });
}

// ---- gifts
function gift(s) {
  const g = P.gift, w = week(s); if (w - s.pol.gift < g.gap || rand(s) >= g.chance) return; s.pol.gift = w;
  const worth = netWorth(s), from = g.from[Math.floor(rand(s) * g.from.length)], pool = [
    ...Object.entries(C.THINGS).filter(([id, t]) => !s.things.includes(id) && t.cost <= worth * g.thing).slice(-3).map(([id, t]) => [t.name, () => s.things.push(id)]),
    ...Object.entries(C.FIRMS).filter(([id, f]) => firmCount(s, id) < firmMax(s) && f.cost <= worth * g.firm).slice(-2).map(([id, f]) => [`One more company: ${f.name.toLowerCase()}`, () => { s.firms[id] = firmCount(s, id) + 1; }]) ];
  const cash = price(s, g.cash), [name, take] = pool.length ? pool[Math.floor(rand(s) * pool.length)] : [`${usd(cash)}, wired overnight`, () => { s.clean = r2(s.clean + cash); }];
  take(); note(s, `A gift. ${name}.`, pool.length ? 0 : cash, 'good');
  tell(s, { kind: 'say', good: true, title: 'A gift', text: `${name}. ${from} hopes you will remember them.`, more: 'Nobody says what for.' });
}

// ---- time, and things that need an answer
export function politicsMonday(s) {
  if (!s.pol || s.era) return;
  if (!s.office) { if (s.page.followers >= P.fame) sway(s, 1); if (s.box.belt) sway(s, 1); vote(s); raceWeek(s); }
  if (!s.office) gift(s);
  if (!s.matter && (s.record || s.past) && rand(s) < P.accuse.chance * (law(s, 'press') ? .5 : 1)) accuse(s);
}
/** The question on the table: { text, a: [label, cost], b: [label] }. */
export function matterText(s) {
  const m = s.matter; if (m.kind === 'accuse') return { title: 'An accusation', text: P.accuse.lines[m.line], a: [`Pay ${usd(m.cost)} to make it go away`, m.cost], b: ['Deny everything'], hint: 'Deny it and it is even odds whether the story sticks.' };
  if (m.kind === 'press') { const q = R.asks[m.i]; return { title: 'The campaign', text: q.text, a: [q.a], b: [q.b], hint: `The first is a gamble: six times in ten it wins you ${R.bold.up} points, or it costs ${-R.bold.down}. The second is worth ${R.safe}.` }; }
  const e = C.AFFAIRS[m.i], cost = e.a[1].money ? round(-e.a[1].money * s.world.scale) : 0; return { title: 'On your desk', text: e.text, a: [e.a[0] + (cost ? `, ${usd(cost)}` : ''), cost], b: [e.b[0]] };
}
export function answerMatter(s, yes) {
  const m = s.matter || fail('Nothing to answer.'), q = matterText(s); if (yes && q.a[1]) need(s, q.a[1]); s.matter = null;
  if (m.kind === 'world') return answerAffair(s, m.i, yes, q.a[1]);
  if (m.kind === 'press') { if (!s.pol.run) return ''; const hit = yes ? (rand(s) < R.bold.p ? R.bold.up : R.bold.down) : R.safe; poll(s, hit); note(s, `${yes ? q.a[0] : q.b[0]}. ${hit > 0 ? 'Up' : 'Down'} ${Math.abs(hit)} in the polls.`, 0, hit > 0 ? 'good' : 'bad'); return `${hit > 0 ? 'Up' : 'Down'} ${Math.abs(hit)} in the polls.`; }
  if (yes) { s.clean = r2(s.clean - m.cost); note(s, 'Paid someone to forget.', -m.cost, 'bad'); return 'They were never here.'; }
  if (rand(s) >= P.accuse.sticks) { note(s, 'Denied it, and the story died.'); return 'The story died by Thursday.'; }
  feel(s, -8); note(s, 'The accusation stuck.', 0, 'bad');
  if (s.office) scandal(s, P.accuse.lose); else if (s.pol.run) poll(s, -P.accuse.lose); else sway(s, -P.accuse.lose);
  return `It stuck. Down ${P.accuse.lose} ${s.office ? 'approval' : s.pol.run ? 'in the polls' : 'influence'}.`;
}
