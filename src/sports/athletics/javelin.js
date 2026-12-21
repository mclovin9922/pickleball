import { G, clamp, lerp, DEG, rng, Balance, result } from './common.js';

// Real javelin geometry: an 8 m arc and a 28.96 degree landing sector. The runway is
// 4 m wide at the line, which is what the sector comes to there.
export const JAV = {
  RUN: 30,             // runway length behind the line
  ARC_R: 8,
  SECTOR: 14.48 * DEG, // half the sector
  V_MAX: 9.4,          // top run-up speed (m/s)
  ACCEL: 3.6,
  COCK_AT: 14,         // distance from the line where the arm starts going back
  COCK_T: 1.0,        // time to wind the arm all the way back
  WHIP_T: 0.16,        // from letting go to the javelin leaving the hand
  PLANT_BRAKE: 15,     // how hard planting your feet stops you (m/s^2)
  ARM: 23.5,           // throwing speed from the arm at full wind-up
  LANE: 2.0,
  TIME_LIMIT: 25,           // runway half width
  LOFT_MIN: 24 * DEG,
  LOFT_MAX: 46 * DEG,
  // flight
  KQ: 0.0072,          // dynamic pressure x area / mass
  CD0: 0.1,
  CDI: 0.55,           // induced drag
  KM: 0.011,           // how strongly the tail pulls the nose into the wind
  CQ: 2.5,             // pitch damping
  FOOT: 0.35,          // front foot ahead of the body centre
};

/**
 * One javelin attempt. Hold to run, steer with lean to keep your balance and run
 * straight, slide up or down to choose the throw's angle, and let go to throw. Let go
 * too late and you slide over the line (foul). Let go too early and you throw from a
 * slow walk. The javelin must land tip first.
 *
 * World: x right, y up, the throw goes toward -z. The foul line is z = 0. The athlete
 * starts at z = RUN.
 */
