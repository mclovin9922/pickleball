import { G, clamp, lerp, DEG, rng, Balance, result } from './common.js';

// Real hammer throw numbers: a 2.135 m circle and a 34.92 degree landing sector.
export const HAMMER = {
  R: 1.9,              // athlete's centre to the hammer head while it spins
  HC: 1.25,            // height of the hands
  CIRCLE_R: 1.0675,
  SECTOR: 17.46 * DEG, // half the sector
  OMEGA_MAX: 15.8,     // rad/s (about 2.5 turns a second)
  OMEGA_START: 2.5,
  SPIN_UP: 9,          // how hard holding pushes the spin up (rad/s^2)
  DRAG: 0.0009,        // air drag, a = -DRAG |v| v
  STEER: 0.4,          // how much of a late or early release turns into a sideways throw
  PHI_MIN: 22 * DEG,   // flattest and steepest the spinning hammer's plane gets
  PHI_MAX: 50 * DEG,
  TIME_LIMIT: 20,
  MIN_SPIN: 4,         // letting go slower than this just drops the hammer
};

/**
 * One hammer throw attempt. Hold to spin up, keep your balance with lean, pick the
 * steepness of the throw with loft, and let go when the hammer swings out in front
 * of you. Faster is farther, but the faster you spin the harder you are to hold up
 * and the shorter the moment to let go.
 *
 * World: x to the right, y up, the throw goes toward -z. The athlete stands at the
 * circle's centre (0, 0).
 */
export class HammerThrow {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.bal = new Balance(this.rand, { unstable: 1.2, gain: 10, shove: 1.4 });
    this.phase = 'ready';   // ready, spin, flight, done
    this.t = 0;
    this.theta = -Math.PI / 2; // starts behind, swinging round
    this.omega = HAMMER.OMEGA_START;
    this.phi = 0.5;
    this.pos = { x: 0, z: 0 };
    this.turns = 0;
    this.hammer = { p: { x: HAMMER.R, y: HAMMER.HC, z: 0 }, v: { x: 0, y: 0, z: 0 } };
    this.res = null;
    this.release = null;
  }

  get stress() { return clamp((this.omega - 2) / (HAMMER.OMEGA_MAX - 2), 0, 1); }

  /** Where the head is for the current orbit. */
  head(theta = this.theta, phi = this.phi) {
    const R = HAMMER.R, c = Math.cos(theta), s = Math.sin(theta);
    return {
      x: this.pos.x + R * c,
      y: HAMMER.HC + R * s * Math.sin(phi),
      z: this.pos.z - R * s * Math.cos(phi),
    };
  }

  step(dt, input) {
    if (this.phase === 'done') return;
    this.t += dt;
    if (this.phase === 'ready') {
      if (input.spin) this.phase = 'spin';
      else return;
    }
    if (this.phase === 'spin') return this.spin(dt, input);
    if (this.phase === 'flight') this.fly(dt);
  }

  spin(dt, input) {
    const H = HAMMER, b = this.bal;
    if (this.t > H.TIME_LIMIT) return this.end(result({ foul: true, reason: 'Out of time' }));
    const letting = this.held && !input.spin; // finger came up
    this.held = !!input.spin;
    b.step(dt, input.lean || 0, this.stress);
    // holding spins it up; bad balance bleeds the speed away, letting go slows it
    const sag = 1 - 0.55 * clamp(Math.abs(b.lam) / b.fall, 0, 1);
    // spinPower (0..1) is how hard the thumb is circling; a plain held button counts as full power
    const pw = clamp(input.spinPower ?? (input.spin ? 1 : 0), 0, 1);
    this.omega += (H.SPIN_UP * pw * (1 - this.omega / H.OMEGA_MAX) * sag - 2.2 * (1 - pw)) * dt;
    this.omega = clamp(this.omega, 0, H.OMEGA_MAX);
    const target = lerp(H.PHI_MIN, H.PHI_MAX, clamp(input.loft ?? 0.5, 0, 1));
    this.phi += (target - this.phi) * Math.min(1, 6 * dt);
    this.phi = Math.min(this.phi, Math.asin((H.HC - 0.2) / H.R));
    const prev = this.theta;
    this.theta += this.omega * dt;
    if (Math.floor(this.theta / (2 * Math.PI)) > Math.floor(prev / (2 * Math.PI))) this.turns++;
    // leaning pulls the feet along: that is how you walk out of the circle
    this.pos.x += 1.3 * b.lam * (0.4 + 0.6 * this.omega / H.OMEGA_MAX) * dt;
    const h = this.head();
    this.hammer.p = h;
    if (Math.abs(this.pos.x) > H.CIRCLE_R - 0.05) return this.end(result({ foul: true, reason: 'Stepped out of the circle' }));
    if (b.fallen && Math.abs(b.lam) > b.fall + 0.35) return this.letGo('fell');
    if (!input.spin && this.omega < H.MIN_SPIN) return this.letGo('dropped');
    if (letting) this.letGo(b.fallen ? 'fell' : 'thrown');
  }

  /** Let go now: work out the launch from where the head is in its orbit. */
  letGo(how) {
    const H = HAMMER, th = this.theta, phi = this.phi, w = this.omega;
    const s = Math.sin(th), c = Math.cos(th);
    const sp = w * H.R;
    // velocity of the head: along the orbit
    const vx = -s * sp, vf = c * Math.cos(phi) * sp, vy = c * Math.sin(phi) * sp;
    const raw = Math.atan2(vx, vf);
    let heading = vf > 0 ? raw * H.STEER : raw; // out in front: only a fraction of a mistimed release steers; behind: all of it
    heading += 0.25 * this.bal.lam;
    const vh = Math.hypot(vx, vf);
    let vyy = vy, vhh = vh;
    if (how === 'fell') { heading += (this.rand() - 0.5) * 1.6; vhh *= 0.6; }
    if (how === 'dropped') { vhh = 0.5; vyy = 0; }
    this.release = { how, theta: th, phi, omega: w, heading, speed: Math.hypot(vhh, vyy), angle: Math.atan2(vyy, vhh), t: this.t };
    const p = this.head();
    this.hammer.p = { x: p.x, y: Math.max(0.3, p.y), z: p.z };
    this.hammer.v = { x: vhh * Math.sin(heading), y: vyy, z: -vhh * Math.cos(heading) };
    this.phase = 'flight';
    this.how = how;
  }

  fly(dt) {
    const p = this.hammer.p, v = this.hammer.v, k = HAMMER.DRAG;
    const sp = Math.hypot(v.x, v.y, v.z);
    v.x -= k * sp * v.x * dt; v.y -= (G + k * sp * v.y) * dt; v.z -= k * sp * v.z * dt;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    if (p.y <= 0.11) this.land();
  }

  land() {
    const p = this.hammer.p;
    const dx = p.x, dz = -p.z; // dz is how far out in front
    const dist = Math.hypot(dx, dz) - HAMMER.CIRCLE_R;
    const ang = Math.atan2(dx, dz);
    p.y = 0.11;
    let foul = false, reason = '';
    if (this.how === 'fell') { foul = true; reason = 'Lost your footing'; }
    else if (this.how === 'dropped') { foul = true; reason = 'Dropped it'; }
    else if (dz <= 0 || Math.abs(ang) > HAMMER.SECTOR) { foul = true; reason = 'Landed outside the sector'; }
    this.end(result({ distance: Math.max(0, dist), foul, reason, landing: { x: p.x, z: p.z }, angle: ang }));
  }

  end(res) {
    this.res = res;
    this.phase = 'done';
  }
}
