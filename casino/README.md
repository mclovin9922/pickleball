# Clean Money (working title)

A life sim. You make a character, spin for one of 36 jobs, and play a short game for every shift and every crime run until you have $100,000. Then you quit for good and climb, by homes, status and companies, to a trillion. It shares this repository with Pickleball Showdown but no code, and it is **not** included in `tools/build.js`, so it never ships in the pickleball app or site.

- Play: `npm start` in the repo root, then http://localhost:8080/casino/
- Rule, odds and puzzle tests: `node --test "casino/tests/*.test.js"`
- Economy test: `node casino/tools/sim.js [weeks] [lives]`

| Folder | What is in it |
|---|---|
| `engine/config.js`, `jobs.js` | Every number: jobs, pay, tax, bills, crimes, property, stocks, evenings, life events |
| `engine/life.js`, `casino.js`, `puzzles.js` | The rules, casino games and puzzle makers. No DOM, seeded randomness |
| `engine/family.js`, `fate.js` | Partners, marriage, a child; stress, forced sales, the loan shark, heirs |
| `engine/trade.js`, `ui/trade.js` | Drug business upgrades, the room that shows them, arrested runners |
| `engine/biz.js`, `ui/biz.js` | Running a company: sliders, forecast, upgrades, decisions, books |
| `engine/turf.js`, `ui/turf.js` | Rival crews, districts, raids, the compound |
| `engine/box.js`, `ui/box.js` | Boxing: training, contracts, the ladder, the belt |
| `engine/self.js`, `ui/you.js` | Background, traits, skills, life goals; the You and People screens |
| `engine/people.js`, `story.js`, `tales.js` | Eight regulars and their trust; daily choices and street encounters; the stories themselves, as data |
| `engine/career.js` | Ranks, promotions, being fired, finding other work |
| `engine/heist.js`, `racket.js`, `ui/crew.js` | Heists; crime rackets, product lines, washing through companies |
| `engine/market.js`, `estate.js`, `kin.js`, `ui/wealth.js` | Stocks and shorts; rentals; dates, partner's career, children |
| `engine/page.js` | Posts, followers, sponsors |
| `engine/politics.js` | Influence, laws, gifts, the criminal record, the election |
| `engine/world.js` | The presidency: orders, allies, clients, wars, revolts |
| `engine/era.js` | After the last country: chains or the new order, old age |
| `ui/world.js` | The capital, the war room and its map, the new order |
| `engine/empire.js` | Motion, status buys, companies, credit, deals |
| `ui/main.js`, `street.js`, `avatar.js`, `art.js` | Screens, the five districts, the character, casino art |
| `engine/law.js`, `score.js`, `prison.js`, `ui/jail.js` | Charges, court, probation; one-night crimes, contracts, police heat, lieutenants; prison and the way out |
| `engine/house.js`, `ui/house.js` | Mines, towers, crash, plinko, dice, keno, hi-lo, the races and the sports book |
| `ui/quick.js`, `ui/ring.js`, `ui/worksite.js` | Shift games of about ten seconds; boxing drills and the fight; juggle, trace, match, stack |
| `ui/games.js` | The older shift games, themed per job, and the runner for all of them. `peek.step()` lets a test play them |

## Who you are

- A background, two traits and a goal, each trait a bonus and a cost. Four skills (charm, brains, nerve, hands) grow with use and set the odds in stories. Reaching a goal earns another trait. A life saved before this is asked once.
- Eight people keep a trust score. They ring, ask, remember, and do favours. Most days bring a choice, and some come back days or weeks later. A marker on the street is an encounter.
- Good shifts and a happy boss lead up seven ranks, from new hire to partner at 3.6 times the pay. An evening hour can be spent looking for other work.
- From Senior a week averaging 80% pays a bonus of 5% to 30%, and you choose one path for that job: more pay, a four-day week, or cover for crime. From Supervisor your team can work one to five shifts a week for you, at 80%. A raise (6%, up to five) can be asked for every 28 days. The rank you quit at adds 2% a step to company profit for good.

## The wider city

