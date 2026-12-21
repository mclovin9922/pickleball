# Pickleball Showdown

A realistic, competitive 3D singles pickleball game that runs in the browser (Three.js, no build step).

A native iOS and Android app built with Capacitor, playable in landscape or portrait on phones and tablets, and also in a desktop browser.

## Play

```bash
npm install
npm start          # the game, on http://localhost:8080
npm run server     # the online match server, on ws://localhost:8787
```

**Touch, pull, push, lift.** Every shot is one gesture on the pad under your right thumb (or a press and drag with the left mouse button):
- **Where you touch down picks the stroke.** Left or right half: backhand or forehand. Top half: meet the ball out in front with a flat punch, or a smash overhead. Bottom half: let it come to you and brush up for topspin.
- **Pull down for power.** The further you pull, the harder the swing. Short is a dink or drop, medium a drive, a full pull the fastest shot, rolled over with topspin so it dips in, with the least margin for error.
- **Or slide forward for a soft, high shot.** Sliding forward from where you touched (no pull first) is a light power slider with the paddle face held open: dinks, drops and lobs. Up to about half power.
- **Cancel.** Slide back down past the lock point to set the power again, or let go in the red strip at the bottom of the screen to cancel the swing.
- **Look.** Menu, Customize: ten characters (Pro, Knight, The Boss, Grandpa Gus, The Viking, Hooper, Sarge, The Sheriff, The Chef, Bonkers), realistic rigged people driven by the ragdoll, and four settings (Night Stadium, Coliseum, Pyramid Summit, Boxing Ring). Visual only: every character plays identically. Graphics can be Auto (steps down if frames run long), High, Medium or Low.
- **Push forward to aim.** The moment the finger turns forward, power is locked; the forward stroke's direction points across the other court.
- **Lifting swings.** A marker on the court shows where a clean, on-time hit would land, and turns red if it would find the net.
- **Execution decides where it really goes.** Swing late and the ball is pushed to your off side; early and it's pulled across. Off-centre hits lose pace and fly off line.
- **Serve:** touch, pull down for depth, push toward the diagonal box, then lift. The ball drops as you let go and the swing is timed to meet it below the waist, so the serve is about placement: the pull sets how deep it goes.

**Modes** (home screen):
- **Quick match:** Singles or Doubles (you plus a CPU partner against two CPUs, with proper server one/two rotation and a partner that covers the other lane). Doubles is CPU-only for now; online stays singles.
- **Career:** a ladder of eight rivals with their own styles (dinker, banger, lobber, wall...). Each win unlocks a character or setting; the Customize screen is locked until you earn them.
- **Drills:** dink, target cone, smash, third-shot drop and lob drills against a ball machine, ten balls each, up to three stars.
- **Replays and callouts:** big points replay in slow-mo from a broadcast camera with the speed shown (CPU matches; Settings can turn it off). Shots are named as you hit them: ERNE!, SMASH!, AROUND THE POST! and more.

**Profiles and leaderboard** (Supabase): pick a name on the home screen to get a guest account, cloud saves (career, drill stars, wins merge across devices) and a place on the leaderboard. Nothing is sent until you pick a name. The tables are in [`supabase/pickleball.sql`](supabase/pickleball.sql); the client is `src/cloud.js` (plain fetch, no SDK). It needs Auth > Anonymous sign-ins switched on in the Supabase project.

**Paddle tracking** is set in the menu: Full, Light or Off. Ranked online uses Full for everyone.
- Your hands follow the incoming ball's line on the side you picked, out to a full stretch of about 1.5 m.
- They reach about 35 cm past your body's centre, so a ball on the other side is a miss.
- A release up to 0.14 s early is held back so the swing still meets the ball (it still counts as early for aim).
- Tracking never adds paddle speed, aims or picks the power.
- It only follows the bounce when the rules say the ball must bounce, so it can't drag you into a fault.
- With tracking off, you place the paddle yourself.

