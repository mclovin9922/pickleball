// Headless match: CPU vs a scripted bot standing in for the human.
// Checks rules and rally dynamics without a browser: `npm run sim [difficulty]`.
import { Game } from '../src/game.js';
import { predict } from '../src/physics.js';
import { COURT } from '../src/constants.js';

const diff = process.argv[2] || 'club';
const reasons = {};
const hud = new Proxy({}, { get: (_, k) => (k === 'banner' ? (t, s, good) => { const k = t + (good ? ' >H' : ' >A'); reasons[k] = (reasons[k] || 0) + 1; } : () => {}) });
const sound = new Proxy({}, { get: () => () => {} });
const fx = new Proxy({}, { get: () => () => {} });
const g = new Game(hud, sound, fx);
g.start({ diff, points: 11, games: 3, assist: false });

let plan = null, lastShots = -1, rallies = [], points = 0;
const DT = 1 / 240;
for (let i = 0; i < 240 * 60 * 40 && g.state !== 'over'; i++) {
  let dir = { x: 0, z: 0 };
  if (g.state === 'serve' && g.server === 'human' && g.serveClock === 0) {
    g.aim = { x: -Math.sign(g.serveX) * 1.5, z: -(COURT.HL - 1.2), manual: true };
    g.input(Math.random() < 0.5 ? 'drive' : 'soft');
  }
  if (g.state === 'rally' && g.rally.last === 'ai' && g.rally.shots !== lastShots) {
    lastShots = g.rally.shots;
    const pr = predict(g.ball, 4);
    plan = null;
    for (const s of pr.path) {
      if (s.z < 0.3 || s.bounces >= 2 || s.y < 0.3 || s.y > 1.4) continue;
      if (s.bounces === 0 && (g.rally.shots <= 2 || s.z < COURT.NVZ + 0.2)) continue;
      const tx = s.x - 0.5, tz = s.z + 0.15;
      const need = 0.25 + Math.hypot(tx - g.human.pos.x, tz - g.human.pos.z) / 5;
      if (need < s.t) { plan = { x: tx, z: tz }; break; }
    }
    const aiZ = Math.abs(g.ai.pos.z);
    const type = aiZ < 3.5 && Math.random() < 0.6 ? 'soft' : 'drive';
    g.aim = type === 'soft' ? { x: (Math.random() - 0.5) * 3, z: -1.2, manual: true }
      : { x: (Math.random() - 0.5) * 4, z: -(COURT.HL - 1.3), manual: true };
    g.input(type);
    g.buffer.until = g.t + 3;
  }
  if (plan && g.state === 'rally') {
    const dx = plan.x - g.human.pos.x, dz = plan.z - g.human.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.05) dir = { x: dx / d * Math.min(1, d / 0.4), z: dz / d * Math.min(1, d / 0.4) };
  }
  const before = g.state;
  g.step(DT, dir, false);
  if (before === 'rally' && g.state === 'point') { rallies.push(g.rally.shots); points++; plan = null; lastShots = -1; }
}
const avg = rallies.reduce((a, b) => a + b, 0) / rallies.length;
console.log(`difficulty=${diff} points=${points} games H${g.games.human}-A${g.games.ai} final ${g.score.human}-${g.score.ai} state=${g.state}`);
console.log(`avg rally ${avg.toFixed(1)} shots, longest ${Math.max(...rallies)}`);
console.log('endings', reasons);
