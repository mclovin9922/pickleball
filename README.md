# Kitchen Line: Pro Pickleball

A realistic, competitive 3D singles pickleball game that runs in the browser (Three.js, no build step).

## Play

```bash
npm start          # serves the game at http://localhost:8080
```

Any static file server works too; the page must be served over HTTP because it uses ES modules.

| Control | Action |
| --- | --- |
| `W` `A` `S` `D` / arrows | Move |
| `Shift` | Sprint (drains stamina; tired players are slower and less accurate) |
| Mouse | Aim the orange ring on the opponent's side |
| Left click / `J` | Drive (becomes a smash on balls above ~1.5 m) |
| Right click / `K` | Soft shot: dink or third-shot drop |
| `Space` / `L` | Lob |
| `Esc` / `M` | Pause / mute |

Swing a little early. The shot fires when the ball reaches your paddle. Contact quality depends on spacing, contact height, whether you are moving, the pace of the incoming ball and your stamina. Poor contact sprays the ball, so it can land long or wide or go into the net.

## What makes it realistic

- **Real court:** 20 × 44 ft, 7 ft non-volley zone, net 36 in at the posts sagging to 34 in at the centre.
- **Ball flight:** gravity, the heavy drag of a holed ball, topspin dip and backspin float, and a bounce with restitution and spin-dependent skid. Shots are solved with a shooting method so the drag and spin are part of every trajectory.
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
- `src/game.js`: rules, scoring, rally state machine, AI
- `src/athlete.js`: player movement, stamina, swing state
- `src/render.js`: Three.js arena, crowd, player rigs, camera
- `src/audio.js`: synthesised paddle pops, bounces and crowd
- `tools/sim.js`: headless CPU-vs-bot match for checking balance (`npm run sim pro`)
