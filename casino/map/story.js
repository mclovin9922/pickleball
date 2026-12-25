// How it started, in each country, and who stands in the way of each city.
// A beat is [words, what the camera looks at, distance, height in degrees, turn].
export const LORDS = {
  bell: ['Dominic Hale', 'Judge Oriel Vance', 'Captain Marrow', 'Lucan Ashby', 'Edda Croll', 'Tobias Wren'],
  khar: ['Idris Kane', 'Judge Samir Dahl', 'Colonel Rusk', 'Leila Oran', 'Anton Vey', 'Mother Sabine'],
  tama: ['Rafael Soto', 'Judge Inez Calder', 'Captain Duarte', 'Beatriz Luna', 'Marco Valle', 'The Admiral'],
  aste: ['Konrad Varn', 'Judge Elsa Thorne', 'Marshal Lind', 'Otto Kessel', 'Greta Holm', 'The Old Baron'],
};
export const WHAT = ['collects every rent in the Flats', 'sells verdicts in Midtown', 'decides which boats the police see in Riverside', 'owns the land under the Heights', 'owns the newspapers in Crown Point', 'keeps the last seat on the Island'];

export const ORIGIN = {
  bell: { beats: [
    ['{prov}. It was raining the day you were born here, and it has not really stopped.', 'mid', 40, 13, -.35],
    ['Your father worked the docks for thirty-one years. When the men wanted fair pay, he was the one who said so.', 'water', 24, 15, .2],
    ['They found him in the harbour in November. The police wrote that he slipped.', 'water', 13, 20, .32],
    ['Dominic Hale paid for the funeral. He held the umbrella over your mother himself.', 'hq', 17, 15, -.2],
    ['You kept the receipt. Hale had bought the coffin two days before your father died.', 'home', 12, 17, .1]],
    ask: 'Hale sends for you. There is an envelope on his desk, and a job that goes with it.' },
  khar: { beats: [
    ['{prov}. Nothing grows here that somebody does not own.', 'mid', 42, 12, .35],
    ['Your family had a well. Forty houses drank from it, and nobody was ever asked to pay.', 'home', 18, 16, -.2],
    ['One summer, men came with a piece of paper. By evening there was a lock on the lid.', 'lot', 12, 19, .15],
    ['Your brother broke the lock. The judge gave him nine years. He lasted two.', 'work', 15, 16, -.3],
    ['Idris Kane bought the well, and he bought the judge. Every new year he sends your mother a crate of water.', 'hq', 17, 14, .12]],
    ask: 'This year Kane brings the crate himself. There is money under the bottles, and he says he could use you.' },
  tama: { beats: [
    ['{prov}. Everybody here lives off the water, one way or another.', 'mid', 40, 13, .3],
    ['Your mother ran boats at night. No lights, no questions, home by morning.', 'water', 22, 14, -.2],
    ['One night the harbour lamp was out. Four boats hit the rocks. Hers was the first.', 'water', 13, 19, -.3],
    ['Lamps do not go out by themselves. Rafael Soto wanted the route, and by Sunday he had it.', 'casino', 16, 15, .2],
    ['You were nineteen. You have carried your own lamp ever since.', 'home', 12, 17, -.1]],
    ask: 'Soto finds you on the pier. He is sorry about your mother, he says. He is holding an envelope.' },
  aste: { beats: [
    ['{prov}. Old families, old stone, long winters.', 'mid', 42, 12, -.3],
    ['You were born in a building the Varns had owned for two hundred years. So was your grandfather.', 'home', 17, 15, .2],
    ['One January they sold it. The heat went off first. The notice came after.', 'home', 11, 19, .3],
    ['Eleven people were still inside when the pipes froze. Your grandfather was one of them.', 'water', 18, 14, -.2],
    ['Konrad Varn sent flowers. The card was printed.', 'hq', 16, 14, .15]],
    ask: 'A week later Varn offers you a position, and an envelope for your loss.' },
};
/** What happens to the person who ran the city before you. */
export const ENDS = [
  { k: 'paid', name: 'Pay them to leave', does: 'They keep their name, and you keep your hands clean.', after: '{lord} took the money and the night train. Nobody was hurt. Some people noticed that.' },
  { k: 'ruined', name: 'Ruin them', does: 'Hand everything you know to the newspapers. Free, and slow to forget.', after: '{lord} was in handcuffs by breakfast. The photographs were very clear.' },
  { k: 'buried', name: 'Make them disappear', does: 'Free. The city pays you more, out of fear.', after: '{lord} went for a walk on Thursday. The city has stopped asking where.' },
];
export const REIGN = (d) => { const n = (k) => d.filter((x) => x === k).length; return n('buried') >= 3 ? 'People lower their voices when your car goes past. You became the thing you came to end, and it worked.' : n('paid') >= 3 ? 'You bought it, city by city, and almost nobody bled. Those you paid are still out there, counting.' : 'You pulled them down one at a time, in daylight, and let everybody watch.'; };
