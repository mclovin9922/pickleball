// The prison at the end of the road, seen from the outside: a man at the fence, a number, and one run a week. No DOM.
import { barred, r2, note, away, fail, feel, week, owe, usd, tasks } from './life.js';
import { caught } from './fate.js';
import { mod, learn } from './self.js';
import { areaOf } from './saga.js';
import { topDay } from './trade.js';
import { pile, daysOf } from './stash.js';

export const QUILL = { name: 'Marlow Quill', look: { build: 'lean', skin: '#a86f48', hair: 'buzz', hairColor: '#77736e', extra: 'none', beard: 'stubble', eyes: 'droopy', mark: 'scar', top: '#a4622c' } };
export const newFence = () => ({ met: 0, called: 0, ran: -1, done: 0 });
/** What one honest run is worth in each part of town. */
const PAY = [2200, 11000, 60000, 350000, 2.5e6, 2e7], KIT = .1;
/** needs: how far he has to trust you. mark: how well it must go to be paid, and to get away with nothing. */
const r = (name, line, x, years, needs, games, mark = [.6, .35], gain = 8) => ({ name, line, x, years, needs, games, mark, gain });
export const RUNS = {
  phone: r('A phone over the wall', 'One phone, one drone, one window with a towel in it.', 1, 2, 0, [['drone', 'phone']]),
  parcel: r('The heavy parcel', 'Tobacco, batteries, and something wrapped in foil. The drone does not like it.', 2.2, 4, 8, [['drone', 'parcel']]),
  van: r('The laundry van', 'You walk it in through the yard, inside the clean sheets.', 3.6, 6, 20, [['sneak', 'yard']]),
  load: r('The big shipment', 'Your own product, by the crate, through the yard and away. Inside, it sells for three times the street.', 0, 8, 15, [['sneak', 'yard'], ['drive', 'getaway']], [.65, .4], 10),
};
/** The shipment comes off your own shelf: at least three days' worth, a week's at most. */
export const STOCK = { from: 2, most: 7, least: 3, price: 3 };
export const stock = (s) => (s.ops.drug ? Math.min(pile(s, 'drug'), topDay(s, 'drug') * STOCK.most) : 0);
export const trust = (s) => s.fence.trust ?? Math.min(100, s.fence.done * 8);

