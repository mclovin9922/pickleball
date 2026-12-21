// How often does a player with human-sized errors get the paddle on the ball?
// Like swingtest, but body position, paddle height and release timing are
// all off by realistic amounts. Usage: node tools/handtest.js [assist 0..1]
import { Athlete } from '../src/athlete.js';
import { makeBall, stepBall, predict, paddleContact, inCourt } from '../src/physics.js';
import { gauss } from '../src/constants.js';

const DT = 1 / 240;
const K = process.env.ERR !== undefined ? +process.env.ERR : 1; // scale all human errors (0 = perfect)
const ERR = { x: 0.28 * K, z: 0.45 * K, h: 0.22 * K, t: 0.06 * K }; // metres, metres, metres, seconds
function trial(assist, dur, lat, hand, aimX) {
  const a = new Athlete(1);
  a.assist = assist;
  const ball = makeBall();
  ball.p = { x: (Math.random() - 0.5) * 2, y: 1.2, z: -5 };
  ball.v = { x: (Math.random() - 0.5) * 1.5, y: 3.4 + Math.random() * 1.2, z: 9 + Math.random() * 3.5 };
  const pr = predict(ball, 3);
  const c = pr.path.find((s) => s.bounces === 1 && s.z > 3 && s.y > 0.6 && s.y < 1.1);
  if (!c) return null;
  const h = c.y + gauss() * ERR.h;
  a.input.power = Math.min(1, dur / 0.55); a.input.aimX = aimX; a.input.open = +(process.env.OPEN || 0);
  a.input.px = hand * Math.min(1, Math.abs(lat) / 0.95); a.input.py = ((h - 0.12) / 2.18) * 2 - 1;
  a.place(c.x - lat + gauss() * ERR.x, c.z + 0.6 + gauss() * ERR.z);
  a.track = { path: pr.path, t0: 0, bounceFirst: true };
  // wind up as the ball approaches; release about 0.1 s before it arrives, give or take
  const relAt = 0.1 + gauss() * ERR.t;
  let hit = null, held = false, released = false, apex = 0;
  for (let t = 0; t < 4; t += DT) {
    if (!released) {
      if (!held && a.aim && a.aim.dt < dur + 0.25) held = true;
      if (held && a.aim && a.aim.dt <= relAt) released = true;
    }
    a.input.hold = held && !released;
    const prev = { ...ball.p };
    a.step(DT, t);
    stepBall(ball, DT);
    if (!hit) { const r = paddleContact(ball, prev, a.paddle, a.padPrev); if (r) hit = { ...r, x0: ball.p.x, z0: ball.p.z }; }
    else { apex = Math.max(apex, ball.p.y); if (ball.p.y <= 0.04) break; }
    if (!hit && t > c.t + 0.6) break;
  }
  if (!hit) return { miss: true };
  // how far it landed from the aimed line (contact point to aimX across, at mid depth)
  const tx = aimX * 3.048, tz = -3.66, f = (hit.z0 - ball.p.z) / (hit.z0 - tz);
  const offLine = Math.abs(ball.p.x - (hit.x0 + (tx - hit.x0) * f));
  return { in: ball.p.z < 0 && inCourt(ball.p.x, ball.p.z, -1), net: ball.p.z > 0, speed: hit.speed, off: hit.off, offLine, apex };
}
// args: assist, how far out to the side the ball comes (m, - = backhand side), side chosen (1 fore, -1 back)
const assist = process.argv[2] !== undefined ? +process.argv[2] : 0;
const lat = process.argv[3] !== undefined ? +process.argv[3] : 0.52;
const hand = process.argv[4] !== undefined ? +process.argv[4] : Math.sign(lat) || 1;
const aimX = process.argv[5] !== undefined ? +process.argv[5] : 0;
for (const dur of (process.env.DURS ? process.env.DURS.split(",").map(Number) : [0.15, 0.3, 0.55])) {
  const n = 400; let hits = 0, ins = 0, nets = 0, sp = 0, off = 0, miss = 0, ap = 0;
  for (let i = 0; i < n; i++) {
    const r = trial(assist, dur, lat, hand, aimX);
    if (!r) { i--; continue; }
    if (r.miss) continue;
    hits++; sp += r.speed; off += r.off; miss += r.offLine; ap += r.apex; if (r.in) ins++; else if (r.net) nets++;
  }
  console.log(`aim ${aimX} assist ${assist} ball ${lat} m ${hand > 0 ? 'forehand' : 'backhand'} wind ${dur}s: contact ${(100 * hits / n).toFixed(0)}%, in ${(100 * ins / n).toFixed(0)}% of swings, net ${nets}, avg ${(sp / hits * 2.237).toFixed(0)} mph, off-centre ${(off / hits).toFixed(2)}, off line ${(miss / hits).toFixed(2)} m, apex ${(ap / hits).toFixed(2)} m`);
}
