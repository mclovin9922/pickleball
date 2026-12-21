import { clamp, lerp, rng } from './common.js';
import { HAMMER } from './hammer.js';
import { JAV } from './javelin.js';

/**
 * A bot that plays an event through the same inputs a person has: hold, lean, loft.
 * `skill` is 0..1. It is the CPU rival, and the tests use it to check that the
 * rules are fair at every level. Same seed, same throw.
 */
export class Bot {
  constructor(event, skill = 0.5, seed = 1) {
    this.ev = event;
    this.skill = skill;
    this.r = rng(seed * 7919 + 13);
    this.delay = lerp(0.2, 0.08, skill);          // how late it sees a lean
    this.buf = [];
    this.kind = event.constructor.name;
    this.input = { spin: false, run: false, lean: 0, loft: 0.5 };
    this.plan = this.makePlan();
  }

  makePlan() {
    const s = this.skill, r = this.r;
    if (this.kind === 'HammerThrow') {
      return {
        target: Math.min(0.95 * HAMMER.OMEGA_MAX, lerp(9.5, 0.95 * HAMMER.OMEGA_MAX, s) + r.gauss() * lerp(0.9, 0.2, s)),
        timing: r.gauss() * lerp(0.06, 0.014, s), // seconds early or late, like a thumb that lags
        loft: lerp(0.35, 0.62, s) + r.gauss() * 0.06,
      };
    }
    return {
      lift: 3.1 + lerp(4.6, 0, s), // gap to the line when it lets go (about 2.9 m is what the throw and the slide take)
      timing: r.gauss() * lerp(0.06, 0.014, s),
      loft: lerp(0.3, 0.6, s) + r.gauss() * 0.07,
    };
  }

  /** Lean input from the delayed view of the athlete's lean. */
  balance(dt) {
    const b = this.ev.bal;
    this.buf.push([b.lam, b.vel]);
    const n = Math.max(1, Math.round(this.delay / dt));
    while (this.buf.length > n + 1) this.buf.shift();
    const [lam, vel] = this.buf[0];
    const noise = this.r.gauss() * lerp(0.35, 0.05, this.skill);
    return clamp(-(1.2 * lam + 0.3 * vel) + noise * 0.3, -1, 1);
  }

  step(dt) {
    const ev = this.ev, i = this.input, p = this.plan;
    i.lean = this.balance(dt);
    i.loft = p.loft;
    if (this.kind === 'HammerThrow') {
      if (ev.phase === 'ready') i.spin = true;
      else if (ev.phase === 'spin') {
        if (ev.omega >= p.target) {
          const th = ((ev.theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          // let go as the head comes round to the front of the circle
          const want = (2 * Math.PI + p.timing * ev.omega) % (2 * Math.PI);
          const ahead = ((want - th) + 2 * Math.PI) % (2 * Math.PI);
          if (ahead < ev.omega * dt * 1.2) i.spin = false;
        }
      }
    } else {
      if (ev.phase === 'ready') i.run = true;
      else if (ev.phase === 'run' && ev.gap() <= p.lift + p.timing * ev.speed) i.run = false;
    }
    ev.step(dt, i);
  }
}
