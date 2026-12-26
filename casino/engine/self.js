// Who you are: background, traits, four skills and a life goal. Data and pure helpers. No DOM.
import { hillMods } from './capital.js';
import { careerMods } from './career.js';
import * as C from './config.js';
import { r2, note, need, away, fail, feel, netWorth } from './life.js';
import { seasonMods } from './saga.js';
import { forkMods } from './fork.js';

// `mod` multiplies: wage, crime, bust, biz, rent, bills, price, stress, drift (daily mood loss), fade (how fast love cools), meet, box, fans, trust, rake, raid.
// `add`: hours an evening, heist (readiness), luck (every skill check).
const a = (name, line, up, down, skill, mod, add = {}) => ({ name, line, up, down, skill, mod, add });
export const ARCH = {
  hustler: a('Street hustler', 'You could sell umbrellas in the rain, twice.', '+15% crime pay, 10% fewer busts', '-6% wages', { nerve: 4, charm: 3, brains: 2, hands: 2 }, { crime: 1.15, bust: .9, wage: .94 }),
  grinder: a('Grinder', 'First in, last out, and never once thanked.', '+15% wages, mood lasts longer', '-20% followers', { hands: 4, brains: 3, nerve: 2, charm: 2 }, { wage: 1.15, drift: .85, fans: .8 }),
  charmer: a('Charmer', 'People tell you things. They never know why.', 'Trust and love come easier', '-10% crime pay', { charm: 5, brains: 2, nerve: 2, hands: 2 }, { trust: 1.4, meet: 1.5, fade: .75, crime: .9 }),
  brain: a('Schemer', 'You read the small print for fun.', '+10% company profit, better heists', '-20% boxing gains', { brains: 5, charm: 2, nerve: 2, hands: 2 }, { biz: 1.1, box: .8 }, { heist: .06 }),
  fighter: a('Fighter', 'You were losing teeth before you could spell.', '+30% boxing gains, less stress', '-8% company profit', { nerve: 4, hands: 4, charm: 2, brains: 1 }, { box: 1.3, stress: .8, raid: 1.2, biz: .92 }),
  gambler: a('Gambler', 'You have never met an odd you did not like.', 'Double rakeback, luckier choices', 'Mood drops faster', { nerve: 4, brains: 3, charm: 3, hands: 1 }, { rake: 2, drift: 1.15 }, { luck: .08 }),
};
const t = (name, up, down, mod, add = {}) => ({ name, up, down, mod, add });
export const TRAITS = {
  nightowl: t('Night owl', 'An extra hour every evening', '-8% wages', { wage: .92 }, { hours: 1 }),
  cold: t('Cold-blooded', '40% less stress', 'Love fades faster', { stress: .6, fade: 1.3 }),
  tongue: t('Silver tongue', '+35% trust from people', '-15% boxing gains', { trust: 1.35, box: .85 }),
  tight: t('Tight-fisted', '-20% bills', '-20% trust from people', { bills: .8, trust: .8 }),
  flash: t('Flashy', '+30% followers, 10% off status buys', '+15% bills', { fans: 1.3, price: .9, bills: 1.15 }),
  careful: t('Paranoid', '25% fewer busts', 'Mood drops faster', { bust: .75, drift: 1.2 }),
  hothead: t('Hothead', '+25% in raids and turf wars, +15% boxing', '-20% trust from people', { raid: 1.25, box: 1.15, trust: .8 }),
  homebody: t('Homebody', 'Mood lasts 25% longer', 'Meets people 30% less', { drift: .75, meet: .7 }),
  driven: t('Workaholic', '+12% wages, promotions come sooner', 'Love fades faster', { wage: 1.12, career: 1.5, fade: 1.3 }),
  lucky: t('Lucky', 'Every gamble in life goes better', '+20% stress', { stress: 1.2 }, { luck: .1, heist: .04 }),
  chemist: t('Green fingers', '+15% crime pay', '-6% company profit', { crime: 1.15, biz: .94 }),
  landlord: t('Eye for property', '+20% rent', '-10% followers', { rent: 1.2, fans: .9 }),
  numbers: t('Head for numbers', '+8% company profit', '-10% crime pay', { biz: 1.08, crime: .9 }),
  soft: t('Soft heart', '+30% trust, and love fades slower', '15% more busts', { trust: 1.3, fade: .8, bust: 1.15 }),
};
const each = (s) => [ARCH[s.arch], ...(s.traits || []).map((k) => TRAITS[k]), careerMods(s), seasonMods(s), hillMods(s), forkMods(s)].filter(Boolean);
export const mod = (s, k) => each(s).reduce((x, q) => x * (q.mod[k] ?? 1), 1);
export const add = (s, k) => each(s).reduce((x, q) => x + (q.add[k] || 0), 0);
/** Sets the background and traits, and the skills that come with the background. */
export function become(s, arch, traits) {
  const q = ARCH[arch] || fail('Pick a background.'), list = [...new Set(traits)].filter((k) => TRAITS[k]); if (list.length !== 2) fail('Pick two traits.');
  const had = s.skill; s.arch = arch; s.traits = list; s.skill = { ...q.skill }; if (had) for (const k in had) s.skill[k] = Math.max(s.skill[k], had[k]);
}

