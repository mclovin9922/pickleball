// Four CPUs play a doubles match through the real game loop: `node tools/doubletest.js [diff] [matches]`.
// Checks the serve rotation (first server, second server, side out) and prints rally stats.
import { Game } from '../src/game.js';
import { CpuPlayer } from '../src/ai.js';
import { DIFFICULTY } from '../src/constants.js';

const diff = process.argv[2] || 'pro', matches = +process.argv[3] || 3;
const noop = new Proxy({}, { get: () => () => {} });
const reasons = {};
const hud = new Proxy({}, { get: (_, k) => (k === 'banner' ? (t) => { reasons[t] = (reasons[t] || 0) + 1; } : () => {}) });
let totalRallies = [], issues = 0;
for (let m = 0; m < matches; m++) {
  const g = new Game(hud, noop, noop);
  g.replayOn = false;
  g.startCpu({ diff, points: 11, games: 1, tracking: 'off', doubles: true });
  const D = DIFFICULTY[diff], P = g.players;
  g.cpus[0] = new CpuPlayer(P[0], P[1], D); g.cpus[0].opps = [P[1], P[3]];
  g.cpus[0].reset();
  const log = [];
  let lastKey = '';
  for (let i = 0; i < 240 * 60 * 30 && g.state !== 'over'; i++) {
    if (g.state === 'serve') {
      const key = `${g.ref.score.join('-')} srv team${g.ref.server} no${g.ref.serverNo} idx${g.setup.server} recv${g.setup.receiver}`;
      if (key !== lastKey) { log.push(key); lastKey = key; }
      // sanity: server is on the right team and the receiver on the other
      if (g.setup.server % 2 !== g.ref.server || g.setup.receiver % 2 === g.ref.server) { issues++; console.log('BAD ROLE', JSON.stringify(g.setup.server), g.setup.receiver, g.ref.server); }
    }
    const before = g.state;
    g.step(1 / 240);
    if (before === 'live' && g.state === 'point') totalRallies.push(g.lastResult.shots);
  }
  console.log(`match ${m + 1}: games ${g.ref.games.join('-')} score ${g.ref.score.join('-')} state ${g.state}`);
  if (m === 0) console.log(log.slice(0, 14).join('\n'));
}
const avg = totalRallies.reduce((a, b) => a + b, 0) / totalRallies.length;
console.log(`rallies ${totalRallies.length}, avg ${avg.toFixed(1)} shots, longest ${Math.max(...totalRallies)}, issues ${issues}`);
console.log(JSON.stringify(Object.entries(reasons).sort((a, b) => b[1] - a[1])));
