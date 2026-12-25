// The Capital, north of town: stamps, laws, courts, parties, and the people who own the building. No DOM.
import { r2, rand, note, away, need, fail, feel, usd, hoursLeft, spend, netWorth, week } from './life.js';
import { level } from './empire.js';
import { expungeCost } from './politics.js';
import { learn } from './self.js';
import { learnSecret } from './ops.js';
import { newBay, scaleOf, dark } from './harbour.js';
import { pass } from './clock.js';

export const newHill = () => ({ stamp: 0, law: null, voted: -1, galas: 0, donors: 0, foes: 0, club: false, retainer: 0, spoke: -1, word: -1 });
const H = (s) => (s.hill ||= newHill()), pay = (s, cost, text, kind = 'home') => { need(s, cost); s.clean = r2(s.clean - cost); note(s, text, -cost, kind); };

// ---- City Hall
/** What arrives in the south gets made legal in the north. */
export const DUTY = .08;
export const stampCost = (s) => (H(s).stamp ? 0 : Math.round((s.bay?.crates || 0) * DUTY));
export function stampGoods(s) { away(s); const b = s.bay ||= newBay(); if (b.crates < 1) fail('You have no goods to stamp.'); if (s.office) fail('Not in this job.'); const cost = stampCost(s), x = r2(b.crates - cost); if (H(s).stamp) H(s).stamp--; b.crates = 0; s.clean = r2(s.clean + x); note(s, 'Stamped, signed and sold. They were always teapots.', x, 'good'); return x; }
/** One local vote a week. You can lean on it. The winner is law for four weeks. */
export const LAWS = {
  trade: ['Cheaper trading licences', 'Your companies make 6% more', { biz: 1.06 }],
  rents: ['An end to the rent cap', 'Your rentals pay 8% more', { rent: 1.08 }],
  night: ['Fewer night patrols', 'Every police risk is 12% lower', { bust: .88 }],
  wages: ['A fair day’s pay', 'Your wages are 8% higher', { wage: 1.08 }],
};
export const TERM = 28, LEAN = { none: [0, .3], bit: [600, .55], lot: [2500, .85] };
export const lawNow = (s) => (s.hill?.law && s.day < s.hill.law.until ? LAWS[s.hill.law.k] : null);
export const hillMods = (s) => { const l = lawNow(s); return l && { mod: l[2], add: {} }; };
export const leanCost = (s, how) => LEAN[how][0] * scaleOf(s);
export const voteOdds = (s, how) => Math.min(.97, LEAN[how][1] + H(s).donors * .03);
export function vote(s, k, how) {
  away(s); if (!LAWS[k] || !LEAN[how]) fail('No such vote.'); if (H(s).voted === week(s)) fail('They vote once a week, and need a long lunch after.'); const cost = leanCost(s, how); if (cost) pay(s, cost, 'Lunch for eleven councillors.'); H(s).voted = week(s); pass(s, 40);
  const ok = rand(s) < voteOdds(s, how); if (ok) H(s).law = { k, until: s.day + TERM }; note(s, ok ? `${LAWS[k][0]}: passed. Four weeks.` : `${LAWS[k][0]}: voted down.`, 0, ok ? 'good' : 'home'); return ok;
}

// ---- the courthouse
export const clearCost = (s) => (s.pol ? expungeCost(s) : Math.round(Math.max(4000 * scaleOf(s) * s.record, Math.max(0, netWorth(s)) * Math.min(.12, .05 + .01 * s.record))));
export function clearRecord(s) { away(s); if (!s.record) fail('Your record is clean.'); if (s.fugitive) fail('You are in no position to visit a judge.'); pay(s, clearCost(s), 'A judge found some errors in your file. All of it, as it turned out.', 'good'); s.record = 0; s.past = true; }
/** Paid before you need them, a lawyer finds you a better day in court. One case each. */
export const RETAIN = .15, retainCost = (s) => 1500 * scaleOf(s);
export function retain(s) { away(s); if (H(s).retainer) fail('They are already on your side.'); pay(s, retainCost(s), 'A lawyer, in advance.'); H(s).retainer = 1; }

