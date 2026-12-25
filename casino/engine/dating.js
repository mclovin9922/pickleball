// The dating app: a few faces a day, talking to the ones who like you back, and a first date that may become a partner.
// From there engine/family.js has the rest: one partner at a time, and only once people know your face. State lives in s.dates. No DOM.
import * as C from './config.js';
import { rand, r2, away, fail, need, note, feel, spend, hoursLeft, tasks, usd } from './life.js';
import { level } from './empire.js';
import { answerMeet, dateCost } from './family.js';
import { learn, mod, add } from './self.js';
import { pickAt } from './social.js';
import { WORK } from './kin.js';

const F = C.FAMILY;
/** What each sort of person likes to hear, and what puts them off. */
export const VIBES = {
  dry: ['Dry', 'joke', 'bold', ['Sarcastic in three languages.', 'Looking for someone to be quiet with, loudly.']], warm: ['Warm', 'ask', 'joke', ['I will feed you. That is not a question.', 'Ask me about my grandmother.']], wild: ['Restless', 'bold', 'ask', ['Not here for long. Not anywhere for long.', 'If you have a boat we should talk.']],
  sharp: ['Sharp', 'ask', 'bold', ['I read the terms and conditions.', 'Two degrees, no patience.']], sweet: ['Romantic', 'bold', 'joke', ['Still writes letters. Still posts them.', 'I cry at adverts. Good ones.']], odd: ['Peculiar', 'joke', 'ask', ['I collect other people’s shopping lists.', 'My last relationship ended over a lamp.']],
};
export const TONES = { joke: 'Make a joke', ask: 'Ask about them', bold: 'Be bold' };
const LINES = { love: ['“Okay, that got me.”', '“You are trouble. Go on.”', '“I read that twice.”'], fine: ['“Ha. Sure.”', '“Fair enough.”', '“You type like you are late.”'], hate: ['Seen.', '“Right.”', 'Three dots. Then no dots.'] };
export const book = (s) => { const d = s.dates ||= { day: 0, seen: [], list: [], id: 0 }; if (d.day !== s.day) { d.day = s.day; d.seen = []; d.list = d.list.filter((m) => s.day - m.at < 10); } return d; };
/** Why the app will not have you, or ''. */
export const shut = (s) => (s.partner ? `You are seeing ${s.partner.name}.` : level(s) < F.level ? `Nobody matches with a nobody. Reach ${C.MOTION[F.level].name} first.` : '');
export const FACES = 5;
/** Today's faces. The same five until tomorrow. */
export function deck(s) {
  book(s); return Array.from({ length: FACES }, (_, i) => { const h = (k) => pickAt(s.seed, s.day, i, k), of = (k, a) => a[Math.floor(h(k) * a.length)], sex = s.into === 'f' || s.into === 'm' ? s.into : h('sex') < .5 ? 'f' : 'm', L = F.looks, vibe = of('v', Object.keys(VIBES));
    return { i, sex, vibe, name: of('n', F.names[sex].filter((n) => n !== s.who.name)), age: 23 + Math.floor(h('a') * 14) + (s.saga ? Math.max(0, (s.saga.ch - 1) * 7) : 0), work: of('w', WORK), bio: of('b', VIBES[vibe][3]), away: 1 + Math.floor(h('d') * 9), look: { skin: of('s', L.skin), hairColor: of('hc', L.hairColor), top: of('t', L.top), build: of('bu', L.build[sex]), hair: of('h', L.hair[sex]), extra: of('e', L.extra[sex]) } }; });
}
export const next = (s) => deck(s).find((x) => !book(s).seen.includes(x.i));
export const matchOdds = (s) => Math.max(.1, Math.min(.85, (.22 + level(s) * .06 + s.skill.charm * .035 + (s.mood > 60 ? .06 : 0)) * mod(s, 'meet') + add(s, 'luck')));
/** Left or right. Returns the match, if they liked you too. */
export function swipe(s, yes) {
  away(s); const no = shut(s); if (no) fail(no); const x = next(s) || fail('That is everybody. Try tomorrow.'), d = book(s); d.seen.push(x.i); if (!yes || rand(s) >= matchOdds(s) || d.list.some((m) => m.name === x.name)) return null;
  const m = { ...x, id: ++d.id, at: s.day, heat: 20, sent: 0, day: 0, last: `“${['Hello, you.', 'Your photo is blurry. I like it.', 'You look like you owe someone money.', 'So. What is wrong with you?'][x.i % 4]}”` }; delete m.i; d.list = [m, ...d.list].slice(0, 4); feel(s, 2); return m;
}
const of = (s, id) => book(s).list.find((m) => m.id === +id) || fail('They are gone.');
export const texts = (s, m) => (m.day === s.day ? 2 - m.sent : 2);
/** One message, in one of three tones. Two a day each: nobody likes keen. */
export function chat(s, id, tone) {
  away(s); const m = of(s, id), [, love, hate] = VIBES[m.vibe]; if (!TONES[tone]) fail('Say something.'); if (!texts(s, m)) fail('Leave it for today. Nobody likes keen.');
  const how = tone === love ? 'love' : tone === hate ? 'hate' : 'fine'; if (m.day !== s.day) { m.day = s.day; m.sent = 0; } m.sent++; m.heat = Math.max(0, Math.min(100, m.heat + { love: 24, fine: 11, hate: -14 }[how] + Math.round(s.skill.charm / 2))); m.last = LINES[how][Math.floor(rand(s) * 3)]; learn(s, 'charm', .04);
  if (m.heat < 8) { book(s).list = s.dates.list.filter((q) => q !== m); return { how, gone: true, text: `${m.name} unmatched you.` }; } return { how, text: m.last };
}
export const READY = 55, HOURS = 2;
export const yesOdds = (s, m) => Math.max(.2, Math.min(.95, .35 + m.heat / 180 + s.skill.charm * .02 + add(s, 'luck')));
export const noDate = (s, m) => shut(s) || (m.heat < READY ? 'Talk a little more first.' : s.mood < F.mood ? 'Not in this mood.' : tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < HOURS ? 'Too late tonight.' : s.clean < dateCost(s) ? `Dinner is ${usd(dateCost(s))}.` : '');
/** The first date. If it goes well you are seeing each other, with everything that means. */
export function firstDate(s, id) {
  away(s); const m = of(s, id), no = noDate(s, m); if (no) fail(no); const cost = dateCost(s); need(s, cost); const ok = rand(s) < yesOdds(s, m); s.clean = r2(s.clean - cost); spend(s, HOURS); s.social = s.day; note(s, `First date with ${m.name}.`, -cost, 'home'); learn(s, 'charm', .15);
  if (!ok) { s.dates.list = s.dates.list.filter((q) => q !== m); feel(s, -4); return { ok, m, text: ['They spent an hour on their last relationship, and a minute on you.', 'They went to take a call. The call is still going.', 'You both reached for the bill, slowly.'][s.day % 3] }; }
  s.dates.list = []; s.meet = { sex: m.sex, look: m.look, where: 'app', name: m.name, line: '' }; answerMeet(s, true); return { ok, m, text: ['The staff put the chairs up around you, and neither of you moved.', 'You missed the last bus on purpose. So did they.', 'You laughed so hard a stranger asked to swap tables.'][s.day % 3] };
}
