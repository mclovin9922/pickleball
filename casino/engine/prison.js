// Prison: a sentence served a season at a time, legal work, hustles, allies, infamy, the leader, and the riot. No DOM.
import { settlePot, r2, rand, note, need, fail, feel, usd, week } from './life.js';
import { learn, odds } from './self.js';
import { rating } from './box.js';
import { part } from './family.js';
import { tell } from './fate.js';
import { empireMonday } from './empire.js';
import { rentMonday } from './estate.js';
import { marketMonday } from './market.js';
import { kinMonday } from './kin.js';
import { eraMonday } from './era.js';
import { lose } from './career.js';
import { manOf, weeklyTake } from './racket.js';
import { newsFromHome } from './saga.js';

export const SEASONS = 4, ACTS = 2;
const w = (name, line, good, pay, game) => ({ name, line, good, pay, game });
/** Honest work. The better you behave, the better the job. */
export const WORK = {
  laundry: w('Laundry', 'Four hundred sheets and one working fan.', 0, 500, ['juggle', 'wash']),
  kitchen: w('Kitchen', 'Everyone is polite to the cook.', 35, 1300, ['grab', 'plates']),
  library: w('Library', 'Quiet, warm, and full of law books.', 55, 2600, ['sort', 'files']),
  shop: w('Workshop', 'Licence plates, benches, and real tools, counted twice.', 72, 5000, ['hold', 'weld']),
  clerk: w('Warden’s clerk', 'You type the letters. You read them too.', 88, 9500, ['code', 'docket']),
};
const h = (name, line, fame, pay, gain, watch, game) => ({ name, line, fame, pay, gain, watch, game });
/** The other kind. Pays dirty, builds your name, and the guards notice. */
export const HUSTLE = {
  cigs: h('Cigarettes', 'Money, but you can smoke it.', 0, 900, 3, 9, ['match', 'stuff']),
  ink: h('Tattoos', 'A guitar string, a motor, and a steady hand.', 10, 1800, 4, 10, ['trace', 'ink']),
  shiv: h('Shivs', 'Toothbrushes have never been so popular.', 22, 3000, 5, 15, ['hold', 'cut']),
  deal: h('Dealing', 'It comes in with the laundry. Do not ask how.', 36, 5500, 6, 18, ['belt', 'product']),
  book: h('The yard book', 'They bet on fights, on football, on the weather.', 52, 9000, 5, 12, ['change', 'chips']),
  protect: h('Protection', 'It is a dangerous place. For everyone else.', 68, 14000, 7, 17, ['lamps', 'board']),
};
export const FOES = [['Weasel Tate', 14], ['Mops', 24], ['Big Lyle', 36], ['The Twins', 48], ['Ironhead Voss', 60]];
export const BOSS = ['Deacon Pryce', 78];
export const PLAN = { shivs: 5, allies: 5, keys: 25000 };
export const RIOT = [['defend', 'riot'], ['code', 'locks'], ['drive', 'getaway']];
const clamp = (x) => Math.max(0, Math.min(100, r2(x)));
export const LINES = { hole: 2, bribe: 1500, appeal: 6000, gate: 1500 };