- Heists: watch, buy the kit, turn an insider, rehearse, bring people who trust you, then play two or more games in a row. Preparation and play both count.
- Rackets: eleven, opened by steps built in the whole criminal business, up to four sizes, run quiet, steady or hard. A second product can run beside the first at 60%.
- Companies can wash dirty cash through the till for a 12% fee. The more they wash, the likelier an audit.
- Companies also have a selling plan, one-off projects and partners that lift each other. Rentals can be renovated, priced and handed to an agent. Tenants sign for twelve weeks, and the better they pay the more trouble they are. Plumbing, solar and a front desk are permanent work. Three of a kind pay 8% more and six pay 15%. Prices move between 78% and 132% of normal, and about one Monday in six a broken one is auctioned at 25% off. Twelve stocks have cycles, news that is right 72% of the time, and bets on a fall.
- Partners have tastes and a career. Up to three children grow up, go to school, and can work with you or carry on.

## Working for it

- Most shift games take ten seconds or so, and no game repeats inside a working week.
- **Your account (paper version).** `ui/account.js` keeps the life with the player's Claude account as well as in the browser: `data/users/<id>/street` is the life, `street-lives` the past ones, `copy-0` to `copy-9` earlier copies. It never writes over a save this browser has not seen; two lives that both moved on are put to the player, and the other is kept. Only people who can write to the page's store get it (its owner and their organization); everyone else keeps saving in the browser.
- **The ends of the road (paper version).** Walk off the left side of town for the airport, off the right for the prison (`ui/zones.js`; `s.where` says which map you are on).
  - The airport is open to look at; flights start once you pick a specialty at the end of chapter two (`engine/abroad.js`). Each of the 13 countries has its own town with a hotel, a freight office (smuggling routes, paid on Mondays, sometimes seized), a trade hall (an office there lifts every company you own), a villa agent (rentals sold nowhere else), a bar and an antique shop. The way home is free. You sleep in the hotel, and shifts at home do not wait.
  - North is the Capital (`engine/capital.js`): City Hall stamps smuggled goods and holds a weekly vote, the courthouse clears records and takes a lawyer on retainer, the Gala Hall finds donors, police headquarters shows and loses files, and the private club opens by invitation. South is the Harbour (`engine/harbour.js`): boats to land, a night market two nights in five, rumours and a stall at the fish market, boats that sail without a passport, and a floorboard in the lighthouse. `ui/doors.js` is what every door in both does. A prison escape ends in a choice between the airport and a boat.
  - At the prison fence, Marlow Quill gives you a number. Call it from Contacts and headquarters gets prison runs, one a week (`engine/fence.js`): a phone, a parcel, a laundry van. With a lock-up or bigger, the big shipment sells three to seven days of your stock at three times the street. Marlow's trust opens contracts to bring inmates out, three new names a week, up to a life sentence. How well you play decides whether you are paid, lose the goods or go inside.
  - Every country has its own trouble. Own something there and stay away more than two weeks, and somebody may move in. Nothing there pays until you face them, talk them down or pay (double by wire). Every fourth week of ignoring it costs you a route, a villa or the office.
- The sports book and the horses only open on the big nights, every fifth day (paper version).
- Monday to Friday is a shift a day, and every running crime needs its run every day. Pay is 60% of the rate for turning up, the rest for how well it went, and 10% on top for a perfect shift.
- Wages arrive Friday, after tax. Bills are due Sunday night. Solid work leaves $200 to $650 a week, more in the top jobs. Bills stay level; only your home, things, pets and fines change them.
- Short on Sunday: gamble, sell or borrow that night, or take a notice. On the third in a row, whatever you own is sold, cheapest first, until the bills are covered.
- Monday rolls busts, loan interest, rent, breakages, companies, deals and the market.

## Homes and the casino

Five homes, each in its own district with its own casino. The home sets the most you can bet on one round: $500, $2,500, $12,500, $50,000, $250,000. The down payment comes back when you move. Dirty money only comes clean by being bet, so the limit also paces laundering.

## Freedom

Quitting needs $100,000 clean. It ends shifts for good, a crew makes crime runs (80% of the rate), and stocks and companies open.

## Motion and the road to a trillion

