import { COURT, PLAYER, PADDLE, clamp, lerp } from './constants.js';
import { reflect, netClearance } from './physics.js';

const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/**
 * Paddle target relative to the body. The control picks the paddle's place
 * (px across the body, py for height). Holding winds the paddle back;
 * releasing swings it forward, faster the longer it was wound.
 */
export const WIND_FULL = 0.55; // seconds of wind-up for a full-power swing
export const SWING_T = 0.26;   // how long the forward swing drives
export function paddleOffset(px, py, wind = 0, swing = null) {
  const lat = clamp(px, -1, 1) * PADDLE.LAT;
  let y = lerp(PADDLE.MIN_Y, PADDLE.MAX_Y, (clamp(py, -1, 1) + 1) / 2);
  const over = y > 1.6;
  let fwd = 0.3 - Math.abs(lat) * 0.1;
  if (wind > 0) {
    const w = Math.min(wind / WIND_FULL, 1);
    fwd -= w * 0.6;
    y += over ? w * 0.25 : -w * 0.18;
  }
  if (swing) {
    fwd = 0.95 - Math.abs(lat) * 0.15;
    if (over) y -= 0.5 * swing.power;
    else y += 0.2 * swing.power; // low-to-high path brushes topspin
  }
  return { lat, y, fwd };
}

export const READY = { px: 0.5, py: -0.3 };

/** A player: body movement with momentum and stamina, and a physical paddle. */
export class Athlete {
  constructor(side) {
    this.side = side; // +1 near (+z), -1 far
    this.pos = { x: 0, z: side * (COURT.HL + 0.3) };
    this.vel = { x: 0, z: 0 };
    this.acc = { x: 0, z: 0 };
    this.stamina = 1;
    this.input = { mx: 0, mz: 0, sprint: false, px: READY.px, py: READY.py, open: 0, hold: false };
    this.wind = 0;
    this.swing = null;
    this.held = false;
    this.paddle = { p: { x: 0, y: 0.9, z: 0 }, v: { x: 0, y: 0, z: 0 }, n: { x: 0, y: 0, z: -side }, cool: 0 };
    this.padPrev = { x: 0, y: 0.9, z: 0 };
    // grip instinct: at contact, tilt the face to the lowest angle that clears
    // the net by a margin (bigger with the face opened). Pace, aim, timing and
    // sweet spot are all still the player's.
    this.paddle.instinct = (ball, pad) => this.instinct(ball, pad);
    this.script = null; // CPU swing path that overrides the spring
    this.speedScale = 1;
    this.snapPaddle();
  }

  place(x, z) {
    this.pos.x = x; this.pos.z = z;
    this.vel.x = this.vel.z = 0;
    this.script = null;
    this.snapPaddle();
  }

  snapPaddle() {
    const t = this.paddleTarget();
    Object.assign(this.paddle.p, t);
    this.paddle.v = { x: 0, y: 0, z: 0 };
    this.padPrev = { ...t };
  }

  paddleTarget() {
    const o = paddleOffset(this.input.px, this.input.py, this.wind, this.swing), s = this.side;
    return { x: this.pos.x + s * o.lat, y: o.y, z: this.pos.z - s * o.fwd };
  }

  speed() { return Math.hypot(this.vel.x, this.vel.z); }

  /** Advance body and paddle. lockZ/xRange constrain a server to the baseline. */
  step(dt, t, lockZ = null, xRange = null) {
    const inp = this.input;
    const fatigue = 0.72 + 0.28 * this.stamina;
    const mag = Math.min(1, Math.hypot(inp.mx, inp.mz));
    const moving = mag > 0.05;
    const canSprint = inp.sprint && this.stamina > 0.05;
    const top = (canSprint ? PLAYER.SPRINT : PLAYER.SPEED) * fatigue * this.speedScale;
    if (canSprint && moving) this.stamina = Math.max(0, this.stamina - PLAYER.STAMINA_DRAIN * dt);
    else this.stamina = Math.min(1, this.stamina + PLAYER.STAMINA_REGEN * dt * (moving ? 0.5 : 1.4));
    const l = Math.hypot(inp.mx, inp.mz) || 1;
    const tx = (inp.mx / l) * mag * top, tz = (inp.mz / l) * mag * top;
    // braking is slower than accelerating: momentum carries you
    const braking = tx * this.vel.x + tz * this.vel.z < 0 || !moving;
    const a = PLAYER.ACCEL * (braking ? 0.75 : 1) * dt;
    const dx = tx - this.vel.x, dz = tz - this.vel.z, dl = Math.hypot(dx, dz);
    const ox = this.vel.x, oz = this.vel.z;
    if (dl > a) { this.vel.x += (dx / dl) * a; this.vel.z += (dz / dl) * a; } else { this.vel.x = tx; this.vel.z = tz; }
    this.acc.x = (this.vel.x - ox) / dt; this.acc.z = (this.vel.z - oz) / dt;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const s = this.side;
    this.pos.x = clamp(this.pos.x, -COURT.HW - 2.6, COURT.HW + 2.6);
    if (s > 0) this.pos.z = clamp(this.pos.z, 0.25, COURT.HL + 3.4);
    else this.pos.z = clamp(this.pos.z, -COURT.HL - 3.4, -0.25);
    if (lockZ !== null) { this.pos.z = lockZ; this.vel.z = 0; }
    if (xRange) this.pos.x = clamp(this.pos.x, xRange[0], xRange[1]);
    this.stepPaddle(dt, t);
  }

