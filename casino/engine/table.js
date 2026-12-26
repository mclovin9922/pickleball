// Chapter six: the island, the Table, thirteen countries and not much time. State lives in s.saga.table.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, usd, week, netWorth } from './life.js';
import { odds, learn, mod } from './self.js';
import { PATHS } from './paths.js';
import { LIES } from './memories.js';
import { RIVALS } from './paths.js';
import { ageOf, HQS, hqName, AREAS } from './saga.js';

const SEATS = {
  crane: ['Julian Crane', 'He got here first. He would like you to notice.', ['eska', 'morv']], achter: ['The Widow Achterberg', 'Owns the money that other money is afraid of.', ['quil', 'aste']], osk: ['General Osk', 'Has never lost a war, or finished one.', ['doru', 'pent']],
  vale: ['Dr. Imre Vale', 'Knows what everyone will die of, roughly when.', ['soll', 'khar']], quayle: ['Lady Quayle', 'Decides on Thursdays what happened on Wednesdays.', ['ilva', 'vesh']], anselm: ['Father Anselm', 'Hears everybody’s confession. Forgets nothing.', ['bell', 'tama', 'orse']],
};
/** How each path takes a country. */
export const VERB = {
  kingpin: ['Cut the supply', 'They all depend on what you send. Show them a week without it.'], tycoon: ['Call in the debt', 'You own what they owe. Ask for it, politely, by Friday.'], politician: ['Write the treaty', 'Fourteen pages. Page nine is the one that matters.'],
  athlete: ['Award them the games', 'A nation will sign anything for a stadium and two weeks of being looked at.'], celebrity: ['Go and be seen there', 'More people will come to the airport than voted for the government.'], thief: ['Take what keeps them in power', 'Every palace has a drawer.'],
  roller: ['Play their minister for it', 'He bet a province on the last hand, and he is still in his chair.'], cop: ['Open their file', 'Your agency has one on everybody. This one is thick.'], explorer: ['Bring them the relic', 'They would forgive a great deal to have it under their own flag.'],
};
export const AIM = 9, SIDE = 4;
const T = (s) => s.saga.table;
export const seatsOf = (s) => Object.entries(SEATS).map(([id, [name, line, lands]]) => { const h = T(s).swap?.[id]; return { id, name: h ? RIVALS[h].name : name, line: h ? RIVALS[h].line : line, face: h || id, lands, ...T(s).seats[id] }; });
const next = (id) => C.LANDS[id].by;
export function openTable(s) {
  const top = Object.entries(s.saga.others).filter(([, o]) => o.rung >= 5).slice(0, 2), slots = ['quayle', 'vale'];
  s.saga.table = { health: Math.round(100 - Math.min(25, s.stress / 3) - (s.record ? 5 : 0)), acts: 0, day: 0, lands: Object.fromEntries(Object.keys(C.LANDS).map((id) => [id, 0])), mine: [], seats: Object.fromEntries(Object.keys(SEATS).map((k) => [k, { feel: k === 'crane' ? -10 * Math.min(4, s.saga.rival) : 15, out: false, seen: 0 }])), swap: Object.fromEntries(top.map(([k], i) => [slots[i], k])), did: {}, alarm: 0, heir: 0, won: null, rested: 0, asked: false };
  top.forEach(([k, o], i) => { T(s).seats[slots[i]].feel = Math.round(o.feel * .8); }); T(s).acts = actsMax(s); s.saga.queue.push('seat');
}
/** Your body decides how much of a day you get. */
export const actsMax = (s) => (T(s).health >= 65 ? 3 : T(s).health >= 32 ? 2 : 1);
export const isMine = (s, id) => id === 'home' || T(s).mine.includes(id);
export const canReach = (s, id) => next(id).some((x) => isMine(s, x));
const sided = (s, id) => seatsOf(s).find((x) => x.lands.includes(id));
export const holderOf = sided;
export const withUs = (x) => x.out || x.feel >= 70;
export const noWork = (s, id) => (T(s).acts < 1 ? 'That is all you have in you today.' : isMine(s, id) ? 'Already yours.' : !canReach(s, id) ? 'Start with a neighbor.' : T(s).did[id] === s.day ? 'Once a day.' : '');
export const buyCost = (s, id) => Math.round(C.LANDS[id].str * 6e6);
export const pull = (s, id, play = .8) => Math.round((17 + play * 27) * (1 - C.LANDS[id].str / 380) * (withUs(sided(s, id)) ? 1.5 : 1) * (HQS[s.saga.hq] ? { modest: 1, good: 1.1, grand: 1.25 }[s.saga.hq] : 1) * (1 + s.saga.crew.length * .02));
function use(s) { T(s).acts--; }
function gain(s, id, n, alarm) {
  const t = T(s); t.did[id] = s.day; t.lands[id] = Math.min(100, Math.round(t.lands[id] + n)); t.alarm = Math.min(100, t.alarm + alarm); if (t.lands[id] < 100) return false;
  t.mine.push(id); const h = sided(s, id); if (!withUs(h)) t.seats[h.id].feel -= 12; feel(s, 8); note(s, `${C.LANDS[id].name} is yours.`, 0, 'good'); done(s); return true;
}
function done(s) { const t = T(s), x = seatsOf(s); if (t.won) return; if (x.every((y) => y.out)) { t.won = 'down'; s.saga.queue.push('down'); } else if (t.mine.length >= AIM && x.filter(withUs).length >= SIDE) { t.won = 'crown'; s.saga.queue.push('crown'); } }
const go = (s, id) => { away(s); if (!T(s) || T(s).lands[id] === undefined) fail('No such country.'); const no = noWork(s, id); if (no) fail(no); };
export function workLand(s, id, play) { go(s, id); use(s); learn(s, 'brains', .1); const n = pull(s, id, play); note(s, `${VERB[s.saga.path][0]}: ${C.LANDS[id].name}.`, 0, 'home'); gain(s, id, n, 4); return n; }
export function buyLand(s, id) { go(s, id); const c = buyCost(s, id); need(s, c); use(s); s.clean = r2(s.clean - c); note(s, `Bought a very large number of ministers in ${C.LANDS[id].name}.`, -c, 'bill'); gain(s, id, 34, 3); }
export function secretLand(s, id) { go(s, id); if (!s.saga.dirt.length) fail('You know nothing worth using.'); use(s); s.saga.dirt.shift(); note(s, `One letter, delivered by hand, to ${C.LANDS[id].name}.`, 0, 'home'); gain(s, id, 48, 6); }
/** A week's digging, for a path with nothing left in the drawer. */
export function find(s) { away(s); const t = T(s); if (t.acts < 1) fail('That is all you have in you today.'); if (t.dug === s.day) fail('Once a day.'); use(s); t.dug = s.day; const ok = rand(s) < odds(s, 'brains', 4); learn(s, 'brains', .2); if (ok) s.saga.dirt.push({ on: 'A name at the Table', t: 'It is not a large thing. It is only the thing they would least like read aloud.', ch: 6 }); note(s, ok ? 'Found something in an old letter.' : 'Read four hundred letters. They were about the weather.', 0, 'home'); return ok; }
const seatNo = (s, id) => (T(s).acts < 1 ? 'That is all you have in you today.' : T(s).seats[id].out ? 'They have left.' : T(s).seats[id].seen === s.day ? 'Once a day.' : ''); export const noSeat = seatNo;
export const seatOdds = (s, id) => Math.max(.15, odds(s, 'charm', id === 'crane' ? 7 : 5));
export function court(s, id) { away(s); const no = seatNo(s, id); if (no) fail(no); use(s); const x = T(s).seats[id]; x.seen = s.day; const ok = rand(s) < seatOdds(s, id); x.feel = Math.max(-100, Math.min(100, x.feel + (ok ? 24 : -5))); learn(s, 'charm', .2); note(s, `${SEATS[id] && seatsOf(s).find((y) => y.id === id).name}: ${ok ? 'a long, warm evening.' : 'a short, cold lunch.'}`, 0, ok ? 'good' : 'home'); done(s); return ok; }
export function press(s, id) { away(s); const no = seatNo(s, id); if (no) fail(no); if (!s.saga.dirt.length) fail('You know nothing worth using.'); use(s); s.saga.dirt.shift(); const x = T(s).seats[id]; x.seen = s.day; x.feel = Math.min(100, x.feel + 45); note(s, `${seatsOf(s).find((y) => y.id === id).name} has decided to agree with you.`, 0, 'crime'); done(s); }
export const PROOF = 2;
/** The other way to end it: take people off the Table. Two secrets each, one if you were ever a policeman. */
export const proof = (s) => (s.saga.path === 'cop' ? 1 : PROOF);
export function remove(s, id) { away(s); const no = seatNo(s, id); if (no) fail(no); if (s.saga.dirt.length < proof(s)) fail(`That takes ${proof(s) > 1 ? 'two secrets' : 'a secret'}.`); use(s); s.saga.dirt.splice(0, proof(s)); T(s).seats[id].out = true; T(s).alarm = Math.min(100, T(s).alarm + 8); note(s, `${seatsOf(s).find((y) => y.id === id).name} left the island by boat, at night, with one suitcase.`, 0, 'crime'); done(s); }
export function rest(s) { away(s); const t = T(s); if (t.acts < 1) fail('That is all you have in you today.'); if (t.rested === s.day) fail('Once a day.'); use(s); t.rested = s.day; t.health = Math.min(100, r2(t.health + 1.2)); feel(s, 5); s.stress = Math.max(0, s.stress - 5); }
export function teach(s) { away(s); const t = T(s); if (!s.kid) fail('You have nobody to teach.'); if (t.acts < 1) fail('That is all you have in you today.'); if (t.taught === s.day) fail('Once a day.'); use(s); t.taught = s.day; t.heir = Math.max(0, t.heir - 25); if (s.kid.skill) for (const k in s.kid.skill) s.kid.skill[k] = Math.min(10, r2(s.kid.skill[k] + .2)); feel(s, 5); note(s, `Showed ${s.kid.name} how one of the drawers opens.`, 0, 'good'); }
export function handOver(s) { away(s); if (!T(s)) fail('Not yet.'); s.over = T(s).won === 'down' ? 'free' : T(s).won ? 'throne' : 'passed'; note(s, 'You got up from the chair.', 0, 'good'); }
export const heirless = (s) => !s.kid;
export const tribute = (s) => T(s).mine.reduce((t, id) => t + C.LANDS[id].str * 1e6, 0);

