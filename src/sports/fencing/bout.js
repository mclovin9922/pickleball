import { clamp, lerp, rng } from '../athletics/common.js';

// A sword duel, first to 5 touches, in a round arena. Pure and deterministic, so a server can
// step it (fencing is a contact sport: netModel 'authoritative') and a bot can play it.
//
// Your sword is the right stick. Where you hold it is where the blade guards (eight zones:
// right, upper right, top, upper left, left, lower left, bottom, lower right). A guard held at
// the zone a strike arrives from blocks it, and a guard raised just in time parries it. To
// strike, swipe the stick across the middle: the slash comes from the side you started on.
// Footwork is the left stick, relative to the opponent you are locked on to. One dodge, on
// a cooldown, costs stamina.
export const FENCE = {
  START: 1.6, RADIUS: 4.8, WIN: 5, TIME: 180,
  WALK: 2.0, BACK: 1.5, STRAFE: 1.8, ACCEL: 12, TURN: 7, GUARD_SLOW: 0.65,
  WINDUP: 0.26, ACTIVE: 0.14, RECOVER: 0.45, STEP_V: 4.2,
  REACH: 1.55, BODY: 0.3,
  STICK_ON: 0.55, SWIPE_V: 7,
  STAMINA: 100, STRIKE_COST: 16, BLOCK_COST: 8, PARRY_WINDOW: 0.2, STAGGER: 0.8, BROKEN: 1.1,
  REGEN: 20, REGEN_GUARD: 8,
  DODGE_COST: 25, DODGE_T: 0.3, DODGE_V: 7, DODGE_CD: 2.5, DODGE_TAIL: 0.15,
  DOUBLE_WINDOW: 0.1, PAUSE: 1.8, READY: 1.5, RIPOSTE: 0.7,
};

const mk = (i) => ({
  i, pos: { x: i === 0 ? -FENCE.START : FENCE.START, z: 0 }, vel: { x: 0, z: 0 }, a: i === 0 ? 0 : Math.PI,
  st: 'guard', t: 0, stam: FENCE.STAMINA, dodgeCd: 0, riposte: 0,
  s: { x: 0, y: 0 }, hold: { x: 0, y: 0 }, gz: -1, gzSince: -9, sz: -1, lock: { x: 1, z: 0 }, struck: false, stagT: FENCE.STAGGER,
  strikeAt: -9, prevDodge: false, dir: { x: 0, z: 0 }, windT: FENCE.WINDUP,
});
export const dirOf = (f) => ({ x: Math.cos(f.a), z: Math.sin(f.a) });
export const rightOf = (f) => ({ x: -Math.sin(f.a), z: Math.cos(f.a) });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which of the eight guard zones a stick position is in: 0 right, 2 top, 4 left, 6 bottom. */
export const zoneOf = (x, y) => ((Math.round(Math.atan2(y, x) / (Math.PI / 4)) % 8) + 8) % 8;
export const zoneDist = (a, b) => { const d = Math.abs(a - b) % 8; return Math.min(d, 8 - d); };
/** A slash that leaves your right arrives on the other fencer's left. */
export const mirror = (z) => (((4 - z) % 8) + 8) % 8;

