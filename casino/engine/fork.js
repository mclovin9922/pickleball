// The night at the end of your first week: a woman, a child on a scooter, a man in a ski mask, and what you did about it.
// Save them and the federal police come looking for you. Take the scooter and the mugger does. No DOM.
import { r2, note, need, feel, usd } from './life.js';
import { learn, odds } from './self.js';
import { sway } from './people.js';
import { SIZE, learnSecret } from './ops.js';
import * as B from './bureau.js';
import { caught } from './fate.js';
import { job } from './life.js';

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
/** Every layer you dig brings somebody with somebody from that night. */
export function forkLand(s) { const x = side(s); const n = s.saga.ch - (s.fork?.ch || 1) + 1; if (x && s.fork && n > 1) s.saga.queue.push(`fk:${x}:${n}`); }
export const forkMods = (s) => (s.bureau ? { mod: { trust: 1.1, bills: .8 }, add: {} } : s.fork?.latch === 'in' ? { mod: { crime: 1.1 }, add: {} } : null);
/** The offer stands for as long as you want it to. */
export const canAsk = (s) => s.fork?.pick === 'save' && !s.bureau && !s.fork.done && s.fork.day < s.day;

const pay = (s, x, why) => { need(s, x); s.clean = r2(s.clean - x); note(s, why, -x, 'bill'); }, dirt = (s, x, why) => { s.dirty.loose = r2(s.dirty.loose + x); note(s, why, x, 'dirty'); };
const heat = (s, d) => { s.heat2 = Math.max(0, Math.min(100, s.heat2 + d)); }, X = (s) => SIZE[s.saga.ch];
const SCENES = {
  fed: (s) => ({ title: 'Somebody at your door', who: 'fed', sub: 'Special Agent Ruth Amory, federal police', text: '“You knocked down an armed man for two strangers, and then you left without giving your name. I have forty agents who would have filled in a form first.”',
    more: `${job(s) ? `You would have to leave the ${job(s).title.toLowerCase()} job. Everybody has to leave something. ` : ''}${usd(B.salary(s))} a week before tax, ${Math.round(B.SHARE * 100)}% of whatever you take off the street, 20% off your bills, a moped with a light on it, and a clean file from today.${B.dirtyHands(s) ? ' Whatever you are running has to stop. She already has the address. Half your dirty cash comes back clean.' : ''}`, c: [
      [`Take the badge${job(s) ? ', and quit' : ''}`, (z) => { B.join(z); return 'It is heavier than it looks. She has already left. There is a folder on your table, and three names in it.'; }],
      ['Ask what the catch is', (z) => { z.saga.queue.splice(1, 0, 'fk:catch'); return ''; }],
      ['Ask me tomorrow', (z) => { z.fork.asked = false; z.fork.day = z.day; return '“I will,” she says. She does not sound like somebody who forgets.'; }],
      ['No. I was only walking home', (z) => { return '“That is what I liked about it.” She leaves a card. It has a number on it, and nothing else. She is in your contacts, if you change your mind.'; }]] }),
  catch: () => ({ title: 'The catch', who: 'fed', text: '“You cannot sell so much as a stolen toaster while you carry it. People will find out, one at a time. And somebody will leave money on a table in front of you, and nobody will be looking except me.”', c: [['Go on', (z) => { z.saga.queue.splice(1, 0, 'fk:fed'); return ''; }]] }),
  latch: () => ({ title: 'Somebody at your door', who: 'latch', sub: 'Nico Latch, without the mask', text: '“I took a purse, and I felt sick all night. You took a scooter off a child and rode it home. I have been doing this for six years and I have never seen anything so cold.”',
    more: 'He wants to work with you. He knows who buys, who talks and who sleeps. With him around, crime pays 10% more.', c: [
      ['Take him on', (z) => { z.fork.latch = 'in'; dirt(z, 500, 'Nico Latch’s half of a purse.'); if (!z.apps.includes('crime')) z.apps.push('crime'); return 'He puts five hundred on the table. “Her purse,” he says. “I kept the photographs. I am not an animal.”'; }],
      ['Shut the door', (z) => { z.fork.latch = 'out'; feel(z, 3); return '“Fair,” says the door. “I will be around, though. You will want somebody.”'; }]] }),
  bend: (s) => ({ title: 'A number you do not know', who: 'latch', sub: 'Nico Latch, from the alley', text: '“You broke my collarbone. I am not angry. I have been thinking about you, and what they pay you, and what I could pay you.” He lets you listen to the traffic for a while.',
    more: `He wants somebody on the inside. ${usd(B.envelope(s))} dirty every Monday, and far more for favours. Every favour brings the mole hunt closer. If they find you, it is ${B.YEARS} years.`, c: [
      ['Hear him out', (z) => { B.bend(z); return 'You do not say yes. You just do not hang up. There is a new page on your bureau files, and nobody else can see it.'; }],
      ['Report the call', (z) => { B.tip(z, 25); z.bureau.xp += 1; z.bureau.ia = Math.max(0, z.bureau.ia - 15); return 'Amory plays the tape twice. “He likes you,” she says. “That is useful.” Your case is 25 evidence better off.'; }],
      ['Hang up', () => 'The line stays open for a second after you put it down. If you ever change your mind, your badge page still has his number.']] }),
  hunt: (s) => { const d = s.bureau.ia / 30, p = B.talk(s, d); return { title: 'The mole hunt', who: 'fed', sub: 'Ruth Amory, and two people with no names', text: '“Somebody in this building is talking to Nico Latch,” says Amory. She puts a list on your desk. It had forty names on it on Friday. It has three now, and one of them is hers.', c: [
    [`Lie, ${Math.round(p * 100)}%`, (z) => { if (B.roll(z) < p) { z.bureau.ia = Math.max(10, z.bureau.ia - 40); learn(z, 'charm', .5); return 'She looks at you for a long time. “I hoped so,” she says. The list has two names on it now.'; } arrest(z); return 'You are very good. The tape is better. She takes the badge off your desk herself, so that nobody else has to.'; }],
    [z0(s) ? 'Say it is Juno' : 'Say it is somebody else', (z) => { const j = z.bureau.juno; z.bureau.juno = false; z.bureau.ia = 5; feel(z, j ? -35 : -22); z.stress = Math.min(95, z.stress + 15); if (j) z.bureau.sold = true; return j ? 'They walk her out past your desk. She does not look angry. She looks the way she looked at seven, under that lamp.' : 'His name is Peter. He had a plant on his desk. Somebody waters it for a while.'; }],
    ['Run, tonight', (z) => { B.resign(z, 'You left the badge on the kitchen table.'); z.fugitive = true; z.heat2 = Math.max(60, z.heat2); return 'By the time they knock, the kettle is still warm. You keep the money. You are on every wall in the country.'; }]] }; },
  ia: (s) => { const c = Math.round(X(s) * .5); return { title: 'Internal affairs', who: 'fed', text: '“Your last few envelopes were light,” says Amory. She has brought somebody with her who has not sat down. “Before he asks you, I am going to ask you.”', c: [
    [`Pay it back, ${usd(c)}`, (z) => { pay(z, c, 'Put it back before anybody counted.'); z.bureau.ia = 10; return 'He counts it. He writes something down, and then he crosses it out.'; }, s.clean < c],
    [`Lie, ${Math.round(odds(s, 'charm', 5) * 100)}%`, (z) => { if (B.roll(z) < odds(z, 'charm', 5)) { z.bureau.ia = 30; learn(z, 'charm', .3); return 'He thanks you for your time. Amory does not say anything at all until the lift comes.'; } B.demote(z); return 'You were good. The photograph was better. You keep the badge, and lose a rank.'; }],
    ['Hand in the badge', (z) => { B.resign(z); return 'She holds out her hand. You had got used to the weight of it.'; }]] }; },
  'law:2': () => ({ title: 'A visitor at reception', who: 'juno', sub: 'Juno Reyes, seven and three quarters', text: 'She has the scooter under one arm, and her own visitor’s badge. “I have some information,” she says. “Mom says I am not allowed to bother you. The man you knocked over has four corners now, and I know where three of them are.”', c: [
    ['Write them down', (z) => { B.tip(z, 35); return 'She has drawn a map. It is better than yours. Your next case starts a third of the way there.'; }],
    ['Tell her to do her homework', (z) => { feel(z, 5); z.bureau.ia = Math.max(0, z.bureau.ia - 10); return '“This is my homework,” she says. She leaves the map on the chair.'; }]] }),
  'law:3': () => ({ title: 'A reference', who: 'juno', sub: 'Juno Reyes, eight', text: 'She has applied to the bureau, in crayon. Under “Why do you want to do this work?” she has written your name, spelled right. Amory wants to know if you will sign.', c: [
    ['Sign it', (z) => { z.bureau.juno = true; feel(z, 8); return 'She starts on Monday, after school, at the desk across from yours. With her around, every hour of work finds 20% more.'; }],
    ['Do not sign', (z) => { feel(z, -4); return 'She gets in without you. Nobody will say how. She nods to you in corridors, politely.'; }]] }),
  'law:4': (s) => ({ title: 'A present', who: 'latch', sub: 'Nico Latch, of Latch Security', text: 'He sells alarms now, and turns them off. A courier brings a box to your desk. In it is a child’s scooter, brand new, with a bow on it. The tyres are full of money.', c: [
    ['Log it as evidence', (z) => { z.bureau.xp += 3; z.bureau.ia = Math.max(0, z.bureau.ia - 20); return 'The evidence clerk has to be shown how to weigh a scooter. Upstairs, somebody writes down your name.'; }],
    [`Keep it, ${usd(X(s))}`, (z) => { dirt(z, X(z), 'A present from Nico Latch.'); z.bureau.ia = Math.min(100, z.bureau.ia + 35); return 'It is very well made. You leave it in the hall, and take a different way past it.'; }]] }),
  'law:5': () => ({ title: 'The same lamp', who: 'latch', sub: 'Nico Latch, a pillar of the community', text: 'He asks to meet where it started. They have replaced the lamp. “Everybody else that night was easy,” he says. “I went home and thought: I am going to have to be much better at this. So, thank you. I mean it.”', c: [
    ['Let him talk', (z) => { B.tip(z, 55); return 'He talks for an hour. He is proud of it. You are wearing the good wire. Your next case starts more than halfway there.'; }],
    ['Arrest him now', (z) => { if (B.roll(z) < .4) { z.bureau.rings++; z.bureau.xp += 4; feel(z, 10); return 'It holds, by one signature. He looks at the cuffs, and then at the lamp, and he laughs.'; } feel(z, -5); return 'He is out by breakfast. He sends you the breakfast.'; }]] }),
  'law:6': (s) => (s.bureau.bent ? { title: 'The last one', who: 'juno', sub: 'Special Agent Reyes, eight and a half', text: 'Latch puts down his spoon when he sees the two of you. Juno is holding the cuffs. “All this time,” she says. “I had a drawing of him, and a drawing of you, and I never once put them on the same wall.” She is not looking at Latch.', c: [
    ['Hold out your hands', (z) => { feel(z, 10); arrest(z); return 'She does it gently. “Thank you,” she says. It is the worst thing anybody has ever said to you.'; }],
    [`Point at Latch, ${Math.round(B.talk(s, 8) * 100)}%`, (z) => { if (B.roll(z) < B.talk(z, 8)) { z.bureau.bent = null; z.bureau.ia = 0; z.bureau.rings++; return 'Latch laughs until he has to hold the table. He never says a word about you, even at the trial. You think about that a lot.'; } arrest(z); return 'Latch sighs, and takes a small tape recorder out of his soup jacket. He has kept all of them.'; }]] } : { title: 'The last one', who: 'juno', sub: 'Special Agent Reyes, eight and a half', text: 'Eleven countries, and he is having soup. Latch puts down the spoon when he sees the two of you. Juno is holding the cuffs. She holds them out to you.', c: [
    ['Let her do it', (z) => { feel(z, 20); z.bureau.rings++; z.bureau.xp += 6; return '“Do you still have it?” he asks her. She does. It is on the wall of her office, and nobody is allowed to ask.'; }],
    ['Do it yourself', (z) => { feel(z, 10); z.bureau.xp += 10; learnSecret(z, 'The Table', 'Latch kept minutes. Every meeting, every hand that went up.'); return 'He holds out his wrists like somebody being measured for a suit. Then he tells you where he kept the minutes.'; }]] }),
  'crime:2': () => ({ title: 'A poster', who: 'juno', sub: 'Missing: one scooter', text: 'It is taped to the wall across from your door. A drawing of you, in felt pen, and it is a very good likeness. Under it: HAVE YOU SEEN THIS PERSON. It is signed Juno, aged seven and three quarters. She has been updating it.', c: [
    ['Take it down', (z) => { heat(z, -10); return 'There is another one behind it. You are younger in that one.'; }],
    ['Leave a new scooter on her step', (z) => { feel(z, 8); heat(z, 6); z.fork.sorry = true; return 'You watch from the corner. She looks at it for a long time. Then she dusts it for fingerprints.'; }]] }),
  'crime:3': (s) => ({ title: 'A question of shares', who: 'latch', sub: 'Nico Latch, in a better coat', text: s.fork.latch === 'in' ? '“I was the one with the mask,” he says. “It was my alley. All I am saying is that people forget that, and I would like it written down somewhere.”' : '“I said you would want somebody.” He has four corners now, and a man to hold his umbrella.', c: [
    [`Pay him, ${usd(X(s))}`, (z) => { pay(z, X(z), 'Nico Latch’s share.'); z.fork.latch = 'in'; return 'He folds it without counting. “Partners,” he says, as if he had just thought of the word.'; }, s.clean < X(s)],
    ['Remind him who took the scooter', (z) => { if (B.roll(z) < odds(z, 'nerve', 5)) { z.fork.latch = 'in'; return 'He thinks about the child’s face. Everybody does, in the end. “Fine,” he says. “Fine.”'; } z.fork.latch = 'out'; heat(z, 12); return 'He leaves the umbrella man behind to tell you that he has left.'; }]] }),
  'crime:4': (s) => ({ title: 'A parking ticket', who: 'juno', sub: 'Juno Reyes, school crossing patrol', text: '“Is this your vehicle?” It is. She writes slowly. She has not looked up yet, and then she does. “Do you know,” she says, “I have forty-one drawings of you.”', c: [
    [s.fork.sorry ? 'Ask if she got the scooter' : 'Say she has the wrong person', (z) => { if (z.fork.sorry) { heat(z, -15); feel(z, 6); return 'She tears up the ticket. “That is the only one you get,” she says. “It pulled to the left.”'; } heat(z, 20); return 'She underlines something twice.'; }],
    [`Offer her ${usd(X(s) / 4)}`, (z) => { pay(z, X(z) / 4, 'Tried to buy a crossing guard.'); heat(z, 25); return 'She takes it, and gives you a receipt. It says EVIDENCE at the top.'; }, s.clean < X(s) / 4]] }),
  'crime:5': (s) => ({ title: 'Nico has been talking', who: 'latch', sub: 'Nico Latch, very thin', text: 'An agent named Amory has been buying him lunch for weeks. He tells you this himself, on your step, in the rain. “I did not say anything that mattered. I just said it all in order.”', c: [
    ['Forgive him', (z) => { z.fork.latch = 'in'; heat(z, 18); feel(z, 8); return 'He cries, which is worse. In the morning he has fixed your gate.'; }],
    [`Send him somewhere warm, ${usd(X(s) / 2)}`, (z) => { pay(z, X(z) / 2, 'A one-way ticket for Nico Latch.'); z.fork.latch = 'out'; heat(z, -15); return 'He sends a postcard every week. It is always the same postcard.'; }, s.clean < X(s) / 2]] }),
  'crime:6': (s) => ({ title: 'She has come for it', who: 'juno', sub: 'Special Agent Juno Reyes, eight and a half', text: 'She has walked past nine guards, and none of them can say how. She is alone, and she has no warrant. “I do not want the island,” she says. “I do not even want you. I want my scooter.”', c: [
    ['Give it back', (z) => { z.flags.scoot = 0; heat(z, -100); feel(z, 20); return `You kept it. Of course you kept it. She wheels it down the long hall, and at the door she gets on. The bureau closes your file the same night.`; }],
    ['“What scooter?”', (z) => { heat(z, 30); feel(z, -10); learn(z, 'nerve', 1); return `${s.fork.latch === 'in' ? 'Behind you, Nico looks at his shoes. ' : ''}She nods, as if you had finally told her the truth. “I will wait,” she says. “I am good at it.”`; }]] }),
};
/** It is over: the badge, the task force, and a long time to think. */
function arrest(s) { const f = s.dirty.loose; s.dirty = { drug: 0, gun: 0, loose: 0 }; if (f >= 1) note(s, 'They found the envelopes.', -r2(f), 'bad'); caught(s, 'Working for Nico Latch', B.YEARS); if (s.bureau) B.resign(s, 'They took the badge back.'); }
const z0 = (s) => s.bureau.juno;
/** A scene from that night, by its key in the queue: fk:fed, fk:law:3 and so on. */
export const forkScene = (s, k) => SCENES[k.slice(3)](s);
