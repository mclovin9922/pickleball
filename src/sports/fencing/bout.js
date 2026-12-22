import { clamp, lerp, rng, Balance } from '../athletics/common.js';

// A fencing bout, first to 5 touches. Pure and deterministic, so a server can step it
// (fencing is a contact sport: netModel 'authoritative') and a bot can play it.
//
// World: the piste runs along x. Fencer 0 starts at -1.5 facing +x, fencer 1 at +1.5
// facing -x. Everything about a fencer is relative to the way it faces.
export const FENCE = {
  START: 1.5,
  END: 6.5,            // stepping back past this is off the end of the piste
  WIN: 5,
  TIME: 180,
  WALK: 2.2, BACK: 1.8, ACCEL: 14,
  WINDUP: 0.22, THRUST_T: 0.28, LUNGE_V: 9, FRICTION: 10, RECOVER: 0.45,
  REACH0: 0.45, REACH1: 0.75, // arm reach from the body at guard and at full extension
  BODY: 0.15,
  H_LOW: 0.55, H_HIGH: 1.65,
  PARRY_T: 0.45, PARRY_START: 0.06, PARRY_COOL: 0.35, BAND: 0.27,
  KNOCKED: 0.7, DOWN: 1.2, DOUBLE_WINDOW: 0.1, PAUSE: 1.8, READY: 1.5,
  RIPOSTE: 0.6,
};

const mk = (i) => ({
  i, d: i === 0 ? 1 : -1, pos: i === 0 ? -FENCE.START : FENCE.START, vel: 0,
  st: 'guard', t: 0, e: 0, hgt: 0.5, bladeH: 1.1, parryCool: 0, riposte: 0, lungeAt: -1, lunging: false,
  prevLunge: false, fresh: false,
});