export function tableMonday(s) {
  const t = s.saga?.table; if (!t || s.saga.ch < 6) return; const w = tribute(s); if (w) { s.clean = r2(s.clean + w); note(s, 'What the world pays you.', w, 'good'); }
  t.health = Math.max(0, r2(t.health - (s.bunk ? 1.2 : 2.2) - s.stress / 70 - (s.mood < 35 ? .8 : 0) - Math.max(0, ageOf(s) - 72) * .25)); t.alarm = Math.max(0, t.alarm - 5);
  if (s.kid && !t.won) { t.heir += 4; if (t.heir >= 100) { t.heir = 45; const x = Object.values(t.seats).filter((y) => !y.out); if (x.length) x[Math.floor(rand(s) * x.length)].feel -= 25; feel(s, -10); note(s, `${s.kid.name} is tired of waiting, and had dinner with the others without you.`, 0, 'bad'); } }
  for (const x of seatsOf(s)) if (!withUs(x) && x.feel < 40) { const mine = x.lands.filter((id) => !t.mine.includes(id) && t.lands[id] > 0); if (mine.length) t.lands[mine[0]] = Math.max(0, t.lands[mine[0]] - 9); }
  if (t.alarm >= 60 && t.mine.length > 1 && rand(s) < .3) { const id = t.mine[Math.floor(rand(s) * t.mine.length)]; t.mine = t.mine.filter((x) => x !== id); t.lands[id] = 60; t.alarm -= 20; note(s, `${C.LANDS[id].name} has pulled down your picture.`, 0, 'bad'); }
  if (t.health <= 0) { s.over = 'chair'; note(s, 'The chair was still warm when they came in with the coffee.', 0, 'bad'); }
}
export function tableMorning(s) { const t = s.saga?.table; if (!t || s.saga.ch < 6) return; t.acts = actsMax(s); if (t.health < 32 && !t.warned) { t.warned = true; s.saga.queue.push('frail'); } }

