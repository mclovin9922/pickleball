// Shared bits for the athletics events (hammer throw, javelin).
// Everything in this folder except arena.js is pure: no DOM and no three.js, so
// the match server and the headless tests can run it unchanged.

export const G = 9.81;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const DEG = Math.PI / 180;

/** Small seeded random numbers, so a throw can be replayed exactly (for tests and for server checks). */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.gauss = () => {
    let u = 0, v = 0;
    while (!u) u = next();
    while (!v) v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return next;
}

/**
 * The wobble. The athlete is an inverted pendulum: lean tips further the more it
 * leans, a random shove (growing with speed) keeps pushing, and the player's lean
 * input pushes back. Keep it near zero while going faster to throw farther. Past
 * `fall` the athlete goes over.
 */
export class Balance {
  constructor(rand, o = {}) {
    this.rand = rand;
    this.unstable = o.unstable ?? 4;   // how fast a lean grows by itself (1/s^2)
    this.gain = o.gain ?? 22;          // push of a full lean input (rad/s^2)
    this.damp = o.damp ?? 2.5;
    this.fall = o.fall ?? 0.55;        // radians
    this.shove = o.shove ?? 3.5;        // typical shove at full stress (rad/s^2)
    this.tau = o.tau ?? 0.6;           // how long a shove lasts
    this.lam = 0;                      // lean, + is to the right
    this.vel = 0;
    this.d = 0;
    this.fallen = false;
  }

  /** input in -1..1, stress in 0..1 (how hard the athlete is being pulled around). */
  step(dt, input, stress) {
    if (this.fallen) { this.vel += 6 * Math.sign(this.lam || 1) * dt; this.lam += this.vel * dt; return; }
    const sigma = this.shove / Math.sqrt(this.tau / 2);
    this.d += (-this.d / this.tau) * dt + sigma * stress * Math.sqrt(dt) * this.rand.gauss();
    const acc = this.unstable * this.lam + this.d + this.gain * clamp(input, -1, 1) - this.damp * this.vel;
    this.vel += acc * dt;
    this.lam += this.vel * dt;
    if (Math.abs(this.lam) > this.fall) this.fallen = true;
  }
}

/** What every event reports when an attempt ends. */
export function result(o) {
  return { distance: 0, foul: false, reason: '', ...o };
}
