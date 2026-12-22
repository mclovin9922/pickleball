import { G, clamp, lerp, DEG, rng, result } from './common.js';

export const HAMMER = {
  R: 1.9,              // athlete's centre to the hammer head while it spins
  HC: 1.25,            // height of the hands
  START_Z: 8,          // you start this far behind the line and may roam anywhere behind it
  MOVE_V: 4.2,         // how fast you can walk while spinning
  MOVE_ACCEL: 6,
  HALF_W: 16, BACK_Z: 16,
  FOOT: 0.3,
  OMEGA_MAX: 15.8,     // rad/s (about 2.5 turns a second)
  OMEGA_START: 2.5,
  SPIN_UP: 5,          // spins up by itself while you hold (rad/s^2)
  DRAG: 0.0009,        // air drag, a = -DRAG |v| v
  STEER: 0.45,         // how much of an early or late release turns into a sideways throw
  AIM: 0.35,           // radians of sideways steer from the swipe
  PHI_MIN: 22 * DEG,   // flattest and steepest the spinning hammer's plane gets
  PHI_MAX: 50 * DEG,
  MIN_SPIN: 6,         // letting go slower than this just drops the hammer
  BAR_HZ: 1.1,         // the power bar swings this many times a second at full spin
  POWER_MIN: 0.62,     // throwing speed at the bottom of the bar, as a share of the head's speed
  TIME_LIMIT: 25,
};

/**
 * One hammer throw attempt, no balance to manage. Press and hold: the athlete starts
 * spinning and speeds up by itself, and the left stick walks you around the field (your
 * walking speed adds to the throw). Stay behind the line at z = 0 until it lands. A power bar swings up and down, and the head
 * comes round to the front once a turn. Swipe or let go when the bar is high and the
 * head is out in front of you. The swipe's direction steers and lifts the throw.
 *
 * World: x to the right, y up, the throw goes toward -z. The athlete is at (0, 0).
 */
