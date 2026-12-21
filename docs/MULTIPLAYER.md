# Online play: how it works and how to run it

## How it runs now: Supabase Realtime, no server

Online play goes through **Supabase Realtime** (project Plumb CA), so there is nothing to host.

- **Matchmaking:** players searching join the `pb-lobby` channel and publish their rating with presence. Each client looks for the closest rating inside a window that widens 25 points a second from ±100; the player with the smaller id sends an invite, the other accepts if it's free. Blocked players are never paired. After 30 seconds the game offers a CPU match.
- **The match:** the pair moves to its own channel. The inviting player's phone runs the referee (`src/match.js`, the same rules as the old server); the other player's moves and hits travel over the channel. Private rooms work the same way on a `pb-room-CODE` channel.
- **Ranked results:** both players report the winner to `pb_report_result` in the database. Ratings (Elo, monthly seasons) change only when both reports agree; conflicting reports count for nothing, and a pair counts at most 5 times a day. Quitting mid-match reports a loss. Ranked needs both players to have a saved player name; anyone else plays unranked.
- **Trade-off:** the host's phone referees, so a player with a modified game could fake points as host. If cheating becomes a problem, move refereeing back to the match server below.

To test locally, run `npm start` and open the game in two browser windows; both need internet access to reach Supabase.

## Optional: a dedicated match server
`server/match-server.js` is a server-refereed version (cheat-proof scoring). To use it again you'd deploy it (Render: `render.yaml`, with the Supabase **service_role** key pasted into Render, never into the game) and point the game's `Net` back at it. It isn't used today.

## Netcode design
Pickleball is a 1v1 game where the ball only changes course when a paddle touches it, so the netcode is built around **hit events**, not streaming the ball.

- **Shared simulation.** `src/physics.js`, `src/referee.js` and `src/athlete.js` run unchanged on the clients and the server. Ball flight between hits is deterministic: the net cord has no randomness.
- **The hitter is trusted for their own contact.** Your paddle is simulated locally with no lag. When you hit the ball, your client sends the ball state right after contact and the server time it happened.
- **The server checks every hit.** It keeps 1.5 s of ball history and accepts a hit only if your reported ball was within 0.8 m of where the server's ball was at that moment, on your side of the net. Otherwise it rejects the hit and resyncs both clients.
- **Bounces have a grace period.** The server holds each bounce for 160 ms before judging it. A hit that arrives late, but happened before that bounce, cancels it. That means a good get on your screen isn't overturned by lag.
- **The referee is authoritative.** Only the server's referee awards points, side-outs and games. Clients run a copy for rally state such as the "let it bounce" hint.
- **Opponent movement** is streamed at 30 Hz and drawn 100 ms in the past with interpolation, so it looks smooth.
- **Mirroring.** Each player sees themselves on the near side. The server works in a fixed frame, and player 1's client flips x and z on everything it sends and receives.
- **Clocks** are synced with ping/pong every 2 s.

## Fairness of assists
In ranked play, paddle tracking is fixed at Full for both players (`TRACKING.ranked` in `src/constants.js`), so no one gets an edge from a different setting. Tracking runs on the client like the rest of a player's own contact. Checking it on the server is part of the server-side replay validation item in the roadmap below.

The swipe aim and the landing marker are client-side too: the grip turns the face toward the swiped target, but the hit itself is still the reported paddle state. A modified client could aim perfectly, so server-side validation should also check that the face angle is one the grip could produce and that timing pull was applied.

## Ranking
- **Who you are:** the game sends the player's Supabase session token; the server checks it with Supabase and loads their `pb_players` row. Ratings, wins, losses, best rating and season are written only by the server (clients have no write grant on those columns).
- **Matchmaking:** Find ranked match joins a queue. Players are paired when their ratings are within 100, and the window widens by 25 a second. After 30 seconds the game offers a CPU match.
- **Format:** all online matches are best of three games to 7, win by 2. Private rooms are friendly: no rating change.
- **Rating:** Elo from 1200, K = 48 for a player's first ten games of a season, then 24. Leaving a match counts as a loss.
- **Seasons:** monthly (`2026-12`). The first time a player connects in a new season their rating moves halfway back to 1200 and their record resets. The leaderboard shows the current season.
- **Tiers:** Bronze under 1200, Silver from 1200, Gold from 1350, Pro from 1500.
- Without `SUPABASE_SERVICE_ROLE_KEY` (local testing) ratings are kept in memory by name.

## Roadmap to real competitive play
1. **Sign in with Apple or Game Center** so a ranked account survives a new phone (today it is a guest account tied to the device).
2. **Server-side replay validation.** Also check the hitter's reported paddle state: was the paddle within reach of their body, and was the swing speed under the physical cap? That stops "perfect shot" cheats.
3. **Regional servers**, matching players on the same server first, with a cap on ping.
4. **More modes:** King of the Court, weekly brackets, Rally Rush, skinny singles.
5. **Doubles.** The referee and netcode generalise to four players: the server would also check who is allowed to hit.
