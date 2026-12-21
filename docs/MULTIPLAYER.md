# Online play: how it works and how to run it

## Run it locally
```bash
npm start          # game on http://localhost:8080
npm run server     # match server on ws://localhost:8787
```
Open the game in two windows, choose **Play online**, and pick names. In one window choose **Create room**, then enter the code in the other. When the page is served from localhost, the server address fills itself in.

## Deploy the match server (Render)
1. In Supabase (project Plumb CA): **Project Settings → API Keys**, copy the **service_role** secret key. It lets the server write ratings; never put it in the game or the repo.
2. On render.com: **New → Blueprint**, pick this GitHub repo. Render reads `render.yaml` and creates `pickleball-showdown-server`.
3. When it asks for `SUPABASE_SERVICE_ROLE_KEY`, paste the key. Choose the **Starter** plan to keep it always on (the free plan sleeps after 15 idle minutes, so the first player waits about a minute).
4. When it's live, Render shows an address like `https://pickleball-showdown-server.onrender.com`. Opening it shows `{"ok":true,...,"accounts":true}`.
5. Put the `wss://` form of that address in `MATCH_SERVER` in `src/net.js` and deploy the game. The server field disappears.

Any other container host with WebSockets (Fly.io, Railway, a VPS) works the same way with `server/Dockerfile`. Players also need **Allow anonymous sign-ins** turned on in Supabase (Authentication → Sign In / Providers), because ranked play uses their guest account.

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
- **Format:** ranked is best of three games to 11. Private rooms are friendly: one game, no rating change.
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
