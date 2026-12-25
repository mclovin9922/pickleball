// Boxing: one drill a night, one contract every Saturday, and the climb from a back room to the world title. No DOM.
import { until } from './clock.js';
import * as C from './config.js';
import { r2, rand, note, away, need, fail, feel, usd, weekday, hoursLeft, spend } from './life.js';
import { level, rise } from './empire.js';
import { follow } from './page.js';
import { caught } from './fate.js';
import { defence } from './turf.js';
import { mod } from './self.js';
import { purseMod } from './saga.js';

const X = C.BOX;
export const newBox = () => ({ speed: X.start, power: X.start, guard: X.start, joined: false, last: 0, tier: 0, up: 0, belt: false, def: 0, w: 0, l: 0, ko: 0, hurt: 0, ban: 0, card: null, trainer: false, hunt: null, burnt: 0 });
export const rating = (s) => (s.box.speed + s.box.power + s.box.guard) / 3;
export const tierOf = (s) => X.tiers[s.box.tier];
/** What the career adds to Motion. It falls with the belt, so it has to be kept. */
export const boxMotion = (s) => { const b = s.box; return !b?.joined ? 0 : b.belt ? X.champ.motion + Math.min(X.champ.max, b.def * X.champ.per) : X.tiers[b.tier].motion; };
export const styleOf = (c) => X.styles[c.face % X.styles.length];
/** Tonight's version of a drill. */
export const drillGame = (s, k) => X.drills[k].play[s.day % X.drills[k].play.length];
export const trained = (s) => s.box.last === s.day;
export const weakest = (s) => Object.keys(X.drills).sort((a, b) => s.box[a] - s.box[b])[0];
/** What a session of this quality (0 to 1) adds. It slows as you near the top. */
export const gain = (s, k, score) => r2(Math.min(100 - s.box[k], X.gain * mod(s, 'box') * (.3 + .7 * score) * (1 - s.box[k] / 110)));
function learn(s, k, score, rate = 1) { const g = r2(gain(s, k, score) * rate); s.box[k] = r2(s.box[k] + g); s.box.last = s.day; s.box.joined = true; return g; }
export function canDrill(s) { return !s.office && !trained(s) && !s.evening && hoursLeft(s) >= X.hours; }
/** Goes through the motions: no game, half of what a perfect session gives. */
export const autoTrain = (s) => { const k = weakest(s); return [k, drill(s, k, 1, X.auto)]; };
export function drill(s, k, score, rate = 1) {
  away(s); const d = X.drills[k] || fail('No such drill.');
  if (s.office) fail('Presidents do not spar.'); if (trained(s)) fail('One session a night. Let it heal.'); if (s.evening || hoursLeft(s) < X.hours) fail('Too late to train tonight.');
  const first = !s.box.joined, before = level(s); spend(s, X.hours); const g = learn(s, k, score, rate); s.stress = Math.max(0, s.stress - 3); feel(s, 3);
  note(s, first ? 'Wrapped your hands for the first time. There is a fight card every Saturday.' : `${d.name}: ${rate < 1 ? 'went through the motions' : score >= .8 ? 'sharp' : score >= .5 ? 'solid work' : 'heavy legs'}. +${g} ${k}.`, 0, 'home'); rise(s, before); return g;
}
export function hireTrainer(s) { away(s); if (s.box.trainer) fail('You already have one.'); if (s.office) fail('Not in this job.'); need(s, X.trainer.cost); s.clean = r2(s.clean - X.trainer.cost); s.box.trainer = s.box.joined = true; note(s, 'Hired a professional trainer. You train every night now, like it or not.', -X.trainer.cost, 'home'); }
/** Every night: the trainer works your weakest side, unless you already did a session yourself. */
export function trainerNight(s) { if (s.box.trainer && !s.office && !trained(s) && rating(s) < 100) learn(s, weakest(s), X.trainer.score); }

