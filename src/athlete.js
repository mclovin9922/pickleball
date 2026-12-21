import { COURT, PLAYER, PADDLE, clamp, lerp } from './constants.js';
import { reflect, netClearance, flight } from './physics.js';

const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/**
 * Paddle target relative to the body. The control picks the paddle's place
 * (px across the body, py for height): the left half is the backhand side,
 * the right half the forehand, the top half high contact and the bottom low.
 * Holding winds the paddle back; releasing swings it forward, faster the
 * longer it was wound. `place` ({lat, y}) overrides where the ball is met
 * (tracking) and `rise` scales the low-to-high brush of the swing path.
 */
const NET_MARGIN = 0.07; // how far over the net the grip aims to clear it
const LOW_ARC = 0.16;   // extra clearance on soft swings, which have the least pace to spare // how far over the net the grip aims to clear it
const ROLL = 1.1; // topspin added by a full swing
const DEEP_FROM = 3.2, DEEP_ROLL = 2.4; // hard swings from deep get extra topspin so their pace dips in
const TOP_KNEE = 0.6, TOP_SLOPE = 0.47; // above this, each extra bit of pull adds only this share as much swing
export const WIND_FULL = 0.55; // seconds of wind-up for a full-power swing
export const SWING_T = 0.26;   // how long the forward swing drives
export function paddleOffset(px, py, wind = 0, swing = null, place = null, rise = 1) {
  let lat = clamp(px, -1, 1) * PADDLE.LAT;
  let y = lerp(PADDLE.MIN_Y, PADDLE.MAX_Y, (clamp(py, -1, 1) + 1) / 2);
  const high = py > 0; // high: meet it out in front with a flat punch; low: let it come and lift it
  if (place) { lat = place.lat; y = place.y; }
  const over = y > 1.6;
  let fwd = 0.3 + (high ? 0.2 : -0.05) - Math.abs(lat) * 0.1;
  if (wind > 0) {
    const w = Math.min(wind / WIND_FULL, 1);
    fwd -= w * 0.6;
    y += over ? w * 0.25 : high ? w * 0.05 : -w * 0.18 * rise;
  }
  if (swing) {
    fwd = 0.95 + (high ? 0.1 : 0) - Math.abs(lat) * 0.15;
    if (over) y -= 0.5 * swing.power;
    else if (high) y -= 0.04 * swing.power;  // punch: flat and through
    else y += 0.2 * swing.power * rise;      // low-to-high path brushes topspin
  }
  return { lat, y, fwd };
}

const LEAD = 0.07;      // a swing meets the ball about this long after release
const EARLY_MAX = 0.14; // longest an early release is held, at full assist
const WRIST = 16;       // how fast tracking slides the face onto the ball's line (1/s)
const CROSS = 0.35;     // how far past the body's centre a forehand or backhand still reaches
const REACH_T = PLAYER.REACH + 0.3; // furthest out to the side tracking will reach
const WIND_RATE = WIND_FULL / 0.3;  // the paddle takes 0.3 s to wind all the way back
export const AIM_X = COURT.HW;      // full swipe left or right aims at that sideline
const TIMING_PULL = 1.1;            // radians of pull or push per second early or late
const PULL_MAX = 0.14;
const MOVE_GAIN = 0.3; // share of body speed that goes into the ball (sideways, backing up)
const MOVE_FWD = 0.5;  // share when stepping in
const SERVE_DELAY = 0.05; // drop-to-swing time for a serve
// swing power of a serve from the swipe: even a tap gets a soft serve over
const servePow = (p) => 0.75 + 0.25 * Math.max(0.15, clamp(p ?? 0, 0, 1));
const SERVE_ARC = 0.8; // extra serve net margin at a full swipe

export const READY = { px: 0.5, py: -0.3 };

/** A player: body movement with momentum and stamina, and a physical paddle. */
export class Athlete {
  constructor(side) {
    this.side = side; // +1 near (+z), -1 far
    this.pos = { x: 0, z: side * (COURT.HL + 0.3) };
    this.vel = { x: 0, z: 0 };
    this.acc = { x: 0, z: 0 };
    this.stamina = 1;
    this.input = { mx: 0, mz: 0, sprint: false, px: READY.px, py: READY.py, open: 0, hold: false, power: 0, aimX: 0, cancel: false };
    this.wind = 0;
    this.swing = null;
    this.held = false;
    this.paddle = { p: { x: 0, y: 0.9, z: 0 }, v: { x: 0, y: 0, z: 0 }, n: { x: 0, y: 0, z: -side }, cool: 0 };
    this.padPrev = { x: 0, y: 0.9, z: 0 };
    // grip instinct: at contact, tilt the face to the lowest angle that clears
    // the net by a margin (bigger with the face opened). Pace, aim, timing and
    // sweet spot are all still the player's.
    this.paddle.instinct = (ball, pad, ctx) => this.instinct(ball, pad, ctx);
    this.script = null; // CPU swing path that overrides the spring
    this.speedScale = 1;
    this.track = null;  // predicted incoming flight, for paddle tracking
    this.assist = 0;    // 0 = no tracking, 1 = full
    this.aim = null;
    this.serveOnRelease = false; // set when letting go should drop the ball and serve
    this.autoServe = false;
    this.serveDelay = SERVE_DELAY;
    this.snapPaddle();
  }