- Motion is status: homes and 19 things to buy (a suit up to a foundation) add it, and a night being seen adds a temporary buzz of up to 20%.
- Ten levels. Each lowers loan interest (2% down to 0.5% a week), multiplies the casino limit (up to 20,000 times), and discounts status buys and companies (up to 25%). Resale is always below the best discount, so flipping never pays.
- The food truck needs no Motion and is the one business you can own before quitting, and only one of it.
- Eleven kinds of company, five of each, averaging about 14% of their price a week before tax. Each kind needs a Motion level, so status is a required purchase, not decoration.
- Credit runs up to 40% of what your companies cost. Miss the interest and it grows; past 70% the bank seizes the smallest.
- Milestones from $100,000 to $1T.

## At the tables

- Tap a chip, tap the felt, press the big button. The button then repeats the same bet. The gold chip reads DIRTY while you hold less dirty cash than the limit, and bets all of it; otherwise it reads MAX and bets as much as the limit or your money allows.
- Apart from roulette numbers and the war code, every game leans to the player by 2.5 to 3%: roulette, slots, baccarat, blackjack played well, and the side bets. War is won 60% of the time at even money, a 21% edge. A tester's code (`CHEAT` in `engine/config.js`, typed under You) makes it 75% at 100 to 1. On zero every outside roulette bet pays double. A number pays 48 to 1 on a 1 in 37 chance, a 32% edge. Numbers and outside bets each have their own full limit. On the slots any pair pays, so 51% of spins win. Blackjacks pay 9 to 4. Baccarat pays 1.09 on player, 1.03 on banker, 9.8 on a tie. Winning a war pays both bets.
- Win more than 40 table limits in one night ($20,000 at Lucky's, more at each better casino and with Motion) and the casino calls you an advantage player: you keep the money and it will not deal to you again until tomorrow. Separate visits in a night add up. The tester's code is let off.
- Rakeback: 20% of a losing week at the tables is paid in clean cash on Monday. Wins and losses in the week are netted first.
- Roulette spins full screen; the ball lands in the number the engine drew.
- Blackjack side bets have their own limit, half the table limit each, outside the round's limit, and need a main bet. Pairs, on your first two cards: 27 to 1 for the same rank and suit, 13 for the same colour, 7 for the rest. A flat 25 on any pair would pay the player 92% a hand. Straight, on your two and the dealer's first: 30 to 1.

## Your page

- One post a day, from home. Safe: 3 to 8 followers. Risky needs a crime running: 15 to 25, with a 10% chance of going viral. Viral is even odds of 500 to 1,000 followers or a bust, which closes one operation, takes its cash, and puts its fine on the next two Sundays' bills.
- Sponsors sign at 100, 1,000, 2,500, 5,000 and 10,000 followers: a bonus of $1,000, $5,000, then $10,000 each, and $100 to $500 a week. At 100,000 it is $1M and $50,000 a week; at 1,000,000, $50M and $2M a week.
- Every post also gains a share of the followers you already have: 0.3 to 0.6% safe, 0.5 to 0.8% risky, 3 to 6% viral. Fights add followers too.
- The weekly fee replaces the last one.
- A post a day reaches 1,000 / 10,000 / 100,000 / 1,000,000 followers in about 20 / 72 / 142 / 215 weeks playing safe, or 3 / 16 / 50 / 88 taking risks, with about 28 busts on the way.

## Boxing

- One drill a night, one hour: mitts (speed), heavy bag (power) or slip line (guard). Each is eight pads in three seconds: the middle scores most, and a tap that hits nothing costs a quarter of a pad. Better work adds more; gains slow towards 100. Your rating is the average of the three.
- After the first session a contract arrives every fifth day (`EVERY`): fight it by hand, go on the odds, or turn it down. Half pay for a loss, 20% extra for a knockout. Being knocked out costs the next card.
- Six rungs of three wins, then the title. A loss sets you back a win. Purses run from $300 to $1M, and a following adds up to half again. As champion every card is a defence: $500,000, 7% more each time, against better and better opponents. Losing the belt means winning it back.
- From Club pro up, one contract in five comes with a fixer: three times the purse, in dirty cash, to lose. It counts as a loss (a champion loses the belt), and 12% of the time the commission notices: a fine of half the bribe, four weeks out, and a bust on your record.
- Or take the bribe and win. You keep both, and within two to four days his people arrive: give it back, or hold the door in a short game (your rating and any compound guards help). If they get in they take one and a half times the bribe, dirty money first, and you miss three weeks. No fixer calls for 12 weeks after.
- A professional trainer costs $15,000 once and works your weakest side every night, at a solid 75%, with no game and no hour spent. A session of your own that night replaces it.
- The career adds Motion (1 up to 85, then 3 a defence to 160), followers with every fight, and 1 influence a week while you hold the belt.
- There is no boxing in office, and a career ends with its boxer.
- In simulation a dedicated boxer wins the title around week 37 to 48, and reaches politics around week 83 to 92 instead of 122.

## People

- Hold either side of the character (or an arrow key) to walk; a tap on a building goes straight there.
- From Local face, being out can lead to meeting someone: a night out 30%, being seen 35%, the gym 15%, a walk in free time 20%, once a day. Mood must be 40 or more.
- A bond of 0 to 100 fades 2 a day, 3 more when mood is under 40, 6 more below the status they met you at. Date nights and evenings in restore it. At 0 it is over.
- At the next Motion level, with a bond of 50, you may marry: half the tax and 10% more weekly income. The level after that brings a child, for another 10% off.
- Divorce takes half of clean money, stocks and credit, and every second company, possession and property, dearest first with you keeping the first. Dirty money is untouched.

## Crime, court and prison

- Eight one-night crimes, one a night, from shoplifting to a drug run. They pay in cash or dirty money, need a skill, raise police heat and carry their own sentence. Contract killing pays the most and carries life. Heat falls 3 a day and makes every bust likelier.
- Lieutenants run rackets: more money, less risk, and they keep going while you are inside. A sergeant can be kept on the payroll.
- Being caught books a charge, and the heaviest one goes to court at once. A small first offence can end in eight weeks of probation. Otherwise fight it with one of three lawyers, plead for 60% of the term, or give names for 25% and be known for it. Drugs carry up to ten years or so, guns more, murder life.
- Inside, a turn is a season and passes as one week outside. Each turn has two actions: honest work (needs good behaviour), a hustle (needs infamy, and draws the guards), weights, friends, the canteen, or a visit. Good behaviour shortens a term; a search lengthens it.
- Life never ends by waiting. At full infamy you can fight Deacon Pryce to lead the yard. With six allies, five shivs and the keys you can start the riot, three quick games in a row that end in escape or the hole. Outside you are wanted until you buy new papers for $150,000. Grow old inside and the heir takes over.
- About five weeks outside for a two-year plea, nine for five years, seventeen for ten, and around fourteen seasons to break out of life. Nobody in office is charged.

## The operation

- Four upgrades, bought under Side jobs. They cost far less than they earn and carry over between products, but a bust strips them all. With runners a bust costs one step of Quantity instead. The compound always stays.
- Quantity: 1.75 to 18 times the product, and 1 point more bust chance and a bigger fine per step. Quality: 1.3 to 2.5 times the price.
- Automation does the making and packing. Runners do every drop, guns included, for 15% down to 10% of the take. With both, a drug business needs no shifts at all.
- With runners a bust costs the week's cash and puts one of them in a cell. Pay the lawyer (a full day's take, at least $1,500) and they stay quiet. If not, they talk 30%, 20% or 12% of the time, by how good your runners are, and it is a normal bust: record, fine and stress. Better networks halve, then quarter, the chance. A viral risky post is the exception, since that is you on camera.
- In an earlier balance, scripted players quit around week 30 with no upgrades, 23 buying size alone (usually with a record), and 24 with runners early (34 in 60 with a clean record).