export class HammerThrow {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.phase = 'ready';   // ready, spin, flight, done
    this.t = 0; this.spinT = 0;
    this.theta = -Math.PI / 2; // starts behind, swinging round
    this.omega = HAMMER.OMEGA_START;
    this.phi = 0.5;
    this.pos = { x: 0, z: HAMMER.START_Z }; this.vel = { x: 0, z: 0 }; this.fouled = '';
    this.bar = 0.5; this.barPhase = this.rand() * Math.PI * 2;
    this.turns = 0;
    this.hammer = { p: { x: HAMMER.R, y: HAMMER.HC, z: 0 }, v: { x: 0, y: 0, z: 0 } };
    this.res = null; this.release = null;
  }

  get stress() { return clamp((this.omega - 2) / (HAMMER.OMEGA_MAX - 2), 0, 1); }

  head(theta = this.theta, phi = this.phi) {
    const R = HAMMER.R, c = Math.cos(theta), s = Math.sin(theta);
    return { x: this.pos.x + R * c, y: HAMMER.HC + R * s * Math.sin(phi), z: this.pos.z - R * s * Math.cos(phi) };
  }

  gap() { return this.pos.z - HAMMER.FOOT; }

  /** Walk with the left stick (mx right, my up the field). */
  walk(dt, input, free) {
    const H = HAMMER, m = Math.min(1, Math.hypot(input.mx || 0, input.my || 0));
    const tx = free && m > 0.1 ? (input.mx || 0) * H.MOVE_V : 0, tz = free && m > 0.1 ? -(input.my || 0) * H.MOVE_V : 0;
    const dx = tx - this.vel.x, dz = tz - this.vel.z, d = Math.hypot(dx, dz) || 1, lim = (free ? H.MOVE_ACCEL : 8) * dt, k = Math.min(1, lim / d);
    this.vel.x += dx * k; this.vel.z += dz * k;
    this.pos.x = clamp(this.pos.x + this.vel.x * dt, -H.HALF_W, H.HALF_W);
    this.pos.z = Math.min(H.BACK_Z, this.pos.z + this.vel.z * dt);
  }

  /** input: { spin: held, release: swipe or let go this frame, aim: -1..1, loft: 0..1, mx, my: walking } */
  step(dt, input) {
    if (this.phase === 'done') return;
    this.t += dt;
    this.walk(dt, input, this.phase !== 'flight');
    if (this.phase !== 'flight' && this.gap() <= 0) return this.end(result({ foul: true, reason: 'Over the line' }));
    if (this.phase === 'ready') { if (input.spin) this.phase = 'spin'; else return; }
    if (this.phase === 'spin') this.spin(dt, input);
    else if (this.phase === 'flight') this.fly(dt);
  }

  spin(dt, input) {
    const H = HAMMER;
    if (this.t > H.TIME_LIMIT) return this.end(result({ foul: true, reason: 'Out of time' }));
    this.spinT += dt;
    this.omega = clamp(this.omega + H.SPIN_UP * (1 - 0.55 * this.omega / H.OMEGA_MAX) * dt, 0, H.OMEGA_MAX);
    const target = lerp(H.PHI_MIN, H.PHI_MAX, clamp(input.loft ?? 0.5, 0, 1));
    this.phi += (target - this.phi) * Math.min(1, 6 * dt);
    this.phi = Math.min(this.phi, Math.asin((H.HC - 0.2) / H.R));
    const prev = this.theta;
    this.theta += this.omega * dt;
    if (Math.floor(this.theta / (2 * Math.PI)) > Math.floor(prev / (2 * Math.PI))) this.turns++;
    // the power bar swings faster as the spin does
    this.barPhase += 2 * Math.PI * H.BAR_HZ * (0.55 + 0.45 * this.stress) * dt;
    this.bar = 0.5 + 0.5 * Math.sin(this.barPhase);
    this.hammer.p = this.head();
    if (input.release || !input.spin) this.letGo(input);
  }

  letGo(input = {}) {
    const H = HAMMER, th = this.theta, phi = this.phi, w = this.omega;
    const s = Math.sin(th), c = Math.cos(th);
    const sp = w * H.R * lerp(H.POWER_MIN, 1, this.bar);
    const vx = -s * sp, vf = c * Math.cos(phi) * sp, vy = c * Math.sin(phi) * sp;
    const raw = Math.atan2(vx, vf);
    let heading = (vf > 0 ? raw * H.STEER : raw) + H.AIM * clamp(input.aim ?? 0, -1, 1);
    const vh = Math.hypot(vx, vf);
    let vyy = vy, vhh = vh, how = 'thrown';
    if (w < H.MIN_SPIN) { how = 'dropped'; vhh = 0.5; vyy = 0; }
    this.release = { how, theta: th, phi, omega: w, power: this.bar, heading, speed: Math.hypot(vhh, vyy), angle: Math.atan2(vyy, vhh), t: this.t };
    const p = this.head();
    this.hammer.p = { x: p.x, y: Math.max(0.3, p.y), z: p.z };
    this.hammer.v = { x: vhh * Math.sin(heading) + this.vel.x, y: vyy, z: -vhh * Math.cos(heading) + this.vel.z };
    this.phase = 'flight'; this.how = how;
  }

  fly(dt) {
    const p = this.hammer.p, v = this.hammer.v, k = HAMMER.DRAG;
    // still sliding to a stop: crossing the line before it lands is a foul
    if (!this.fouled && this.gap() <= 0) this.fouled = 'Over the line';
    const sp = Math.hypot(v.x, v.y, v.z);
    v.x -= k * sp * v.x * dt; v.y -= (G + k * sp * v.y) * dt; v.z -= k * sp * v.z * dt;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    if (p.y <= 0.11) this.land();
  }

  land() {
    const p = this.hammer.p;
    const dz = -p.z;
    const dist = dz; // measured from the line
    p.y = 0.11;
    let foul = false, reason = '';
    if (this.fouled) { foul = true; reason = this.fouled; }
    else if (this.how === 'dropped') { foul = true; reason = 'Dropped it'; }
    else if (dz <= 0) { foul = true; reason = 'Thrown backwards'; }
    this.end(result({ distance: Math.max(0, dist), foul, reason, landing: { x: p.x, z: p.z } }));
  }

  end(res) { this.res = res; this.phase = 'done'; }
}
