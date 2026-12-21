// A clumsy "human" works through each drill with the ball machine and reports
// how many of 10 land: `node tools/drilltest.js [runs]`. Aim and power are set per drill.
import { Game } from '../src/game.js';
import { predict } from '../src/physics.js';
import { DRILLS } from '../src/drills.js';
import { gauss, COURT } from '../src/constants.js';

const runs = +process.argv[2] || 12;
const noop = new Proxy({}, { get: () => () => {} });
const why = {};
const hud = new Proxy({}, { get: (_, k) => (k === 'shout' ? (t, sub) => { const key = t + (sub ? ': ' + sub : ''); why[key] = (why[key] || 0) + 1; } : () => {}) });
const PLAN = {
  dink: { power: 0.22, open: 0.6, aim: () => 0 },
  cone: { power: 0.5, open: 0, aim: (d) => (d.cone ? Math.max(-1, Math.min(1, d.cone[0] / 3)) : 0) },
  smash: { power: 0.4, open: 0, aim: () => (Math.random() - 0.5) * 0.6 },
  drop: { power: 0.22, open: 0.6, aim: () => 0 },
  lob: { power: 0.45, open: 0.62, aim: () => 0 },
};
for (const def of DRILLS) {
  const pl = PLAN[def.id], totals = [];
  for (let r = 0; r < runs; r++) {
    const g = new Game(hud, noop, noop);
    g.startDrill(def, { tracking: 'full' });
    const h = g.human, inp = h.input, d = g.drill;
    let plan = null, seen = 0;
    for (let i = 0; i < 240 * 200 && g.state !== 'over'; i++) {
      if (d.phase === 'fly' && d.fed !== seen) {
        seen = d.fed;
        const pr = predict(g.ball, 3).path;
        const c = pr.find((q) => q.bounces === 1 && q.z > 0.4 && q.y < 1.1 && q.y > 0.3);
        const hand = Math.random() < 0.5 ? 1 : -1;
        plan = c ? { hand, x: c.x - hand * 0.5 + gauss() * 0.28, z: c.z + 0.5 + gauss() * 0.4, h: c.y + gauss() * 0.2, relAt: 0.1 + gauss() * 0.07, start: g.t + 0.25, aimX: pl.aim(d) + gauss() * 0.12 } : null;
      }
      if (plan && d.phase === 'fly') {
        if (g.t > plan.start) {
          const dx = plan.x - h.pos.x, dz = plan.z - h.pos.z, m = Math.hypot(dx, dz);
          inp.mx = m > 0.12 ? dx / m : 0; inp.mz = m > 0.12 ? dz / m : 0; inp.sprint = m > 2;
        }
        inp.px = plan.hand * 0.55; inp.py = ((plan.h - 0.12) / 2.18) * 2 - 1;
        inp.power = (process.env.POW ? +process.env.POW : pl.power) + gauss() * 0.05; inp.aimX = plan.aimX; inp.open = process.env.OPEN ? +process.env.OPEN : pl.open;
        if (!plan.released) {
          if (!plan.held && h.aim && h.aim.dt < 0.55) plan.held = true;
          if (plan.held && h.aim && h.aim.dt <= plan.relAt) plan.released = true;
        }
        inp.hold = !!plan.held && !plan.released;
      } else { inp.mx = inp.mz = 0; inp.hold = false; inp.open = 0; }
      g.step(1 / 240);
    }
    totals.push(d.score);
  }
  if (process.env.WHY) { console.log(JSON.stringify(why)); for (const k in why) delete why[k]; }
  console.log(`${def.id.padEnd(6)} avg ${(totals.reduce((a, b) => a + b, 0) / runs).toFixed(1)} / 10  (stars at ${def.stars.join(',')})  runs ${totals.join(' ')}`);
}