/** People who would like to be somewhere else, and somebody outside who will pay for it. tier: how badly they are guarded. */
const m = (tier, name, why, pays, after) => ({ tier, name, why, pays, after });
export const INMATES = {
  otto: m(0, 'Otto Blum', 'Eleven years for forging stamps. Very small stamps.', 'His sister', 'He sends you a postcard. The stamp is perfect.'),
  gwen: m(0, 'Gwen Tarrant', 'Drove for a bank crew. Never once got a ticket.', 'The crew', 'She drove the last two miles herself. You were in the way.'),
  pip: m(0, 'Pip Mallory', 'He stole a racehorse. He will not say where it is.', 'The horse’s owner', 'He asks to be dropped at a field. Something in it whinnies.'),
  sauer: m(1, 'Dr. Sauer', 'New faces, no questions. He knows who everyone used to be.', 'A man with no eyebrows', 'He looks at your nose the whole way, and sighs.'),
  bianca: m(1, 'Bianca Roe', 'Kept the books for the Ferrante brothers. Kept copies.', 'Neither brother, officially', 'She says you underpay your people. She has never seen your books.'),
  knox: m(1, 'Silent Knox', 'Nobody knows what he did. Nobody has asked twice.', 'Paid in advance, in old notes', 'He says one word in the car. It is “thanks”. You do not sleep.'),
  vasil: m(2, 'Vasil Orr', 'He ran half the docks. The other half ran from him.', 'The docks', 'There are forty cars waiting. They all turn their lights off at once.'),
  mother: m(2, 'Mother Agnes', 'Not a nun. She buried nine rivals and sang at each one.', 'Her sons, all six', 'She pats your cheek and tells you that you are too thin.'),
  minister: m(2, 'The Old Minister', 'He knows what the government did in the spring of that year.', 'A foreign embassy', 'By morning he has a new name and a small island. The news says he was never born.'),
};
const TIERS = [
  { x: 10, years: 14, needs: 35, games: [['sneak', 'out'], ['drive', 'getaway']], mark: [.62, .4] },
  { x: 22, years: 25, needs: 60, games: [['sneak', 'out'], ['drive', 'getaway']], mark: [.72, .5] },
  { x: 45, years: 'life', needs: 85, games: [['code', 'locks'], ['sneak', 'out'], ['drive', 'getaway']], mark: [.8, .6] },
];
/** This week's three names, one for each tier. */
export const contracts = (s) => TIERS.map((T, i) => { const all = Object.keys(INMATES).filter((k) => INMATES[k].tier === i), left = all.filter((k) => !(s.fence.freed || []).includes(k)), l = left.length ? left : all; return l[week(s) % l.length]; });
/** Any job by its id: a run, or an inmate to bring out. */
export const job = (s, id) => { const q = INMATES[id]; if (!q) return RUNS[id]; const T = TIERS[q.tier]; return { ...T, name: `Bring out ${q.name}`, line: `${q.why} Paying: ${q.pays[0].toLowerCase() + q.pays.slice(1)}.`, gain: 10, man: q }; };
export const jobs = (s) => [...Object.keys(RUNS), ...contracts(s)];
export const term = (y) => (y === 'life' ? 'life' : `${y} years`);
export const met = (s) => s.fence.met > 0, open = (s) => s.fence.called > 0;
export function meet(s) { away(s); if (s.where !== 'prison') fail('He is at the fence, out at the prison.'); if (!s.fence.met) { s.fence.met = s.day; note(s, 'A man behind the prison fence gave you a number.', 0, 'crime'); } }
export function call(s) { away(s); if (!met(s)) fail('You do not have the number.'); if (open(s)) fail('He said not to call twice.'); if (s.bureau) fail(barred(s)); s.fence.called = s.day; note(s, 'Called the number. There is work at headquarters now.', 0, 'crime'); }
/** The shipment pays by what is in it, everything else by the part of town you work from. */
export const runPay = (s, id) => (id === 'load' ? Math.round(stock(s) * STOCK.price / 50) * 50 : Math.round(PAY[areaOf(s)] * job(s, id).x * mod(s, 'crime') / 50) * 50);
export const kit = (s, id) => Math.round(runPay(s, id) * KIT * (INMATES[id] ? .5 : id === 'load' ? .4 : 1) / 10) * 10;
/** Why this job is not for you at all yet, before anything about this week. */
export const locked = (s, id) => (trust(s) < job(s, id).needs ? `Needs ${job(s, id).needs} trust` : id !== 'load' ? '' : !s.ops.drug ? 'Needs a drug operation' : s.trade.size < STOCK.from ? 'Needs a lock-up or bigger' : daysOf(s, 'drug') < STOCK.least ? `Needs ${usd(topDay(s, 'drug') * STOCK.least)} of stock` : '');
export const noRun = (s, id) => (!open(s) ? 'Call the number first.' : barred(s) ? barred(s) : s.fence.ran === week(s) ? 'One run a week. The guards count.' : INMATES[id] && !contracts(s).includes(id) ? 'That one has been moved.' : locked(s, id) || (tasks(s).length ? 'After today’s work.' : s.clean < kit(s, id) ? `The kit costs ${usd(kit(s, id))}.` : ''));
/** Commits to this week's run, so there is no walking out of one that is going badly. Returns what it pays. */
export function begin(s, id) { away(s); const no = noRun(s, id); if (no) fail(no); const c = kit(s, id), pay = runPay(s, id); s.fence.ran = week(s); s.fence.pay = pay; s.clean = r2(s.clean - c); if (id === 'load') s.stash.drug = r2(pile(s, 'drug') - stock(s)); note(s, `${job(s, id).name}: the kit.`, -c, 'crime'); return pay; }
const trusts = (s, n) => { s.fence.trust = Math.max(0, Math.min(100, trust(s) + n)); };
/** play is 0 to 1. Good pays in full, a poor run loses the goods, and a bad one loses you. */
export function finish(s, id, play) {
  const x = job(s, id), full = s.fence.pay ?? runPay(s, id), [good, lost] = x.mark; delete s.fence.pay; learn(s, 'nerve', .25); learn(s, 'hands', .1);
  if (play >= good) { const clean = play > .92, got = Math.round(full * (clean ? 1.2 : 1)); trusts(s, x.gain + (clean ? 2 : 0)); s.fence.done++; if (x.man) (s.fence.freed ||= []).push(id); owe(s, 'loose', got); feel(s, x.man ? 6 : 3); note(s, `${x.name}: done. Paid on Monday.`, got, 'dirty'); return { how: clean ? 'clean' : 'good', got, after: x.man?.after }; }
  if (play >= lost) { trusts(s, -6); feel(s, -3); note(s, `${x.name}: ${x.man ? 'they never made it to the car' : 'it never got there'}, and you did not stay to look.`, 0, 'crime'); return { how: 'lost', got: 0 }; }
  trusts(s, -20); note(s, `${x.name}: the lights stopped on you.`, 0, 'bad'); caught(s, x.name, x.years); return { how: 'caught', got: 0, years: x.years };
}
