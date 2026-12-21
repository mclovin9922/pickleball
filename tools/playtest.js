// A clumsy "human" plays the CPU through the real game loop and input model:
// it reads the ball late, stands a bit wrong, sets the paddle height roughly
// and releases with sloppy timing. Measures how often a swing finds the ball
// at each paddle-tracking level: `node tools/playtest.js [full|light|off] [cpu]`
import { Game } from '../src/game.js';
import { predict } from '../src/physics.js';
import { gauss } from '../src/constants.js';

const level = process.argv[2] || 'full', diff = process.argv[3] || 'club';
const ERR = { x: 0.28, z: 0.4, h: 0.22, t: 0.07, react: 0.25 };
const reasons = {};
const noop = new Proxy({}, { get: () => () => {} });
const hud = new Proxy({}, { get: (_, k) => (k === 'banner' ? (t, s, mine) => { const key = `${t} >${mine ? 'you' : 'cpu'}`; if (process.env.DBG2) console.log('  ->', key, 'ball', g.ball.p.x.toFixed(2), g.ball.p.z.toFixed(2)); reasons[key] = (reasons[key] || 0) + 1; } : () => {}) });
const g = new Game(hud, noop, noop);
g.replayOn = false; // headless: no slow-mo replays between points
g.startCpu({ diff, points: 11, games: 3, tracking: level });
const h = g.human, inp = h.input;
let faced = 0, hits = 0, inPlay = 0, plan = null, seen = -1, serveAt = 0;
const contact = g.contact.bind(g);
g.contact = (i, res) => {
  if (i === 0) {
    hits++;
    if (process.env.DBG2) { const b = g.ball, pd = h.paddle; console.log('hit', 'y', b.p.y.toFixed(2), 'z', b.p.z.toFixed(2), 'out', res.speed.toFixed(1), 'vy', b.v.y.toFixed(2), 'vz', b.v.z.toFixed(2), 'padv', Math.hypot(pd.v.x, pd.v.y, pd.v.z).toFixed(1), 'off', res.off.toFixed(2), 'swing', !!h.swing, h.swing?.power?.toFixed(2), 'wind', h.wind.toFixed(2), 'pend', !!h.pending); }
  }
  contact(i, res);
};
const DT = 1 / 240;
const rallies = [];
for (let i = 0; i < 240 * 60 * 40 && g.state !== 'over'; i++) {
  const R = g.ref.rally;
  if (g.state === 'serve' && g.setup.server === 0) {
    inp.mx = inp.mz = 0; inp.px = 0.4; inp.py = -0.45; inp.power = 0.75 + gauss() * 0.1; inp.aimX = -Math.sign(g.setup.serveX) * 0.5 + gauss() * 0.08;
    if (!serveAt) serveAt = g.t + 1.2;
    if (g.t > serveAt && !plan) { inp.hold = true; plan = { rel: g.t + 0.5, serve: true }; faced++; }
    if (plan?.serve && g.t > plan.rel) { inp.hold = false; g.releaseServe(); }
  } else if (g.state === 'live' && R.last === 1 && R.shots !== seen) {
    seen = R.shots; faced++;
    const pr = predict(g.ball, 2.6).path;
    const must = g.ref.mustBounce();
    const c = pr.find((q) => (must ? q.bounces === 1 : q.bounces <= 1) && q.z > 0.6 && q.y < 1.15 && q.y > 0.35 && (q.bounces === 1 || q.z > 2.2));
    const hand = level === 'off' || Math.random() < 0.5 ? 1 : -1; // forehand or backhand
    plan = c ? {
      hand, x: c.x - hand * 0.5 + gauss() * ERR.x, z: c.z + 0.5 + gauss() * ERR.z, h: c.y + gauss() * ERR.h,
      relAt: 0.1 + gauss() * ERR.t, start: g.t + ERR.react, aimX: (Math.random() - 0.5) * 1.2, power: 0.5 + gauss() * 0.06,
    } : null;
  }
  if (plan && !plan.serve && g.state === 'live') {
    if (g.t > plan.start) {
      const dx = plan.x - h.pos.x, dz = plan.z - h.pos.z, d = Math.hypot(dx, dz);
      inp.mx = d > 0.12 ? dx / d : 0; inp.mz = d > 0.12 ? dz / d : 0; inp.sprint = d > 2;
    }
    inp.px = plan.hand * 0.55; inp.py = ((plan.h - 0.12) / 2.18) * 2 - 1;
    inp.power = plan.power; inp.aimX = plan.aimX;
    if (!plan.released) {
      if (!plan.held && h.aim && h.aim.dt < 0.55) plan.held = true;
      if (plan.held && h.aim && h.aim.dt <= plan.relAt) plan.released = true;
    }
    inp.hold = !!plan.held && !plan.released;
  } else if (plan?.serve) { if (g.t > plan.rel) inp.hold = false; }
  else { inp.mx = inp.mz = 0; inp.hold = false; }
  const before = g.state;
  const bz = g.ball.p.z;
  g.step(DT);
  if (process.env.DBG && g.state === 'live' && g.ref.rally.last === 1 && (bz - h.pos.z) * 1 < 0 && (g.ball.p.z - h.pos.z) >= 0) {
    const p = h.paddle.p, b = g.ball.p;
    console.log('pass', `shots ${g.ref.rally.shots} bnc ${g.ref.rally.bounces} must ${g.ref.mustBounce()}`, 'ball', b.x.toFixed(2), b.y.toFixed(2), 'pad', p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), 'body', h.pos.x.toFixed(2), h.pos.z.toFixed(2), 'aim', h.aim ? h.aim.w.toFixed(2) : '-', 'track', !!h.track, 'swing', !!h.swing, 'wind', h.wind.toFixed(2), 'cool', h.paddle.cool.toFixed(2));
  }
  if (before === 'live' && g.state === 'point') { rallies.push(g.lastResult.shots); plan = null; seen = -1; serveAt = 0; inp.hold = false; }
  if (before !== 'serve' && g.state === 'serve') { plan = null; seen = -1; serveAt = 0; inp.hold = false; }
}
const avg = rallies.reduce((a, b) => a + b, 0) / rallies.length;
console.log(`tracking ${level} vs ${diff}: you touched ${hits}/${faced} balls (${(100 * hits / faced).toFixed(0)}%), games ${g.ref.games.join('-')} score ${g.ref.score.join('-')}, avg rally ${avg.toFixed(1)}`);
console.log(JSON.stringify(Object.entries(reasons).sort((a, b) => b[1] - a[1])));
