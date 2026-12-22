// Economy test: node casino/tools/sim.js [weeks] [lives]. One process per strategy, as many at once as there are cores to spare.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { BOTS, simulate } from '../engine/bots.js';
const [weeks = 40, lives = 300, only] = process.argv.slice(2).map((x, i) => (i < 2 ? +x : x));
const f = (x) => ('$' + Math.round(x).toLocaleString('en-US')).padStart(16);
if (only) process.send(simulate(only, weeks, lives).at(-1));
else {
  const todo = Object.keys(BOTS), out = {};
  const run = (k) => new Promise((ok, no) => {
    const p = fork(new URL(import.meta.url), [weeks, lives, k]);
    p.on('message', (r) => { out[k] = r; }); p.on('exit', (c) => (c ? no(new Error(`${k} failed`)) : ok()));
  });
  const worker = async () => { while (todo.length) await run(todo.shift()); };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, worker));
  console.log(`Net worth after ${weeks} weeks, ${lives} lives each\n${'strategy'.padEnd(42)}${'10th pct'.padStart(16)}${'median'.padStart(16)}${'90th pct'.padStart(16)}${'alive'.padStart(8)}`);
  for (const k in BOTS) console.log(BOTS[k].name.padEnd(42) + f(out[k].lo) + f(out[k].mid) + f(out[k].hi) + (Math.round(out[k].alive * 100) + '%').padStart(8));
}
