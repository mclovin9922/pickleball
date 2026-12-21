// Headless CPU-vs-CPU match using full paddle physics on both sides.
// Checks that rallies happen and rules fire: `npm run sim [diffA] [diffB]`.
import { Game } from '../src/game.js';
import { CpuPlayer } from '../src/ai.js';
import { DIFFICULTY } from '../src/constants.js';

const [da = 'pro', db = 'pro'] = process.argv.slice(2);
const reasons = {};
const noop = new Proxy({}, { get: () => () => {} });
const hud = new Proxy({}, { get: (_, k) => (k === 'banner' ? (t, s, mine) => { const key = `${t} >${mine ? 'A' : 'B'}`; reasons[key] = (reasons[key] || 0) + 1; } : () => {}) });
const g = new Game(hud, noop, noop);
g.replayOn = false; // headless: no slow-mo replays between points
g.startCpu({ diff: db, points: 11, games: 3 });
const cpu0 = new CpuPlayer(g.players[0], g.players[1], DIFFICULTY[da]);
const contact = g.contact.bind(g);
g.contact = (i, res) => {
  contact(i, res);
  if (g.state !== 'live') return;
  if (i === 1) cpu0.read(g.ball, g.ref, g.t); else cpu0.recover(g.ref, g.t);
};
const drop = g.drop.bind(g);
g.drop = (p) => { drop(p); if (p === 0) cpu0.read(g.ball, g.ref, g.t, true); };
const setup = g.setupServe.bind(g);
g.setupServe = (s) => { setup(s); cpu0.reset(); };
const rallies = []; let speeds = [];
const DT = 1 / 240;
let clock = 0;
for (let i = 0; i < 240 * 60 * 60 && g.state !== 'over'; i++) {
  cpu0.update(g.t);
  if (g.state === 'serve' && g.setup.server === 0 && (clock += DT) > 1.5) { clock = 0; g.drop(0); }
  const before = g.state;
  g.step(DT);
  if (before === 'live' && g.state === 'point') rallies.push(g.lastResult.shots);
}
const avg = rallies.reduce((a, b) => a + b, 0) / rallies.length;
console.log(`A=${da} vs B=${db}: games ${g.ref.games.join('-')} points ${rallies.length} state=${g.state}`);
console.log(`avg rally ${avg.toFixed(1)} shots, longest ${Math.max(...rallies)}, top ball ${(g.topSpeed * 2.237).toFixed(0)} mph`);
console.log(reasons);