  stepPaddle(dt, t) {
    const pd = this.paddle, s = this.side;
    this.padPrev = { ...pd.p };
    pd.cool = Math.max(0, pd.cool - dt);
    const sc = this.script;
    if (sc && t >= sc.t0 && t <= sc.t1) {
      // scripted swing (CPU): ride the planned path through the contact point
      const k = t - sc.tc;
      const want = { x: sc.pc.x + sc.u.x * k, y: sc.pc.y + sc.u.y * k, z: sc.pc.z + sc.u.z * k };
      const blend = 1 - Math.exp(-dt * 60);
      pd.p.x += (want.x - pd.p.x) * blend; pd.p.y += (want.y - pd.p.y) * blend; pd.p.z += (want.z - pd.p.z) * blend;
      pd.v = { ...sc.u };
      pd.n = { ...sc.n };
      return;
    }
    if (sc && t > sc.t1) this.script = null;
    // hold to wind, release to swing
    const hold = !!this.input.hold;
    if (hold) { this.wind += dt; this.swing = null; }
    else if (this.held) { this.swing = { t: 0, power: clamp(this.wind / WIND_FULL, 0.08, 1) }; this.wind = 0; }
    this.held = hold;
    if (this.swing && (this.swing.t += dt) > SWING_T) this.swing = null;
    const tg = sc && t < sc.t0 ? sc.wind : this.paddleTarget();
    const bv = { x: this.vel.x, y: 0, z: this.vel.z };
    const k = this.swing ? 110 + this.swing.power ** 2 * 750 : PADDLE.K;
    const c = 2 * Math.sqrt(k) * (this.swing ? 0.9 : PADDLE.ZETA);
    for (const ax of ['x', 'y', 'z']) {
      const acc = k * (tg[ax] - pd.p[ax]) - c * (pd.v[ax] - bv[ax]);
      pd.v[ax] += acc * dt;
    }
    // arm speed limit, relative to the body
    const rv = { x: pd.v.x - bv.x, y: pd.v.y, z: pd.v.z - bv.z };
    const rs = Math.hypot(rv.x, rv.y, rv.z);
    if (rs > PADDLE.MAX_SPEED) {
      const f = PADDLE.MAX_SPEED / rs;
      pd.v.x = bv.x + rv.x * f; pd.v.y = rv.y * f; pd.v.z = bv.z + rv.z * f;
    }
    pd.p.x += pd.v.x * dt; pd.p.y += pd.v.y * dt; pd.p.z += pd.v.z * dt;
    pd.p.y = clamp(pd.p.y, 0.06, 2.5);
    // face: toward the net, angled by where the paddle is and how it moves
    const lat = (pd.p.x - this.pos.x) * s;
    const vLat = rv.x * s;
    const h = pd.p.y;
    let pitch = 0.12 + this.input.open * 0.75 + Math.max(0, 0.6 - h) * 0.55 - Math.max(0, h - 1.7) * 0.7;
    const yaw = clamp(-lat * 0.28 + vLat * 0.025, -0.6, 0.6);
    const f = { x: 0, z: -s }, r = { x: s, z: 0 };
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const nt = { x: (f.x * cy + r.x * sy) * cp, y: sp, z: (f.z * cy + r.z * sy) * cp };
    const b = 1 - Math.exp(-dt * 30);
    const n = { x: pd.n.x + (nt.x - pd.n.x) * b, y: pd.n.y + (nt.y - pd.n.y) * b, z: pd.n.z + (nt.z - pd.n.z) * b };
    const nl = Math.hypot(n.x, n.y, n.z);
    pd.n = { x: n.x / nl, y: n.y / nl, z: n.z / nl };
  }

  instinct(ball, pad) {
    if (this.script) return pad.n;
    const n = pad.n;
    const hl = Math.hypot(n.x, n.z) || 1;
    const hx = n.x / hl, hz = n.z / hl;
    const want = 0.12 + this.input.open * 1.1;
    const at = (phi) => {
      const m = { x: hx * Math.cos(phi), y: Math.sin(phi), z: hz * Math.cos(phi) };
      const v = reflect(ball.v, pad.v, m);
      return v ? netClearance(ball.p, v, v.spin) : -1;
    };
    let lo = -0.7, best = -0.7, bestC = -Infinity, found = null;
    for (let phi = -0.7; phi <= 1.25; phi += 0.1) {
      const c = at(phi);
      if (c > bestC) { bestC = c; best = phi; }
      if (c >= want) { found = phi; break; }
      lo = phi;
    }
    let phi = best;
    if (found !== null) {
      let a = found === -0.7 ? -0.7 : lo, b = found;
      if (found > -0.7) for (let i = 0; i < 6; i++) { const mid = (a + b) / 2; if (at(mid) >= want) b = mid; else a = mid; }
      phi = b;
    }
    return { x: hx * Math.cos(phi), y: Math.sin(phi), z: hz * Math.cos(phi) };
  }

  /** Compact state for the network. */
  snapshot() {
    const r = (v) => Math.round(v * 1000) / 1000;
    const p = this.paddle;
    return {
      x: r(this.pos.x), z: r(this.pos.z), vx: r(this.vel.x), vz: r(this.vel.z),
      p: [r(p.p.x), r(p.p.y), r(p.p.z)], v: [r(p.v.x), r(p.v.y), r(p.v.z)], n: [r(p.n.x), r(p.n.y), r(p.n.z)],
    };
  }
}
