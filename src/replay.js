import { COURT, clamp } from './constants.js';

const HZ = 60, KEEP = 8 * HZ;          // remember the last eight seconds
const LEAD = 4.2 * HZ, TAIL = 0.7 * HZ; // the clip: lead-up to the point, then the finish

const copyAthlete = (a) => {
  const o = {
    side: a.side, pos: { x: a.pos.x, z: a.pos.z }, vel: { x: a.vel.x, z: a.vel.z }, acc: { x: a.acc.x, z: a.acc.z },
    paddle: { p: { ...a.paddle.p }, n: { ...a.paddle.n } }, sp: a.speed(),
  };
  o.speed = () => o.sp;
  return o;
};

/**
 * Remembers the last few seconds of a point (ball and every body) and plays the
 * decisive moment back in slow motion from a broadcast camera.
 */
export class Replay {
  constructor() {
    this.buf = [];
    this.acc = 0;
    this.active = false;
    this.clip = null;
    this.marks = [];
  }

  /** Called every physics step while the ball is in play. */
  record(dt, game) {
    this.acc += dt;
    if (this.acc < 1 / HZ) return;
    this.acc -= 1 / HZ;
    const b = game.ball;
    this.buf.push({
      ball: { p: { ...b.p }, v: { ...b.v }, spin: b.spin },
      pl: game.activePlayers.map(copyAthlete),
      hit: 0,
    });
    if (this.buf.length > KEEP) this.buf.shift();
  }

  /** A paddle hit the ball: flag the frame so playback can slow right down there. */
  hit(i, mph) {
    const f = this.buf[this.buf.length - 1];
    if (f) { f.hit = i + 1; f.mph = mph; }
  }

  mark(text, mph) { this.marks.push({ text, mph }); }

  clear() { this.buf.length = 0; this.marks.length = 0; this.acc = 0; }

  /** Is the point that just ended worth a replay? */
  worthy(res, game) {
    if (this.buf.length < HZ * 1.2) return false;
    const big = res.matchWon !== null || res.gameWon !== null;
    const fast = (game.lastShotMph || 0) >= 38;
    const long = res.shots >= 7;
    const flair = this.marks.some((m) => /ERNE|SMASH|ROCKET|POST|LOB|DROP/.test(m.text));
    return big || fast || long || flair;
  }

  /** Cut the clip and start playing it. */
  start(res, game, done) {
    const end = this.buf.length;
    const from = Math.max(0, end - Math.round(TAIL) - Math.round(LEAD)), to = end;
    const frames = this.buf.slice(from, to);
    let lastHit = -1;
    frames.forEach((f, i) => { if (f.hit) lastHit = i; });
    const best = this.marks.slice().sort((a, b) => b.mph - a.mph)[0];
    this.clip = { frames, lastHit, res, done, t: 0, mph: lastHit >= 0 ? frames[lastHit].mph : 0, label: best?.text || res.title, hitter: lastHit >= 0 ? frames[lastHit].hit - 1 : 0 };
    this.active = true;
    this.marks = [];
  }

  /** Playback speed: slow, and slower still through the last contact. */
  rate(idx) {
    const c = this.clip;
    if (c.lastHit < 0) return 0.5;
    const d = idx - c.lastHit;
    if (d > -14 && d < 22) return 0.18;
    if (d > -40 && d < 40) return 0.35;
    return 0.6;
  }

  /** Advance playback by real time dt. Returns the frame to show (or null when done). */
  step(dt) {
    const c = this.clip;
    const idx = clamp(Math.floor(c.t), 0, c.frames.length - 1);
    c.t += dt * HZ * this.rate(idx);
    if (c.t >= c.frames.length - 1) { this.active = false; c.done(); return null; }
    return c.frames[clamp(Math.floor(c.t), 0, c.frames.length - 1)];
  }

  skip() { if (this.active) { this.active = false; this.clip.done(); } }
}

/** Where the broadcast camera goes: behind the hitter's baseline, low, looking down the court at the ball. */
export function replayCamera(ball, portrait, hitter) {
  const s = hitter === 1 ? -1 : 1;
  return {
    pos: { x: ball.p.x * 0.3 - (portrait ? 2.4 : 3.4), y: portrait ? 2.4 : 3.6, z: s * (COURT.HL + (portrait ? 4.5 : 8.6)) },
    look: { x: ball.p.x * 0.6, y: 0.9, z: ball.p.z * 0.6 },
    fov: portrait ? 50 : 26, // longer lens in landscape: wide phones stretch the edges at wider angles
  };
}
