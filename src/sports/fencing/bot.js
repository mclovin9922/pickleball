import { clamp, lerp, rng } from '../athletics/common.js';
import { FENCE, mirror, bladeTravel } from './bout.js';

const zv = (z, m = 0.95) => ({ x: Math.cos(z * Math.PI / 4) * m, y: Math.sin(z * Math.PI / 4) * m });

/** A CPU swordsman. Skill 0..1: reaction time, how often it reads your blade, and how well it picks its moment. */
export class FenceBot {
  constructor(bout, who, skill = 0.5, seed = 1) {
    this.b = bout; this.i = who; this.skill = skill;
    this.r = rng(seed * 6007 + who * 31 + 5);
    this.react = lerp(0.22, 0.07, skill);
    this.hist = [];
    this.input = { fwd: 0, side: 0, sx: 0, sy: 0, slip: false };
    this.cool = 0.6; this.want = 1.8; this.circle = 1; this.circleT = 1;
    this.guardZ = -1; this.guardT = 0; this.plan = null; this.slipT = 0; this.restT = 0;
  }

  /** Move the stick toward a point, slowly enough that it is a guard and not a swipe. */
  ease(tx, ty, dt) {
    const i = this.input, step = 4.5 * dt, dx = tx - i.sx, dy = ty - i.sy, d = Math.hypot(dx, dy);
    if (d <= step) { i.sx = tx; i.sy = ty; } else { i.sx += dx / d * step; i.sy += dy / d * step; }
  }

  step(dt) {
    const b = this.b, me = b.f[this.i], opp = b.f[1 - this.i], i = this.input, s = this.skill, r = this.r;
    const gap = b.gap();
    this.hist.push({ st: opp.st, sz: opp.sz, gap });
    const n = Math.max(1, Math.round(this.react / dt));
    while (this.hist.length > n + 1) this.hist.shift();
    const seen = this.hist[0];
    this.cool -= dt; this.circleT -= dt; this.guardT -= dt; this.slipT -= dt; this.restT -= dt;
    i.slip = this.slipT > 0;
    // a strike in progress: hold the stick still until it lands, then fall back to guarding
    if (this.plan) {
      const p = this.plan; p.t += dt;
      if (p.t < p.hold) { i.sx = p.from.x; i.sy = p.from.y; }
      else if (p.t < p.hold + 0.08) { i.sx = -p.from.x; i.sy = -p.from.y; }      // the swipe across
      else { this.plan = null; this.cool = lerp(0.9, 0.4, s) + r() * 0.5; }
      i.fwd = 0; i.side = 0;
      return;
    }
    if (this.circleT <= 0) { this.circle = r() < 0.5 ? -1 : 1; this.circleT = 0.6 + r() * 1.2; }
    let fwd = 0; if (gap > this.want + 0.1) fwd = 1; else if (gap < this.want - 0.3) fwd = -1;
    let side = this.circle * lerp(0.4, 0.8, s);
    // read a strike: guard against the side it will arrive on (late enough to count as a parry when skilled)
    const attacking = seen.st === 'windup' || seen.st === 'active';
    if (attacking && gap < 2.8 && this.guardT <= 0) {
      if (r() < lerp(0.45, 0.95, s)) {
        let z = mirror(seen.sz);
        if (r() > lerp(0.4, 0.95, s)) z = (z + (r() < 0.5 ? 1 : 7)) % 8; // misjudged: one zone off, still a block
        this.guardZ = z; this.guardT = 0.5;
      } else if (me.stam >= 25 && r() < 0.3) { this.slipT = 0.5; this.slipSide = bladeTravel(opp, me) || (r() < 0.5 ? -1 : 1); i.slip = true; i.fwd = 0; i.side = this.slipSide; this.guardT = 0.5; return; }
      else this.guardT = 0.3;
    }
    if (this.guardT > 0 && this.guardZ >= 0) { const v = zv(this.guardZ, 0.85); this.ease(v.x, v.y, dt); }
    else { this.guardZ = -1; this.ease(0, 0, dt); }
    i.fwd = clamp(fwd, -1, 1); i.side = clamp(side, -1, 1);
    if (this.slipT > 0) { i.fwd = 0; i.side = this.slipSide; }
    // attack when close, not defending, and rested. A duel is patient: mostly it waits for an opening
    // (the other blade is spent, blocked or recovering), and only now and then goes on its own.
    const open = seen.st === 'recover' || seen.st === 'stagger';
    if (this.guardT <= 0 && me.st === 'guard' && this.cool <= 0 && gap < 2.0 && gap > 1.0 && !attacking && me.stam >= FENCE.STRIKE_COST + 6) {
      const rate = open ? lerp(4, 9, s) : lerp(0.35, 0.7, s);
      if (r() < rate * dt) {
        const z = Math.floor(r() * 8);
        this.plan = { t: 0, hold: 0.12, from: zv(z) };
        this.want = 1.7 + r() * 0.3;
      }
    }
  }
}
