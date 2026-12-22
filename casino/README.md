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
| `engine/empire.js` | Motion, status buys, companies, credit, deals |
| `ui/main.js`, `street.js`, `avatar.js`, `art.js` | Screens, the five districts, the character, casino art |
| `ui/games.js` | Eleven shift games, themed per job. `peek.step()` lets a test play them |

## Working for it

- Monday to Friday is a shift a day, and every running crime needs its run every day. Pay is 60% of the rate for turning up, the rest for how well it went, and 10% on top for a perfect shift.
- Wages arrive Friday, after tax. Bills are due Sunday night. Solid work leaves $150 to $400 a week, and bills creep up 1.5% a week.
- Short on Sunday: gamble, sell or borrow that night, or take a notice. On the third in a row, whatever you own is sold, cheapest first, until the bills are covered.
- Monday rolls busts, loan interest, rent, breakages, companies, deals and the market.

## Homes and the casino

Five homes, each in its own district with its own casino. The home sets the most you can bet on one round: $500, $2,500, $12,500, $50,000, $250,000. The down payment comes back when you move. Dirty money only comes clean by being bet, so the limit also paces laundering.

## Freedom

Quitting needs $100,000 clean. It ends shifts for good, a crew makes crime runs (80% of the rate), and stocks and companies open.

## Motion and the road to a trillion

- Motion is status: homes and 19 things to buy (a suit up to a foundation) add it, and a night being seen adds a temporary buzz of up to 20%.
- Ten levels. Each lowers loan interest (2% down to 0.5% a week), multiplies the casino limit (up to 20,000 times), and discounts status buys and companies (up to 25%). Resale is always below the best discount, so flipping never pays.
- Eleven kinds of company, five of each, averaging about 14% of their price a week before tax. Each kind needs a Motion level, so status is a required purchase, not decoration.
- Credit runs up to 40% of what your companies cost. Miss the interest and it grows; past 70% the bank seizes the smallest.
- Milestones from $100,000 to $1T.

## People

- Hold either side of the character (or an arrow key) to walk; a tap on a building goes straight there.
- From Local face, being out can lead to meeting someone: a night out 30%, being seen 35%, the gym 15%, a walk in free time 20%, once a day. Mood must be 40 or more.
- A bond of 0 to 100 fades 2 a day, 3 more when mood is under 40, 6 more below the status they met you at. Date nights and evenings in restore it. At 0 it is over.
- At the next Motion level, with a bond of 50, you may marry: half the tax and 10% more weekly income. The level after that brings a child, for another 10% off.
- Divorce takes half of clean money, stocks and credit, and every second company, possession and property, dearest first with you keeping the first. Dirty money is untouched.

## Failing

- Mood falls nightly, and further with crime runs, gambling losses, heavy debt, a shark, lost collateral, divorce, or over a week without company. Under 30 it builds stress; at 100 stress you die (about two weeks at rock bottom). A mood of 50 heals it.
- If a forced sale does not cover a debt, a loan shark lends 1.25 times it plus $300, and wants 1.5 times that in four weeks. Refuse and that life ends. Default, or go broke again first, and he comes for you.
- With a child you carry on as them: everything left passes on, less 40% of the clean cash. Crime, dirty money and the shark's debt do not.

Company profits are taxed at 20%, so marriage still matters after quitting.

A scripted player in `engine/bots.js` (`mogul`) is free around week 35 and a trillionaire about 200 weeks after that. It takes every deal, and never uses credit or gambles beyond washing cash.

This replaces the V1 spec's economy.