// ---- the Gala Hall
export const GALA = { level: 1, cost: 250, hours: 2, invite: 3 }, galaCost = (s) => GALA.cost * scaleOf(s);
export const noGala = (s) => (!dark(s) ? 'Doors open after dark.' : level(s) < GALA.level && !s.office ? 'Your name is not on the list. Local faces and up.' : s.weekly['h-gala'] === s.day ? 'You have done the room.' : hoursLeft(s) < GALA.hours ? 'Too late tonight.' : s.clean < galaCost(s) ? `Needs ${usd(galaCost(s))}.` : '');
export const GUESTS = {
  donor: ['A donor', 'Owns nine hospitals and has never been in one.', 'charm', 'Council votes lean your way'],
  rival: ['A rival', 'Smiling at you from beside the good champagne.', 'nerve', 'Find out something about them'],
  hostess: ['The hostess', 'She knows where everybody sat, and why.', 'brains', 'People will hear about you'],
};
export function gala(s, who, play) {
  away(s); const no = noGala(s), g = GUESTS[who] || fail('Nobody by that name.'); if (no) fail(no); spend(s, GALA.hours); pay(s, galaCost(s), 'A ticket to the gala. The soup was cold on purpose.'); s.weekly['h-gala'] = s.day; const h = H(s); h.galas++; s.social = s.day; feel(s, 5); learn(s, g[2], .2);
  const ok = rand(s) < Math.min(.95, .2 + .5 * play + s.skill[g[2]] * .04); let club = false;
  if (ok) { if (who === 'donor') h.donors = Math.min(8, h.donors + 1); else if (who === 'hostess') { s.buzz = Math.min(.2, r2(s.buzz + .04)); feel(s, 4); } else if (s.saga) learnSecret(s, 'Somebody at the gala', 'They pay for a flat in the Capital, and it is not for them.'); else s.buzz = Math.min(.2, r2(s.buzz + .03)); }
  else if (who === 'rival') { h.foes++; feel(s, -4); }
  if (!h.club && h.galas >= GALA.invite && ok) club = h.club = true; if (club) note(s, 'A card with no name on it, only an address.', 0, 'good'); return { ok, club };
}

// ---- police headquarters
export const fileCost = (s) => Math.round((800 + s.heat2 * 20) * scaleOf(s)), TRAP = .08;
export function loseFile(s) {
  away(s); if (s.heat2 < 1) fail('There is no file worth losing.'); if (s.weekly['h-file'] === s.day) fail('One file a day. They count the boxes.'); pay(s, fileCost(s), 'Somebody left a window open near your file.', 'crime'); s.weekly['h-file'] = s.day;
  if (!s.admin?.safe && rand(s) < TRAP) { s.heat2 = Math.min(100, r2(s.heat2 + 25)); return false; } s.heat2 = Math.max(0, r2(s.heat2 - 45)); return true;
}

// ---- the private club
export const isIn = (s) => H(s).club || level(s) >= 4;
/** One conversation a week with somebody who can fix things. */
export const WORDS = {
  fines: ['Your fines', 'Whatever the court wants on Sunday, it stops wanting', (s) => (s.court > 0 ? '' : 'You have none.'), (s) => { s.court = 0; }],
  heat: ['The commissioner', 'Half the police heat, gone by dessert', (s) => (s.heat2 >= 1 ? '' : 'He has never heard of you. Keep it that way.'), (s) => { s.heat2 = r2(s.heat2 / 2); }],
  vote: ['The council', 'This week’s vote is over, so hold another', (s) => (H(s).voted === week(s) ? '' : 'They have not voted yet.'), (s) => { H(s).voted = -1; }],
  donor: ['A quiet donor', 'One more friend when the council votes', (s) => (H(s).donors < 8 ? '' : 'You know all of them.'), (s) => { H(s).donors++; }],
};
export const wordCost = (s) => 1000 * scaleOf(s);
export function word(s, k) { away(s); if (!isIn(s)) fail('You are not a member.'); if (H(s).word === week(s)) fail('One favor a week. Any more is begging.'); const w = WORDS[k] || fail('Not here.'), no = w[2](s); if (no) fail(no); pay(s, wordCost(s), `Lunch at the club, about ${w[0].toLowerCase()}.`); H(s).word = week(s); w[3](s); }
