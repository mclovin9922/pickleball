import { clamp, lerp, rng } from '../athletics/common.js';
import { FENCE } from './bout.js';

/** A CPU fencer. Skill 0..1: how quickly it reacts, how well it picks its moment and how often it reads your parry height. */
export class FenceBot {
  constructor(bout, who, skill = 0.5, seed = 1) {
    this.b = bout; this.i = who; this.skill = skill;
    this.r = rng(seed * 6007 + who * 31 + 5);
    this.react = lerp(0.2, 0.07, skill);
    this.hist = [];          // what the opponent was doing, delayed by the reaction time
    this.input = { move: 0, lunge: false, parry: false, height: 0.5 };
    this.cool = 0.4; this.want = 1.8 + this.r() * 0.3; this.holdParry = 0; this.mix = 0;
  }

  step(dt) {
    const b = this.b, me = b.f[this.i], opp = b.f[1 - this.i], i = this.input, s = this.skill, r = this.r;
    this.hist.push({ lunging: opp.st === 'lunge', h: opp.hgt, gap: b.gap(), t: opp.t });
    const n = Math.max(1, Math.round(this.react / dt));
    while (this.hist.length > n + 1) this.hist.shift();
    const seen = this.hist[0];
    this.cool -= dt;
    i.lunge = false;
    // keep upright: step toward the lean
    const lam = b.bal[this.i].lam, vel = b.bal[this.i].vel;
    let catchUp = clamp((1.2 * lam + 0.3 * vel) * 1.0, -1, 1) * 1; // -input = -move*0.5 feeds the lean, so move with it
    const gap = b.gap();
    let move = 0;
    if (me.st === 'guard' || me.st === 'parry') {
      if (gap > this.want + 0.15) move = 1; else if (gap < this.want - 0.25) move = -1;
      // fall back when a lunge is coming
      if (seen.lunging && gap < 2.8) move = -0.6;
    }
    i.move = me.st === 'lunge' || me.st === 'recover' ? clamp(catchUp, -1, 1) : clamp(move * 0.8, -1, 1);
    // parry the lunge it has seen
    if (seen.lunging && opp.st === 'lunge' && gap < 2.6) {
      if (this.holdParry <= 0 && r() < lerp(0.35, 0.9, s)) { this.holdParry = 0.4; i.height = r() < s ? seen.h : r(); }
    }
    this.holdParry -= dt;
    i.parry = this.holdParry > 0;
    // attack when in range and not defending
    if (!i.parry && me.st === 'guard' && this.cool <= 0 && gap < 2.15 && gap > 1.4 && !seen.lunging) {
      if (r() < lerp(0.5, 0.9, s) * dt * 9) {
        i.lunge = true; i.height = clamp(opp.hgt + (r() - 0.5) * lerp(0.9, 0.2, s), 0, 1);
        this.cool = lerp(0.8, 0.35, s) + r() * 0.4; this.want = 1.8 + r() * 0.35;
      }
    }
    if (!i.parry && !i.lunge && me.st === 'guard') i.height = lerp(i.height, 0.5 + 0.4 * Math.sin(b.t * 1.7 + this.i), dt * 3);
  }
}
