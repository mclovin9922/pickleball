// The night at the end of your first week: a woman, a child on a scooter, a man in a ski mask, and what you did about it.
// Save them and the federal police come looking for you. Take the scooter and the mugger does. No DOM.
import { r2, note, need, feel, usd } from './life.js';
import { learn, odds } from './self.js';
import { sway } from './people.js';
import { SIZE, learnSecret } from './ops.js';
import * as B from './bureau.js';

const F = (build, skin, hair, hairColor, extra, top, o = {}) => ({ build, skin, hair, hairColor, extra, top, ...o });
export const FACES = {
  fed: F('lean', '#94603b', 'slick', '#33211a', 'none', '#26354a', { coatStyle: 'long coat' }),
  latch: F('lean', '#e8c3a6', 'buzz', '#94693a', 'stubble', '#3f4a3a'),
  mum: F('curvy', '#bd8257', 'waves', '#33211a', 'none', '#2f6a68', { lines: 'none', nose: 'straight', brows: 'arched', mark: 'none' }), juno: F('lean', '#bd8257', 'bob', '#33211a', 'none', '#c4962f', { face: 'heart', lines: 'none', nose: 'small', eyes: 'wide', brows: 'thin', mouth: 'even', mark: 'freckles' }),
};
export const NAMES = { fed: 'Ruth Amory', latch: 'Nico Latch', juno: 'Juno Reyes', mum: 'Carmen Reyes' };
export const FORK = { day: 7, from: 1260 };
/** Which side of the law that night put you on: 'law' once you carry the badge, 'crime' if you took the scooter. */
export const side = (s) => (s.bureau ? 'law' : s.fork?.pick === 'steal' ? 'crime' : null);
/** The walk home is waiting: a first week lived, on your own street, and nothing worse going on. */
export const due = (s) => !!s.saga && s.clock != null && !s.fork && s.day >= FORK.day && !s.where && !s.office && !s.jail && !s.charge && !s.over && !s.saga.jump && !['kingpin', 'thief'].includes(s.saga.path);
export const now = (s) => due(s) && s.clock >= FORK.from;
/** What you did. Called once, by the scene. */
export function decide(s, pick) {
  if (!['save', 'steal'].includes(pick)) throw new Error('No such choice.'); s.fork = { pick, ch: s.saga?.ch || 1, day: s.day, asked: false, latch: null }; learn(s, 'nerve', .6);
  if (pick === 'save') { feel(s, 14); s.stress = Math.max(0, s.stress - 6); sway(s, 'voss', 15); s.page.followers += 40; note(s, 'Tackled a mugger. The person in the newspaper photograph looks nothing like you.', 0, 'good'); }
  else { feel(s, -4); s.heat2 = Math.min(100, s.heat2 + 8); s.flags.scoot = 1; note(s, 'Stole a scooter from a child. It is very fast.', 0, 'crime'); }
}
/** The morning after, somebody has been asking about you. */
export function forkMorning(s) {
  const f = s.fork; if (!f || f.asked || s.day <= f.day || s.bureau) return; f.asked = true; s.saga.queue.push(f.pick === 'save' ? 'fk:fed' : 'fk:latch');
}
/** Each new chapter opens with somebody from that night. */
export function forkLand(s) { const x = side(s); const n = s.saga.ch - (s.fork?.ch || 1) + 1; if (x && s.fork && n > 1) s.saga.queue.push(`fk:${x}:${n}`); }
export const forkMods = (s) => (s.bureau ? { mod: { trust: 1.1 }, add: {} } : s.fork?.latch === 'in' ? { mod: { crime: 1.1 }, add: {} } : null);
/** The offer stands for as long as you want it to. */
export const canAsk = (s) => s.fork?.pick === 'save' && !s.bureau && !s.fork.done && s.fork.day < s.day;

