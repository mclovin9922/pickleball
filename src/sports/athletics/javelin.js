import { G, clamp, lerp, DEG, rng, result } from './common.js';

export const JAV = {
  RUN: 30,             // how far behind the line you start
  HALF_W: 12,          // the field is this wide either side of the middle
  V_MAX: 9.4,          // top run-up speed (m/s)
  ACCEL: 5,
  TURN: 4.5,           // how fast the runner can turn (rad/s)
  WHIP_T: 0.12,        // from the flick to the javelin leaving the hand
  PLANT_BRAKE: 15,     // how hard planting your feet stops you (m/s^2)
  ARM: 23.5,           // throwing speed from the arm at full wind-up
  ARM_FOLLOW: 18,      // how closely the arm follows the right stick
  FLICK_V: 5,          // stick speed (units/s) that counts as a throw
  COCK_MIN: 0.6,       // the arm must have been pulled back this far
  TIME_LIMIT: 35,
  LOFT_MIN: 22 * DEG,
  LOFT_MAX: 46 * DEG,
  // flight
  KQ: 0.0072, CD0: 0.1, CDI: 0.55, KM: 0.011, CQ: 2.5,
  FOOT: 0.35,          // front foot ahead of the body centre
};

/**
 * One javelin attempt, no balance. The left stick runs (it points where you run). The
 * right stick is your throwing arm: pull it down to draw the javelin back, then flick it
 * up to throw. How high the stick finishes sets the angle, and a sideways push steers.
 * The front foot may not cross the line at z = 0 until the javelin has landed, and the
 * javelin has to land tip first.
 *
 * World: x right, y up, the throw goes toward -z. The athlete starts at z = RUN.
 */