### Running a company

- Every kind of company has four sliders (price, output, marketing, staff pay) shared by all its locations, and a live forecast of customers, output, profit and reputation. At the starting settings a location makes exactly its listed weekly profit.
- Each kind reacts differently: `elastic` to price, `buzz` to marketing, `care` to staff pay. Good settings earn up to about 25% more on day one, and nearly double the untouched sliders once upgraded.
- Reputation drifts towards what the settings deserve, so squeezing pays now and costs later. Demand wanders between 60% and 140% week to week.
- Six upgrade tracks of five steps cover every location. A step costs 0.4 to 6 times one company. All thirty make about seven times the plain profit. They count in your worth, and go with the last location sold.
- Management step 3 can set the sliders every Monday, within about 5% of the best long-run settings, ignoring this week's demand.
- About one Monday in three a company needs a decision by the next Monday. The free answer is taken if you give none.

### Rivals and the compound

- Walls, guards and lookouts defend the business. Walls fight only at home, guards also take districts, and lookouts cut the chance of busts and raids by up to half.
- Five districts belong to five crews. Taking one is one move a week, paid up front, at odds set by your guards against their strength. Each adds 15% to drug takings, and any move makes a raid likely.
- Raids start once Quantity reaches the lock-up: about 7% a week, plus 1.5% a district. Defend it yourself in a short game (turn back 60% to win) or leave it to the guards' odds. Losing costs the drug cash and a district, or a step of Quantity if you hold none. A defence three times stronger than the raid settles it without asking.
- Taking office closes all of it for good. Dirty cash already made can still be washed.