export class JavelinThrow {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.bal = new Balance(this.rand, { shove: 3 });
    this.phase = 'ready'; // ready, run, throw, flight, done
    this.t = 0;
    this.pos = { x: 0, z: JAV.RUN };
    this.heading = 0;     // run direction, + is to the right
    this.speed = 0;
    this.cock = 0;        // arm wound back, 0..1
    this.loft = 0.5;
    this.whip = 0;
    this.jav = { p: { x: 0, y: 1.6, z: JAV.RUN }, v: { x: 0, y: 0, z: 0 }, pitch: 0, q: 0 };
    this.res = null;
    this.release = null;
  }

  /** How far the front foot is from the foul line. */
  gap() { return this.pos.z - JAV.FOOT * Math.cos(this.heading); }

  step(dt, input) {
    if (this.phase === 'done') return;
    this.t += dt;
    if (this.phase === 'ready') {
      if (input.run) this.phase = 'run';
      else return;
    }
    if (this.phase === 'run') this.run(dt, input);
    else if (this.phase === 'throw') this.throwing(dt, input);
    else if (this.phase === 'flight') this.fly(dt);
  }

  move(dt) {
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z -= Math.cos(this.heading) * this.speed * dt;
  }

  run(dt, input) {
    const b = this.bal;
    if (this.t > JAV.TIME_LIMIT) return this.fault('Out of time');
    this.loft = clamp(input.loft ?? 0.5, 0, 1);
    b.step(dt, input.lean || 0, clamp(this.speed / JAV.V_MAX, 0, 1));
    // leaning steers; the runner settles back toward straight
    this.heading += (0.55 * b.lam * (0.3 + this.speed / JAV.V_MAX) - 0.9 * this.heading) * dt;
    if (input.run) this.speed = Math.min(JAV.V_MAX, this.speed + JAV.ACCEL * dt);
    else if (this.speed > 0) return this.beginThrow();
    if (this.gap() < JAV.COCK_AT) this.cock = Math.min(1, this.cock + dt / JAV.COCK_T);
    this.move(dt);
    if (b.fallen) return this.fault('Lost your footing', true);
    if (this.gap() <= 0) return this.fault('Over the line');
    if (Math.abs(this.pos.x) > JAV.LANE) return this.fault('Ran out of the lane');
  }

  beginThrow() {
    this.phase = 'throw';
    this.whip = 0;
    this.armAtLift = clamp(0.7 + 0.3 * this.cock, 0, 1);
  }

  throwing(dt, input) {
    const b = this.bal;
    b.step(dt, input.lean || 0, 0.5);
    this.whip += dt;
    this.speed = Math.max(0, this.speed - JAV.PLANT_BRAKE * dt);
    this.heading += 0.3 * b.lam * dt;
    this.move(dt);
    if (b.fallen) return this.fault('Lost your footing', true);
    if (this.gap() <= 0) return this.fault('Over the line');
    if (Math.abs(this.pos.x) > JAV.LANE) return this.fault('Ran out of the lane');
    if (this.whip >= JAV.WHIP_T) this.letGo();
  }

  letGo() {
    const b = this.bal;
    const arm = this.armAtLift * (1 - 0.3 * clamp(Math.abs(b.lam) / b.fall, 0, 1));
    const speed = JAV.ARM * arm + 0.9 * this.speed;
    const loft = lerp(JAV.LOFT_MIN, JAV.LOFT_MAX, this.loft);
    // leaning back tips the nose up: too much and it stalls
    const pitch = loft + 0.45 * b.lam + 0.012 * this.rand.gauss();
    const heading = this.heading + 0.25 * b.lam;
    this.release = { speed, loft, pitch, heading, arm, run: this.speed, t: this.t };
    const j = this.jav;
    j.p = { x: this.pos.x + Math.sin(heading) * 0.7, y: 1.9, z: this.pos.z - Math.cos(heading) * 0.7 };
    j.s = 0; j.vh = speed * Math.cos(loft); j.vy = speed * Math.sin(loft);
    j.pitch = pitch; j.q = 0;
    j.heading = heading;
    j.origin = { x: j.p.x, z: j.p.z };
    this.phase = 'flight';
  }

  /** Flight in the vertical plane along the throw's heading. */
  fly(dt) {
    const j = this.jav;
    // the thrower is still sliding to a stop: crossing the line before the javelin lands is a foul
    if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - JAV.PLANT_BRAKE * dt);
      this.move(dt);
      if (!this.fouled && this.gap() <= 0) this.fouled = 'Over the line';
      if (!this.fouled && Math.abs(this.pos.x) > JAV.LANE) this.fouled = 'Ran out of the lane';
    }
    const V = Math.hypot(j.vh, j.vy);
    const gamma = Math.atan2(j.vy, j.vh);
    let a = j.pitch - gamma; // angle of attack
    a = Math.atan2(Math.sin(a), Math.cos(a));
    // lift grows with angle of attack, then stalls
    const stall = 0.32;
    const CL = Math.abs(a) < stall ? 4.2 * a : 4.2 * stall * Math.sign(a) * Math.max(0, 1 - (Math.abs(a) - stall) * 2.2);
    const CD = JAV.CD0 + JAV.CDI * CL * CL + 0.8 * Math.max(0, Math.abs(a) - stall) ** 2;
    const qd = JAV.KQ * V * V;
    const lift = qd * CL, drag = qd * CD;
    // lift acts at right angles to the path (up when level), drag against it
    const ax = (-drag * Math.cos(gamma)) + (-lift * Math.sin(gamma));
    const ay = (-drag * Math.sin(gamma)) + (lift * Math.cos(gamma)) - G;
    j.vh += ax * dt; j.vy += ay * dt;
    j.q += (-JAV.KM * V * V * a - JAV.CQ * j.q) * dt;
    j.pitch += j.q * dt;
    j.s += j.vh * dt; j.p.y += j.vy * dt;
    j.p.x = j.origin.x + Math.sin(j.heading) * j.s;
    j.p.z = j.origin.z - Math.cos(j.heading) * j.s;
    if (j.p.y <= 0.05) this.land();
  }

  land() {
    const j = this.jav, p = j.p;
    p.y = 0.05;
    // distance from the arc: the arc's centre is ARC_R behind the line
    const cx = 0, cz = JAV.ARC_R;
    const dx = p.x - cx, dz = cz - p.z;
    const dist = Math.hypot(dx, dz) - JAV.ARC_R;
    const ang = Math.atan2(dx, dz);
    const tip = j.pitch < -0.02; // nose below the tail: the tip hits first
    let foul = false, reason = '';
    if (this.fouled) { foul = true; reason = this.fouled; }
    else if (!tip) { foul = true; reason = 'Flat landing: the tip must hit first'; }
    else if (Math.abs(ang) > JAV.SECTOR) { foul = true; reason = 'Landed outside the sector'; }
    this.end(result({ distance: Math.max(0, dist), foul, reason, landing: { x: p.x, z: p.z }, angle: ang, tipFirst: tip }));
  }

  fault(reason, fell = false) {
    this.fell = fell;
    this.end(result({ foul: true, reason }));
  }

  end(res) { this.res = res; this.phase = 'done'; }
}