A "grip instinct" sets the face angle to just clear the net. It accounts for pace lost on off-centre hits. Hold the right mouse button to open the face for lobs and drops. The CPU plays by exactly the same contact physics, with motor noise.

Move with WASD, or the left thumb stick. Shift, or pushing the stick to its edge, sprints.

The netcode and how to deploy the server are in [`docs/MULTIPLAYER.md`](docs/MULTIPLAYER.md).

## Ship it to the App Store

```bash
npm run ios        # build web assets, sync into ios/, open Xcode (macOS)
npm run android    # same for Android Studio
```

The step-by-step guide is in [`store/APP_STORE.md`](store/APP_STORE.md). The listing copy is in `store/listing.md`, the privacy policy in `store/privacy.html` and the screenshots in `store/screenshots/`.

## What makes it realistic

- **Real court:** 20 × 44 ft, 7 ft non-volley zone, net 36 in at the posts sagging to 34 in at the centre.
- **Ball flight:** gravity, the heavy drag of a holed ball, topspin dip and backspin float, and a bounce with restitution and spin-dependent skid.
- **Paddle contact:** a real collision with a moving paddle face. Restitution falls off away from the sweet spot, friction turns brushing into spin, and off-centre hits twist the face.
- **Bodies:** an active-ragdoll skeleton made of verlet joints on springs. It lags, leans into acceleration, reaches for wide balls, steps procedurally and recoils on hard hits.
- **Official singles rules:**
  - Underhand serve, diagonal, from the side matching the server's score.
  - The kitchen line is out on the serve. Every other line is in.
  - Two-bounce rule.
  - No volleys with a foot in the kitchen.
  - Side-out scoring, win by 2, optional best of 3.
  - Net-cord serves are live.
- **Opponent AI:**
  - Predicts the ball's flight and works out which contact points it can reach in time.
  - Lets balls it judges out go by.
  - Plays tactically: deep returns, then a crash to the kitchen, third-shot drops, dink battles, speed-ups on high balls, put-away smashes and the occasional lob.
  - Four levels from Rookie to Elite 5.5. They differ in speed, reaction time, shot error, line judgement, drop skill and aggression.

## Code layout

- `src/constants.js`: dimensions, physics constants, difficulty profiles
- `src/physics.js`: ball integrator, net, bounce, flight prediction, shot solver, line calls
- `src/game.js`: match flow for CPU and online play
- `src/referee.js`: rules and scoring, shared with the server
- `src/ai.js`: CPU opponent, which solves the paddle face and swing for each shot
- `src/athlete.js`: body movement, stamina, the paddle spring, wind-up and swing, grip instinct
- `src/ragdoll.js`: the physics-driven body you see
- `src/net.js`, `server/match-server.js`: online client and authoritative match server
- `src/replay.js`: slow-mo instant replay recorder and broadcast camera
- `src/career.js`, `src/drills.js`: tour ladder and skill drills
- `src/cloud.js`: Supabase guest accounts, cloud saves and leaderboard
- `src/render.js`: Three.js arena, crowd, player rigs, camera
- `src/audio.js`: synthesised paddle pops, bounces and crowd
- `src/native.js`: Capacitor bridge for haptics, status bar and app lifecycle
- `ios/`, `android/`: native projects, generated by Capacitor
- `design/`: source for the app icon and splash screen
- `store/`: App Store listing, privacy policy, screenshots and submission guide
- `tools/sim.js`: headless CPU-vs-CPU match (`npm run sim pro elite`)
- `tools/swingtest.js`: checks that plain control input lands shots at each power (`npm run swingtest`)
- `tools/handtest.js`: contact rate with human-sized errors at a given tracking strength (`npm run handtest 1`)
- `tools/doubletest.js`: four-CPU doubles match checking serve rotation (`node tools/doubletest.js pro 3`)
- `tools/drilltest.js`: a scripted bot plays the drills
- `tools/playtest.js`: a clumsy scripted "human" plays the CPU through the real game (`npm run playtest full club`)