export class JavelinThrow {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.phase = 'ready'; // ready, run, whip, flight, done
    this.t = 0;
    this.pos = { x: 0, z: JAV.RUN };
    this.heading = 0;     // 0 = toward -z, + is to the right
    this.speed = 0;
    this.arm = { x: 0, y: 0 };
    this.cock = 0;        // arm wound back, 0..1
    this.cockPeak = 0;
    this.whip = 0;
    this.jav = { p: { x: 0, y: 1.6, z: JAV.RUN }, v: { x: 0, y: 0, z: 0 }, pitch: 0, q: 0 };
    this.res = null; this.release = null; this.fouled = '';
    this.wind = this.rand.gauss() * 1.6; // a gentle crosswind, different every throw
  }

  gap() { return this.pos.z - JAV.FOOT * Math.cos(this.heading); }

  /** input: { mx, my } left stick (my up = run ahead), { ax, ay } right stick (the throwing arm) */
  step(dt, input) {
    if (this.phase === 'done') return;
    this.t += dt;
    const prevY = this.arm.y, k = Math.min(1, JAV.ARM_FOLLOW * dt);
    this.arm.x += ((input.ax || 0) - this.arm.x) * k;
    this.arm.y += ((input.ay || 0) - this.arm.y) * k;
    const dy = (this.arm.y - prevY) / dt;
    this.cock = clamp(-this.arm.y, 0, 1);
    this.cockPeak = Math.max(this.cock, this.cockPeak - dt / 0.8);
    if (this.phase === 'ready') {
      if (Math.hypot(input.mx || 0, input.my || 0) > 0.2) this.phase = 'run'; else return;
    }
    if (this.phase === 'run') this.run(dt, input, dy);
    else if (this.phase === 'whip') this.whipping(dt);
    else if (this.phase === 'flight') this.fly(dt);
  }

  move(dt) {
    this.pos.x = clamp(this.pos.x + Math.sin(this.heading) * this.speed * dt, -JAV.HALF_W, JAV.HALF_W);
    this.pos.z = Math.min(JAV.RUN + 6, this.pos.z - Math.cos(this.heading) * this.speed * dt);
  }

  run(dt, input, dy) {
    if (this.t > JAV.TIME_LIMIT) return this.fault('Out of time');
    const m = Math.min(1, Math.hypot(input.mx || 0, input.my || 0));
    if (m > 0.2) {
      const want = Math.atan2(input.mx, input.my);
      let d = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
      const lim = JAV.TURN * dt;
      this.heading += clamp(d, -lim, lim);
    }
    const target = m > 0.2 ? JAV.V_MAX * m * (1 - 0.25 * this.cock) : 0;
    const dv = target - this.speed;
    this.speed += clamp(dv, -JAV.ACCEL * 2 * dt, JAV.ACCEL * dt);
    this.move(dt);
    if (this.gap() <= 0) return this.fault('Over the line');
    // pulled back, then snapped forward
    if (this.cockPeak >= JAV.COCK_MIN && dy > JAV.FLICK_V && this.arm.y > -0.6) {
      this.phase = 'whip'; this.whip = 0; this.flickCock = this.cockPeak;
    }
  }

  whipping(dt) {
    this.whip += dt;
    this.speed = Math.max(0, this.speed - JAV.PLANT_BRAKE * dt);
    this.move(dt);
    if (this.gap() <= 0) return this.fault('Over the line');
    if (this.whip >= JAV.WHIP_T) this.letGo();
  }

  letGo() {
    const arm = JAV.ARM * (0.45 + 0.55 * this.flickCock);
    const speed = arm + 0.9 * this.speed;
    const pitch = lerp(JAV.LOFT_MIN, JAV.LOFT_MAX, clamp((this.arm.y + 0.3) / 1.0, 0, 1)) + 0.03 * this.rand.gauss();
    const heading = this.heading + 0.3 * clamp(this.arm.x, -1, 1);
    this.release = { speed, pitch, heading, arm, run: this.speed, cock: this.flickCock, t: this.t };
    const j = this.jav;
    j.p = { x: this.pos.x + Math.sin(heading) * 0.7, y: 1.9, z: this.pos.z - Math.cos(heading) * 0.7 };
    j.drift = 0; j.s = 0; j.vh = speed * Math.cos(pitch); j.vy = speed * Math.sin(pitch);
    j.pitch = pitch; j.q = 0; j.heading = heading;
    j.origin = { x: j.p.x, z: j.p.z };
    this.phase = 'flight';
  }

  fly(dt) {
    const j = this.jav;
    // still sliding to a stop: crossing the line before the javelin lands is a foul
    if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - JAV.PLANT_BRAKE * dt);
      this.move(dt);
      if (!this.fouled && this.gap() <= 0) this.fouled = 'Over the line';
    }
    const V = Math.hypot(j.vh, j.vy);
    const gamma = Math.atan2(j.vy, j.vh);
    let a = j.pitch - gamma;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const stall = 0.32;
    const CL = Math.abs(a) < stall ? 4.2 * a : 4.2 * stall * Math.sign(a) * Math.max(0, 1 - (Math.abs(a) - stall) * 2.2);
    const CD = JAV.CD0 + JAV.CDI * CL * CL + 0.8 * Math.max(0, Math.abs(a) - stall) ** 2;
    const qd = JAV.KQ * V * V;
    const lift = qd * CL, drag = qd * CD;
    const ax = (-drag * Math.cos(gamma)) + (-lift * Math.sin(gamma));
    const ay = (-drag * Math.sin(gamma)) + (lift * Math.cos(gamma)) - G;
    j.vh += ax * dt; j.vy += ay * dt;
    j.q += (-JAV.KM * V * V * a - JAV.CQ * j.q) * dt;
    j.pitch += j.q * dt;
    j.s += j.vh * dt; j.p.y += j.vy * dt;
    j.drift += this.wind * 0.45 * dt;
    j.p.x = j.origin.x + Math.sin(j.heading) * j.s + j.drift;
    j.p.z = j.origin.z - Math.cos(j.heading) * j.s;
    if (j.p.y <= 0.05) this.land();
  }

  land() {
    const j = this.jav, p = j.p;
    p.y = 0.05;
    const dist = -p.z; // measured from the line
    const tip = j.pitch < -0.02;
    let foul = false, reason = '';
    if (this.fouled) { foul = true; reason = this.fouled; }
    else if (p.z >= 0) { foul = true; reason = 'Landed short of the line'; }
    else if (!tip) { foul = true; reason = 'Flat landing: the tip must hit first'; }
    this.end(result({ distance: Math.max(0, dist), foul, reason, landing: { x: p.x, z: p.z }, tipFirst: tip }));
  }

  fault(reason) { this.end(result({ foul: true, reason })); }
  end(res) { this.res = res; this.phase = 'done'; }
}
