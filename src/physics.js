import { COURT, BALL, clamp } from './constants.js';

export const netHeight = (x) => {
  const t = clamp(Math.abs(x) / COURT.POST_X, 0, 1);
  return COURT.NET_CENTER + (COURT.NET_POST - COURT.NET_CENTER) * t * t;
};

export function makeBall() {
  return { p: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: 0 }, spin: 0, inNet: false };
}

export function cloneBall(b) {
  return { p: { ...b.p }, v: { ...b.v }, spin: b.spin, inNet: b.inNet };
}

/**
 * Advance the ball by dt. Returns an event ('bounce' | 'net' | null).
 * Model: gravity, quadratic drag, simple Magnus (top/back spin), bounce with
 * restitution and spin-dependent skid, and a net that sags to the centre.
 */
export function stepBall(b, dt, useNet = true) {
  const { p, v } = b;
  const speed = Math.hypot(v.x, v.y, v.z);
  const k = BALL.DRAG * speed;
  const hs = Math.hypot(v.x, v.z);
  // topspin (+) pushes down, backspin (-) floats
  const magnus = -b.spin * BALL.MAGNUS * hs;
  v.x -= k * v.x * dt;
  v.z -= k * v.z * dt;
  v.y += (-BALL.G - k * v.y + magnus) * dt;
  b.spin *= 1 - 0.15 * dt;

  const pz = p.z;
  p.x += v.x * dt;
  p.y += v.y * dt;
  p.z += v.z * dt;

  let ev = null;
  if (useNet && !b.inNet && Math.sign(pz) !== Math.sign(p.z) && pz !== 0) {
    const f = pz / (pz - p.z);
    const cx = p.x - v.x * dt * (1 - f);
    const cy = p.y - v.y * dt * (1 - f);
    if (Math.abs(cx) < COURT.POST_X && cy - BALL.R < netHeight(cx)) {
      // tape: a ball skimming the top may trickle over, otherwise it dies
      const over = cy - BALL.R > netHeight(cx) - 0.03 && Math.random() < 0.35;
      if (over) {
        v.z *= 0.35; v.x *= 0.5; v.y = Math.abs(v.y) * 0.3 + 0.6;
        ev = 'cord';
      } else {
        p.z = Math.sign(pz) * (BALL.R + 0.01);
        v.z = -v.z * 0.12; v.x *= 0.3; v.y = Math.min(v.y, 0) * 0.4;
        b.inNet = true;
        ev = 'net';
      }
    }
  }

  if (p.y <= BALL.R && v.y < 0) {
    p.y = BALL.R;
    const impact = -v.y;
    const e = BALL.REST - Math.min(0.08, impact * 0.004);
    v.y = impact * e;
    const keep = clamp(BALL.FRICTION + b.spin * 0.12, 0.6, 0.95);
    v.x *= keep; v.z *= keep;
    b.spin *= 0.4;
    if (v.y < 0.25) v.y = 0;
    ev = 'bounce';
  }
  return ev;
}

/** Fast-forward a copy of the ball; returns sampled path with bounce counts. */
export function predict(b, duration = 3.5, dt = 1 / 120, useNet = true) {
  const s = cloneBall(b);
  const path = [];
  let bounces = 0, netHit = false, firstBounce = null;
  for (let t = 0; t < duration; t += dt) {
    const ev = stepBall(s, dt, useNet);
    if (ev === 'net') netHit = true;
    if (ev === 'bounce') {
      bounces++;
      if (bounces === 1) firstBounce = { x: s.p.x, z: s.p.z, t };
    }
    path.push({ t: t + dt, x: s.p.x, y: s.p.y, z: s.p.z, vx: s.v.x, vy: s.v.y, vz: s.v.z, bounces });
    if (bounces >= 2) break;
  }
  return { path, netHit, firstBounce };
}

/** Simulate until first ground contact, ignoring the net. Reports net clearance. */
function flight(p0, v0, spin) {
  const s = { p: { ...p0 }, v: { ...v0 }, spin, inNet: false };
  const dt = 1 / 240;
  let clear = Infinity, t = 0;
  for (; t < 5; t += dt) {
    const pz = s.p.z;
    stepBall(s, dt, false);
    if (Math.sign(pz) !== Math.sign(s.p.z)) clear = s.p.y - BALL.R - netHeight(s.p.x);
    if (s.p.y <= BALL.R + 1e-4 && t > 0.02) break;
  }
  return { x: s.p.x, z: s.p.z, t, clear };
}

/**
 * Shooting-method solver: find launch velocity so the ball lands on target
 * after roughly `T` seconds, with drag and spin included.
 */
export function solveShot(p0, target, T, spin) {
  const g = BALL.G;
  const v = {
    x: (target.x - p0.x) / T,
    y: (BALL.R - p0.y + 0.5 * g * T * T) / T,
    z: (target.z - p0.z) / T,
  };
  let res;
  for (let i = 0; i < 10; i++) {
    res = flight(p0, v, spin);
    const ex = target.x - res.x, ez = target.z - res.z;
    v.x += (ex / Math.max(res.t, 0.2)) * 1.05;
    v.z += (ez / Math.max(res.t, 0.2)) * 1.05;
    v.y += (T - res.t) * g * 0.5;
    if (Math.abs(ex) + Math.abs(ez) < 0.02 && Math.abs(T - res.t) < 0.02) break;
  }
  res = flight(p0, v, spin);
  return { v, clear: res.clear, speed: Math.hypot(v.x, v.y, v.z) };
}

/**
 * Pick a flight time that respects a speed cap and net clearance, starting
 * from the desired time and slowing the shot down until it's legal.
 */
export function planShot(p0, target, T0, spin, maxSpeed, minClear) {
  let T = T0, best = null;
  for (let i = 0; i < 18; i++) {
    const s = solveShot(p0, target, T, spin);
    best = s;
    if (s.speed <= maxSpeed && s.clear >= minClear) return s;
    T *= 1.12;
  }
  return best;
}

export function inCourt(x, z, side, tol = BALL.LINE_TOL) {
  // side: -1 means far half (z<0), +1 near half
  if (Math.abs(x) > COURT.HW + tol) return false;
  if (side < 0) return z <= tol && z >= -COURT.HL - tol;
  return z >= -tol && z <= COURT.HL + tol;
}

/** Serve must land beyond the kitchen in the diagonal box. Kitchen line is out. */
export function inServiceBox(x, z, serverX) {
  const side = Math.sign(z);
  if (!inCourt(x, z, side)) return false;
  if (Math.abs(z) <= COURT.NVZ + BALL.LINE_TOL) return false;
  const want = -Math.sign(serverX || 1);
  return x * want >= -BALL.LINE_TOL;
}
