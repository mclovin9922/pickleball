import { clamp, lerp, rng } from '../athletics/common.js';

// A sword duel, first to 5 touches, in a round arena. Pure and deterministic, so a server can
// step it (fencing is a contact sport: netModel 'authoritative') and a bot can play it.
//
// Your sword is the right stick. Where you hold it is where the blade guards (eight zones:
// right, upper right, top, upper left, left, lower left, bottom, lower right). A guard held at
// the zone a strike arrives from blocks it, and a guard raised just in time parries it. To
// strike, swipe the stick across the middle: the slash comes from the side you started on.
// Two stances. DEFENCE plays as above. OFFENCE trades the guard for a direct thrust: flick the
// sword stick out toward where you want to stab. SLIP is its own stick: sideways, back (low and
// middle attacks) or forward into a crouch (high attacks). Footwork is the left stick, relative to the opponent you are locked on to. Hold SLIP to
// lean your upper body out of the way of a slash: lean the way their blade is travelling and
// it passes you by, and you get the first move back. It drains stamina while held.
export const FENCE = {
  START: 1.6, RADIUS: 4.8, WIN: 5, TIME: 180,
  WALK: 1.7, BACK: 1.3, STRAFE: 1.6, ACCEL: 12, TURN: 7, GUARD_SLOW: 0.65,
  WINDUP: 0.3, ACTIVE: 0.14, RECOVER: 0.6, STEP_V: 4.2,
  REACH: 1.55, BODY: 0.3,
  STICK_ON: 0.55, SWIPE_V: 7,
  STAMINA: 100, STRIKE_COST: 20, BLOCK_COST: 9, PARRY_WINDOW: 0.2, STAGGER: 0.8, BROKEN: 1.1,
  REGEN: 15, REGEN_GUARD: 9,
  SLIP_START: 6, SLIP_DRAIN: 16, SLIP_DRAIN_BACK: 22, SLIP_DRAIN_DUCK: 18, SLIP_RAMP: 0.1, SLIP_LEAN: 0.55, SLIP_ON: 0.7, SLIP_SLOW: 0.45, SLIP_STICK: 0.5,
  STANCE_T: 0.35, OFF_FWD: 1.25, OFF_BACK: 0.8,
  THRUST: { WINDUP: 0.2, ACTIVE: 0.1, RECOVER: 0.7, STEP_V: 5.5, REACH: 1.95, COST: 24, V: 5, BLOCK_X: 1.5 },
  DOUBLE_WINDOW: 0.1, PAUSE: 1.8, READY: 1.5, RIPOSTE: 0.7,
};