/** Locks the door: work, plans and everything illegal outside stop, except rackets with a lieutenant on them. */
export function jail(s, charge, years, rat) {
  const life = !Number.isFinite(years), left = life ? null : Math.max(1, Math.ceil(years * SEASONS));
  if (s.roll && !s.quit) lose(s);
  Object.assign(s, { where: null, ops: { drug: null, gun: null }, stash: { drug: 0, gun: 0 }, heat: { drug: 0, gun: 0 }, heist: null, jailed: [], raid: null, event: null, tale: null, spot: null, offer: null, matter: null, meet: null, evening: false, hours: 0, did: [], done: {}, cop: false });
  s.box.card = null; if (s.pol?.run) s.pol.run = null; s.career.offer = 0;
  for (const id of Object.keys(s.rackets)) if (!manOf(s, id)) delete s.rackets[id];
  s.times++; s.jail = { crime: charge.name, life, total: left, left, turn: 1, acts: ACTS, good: 50, infamy: rat ? 0 : Math.min(25, Math.round(life ? 18 : years)), watch: 0, allies: 0, shivs: 0, foe: 0, hole: 0, keys: false, leader: false, rat: !!rat, earned: 0, appealed: -9 };
  note(s, life ? `Life, for ${charge.name.toLowerCase()}. The gate closed behind you.` : `${span(left)} for ${charge.name.toLowerCase()}. The gate closed behind you.`, 0, 'bad');
}
/** Seasons as words: "6 years, 9 months". */
export const span = (n) => { const y = Math.floor(n / 4), m = (n % 4) * 3; return [y && `${y} year${y > 1 ? 's' : ''}`, m && `${m} months`].filter(Boolean).join(', ') || 'Days'; };
const inside = (s) => { if (s.over) fail('This life is over.'); return s.jail || fail('You are a free person.'); };
const act = (s) => { const j = inside(s); if (j.hole) fail('You are in the hole.'); if (j.acts < 1) fail('That was the day. Lights out.'); j.acts--; return j; };
/** Work and hustles pay a little more each time you go up. Leaders take a cut of everything. */
export const hustlePay = (s, id) => Math.round(HUSTLE[id].pay * (s.jail.leader ? 2 : 1));
export function doWork(s, id, play) { const x = WORK[id] || fail('No such job.'); if (inside(s).good < x.good) fail(`Needs ${x.good} good behaviour.`); const j = act(s), pay = r2(x.pay * (.5 + .5 * play)); s.clean = r2(s.clean + pay); j.earned = r2(j.earned + pay); j.good = clamp(j.good + 3 + 5 * play); j.watch = clamp(j.watch - 4); learn(s, 'hands', .08); note(s, `${x.name}: a season’s wages.`, pay, 'good'); return pay; }
export function doHustle(s, id, play) { const x = HUSTLE[id] || fail('No such hustle.'); if (inside(s).infamy < x.fame) fail(`Needs ${x.fame} infamy.`); const j = act(s), pay = r2(hustlePay(s, id) * (.4 + .6 * play)); s.dirty.loose = r2(s.dirty.loose + pay); j.earned = r2(j.earned + pay); j.infamy = clamp(j.infamy + x.gain * (.5 + .5 * play)); j.watch = clamp(j.watch + x.watch * (1.5 - play)); j.good = clamp(j.good - 4); if (id === 'shiv') j.shivs += play > .85 ? 2 : 1; learn(s, 'nerve', .1); note(s, `${x.name}: business is good.`, pay, 'dirty'); return pay; }
/** What your people run without you: one hustle for each ally, the ones you have opened, at half pay. */
export const running = (s) => Object.keys(HUSTLE).filter((k) => s.jail.infamy >= HUSTLE[k].fame).slice(-s.jail.allies || 99).slice(0, s.jail.allies);
export function lift(s) { const j = act(s); s.box.power = Math.min(100, r2(s.box.power + 1.2)); s.box.guard = Math.min(100, r2(s.box.guard + 1.2)); s.box.speed = Math.min(100, r2(s.box.speed + 1.2)); j.infamy = clamp(j.infamy + 1); feel(s, 6); note(s, 'A season under the bar. You are harder to move.', 0, 'home'); }
export const allyOdds = (s) => Math.min(.95, odds(s, 'charm', 1 + s.jail.allies * .8) + s.jail.infamy / 250 - (s.jail.rat ? .2 : 0));
export function befriend(s) { const j = act(s); if (j.allies >= 8) { j.acts++; fail('Everyone who matters is yours.'); } const ok = rand(s) < allyOdds(s); learn(s, 'charm', .15); if (ok) { j.allies++; j.infamy = clamp(j.infamy + 3); if (j.allies > 2) j.rat = false; } note(s, ok ? 'Someone new sits at your table.' : 'They heard you out, and moved tables.', 0, ok ? 'good' : 'crime'); return ok; }
export function behave(s) { const j = act(s); j.watch = clamp(j.watch - 25); j.good = clamp(j.good + 7); feel(s, 3); note(s, 'Kept your head down for a season.', 0, 'home'); }
export const bribeCost = (s) => LINES.bribe * (1 + Math.floor(s.jail.infamy / 20));
const purse = (s) => r2(s.dirty.loose + s.dirty.drug + s.dirty.gun + s.clean);
const spend = (s, x) => { if (purse(s) < x) fail(`That needs ${usd(x)}, dirty or clean.`); for (const k of ['loose', 'drug', 'gun']) { const y = Math.min(x, s.dirty[k]); s.dirty[k] = r2(s.dirty[k] - y); x = r2(x - y); } s.clean = r2(s.clean - x); };
export function bribe(s) { const j = inside(s), c = bribeCost(s); if (!j.watch) fail('Nobody is watching you.'); spend(s, c); j.watch = clamp(j.watch - 40); note(s, 'A guard found something in his locker.', -c, 'crime'); }
export function visit(s) { if (!s.partner) fail('Nobody is coming.'); act(s); s.partner.bond = Math.min(100, s.partner.bond + 28); feel(s, 14); note(s, `${s.partner.name} came. An hour, through glass.`, 0, 'good'); }
export function appeal(s) { const j = inside(s); if (j.life) fail('There is nothing to appeal.'); if (j.turn - j.appealed < 6) fail('The last one is still being laughed at.'); need(s, LINES.appeal); s.clean = r2(s.clean - LINES.appeal); j.appealed = j.turn; const ok = rand(s) < .25 + j.good / 400; if (ok) j.left = Math.max(1, Math.ceil(j.left * .7)); note(s, ok ? 'The appeal went your way. Almost a third off.' : 'Appeal denied.', -LINES.appeal, ok ? 'good' : 'bad'); return ok; }