  place(x, z) {
    this.pos.x = x; this.pos.z = z;
    this.vel.x = this.vel.z = 0;
    this.script = null;
    this.track = null; this.aim = null; this.pending = null; this.wind = 0; this.swing = null;
    this.serveOnRelease = false; this.autoServe = false;
    this.snapPaddle();
  }

  snapPaddle() {
    const t = this.paddleTarget();
    Object.assign(this.paddle.p, t);
    this.paddle.v = { x: 0, y: 0, z: 0 };
    this.padPrev = { ...t };
  }

  /** 1 for a forehand, -1 for a backhand: which half of the pad the control is in. */
  hand() { return this.input.px >= 0 ? 1 : -1; }

  /** Where across the body the paddle rests: with tracking, only the side counts. */
  placeX() { const A = this.assist || 0; return this.input.px * (1 - A) + this.hand() * 0.55 * A; }
  placeY() { const A = this.assist || 0; return this.input.py * (1 - A) + (this.input.py > 0 ? 0.4 : -0.5) * A; }

  paddleTarget() {
    const s = this.side, aim = this.aim;
    let place = null, rise = 1;
    if (aim && aim.w > 0) {
      // tracking: the hands follow the ball's line. Only where (across and
      // height) is helped; when to swing and how hard stay with the player.
      const o0 = paddleOffset(this.placeX(), this.placeY());
      const w = aim.w;
      place = { lat: o0.lat + ((aim.x - this.pos.x) * s - o0.lat) * w, y: o0.y + (aim.y - o0.y) * w };
      rise = 1 - 0.7 * w;
    }
    const o = paddleOffset(this.placeX(), this.placeY(), this.wind, this.swing, place, rise);
    return { x: this.pos.x + s * o.lat, y: o.y, z: this.pos.z - s * o.fwd };
  }

  /** Where the swipe aims: a point across the opponent's court (x) at mid depth. Shots head along the line to it. */
  target() {
    const s = this.side;
    return { x: s * clamp(this.input.aimX || 0, -1, 1) * AIM_X, z: -s * COURT.HL * 0.55 };
  }

  /** Face direction (yaw, + toward the player's right) that points from p toward the target. */
  yawTo(p) {
    const s = this.side, T = this.target();
    return Math.atan2((T.x - p.x) * s, (p.z - T.z) * s);
  }