// ---- fight night
export const nextPurse = (s) => { const b = s.box; return Math.round((b.belt ? X.champ.purse * X.champ.grow ** b.def : tierOf(s).purse) * draw(s) * purseMod(s)); };
/** A following sells tickets: up to half as much again at a million followers. */
export const draw = (s) => 1 + Math.min(.5, Math.log10(1 + s.page.followers) / 12);
export const winOdds = (s, str = s.box.card?.str) => Math.max(.03, Math.min(.97, 1 / (1 + 10 ** ((str - rating(s)) / 18))));
export function fightDay(s) {
  const b = s.box; b.card = null; if (weekday(s) !== 5 || !b.joined || s.office || s.over || s.day < Math.max(b.hurt, b.ban || 0)) return;
  const t = tierOf(s), last = b.belt || b.up >= t.wins - 1, [lo, hi] = b.belt ? [X.champ.str, X.champ.str + 4] : t.str;
  const str = Math.min(98, Math.round(b.belt ? lo + b.def * X.champ.rise + rand(s) * 4 : last ? hi : lo + rand(s) * (hi - lo))), n = Math.floor(rand(s) * X.names.length);
  b.card = { name: X.names[n], face: Math.floor(rand(s) * 997), str, purse: nextPurse(s), last };
  if ((b.belt || b.tier >= X.fix.tier) && !b.hunt && s.day >= (b.burnt || 0) && rand(s) < X.fix.chance) b.card.fix = Math.round(b.card.purse * X.fix.pay);
}
export function decline(s) { const c = s.box.card || fail('No contract.'); if (c.cross) fail('You took the money. You have to fight.'); s.box.card = null; note(s, `Turned down ${c.name}. There is another card next Saturday.`); }
/** Takes the bribe and means to win. The cash is yours now; if you do win, they come for it. */
export function doubleCross(s) { away(s); const c = s.box.card, fix = c?.fix || fail('Nobody is offering.'); delete c.fix; c.cross = fix; s.dirty.loose = r2(s.dirty.loose + fix); note(s, 'Took the bag, and shook on it.', fix, 'dirty'); }
export const hunted = (s) => !!s.box.hunt && !s.office && s.day >= s.box.hunt.day;
/** Your side of the door: your own fists, and any guards from the compound. */
export const nerve = (s) => Math.round(X.cross.base + rating(s) / 2 + defence(s));
export const cashAll = (s) => r2(s.dirty.loose + s.dirty.drug + s.dirty.gun + s.clean);
function hand(s, amount) { let left = amount = r2(Math.min(amount, cashAll(s))); for (const [o, k] of [[s.dirty, 'loose'], [s.dirty, 'drug'], [s.dirty, 'gun'], [s, 'clean']]) { const x = Math.min(o[k], left); o[k] = r2(o[k] - x); left = r2(left - x); } return amount; }
export function payHunt(s) { const h = s.box.hunt || fail('Nobody is looking for you.'); if (cashAll(s) < h.amount) fail(`You don't have ${usd(h.amount)}.`); hand(s, h.amount); s.box.hunt = null; note(s, 'Gave the fixer his money back. He counted it twice.', -h.amount, 'dirty'); }
/** Holds the door with a score from 0 to 1. Losing costs half as much again as the bribe, and weeks out of the ring. */
export function settleHunt(s, score) {
  const h = s.box.hunt || fail('Nobody is looking for you.'), Q = X.cross, held = score >= Q.hold; s.box.hunt = null;
  if (held) { feel(s, 10); note(s, 'They came for the money and left without it.', 0, 'good'); return { held }; }
  const lost = hand(s, h.amount * Q.take); s.box.hurt = Math.max(s.box.hurt, s.day + Q.hurt); feel(s, -Q.mood); s.stress = Math.max(s.stress, Math.min(C.STRESS.caught.cap, s.stress + Q.stress));
  note(s, 'The fixer’s people got in. Broken ribs, and the money is gone.', -lost, 'bad'); return { held, lost };
}
export function refuseFix(s) { const c = s.box.card; if (!c?.fix) fail('Nobody is offering.'); delete c.fix; note(s, 'A man by the lockers offered you money to lose. You told him no.'); }
/** Loses tonight's fight on purpose, for dirty cash. The commission sometimes notices, and that goes on your record. */
export function throwFight(s) {
  away(s); const fix = s.box.card?.fix || fail('Nobody is offering.'), R = settleFight(s, .3); R.fix = fix; R.caught = rand(s) < X.fix.caught;
  s.dirty.loose = r2(s.dirty.loose + fix); note(s, 'A bag in your locker, for a fight you lost.', fix, 'dirty');
  if (R.caught) { R.fine = Math.round(fix * X.fix.fine); s.court = r2(s.court + R.fine); s.box.ban = s.day + 7 * X.fix.ban + 1; caught(s); note(s, `The commission watched the tape. ${X.fix.ban} weeks out, a ${usd(R.fine)} fine on Sunday's bills, and it goes on your record.`, 0, 'bad'); }
  return R;
}
/** Settles tonight's fight. `score` comes from the ring: under .1 you were knocked out, .5 and up you won, .9 and up by knockout. Leave it out to go on the odds. */
export function settleFight(s, score = null) {
  away(s); const b = s.box, c = b.card || fail('No contract.'), t = tierOf(s), was = boxMotion(s), before = level(s);
  if (score === null) { const won = rand(s) < winOdds(s), stop = rand(s); score = won ? (stop < .4 ? .95 : .7) : stop < .3 ? .05 : .3; }
  const win = score >= .5, ko = win ? score >= .9 : score < .1, pay = Math.round(c.purse * (win ? (ko ? 1.2 : 1) : .5)), R = { win, ko, pay, name: c.name, title: false, lost: false, up: null };
  const crowd = b.belt ? X.champ.fans : t.fans; R.fans = Math.round(crowd * (win ? (ko ? 1.5 : 1) : .3) + s.page.followers * (win ? .01 : .002));
  b.card = null; s.clean = r2(s.clean + pay); s.hours = C.EVENING_HOURS; s.evening = true; until(s, 1350);
  if (win) {
    b.w++; b.ko += ko; feel(s, 12); s.stress = Math.max(0, s.stress - 5); s.social = s.day;
    if (b.belt) b.def++; else if (++b.up >= t.wins) { b.up = 0; if (X.tiers[b.tier + 1]) { b.tier++; R.up = tierOf(s).name; } else { b.belt = R.title = true; b.def = 0; } }
  } else {
    b.l++; feel(s, ko ? -15 : -8); if (ko) { b.hurt = s.day + 8; s.stress = Math.min(90, Math.max(s.stress, s.stress + 8)); }
    if (b.belt) { b.belt = false; b.def = 0; b.up = 0; R.lost = true; } else b.up = Math.max(0, b.up - 1);
  }
  note(s, `${win ? 'Beat' : 'Lost to'} ${c.name} ${ko ? 'by knockout' : 'on points'}.${R.title ? ' Champion of the world.' : R.lost ? ' The belt is gone.' : R.up ? ` Next: ${R.up.toLowerCase()}.` : ''} ${R.fans.toLocaleString('en-US')} new followers.`, pay, win ? 'good' : 'bad');
  if (c.cross && win) { const Q = X.cross, [lo, hi] = Q.days; b.hunt = { day: s.day + lo + Math.floor(rand(s) * (hi - lo + 1)), amount: c.cross, str: Q.str[0] + Q.str[1] * (was >= X.champ.motion ? X.tiers.length : X.tiers.indexOf(t)) }; b.burnt = s.day + 7 * Q.quiet; R.crossed = c.cross; note(s, 'You won a fight you were paid to lose. He will want a word.', 0, 'bad'); }
  R.motion = boxMotion(s) - was; rise(s, before); follow(s, R.fans); return R;
}
export const purseText = (s) => usd(nextPurse(s));