const pay = (s, x, why) => { need(s, x); s.clean = r2(s.clean - x); note(s, why, -x, 'bill'); }, dirt = (s, x, why) => { s.dirty.loose = r2(s.dirty.loose + x); note(s, why, x, 'dirty'); };
const heat = (s, d) => { s.heat2 = Math.max(0, Math.min(100, s.heat2 + d)); }, X = (s) => SIZE[s.saga.ch];
const SCENES = {
  fed: (s) => ({ title: 'Somebody at your door', who: 'fed', sub: 'Special Agent Ruth Amory, federal police', text: '“You knocked down an armed man for two strangers, and then you left without giving your name. I have forty agents who would have filled in a form first.”',
    more: `Keep your job, it is the best cover there is. ${usd(B.retainer(s))} every Monday, ${Math.round(B.SHARE * 100)}% of whatever you take off the street, and a clean file from today.${B.dirtyHands(s) ? ' Whatever you are running has to stop. She already has the address. Half your dirty cash comes back clean.' : ''}`, c: [
      ['Take the badge', (z) => { B.join(z); return 'It is heavier than it looks. She has already left. There is a folder on your table, and three names in it.'; }],
      ['Ask what the catch is', (z) => { z.saga.queue.splice(1, 0, 'fk:catch'); return ''; }],
      ['Ask me tomorrow', (z) => { z.fork.asked = false; z.fork.day = z.day; return '“I will,” she says. She does not sound like somebody who forgets.'; }],
      ['No. I was only walking home', (z) => { return '“That is what I liked about it.” She leaves a card. It has a number on it, and nothing else. She is in your contacts, if you change your mind.'; }]] }),
  catch: () => ({ title: 'The catch', who: 'fed', text: '“You cannot sell so much as a stolen toaster while you carry it. People will find out, one at a time. And somebody will leave money on a table in front of you, and nobody will be looking except me.”', c: [['Go on', (z) => { z.saga.queue.splice(1, 0, 'fk:fed'); return ''; }]] }),
  latch: () => ({ title: 'Somebody at your door', who: 'latch', sub: 'Nico Latch, without the mask', text: '“I took a purse, and I felt sick all night. You took a scooter off a child and rode it home. I have been doing this for six years and I have never seen anything so cold.”',
    more: 'He wants to work with you. He knows who buys, who talks and who sleeps. With him around, crime pays 10% more.', c: [
      ['Take him on', (z) => { z.fork.latch = 'in'; dirt(z, 500, 'Nico Latch’s half of a purse.'); if (!z.apps.includes('crime')) z.apps.push('crime'); return 'He puts five hundred on the table. “Her purse,” he says. “I kept the photographs. I am not an animal.”'; }],
      ['Shut the door', (z) => { z.fork.latch = 'out'; feel(z, 3); return '“Fair,” says the door. “I will be around, though. You will want somebody.”'; }]] }),
  ia: (s) => { const c = Math.round(X(s) * .5); return { title: 'Internal affairs', who: 'fed', text: '“Your last few envelopes were light,” says Amory. She has brought somebody with her who has not sat down. “Before he asks you, I am going to ask you.”', c: [
    [`Pay it back, ${usd(c)}`, (z) => { pay(z, c, 'Put it back before anybody counted.'); z.bureau.ia = 10; return 'He counts it. He writes something down, and then he crosses it out.'; }, s.clean < c],
    [`Lie, ${Math.round(odds(s, 'charm', 5) * 100)}%`, (z) => { if (B.roll(z) < odds(z, 'charm', 5)) { z.bureau.ia = 30; learn(z, 'charm', .3); return 'He thanks you for your time. Amory does not say anything at all until the lift comes.'; } B.demote(z); return 'You were good. The photograph was better. You keep the badge, and lose a rank.'; }],
    ['Hand in the badge', (z) => { B.resign(z); return 'She holds out her hand. You had got used to the weight of it.'; }]] }; },
  'law:2': () => ({ title: 'A visitor at reception', who: 'juno', sub: 'Juno Reyes, fifteen', text: 'She has the scooter under one arm. It is much too small for her. “You will not remember,” she says. “Mom says I am not allowed to bother you. The man you knocked over has four corners now, and I know where three of them are.”', c: [
    ['Write them down', (z) => { B.tip(z, 35); return 'She has drawn a map. It is better than yours. Your next case starts a third of the way there.'; }],
    ['Tell her to do her homework', (z) => { feel(z, 5); z.bureau.ia = Math.max(0, z.bureau.ia - 10); return '“This is my homework,” she says. She leaves the map on the chair.'; }]] }),
  'law:3': () => ({ title: 'A reference', who: 'juno', sub: 'Juno Reyes, twenty-three', text: 'She has applied to the bureau. Under “Why do you want to do this work?” she has written your name, spelled right. Amory wants to know if you will sign.', c: [
    ['Sign it', (z) => { z.bureau.juno = true; feel(z, 8); return 'She starts on Monday, at the desk across from yours. With her around, every hour of work finds 20% more.'; }],
    ['Do not sign', (z) => { feel(z, -4); return 'She gets in without you. She nods to you in corridors, politely, for years.'; }]] }),
  'law:4': (s) => ({ title: 'A present', who: 'latch', sub: 'Nico Latch, of Latch Security', text: 'He sells alarms now, and turns them off. A courier brings a box to your desk. In it is a child’s scooter, brand new, with a bow on it. The tyres are full of money.', c: [
    ['Log it as evidence', (z) => { z.bureau.xp += 3; z.bureau.ia = Math.max(0, z.bureau.ia - 20); return 'The evidence clerk has to be shown how to weigh a scooter. Upstairs, somebody writes down your name.'; }],
    [`Keep it, ${usd(X(s))}`, (z) => { dirt(z, X(z), 'A present from Nico Latch.'); z.bureau.ia = Math.min(100, z.bureau.ia + 35); return 'It is very well made. You leave it in the hall, and take a different way past it.'; }]] }),
  'law:5': () => ({ title: 'The same lamp', who: 'latch', sub: 'Nico Latch, a pillar of the community', text: 'He asks to meet where it started. They have replaced the lamp. “Everybody else that night was easy,” he says. “I went home and thought: I am going to have to be much better at this. So, thank you. I mean it.”', c: [
    ['Let him talk', (z) => { B.tip(z, 55); return 'He talks for an hour. He is proud of it. You are wearing the good wire. Your next case starts more than halfway there.'; }],
    ['Arrest him now', (z) => { if (B.roll(z) < .4) { z.bureau.rings++; z.bureau.xp += 4; feel(z, 10); return 'It holds, by one signature. He looks at the cuffs, and then at the lamp, and he laughs.'; } feel(z, -5); return 'He is out by breakfast. He sends you the breakfast.'; }]] }),
  'law:6': () => ({ title: 'The last one', who: 'juno', sub: 'Deputy Director Reyes', text: 'Eleven countries, forty years, and he is having soup. Latch puts down the spoon when he sees the two of you. Juno is holding the cuffs. She holds them out to you.', c: [
    ['Let her do it', (z) => { feel(z, 20); z.bureau.rings++; z.bureau.xp += 6; return '“Do you still have it?” he asks her. She does. It is on the wall of her office, and nobody is allowed to ask.'; }],
    ['Do it yourself', (z) => { feel(z, 10); z.bureau.xp += 10; learnSecret(z, 'The Table', 'Latch kept minutes. Every meeting, every hand that went up.'); return 'He holds out his wrists like somebody being measured for a suit. Then he tells you where he kept the minutes.'; }]] }),
  'crime:2': () => ({ title: 'A poster', who: 'juno', sub: 'Missing: one scooter', text: 'It is taped to the wall across from your door. A drawing of you, in felt pen, and it is a very good likeness. Under it: HAVE YOU SEEN THIS PERSON. It is signed Juno, aged fifteen. She has been updating it.', c: [
    ['Take it down', (z) => { heat(z, -10); return 'There is another one behind it. You are younger in that one.'; }],
    ['Leave a new scooter on her step', (z) => { feel(z, 8); heat(z, 6); z.fork.sorry = true; return 'You watch from the corner. She looks at it for a long time. Then she dusts it for fingerprints.'; }]] }),
  'crime:3': (s) => ({ title: 'A question of shares', who: 'latch', sub: 'Nico Latch, in a better coat', text: s.fork.latch === 'in' ? '“I was the one with the mask,” he says. “It was my alley. All I am saying is that people forget that, and I would like it written down somewhere.”' : '“I said you would want somebody.” He has four corners now, and a man to hold his umbrella.', c: [
    [`Pay him, ${usd(X(s))}`, (z) => { pay(z, X(z), 'Nico Latch’s share.'); z.fork.latch = 'in'; return 'He folds it without counting. “Partners,” he says, as if he had just thought of the word.'; }, s.clean < X(s)],
    ['Remind him who took the scooter', (z) => { if (B.roll(z) < odds(z, 'nerve', 5)) { z.fork.latch = 'in'; return 'He thinks about the child’s face. Everybody does, in the end. “Fine,” he says. “Fine.”'; } z.fork.latch = 'out'; heat(z, 12); return 'He leaves the umbrella man behind to tell you that he has left.'; }]] }),
  'crime:4': (s) => ({ title: 'A parking ticket', who: 'juno', sub: 'Officer Juno Reyes', text: '“Is this your vehicle?” It is. She writes slowly. She has not looked up yet, and then she does. “Do you know,” she says, “I have been drawing you since I was seven.”', c: [
    [s.fork.sorry ? 'Ask if she got the scooter' : 'Say she has the wrong person', (z) => { if (z.fork.sorry) { heat(z, -15); feel(z, 6); return 'She tears up the ticket. “That is the only one you get,” she says. “It pulled to the left.”'; } heat(z, 20); return 'She underlines something twice.'; }],
    [`Offer her ${usd(X(s) / 4)}`, (z) => { pay(z, X(z) / 4, 'Tried to buy a police officer.'); heat(z, 25); return 'She takes it, and gives you a receipt. It says EVIDENCE at the top.'; }, s.clean < X(s) / 4]] }),
  'crime:5': (s) => ({ title: 'Nico has been talking', who: 'latch', sub: 'Nico Latch, very thin', text: 'An agent named Amory has been buying him lunch for a year. He tells you this himself, on your step, in the rain. “I did not say anything that mattered. I just said it all in order.”', c: [
    ['Forgive him', (z) => { z.fork.latch = 'in'; heat(z, 18); feel(z, 8); return 'He cries, which is worse. In the morning he has fixed your gate.'; }],
    [`Send him somewhere warm, ${usd(X(s) / 2)}`, (z) => { pay(z, X(z) / 2, 'A one-way ticket for Nico Latch.'); z.fork.latch = 'out'; heat(z, -15); return 'He sends a postcard every year. It is always the same postcard.'; }, s.clean < X(s) / 2]] }),
  'crime:6': (s) => ({ title: 'She has come for it', who: 'juno', sub: 'Deputy Director Juno Reyes', text: 'She has walked past nine guards, and none of them can say how. She is alone, and she has no warrant. “I do not want the island,” she says. “I do not even want you. I want my scooter.”', c: [
    ['Give it back', (z) => { z.flags.scoot = 0; heat(z, -100); feel(z, 20); return `You kept it. Of course you kept it. She wheels it down the long hall, and at the door she gets on. The bureau closes your file the same night.`; }],
    ['“What scooter?”', (z) => { heat(z, 30); feel(z, -10); learn(z, 'nerve', 1); return `${s.fork.latch === 'in' ? 'Behind you, Nico looks at his shoes. ' : ''}She nods, as if you had finally told her the truth. “I will wait,” she says. “I am good at it.”`; }]] }),
};
/** A scene from that night, by its key in the queue: fk:fed, fk:law:3 and so on. */
export const forkScene = (s, k) => SCENES[k.slice(3)](s);