export const SKILLS = { charm: ['Charm', 'Talking people round'], brains: ['Brains', 'Spotting the catch'], nerve: ['Nerve', 'Keeping still when it counts'], hands: ['Hands', 'Doing it right the first time'] };
export const newSkill = () => ({ charm: 2, brains: 2, nerve: 2, hands: 2 });
/** Practice: the better you are, the less each go teaches. */
export const learn = (s, k, x) => { s.skill[k] = r2(Math.min(10, s.skill[k] + x * (1 - s.skill[k] / 12))); };
/** The chance of pulling something off. `hard` is the skill at which it is a coin flip. */
export const odds = (s, k, hard, trust = 50) => Math.max(.05, Math.min(.95, .5 + (s.skill[k] - hard) * .09 + (trust - 50) * .004 + add(s, 'luck')));

// ---- a life goal. `at` reads progress from 0 to 1; `steps` are paid for one at a time.
export const AIMS = {
  brother: { name: 'Get your brother out', line: 'He has done four years for something you both did.', steps: [['Hire a real appeal lawyer', 5000], ['Pay for the witness to be found', 20000], ['The hearing', 75000]], done: 'He walked out of the side gate with a paper bag and your old jacket on.' },
  block: { name: 'Own the block', line: 'Your mother paid rent on this street for thirty years.', at: (s) => s.props.length / 6, goal: 'Own six rentals', done: 'Six front doors, six sets of keys. You put her name on the first one.' },
  belt: { name: 'Wear the belt', line: 'Your father was a contender. Once.', at: (s) => (s.box.belt ? 1 : s.box.tier / 7), goal: 'Become world champion', done: 'You took it to the cemetery and let him hold it a while.' },
  home: { name: 'A family of your own', line: 'You grew up in four different houses, and none of them was home.', at: (s) => (s.partner?.married ? .5 : s.partner ? .2 : 0) + (s.kid ? .5 : 0), goal: 'Be married, with a child', done: 'Shoes by the door that are not yours. You left the light on.' },
  legit: { name: 'A clean million', line: 'You promised someone you would do it the right way.', at: (s) => (s.record ? 0 : Math.min(1, netWorth(s) / 1e6)), goal: 'Be worth $1 million with no criminal record', done: 'A million dollars, and nobody can say a word about any of it.' },
  city: { name: 'Run the city', line: 'They laughed you out of a room once. You remember every face.', at: (s) => s.turf.own.length / 5, goal: 'Hold all five districts', done: 'You went back to that room. You own it now.' },
};
export const aimAt = (s) => { const x = AIMS[s.aim]; return !x ? 0 : Math.min(1, x.steps ? (s.aimed || 0) / x.steps.length : x.at(s)); };
export function setAim(s, k) { if (!AIMS[k] || s.aims.includes(k)) fail('Pick a goal.'); s.aim = k; s.aimed = 0; note(s, `What this life is for: ${AIMS[k].name.toLowerCase()}.`, 0, 'good'); }
export function aimStep(s) {
  away(s); const x = AIMS[s.aim]?.steps?.[s.aimed || 0] || fail('Nothing to pay for.'); need(s, x[1]); s.clean = r2(s.clean - x[1]); s.aimed = (s.aimed || 0) + 1; note(s, `${x[0]}.`, -x[1], 'home');
}
export const aimDone = (s) => !!s.aim && aimAt(s) >= 1;
/** Reached: a lift that lasts, a third (or fourth) trait, and room for a new goal. */
export function claimAim(s, trait) {
  if (!aimDone(s)) fail('Not yet.'); const x = AIMS[s.aim]; if (trait) { if (!TRAITS[trait] || s.traits.includes(trait)) fail('Pick a new trait.'); s.traits.push(trait); }
  s.aims.push(s.aim); s.aim = null; s.aimed = 0; feel(s, 40); s.stress = 0; note(s, `${x.name}: done.`, 0, 'good'); return x;
}
/** Mood lost each night. Every goal reached takes some of it away for good. */
export const drift = (s) => Math.max(1, C.MOOD.drift * mod(s, 'drift') - (s.aims?.length || 0));