// ---- the ladder, the leader, and the way out
export const foeOf = (s) => (s.jail.foe < FOES.length ? FOES[s.jail.foe] : null);
/** Your side in a fight: boxing skill, and whoever stands behind you. */
export const strength = (s) => Math.round(rating(s) + s.jail.allies * 4 + 6);
export function settleBrawl(s, play) {
  const f = foeOf(s) || fail('Nobody is left who would dare.'), j = act(s), won = play >= .5; j.good = clamp(j.good - 8);
  if (won) { j.foe++; j.infamy = clamp(j.infamy + 9); j.watch = clamp(j.watch + 10); feel(s, 8); note(s, `Beat ${f[0]} in the yard. People moved out of your way at dinner.`, 0, 'good'); } else { j.infamy = clamp(j.infamy - 4); j.hole = 1; feel(s, -10); note(s, `${f[0]} put you down. You woke up in the infirmary.`, 0, 'bad'); }
  return won;
}
export const canLead = (s) => !s.jail.leader && s.jail.infamy >= 100;
export function settleBoss(s, play) {
  if (!canLead(s)) fail('You are not known well enough.'); const j = act(s), won = play >= .5;
  if (won) { j.leader = true; feel(s, 30); note(s, `${BOSS[0]} is finished. The whole block is yours.`, 0, 'good'); } else { j.infamy = 80; j.hole = 1; feel(s, -15); note(s, `${BOSS[0]} is still standing. You are not.`, 0, 'bad'); } return won;
}
export function buyKeys(s) { const j = inside(s); if (!j.leader) fail('Only the leader gets that conversation.'); if (j.keys) fail('You have them.'); spend(s, PLAN.keys); j.keys = true; note(s, 'A set of keys, pressed into soap.', -PLAN.keys, 'crime'); }
export const riotReady = (s) => s.jail.leader && s.jail.shivs >= PLAN.shivs && s.jail.allies >= PLAN.allies && s.jail.keys;
export function riot(s, play) {
  if (!riotReady(s)) fail('Not ready.'); const j = act(s);
  if (play >= .5) { const n = j.turn; s.jail = null; s.fugitive = true; s.heat2 = 80; s.record++; s.escapes++; s.mood = Math.max(s.mood, 70); s.stress = Math.max(0, s.stress - 30); note(s, 'The block burned, the gate stood open, and you walked out of it.', 0, 'good'); return { free: true, turns: n }; }
  j.shivs = 0; j.keys = false; j.allies = Math.max(0, j.allies - 2); j.hole = LINES.hole; j.good = 0; j.infamy = 90; if (!j.life) { j.left += 20; j.total += 20; } feel(s, -20); note(s, `The riot was put down before the gate.${j.life ? '' : ' Five more years.'}`, 0, 'bad'); return { free: false };
}

