import { clamp, lerp, rng } from './common.js';
import { HAMMER } from './hammer.js';

/** A CPU thrower that plays through the same inputs as a person. Skill 0..1. */
export class Bot {
  constructor(event, skill = 0.5, seed = 1) {
    this.ev = event; this.skill = skill;
    this.r = rng(seed * 7919 + 13);
    this.kind = event.constructor.name;
    this.input = this.kind === 'HammerThrow' ? { spin: false, release: false, aim: 0, loft: 0.5, mx: 0, my: 0 } : { mx: 0, my: 0, ax: 0, ay: 0 };
    const s = skill, r = this.r;
    this.plan = this.kind === 'HammerThrow'
      ? { stopZ: lerp(8.5, 3.2, s) + r.gauss() * lerp(0.9, 0.4, s), target: lerp(8, HAMMER.OMEGA_MAX * 0.97, s) + r.gauss() * 0.4, bar: lerp(0.55, 0.92, s), window: lerp(0.9, 0.22, s), timing: r.gauss() * lerp(0.35, 0.05, s), loft: lerp(0.4, 0.6, s) + r.gauss() * 0.05 }
      : { lift: 4.3 + lerp(4.5, 0, s) + r.gauss() * lerp(1.4, 0.1, s), pull: 12 + r.gauss(), depth: lerp(0.72, 1, s), run: lerp(0.6, 1, s), flick: 0.5 + r.gauss() * lerp(0.35, 0.05, s), aim: r.gauss() * lerp(0.35, 0.05, s) };
  }

  step(dt) {
    const ev = this.ev, i = this.input, p = this.plan;
    if (this.kind === 'HammerThrow') {
      i.loft = p.loft; i.release = false; i.aim = 0; i.mx = 0; i.my = ev.pos.z > p.stopZ ? 1 : 0; // walk up toward the line, then stand and spin
      if (ev.phase === 'ready') i.spin = true;
      else if (ev.phase === 'spin' && ev.omega >= p.target && ev.bar >= p.bar - 0.04 * Math.max(0, ev.spinT - 3)) {
        // let go as the head comes round to the front
        const th = ((ev.theta + p.timing) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        const off = th > Math.PI ? th - 2 * Math.PI : th;
        if (Math.abs(off) < Math.max(p.window * 0.5, ev.omega * dt * 0.6)) i.release = true;
      }
    } else {
      if (ev.phase === 'ready') { i.my = p.run; i.mx = 0; }
      else if (ev.phase === 'run') {
        // run straight: steer back toward the middle
        i.my = p.run; i.mx = clamp(-(ev.heading * 2 + ev.pos.x * 0.15), -0.6, 0.6);
        if (ev.gap() < p.pull && ev.gap() > p.lift) { i.ay = -p.depth; i.ax = 0; }
        else if (ev.gap() <= p.lift) { i.ay = p.flick; i.ax = p.aim; }
      }
    }
    ev.step(dt, i);
  }
}