export class Bout {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.f = [mk(0), mk(1)];
    this.score = [0, 0]; this.t = 0;
    this.phase = 'ready'; this.pt = FENCE.READY; // ready, live, point, done
    this.pending = null; this.last = null; this.winner = -1; this.sudden = false;
    this.events = [];      // things that just happened, for sound and effects: {kind, who}
  }
  other(i) { return this.f[1 - i]; }
  gap() { return Math.hypot(this.f[1].pos.x - this.f[0].pos.x, this.f[1].pos.z - this.f[0].pos.z); }
  enGarde() {
    const keep = this.f.map((f) => f.stam);
    this.f = [mk(0), mk(1)]; this.pending = null; this.phase = 'ready'; this.pt = FENCE.READY;
  }
  ev(kind, who) { this.events.push({ kind, who, t: this.t }); }

  step(dt, inputs) {
    this.events.length = 0;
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
      const o = this.other(f.i), inp = (live && inputs[f.i]) || {};
      f.t += dt; f.dodgeCd = Math.max(0, f.dodgeCd - dt); f.riposte = Math.max(0, f.riposte - dt);
      // the sword stick
      const sx = clamp(inp.sx || 0, -1, 1), sy = clamp(inp.sy || 0, -1, 1);
      const speed = Math.hypot(sx - f.s.x, sy - f.s.y) / dt, m = Math.hypot(sx, sy);
      const dotHold = (sx * f.hold.x + sy * f.hold.y) / ((Math.hypot(f.hold.x, f.hold.y) * m) || 1);
      let swipe = false;
      if (m >= FENCE.STICK_ON && f.st === 'guard') {
        // crossing the middle to the far side, fast, is a strike from the side you held
        if (Math.hypot(f.hold.x, f.hold.y) >= FENCE.STICK_ON && dotHold < -0.3 && speed > FENCE.SWIPE_V) swipe = true;
      }
      if (m >= FENCE.STICK_ON && !swipe) { f.hold.x = sx; f.hold.y = sy; } // where the blade is held
      else if (m < 0.3) { f.hold.x *= Math.max(0, 1 - dt * 6); f.hold.y *= Math.max(0, 1 - dt * 6); } // letting go forgets it
      const swipeFrom = swipe ? zoneOf(f.hold.x, f.hold.y) : -1;
      f.s.x = sx; f.s.y = sy;
      // guard zone
      if (m >= FENCE.STICK_ON) { const z = zoneOf(sx, sy); if (z !== f.gz) { f.gz = z; f.gzSince = this.t; } } else f.gz = -1;
      if (swipe) { f.hold.x = sx; f.hold.y = sy; }

      // lock-on: turn toward the opponent, except while committed to a strike
      if (f.st !== 'windup' && f.st !== 'active') {
        const want = Math.atan2(o.pos.z - f.pos.z, o.pos.x - f.pos.x);
        const d = wrap(want - f.a), mx = FENCE.TURN * dt;
        f.a = wrap(f.a + clamp(d, -mx, mx));
      }
      // state machine
      const dodgeEdge = !!inp.dodge && !f.prevDodge; f.prevDodge = !!inp.dodge;
      if (f.st === 'guard') {
        const regen = f.gz >= 0 ? FENCE.REGEN_GUARD : FENCE.REGEN;
        f.stam = Math.min(FENCE.STAMINA, f.stam + regen * dt);
        if (live && dodgeEdge && f.dodgeCd <= 0 && f.stam >= FENCE.DODGE_COST) {
          f.st = 'dodge'; f.t = 0; f.stam -= FENCE.DODGE_COST; f.dodgeCd = FENCE.DODGE_CD;
          const d = dirOf(f), r = rightOf(f);
          let fw = clamp(inp.fwd || 0, -1, 1), sd = clamp(inp.side || 0, -1, 1);
          if (Math.hypot(fw, sd) < 0.25) { fw = -1; sd = 0; } // no direction: hop back
          const L = Math.hypot(fw, sd);
          f.dir = { x: (d.x * fw + r.x * sd) / L, z: (d.z * fw + r.z * sd) / L };
          this.ev('dodge', f.i);
        } else if (live && swipe && f.stam >= FENCE.STRIKE_COST) {
          f.st = 'windup'; f.t = 0; f.sz = swipeFrom; f.lock = { ...dirOf(f) }; f.struck = false; f.strikeAt = this.t;
          f.windT = f.riposte > 0 ? 0.1 : FENCE.WINDUP; f.stam -= FENCE.STRIKE_COST;
          this.ev('windup', f.i);
        }
      } else if (f.st === 'windup') {
        if (f.t >= f.windT) { f.st = 'active'; f.t = 0; f.vel.x += f.lock.x * FENCE.STEP_V; f.vel.z += f.lock.z * FENCE.STEP_V; this.ev('swing', f.i); }
      } else if (f.st === 'active') {
        if (f.t >= FENCE.ACTIVE) { f.st = 'recover'; f.t = 0; }
      } else if (f.st === 'recover') {
        f.stam = Math.min(FENCE.STAMINA, f.stam + FENCE.REGEN * 0.5 * dt);
        if (f.t >= (f.extra || FENCE.RECOVER)) { f.st = 'guard'; f.t = 0; f.extra = 0; }
      } else if (f.st === 'stagger') {
        if (f.t >= f.stagT) { f.st = 'guard'; f.t = 0; }
      } else if (f.st === 'dodge') {
        if (f.t >= FENCE.DODGE_T + FENCE.DODGE_TAIL) { f.st = 'guard'; f.t = 0; }
      }
      // footwork
      const moving = f.st === 'guard';
      const d = dirOf(f), r = rightOf(f);
      const slow = f.gz >= 0 ? FENCE.GUARD_SLOW : 1;
      const fw = moving ? clamp(inp.fwd || 0, -1, 1) : 0, sd = moving ? clamp(inp.side || 0, -1, 1) : 0;
      const sp = (fw > 0 ? fw * FENCE.WALK : fw * FENCE.BACK) * slow;
      const tx = d.x * sp + r.x * sd * FENCE.STRAFE * slow, tz = d.z * sp + r.z * sd * FENCE.STRAFE * slow;
      if (f.st === 'dodge') {
        const k = f.t < FENCE.DODGE_T ? 1 : 0;
        f.vel.x = f.dir.x * FENCE.DODGE_V * k; f.vel.z = f.dir.z * FENCE.DODGE_V * k;
      } else if (f.st === 'windup' || f.st === 'active' || f.st === 'recover' || f.st === 'stagger') {
        const k = Math.min(1, 10 * dt); f.vel.x -= f.vel.x * k; f.vel.z -= f.vel.z * k;
      } else {
        const dx = tx - f.vel.x, dz = tz - f.vel.z, mm = Math.hypot(dx, dz) || 1, lim = FENCE.ACCEL * dt, s = Math.min(1, lim / mm);
        f.vel.x += dx * s; f.vel.z += dz * s;
      }
      f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt;
    }
    // bodies cannot overlap, and the arena has a wall
    const [a, c] = this.f, min = 0.5;
    let dx = c.pos.x - a.pos.x, dz = c.pos.z - a.pos.z, g = Math.hypot(dx, dz) || 1e-6;
    if (g < min) { const m = (min - g) / 2; dx /= g; dz /= g; a.pos.x -= dx * m; a.pos.z -= dz * m; c.pos.x += dx * m; c.pos.z += dz * m; }
    for (const f of this.f) { const r = Math.hypot(f.pos.x, f.pos.z); if (r > FENCE.RADIUS) { f.pos.x *= FENCE.RADIUS / r; f.pos.z *= FENCE.RADIUS / r; f.vel.x *= 0.3; f.vel.z *= 0.3; } }
  }

  /** Distance from the opponent's body to the line of the blade. */
  miss(att) {
    const def = this.other(att.i), sx = att.lock.x * FENCE.REACH, sz = att.lock.z * FENCE.REACH, L2 = sx * sx + sz * sz;
    const u = clamp(((def.pos.x - att.pos.x) * sx + (def.pos.z - att.pos.z) * sz) / L2, 0, 1);
    return Math.hypot(att.pos.x + sx * u - def.pos.x, att.pos.z + sz * u - def.pos.z);
  }

  resolve(dt) {
    for (const att of this.f) {
      if (att.st !== 'active' || att.struck) continue;
      const def = this.other(att.i);
      if (this.miss(att) > FENCE.BODY) continue;
      att.struck = true;
      if (def.st === 'dodge' && def.t < FENCE.DODGE_T) { this.last = { kind: 'dodged', who: def.i }; this.ev('dodged', def.i); continue; }
      const guarding = def.st === 'guard' && def.gz >= 0;
      const d = guarding ? zoneDist(def.gz, mirror(att.sz)) : 9;
      if (guarding && d <= 1) {
        const parry = d === 0 && this.t - def.gzSince <= FENCE.PARRY_WINDOW;
        if (parry) {
          att.st = 'stagger'; att.t = 0; att.stagT = FENCE.STAGGER; att.vel.x *= 0.2; att.vel.z *= 0.2;
          def.riposte = FENCE.RIPOSTE; def.stam = Math.min(FENCE.STAMINA, def.stam + 10);
          this.last = { kind: 'parry', who: def.i }; this.ev('parry', def.i);
        } else {
          def.stam -= FENCE.BLOCK_COST * (d === 0 ? 1 : 1.8);
          att.st = 'recover'; att.t = 0; att.extra = FENCE.RECOVER + 0.15;
          if (def.stam <= 0) { def.stam = 0; def.st = 'stagger'; def.t = 0; def.stagT = FENCE.BROKEN; this.last = { kind: 'broken', who: def.i }; this.ev('broken', def.i); }
          else { this.last = { kind: 'block', who: def.i }; this.ev('block', def.i); }
        }
        continue;
      }
      if (!this.pending) this.pending = { who: att.i, t: 0 };
      else if (this.pending.who !== att.i) this.pending.double = true;
    }
    if (this.pending) {
      this.pending.t += dt;
      if (this.pending.double) {
        const lead = this.f[1].strikeAt - this.f[0].strikeAt;
        if (Math.abs(lead) > 0.12) { const w = lead > 0 ? 0 : 1; this.pending = null; return this.award(w, 'Right of way'); }
        this.last = { kind: 'double' }; this.phase = 'point'; this.pt = FENCE.PAUSE; this.pending = null; return;
      }
      if (this.pending.t >= FENCE.DOUBLE_WINDOW) { const w = this.pending.who; this.pending = null; this.award(w, 'Touch'); }
    }
  }

  award(who, reason) {
    this.score[who]++;
    this.last = { kind: 'touch', who, reason }; this.ev('touch', who);
    if (this.score[who] >= FENCE.WIN || (this.sudden && this.score[0] !== this.score[1])) return this.finish(who);
    this.phase = 'point'; this.pt = FENCE.PAUSE;
  }
  finish(w) { this.winner = w; this.phase = 'done'; }
}