## Power

- Politics opens at $1B and the Motion of a household name, and stays open. Its prices are a share of what you are worth, so they never stop mattering.
- Influence runs to 100: a campaign gift and a gala each week (+2 each), 100,000 followers (+1 a week), and 5 for each law passed. Now and then a gift arrives: a status item, a company or cash.
- Eight laws, one bill at a time, voted on after three weeks. Odds are 45% plus 0.4% a point of influence, plus 15% for leaning on the undecided. They change company profits, tax, ownership limits, interest, table limits, estate tax and accusers.
- With three laws and 100 influence you can run. The four-week race costs 3% of your worth from 72% in the polls with no record, 8% from 40% if it was expunged, and 18% from 28% with it open. Every bust counts towards the record. Expunging costs 6% to 12% of your worth. After any bust, accusers come about one week in six: pay, or deny and risk 10 points.
- In office the state pays your bills and the street becomes a road of government buildings, with the casino still on it. Three orders a week, up to five as you grow, one per country. Win countries over, ally, buy, undermine or invade them. Countries are invented.
- Grabbing land raises world alarm, and at 55 others attack. Once a week you can lead a battle, a short game that moves the front from -10% to +16%. Then the armies move it again on Monday. Held countries can revolt, mostly under 50% approval. At 0% approval you are removed, half your holdings leave, and you can run again.
- Holding all thirteen makes you ruler of the world, and you choose what follows. You can put it off, but a revolt takes the choice away until you hold them all again.
  - Chains: ten times the tribute, then a revolt in 3 to 5 weeks kills you. The heir is banished, so the line ends.
  - A new order: companies, stocks, rentals and all but $100M are given away, you leave office, and 0.5% of what every country earns (about $10B a week to start) is yours for good. Paying for projects makes countries earn more. Old age comes some time after week 110 of it, and the heir takes over the lot untaxed.
- If you die in office, an heir keeps the chair with 20 less approval.
- The scripted player passes $1B around week 95. In an earlier balance it entered politics around week 110, takes office around 134 and rules everything around 185. A trillion arrives around week 153, inside that.

## Saves

- `ui/store.js` keeps the current life in this browser, a copy from the day before, and a list of past lives. Each open copy of the game signs its saves, so an old tab cannot overwrite a newer life: it stops and offers to load the newest. A save that will not open falls back to the day before, and is never silently replaced.
- Every life that ends gets a death card with the cause and what led to it. If a life is gone and is not under Past lives, it did not die: the browser lost its storage.

## Failing

- A clean crime run costs no mood or stress. Being caught costs 25 mood and adds 30 stress (never past 90 from a bust alone).
- An evening is three hours. Nightly activities, at home or out, take one to three and can each be done once a night. Weekly ones work once a week and do far more for mood and stress. Better homes add a fire, a pool and a private chef.
- Mood falls nightly, and further with gambling losses, heavy debt, a shark, lost collateral, divorce, or over a week without company. Under 30 it builds stress; at 100 stress you die (about two weeks at rock bottom). A mood of 50 heals it.
- If a forced sale does not cover a debt, a loan shark lends 1.25 times it plus $300, and wants 1.5 times that in four weeks. Refuse and that life ends. Default, or go broke again first, and he comes for you.
- With a child you carry on as them: everything left passes on, less 40% of the clean cash. Crime, dirty money and the shark's debt do not.

