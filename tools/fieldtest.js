// Checks the athletics events without a screen: do the rules work, is it fair across
// skill levels, and does the same seed give the same throw?
import { HammerThrow } from '../src/sports/athletics/hammer.js';
import { JavelinThrow } from '../src/sports/athletics/javelin.js';
import { Bot } from '../src/sports/athletics/bot.js';

const DT = 1 / 120;
export function play(Event, skill, seed) {
  const ev = new Event(seed), bot = new Bot(ev, skill, seed);
  let t = 0;
  while (ev.phase !== 'done' && t < 60) { bot.step(DT); t += DT; }
  return { res: ev.res, t, ev, rel: ev.release };
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
let bad = 0;
const check = (ok, msg) => { if (!ok) { bad++; console.log('FAIL', msg); } };

for (const [name, Event] of [['hammer', HammerThrow], ['javelin', JavelinThrow]]) {
  console.log(`\n${name}: 200 throws per skill`);
  const best = {};
  for (const skill of [0.1, 0.3, 0.5, 0.7, 0.9, 1]) {
    const rows = [];
    for (let s = 1; s <= 200; s++) rows.push(play(Event, skill, s));
    const fouls = rows.filter((r) => r.res && r.res.foul);
    const good = rows.filter((r) => r.res && !r.res.foul).map((r) => r.res.distance);
    const reasons = {};
    for (const f of fouls) reasons[f.res.reason] = (reasons[f.res.reason] || 0) + 1;
    best[skill] = mean(good);
    check(rows.every((r) => r.res), `${name} skill ${skill}: an attempt never finished`);
    console.log(`skill ${skill}: fouls ${(100 * fouls.length / rows.length).toFixed(0)}%, legal avg ${best[skill].toFixed(1)} m, p10 ${pct(good, 0.1)?.toFixed(1)}, p90 ${pct(good, 0.9)?.toFixed(1)}, max ${Math.max(0, ...good).toFixed(1)} ${JSON.stringify(reasons)}`);
  }
  check(best[1] > best[0.5] && best[0.5] > best[0.1], `${name}: better skill should throw farther on average`);
  const a = play(Event, 0.6, 42), b = play(Event, 0.6, 42);
  check(a.res.distance === b.res.distance && a.res.reason === b.res.reason, `${name}: the same seed must give the same throw`);
}
console.log(bad ? `\n${bad} checks failed` : '\nall checks passed');
process.exit(bad ? 1 : 0);
