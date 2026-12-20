# Online play: how it works and how to run it

## Run it locally
```bash
npm start          # game on http://localhost:8080
npm run server     # match server on ws://localhost:8787
```
Open the game in two windows, choose **Play online**, and pick names. In one window choose **Create room**, then enter the code in the other. When the page is served from localhost, the server address fills itself in.

## Deploy the match server
The server is one small Node process with no database. Any host that runs a container and supports WebSockets works, such as Fly.io, Render, Railway or a VPS.
```bash
docker build -f server/Dockerfile -t kitchen-line-server .
docker run -p 8787:8787 kitchen-line-server
```
Put it behind TLS and give players the `wss://` address. A phone app needs `wss://`, because iOS blocks plain `ws://`. To skip typing it, change the default in `defaultServer()` in `src/main.js`.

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
Ranked matches are one game to 11. Ratings use Elo with K = 32, starting at 1200. Leaving a match counts as a loss.

**Ratings are kept in memory and keyed by player name.** That works for testing with friends, but it isn't secure or permanent. The next steps are listed below.

## Roadmap to real competitive play
1. **Accounts and persistent ratings.** Use Sign in with Apple (required on iOS if you offer any third-party login) or Game Center. Store ratings and match history in a database. Supabase (Postgres plus auth) is one option.
2. **Server-side replay validation.** Also check the hitter's reported paddle state: was the paddle within reach of their body, and was the swing speed under the physical cap? That stops "perfect shot" cheats.
3. **Regional servers and matchmaking by rating band**, with a cap on ping.
4. **Seasons, leaderboards and replays.** Hit events are tiny, so whole matches can be stored and replayed.
5. **Doubles.** The referee and netcode generalise to four players: the server would also check who is allowed to hit.
