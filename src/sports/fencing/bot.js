import { clamp, lerp, rng } from '../athletics/common.js';
import { dirOf } from './bout.js';

/** A CPU fencer. Skill 0..1: how quickly it reacts, how well it picks its moment, and how often it dodges or parries well. */
export class FenceBot {
  constructor(bout, who, skill = 0.5, seed = 1) {
    this.b = bout; this.i = who; this.skill = skill;
    this.r = rng(seed * 6007 + who * 31 + 5);
    this.react = lerp(0.2, 0.07, skill);
    this.hist = [];
    this.input = { fwd: 0, side: 0, lunge: false, parry: false, height: 0.5 };
    this.cool = 0.5; this.want = 1.9; this.circle = 1; this.circleT = 1; this.hold = 0; this.dodge = 0; this.dodgeDir = 1;
  }

  step(dt) {
    const b = this.b, me = b.f[this.i], opp = b.f[1 - this.i], i = this.input, s = this.skill, r = this.r;
    const gap = b.gap();
    this.hist.push({ lunging: opp.st === 'lunge', h: opp.hgt, gap });
    const n = Math.max(1, Math.round(this.react / dt));
    while (this.hist.length > n + 1) this.hist.shift();
    const seen = this.hist[0];
    this.cool -= dt; this.hold -= dt; this.dodge -= dt; this.circleT -= dt;
    i.lunge = false;
    const bal = b.bal[this.i];
    const catching = me.st === 'lunge' || me.st === 'recover';
    if (catching) { i.fwd = clamp(1.2 * bal.lam + 0.3 * bal.vel, -1, 1); i.side = 0; i.parry = false; return; }
    // wander around the opponent, holding a lunge distance
    if (this.circleT <= 0) { this.circle = r() < 0.5 ? -1 : 1; this.circleT = 0.6 + r() * 1.2; }
    let fwd = 0; if (gap > this.want + 0.1) fwd = 1; else if (gap < this.want - 0.25) fwd = -1;
    let side = this.circle * lerp(0.4, 0.8, s);
    // read a lunge: parry it, or step out of its line
    if (seen.lunging && gap < 2.9 && this.hold <= 0 && this.dodge <= 0 && opp.st === 'lunge' && r() < lerp(0.4, 0.9, s)) {
      if (r() < 0.5) { this.hold = 0.4; i.height = r() < s ? seen.h : r(); }
      else { this.dodge = 0.4; this.dodgeDir = r() < 0.5 ? -1 : 1; }
    }
    if (this.dodge > 0) { side = this.dodgeDir; fwd = -0.3; }
    i.parry = this.hold > 0;
    i.fwd = clamp(fwd, -1, 1); i.side = clamp(side, -1, 1);
    // attack when in range and not defending or being attacked
    if (!i.parry && this.dodge <= 0 && me.st === 'guard' && this.cool <= 0 && gap < 2.15 && gap > 1.3 && !seen.lunging) {
      if (r() < lerp(0.5, 0.9, s) * dt * 9) {
        i.lunge = true; i.height = clamp(opp.hgt + (r() - 0.5) * lerp(0.9, 0.2, s), 0, 1);
        this.cool = lerp(0.8, 0.35, s) + r() * 0.4; this.want = 1.8 + r() * 0.35;
      }
    }
    if (!i.parry && !i.lunge && me.st === 'guard') i.height = lerp(i.height, 0.5 + 0.4 * Math.sin(b.t * 1.7 + this.i), dt * 3);
  }
}
