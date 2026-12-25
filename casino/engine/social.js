// The social app on your phone: kinds of post, what is trending, comments, going live, paid ads, and a feed of people you know.
// engine/page.js still keeps the followers, the sponsors and the risky post. State lives in s.net. No DOM.
import * as C from './config.js';
import { owe, r2, rand, note, away, fail, feel, week, spend, hoursLeft, tasks, usd, weekday } from './life.js';
import { reach, follow, posted, post } from './page.js';
import { PEOPLE, known, sway, craneWorth } from './people.js';
import { learn, odds } from './self.js';

export const pickAt = (...a) => { let h = 2166136261; for (const ch of a.join()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const between = (s, [a, b]) => a + Math.floor(rand(s) * (b - a + 1)), k = (name, sub, x, real, can, lines) => ({ name, sub, x, real, can, lines });
/** `x` multiplies an ordinary post's reach, `real` is what it does to how genuine you seem. */
export const KINDS = {
  life: k('Slice of life', 'Steady, honest', 1, 3, () => true, ['The kettle and I are not speaking.', 'Same walk home, better light.', 'Found a diner that still does pie.', 'Rain on the window. Rent on the table.', 'I waved back at somebody. They were hailing a cab.', 'Cooked something. It was nearly good.']),
  grind: k('The grind', 'Work and training', 1.1, 1, (s) => !!s.roll || s.quit || s.box.joined, ['Up before the birds. The birds were smug about it.', 'They said get a real job. This is what it looks like.', 'Nobody claps for a Tuesday.', 'My back has started sending me invoices.', 'First in. Last out. Nobody noticed.', 'I do not have a dream job. I dream, and then I have a job.']),
  joke: k('Try to be funny', 'Charm decides', 1, 1, () => true, ['My therapist wants to see other people.', 'I am not broke. I am pre-rich.', 'Went to a silent auction. Bought a dog whistle.', 'I have a great face for cash.', 'Told my landlord I was between payments. He said I was between homes.', 'The doctor said cut down. I said on what. He said yes.']),
  take: k('Hot take', 'Big, or a disaster', 1, 0, () => true, ['Soup is a drink with ideas.', 'Nobody over forty should whistle.', 'Tipping is just gambling with manners.', 'This town peaked before it was built.', 'Dogs know exactly what they are doing.', 'If your watch is louder than you, sell the watch.']),
  flex: k('Show off', 'Big reach, less real', 1.7, -8, (s) => s.things.length > 0 || s.home > 0 || Object.keys(s.firms).length > 0, ['Some of us just have taste.', 'They asked if I needed the receipt. I laughed.', 'New toy. Do not touch it.', 'The view is better with money in the way.', 'I remember when I had to look at the price.', 'It was this or a third holiday.']),
  love: k('Couple photo', 'They like being shown off', 1.15, 3, (s) => !!s.partner, ['This one puts up with me.', 'They picked the restaurant. They always pick the restaurant.', 'Us, and somebody’s thumb.', 'Still here. Both of us. Look.', 'We argued about the photo. This is the winner.', 'My better half took the better half of the bed.']),
  pet: k('Pet photo', 'Everybody likes an animal', 1.3, 2, (s) => !!s.pet, ['He did this. He is not sorry.', 'The only honest face in the building.', 'Fed twice. Has told everyone otherwise.', 'My roommate pays nothing and judges everything.', 'Not a thought in that head. I am jealous.', 'Look who found the good chair.']),
};
export const net = (s) => { const n = s.net ||= { real: 70, last: '', run: 0, ad: 0, live: 0, seen: s.day, talk: null, liked: { day: 0, ids: [] } }; if (n.seen < s.day) { n.real = Math.min(100, n.real + (s.day - n.seen) * 2); n.seen = s.day; } return n; };
/** What everyone is posting about today. */
export const trending = (s) => { const all = Object.keys(KINDS); return all[Math.floor(pickAt('trend', s.day) * all.length)]; };
/** People tire of the same thing, and of a fake. */
export const pull = (s, id) => { const n = net(s); return KINDS[id].x * (trending(s) === id ? 1.8 : 1) * (n.last === id ? Math.max(.4, .75 ** n.run) : 1) * (.7 + n.real / 200); };
export const gains = (s, id) => reach(s, 'safe').map((x) => Math.max(1, Math.round(x * pull(s, id))));
export const captions = (s, id) => { const l = KINDS[id].lines, i = Math.floor(pickAt(id, s.day) * l.length); return [l[i], l[(i + 2) % l.length], l[(i + 4) % l.length]]; };
const FACES = ['@dockside_dee', '@maurice_b', '@notyourmum', '@pavementking', '@ellaofflats', '@greywhistle', '@tom_no_h', '@sundayroast', '@nina_nine', '@oldtanner'];
const SAY = { fan: ['This is the most honest thing on here today.', 'I read this to my wife. She left the room. Loved it.', 'More of this please.'], hater: ['Nobody asked.', 'Who is this and why do they have a phone?', 'Unfollowed, refollowed, unfollowed again.'], ask: ['Where did you get the coat?', 'Is this near the bakery?', 'How do I get started like you did?'] };
/** Posts one of today's three captions. Returns { gain, how }. */
export function share(s, id, i) {
  away(s); const q = KINDS[id] || fail('No such post.'), n = net(s), g = s.page; if (posted(s)) fail('One post a day. People get bored.'); if (!q.can(s)) fail('You have nothing like that to show.');
  let x = pull(s, id), how = trending(s) === id ? 'It landed on the day’s trend.' : '';
  if (id === 'joke') { const ok = rand(s) < odds(s, 'charm', 3); x *= ok ? 1.7 : .5; how = ok ? 'People laughed. With you, mostly.' : 'Somebody replied “?”. That was the peak.'; learn(s, 'charm', .06); }
  if (id === 'take') { const r = rand(s); x *= r < .45 ? 2.6 : r < .75 ? .5 : 0; how = r < .45 ? 'Everybody is arguing under it. Perfect.' : r < .75 ? 'Nobody took the bait.' : 'It went badly. People left, and told you why.'; if (r >= .75) { g.followers -= Math.floor(g.followers * .02); feel(s, -4); } learn(s, 'nerve', .05); }
  if (id === 'love' && s.partner) s.partner.bond = Math.min(100, s.partner.bond + 2);
  const gain = x ? Math.max(1, Math.round(between(s, reach(s, 'safe')) * x)) : 0, text = captions(s, id)[i] || fail('No such caption.');
  n.run = n.last === id ? n.run + 1 : 1; n.last = id; n.real = Math.max(0, Math.min(100, n.real + q.real)); g.last = s.day;
  g.posts = [{ day: s.day, text, kind: id, gain, viral: false, busted: false, likes: Math.round((g.followers + 2 * gain) * (.2 + rand(s) * .5)) + 1 }, ...g.posts].slice(0, 12); talkUnder(s, gain);
  note(s, `Posted to your page. ${gain.toLocaleString('en-US')} new followers.`, 0, 'home'); follow(s, gain); return { gain, how };
}
export function shareRisky(s) { const r = post(s, true); if (!r.busted) talkUnder(s, r.gain); return r; }
function talkUnder(s, gain) { net(s).talk = { day: s.day, gain, list: ['fan', 'hater', 'ask'].map((t, i) => ({ t, who: FACES[Math.floor(rand(s) * FACES.length)], text: SAY[t][(s.day + i) % 3], done: '' })) }; }
/** Comments under today's post that have not been answered. */
export const comments = (s) => (net(s).talk?.day === s.day ? s.net.talk.list : []);
/** Answers one: 'nice' is safe, 'sharp' is a gamble on your nerve. */
export function reply(s, i, tone) {
  away(s); const c = comments(s)[i] || fail('It has gone.'), n = net(s), base = Math.max(1, Math.round(n.talk.gain * .15)); if (c.done) fail('You already answered.');
  if (tone === 'nice') { c.done = c.t === 'hater' ? 'They apologised. Then they did it again.' : 'They are telling everyone you replied.'; n.real = Math.min(100, n.real + 2); learn(s, 'charm', .03); follow(s, base); return { gain: base, text: c.done }; }
  const ok = rand(s) < odds(s, 'nerve', c.t === 'hater' ? 2.5 : 5), gain = ok ? base * 3 : 0; c.done = ok ? 'Screenshotted and framed.' : 'It came out crueler than it sounded.'; learn(s, 'nerve', .04); if (!ok) { n.real = Math.max(0, n.real - 6); feel(s, -2); } if (gain) follow(s, gain); return { gain, text: c.done };
}
export const LIVE = { need: 50, hours: 1, tip: .004, cap: 2500 };
export const liveTip = (s) => Math.round(Math.min(LIVE.cap, 5 + s.page.followers * LIVE.tip));
export const noLive = (s) => (s.page.followers < LIVE.need ? `Needs ${LIVE.need} followers.` : net(s).live === s.day ? 'Once a night.' : tasks(s).length ? 'After work.' : hoursLeft(s) < 1 || s.evening ? 'Too late tonight.' : '');
/** An hour of talking to a lens. Tips now, a few followers, and people hear your voice. */
export function goLive(s) { away(s); const no = noLive(s); if (no) fail(no); spend(s, LIVE.hours); const n = net(s), ok = rand(s) < odds(s, 'charm', 3), tip = Math.round(liveTip(s) * (ok ? 1.4 : .7)), gain = Math.max(1, Math.round(between(s, reach(s, 'safe')) * (ok ? .9 : .3))); n.live = s.day; n.real = Math.min(100, n.real + 4); learn(s, 'charm', .1); owe(s, 'clean', tip); note(s, 'Went live for an hour. Tips land on Monday.', tip, 'home'); follow(s, gain); return { tip, gain, text: ok ? 'You told the bus story. They made you tell it twice.' : 'Forty minutes on why the sound was off.' }; }
const BRANDS = [['Pell & Daughters', 'coffins, in instalments'], ['Mattress Barn', 'a mattress, face down'], ['Grindhouse Coffee', 'coffee that fights back'], ['Tannery Knitwear', 'a jumper with a secret pocket'], ['Bridge Cabs', 'the long way round'], ['Halden Audio', 'very small headphones']], SHADY = [['SureWin Tips', 'betting advice from a man called Gus'], ['QuickLend', 'money today, regret later'], ['VitaMax', 'pills with no list of anything']];
/** This week's one-off advert, once you have an audience: { brand, what, pay, shady }. */
export function advert(s) { if (s.page.followers < 250 || net(s).ad === week(s)) return null; const w = week(s), shady = pickAt('shady', w) < .4, l = shady ? SHADY : BRANDS, [brand, what] = l[Math.floor(pickAt('brand', w) * l.length)]; return { brand, what, shady, cost: shady ? 22 : 9, pay: Math.round((40 + Math.min(1e6, s.page.followers) * .02) * (shady ? 2.5 : 1)) }; }
export function answerAd(s, yes) { away(s); const a = advert(s) || fail('They found somebody else.'), n = net(s); n.ad = week(s); if (!yes) { n.real = Math.min(100, n.real + 4); return 0; } n.real = Math.max(0, n.real - a.cost); owe(s, 'clean', a.pay); note(s, `Advert for ${a.brand}. They pay on Monday.`, a.pay, 'good'); return a.pay; }
const POSTS = {
  boss: ['Punctuality is a love language.', 'Somebody has used my mug.', 'Reminder: the microwave is for food.'], teddy: ['Anybody got twenty till Friday? Asking for me.', 'New system. Cannot lose. Will update.', 'Update: lost.'], okafor: ['To the person on the second floor: I saw.', 'Stew at seven. Bring a bowl.', 'The pigeon is back. We have an understanding.'], rosa: ['Two for one until somebody cries.', 'The jukebox is fixed. I am sorry.', 'Lost: one shoe. Found: four.'],
  voss: ['Off duty. Allegedly.', 'Third coffee. No leads. Good coffee.', 'If you know something, you know where I sit.'], cricket: ['new number who dis', 'big things coming. small things leaving.', 'do not text the old number. or this one.'], sam: ['Found our school photo. You had one eyebrow.', 'Still the best view in town, and it is free.', 'Come round. I made too much again.'],
};
/** What the people you know put up today, with one story from the town. */
export function wall(s) { const out = Object.keys(POSTS).filter((id) => known(s, id) && !s.saga?.behind?.includes(id) && pickAt(id, 'posts', s.day) < .55).map((id) => ({ id, name: PEOPLE[id].name, look: PEOPLE[id].look, text: POSTS[id][Math.floor(pickAt(id, s.day) * 3)] })); if (known(s, 'crane') && !s.saga?.behind?.includes('crane')) out.splice(1, 0, { id: 'crane', name: PEOPLE.crane.name, look: PEOPLE.crane.look, text: s.day % 2 ? `${usd(craneWorth(s))} and counting. But who is counting? Me.` : 'Some people work for money. Bless them.' }); return out.slice(0, 5); }
export const liked = (s, id) => { const l = net(s).liked; return l.day === s.day && l.ids.includes(id); };
export function like(s, id) { away(s); const n = net(s); if (n.liked.day !== s.day) n.liked = { day: s.day, ids: [] }; if (liked(s, id)) return; if (!wall(s).some((p) => p.id === id)) fail('It has gone.'); n.liked.ids.push(id); if (known(s, id)) sway(s, id, .6); s.social = s.day; }
export const fresh = (s) => (posted(s) ? 0 : 1) + comments(s).filter((c) => !c.done).length + (advert(s) ? 1 : 0);
export { weekday, C };
