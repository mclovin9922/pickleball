# Wobbly sports: the shared core

Goal: a collection of competitive sports where every player is a wobbly physics body, with ranked and casual online play, a casual lobby that picks the sport at random, and leaderboards per sport. Pickleball Showdown is sport number one.

## What is shared and what is per sport

| Shared core (written once) | Per sport (a folder in `src/sports/`) |
|---|---|
| Body: `athlete.js`, `ragdoll.js`, stamina, movement, wobble | Rules and scoring (the referee) |
| Input: stick + pad, haptics | What the pad means (swing, throw, shove) |
| Networking: sockets, clock sync, interpolation, mirroring | The ball or implement and its physics |
| Accounts, ratings, seasons, tiers (Supabase) | The arena scene |
| Lobby and matchmaking | CPU opponent |
| Replay, audio, music, avatars, HUD shell, settings | Drills and tutorial |

`src/core/sport.js` defines the contract (`registerSport`). `src/sports/pickleball/index.js` is the first adapter. Neither is wired into the game yet.

## Two ways to sync a sport online

1. **Events** (pickleball, table tennis, tennis, badminton, bowling, javelin, hurdles). Bodies never touch. Each client simulates its own body, sends contact events, and the server checks them. This is already built and is cheap.
2. **Authoritative** (sumo, dodgeball, tug of war, boxing). Bodies collide, so the server steps the physics and clients predict their own body and correct. This is a separate piece of work, so these sports should come after the events sports.

The registry enforces this: a sport that says `contact: true` must use `authoritative`.

## Build order

1. **Contract** (this branch): `core/sport.js` and the pickleball adapter.
2. **Extract**: move the generic files into `src/core/` and pull the scene out of `render.js` and `game.js` into `createArena`. Pickleball must play exactly as before. Run `npm run swingtest`, `playtest` and `handtest` before and after.
3. **Server by sport**: `match-server.js` loads a sport by id for its referee, and the `hello`/`quick`/`create` messages take a `sport` field.
4. **Ratings per sport**: new table `ratings(player_id, sport_id, season, rating, wins, losses)`, with the same Elo, seasons and tiers. Migrate existing `pb_players` rows into it as `pickleball`.
5. **Second sport** (table tennis: reuses nearly everything), then a third with a different feel (bowling or javelin) to prove the contract holds.
6. **Casual lobby**: one queue; the server picks a sport from `casualPool()`, with players able to veto once. Unrated.
7. **Ranked ladders** open per sport only when it has enough players (e.g. 200 weekly).
8. **Friends and private rooms**, then **clans** last.

## Clans (later)

- `clans(id, name, tag, owner)` and `clan_members(clan_id, player_id, joined)`.
- Clan score per sport = average of the clan's top N ratings in that sport, so a big clan doesn't win just by size. Seasonal reset.
- No free-text chat. Names and tags go through a filter, and players can report and block. Apple requires this for user-generated content.

## Risks

- Each sport is a full game's worth of controls, physics, AI and art. Plan around 2 to 3 sports for the first release.
- Splitting a small player base across sports empties the queues. The casual lobby and delayed ranked ladders exist to prevent that.
- Wobble must never decide a ranked match. Test each sport for luck versus skill before it gets a ladder.
- Contact sports need authoritative physics. Don't start them before the events sports ship.
