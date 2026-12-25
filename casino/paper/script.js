// The first chapter. A line is [who, words]; a choice is [label, key, small print].
export const CLASSES = {
  bruiser: { name: 'Bruiser', line: 'You were told you would be big one day. You took it personally.', move: 'Haymaker', does: 'One slow, heavy punch', hp: 48, hit: 5 },
  charmer: { name: 'Charmer', line: 'You have been forgiven for things you have not finished doing.', move: 'Kind words', does: 'They stop and think for a turn', hp: 38, hit: 5 },
  crook: { name: 'Crook', line: 'You have never stolen from a friend. You have few friends.', move: 'Light fingers', does: 'Hurts, and takes their cash', hp: 38, hit: 6 },
  clerk: { name: 'Bookkeeper', line: 'You know where the money went. You usually sent it.', move: 'Audit', does: 'Hits everyone, slowly and correctly', hp: 40, hit: 5 },
};
export const FUNERAL = [
  ['priest', 'We are here to say goodbye to a good man. I am told he was a good man.'],
  ['priest', 'He worked the docks for thirty-one years, and then, one night in November, he did not.'],
  ['seller', 'Umbrellas. Ten dollars. Eight for family.'],
  ['hale', 'I paid for all this, you know. The flowers. The box. I insisted.'],
  ['hale', 'Your father and I had our differences. He wanted wages. I had a different idea.'],
  ['me', '...'],
  ['hale', 'The rent is still due Friday. He would have wanted that.'],
];
export const TALK = {
  lenny1: [['lenny', 'Sorry for your loss. I mean that. I have a card here that says it.'], ['lenny', 'The rent went up. There is a grief supplement now. You are grieving, so it applies to you.'], ['lenny', 'Forty dollars. Which I notice is exactly what you have.']],
  lennyPaid: [['lenny', 'Very mature. Your father would have argued.'], ['lenny', 'He did, actually. Anyway.'], ['me', 'He left. Something about that word, actually, stayed.']],
  lennyWon: [['lenny', 'Ow. All right. That is a complaint, and I will be passing it upstairs.'], ['lenny', 'Your father hit harder. He slipped, you know. Twice.'], ['me', 'Twice.']],
  pell1: [['pell', 'You will want the paperwork. Most people do not. It is where the family fights start.'], ['pell', 'One oak coffin, brass handles, paid in cash by Mr. Hale. Very generous. Very early.'], ['me', 'How early?'], ['pell', 'The fourth of November.'], ['me', 'He died on the sixth.'], ['pell', 'Yes. We offer a discount for planning ahead.'], ['pell', 'Take the receipt. I made a copy. I make a copy of everything. It is why I am still alive.']],
  dot1: [['dot', 'Sit down, you look like your father. That is not a compliment, he always looked like that.'], ['dot', 'I nursed in this town for forty years. I have seen every important man in it cry about a needle.'], ['me', 'I need somebody who is not afraid of Hale.'], ['dot', 'I am eighty percent sure I am dying, dear. I am not afraid of soup.'], ['dot', 'One hand of high card. If you win, I come with you. If you lose, I come with you and I keep complaining.']],
  dotWin: [['dot', 'Beginner’s luck. I was cheating and you still won. That is the kind of person I want standing in front of me.']],
  dotLose: [['dot', 'Terrible. You cannot go up there alone, you would lose the building. Get my bag.']],
  hale1: [['hale', 'There you are. I was just telling Sal how sorry I am.'], ['sal', 'He was.'], ['hale', 'There is an envelope on the desk. Five thousand dollars, and a job. You start by forgetting things.'], ['hale', 'Everybody in this city has taken an envelope from me. The priest took two.']],
  haleNo: [['me', 'You bought the coffin on the fourth.'], ['hale', '...'], ['hale', 'It was on sale.'], ['hale', 'Sal, Lenny. Help our guest slip.']],
  haleWon: [['hale', 'Let us be adults. I have a daughter. I have a boat. The boat is newer.'], ['dot', 'I would let you decide, dear, but I have opinions.']],
  took: [['hale', 'Good. You see? It fits in the pocket and everything.'], ['me', 'It did fit. That was the worst part.']],
};
export const ENDS = {
  took: ['You work for Dominic Hale', 'Five thousand dollars, a desk by the radiator, and a very nice view of the harbour. Somebody has to collect the rent on Friday.'],
  paid: ['Hale leaves town', 'He signs over the building, takes the boat, and is not seen again. By morning three people have asked you when the rent is due. You tell them Friday.'],
  papers: ['Front page', 'The receipt runs above the weather. Hale is led out with a coat over his head. The coat was also stolen. The city needs somebody to run the buildings, and people keep looking at you.'],
  pier: ['He slipped', 'Everyone agrees he must have slipped. Mrs. Pell already had the paperwork. The rent is due Friday, and now it is due to you.'],
};
export const BARKS = {
  priest: ['The roof fund is going well. We have a new car.', 'I pray for this street every night. From a different street.', 'Confession is on Thursday. Bring small bills.'],
  seller: ['Umbrellas. Ten dollars. It is raining, so twelve.', 'The umbrellas are fine. The rain is defective.', 'I sold your father one. He wanted his money back, on principle.'],
  poet: ['I have been protesting for nine years. I forget what the first one was.', 'Hale sent me a sandwich once. I ate it critically.', 'We need change. Have you got any?'],
  drunk: ['I have a system. The system is that I live here now.', 'I was up eleven dollars in March.', 'That machine is due. It told me.'],
};
