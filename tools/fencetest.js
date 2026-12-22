// Fencing without a screen: do bouts finish, is it fair across skill levels, is it deterministic?
import { Bout } from '../src/sports/fencing/bout.js';
import { FenceBot } from '../src/sports/fencing/bot.js';

const DT = 1 / 120;
function play(s0, s1, seed) {
  const b = new Bout(seed), bots = [new FenceBot(b, 0, s0, seed), new FenceBot(b, 1, s1, seed)];
  let n = 0, falls = 0, wasDown = [false, false], parries = 0, doubles = 0, lastKind = null;
  while (b.phase !== 'done' && b.t < 400) {
    for (const x of bots) x.step(DT);
    b.step(DT, [bots[0].input, bots[1].input]);
    if (b.last && b.last !== lastKind) { lastKind = b.last; if (b.last.kind === 'parry') parries++; if (b.last.kind === 'double') doubles++; }
    b.f.forEach((f, i) => { if (f.st === 'down' && !wasDown[i]) falls++; wasDown[i] = f.st === 'down'; });
    n++;
  }
  return { b, t: b.t, winner: b.winner, score: [...b.score], parries, doubles, falls };
}
let bad = 0;
const check = (ok, msg) => { if (!ok) { bad++; console.log('FAIL', msg); } };
const N = 60;
console.log('bouts of 5 touches, fencer 0 skill vs fencer 1 skill');
for (const [a, c] of [[0.5, 0.5], [0.9, 0.3], [0.3, 0.9], [0.9, 0.9], [0.2, 0.2]]) {
  let w0 = 0, w1 = 0, un = 0, T = 0, P = 0, D = 0, pts = 0, F = 0;
  for (let s = 1; s <= N; s++) { const r = play(a, c, s); if (r.winner === 0) w0++; else if (r.winner === 1) w1++; else un++; T += r.t; P += r.parries; D += r.doubles; F += r.falls; pts += r.score[0] + r.score[1]; }
  console.log(`${a} vs ${c}: wins ${w0}-${w1} unfinished ${un}, avg ${(T / N).toFixed(0)} s, ${(P / N).toFixed(1)} parries and ${(D / N).toFixed(1)} doubles per bout, ${(F / N).toFixed(1)} falls, ${(pts / N).toFixed(1)} touches`);
  check(un === 0, `bout never ended at ${a} vs ${c}`);
  if (a !== c && a > c) check(w0 > w1, `better fencer should win more (${a} vs ${c})`);
  if (a !== c && a < c) check(w1 > w0, `better fencer should win more (${a} vs ${c})`);
}
const x = play(0.6, 0.6, 7), y = play(0.6, 0.6, 7);
check(JSON.stringify(x.score) === JSON.stringify(y.score) && x.t === y.t, 'same seed must give the same bout');
console.log(bad ? `${bad} checks failed` : 'all checks passed');
process.exit(bad ? 1 : 0);