  /**
   * Where the incoming ball will cross the paddle's current depth, from the
   * predicted flight in this.track ({path, t0, bounceFirst}). Sets this.aim.
   */
  updateAim(t) {
    this.aim = null;
    const tr = this.track, A = this.assist || 0;
    if (!tr || A <= 0 || this.script) return;
    const s = this.side, zp = this.paddle.p.z, path = tr.path;
    if (tr.serve) {
      // drop serve: follow the falling ball, below the waist
      const k = path.findIndex((q) => tr.t0 + q.t >= t + LEAD);
      if (k < 0) return;
      const q = path[k];
      this.aim = { x: q.x, y: clamp(q.y, PADDLE.MIN_Y, PADDLE.SERVE_MAX_Y - 0.1), w: A, dt: LEAD, v: { x: q.vx, y: q.vy, z: q.vz } };
      return;
    }
    // in the kitchen a volley is a fault, so only the bounce is tracked there
    const bounceFirst = tr.bounceFirst || Math.abs(this.pos.z) < tr.kitchen;
    for (let i = 1; i < path.length; i++) {
      const p0 = path[i - 1], p1 = path[i];
      if (tr.t0 + p1.t < t) continue;
      if ((p0.z - zp) * s >= 0 || (p1.z - zp) * s < 0) continue;
      if (bounceFirst && p1.bounces < 1) continue;
      if (p1.bounces > 1) return;
      const f = (zp - p0.z) / ((p1.z - p0.z) || 1e-6);
      const x = p0.x + (p1.x - p0.x) * f, y = p0.y + (p1.y - p0.y) * f;
      const dt = tr.t0 + p0.t + (p1.t - p0.t) * f - t;
      const rel = (x - this.pos.x) * s, lat = Math.abs(rel);
      if (lat > REACH_T || y > PADDLE.MAX_Y + 0.15 || dt > 1.4) return;
      // only on the chosen side (forehand or backhand), a little past the middle
      const onSide = clamp((rel * this.hand() + CROSS) / 0.2, 0, 1);
      // full strength inside 0.6 s, fading out with distance at the edge of reach
      const w = A * onSide * clamp((1.4 - dt) / 0.8, 0, 1) * clamp((REACH_T - lat) / 0.25, 0, 1);
      const v = { x: p0.vx + (p1.vx - p0.vx) * f, y: p0.vy + (p1.vy - p0.vy) * f, z: p0.vz + (p1.vz - p0.vz) * f };
      this.aim = { x, y: Math.max(y, PADDLE.MIN_Y), w, dt, v };
      return;
    }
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
    this.clock = t;
    this.padPrev = { ...pd.p };
    pd.cool = Math.max(0, pd.cool - dt);
    const sc = this.script;
    if (sc && t >= sc.t0 && t <= sc.t1) {
      // scripted swing (CPU): ride the planned path through the contact point
      const k = t - sc.tc;
      const want = { x: sc.pc.x + sc.u.x * k, y: sc.pc.y + sc.u.y * k, z: sc.pc.z + sc.u.z * k };
      const blend = 1 - Math.exp(-dt * 60);
      pd.p.x += (want.x - pd.p.x) * blend; pd.p.y += (want.y - pd.p.y) * blend; pd.p.z += (want.z - pd.p.z) * blend;
      pd.v = { ...sc.u }; pd.hitV = null; pd.roll = 0; // the planned swing is already the contact velocity
      pd.n = { ...sc.n };
      return;
    }
    if (sc && t > sc.t1) this.script = null;
    // hold to wind, release to swing
    // touch down to wind up, swipe for power (and aim), lift to swing
    const hold = !!this.input.hold;
    // let go in the cancel zone: relax, no swing, no serve
    if (!hold && this.held && this.input.cancel) { this.held = false; this.wind = 0; this.serveOnRelease = false; this.input.cancel = false; }
    if (hold) {
      const want = clamp(this.input.power ?? 1, 0, 1) * WIND_FULL;
      this.wind = this.wind < want ? Math.min(want, this.wind + WIND_RATE * dt) : Math.max(want, this.wind - WIND_RATE * dt);
      this.wind = Math.max(this.wind, 1e-3);
      this.swing = null; this.pending = null; this.autoServe = false;
    } else if (this.held && this.serveOnRelease) {
      // serve: the ball is dropped as you let go and the swing is timed to meet it
      // below the waist, so the serve is all about where you aimed it and how hard
      this.serveOnRelease = false; this.autoServe = true; this.tRel = t;
      this.pending = { at: t + this.serveDelay, power: this.swingPower(), auto: true };
      this.relPower = this.pending.power;
    } else if (this.held) {
      this.tRel = t; // judged at contact against when this swing peaks
      // timing window: a swing released a little early is held at the top
      // until the ball is close enough for it to meet the ball. The ball
      // still comes off as an early swing would send it.
      const early = this.aim ? this.aim.dt - LEAD : 0;
      const delay = clamp(early, 0, EARLY_MAX * (this.assist || 0));
      this.pending = { at: t + delay, power: this.swingPower() };
      this.relPower = this.pending.power;
    }
    if (this.pending && (t >= this.pending.at - 1e-9 || (!this.pending.auto && this.aim && this.aim.dt <= LEAD))) {
      this.swing = { t: 0, power: this.pending.power };
      this.pending = null; this.wind = 0;
    }
    this.held = hold;
    if (this.swing && (this.swing.t += dt) > SWING_T) this.swing = null;
    if (!sc) this.updateAim(t);
    const tg = sc && t < sc.t0 ? sc.wind : this.paddleTarget();
    const bv = { x: this.vel.x, y: 0, z: this.vel.z };
    const k = this.swing ? 110 + this.swing.power ** 1.7 * 750 : PADDLE.K;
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
    const aim = this.aim;
    if (aim && aim.w > 0) {
      // wrist correction: slide the face onto the ball's line without adding
      // paddle speed, so pace and spin still come only from the swing
      const b = aim.w * (1 - Math.exp(-dt * WRIST));
      pd.p.x += (aim.x - pd.p.x) * b;
      pd.p.y += (aim.y - pd.p.y) * b;
    }
    pd.p.y = clamp(pd.p.y, 0.06, 2.5);
    // the ball feels only part of your running speed: stepping in adds a little
    // pace and backing up takes a little off, but the swing sets the power
    // stepping in (toward the net) carries more into the ball than backing up
    const fwd = -bv.z * s, gz = fwd > 0 ? MOVE_FWD : MOVE_GAIN;
    // a hard swing rolls over the ball: topspin that dips it into the court
    // from deep in the court the ball has further to stay in, so the roll grows toward the baseline
    const deep = clamp((Math.abs(this.pos.z) - DEEP_FROM) / (COURT.HL - DEEP_FROM), 0, 1);
    pd.roll = this.swing ? ROLL * this.swing.power ** 2 * (1 + DEEP_ROLL * deep) : 0;
    pd.hitV = { x: pd.v.x - bv.x * (1 - MOVE_GAIN), y: pd.v.y, z: pd.v.z - bv.z * (1 - gz) };
    // face: toward the net, angled by where the paddle is and how it moves
    const lat = (pd.p.x - this.pos.x) * s;
    const vLat = rv.x * s;
    const h = pd.p.y;
    let pitch = 0.12 + this.input.open * 0.75 + Math.max(0, 0.6 - h) * 0.55 - Math.max(0, h - 1.7) * 0.7;
    // the face turns toward where the swipe aims
    const yaw = clamp(this.yawTo(pd.p) + vLat * 0.025, -0.8, 0.8);
    const f = { x: 0, z: -s }, r = { x: s, z: 0 };
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const nt = { x: (f.x * cy + r.x * sy) * cp, y: sp, z: (f.z * cy + r.z * sy) * cp };
    const b = 1 - Math.exp(-dt * 30);
    const n = { x: pd.n.x + (nt.x - pd.n.x) * b, y: pd.n.y + (nt.y - pd.n.y) * b, z: pd.n.z + (nt.z - pd.n.z) * b };
    const nl = Math.hypot(n.x, n.y, n.z);
    pd.n = { x: n.x / nl, y: n.y / nl, z: n.z / nl };
  }

