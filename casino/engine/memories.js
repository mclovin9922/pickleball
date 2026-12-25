// What the jump shows: memories from your deeds, your path and plain chance, and the ones your older self gets wrong. Data only.
// Each memory: { src, when(s), text, eff } or { c: [[label, what happened, eff], ...] } when you play it. {a} and {b} are the people you brought.
// eff: cash (share of what you have, small), dollars, mood, stress, skill, trust, heat, fans, box, bond, wed, grudge, left.
const deed = (when, text, eff, c) => ({ src: 'deed', when, text, eff, c }), path = (p, text, c) => ({ src: 'path', when: (s) => s.saga.path === p, text, c }), chance = (text, eff, c, when = () => true) => ({ src: 'chance', when, text, eff, c });

export const MEMORIES = {
  // ---- what you did comes back
  sold: deed((s) => !!s.saga.sold, 'I saw {sold} once, across a station platform, and lifted a hand. They looked straight at me and got on the wrong train rather than stand near me.', { mood: -6, stress: 6, grudge: 1 }),
  owed: deed((s) => !!s.saga.owe, 'Augie never raised his voice about the money. He just knew my children’s school, my doctor, my shoe size. That was the interest.', { stress: 10 }),
  cell: deed((s) => s.record > 0, 'My name was in a drawer at the fourteenth precinct. Three jobs, two apartments and one visa fell through because somebody opened it.', { cash: -.08, skill: { nerve: .4 } }),
  vault: deed((s) => (s.stats.heists || 0) > 0, 'One of the others from the big night got married. We all went. Nobody at our table could say how we had met.', { trust: 6, skill: { nerve: .3 } }),
  ring: deed((s) => s.box.w >= 3, 'A kid at the bus stop asked for my autograph, and then asked who I was. I told him I used to be somebody at the Flats gym. He kept the paper anyway.', { fans: 1.15, box: 2 }),
  desk: deed((s) => s.career.rank >= 2, 'They gave me a clock when I made ten years. It was four minutes slow, and so was I by then, but the pay had come every Friday.', { dollars: 6000, skill: { brains: .4 } }),
  wed: deed((s) => !!s.partner && !s.partner.married && s.partner.bond >= 45, 'We were on a ferry in the rain. {p} said, “Ask me now, before we can see land.” So I did.', { wed: true, mood: 12 }),
  drift: deed((s) => !!s.partner && s.partner.bond < 45 && s.saga.plan !== 'family', '{p} packed on a Sunday while I was working. There was a note about the boiler and nothing else.', { left: true, mood: -10 }),
  alone: deed((s) => s.saga.behind.length > 0, 'I skipped {left}’s calls for a year, always meaning to ring back. Then the number belonged to a dentist.', { mood: -4, skill: { charm: .2 } }),

  // ---- the one everybody plays
  fire: { src: 'fire', when: (s) => s.saga.with.length > 1, text: 'The night of the fire. The stairs were already gone, the hall was orange, and there was time for one trip back in. Who did I go back for?',
    c: [['{a}', '{a} weighed nothing. {b} got out alone, with burned hands, and has never once mentioned it.', { trustA: 35, trustB: -25 }], ['{b}', '{b} was behind the kitchen door. {a} climbed down the drainpipe, and has never once mentioned it.', { trustB: 35, trustA: -25 }], ['The safe', 'They both got out by themselves. They stood on the sidewalk and watched me come out carrying a box.', { cash: .12, trustA: -25, trustB: -25, mood: -5 }]] },

  // ---- the path you took
  lisbon: path('kingpin', 'Lisbon. A man who had sold us out was eating alone by the window, and his daughter came in and sat down.', [['Wait for her to leave', 'It took four hours and three coffees. After that, everybody knew I was patient. That frightens people more.', { skill: { nerve: 1 }, heat: 6 }], ['Fly home', 'I told them he never showed. He sends a postcard every winter. It is always blank.', { mood: 8, skill: { charm: .8 }, grudge: 1 }]]),
  deed1: path('tycoon', 'The first building I ever bought had a tenant who had been there forty-one years. The buyer wanted it empty by Friday.', [['Sell it empty', 'She moved to her sister’s. I made more that Friday than in the whole year before.', { cash: .12, mood: -6 }], ['Keep her', 'She lived nine more years and told the whole street who to rent from.', { trust: 8, skill: { charm: .8 }, mood: 6 }]]),
  hands: path('athlete', 'Sixth round. My left hand broke, and I heard it go. My corner was holding the towel and looking at me.', [['Box on', 'I won it with one hand. It still tells me when it is going to rain.', { box: 6, stress: 6, fans: 1.3 }], ['Let them throw it', 'I lost one fight and kept ten years. Nobody writes songs about that.', { box: 3, mood: 4, skill: { brains: .8 } }]]),
  camera: path('celebrity', 'The camera was still on, and they asked me live about somebody I used to know in the Flats.', [['Tell the story', 'Nine million people watched it. One of them was in it.', { fans: 1.8, trust: -8 }], ['Say no comment', 'It was the most human thing I ever did on television, so of course nobody clipped it.', { fans: 1.1, trust: 10 }]]),
  glass: path('thief', 'The glass was cut, the painting was in my hands, and the night guard was asleep in his chair with his shoes off.', [['Take his keys too', 'The keys opened two more buildings. He lost his job, and I read about it.', { cash: .1, skill: { hands: .9 }, mood: -5 }], ['Leave him his keys', 'He never even knew. I think about those shoes more than the painting.', { skill: { nerve: .9 }, mood: 5 }]]),
  table: path('roller', 'Four in the morning in a back room in Trieste, everything I had in the middle, and the other man was crying.', [['Call him', 'He had nothing. He went out into the snow without his coat.', { cash: .15, skill: { nerve: .8 }, mood: -6 }], ['Split the pot', 'He owns half that town now. The door is always open to me.', { cash: .04, skill: { charm: 1 } }]]),

  // ---- chance
  flood: chance('The river came up through the floor one March and stayed for nine days. We played cards on the stairs. I lost the photographs, and kept the people.', { cash: -.05, trust: 5 }),
  twin: chance('A letter came from a lawyer in Porto. I had a twin. We met once, in a station café, and ordered the same thing in the same words, and neither of us wrote again.', { mood: 3, skill: { brains: .3 } }),
  greece: chance('One summer in Greece I did nothing at all for eleven weeks. It is the only year I can remember all of.', { cash: -.03, mood: 10, stress: -15 }),
  uncle: chance('An uncle nobody liked left me a watch and a storage unit. The watch was fake. The storage unit was not.', { dollars: 9000 }),
  bus: chance('I missed the 8:14 because I went back for my gloves. The 8:14 is the one they put the plaque up for.', { stress: 5, mood: 4, skill: { nerve: .3 } }),
  dog: chance('A dog followed me home from the harbor and stayed for six years. He bit two landlords and a policeman.', { mood: 8 }),
};
/** Told one way, then somebody in the room objects. The truth waits until the end of the next chapter. */
export const LIES = {
  funeral: { text: 'I paid for my mother’s funeral, every flower. I stood at the front in a black coat, and I spoke, and people cried.', say: '“That’s not how it happened.”', truth: 'You were not at the funeral. You were at a card table, winning, with the phone face down. It rang nine times. {by} stood at the front and told everyone you were ill.' },
  brawl: { text: 'Three of them came at me behind the market. I put two of them down and the third one ran. That is how I got the scar.', say: '“That’s not how it happened.”', truth: 'Nobody came at you. You were drunk and you walked through a glass door. {by} drove you to the hospital, and you made up the three men on the way.' },
  gift: { text: 'When the shop on the corner was going under, I quietly paid off everything they owed. I never told a soul.', say: '“That’s not how it happened.”', truth: 'You did pay. Then you told everyone, and by the spring you owned the shop. {by} still will not walk past it.' },
};
export const LIE_IDS = Object.keys(LIES);