// ---- time
/** One season inside is one week outside, or in chapters the whole season, with news from home. Whoever minds your affairs keeps half of what they make. */
function outside(s) {
  settlePot(s); s.day += 7; s.paidWeek = week(s); if (s.shark) s.shark.due += 7; s.hitDay = 0; const had = s.clean, quiet = s.quiet; s.quiet = true;
  eraMonday(s); if (!s.over) { empireMonday(s); rentMonday(s); marketMonday(s); kinMonday(s); } s.quiet = quiet; s.offer = null; s.bizq = null;
  const made = r2(s.clean - had); if (made > 0) s.clean = r2(had + made / 2); if (Math.abs(made) >= 1) note(s, made > 0 ? 'Your affairs outside, after the person minding them took half.' : 'Costs outside.', made > 0 ? r2(made / 2) : made, made > 0 ? 'good' : 'bad');
  const take = weeklyTake(s); if (take) { s.dirty.loose = r2(s.dirty.loose + take / 2); note(s, 'Your lieutenants sent your half.', take / 2, 'dirty'); }
  if (s.partner) { s.partner.bond = Math.max(0, s.partner.bond - (s.partner.married ? 6 : 10)); if (!s.partner.bond) { const p = s.partner, r = part(s, 'It is hard to love someone through glass'); tell(s, { kind: p.married ? 'divorce' : 'breakup', name: p.name, ...r }); } }
}
/** Lights out: searches, your people's takings, and one season closer. Returns what happened. */
export function lightsOut(s) {
  const j = inside(s), out = { found: false, free: false }; outside(s); if (s.saga && !s.over) { outside(s); s.saga.gone += 2; newsFromHome(s); } if (s.over) return out;
  for (const k of running(s)) { const x = r2(hustlePay(s, k) / 2); s.dirty.loose = r2(s.dirty.loose + x); j.earned = r2(j.earned + x); j.infamy = clamp(j.infamy + 1); j.watch = clamp(j.watch + 3); }
  if (running(s).length) note(s, 'Your people inside kept things moving.', running(s).reduce((t, k) => t + hustlePay(s, k) / 2, 0), 'dirty');
  if (!j.hole && rand(s) < j.watch / (j.leader ? 500 : 250)) { out.found = true; j.hole = 1; j.watch = clamp(j.watch - 40); j.good = clamp(j.good - 20); j.infamy = clamp(j.infamy + 3); j.shivs = Math.max(0, j.shivs - 2); if (!j.life) { j.left += 2; j.total += 2; } feel(s, -8); note(s, `Guards tore the cell apart. The hole${j.life ? '' : ', and six more months'}.`, 0, 'bad'); }
  else if (j.hole) j.hole--;
  j.turn++; j.acts = ACTS; j.watch = clamp(j.watch - 6); s.mood = Math.max(12, s.mood - 3); s.stress = Math.max(0, s.stress - 3);
  if (!j.life) { j.left = r2(j.left - 1 - Math.max(0, j.good - 40) / 100); if (j.left <= 0) { release(s); out.free = true; } }
  return out;
}
/** Good behaviour takes up to 60% more off for every season served. */
export const seasonsLeft = (s) => (s.jail.life ? Infinity : Math.ceil(s.jail.left / (1 + Math.max(0, s.jail.good - 40) / 100)));
/** A year with your head down. Stops early if you are let out. */
export function quietYear(s) { for (let i = 0; i < 4 && s.jail && !s.over; i++) { while (s.jail.acts && !s.jail.hole) behave(s); lightsOut(s); } return !s.jail; }
function release(s) { s.jail = null; s.mood = Math.max(s.mood, 60); s.stress = Math.max(0, s.stress - 20); s.heat2 = 0; s.social = s.day; s.paidWeek = week(s); s.career.hunted = 0; s.clean = r2(s.clean + LINES.gate); note(s, 'Released. They gave you back your watch, and gate money.', LINES.gate, 'good'); }
/** Growing old in there, so that a child can carry on. */
export function growOld(s) { if (!inside(s).life) fail('You will get out.'); s.over = 'cell'; note(s, 'You grew old in there.', 0, 'bad'); }