  /**
   * Grip at contact. Turns the face toward the swipe's target and tilts it to
   * the lowest angle that clears the net, using the real contact (pace lost
   * off-centre, twist, spin). Depth is left to the swing's power, and the
   * timing of the release pulls or pushes the shot off line.
   */
  instinct(ball, pad, ctx = {}) {
    if (this.script) return pad.n;
    const twist = ctx.twist || ((q) => q), e = ctx.e ?? PADDLE.REST;
    const s = this.side, T = this.target();
    // a serve has time to set up, so it's given more net margin as the swipe
    // lengthens, which carries it deeper into the box
    const sv = this.autoServe || this.previewServe;
    const pw = clamp(this.swing ? this.swing.power : this.input.power, 0, 1);
    const want = NET_MARGIN + LOW_ARC * (1 - pw) ** 2 + this.input.open * 1.1 + (sv ? SERVE_ARC * (0.3 + 0.7 * Math.max(0.15, clamp(this.input.power, 0, 1))) : 0);
    const face = (yaw, phi) => {
      const hx = s * Math.sin(yaw), hz = -s * Math.cos(yaw);
      return { x: hx * Math.cos(phi), y: Math.sin(phi), z: hz * Math.cos(phi) };
    };
    const pitchFor = (yaw) => {
      const at = (phi) => {
        const v = reflect(ball.v, pad.v, twist(face(yaw, phi)), e, ball.spin, pad.roll);
        return v ? netClearance(ball.p, v, v.spin) : -Infinity;
      };
      let lo = -0.7, best = -0.7, bestC = -Infinity, found = null;
      for (let phi = -0.7; phi <= 1.25; phi += 0.1) {
        const c = at(phi);
        if (c > bestC) { bestC = c; best = phi; }
        if (c >= want) { found = phi; break; }
        lo = phi;
      }
      if (found === null) return best;
      let a = found === -0.7 ? -0.7 : lo, b = found;
      if (found > -0.7) for (let i = 0; i < 6; i++) { const mid = (a + b) / 2; if (at(mid) >= want) b = mid; else a = mid; }
      return b;
    };
    // aim: turn the face until a clean hit heads along the line to the target
    let yaw = this.yawTo(ball.p), phi = pitchFor(yaw);
    for (let i = 0; i < 3; i++) {
      const v = reflect(ball.v, pad.v, face(yaw, phi), e, ball.spin, pad.roll);
      if (!v) break;
      const L = flight(ball.p, v, v.spin);
      const got = Math.atan2((L.x - ball.p.x) * s, (ball.p.z - L.z) * s);
      const wantA = Math.atan2((T.x - ball.p.x) * s, (ball.p.z - T.z) * s);
      if (!isFinite(got) || !isFinite(wantA)) break;
      yaw = clamp(yaw + (wantA - got), -0.8, 0.8);
      phi = pitchFor(yaw);
    }
    // timing: early pulls the ball across the body, late pushes it away
    const hand = (ball.p.x - this.pos.x) * s >= 0 ? 1 : -1;
    yaw += clamp(hand * this.lateness() * TIMING_PULL, -PULL_MAX, PULL_MAX);
    return face(yaw, phi);
  }

