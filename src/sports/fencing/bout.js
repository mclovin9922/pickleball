import { clamp, lerp, rng, Balance } from '../athletics/common.js';

// A fencing bout, first to 5 touches, in a round arena. Pure and deterministic, so a server
// can step it (fencing is a contact sport: netModel 'authoritative') and a bot can play it.
//
// World: the arena floor is the x-z plane. A fencer always turns to face the other (lock-on).
// Inputs are relative to that facing: fwd is toward the opponent, side is to your right.
export const FENCE = {
  START: 1.5, RADIUS: 4.8, WIN: 5, TIME: 180,
  WALK: 2.2, BACK: 1.6, STRAFE: 1.9, ACCEL: 14, TURN: 7,
  WINDUP: 0.3, THRUST_T: 0.28, LUNGE_V: 9, FRICTION: 10, RECOVER: 0.45,
  REACH0: 0.45, REACH1: 0.75, BODY: 0.24,
  H_LOW: 0.55, H_HIGH: 1.65,
  PARRY_T: 0.45, PARRY_START: 0.06, PARRY_COOL: 0.35, BAND: 0.27,
  KNOCKED: 0.7, DOWN: 1.2, DOUBLE_WINDOW: 0.1, PAUSE: 1.8, READY: 1.5, RIPOSTE: 0.6,
};