export class Bout {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.f = [mk(0), mk(1)];
    this.bal = [new Balance(this.rand, { unstable: 1, shove: 1.2 }), new Balance(this.rand, { unstable: 1, shove: 1.2 })];
    this.score = [0, 0];
    this.t = 0;
    this.phase = 'ready'; this.pt = FENCE.READY; // ready, live, point, done
    this.pending = null;  // first touch waiting out the double-touch window
    this.last = null;     // what just happened: {kind, who, reason}
    this.winner = -1;
    this.sudden = false;
  }

  other(i) { return this.f[1 - i]; }
  gap() { return Math.abs(this.f[1].pos - this.f[0].pos); }
  tipH(f) { return lerp(FENCE.H_LOW, FENCE.H_HIGH, clamp(f.hgt, 0, 1)) + 0.35 * this.bal[f.i].lam; }
  /** How far ahead of the body the blade tip is, and whether it counts as a thrust. */
  reach(f) { return FENCE.REACH0 + FENCE.REACH1 * f.e; }
  tipX(f) { return f.pos + f.d * this.reach(f); }

  enGarde() {
    this.f = [mk(0), mk(1)];
    this.bal = [new Balance(this.rand, { unstable: 1, shove: 1.2 }), new Balance(this.rand, { unstable: 1, shove: 1.2 })];
    this.pending = null;
    this.phase = 'ready'; this.pt = FENCE.READY;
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
      if (this.score[0] !== this.score[1]) this.finish(this.score[0] > this.score[1] ? 0 : 1);
      else this.sudden = true;
    }
  }

  animate(dt, inputs, live) {
    for (const f of this.f) {
      const inp = (live && inputs[f.i]) || {};
      const b = this.bal[f.i];
      f.hgt = clamp(inp.height ?? f.hgt, 0, 1);
      f.t += dt; f.parryCool = Math.max(0, f.parryCool - dt); f.riposte = Math.max(0, f.riposte - dt);
      const edge = !!inp.lunge && !f.prevLunge; f.prevLunge = !!inp.lunge;
      // state machine
      if (f.st === 'down') { if (f.t > FENCE.DOWN) { f.st = 'guard'; f.t = 0; b.fallen = false; b.lam = 0; b.vel = 0; } }
      else if (f.st === 'lunge') {
        // wind-up (a tell the other fencer can read), then the thrust
        const W = f.riposte > 0 || f.fastLunge ? 0.08 : FENCE.WINDUP, T = FENCE.THRUST_T;
        if (f.t < W) f.e = -0.1 * (f.t / W);
        else {
          if (!f.launched) { f.launched = true; f.vel += f.d * FENCE.LUNGE_V; b.vel += 1.6; }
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
        } else if (live && inp.parry && f.parryCool <= 0 && !b.fallen) { f.st = 'parry'; f.t = 0; }
      }
      // footwork
      const canMove = f.st === 'guard' || f.st === 'parry';
      const mv = canMove ? clamp(inp.move || 0, -1, 1) : 0;
      const want = mv > 0 ? mv * FENCE.WALK : mv * FENCE.BACK;
      if (f.st === 'lunge' || f.st === 'recover') f.vel -= f.vel * Math.min(1, FENCE.FRICTION * dt);
      else if (f.st === 'down') f.vel -= f.vel * Math.min(1, 6 * dt);
      else { const dv = want * f.d - f.vel; f.vel += clamp(dv, -FENCE.ACCEL * dt, FENCE.ACCEL * dt); }
      f.pos += f.vel * dt;
      // balance: stepping toward your lean catches you
      const speed = Math.abs(f.vel);
      const stress = !live ? 0 : f.st === 'lunge' ? 1 : f.st === 'recover' ? 0.7 : clamp(speed / FENCE.WALK, 0, 1) * 0.6 + 0.1;
      b.unstable = lerp(-3, 4.5, stress); // steady on your feet at rest, tippy when moving or lunging
      // walking is steady; after a lunge, stepping toward your lean (even a shuffle) catches you
      const catching = f.st === 'lunge' || f.st === 'recover';
      b.step(dt, catching ? -clamp(inp.move || 0, -1, 1) * 0.9 : 0, stress);
      if (b.fallen && f.st !== 'down') { f.st = 'down'; f.t = 0; f.e = 0; f.lunging = false; f.launched = false; }
      f.bladeH = lerp(FENCE.H_LOW, FENCE.H_HIGH, f.hgt);
    }
    // bodies cannot pass through each other
    const [a, c] = this.f;
    const min = 0.5;
    if (c.pos - a.pos < min) { const m = (a.pos + c.pos) / 2; a.pos = m - min / 2; c.pos = m + min / 2; a.vel = Math.min(a.vel, 0); c.vel = Math.max(c.vel, 0); }
  }

  touches(att) {
    const def = this.other(att.i);
    if (!att.lunging || att.st !== 'lunge' || att.e < 0.7) return false;
    if (att.d * (def.pos - att.pos) < -0.1) return false;
    return att.d * (def.pos - this.tipX(att)) <= FENCE.BODY;
  }

  resolve(dt) {
    for (const att of this.f) {
      if (!this.touches(att)) continue;
      const def = this.other(att.i);
      const defended = def.st === 'parry' && def.t > FENCE.PARRY_START && Math.abs(this.tipH(att) - def.bladeH) < FENCE.BAND * (FENCE.H_HIGH - FENCE.H_LOW);
      if (defended) {
        att.st = 'recover'; att.t = 0; att.e = 0; att.lunging = false; att.launched = false; att.knocked = true; att.vel *= 0.3;
        def.riposte = FENCE.RIPOSTE; def.st = 'guard'; def.t = 0; def.parryCool = 0;
        this.last = { kind: 'parry', who: def.i };
        continue;
      }
      att.lunging = false; // a thrust only lands once
      if (!this.pending) this.pending = { who: att.i, t: 0 };
      else if (this.pending.who !== att.i) this.pending.double = true;
    }
    for (const f of this.f) { if (Math.abs(f.pos) > FENCE.END && !this.pending) { this.award(1 - f.i, 'Off the end of the piste'); return; } }
    if (this.pending) {
      this.pending.t += dt;
      if (this.pending.double) {
        // both landed: right of way goes to whoever started first, if it was clearly first
        const lead = this.f[1].lungeAt - this.f[0].lungeAt;
        if (Math.abs(lead) > 0.12) { const w = lead > 0 ? 0 : 1; this.pending = null; return this.award(w, 'Right of way'); }
        this.last = { kind: 'double' }; this.phase = 'point'; this.pt = FENCE.PAUSE; this.pending = null; return; }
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
