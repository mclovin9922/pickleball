// Scripted players for economy testing. Each bot acts once a day, then the day advances.
import * as C from './config.js';
import * as L from './life.js';
import * as K from './casino.js';

/** Bets every dirty dollar once on baccarat banker, in 20 equal hands. */
export function launder(s) {
  let left = L.dirtyTotal(s); if (left < 1) return;
  K.enter(s);
  const unit = L.r2(left / 20);
  while ((left = L.dirtyTotal(s)) > 0) K.baccarat(s, { banker: Math.min(unit, left) });
  K.leave(s);
}
const hold = (s, spare) => spare + L.gateOwed(s); // keep this week's cut in hand
const sunday = (s) => L.weekday(s) === 6;
const crime = (s, spare = 300) => {
  spare = hold(s, spare);
  if (sunday(s)) launder(s); // get it clean before Monday's bust check
  const best = Object.keys(C.OPS).filter((k) => C.OPS[k].slot === 'drug' && C.OPS[k].cost + spare <= s.clean).at(-1);
  const have = s.ops.drug && C.OPS[s.ops.drug.tier].cost;
  if (best && (!have || C.OPS[best].cost > have)) L.startOp(s, best);
  if (!s.ops.gun && s.clean >= C.OPS.guns.cost + spare) L.startOp(s, 'guns');
};
const property = (s, types, spare = 500) => {
  spare = hold(s, spare);
  for (const t of types) while (s.clean >= C.PROPS[t].price + spare) L.buyProp(s, t);
};
const trade = (s, k, spare = 500) => { spare = hold(s, spare); if (s.market && s.clean > spare + 50) L.buyStock(s, k, s.clean - spare); };

// Quit once dividends on what you hold would cover the cut at its highest.
const canRetire = (s) => !s.quit && s.job.wage && s.clean * C.STOCK_CLASSES.steady.divDaily * 7 > L.gatePrice(s, 999);

export const BOTS = {
  clock:    { name: 'Works the job, saves everything', day() {} },
  crime:    { name: 'Job plus the crime ladder', day: (s) => crime(s) },
  landlord: { name: 'Job plus studios and houses', day: (s) => property(s, ['house', 'studio']) },
  big:      { name: 'Job, then duplexes and buildings only', day: (s) => property(s, ['building', 'duplex']) },
  trader:   { name: 'Quits when dividends cover the cut', day(s) { if (canRetire(s)) L.quitJob(s); trade(s, 'GRID'); } },
  gambler:  { name: 'Quits at $20,000, buys high volatility', day(s) { if (!s.quit && s.job.wage && s.clean >= 20000) L.quitJob(s); trade(s, 'MOON'); } },
  leverage: { name: 'Houses mortgaged into more houses', day(s) {
    property(s, ['house'], 4000);
    for (const p of s.props) if (!p.loan) L.borrow(s, p.id, L.maxLoan(p));
  } },
  hustler:  { name: 'Crime first, then quits into dividends', day(s) {
    crime(s); if (canRetire(s)) L.quitJob(s); trade(s, 'GRID');
  } },
};

/** Pays the Sunday cut, selling stock and then property if short. Returns false when the life is over. */
export function settleGate(s) {
  if (!L.atGate(s)) return true;
  const due = L.gateOwed(s);
  if (s.market) for (const k of Object.keys(s.market.pos)) if (s.clean < due) L.sellStock(s, k, due - s.clean);
  for (const p of [...s.props].sort((a, b) => C.PROPS[a.type].price - C.PROPS[b.type].price)) if (s.clean < due) L.sellProp(s, p.id);
  if (s.clean < due) { L.endLife(s); return false; }
  L.payGate(s); return true;
}

/** Runs `lives` lives and returns per-week 10th, 50th and 90th percentile net worth (0 once a life ends) and the share still alive. */
export function simulate(bot, weeks, lives, seed = 1, payRepairs = false) {
  const byWeek = Array.from({ length: weeks + 1 }, () => []);
  const alive = Array(weeks + 1).fill(0);
  for (let i = 0; i < lives; i++) {
    const s = L.newLife(Math.imul(seed + i, 2654435761)); s.quiet = true; s.log = [];
    byWeek[0].push(L.netWorth(s)); alive[0]++;
    for (let w = 1; w <= weeks; w++) {
      for (let d = 0; d < 7 && !s.over; d++) { BOTS[bot].day(s); if (!settleGate(s)) break; L.advanceAuto(s, (q) => payRepairs && q.canPay); }
      byWeek[w].push(s.over ? 0 : L.netWorth(s)); if (!s.over) alive[w]++;
    }
  }
  const at = (a, q) => a[Math.round((a.length - 1) * q)];
  return byWeek.map((a, w) => { a.sort((x, y) => x - y); return { lo: at(a, .1), mid: at(a, .5), hi: at(a, .9), alive: alive[w] / lives }; });
}