Company profits are taxed at 20%, so marriage still matters after quitting.

A scripted player in `engine/bots.js` (`mogul`) is free around week 21 and a trillionaire around week 153, helped by the laws it passes. It takes every deal, and never uses credit or gambles beyond washing cash.

This replaces the V1 spec's economy.

## Chapters (private build)

`chapters.html` is the same game with `data-saga` on `#app`. It has its own save slot (`clean-money-chapters`) and sets `s.saga`; without that flag every hook in the shared engine does nothing, so `index.html` plays as before. To publish it, serve `chapters.html` as `index.html`.

- **Calendar:** 2 weeks a season, 4 seasons a year (56 days), starting at 21. Seasons change odds through `mod()`. Children age on the same calendar.
- **Six chapters:** The Flats, Midtown, Riverside, The Heights, Crown Point, the island. Any three of five goals bring the knock; one can be bought. Then path or specialty, test, headquarters, people, plan, and a jump of 7 to 9 years (`engine/saga.js`, `engine/memories.js`, `ui/saga.js`). Homes are a free choice; the headquarters is the gate and sets the betting limit.
- **Paths (`engine/paths.js`):** nine, each with three specialties of three stages: pick jobs, plan them, then do them yourself, pay, send someone, use a secret or ask a friend (`engine/ops.js`). Stage two adds a team who hide things; stage three adds five powers to keep happy.
- **Chapter 6 (`engine/table.js`):** thirteen countries, six others at the Table, and your health as the clock. Endings: `throne`, `free`, `passed`, `chair`, then an epilogue. An heir starts in the Flats with the fortune in trust.
- **Pace:** 27 scripted lives, one per specialty, all reached the Table after 22 to 53 weeks played and won it after 32 to 63.

## Rooms

The walk-up is a room, not a dashboard (`ui/room.js`), and every building on the street has an inside (`ui/places.js`). Objects in a room open the panels; `WHERE` says which building a panel belongs to, and `ACT.go` in `ui/main.js` walks there first. What is in your pocket (bills, contacts, your page, you) opens anywhere. Prison, the run and the presidency keep their own screens. Homes above the walk-up still use the street screen.
- **Prison:** one day inside is a season outside.
- **Roulette:** 48 to 1, but 12 numbers a spin at most. Riverside limits are $2,500 to $7,500 by house.

## The paper town

`paper.html` is the chapters game in a cut-paper, stop-motion skin with its own save (`clean-money-paper-life`). `data-paper` on `#app` turns it on; without it nothing changes.

- `ui/kit.js` cuts card: rough edges, grain, printed patterns, shadows. `ui/cast.js` turns a character's look into a paper puppet in profile, three frames for walking. `avatar()` returns these on the paper page.
- One city for the whole game, on one street you walk left and right (`ui/plan.js`). In a line: Capital, Airport, the town, Harbour, Prison; walk off the end of one and you are in the next. `ui/zones.js` and `ui/town.js` draw them. The buildings, lamps, road, park, statue and skyline get grander with every chapter and with what you pay for (`looks()`); `ui/facades.js` paints the buildings and street furniture once each. Drawings turn into plain images when finished; live canvases made walking slow.
- `ui/decor.js` paints the wall and floor of each room as one sheet. `MORE` in `ui/cast.js` lists every choice in the character maker (`designPaper` in `ui/main.js`); saves without those fields still work.
- `ui/cut.js` gives the drawn rooms a rough card edge. `paper.css` goes over `style.css`.
- You walk by tapping, holding or using the arrow keys. Jail and the government road still use the old one-line street.

