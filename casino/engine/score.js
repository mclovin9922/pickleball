// One-off crimes for a free evening, contract killing, police heat, and the lieutenants who run your rackets. No DOM.
import { r2, rand, note, away, need, fail, feel, usd, week, tasks, hoursLeft, spend } from './life.js';
import { caught } from './fate.js';
import { mod, learn } from './self.js';
import { RACKETS, points, running, weeklyOf } from './racket.js';
import { openContracts } from './saga.js';

const c = (name, line, take, years, risk, heat, needs, game, o = {}) => ({ name, line, take, years, risk, heat, needs, game, ...o });
/** `needs` is [skill, level]. `feeds` lists rackets that pay you more for the goods. `clean` money needs no washing. */
export const SCORES = {
  lift: c('Shoplifting', 'Big coat, slow afternoon.', 140, 1, .03, 3, null, ['grab', 'keys']),
  car: c('Steal a car', 'Ninety seconds, if the alarm is old.', 900, 2, .05, 7, ['hands', 1.5], ['drive', 'getaway'], { feeds: ['chop'], lift: 2, why: 'Pays double with a chop shop.' }),
  burgle: c('Burglary', 'They are in Portugal until the ninth.', 3200, 4, .06, 9, ['nerve', 2.5], ['code', 'locks'], { feeds: ['fakes'], lift: 1.4, why: 'Pays 40% more with a fake luxury racket to sell through.' }),
  fraud: c('Identity fraud', 'You are, on paper, eleven different people.', 7500, 5, .05, 5, ['brains', 3], ['sort', 'files'], { clean: true, why: 'Lands clean, so it needs no washing.' }),
  hijack: c('Hijack a truck', 'Televisions. Always televisions.', 24000, 8, .07, 13, ['nerve', 4], ['timing', 'brake'], { feeds: ['docks', 'fakes'], lift: 1.5, why: 'Pays 50% more with the docks or fake luxury.' }),
  mail: c('Blackmail', 'He is a councilman. These are photographs.', 60000, 6, .06, 6, ['charm', 4.5], ['simon', 'safe'], { clean: true, why: 'Lands clean, and barely draws heat.' }),
  arson: c('Arson', 'The owner wants the insurance, and will be at a wedding.', 160000, 12, .08, 18, ['hands', 5], ['pump', 'gas'], { clean: true, why: 'Lands clean, but draws a lot of heat.' }),
  run: c('Run the border', 'Two hundred miles, no headlights.', 420000, 15, .09, 16, ['nerve', 6], ['drive', 'getaway'], { feeds: ['planes', 'arms'], lift: 1.6, why: 'Pays 60% more with planes or an arms line.' }),
};
/** Contract killing. Nothing pays like it, and there is only one sentence. */
export const HITS = [['A bookie who kept the money', 75000, 4, .1], ['A union boss with a long memory', 350000, 5, .12], ['A witness in a hotel by the airport', 1800000, 6, .14], ['A man who owns three judges', 9000000, 7, .16]];
export const HIT = { heat: 35, rest: 14, fear: 28 };
export const target = (s) => HITS[Math.min(s.hits, HITS.length - 1)];
/** How closely you are watched: raises every risk below, and the weekly bust chance on everything you run. */
export const heatX = (s) => 1 + s.heat2 / 100;
const warm = (s, n) => { s.heat2 = Math.min(100, r2(s.heat2 + n * (s.cop ? .5 : 1))); };
export function cool(s) { s.heat2 = Math.max(0, r2(s.heat2 - (s.cop ? 5 : 3))); }
export const copCost = (s) => Math.max(400, Math.round(running(s).reduce((t, k) => t + weeklyOf(s, k), 0) * .06));
export function setCop(s, on) { away(s); s.cop = !!on; note(s, on ? 'A sergeant now looks the other way, for a weekly envelope.' : 'Stopped paying the sergeant.', 0, 'crime'); }

