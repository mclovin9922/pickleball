# Clean Money (working title)

A life sim. You make a character, spin for one of 36 jobs, and play a short game for every shift and every crime run; the day cannot end until they are done. It shares this repository with Pickleball Showdown but no code, and it is **not** included in `tools/build.js`, so it never ships in the pickleball app or site.

- Play: `npm start` in the repo root, then http://localhost:8080/casino/
- Rule, odds and puzzle tests: `node --test "casino/tests/*.test.js"`
- Economy test: `node casino/tools/sim.js [weeks] [lives]`

| Folder | What is in it |
|---|---|
| `engine/config.js`, `jobs.js` | Every number: jobs, pay, tax, bills, crimes, property, stocks, evenings, life events |
| `engine/life.js`, `casino.js`, `puzzles.js` | The rules, casino games and puzzle makers. No DOM, seeded randomness |
| `ui/main.js`, `art.js`, `avatar.js` | Screens, the street, the character |
| `ui/games.js` | Twelve shift games, themed per job. `peek.step()` lets a test play them |

## How a week works

- Monday to Friday is a shift a day, and every running crime needs its run every day. Pay is 60% of the rate for turning up, the rest for how well it went, and 10% on top for a perfect shift.
- Wages arrive Friday, after tax. Bills are due Sunday night, before Monday can start. They are sized so solid work leaves $150 to $400 a week depending on the job (a mail carrier about $275), and creep up 1.5% a week.
- Short on Sunday: gamble, sell or borrow that night, or take a notice. The rest rolls over with a 10% fee. Three notices in a row is eviction and the end of that life.
- Monday morning rolls busts, loan interest, rent, breakages and the market.

This replaces the V1 spec's economy and the earlier "Boss" gate. Dirty money still only comes clean by being bet.