const heirName = (s) => s.kid?.name || 'nobody';
export const ENDINGS = {
  seat: (s) => ({ title: s.bunk ? 'The old rock' : 'Chapter six', sub: s.bunk ? 'A door at the bottom, already open' : `The island, age ${ageOf(s)}`, who: 'old', text: 'Seven chairs, six of them warm. A map under glass, with thirteen countries on it, and somebody’s coffee ring on one of them. Nobody knocks here. You do the knocking.', more: `Take ${AIM} of the thirteen and have ${SIDE} of the six others with you. Or take the others off the Table, one at a time. ${s.bunk ? 'The chair takes a little out of you every week.' : 'You are not young, and the days are short now.'}`, c: [['Sit down', () => '']] }),
  frail: (s) => ({ title: 'The doctor closes the bag', who: 'old', text: '“You already know what I am going to say,” she says, and says it anyway.', more: `One thing a day from here, when you are lucky.${s.kid ? ` ${heirName(s)} was listening on the stairs.` : ''}`, c: [['Not yet', () => '']] }),
  crown: (s) => ({ title: 'The map is yours', who: 'old', text: 'They stood up when you came in this morning. All of them. One by one the lamps went on along the coast, in countries that used to have opinions about you.', more: s.kid ? `You can sit here until it ends. Or you can give the chair to ${heirName(s)} while you can still watch.` : 'You can sit here until it ends. Or you can get up now, on your own legs.', c: [['Stay in the chair', () => 'It is very quiet up here.'], ['Get up', (z) => { handOver(z); return 'You left your coat on the back of it.'; }]] }),
  down: (s) => ({ title: 'Nobody at the Table', who: 'old', text: 'Six empty chairs. You turned the lamp off yourself. In the morning thirteen governments woke up and found that nobody had told them what to do.', more: 'There is nothing left to run. That was the point.', c: [['Burn the map', (z) => { handOver(z); return 'It took longer to catch than you expected. It was very good paper.'; }], ['Keep one chair', () => 'Just the one. Just in case.']] }),
};