export const scorePay = (s, id) => { const x = SCORES[id]; return Math.round(x.take * mod(s, 'crime') * (x.feeds?.some((k) => s.rackets[k]) ? x.lift : 1)); };
export const scoreRisk = (s, id, play = .8) => Math.min(.7, SCORES[id].risk * heatX(s) * mod(s, 'bust') * (1.8 - play));
export const noScore = (s, id) => { const x = SCORES[id]; return s.office ? 'Not in this job.' : x.needs && s.skill[x.needs[0]] < x.needs[1] - 1e-9 ? `Needs ${x.needs[1]} ${x.needs[0][0].toUpperCase() + x.needs[0].slice(1)}. You have ${(Math.floor(s.skill[x.needs[0]] * 10) / 10).toFixed(1)}.` : s.scored === s.day ? 'One a night is plenty.' : tasks(s).length ? 'After today’s work.' : s.evening || hoursLeft(s) < 1 ? 'Too late tonight.' : ''; };
/** Settles a score. Returns { got, years } where years is set if you were caught. */
export function doScore(s, id, play) {
  away(s); const x = SCORES[id] || fail('No such job.'), no = noScore(s, id); if (no) fail(no); const risk = scoreRisk(s, id, play), full = scorePay(s, id);
  spend(s, 1); s.scored = s.day; warm(s, x.heat); learn(s, x.needs?.[0] || 'nerve', .25); learn(s, 'nerve', .1);
  if (rand(s) < risk) { const fine = Math.round(x.take * .1); s.court += fine; note(s, `${x.name}: caught in the act.`, 0, 'bad'); caught(s, x.name, x.years); return { got: 0, years: x.years, fine }; }
  const got = play < .3 ? 0 : r2(full * (.4 + .6 * play)); if (!got) { feel(s, -4); note(s, `${x.name}: it fell apart, and you ran.`, 0, 'crime'); return { got }; }
  if (s.saga) s.saga.scores++; if (x.clean) s.clean = r2(s.clean + got); else s.dirty.loose = r2(s.dirty.loose + got); note(s, `${x.name}: done.`, got, x.clean ? 'good' : 'dirty'); return { got, clean: !!x.clean };
}
export const noHit = (s) => { const [, , nerve] = target(s); return s.office ? 'Not in this job.' : s.saga ? (openContracts(s) ? 'Your contracts are on the chapter page.' : 'Nobody trusts you with that yet.') : s.skill.nerve < nerve - 1e-9 ? `Needs ${nerve} Nerve. You have ${(Math.floor(s.skill.nerve * 10) / 10).toFixed(1)}.` : s.day < s.hitDay ? `Nobody calls for another ${s.hitDay - s.day} day${s.hitDay - s.day > 1 ? 's' : ''}.` : tasks(s).length ? 'After today’s work.' : s.evening || hoursLeft(s) < 2 ? 'It needs two hours of the evening.' : ''; };
export const hitRisk = (s, play = .8) => Math.min(.8, target(s)[3] * heatX(s) * mod(s, 'bust') * (1.8 - play));
export function doHit(s, play) {
  away(s); const no = noHit(s); if (no) fail(no); const [name, pay] = target(s), risk = hitRisk(s, play); spend(s, 2); s.hitDay = s.day + HIT.rest; warm(s, HIT.heat); learn(s, 'nerve', .5);
  if (rand(s) < risk) { note(s, 'The contract went wrong, and there were cameras.', 0, 'bad'); caught(s, 'Murder', 'life'); return { got: 0, life: true }; }
  if (play < .4) { feel(s, -10); note(s, 'You could not get close. The money went to someone else.', 0, 'crime'); return { got: 0 }; }
  s.hits++; s.fear = s.day + HIT.fear; feel(s, -12); s.dirty.loose = r2(s.dirty.loose + pay); note(s, `The contract is closed: ${name[0].toLowerCase() + name.slice(1)}.`, pay, 'dirty'); return { got: pay };
}