const mk = (i) => ({
  i, pos: { x: i === 0 ? -FENCE.START : FENCE.START, z: 0 }, vel: { x: 0, z: 0 }, a: i === 0 ? 0 : Math.PI,
  st: 'guard', t: 0, stam: FENCE.STAMINA, riposte: 0, slip: 0, slipOn: false, slipDir: 1, slipK: 'none', slipV: { x: 0, y: 0 }, stance: 'def', stanceT: 0, kind: 'slash', reach: FENCE.REACH, sm: 0,
  s: { x: 0, y: 0 }, hold: { x: 0, y: 0 }, gz: -1, gzSince: -9, sz: -1, lock: { x: 1, z: 0 }, struck: false, stagT: FENCE.STAGGER,
  strikeAt: -9, windT: FENCE.WINDUP,
});
export const dirOf = (f) => ({ x: Math.cos(f.a), z: Math.sin(f.a) });
export const rightOf = (f) => ({ x: -Math.sin(f.a), z: Math.cos(f.a) });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which of the eight guard zones a stick position is in: 0 right, 2 top, 4 left, 6 bottom. */
export const zoneOf = (x, y) => ((Math.round(Math.atan2(y, x) / (Math.PI / 4)) % 8) + 8) % 8;
export const zoneDist = (a, b) => { const d = Math.abs(a - b) % 8; return Math.min(d, 8 - d); };
/** A slash that leaves your right arrives on the other fencer's left. */
/** Which way (+1 your right, -1 your left, 0 straight on) the attacker's blade is travelling, as the defender sees it. */
export function bladeTravel(att, def) {
  const a = att.sz * Math.PI / 4, sx = Math.cos(a);                        // sideways part of the stick zone the slash starts from
  const tx = -rightOf(att).x * Math.sign(Math.abs(sx) < 0.3 ? 0 : sx), tz = -rightOf(att).z * Math.sign(Math.abs(sx) < 0.3 ? 0 : sx);
  const r = rightOf(def), v = tx * r.x + tz * r.z;
  return Math.abs(v) < 0.2 ? 0 : Math.sign(v);
}
export const heightOf = (z) => (z >= 1 && z <= 3 ? 'high' : z >= 5 && z <= 7 ? 'low' : 'mid');
/** Does the defender's current slip take them out of this strike? */
export function evades(att, def) {
  const k = def.slipK; if (k === 'none') return false;
  const h = heightOf(att.sz);
  if (k === 'duck') return h === 'high';
  if (k === 'back') return h !== 'high';
  if (att.kind === 'thrust') { const cx = Math.cos(mirror(att.sz) * Math.PI / 4); return Math.abs(cx) < 0.3 || cx * def.slipDir < 0; }
  const tr = bladeTravel(att, def); return tr === 0 || tr === def.slipDir;
}
/** The slip-stick position that would beat this strike (for the CPU). */
export function slipFor(att, def, pick = 0) {
  const h = heightOf(att.sz), o = [];
  if (h === 'high') o.push({ x: 0, y: 1 }); else o.push({ x: 0, y: -1 });
  const dir = att.kind === 'thrust' ? -Math.sign(Math.cos(mirror(att.sz) * Math.PI / 4)) || 1 : bladeTravel(att, def) || 1;
  o.push({ x: dir, y: 0 });
  return o[pick % o.length];
}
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
      f.t += dt; f.riposte = Math.max(0, f.riposte - dt);
      // the sword stick
      const sx = clamp(inp.sx || 0, -1, 1), sy = clamp(inp.sy || 0, -1, 1);
      const speed = Math.hypot(sx - f.s.x, sy - f.s.y) / dt, m = Math.hypot(sx, sy);
      const dotHold = (sx * f.hold.x + sy * f.hold.y) / ((Math.hypot(f.hold.x, f.hold.y) * m) || 1);
      // stance: switching takes a moment, and you cannot guard while you do
      if (f.st === 'guard') {
        const want = inp.off ? 'off' : 'def';
        if (want !== f.stance) { f.stanceT += dt; if (f.stanceT >= FENCE.STANCE_T) { f.stance = want; f.stanceT = 0; } } else f.stanceT = 0;
      } else f.stanceT = 0;
      const defending = f.stance === 'def' && f.stanceT === 0;
      let thrust = false, thrustZ = -1;
      if (!defending && f.stance === 'off' && f.stanceT === 0 && f.st === 'guard' && m >= FENCE.STICK_ON && f.sm < 0.4 && speed > FENCE.THRUST.V) { thrust = true; thrustZ = zoneOf(sx, sy); }
      f.sm = m;
      let swipe = false;
      if (m >= FENCE.STICK_ON && f.st === 'guard' && defending) {
        // crossing the middle to the far side, fast, is a strike from the side you held
        if (Math.hypot(f.hold.x, f.hold.y) >= FENCE.STICK_ON && dotHold < -0.3 && speed > FENCE.SWIPE_V) swipe = true;
      }
      if (m >= FENCE.STICK_ON && !swipe) { f.hold.x = sx; f.hold.y = sy; } // where the blade is held
      else if (m < 0.3) { f.hold.x *= Math.max(0, 1 - dt * 6); f.hold.y *= Math.max(0, 1 - dt * 6); } // letting go forgets it
      const swipeFrom = swipe ? zoneOf(f.hold.x, f.hold.y) : -1;
      f.s.x = sx; f.s.y = sy;
      // guard zone
      if (m >= FENCE.STICK_ON && defending) { const z = zoneOf(sx, sy); if (z !== f.gz) { f.gz = z; f.gzSince = this.t; } } else f.gz = -1;
      if (swipe) { f.hold.x = sx; f.hold.y = sy; }

      // lock-on: turn toward the opponent, except while committed to a strike
      if (f.st !== 'windup' && f.st !== 'active') {
        const want = Math.atan2(o.pos.z - f.pos.z, o.pos.x - f.pos.x);
        const d = wrap(want - f.a), mx = FENCE.TURN * dt;
        f.a = wrap(f.a + clamp(d, -mx, mx));
      }
      // state machine
      {
        const lx = clamp(inp.slx || 0, -1, 1), ly = clamp(inp.sly || 0, -1, 1), lm = Math.hypot(lx, ly);
        let kind = 'none';
        if (live && f.st === 'guard' && lm >= FENCE.SLIP_STICK && f.stam > 1) kind = Math.abs(lx) >= Math.abs(ly) ? 'side' : ly < 0 ? 'back' : 'duck';
        if (kind !== f.slipK) { if (kind !== 'none' && f.slipK === 'none') { f.stam = Math.max(0, f.stam - FENCE.SLIP_START); this.ev('slip', f.i); } f.slipK = kind; }
        if (kind === 'side') f.slipDir = Math.sign(lx) || 1;
        f.slipOn = kind !== 'none';
        if (f.slipOn) { f.stam = Math.max(0, f.stam - (kind === 'back' ? FENCE.SLIP_DRAIN_BACK : kind === 'duck' ? FENCE.SLIP_DRAIN_DUCK : FENCE.SLIP_DRAIN) * dt); if (f.stam <= 0) { f.slipOn = false; f.slipK = 'none'; kind = 'none'; } }
        const tx = kind === 'side' ? f.slipDir : 0, ty = kind === 'back' ? -1 : kind === 'duck' ? 1 : 0, k = Math.min(1, dt / FENCE.SLIP_RAMP);
        f.slipV.x += (tx - f.slipV.x) * k; f.slipV.y += (ty - f.slipV.y) * k;
        f.slip = Math.hypot(f.slipV.x, f.slipV.y); if (kind === 'none' && f.slip < 0.02) { f.slip = 0; f.slipV.x = f.slipV.y = 0; }
      }
      if (f.st === 'guard') {
        const regen = f.gz >= 0 ? FENCE.REGEN_GUARD : FENCE.REGEN;
        f.stam = Math.min(FENCE.STAMINA, f.stam + regen * dt);
        if (live && thrust && f.stam >= FENCE.THRUST.COST) {
          f.st = 'windup'; f.t = 0; f.kind = 'thrust'; f.reach = FENCE.THRUST.REACH; f.sz = thrustZ; f.lock = { ...dirOf(f) }; f.struck = false; f.strikeAt = this.t;
          f.windT = f.riposte > 0 ? 0.1 : FENCE.THRUST.WINDUP; f.stam -= FENCE.THRUST.COST; this.ev('windup', f.i);
        } else if (live && swipe && f.stam >= FENCE.STRIKE_COST) {
          f.kind = 'slash'; f.reach = FENCE.REACH;
          f.st = 'windup'; f.t = 0; f.sz = swipeFrom; f.lock = { ...dirOf(f) }; f.struck = false; f.strikeAt = this.t;
          f.windT = f.riposte > 0 ? 0.1 : FENCE.WINDUP; f.stam -= FENCE.STRIKE_COST;
          this.ev('windup', f.i);
        }
      } else if (f.st === 'windup') {
        if (f.t >= f.windT) { f.st = 'active'; f.t = 0; { const sv = f.kind === 'thrust' ? FENCE.THRUST.STEP_V : FENCE.STEP_V; f.vel.x += f.lock.x * sv; f.vel.z += f.lock.z * sv; } this.ev('swing', f.i); }
      } else if (f.st === 'active') {
        if (f.t >= (f.kind === 'thrust' ? FENCE.THRUST.ACTIVE : FENCE.ACTIVE)) { f.st = 'recover'; f.t = 0; if (f.kind === 'thrust') f.extra = FENCE.THRUST.RECOVER; }
      } else if (f.st === 'recover') {
        f.stam = Math.min(FENCE.STAMINA, f.stam + FENCE.REGEN * 0.5 * dt);
        if (f.t >= (f.extra || FENCE.RECOVER)) { f.st = 'guard'; f.t = 0; f.extra = 0; }
      } else if (f.st === 'stagger') {
        if (f.t >= f.stagT) { f.st = 'guard'; f.t = 0; }
      }
      // footwork
      const moving = f.st === 'guard';
      const d = dirOf(f), r = rightOf(f);
      const slow = (f.gz >= 0 ? FENCE.GUARD_SLOW : 1) * (f.slip > 0.3 ? FENCE.SLIP_SLOW : 1);
      const fw = moving ? clamp(inp.fwd || 0, -1, 1) : 0, sd = moving ? clamp(inp.side || 0, -1, 1) : 0;
      const sp = (fw > 0 ? fw * FENCE.WALK * (f.stance === 'off' ? FENCE.OFF_FWD : 1) : fw * FENCE.BACK * (f.stance === 'off' ? FENCE.OFF_BACK : 1)) * slow;
      const tx = d.x * sp + r.x * sd * FENCE.STRAFE * slow, tz = d.z * sp + r.z * sd * FENCE.STRAFE * slow;
      if (f.st === 'windup' || f.st === 'active' || f.st === 'recover' || f.st === 'stagger') {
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
    const def = this.other(att.i), sx = att.lock.x * att.reach, sz = att.lock.z * att.reach, L2 = sx * sx + sz * sz;
    const u = clamp(((def.pos.x - att.pos.x) * sx + (def.pos.z - att.pos.z) * sz) / L2, 0, 1);
    return Math.hypot(att.pos.x + sx * u - def.pos.x, att.pos.z + sz * u - def.pos.z);
  }

  resolve(dt) {
    for (const att of this.f) {
      if (att.st !== 'active' || att.struck) continue;
      const def = this.other(att.i);
      if (this.miss(att) > FENCE.BODY) continue;
      att.struck = true;
      if (def.st === 'guard' && def.slip >= FENCE.SLIP_ON && evades(att, def)) {
        att.st = 'recover'; att.t = 0; att.extra = (att.kind === 'thrust' ? FENCE.THRUST.RECOVER : FENCE.RECOVER) + 0.25; def.riposte = FENCE.RIPOSTE;
        this.last = { kind: 'slipped', who: def.i }; this.ev('slipped', def.i); continue;
      }
      const guarding = def.st === 'guard' && def.gz >= 0;
      const d = guarding ? zoneDist(def.gz, mirror(att.sz)) : 9;
      if (guarding && d <= 1) {
        const parry = d === 0 && this.t - def.gzSince <= FENCE.PARRY_WINDOW;
        if (parry) {
          att.st = 'stagger'; att.t = 0; att.stagT = FENCE.STAGGER; att.vel.x *= 0.2; att.vel.z *= 0.2;
          def.riposte = FENCE.RIPOSTE; def.stam = Math.min(FENCE.STAMINA, def.stam + 10);
          this.last = { kind: 'parry', who: def.i }; this.ev('parry', def.i);
        } else {
          def.stam -= FENCE.BLOCK_COST * (d === 0 ? 1 : 1.8) * (att.kind === 'thrust' ? FENCE.THRUST.BLOCK_X : 1);
          att.st = 'recover'; att.t = 0; att.extra = (att.kind === 'thrust' ? FENCE.THRUST.RECOVER : FENCE.RECOVER) + 0.3; def.riposte = Math.max(def.riposte, 0.45);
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