- Every building opens. Main ones are labelled and one tap goes in; the rest have no label, you walk to the door. `engine/venues.js` says who is behind each counter, `ui/venues.js` draws them.
- `engine/shops.js` and `engine/goods.js`: things you buy stand in your home. The pawn shop buys and sells at prices that move, with a rare underpriced find now and then. `engine/nights.js` and `ui/scenes.js` are the cut scenes.
- No day can be skipped. Bed opens at 6 PM or once your free hours are used up (`canBed`); before that you can sit for an hour at a time.
- Wages come on Friday. Runs, scores, heists, contracts, purses, tips and sponsor bonuses go into `s.pot` (`owe`) and are paid on Monday (`settlePot`), after the bust check. A bust takes that trade's share of the pot too (`seize`).
- Progress does not wait on the calendar: no set-up days, cooling-off periods or offer deadlines. Steps cost hours of the evening instead.
- The casino is one floor (`ui/gaming.js`): all 14 games have their own table or machine, and `H` in a room in `ui/inside.js` makes it deeper than the screen. The high-limit room opens after 100 bets and 40 table limits' worth of betting (`HIGH`): limits are 5 times higher inside, and card holders may win 2.5 times more in a night before being asked to leave.
- `engine/events.js`: every fifth day brings a main event (title fight, cup final, derby, big game) to watch or bet on, up to 5 table limits, on the same day as the fight card.
- `engine/apps.js`: each phone app comes from a building, and goes on the phone the first time you walk in. Map, Contacts, Bank, Family, Goals, News, You and Settings are there from the start.
- `engine/clock.js` turns the day: 20 real seconds an hour (40 if slowed), paused in menus and shifts. Be at work by 10 AM; after that pay is docked, and after 2 PM the shift is gone. Shops keep hours, thieves come out after 11 PM in the first three towns, and at 3 AM you fall asleep where you are. `s.clock` is only set on the paper page, and lives without it play as before. `ui/dial.js` draws the dial.

## The map test

`map.html` is a separate test of a new look: one city at a time, seen from above in 3D. It has its own save slot (`clean-money-map-2`) and its own small economy, and borrows the rooms, characters and engine without changing them.

- `map/layout.js` plans each city: winding roads, coast or river, hills, and 14 or 15 plots. Every country has its own shape, varied per city. It also finds walking routes.
- `map/city.js` holds the four countries, their light and colours, and what can be built.
- `map/build.js` makes every building, car and person out of simple solids. Houses and headquarters differ by country.
- `map/scene.js` lights and films it. `power(k)` sets how many windows are lit, which rises with the player's influence.
- `map/story.js` holds the opening for each country, the six people who run its cities, and what the player can do about them.
- `map/main.js` runs it all. `map/three.js` is a trimmed bundle of the same three.js the pickleball game uses.

Cities keep a fixed layout until the player runs the country; then the home city can be redesigned.

**Rooms and the phone (paper version).** `ui/inside.js` lays out every interior as rooms you walk between: what stands where, which doors lead on, and where you can stand. `ui/props.js` draws the furniture. The phone (`ui/phone.js`) is on every screen and opens the map, Loudr (`engine/social.js`), Kindling (`engine/dating.js`), deliveries, and shortcuts to everything else. Your workplace takes the name of your job's employer; it is only the job fair while you are out of work.
- **The stock** (`engine/stash.js`), in lives with a clock: wages are paid every Friday, but drugs and guns pile up at headquarters until you sell them. Four sizes of deal, from the corner (street price) to the whole shipment (80% over), each with more risk, a longer sentence and longer games. Go yourself, or send a runner for a cut. An almost empty shelf hardly draws Monday's raid; a week's worth draws all of it.
- People (`engine/cast.js`, `engine/folk.js`, `ui/folk.js`): 82 named people, five in each home town and four in each country. One in five is somewhere else each week. Talking earns trust and a number; some buy stock, and nine are police who sting half the time until they trust you 50 of 100. One favorite a chapter becomes a trustee (`s.folk.team`), who runs one job from `JOBS` and is kept at full trust by `keepFaith`.
- Cheat terminal (`engine/admin.js`, `ui/terminal.js`): phone, Settings, Code. The code is `CODE` in `engine/admin.js`; anybody who can read the page's files can find it.

## Two paths: the walk home

At the end of the first week (`engine/fork.js`, played by `ui/alley.js`) you see a mugging on the way home. It starts by itself if you are out after 9 PM, or when you go to bed.