  /**
   * Swing power from the swipe. A dropped serve has no incoming pace to work
   * with, so on the serve the swipe's range starts higher.
   */
  swingPower() {
    const p = clamp(this.input.power ?? this.wind / WIND_FULL, 0, 1);
    // the top end is tamed: a full pull is still the fastest shot, but not so fast it can't be kept in
    return this.track?.serve ? servePow(p) : Math.max(0.08, p < TOP_KNEE ? p : TOP_KNEE + (p - TOP_KNEE) * TOP_SLOPE);
  }

  /** Seconds this contact is late (+) or early (-) against the swing's peak; 0 for a block. */
  lateness() {
    if (this.preview || this.autoServe) return 0;
    if (this.held) return 0.12; // still winding when the ball arrived
    if (!(this.swing || this.pending) || this.tRel == null) return 0;
    // released long before contact = swung early (the paddle is past its peak, pulling
    // the ball across); contact before the peak = swung late (pushed away)
    const late = clamp(peakTime(this.relPower ?? 0.5) - (this.clock - this.tRel), -0.25, 0.25);
    this.lastLate = late;
    return late;
  }

  /**
   * Where a clean, on-time hit would land with the current swipe, for the
   * target marker. Uses the tracked contact point and the paddle speed this
   * power produces.
   */
  previewLanding(serveAt = null) {
    const aim = serveAt || this.aim;
    if (!aim || !aim.v) return null;
    const s = this.side, pw = serveAt ? servePow(this.input.power) : this.swingPower();
    const sp = swingSpeed(pw) * (serveAt ? 0.81 : 0.9); // calibrated against real swings
    const ball = { p: { x: aim.x, y: aim.y, z: aim.z ?? this.paddle.p.z }, v: { ...aim.v }, spin: 0 };
    const yaw = this.yawTo(ball.p);
    const gz = -this.vel.z * s > 0 ? MOVE_FWD : MOVE_GAIN;
    const pad = { p: ball.p, v: { x: this.vel.x * MOVE_GAIN + s * Math.sin(yaw) * sp * 0.15, y: 0, z: this.vel.z * gz - s * sp } };
    this.preview = true; this.previewServe = !!serveAt;
    const n = this.instinct(ball, pad);
    this.preview = false; this.previewServe = false;
    const v = reflect(ball.v, pad.v, n);
    if (!v) return null;
    const clear = netClearance(ball.p, v, v.spin);
    const L = flight(ball.p, v, v.spin);
    return { x: L.x, z: L.z, net: clear < 0 };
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

/** Peak forward paddle speed (m/s) of a swing of each power, and when it peaks after release. Measured once. */
const SPEEDS = [], PEAKS = [];
for (let i = 0; i <= 10; i++) {
  const a = new Athlete(1), pw = Math.max(0.08, i / 10);
  a.pos.z = 1; // measured near the net, where nothing cuts the swing
  a.input.power = pw; a.input.hold = true;
  let t = 0;
  for (; t < 0.45; t += 1 / 240) a.step(1 / 240, t);
  a.input.hold = false;
  const t0 = t;
  let best = 0, bt = LEAD;
  for (; t < t0 + 0.3; t += 1 / 240) { a.step(1 / 240, t); if (-a.paddle.v.z > best) { best = -a.paddle.v.z; bt = t - t0; } }
  SPEEDS.push(best); PEAKS.push(bt);
}
function peakTime(power) {
  const f = clamp(power, 0, 1) * 10, i = Math.min(9, Math.floor(f));
  return PEAKS[i] + (PEAKS[i + 1] - PEAKS[i]) * (f - i);
}
export function swingSpeed(power) {
  const f = clamp(power, 0, 1) * 10, i = Math.min(9, Math.floor(f));
  return SPEEDS[i] + (SPEEDS[i + 1] - SPEEDS[i]) * (f - i);
}
