// Can plain control input (like a mouse swing) produce legal shots?
// A bot stands at the ball and ramps the paddle control from low to mid
// over `dur` seconds, timed to meet the ball. Reports where shots land.
import { Athlete } from '../src/athlete.js';
import { makeBall, stepBall, predict, paddleContact, inCourt } from '../src/physics.js';
import { COURT } from '../src/constants.js';

const DT = 1 / 240;
function trial(dur, lat, incoming, lead) {
  const a = new Athlete(1);
  const ball = makeBall();
  ball.p = { x: (Math.random() - 0.5) * 2, y: 1.2, z: -5 };
  ball.v = { x: (Math.random() - 0.5) * 1.5, y: incoming.vy, z: incoming.vz };
  const pr = predict(ball, 3);
  // contact point: first post-bounce sample on our side at ~0.85 m and falling or rising
  const c = pr.path.find((s) => s.bounces === 1 && s.z > 3 && s.y > 0.6 && s.y < 1.1);
  if (!c) return null;
  // place the paddle at the ball's height and side, wind up, release just before it arrives
  const py = ((c.y - 0.12) / 2.18) * 2 - 1;
  a.input.px = lat; a.input.py = py; a.input.power = Math.min(1, dur / 0.55);
  a.place(c.x - lat * 0.95, c.z + 0.6);
  let t = 0, hit = null, res = null;
  const release = c.t - lead, holdFrom = release - dur;
  for (; t < 4; t += DT) {
    a.input.hold = t >= holdFrom && t < release;
    const prev = { ...ball.p };
    a.step(DT, t);
    stepBall(ball, DT);
    if (!hit) {
      res = paddleContact(ball, prev, a.paddle, a.padPrev);
      if (res) { hit = { ...res, y: ball.p.y }; }
    } else if (ball.p.y <= 0.04) break;
    if (!hit && t > c.t + 0.3) break;
  }
  if (!hit) return { miss: true };
  const z = ball.p.z, x = ball.p.x;
  return { in: z < 0 && inCourt(x, z, -1), net: z > 0, speed: hit.speed, off: hit.off, z };
}
for (const [dur, lead] of [[0.1, 0.06], [0.25, 0.07], [0.4, 0.07], [0.55, 0.06], [0.55, 0.1], [0.55, 0.03]]) {
  const n = 300; let ins = 0, nets = 0, miss = 0, sp = 0, hits = 0, long = 0;
  for (let i = 0; i < n; i++) {
    const r = trial(dur, 0.55, { vy: 3.4 + Math.random() * 1.2, vz: 9 + Math.random() * 3.5 }, lead);
    if (!r) { i--; continue; }
    if (r.miss) { miss++; continue; }
    hits++; sp += r.speed; if (r.in) ins++; else if (r.net) nets++; else long++;
  }
  console.log(`wind ${dur}s release ${lead}s early: contact ${hits}/${n}, in ${ins}, net ${nets}, out ${long}, avg ${(sp / hits * 2.237).toFixed(0)} mph`);
}
