# Clean Money (working title)

Casino life sim prototype, built from the V1 design spec. It shares this repository with Pickleball Showdown but no code, and it is **not** included in `tools/build.js`, so it never ships in the pickleball app or site.

- Play: `npm start` in the repo root, then http://localhost:8080/casino/
- Rule and odds tests: `node --test "casino/tests/*.test.js"`
- Economy test: `node casino/tools/sim.js [weeks] [lives]`

`engine/` holds the rules with no DOM (`config.js` has every number), `ui/` draws them. Randomness is seeded and saved with the life.

## The gate (added after the spec)

From week 2, Monday only comes once you pay the Boss's cut on Sunday, in clean cash. It is a share of your rolled job's weekly take-home (wage x 7 less $140; a roll of 0 pays as the lowest job): 50% in week 2, up 10 points a week, level at 120%. Quitting does not lower it. If you cannot pay, you can sell, borrow or gamble that night, or the life ends, which replaces the spec's "no hard game over". Tune it in `GATE` in `engine/config.js` and check with `tools/sim.js`.

## Where the spec left a choice

| Question | What V1 does |
|---|---|
| Starting cash when employed | $0. The spec gives $2,000 only to a roll of 0. |
| "Daily bust chance", rolled once on Monday | One roll at the listed percentage, not compounded over 7 days. |
| When the fine bites | The 7 days after the bust, so it shows up in the next Monday's payday. Paying $5,000 stops it from that day. |
| Which dirty money a bust takes | Only what that operation earned and you have not bet. Money from an abandoned operation is safe. |
| What gets laundered | Money that has been bet. Dirty cash carried in and out without a bet stays dirty. |
| Buying stock midweek | Allowed at Monday's locked price (section 3). |
| Rolled 0 | Cannot ever quit, so the market stays locked. |
| Rent or maintenance you cannot afford | Cash stops at $0. No debt carries over. |
| Stock distributions, dividend 0.55% a day | Fixed tables in `engine/config.js`, inside the spec's ranges. |
| Slot machine | 92.2% return, table in `engine/config.js`. |