const mk = (i) => {
  const x = i === 0 ? -FENCE.START : FENCE.START;
  return { i, pos: { x, z: 0 }, vel: { x: 0, z: 0 }, a: i === 0 ? 0 : Math.PI, st: 'guard', t: 0, e: 0, hgt: 0.5, bladeH: 1.1,
    parryCool: 0, riposte: 0, lungeAt: -1, lunging: false, launched: false, lock: { x: 1, z: 0 }, prevLunge: false, knocked: false, parried: false };
};
export const dirOf = (f) => ({ x: Math.cos(f.a), z: Math.sin(f.a) });
export const rightOf = (f) => ({ x: -Math.sin(f.a), z: Math.cos(f.a) });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Bout {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.f = [mk(0), mk(1)];
    this.bal = [this.newBal(), this.newBal()];
    this.score = [0, 0]; this.t = 0;
    this.phase = 'ready'; this.pt = FENCE.READY; // ready, live, point, done
    this.pending = null; this.last = null; this.winner = -1; this.sudden = false;
  }
  newBal() { return new Balance(this.rand, { unstable: 1, shove: 1.2 }); }
  other(i) { return this.f[1 - i]; }
  gap() { return Math.hypot(this.f[1].pos.x - this.f[0].pos.x, this.f[1].pos.z - this.f[0].pos.z); }
  tipH(f) { return lerp(FENCE.H_LOW, FENCE.H_HIGH, clamp(f.hgt, 0, 1)) + 0.35 * this.bal[f.i].lam; }
  reach(f) { return FENCE.REACH0 + FENCE.REACH1 * f.e; }
  /** The blade's direction: locked while thrusting, otherwise the way the fencer faces. */
  bladeDir(f) { return f.st === 'lunge' ? f.lock : dirOf(f); }
  tip(f) { const d = this.bladeDir(f), r = this.reach(f); return { x: f.pos.x + d.x * r, z: f.pos.z + d.z * r }; }

  enGarde() {
    this.f = [mk(0), mk(1)]; this.bal = [this.newBal(), this.newBal()];
    this.pending = null; this.phase = 'ready'; this.pt = FENCE.READY;
  }

  step(dt, inputs) {
    if (this.phase === 'done') return;
    if (this.phase === 'ready') { this.pt -= dt; this.animate(dt, inputs, false); if (this.pt <= 0) this.phase = 'live'; return; }
    if (this.phase === 'point') { this.pt -= dt; this.animate(dt, inputs, false); if (this.pt <= 0) this.enGarde(); return; }
    this.t += dt;
    this.animate(dt, inputs, true);
    this.resolve(dt);
    if (this.sudden && this.t > FENCE.TIME + 45) this.finish(this.rand() < 0.5 ? 0 : 1); // priority decides a stalemate
    else if (this.t > FENCE.TIME && !this.sudden) {
      if (this.score[0] !== this.score[1]) this.finish(this.score[0] > this.score[1] ? 0 : 1); else this.sudden = true;
    }
  }

  animate(dt, inputs, live) {
    for (const f of this.f) {
      const o = this.other(f.i), b = this.bal[f.i], inp = (live && inputs[f.i]) || {};
      f.hgt = clamp(inp.height ?? f.hgt, 0, 1);
      f.t += dt; f.parryCool = Math.max(0, f.parryCool - dt); f.riposte = Math.max(0, f.riposte - dt);
      const edge = !!inp.lunge && !f.prevLunge; f.prevLunge = !!inp.lunge;
      // lock-on: turn toward the opponent, except while a thrust is committed
      if (f.st !== 'lunge') {
        const want = Math.atan2(o.pos.z - f.pos.z, o.pos.x - f.pos.x);
        const d = wrap(want - f.a), m = FENCE.TURN * dt;
        f.a = wrap(f.a + clamp(d, -m, m));
      }
      if (f.st === 'down') { if (f.t > FENCE.DOWN) { f.st = 'guard'; f.t = 0; b.fallen = false; b.lam = 0; b.vel = 0; } }
      else if (f.st === 'lunge') {
        const W = f.riposte > 0 ? 0.1 : FENCE.WINDUP, T = FENCE.THRUST_T;
        if (f.t < W) f.e = -0.1 * (f.t / W);
        else {
          if (!f.launched) { f.launched = true; f.vel.x += f.lock.x * FENCE.LUNGE_V; f.vel.z += f.lock.z * FENCE.LUNGE_V; b.vel += 1.6; }
          f.lunging = true;
          const u = (f.t - W) / T;
          f.e = u < 0.4 ? u / 0.4 : u < 0.67 ? 1 : Math.max(0, 1 - (u - 0.67) / 0.33);
          if (u >= 1) { f.st = 'recover'; f.t = 0; f.e = 0; f.lunging = false; f.launched = false; }
        }
      } else if (f.st === 'recover') {
        f.e = Math.max(0, f.e - dt * 4);
        const need = f.knocked ? FENCE.KNOCKED : f.parried ? FENCE.PARRY_COOL : FENCE.RECOVER;
        if (f.t > need) { f.st = 'guard'; f.t = 0; f.knocked = false; f.parried = false; }
      } else if (f.st === 'parry') {
        if (f.t > FENCE.PARRY_T || !inp.parry) { f.st = 'recover'; f.t = 0; f.parried = true; f.parryCool = FENCE.PARRY_COOL; }
      } else { // guard
        f.e = Math.max(0, f.e - dt * 4);
        if (live && edge && !b.fallen) {
          f.st = 'lunge'; f.t = 0; f.lunging = false; f.launched = false; f.lungeAt = this.t;
          f.lock = { ...dirOf(f) }; // the thrust goes where you were facing when you committed
        } else if (live && inp.parry && f.parryCool <= 0 && !b.fallen) { f.st = 'parry'; f.t = 0; }
      }
      // footwork: forward/back and sideways, relative to where you face
      const canMove = f.st === 'guard' || f.st === 'parry';
      const d = dirOf(f), r = rightOf(f);
      const fw = canMove ? clamp(inp.fwd || 0, -1, 1) : 0, sd = canMove ? clamp(inp.side || 0, -1, 1) : 0;
      const sp = fw > 0 ? fw * FENCE.WALK : fw * FENCE.BACK;
      const tx = d.x * sp + r.x * sd * FENCE.STRAFE, tz = d.z * sp + r.z * sd * FENCE.STRAFE;
      if (f.st === 'lunge' || f.st === 'recover') { const k = Math.min(1, FENCE.FRICTION * dt); f.vel.x -= f.vel.x * k; f.vel.z -= f.vel.z * k; }
      else if (f.st === 'down') { const k = Math.min(1, 6 * dt); f.vel.x -= f.vel.x * k; f.vel.z -= f.vel.z * k; }
      else {
        const dx = tx - f.vel.x, dz = tz - f.vel.z, m = Math.hypot(dx, dz) || 1, lim = FENCE.ACCEL * dt;
        const s = Math.min(1, lim / m); f.vel.x += dx * s; f.vel.z += dz * s;
      }
      f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt;
      // balance: steady at rest, tippy when moving fast or lunging
      const speed = Math.hypot(f.vel.x, f.vel.z);
      const stress = !live ? 0 : f.st === 'lunge' ? 1 : f.st === 'recover' ? 0.7 : clamp(speed / FENCE.WALK, 0, 1) * 0.6 + 0.1;
      b.unstable = lerp(-3, 4.5, stress);
      // after a lunge, stepping toward your lean (even a shuffle) catches you
      const catching = f.st === 'lunge' || f.st === 'recover';
      b.step(dt, catching ? -clamp(inp.fwd || 0, -1, 1) * 0.9 : 0, stress);
      if (b.fallen && f.st !== 'down') { f.st = 'down'; f.t = 0; f.e = 0; f.lunging = false; f.launched = false; }
      f.bladeH = lerp(FENCE.H_LOW, FENCE.H_HIGH, f.hgt);
    }
    // bodies cannot overlap, and the arena has a wall
    const [a, c] = this.f, min = 0.5;
    let dx = c.pos.x - a.pos.x, dz = c.pos.z - a.pos.z, g = Math.hypot(dx, dz) || 1e-6;
    if (g < min) { const m = (min - g) / 2; dx /= g; dz /= g; a.pos.x -= dx * m; a.pos.z -= dz * m; c.pos.x += dx * m; c.pos.z += dz * m; }
    for (const f of this.f) { const r = Math.hypot(f.pos.x, f.pos.z); if (r > FENCE.RADIUS) { f.pos.x *= FENCE.RADIUS / r; f.pos.z *= FENCE.RADIUS / r; f.vel.x *= 0.3; f.vel.z *= 0.3; } }
  }

  /** Distance from the opponent's body to the line of the blade. */
  miss(att) {
    const def = this.other(att.i), t = this.tip(att);
    const sx = t.x - att.pos.x, sz = t.z - att.pos.z, L2 = sx * sx + sz * sz || 1e-9;
    const u = clamp(((def.pos.x - att.pos.x) * sx + (def.pos.z - att.pos.z) * sz) / L2, 0, 1);
    return Math.hypot(att.pos.x + sx * u - def.pos.x, att.pos.z + sz * u - def.pos.z);
  }

  touches(att) {
    if (!att.lunging || att.st !== 'lunge' || att.e < 0.7) return false;
    return this.miss(att) <= FENCE.BODY;
  }

  resolve(dt) {
    for (const att of this.f) {
      if (!this.touches(att)) continue;
      const def = this.other(att.i);
      // a parry covers the front: the thrust must come from where the defender is facing
      const ax = att.pos.x - def.pos.x, az = att.pos.z - def.pos.z, al = Math.hypot(ax, az) || 1, dd = dirOf(def);
      const inFront = (ax * dd.x + az * dd.z) / al > 0.2;
      const defended = def.st === 'parry' && def.t > FENCE.PARRY_START && inFront && Math.abs(this.tipH(att) - def.bladeH) < FENCE.BAND * (FENCE.H_HIGH - FENCE.H_LOW);
      if (defended) {
        att.st = 'recover'; att.t = 0; att.e = 0; att.lunging = false; att.launched = false; att.knocked = true; att.vel.x *= 0.3; att.vel.z *= 0.3;
        def.riposte = FENCE.RIPOSTE; def.st = 'guard'; def.t = 0; def.parryCool = 0;
        this.last = { kind: 'parry', who: def.i };
        continue;
      }
      att.lunging = false; // a thrust only lands once
      if (!this.pending) this.pending = { who: att.i, t: 0 };
      else if (this.pending.who !== att.i) this.pending.double = true;
    }
    if (this.pending) {
      this.pending.t += dt;
      if (this.pending.double) {
        const lead = this.f[1].lungeAt - this.f[0].lungeAt;
        if (Math.abs(lead) > 0.12) { const w = lead > 0 ? 0 : 1; this.pending = null; return this.award(w, 'Right of way'); }
        this.last = { kind: 'double' }; this.phase = 'point'; this.pt = FENCE.PAUSE; this.pending = null; return;
      }
      if (this.pending.t >= FENCE.DOUBLE_WINDOW) { const w = this.pending.who; this.pending = null; this.award(w, 'Touch'); }
    }
  }

  award(who, reason) {
    this.score[who]++;
    this.last = { kind: 'touch', who, reason };
    if (this.score[who] >= FENCE.WIN || (this.sudden && this.score[0] !== this.score[1])) return this.finish(who);
    this.phase = 'point'; this.pt = FENCE.PAUSE;
  }
  finish(w) { this.winner = w; this.phase = 'done'; }
}