// ---- looking back
/** The final cutscene: six chapters, the lies put right, the cost, and a knock. */
export function epilogue(s) {
  const q = s.saga, out = [], T1 = (t, x, k = 'tower', who = null) => out.push({ title: t, text: x, at: k, who }), many = (n) => `${n} ${n === 1 ? 'country' : 'countries'}`;
  for (const h of q.story) { const p = PATHS[h.path], sp = h.spec && Object.values(PATHS).map((x) => x.specs[h.spec]).find(Boolean); T1(`${AREAS[h.ch - 1].area}, age ${h.age}`, `${h.ch === 1 ? `You had a room, a kettle and a bad job. ${s.bunk ? 'There was a hatch in the floor.' : 'Somebody knocked.'}` : `You had ${p.hq[h.ch - 2].replace(/^Back of/, 'the back of').replace(/^(An?|The|Your) /, (m) => m.toLowerCase())}${sp ? `, and you had decided to be this: ${sp.name.toLowerCase()}` : ''}.`} ${h.sold ? `You gave up ${h.sold} to get the next door open.` : h.left.length ? `You left ${h.left.slice(0, 3).join(', ')} on the sidewalk.` : 'Nobody was left behind, that time.'}${h.lent ? ' You did it on somebody else’s money.' : ''}`, h.ch < 2 ? 'flat' : 'tower'); }
  for (const l of q.lies.filter((x) => !x.told)) T1('How it really happened', LIES[l.id].truth.replaceAll('{by}', l.by), 'ward');
  const gone = q.behind.length, cost = [gone && `${gone} ${gone > 1 ? 'people' : 'person'} you never went back for`, q.closed || s.hits ? `${Math.max(q.closed, s.hits || 0)} name${Math.max(q.closed, s.hits || 0) > 1 ? 's' : ''} on cards` : '', q.spared && `${q.spared} you let run`, s.record && (s.record === 1 ? 'once in handcuffs' : `${s.record} times in handcuffs`)].filter(Boolean);
  T1('What it cost', cost.length ? `${cost.join(', ').replace(/^./, (c) => c.toUpperCase())}. ${s.partner ? `${s.partner.name} stayed to the end, and never asked for the whole story.` : 'There was one cup on the drying rack.'}` : 'Less than most. You have checked, more than once.', 'ward');
  T1('What was left', { throne: `${many(T(s)?.mine.length || 0)}, and a chair nobody else has sat in.`, free: 'Thirteen countries, and nobody running them from a room.', passed: `${many(T(s)?.mine.length || 0)}, a half-finished map, and somebody else’s turn.` }[s.over] || (T(s)?.mine.length ? `${many(T(s).mine.length)}. They argued about it before the flowers were dry.` : 'A map, a coat, and a very good view.'), 'tower');
  T1(s.kid ? `${s.kid.name}, in the Flats` : 'Somebody else, in the Flats', `${s.kid ? `${s.kid.name} took the smallest room in the oldest building, and told nobody the name.` : 'The room on the second floor is let again.'} The walls are thin. The rent is due. There is a knock at the door.`, 'flat', s.kid?.look); return out;
}