// ---- lieutenants: each one runs a racket for you
const NAMES = ['Dutch', 'Marisol', 'Two-Tone', 'Bishop', 'Gia', 'Lefty', 'Ondine', 'Knuckles', 'Priest', 'Valentina', 'Smokes', 'Iver'];
export const manRoom = (s) => Math.min(6, 1 + Math.floor(points(s) / 4));
export const hireCost = (n) => 2500 * n * n;
/** Two people looking for work this week. */
export const lookers = (s) => [0, 1].map((i) => { const n = week(s) * 5 + i * 7; return { name: NAMES[n % NAMES.length], face: n % 40, skill: Math.min(3, 1 + (week(s) * 3 + i * 2) % 4 % 3) }; }).filter((x) => !s.men.some((m) => m.name === x.name));
export function hire(s, name) { away(s); const x = lookers(s).find((m) => m.name === name) || fail('Not looking for work any more.'); if (s.men.length >= manRoom(s)) fail(`You can lead ${manRoom(s)} at this size.`); need(s, hireCost(x.skill)); s.clean = r2(s.clean - hireCost(x.skill)); s.men.push({ ...x, loyal: 60, post: null }); note(s, `${x.name} works for you now.`, -hireCost(x.skill), 'crime'); }
export const manOf = (s, id) => s.men.find((m) => m.post === id);
export function assign(s, name, id) { const m = s.men.find((x) => x.name === name) || fail('Not one of yours.'); if (id && !s.rackets[id]) fail('That is not running.'); const was = manOf(s, id); if (was) was.post = null; m.post = id || null; }
export const wage = (s, m) => Math.round(250 * m.skill + (m.post && s.rackets[m.post] ? weeklyOf(s, m.post) * .05 * m.skill : 0));
export const manTake = (s, id) => 1 + .15 * (manOf(s, id)?.skill || 0), manRisk = (s, id) => 1 - .15 * (manOf(s, id)?.skill || 0);
export const bonusCost = (s, m) => wage(s, m) * 2;
export function bonus(s, name) { away(s); const m = s.men.find((x) => x.name === name) || fail('Not one of yours.'), cost = bonusCost(s, m); if (m.treated === week(s)) fail('Once a week is enough.'); if (cash(s) < cost) fail(`That needs ${usd(cost)}, dirty or clean.`); spendCash(s, cost); m.treated = week(s); m.loyal = Math.min(100, m.loyal + 25); note(s, `A little extra for ${name}.`, -cost, 'crime'); }
export function dismiss(s, name) { s.men = s.men.filter((m) => m.name !== name); note(s, `${name} is out.`, 0, 'crime'); }
export const cash = (s) => r2(s.dirty.loose + s.dirty.drug + s.dirty.gun + s.clean);
/** Pays from the dirty pile first. */
export function spendCash(s, x) { for (const k of ['loose', 'drug', 'gun']) { const y = Math.min(x, s.dirty[k]); s.dirty[k] = r2(s.dirty[k] - y); x = r2(x - y); } s.clean = r2(s.clean - x); }
/** Wages, envelopes, and what happens to people who feel forgotten. */
export function crewMonday(s) {
  if (s.cop) { const x = copCost(s); if (cash(s) >= x) { spendCash(s, x); note(s, 'The sergeant’s envelope.', -x, 'crime'); } else { s.cop = false; note(s, 'You could not fill the sergeant’s envelope. The deal is off.', 0, 'bad'); } }
  for (const m of [...s.men]) {
    const x = wage(s, m), paid = cash(s) >= x; if (paid) spendCash(s, x); m.loyal = Math.max(0, m.loyal - (paid ? 4 : 25)); if (m.post && !s.rackets[m.post]) m.post = null;
    if (m.loyal < 25 && rand(s) < .25) { const took = Math.min(s.dirty.loose, m.post ? weeklyOf(s, m.post) : 0); s.dirty.loose = r2(s.dirty.loose - took); s.men = s.men.filter((q) => q !== m); note(s, `${m.name} stopped answering${took ? ', and took this week’s money along' : ''}.`, -took, 'bad'); }
  }
  if (s.men.length) note(s, 'Wages for your lieutenants.', -s.men.reduce((t, m) => t + wage(s, m), 0), 'crime');
}
export { RACKETS };