- **Tackle him:** the police commend you, and the next morning Special Agent Amory offers you a badge. Say no and the offer stays in Contacts.
- **Take the scooter:** you get about town 25% faster, the police have a drawing of you, and the mugger, Nico Latch, wants to work with you (crime pays 10% more).
- **The badge** (`engine/bureau.js`): hands over everything crooked, half the dirty cash comes back clean, and crime is closed while you carry it. Cases are built by the hour in the evening; 60 evidence buys a warrant, and at 100 nerves they run. A raid is one to three quick games. You keep 15% of what you seize Evidence comes in three kinds (seen, said, on paper) and charges stick better with all three; every suspect has a trait. Whoever you arrest can be charged, turned, asked for his boss or made to pay. A conviction or resigning ends it for good.
- **It is a job:** joining means quitting. The field office pays a salary by the shift, which grows with seven ranks; from Special agent, your team covers some shifts. $100,000 clean and Field agent opens stocks and companies without handing in the badge. A moped with a light is the answer to the scooter (25%, 40% with a bigger engine).
- **Missions:** three a night to pick one from, paid at once. Arrests, missions and interviews fill a trail to the most wanted name; at 100, four hard games and about $14,000 in chapter one, plus lasting Motion.
- **Task force:** nine units bought with what you seize, each seizing more every week. 15 to 25% of it is yours, clean.
- **Going bad:** Nico calls after a couple of cases. Favours and a weekly envelope pay dirty, and each brings the mole hunt closer. Gaps between favours cost less and quiet nights cool it, and below 25 nobody looks, so a careful mole lasts for months. Caught, it is 15 years; you can also blame somebody, run, or pay to get out early.
- **Later chapters** each open with Juno, the girl on the scooter, or Latch, whichever side you are on.
- **Paths:** agents cannot take kingpin or thief, and scooter thieves cannot go undercover. Chapter one's crime goals become case goals for agents.
- Cheat terminal, Story: `The alley, tonight`, `Badge on or off`, `Finish the case`.

## The bunker and the city (paper version)

Set up by `settle(s)` in `engine/bunker.js`, which is safe to call at any time and gives an older life a room for everything it already runs. `s.bunk` and `s.city` are null in other lives, and every hook then does nothing.

- **Rooms:** ten operations, eight defenses and six utilities (an agent has six operations of their own). Nothing crooked runs without its room: product room for drugs, armoury for guns, planning room for heists, back office, workshop and radio room for rackets, a room each for the bureau's units. Rooms need power, air and crew, and must touch a ladder or another room. Business, rentals and the casino stay on the street, and so does selling.
- **No chapters.** `s.saga.ch` is only how many layers are open (1 to 6, four floors each). `digDown` in `engine/saga.js` opens the next whenever it is paid for: no knock, test or lost years. Each goal met or city work paid for takes 10% off, up to 70% (`digPrice`). The first dig sets the path, the later ones the specialty. `chapters.html` keeps the old rules.
- **Tunnels:** `halls`, `shafts` and `bricks` in `s.bunk` decide the way in. Nothing can ever be cut off from the hatch (`joined`). Lives from before tunnels get 30 free spaces and ten days with no raids and free moves.
- **Rooms that run themselves** (`many` in `ROOMS`): any number, each 35% dearer than the last. They add stock daily, or seizures weekly for an agent, and do 10% better near the room in `PALS`.
- **City works:** road, lamps, park, house fronts, statue and skyline, once each a layer. Each adds 2% to rents and the casino limit, and shows on the street.
- **The view** is `ui/deep.js`: one canvas and one camera over all six kinds of rock, drawn with the same card kit as the town. `ui/bunker.js` lays invisible buttons over it for taps and keyboards. The surface never shows; the ladder ends at a hatch.
- **Raids:** `startRaid` and `stepRaid` simulate everybody; `raidView` in `ui/bunker.js` only draws it. Four kinds: a crew takes the shortest way, burglars avoid defenses, heavies are tough, diggers start at the edge. Each defense reaches only what its `how` says, so the layout decides. `hold(s, kind)` is the strongest raid stopped with nobody tapping; `expected(s)` is what to plan for. Losing breaks two rooms, which make half until mended.
