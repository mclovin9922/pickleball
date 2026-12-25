// Everybody you can meet. Each line: name | f or m, with o for old and y for young | what they do | what they warm to
// (k kindness, w business, j a joke) | what they would run well for you | the biggest load they buy, ! if they are not what they say | two things they say.
const LIST = {
  t0: `Nadia Fenn|f|Sews in the window of the laundry|k|home||I can see the whole street from here. The street does not know that.|Bring me that coat. It is not a coat, it is a cry for help.
Tomas Reel|m|Drives a cab that was once yellow|j|guard|corner|I have driven priests, killers and one goat. The goat tipped.|Meter is broken. It has been broken in my favor since spring.
Dolly Pruitt|fo|Sells papers she has already read|w|page||Page four, love. That is where they hide the real things.|I had your face down as page nine. Do not disappoint me.
Benny Shaw|my|Says he works at the docks|w|stock|regular|I know nine people who want what you have. Ten, on a Friday.|I have never been arrested. I have been invited in.
Gil Mercer|m|Looking for a good time, very politely|j|abroad|bulk!|I buy big and I never haggle. My friends say that is suspicious. I have no friends.|So how much would you say you move? Roughly. For my own interest.`,
  t1: `Pearl Osei|f|Keeps the books for four restaurants|w|books||Every restaurant has two sets of books. The good ones have three.|Numbers never lie. That is my job.
Hector Bly|mo|Doorman, thirty years, same door|k|guard||You learn a man by how he treats a door.|I have held this umbrella over two mayors. One deserved it.
Coco Marchetti|fy|Knows every party and who is paying|j|page|regular|You look like you know somebody. Do you? Do you know anybody?|I was asleep by nine once. In 1971.
Wade Pullman|m|Used to sell pianos|w|stock|bulk|People hide everything in a piano. That is how I got started.|Heavy things need quiet men. I know several.
Ruth Kessler|f|Always reading the same page|k|rent|regular!|I am only reading. Go on with whatever you were doing. Slowly.|You would not mind saying that again, a little closer to my handbag?`,
  t2: `Ivo Strand|m|Runs the ferry, mostly on time|j|abroad|regular|The river is nine feet deep. I know because of Gerald.|I have never lost a passenger. I have misplaced some.
Mabel Quist|fo|Owns the building that owns the building|w|rent||I raised the rent once. I did not care for how much I enjoyed it.|You fix a roof before it rains. Nobody listens to me, and they are all wet.
Dex Harrow|my|Fixes engines that were never broken|w|stock|bulk|Quiet boat, quiet crew. You bring the noise.|I can have it on the water in eight minutes. Nine if we talk.
Lucille Ames|f|Teaches piano to rich children|k|home||The trick is to praise the pause.|They all play the same waltz. I hear it when I sleep.
Frank Tully|m|Fishing, with no bait|j|guard|bulk!|Never caught a thing. It is about the patience. And the notes I take.|Do you come down here often? Which nights, would you say?`,
  t3: `Beatrix Lowe|f|Gives dinners people are afraid to miss|j|page|regular|I seated two enemies together. Best soup course of the year.|Never apologise at a party. It makes the fish nervous.
Augustin Rhee|m|A private banker, very private|w|books||Money is shy. You have to let it come to you.|I do not ask where. I ask how often.
Old Mr. Finch|mo|Gardener to six houses|k|rent||They planted roses over it. I did not say what. I said they planted roses.|You can tell a house by its drains.
Selma Drake|f|Drives fast, for people in a hurry|w|abroad|ship|I have done it in four hours. I am told that is not possible.|You pack it. I will not ask why it is ticking. Is it ticking?
Colin Abbott|m|New in the neighborhood|k|firms|ship!|I moved here for the schools. I do not have children.|I would take all of it. Every bit. I would just need to see your face when you say yes.`,
  t4: `Viola Tennant|f|Ran three hotels and buried a fourth|w|firms||A hotel is a hospital for people who are fine.|I sacked my own brother twice. He was grateful the second time.
Mickey Sands|my|Beach by day, boats by night|j|stock|ship|See that yacht? I do not either. That is what I am paid for.|The sea does not ask questions. It is the best thing about it.
Judge Harriman|mo|Retired, from the bench at least|w|guard||I sentenced four hundred men. Six of them send cards.|The law is a fence. I used to sell the gates.
Oona Blythe|f|Paints portraits of people as they fear they are|k|page||Hold still. No, your real face.|I painted a senator once. He bought it so nobody else could.
Sir Percy Vane|m|Has a title, and very new shoes|j|books|ship!|One simply adores crime. As a topic. Do go on.|My people are in, ah, land. And sea. And listening.`,
  t5: `Magnus Orlo|mo|Sold his country. Got a good price|w|abroad|ship|I had an army once. The uniforms were the expensive part.|Everyone here has retired from something they will not name.
Celeste Duval|f|Fourth wife, first in line|j|books||He says he will outlive me. We have a small bet.|I have worn black since April. It is practice.
Brother Anselm|m|The island priest. Hears a great deal|k|home||I gave a man six hundred Our Fathers. He asked if he could pay cash.|I sleep well. I am the only one here who does.
Tilda Frost|f|Security for people who need it|w|guard||Eleven cameras, and the only thing they have caught is a pelican.|If I am smiling, get down.
Rex Calloway|m|Says he is in shipping|j|stock|ship|Shipping what? See, that is why we get on. You asked and then you stopped.|I like you. I liked the last one, too.`,
  bell: `Maud Tench|f|Counts crates on the harbor|w|stock|bulk|Two hundred came in. I wrote one hundred and ninety. Everybody ate.|Rain keeps honest folk indoors. Lovely weather for us.
Alfie Crumb|my|Bare-knuckle, undefeated on Sundays|j|guard|corner|I won a ham. I fought a man for a ham.|The other fella had a good jaw. I have it now.
Winifred Hale|fo|Runs a boarding house with rules|k|rent||No smoking, no shouting, no dying on a Thursday.|I have thrown out bishops.
Ned Sorrell|m|Paper boy. He is forty|j|page||Extra, extra. It is the same as yesterday.|I had one scoop. They put a picture of a horse on it.`,
  eska: `Isla Roy|f|Weaves, and says very little|k|home||Mm.|You came back, then.
Hamish Dunn|mo|Shepherd, and not only of sheep|w|abroad|regular|There is a path over the moor. It is not on the map, and neither am I.|The dog likes you. The dog has been wrong.
Fergus Pike|m|Distils something in a shed|j|stock|bulk|It is good for the chest. It is also good for the tractor.|I cannot see after the second glass. After the third, I do not mind.
Morag Gunn|f|Post office, bank and court|w|books||You will want form nine. I am out of form nine. I am always out of form nine.|I opened it by accident. I have a lot of accidents.`,
  doru: `Katya Ilk|f|Foreman of the night shift|w|firms||The machine takes a finger a year. We hold a raffle.|You want it by Friday? You will have it by Friday. Do not ask which.
Old Pavel|mo|Feeds one pigeon|k|home||His name is also Pavel. It causes confusion.|I built that chimney. It leans. So do I.
Yuri Stann|my|Trades in shoes, and other things|j|stock|bulk|Left shoes on Monday, right shoes on Thursday. That is how you keep a customer.|I can sell snow here. I have done it.
Vera Moll|f|Reports on the meetings|w|page|regular!|I write down everything. It is only a hobby. The ministry likes hobbies.|Say it again, comrade, with your full name.`,
  pent: `Rosalba Vale|fo|Widow. It suits her|k|rent||He fell down the stairs. We did not have stairs.|Sit. Eat. Then we will see if you leave.
Enzo Bruni|m|Sings at funerals and debts|j|page|regular|I cry on command. It is two extra for sobbing.|I have a cousin for that. I have a cousin for everything.
Carlotta Fazio|f|Olive oil. Twelve trucks of it|w|stock|ship|You would be surprised how much oil people do not put on salad.|My mother ran it from her kitchen. I have an office. She was better.
Nino Greco|my|Scooter, sunglasses, no job|j|guard||I follow you because I am going the same way. Everywhere.|I can be there in four minutes. I drive on the stairs.`,
  morv: `Greta Horn|f|Rings the bells for no reason|j|home||There is a reason. They do not want to hear it.|One for a birth, two for a death. Three means I was bored.
The Miller|mo|Has not milled since the war|w|stock|bulk|Nobody looks in flour. It gets in the eyes.|What war? You will see.
Liesl Brandt|f|Hotel keeper. Eleven rooms, ten keys|w|firms||Room seven is not available. Room seven is never available.|The guests come for the quiet. Some stay for it.
Emil Kross|m|Woodcutter with clean hands|k|guard|regular!|I cut the wood. With the axe. As woodcutters do.|How interesting. And what is it kept in?`,
  tama: `Josephine Lune|f|Sails where the coast guard does not|w|abroad|ship|The coast guard and I have an understanding. He is my uncle.|You see weather. I see cover.
Desmond Fry|m|Radio man. Never off the air|j|page||This one goes out to a man in a very bad hat. You know who you are.|I have said your name on the air twice. You are welcome, or sorry.
Auntie Bell|fo|Feeds whoever is standing there|k|home||You are thin. That is not a question.|I raised nine. Four were mine.
Marcus Teal|my|Mangoes on top|w|stock|bulk|The top layer is always fruit. The top layer is an art.|My grandfather swam it. I have a motor. We call that progress.`,
  ilva: `Dr. Anke Senn|f|Prescribes, very quietly|w|stock|ship|It is legal here on Wednesdays, between two and four.|I have never lost a patient. The paperwork is excellent.
Matthias Lind|m|Apologises for a living|k|page||I am so sorry. I will be with you in a moment. I am so sorry.|The minister regrets it. I wrote the regret.
Ingrid Vos|fo|Watches the watchers|j|guard||Camera nine is asleep. He works nights, the poor thing.|You were four seconds late today. I was worried.
Karl Weiss|m|A tourist. Has been for six years|j|books|bulk!|I love it here. The clean streets. The clean suspects.|Smile. For my album.`,
  orse: `Marit Solberg|fo|Mends nets and marriages|k|home||The knot is always in the same place. In both.|My husband is at sea. He is eighty. He is hiding.
Jonas Vik|my|Guts four hundred fish an hour|j|stock|regular|I dream in fish. They are kind in the dreams.|Nobody checks the cod. Would you?
Astrid Falk|f|Harbor pilot|w|abroad|bulk|I know where the rocks are. That is worth more than the boat.|The sun comes up in March. We make a day of it.
Bjorn Ness|m|Chops wood at people|w|guard||I do not like you. That is not personal. Now I like you a little.|A man came to the door once. Once.`,
  khar: `Samira Hadd|f|Weighs gold by hand, to the grain|w|books||The scale is honest. I am the one you must watch.|You are carrying nine coins. One of them is not real.
Old Yusuf|mo|Tea, and forty years of gossip|k|page||Sit. The first glass is for you, the second is for me, the third is for the truth.|I heard you were dead. I said, he owes me for tea.
Rafiq Noor|m|Carpets with something in the middle|j|stock|ship|For you, a special price. It is higher.|Do not unroll that one here.
Leila Sabet|f|Leads the night caravan|w|abroad|bulk|The desert is a road. People who say it is not are buried beside it.|We leave at dark. We arrive before the questions.`,
  vesh: `Oksana Bell|f|Prima ballerina, retired by a door|k|page||I danced for the General. He clapped at the wrong places. We all clapped at the wrong places.|My knees know when a government is going to fall.
Comrade Dmitri|mo|Keeper of a museum with no visitors|j|rent||This is the tank we lost with. That is the tank we would have won with.|You may touch nothing. There is nothing.
Lev Antonov|m|Surplus, by the train|w|stock|ship|How many would you like? No. How many trains?|It fell off a lorry. The lorry fell off a train. The train is for sale.
Galina Petrov|f|Runs the coat check, knows everything|w|guard|bulk!|I always check the pockets. For your safety.|Such a nice coat. Whose name shall I put?`,
  soll: `Bijou Laurent|f|Has never paid for a drink|j|page|regular|I am not with anybody. I am near everybody.|That man owns nine boats and cannot swim. I find it romantic.
Mr. Oberlin|mo|Manages fortunes, and the people attached|w|books||There are two kinds of client. The other kind is in room nine.|Tax is a kind of weather. We go where it is sunny.
Remy Castel|my|Croupier with very quick hands|w|stock|ship|I only cheat on Tuesdays. It is a union matter.|I can lose a card, a chip or a crate.
Delphine Roux|f|Sells villas to people in trouble|k|rent||It has nine bedrooms and no neighbors who will testify.|The view is extra. The fence is more extra.`,
  quil: `Mina Ito|fy|Wrote the elevator song. Regrets it|j|page||They play it at my mother’s building. She thinks I did it to her.|I have written a sadder one. It is for the stairs.
Jasper Hollow|m|Predicts markets with a cat|w|firms||The cat was right about copper.|The cat has asked not to be named.
Ada Lindqvist|f|Unlocks things, remotely|w|books|bulk|Your password is your birthday. It is everybody’s birthday.|I have never met any of my victims. They seem nice.
Theo Park|my|Delivers anything in nine minutes|k|stock|regular|I do not look in the bag. The bag has asked me not to.|Rain or shine. Mostly shine. The rain is indoors now.`,
  aste: `Countess Irina|fo|Has a palace and no heating|j|rent||We burn the lesser chairs in January.|My family has lost everything four times. One gets a rhythm.
Captain Orlov|m|Palace guard. Has not blinked since May|w|guard||(He says nothing. He says it for some time.)|Move along. (He says it kindly.)
Sasha Winter|fy|Skates messages across the river|k|abroad|corner|You have to go fast. If you stop and think, it is water.|I have delivered love letters to three brothers. It was the same letter.
Viktor Hale|m|Furs, icons, exits|w|stock|ship|Snow covers tracks. It is the only thing here that is free.|I can get you anything but warm.`,
};
const row = (at, x, i) => { const [name, w, role, tone, good, buy, a, b] = x.split('|'); return { id: at + i, at, name, sex: w[0], age: w[1] || '', role, tone, good, buys: buy.replace('!', ''), cop: buy.endsWith('!'), says: [a, b] }; };
export const FOLK = Object.fromEntries(Object.entries(LIST).flatMap(([at, l]) => l.split('\n').map((x, i) => { const p = row(at, x.trim(), i); return [p.id, p]; })));
