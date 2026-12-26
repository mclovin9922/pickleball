// The bunker under the headquarters: a grid of cells you dig, one layer of rock for every chapter. Crime and the bureau both live down here.
// What a room is good for stays where it always was (s.trade, s.rackets, s.bureau.units). A room is the place it has to happen. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, usd, dirtyTotal } from './life.js';
import { newCity } from './city.js';

/** The rock, from the top. Every chapter opens the next, three floors deep. */
export const ROCK = [['Heavy clay', '#7a5236'], ['Dark stone', '#4d4a4c'], ['Wet limestone', '#8a8468'], ['Red granite', '#74463c'], ['Black basalt', '#2f3036'], ['The old rock', '#3b2f4a']];
export const FLOORS = 3, MAXW = 20, SHAFT = 5;
const CELL = [100, 700, 5000, 40000, 400000, 4000000];
export const layerOf = (y) => Math.min(5, Math.floor(y / FLOORS));
export const depth = (s) => FLOORS * (s.saga?.ch || 1);

const ops = (name, w, cost, use, line, o) => ({ cat: 'ops', name, w, cost, use, line, ...o }), def = (name, w, cost, x, line, o) => ({ cat: 'def', name, w, cost, x, line, ...o }), util = (name, w, cost, line, o) => ({ cat: 'util', name, w, cost, line, ...o });
/** use: [power, crew]. x: strength by level. key: the upgrade in s.trade this room is. min: the first layer it can stand in. */
export const ROOMS = {
  // operations, for a crook
  lab: ops('Product room', 3, 400, [2, 1], 'Where it is made. Nothing gets made without it.', { side: 'crime', key: 'size' }),
  still: ops('Refinery', 2, 300, [1, 1], 'Better product, better prices.', { side: 'crime', key: 'grade' }),
  pack: ops('Packing line', 2, 300, [2, 1], 'It gets made without you.', { side: 'crime', key: 'auto' }),
  disp: ops('Runners’ room', 2, 400, [1, 1], 'Runners carry the risk, for a cut.', { side: 'crime', key: 'run' }),
  arms: ops('Armoury', 2, 3000, [1, 1], 'You cannot deal in guns without one.', { side: 'crime', top: 3, more: '10% more guns a day' }),
  plan: ops('Planning room', 2, 2500, [1, 0], 'Heists start on this table.', { side: 'crime', top: 3, more: '5% more from every heist' }),
  office: ops('Back office', 2, 800, [1, 1], 'Numbers, cards, protection and the book.', { side: 'crime', top: 3, more: '8% more from its rackets', holds: ['numbers', 'cards', 'protect', 'book'] }),
  shop: ops('Workshop', 3, 1800, [2, 1], 'Cars, fakes, skimmers and banknotes.', { side: 'crime', top: 3, more: '8% more from its rackets', holds: ['chop', 'fakes', 'skim', 'print'] }),
  radio: ops('Radio room', 2, 60000, [2, 1], 'Night docks, night flights and the arms brokers.', { side: 'crime', top: 3, min: 1, more: '8% more from its rackets', holds: ['docks', 'planes', 'arms'] }),
  count: ops('Counting room', 2, 4000, [1, 1], 'Washes dirty cash every Monday, for 15%.', { side: 'crime', top: 5 }),
  // operations, for an agent
  ready: ops('Ready room', 3, 1500, [1, 1], 'Street team, narcotics and organised crime.', { side: 'law', top: 3, more: '8% more from its units', holds: ['street', 'narc', 'crime'] }),
  bench: ops('Crime lab', 2, 2500, [2, 1], 'A lab, and somebody who enjoys it.', { side: 'law', top: 3, more: '8% more from its units', holds: ['lab'] }),
  kennel: ops('Kennels', 2, 5000, [0, 1], 'Dogs, and the port teams that walk them.', { side: 'law', top: 3, more: '8% more from its units', holds: ['dogs', 'ports'] }),
  records: ops('Records room', 2, 12000, [1, 1], 'Fraud and treasury. Mostly paper.', { side: 'law', top: 3, more: '8% more from its units', holds: ['fraud', 'treasury'] }),
  server: ops('Server room', 2, 90000, [3, 1], 'For the people who arrest computers.', { side: 'law', top: 3, min: 1, more: '8% more from its units', holds: ['cyber'] }),
  cells: ops('Holding cells', 2, 3000, [0, 1], 'Quiet rooms help people remember.', { side: 'law', top: 3, more: 'cases are worth 5% more' }),
  // defences
  gate: def('Blast door', 1, 0, null, 'They have to get through it first.', { key: 'wall' }),
  guard: def('Guard post', 2, 0, null, 'People who are paid to stand there, and then not to.', { key: 'guard', use: [0, 2] }),
  cams: def('Camera room', 2, 0, null, 'Fewer raids, and fewer busts.', { key: 'eyes', use: [1, 1] }),
  dogs: def('Dog run', 2, 1200, [8, 18, 34, 60, 100], 'They have not been told it is a job.', { use: [0, 1] }),
  gun: def('Sentry gun', 1, 4000, [12, 28, 60, 110, 190], 'It does not know anybody.', { use: [1, 0] }),
  gas: def('Gas corridor', 1, 9000, [14, 30, 62, 115, 200], 'Slows them down, one breath at a time.', { use: [1, 0], min: 1 }),
  zap: def('Live floor', 1, 25000, [22, 45, 85, 150, 250], 'Do not mop it.', { use: [2, 0], min: 1 }),
  decoy: def('False vault', 2, 15000, [10, 22, 45, 80, 140], 'They stop to open it. It is full of telephone books.', { min: 1 }),
  // utilities
  power: util('Generator', 2, 500, 'Runs everything else.', { gives: 'power', top: 4 }),
  air: util('Air plant', 2, 500, 'One breath for every room.', { gives: 'air', top: 4 }),
  beds: util('Quarters', 2, 500, 'Somewhere for the crew to sleep.', { gives: 'crew', top: 4 }),
  vault: util('Vault', 2, 800, 'What they come for. The better it is, the less they carry out.', { top: 4 }),
  stock: util('Stockroom', 2, 900, 'A full shelf draws less attention.', { top: 3 }),
  sick: util('Sick bay', 2, 900, 'Repairs cost half while it is open.', { top: 1 }),
};
const GIVES = { power: [6, 11, 17, 24], air: [9, 15, 22, 30], crew: [5, 9, 14, 20] };
export const CATS = { ops: 'Operations', def: 'Defenses', util: 'Utilities' }, WASH = [1500, 10000, 70000, 600000, 6000000], FEE = .15;
export const sideOf = (s) => (s.bureau ? 'law' : 'crime');
export const offered = (s, cat) => Object.keys(ROOMS).filter((k) => ROOMS[k].cat === cat && (!ROOMS[k].side || ROOMS[k].side === sideOf(s)));
const steps = (k) => (C.TRADE[k] || C.COMPOUND[k]).steps;

// ---- what is down there
export const find = (s, k) => s.bunk?.rooms.find((r) => r.k === k);
export const has = (s, k) => !s.bunk || !!find(s, k);
/** Standing and not broken. */
export const works = (s, k) => !s.bunk || !!(find(s, k) && !find(s, k).hurt);
export const levelOf = (s, r) => (ROOMS[r.k].key ? s.trade[ROOMS[r.k].key] : r.lv);
export const topOf = (k) => (ROOMS[k].key ? steps(ROOMS[k].key).length - 1 : ROOMS[k].top || ROOMS[k].x.length);
/** Which room something needs. */
export const roomFor = (id) => Object.keys(ROOMS).find((k) => ROOMS[k].holds?.includes(id));
/** Why something cannot happen for want of a room, or ''. */
export const noRoom = (s, k) => (has(s, k) ? '' : `Build a ${ROOMS[k].name.toLowerCase()} in the bunker first.`);
/** What a room does to whatever runs in it: broken halves it, levels raise it. */
export const lift = (s, id, k = roomFor(id), by = .08) => { if (!s.bunk || !k) return 1; const r = find(s, k); return !r || r.hurt ? .5 : 1 + by * (r.lv - 1); };
export function supply(s) {
  const out = { power: { got: 0, used: 0 }, air: { got: 0, used: 0 }, crew: { got: 0, used: 0 } };
  for (const r of s.bunk.rooms) { const R = ROOMS[r.k]; if (R.gives) out[R.gives].got += GIVES[R.gives][r.lv - 1] * (r.hurt ? .5 : 1) | 0; out.power.used += R.use?.[0] || 0; out.crew.used += R.use?.[1] || 0; if (R.cat !== 'util') out.air.used++; }
  return out;
}

// ---- digging
const W = (k) => (k === 'shaft' ? 1 : ROOMS[k].w), covers = (r, x, y) => r.y === y && x >= r.x && x < r.x + W(r.k);
export const cellAt = (s, x, y) => (s.bunk.shafts.some(([a, b]) => a === x && b === y) ? { k: 'shaft', x, y } : s.bunk.rooms.find((r) => covers(r, x, y)));
const inside = (s, x, y, w) => x >= 0 && x + w <= s.bunk.w && y >= 0 && y < depth(s);
const free = (s, x, y, w, but) => { for (let i = 0; i < w; i++) { const q = cellAt(s, x + i, y); if (q && q !== but) return false; } return true; };
const touches = (s, k, x, y, but) => { const l = cellAt(s, x - 1, y), r = cellAt(s, x + W(k), y); if ((l && l !== but) || (r && r !== but)) return true; return k === 'shaft' && [y - 1, y + 1].some((v) => cellAt(s, x, v)?.k === 'shaft'); };
/** Can it stand here? */
export const fits = (s, k, x, y, but) => inside(s, x, y, W(k)) && free(s, x, y, W(k), but) && touches(s, k, x, y, but) && (k === 'shaft' || layerOf(y) >= (ROOMS[k].min || 0));
export const spots = (s, k, but) => { const out = []; for (let y = 0; y < depth(s); y++) for (let x = 0; x < s.bunk.w; x++) if (fits(s, k, x, y, but)) out.push([x, y]); return out; };
/** The price of a hole: the rock, and what goes in it. A room that is an upgrade comes with its first step. */
export const digCost = (s, k, y) => W(k) * CELL[layerOf(y)] + (k === 'shaft' ? 0 : ROOMS[k].cost + (ROOMS[k].key && k !== 'lab' && !s.trade[ROOMS[k].key] ? steps(ROOMS[k].key)[1].cost : 0));
const money = (s) => (s.bureau ? r2(s.bureau.budget + s.clean) : s.clean);
/** The bureau's budget pays first, for an agent. */
function pay(s, c, why) { if (money(s) < c) need(s, c); let left = c; if (s.bureau) { const x = Math.min(left, s.bureau.budget); s.bureau.budget = r2(s.bureau.budget - x); left = r2(left - x); } s.clean = r2(s.clean - left); note(s, why, -c, s.bureau ? 'bill' : 'crime'); }
export const purse = money;
/** Why a room cannot be built at all, or ''. */
export function noBuild(s, k) {
  if (k === 'shaft') return spots(s, k).length ? '' : 'No room for another ladder.'; const R = ROOMS[k]; if (find(s, k)) return 'You have one.'; if ((R.min || 0) >= (s.saga?.ch || 1)) return `Needs ${ROCK[R.min][0].toLowerCase()}, in chapter ${['one', 'two', 'three'][R.min]}.`;
  const u = supply(s), [p, c] = R.use || [0, 0]; if (u.power.used + p > u.power.got && p) return 'Not enough power. Raise the generator.'; if (R.cat !== 'util' && u.air.used >= u.air.got) return 'Not enough air. Raise the air plant.'; if (c && u.crew.used + c > u.crew.got) return 'Not enough crew. Raise the quarters.';
  return spots(s, k).length ? '' : 'No space for it. Dig a ladder, or widen.';
}
function put(s, k, x, y) { if (k === 'shaft') { s.bunk.shafts.push([x, y]); return; } const key = ROOMS[k].key; if (key && k !== 'lab' && !s.trade[key]) s.trade[key] = 1; const r = { id: s.bunk.next++, k, x, y, lv: 1, hurt: false }; s.bunk.rooms.push(r); return r; }
export function build(s, k, x, y) {
  away(s); if (k !== 'shaft' && (!ROOMS[k] || (ROOMS[k].side && ROOMS[k].side !== sideOf(s)))) fail('No such room.'); const no = noBuild(s, k); if (no) fail(no); if (!fits(s, k, x, y)) fail('It has to join on to something.');
  pay(s, digCost(s, k, y), k === 'shaft' ? 'Dug a ladder down.' : `Built: ${ROOMS[k].name.toLowerCase()}.`); return put(s, k, x, y);
}
/** Everything still reachable from the hatch? */
function joined(s) { const seen = new Set(), q = [[SHAFT, 0]]; while (q.length) { const [x, y] = q.pop(), key = x + ',' + y; if (seen.has(key)) continue; const c = cellAt(s, x, y); if (!c) continue; seen.add(key); q.push([x - 1, y], [x + 1, y]); if (c.k === 'shaft') for (const v of [y - 1, y + 1]) if (cellAt(s, x, v)?.k === 'shaft') q.push([x, v]); } return s.bunk.rooms.every((r) => seen.has(r.x + ',' + r.y)) && s.bunk.shafts.every(([x, y]) => seen.has(x + ',' + y)); }
const get = (s, id) => s.bunk.rooms.find((r) => r.id === +id) || fail('No such room.');
/** What still uses a room, or ''. */
export function inUse(s, r) {
  const R = ROOMS[r.k]; if (r.k === 'lab' && (s.ops.drug || s.trade.size)) return 'Product is made here. Close that down first.'; if (r.k === 'arms' && s.ops.gun) return 'Guns are kept here. Close that down first.'; if (r.k === 'plan' && s.heist) return 'There is a job on the table.';
  if (R.key && R.cat === 'ops' && s.trade[R.key]) return 'It is running.'; if (R.holds?.some((k) => s.rackets[k] || s.bureau?.units[k])) return 'Something is running in it.';
  if (r.k === 'vault') return 'Everything else is built around it.'; if (R.gives) return 'The others cannot do without it.'; return '';
}
export const worth = (s, r) => Math.round((W(r.k) * CELL[layerOf(r.y)] + ROOMS[r.k].cost) * .4);
export function remove(s, id) {
  away(s); if (s.raid) fail('Not now.'); const r = get(s, id), no = inUse(s, r); if (no) fail(no); const all = s.bunk.rooms; s.bunk.rooms = all.filter((q) => q !== r); if (!joined(s)) { s.bunk.rooms = all; fail('Other rooms are reached through it.'); }
  if (ROOMS[r.k].key) s.trade[ROOMS[r.k].key] = 0; const x = worth(s, r); s.clean = r2(s.clean + x); note(s, `Filled in the ${ROOMS[r.k].name.toLowerCase()}.`, x, 'crime');
}
export const moveCost = (s, r, y) => Math.round(W(r.k) * CELL[layerOf(y)] * .5);
export function move(s, id, x, y) {
  away(s); if (s.raid) fail('Not now.'); const r = get(s, id), was = [r.x, r.y]; if (!fits(s, r.k, x, y, r)) fail('It has to join on to something.'); const c = moveCost(s, r, y); if (money(s) < c) need(s, c); [r.x, r.y] = [x, y]; if (!joined(s)) { [r.x, r.y] = was; fail('Something would be cut off.'); } pay(s, c, `Moved the ${ROOMS[r.k].name.toLowerCase()}.`);
}
/** The next level of a room without an upgrade of its own. Costs climb with the level. */
export const upCost = (s, r) => { const R = ROOMS[r.k]; if (R.key) return steps(R.key)[s.trade[R.key] + 1]?.cost || 0; return r.lv >= topOf(r.k) ? 0 : Math.round((R.cost + 400) * [0, 2.2, 7, 24, 80][r.lv] / 100) * 100; };
export function raise(s, id) { away(s); const r = get(s, id), R = ROOMS[r.k], c = upCost(s, r); if (r.hurt) fail('Mend it first.'); if (!c) fail('There is nothing better.'); if (r.k === 'lab' && !s.ops.drug) fail('Nothing is made here yet.'); pay(s, c, `${R.name}: ${R.key ? steps(R.key)[s.trade[R.key] + 1].name.toLowerCase() : `level ${r.lv + 1}`}.`); if (R.key) s.trade[R.key]++; else r.lv++; }
export const mendCost = (s, r) => Math.round((W(r.k) * CELL[layerOf(r.y)] + (ROOMS[r.k].cost || 1000) * r.lv) * .3 * (works(s, 'sick') && find(s, 'sick') ? .5 : 1));
export function mend(s, id) { away(s); const r = get(s, id); if (!r.hurt) fail('Nothing is broken.'); pay(s, mendCost(s, r), `Mended the ${ROOMS[r.k].name.toLowerCase()}.`); r.hurt = false; }
export const wideCost = (s) => (s.bunk.w >= MAXW ? 0 : s.bunk.w < 16 ? 6000 : 80000);
export function widen(s) { away(s); const c = wideCost(s); if (!c) fail('Any wider and you are under the police station.'); pay(s, c, 'Dug the bunker wider.'); s.bunk.w += 4; }

// ---- opening it, and lives that were running before there was one
/** Puts a room in the first place it fits, digging whatever ladder and width that takes. */
function place(s, k) {
  for (let n = 0; n < 40; n++) {
    const at = spots(s, k).sort((a, b) => a[1] - b[1] || Math.abs(a[0] - SHAFT) - Math.abs(b[0] - SHAFT))[0]; if (at) return put(s, k, ...at);
    const low = Math.max(...s.bunk.shafts.filter(([x]) => x === SHAFT).map(([, y]) => y)); if (low + 1 < depth(s) && !cellAt(s, SHAFT, low + 1)) s.bunk.shafts.push([SHAFT, low + 1]); else if (s.bunk.w < MAXW) s.bunk.w += 4; else return null;
  }
}
const feed = (s) => { for (const [k, r] of [['power', 'power'], ['air', 'air'], ['crew', 'beds']]) { const q = find(s, r); while (q && supply(s)[k].used > supply(s)[k].got && q.lv < 4) q.lv++; } };
/** What this life already runs needs rooms, whoever set it up. */
export function wanted(s) {
  const out = []; for (const [k, r] of [['wall', 'gate'], ['guard', 'guard'], ['eyes', 'cams']]) if (s.trade[k]) out.push(r);
  if (s.bureau) { for (const u of Object.keys(s.bureau.units || {})) out.push(roomFor(u)); return [...new Set(out)]; }
  if (s.ops.drug || s.trade.size) out.push('lab'); for (const [k, r] of [['grade', 'still'], ['auto', 'pack'], ['run', 'disp']]) if (s.trade[k]) out.push(r); if (s.ops.gun) out.push('arms'); if (s.heist) out.push('plan'); for (const k of Object.keys(s.rackets)) out.push(roomFor(k)); return [...new Set(out)];
}
/** Opens the bunker, and keeps it in step with the life above. Safe to call at any time. */
export function settle(s) {
  if (!s.saga) return; s.city ||= newCity(s.saga.ch);
  if (!s.bunk) { s.bunk = { w: 12, shafts: [[SHAFT, 0], [SHAFT, 1]], rooms: [], next: 1, seen: 0, held: 0 }; for (const [k, x, y] of [['power', 3, 0], ['beds', 6, 0], ['air', 3, 1], ['vault', 6, 1]]) put(s, k, x, y); }
  const side = sideOf(s), all = s.bunk.rooms, keep = all.filter((r) => !ROOMS[r.k].side || ROOMS[r.k].side === side); if (keep.length < all.length) { const was = s.bunk.rooms; s.bunk.rooms = keep; if (!joined(s)) { s.bunk.rooms = was; repack(s, side); } }
  for (const k of wanted(s)) if (!find(s, k)) place(s, k); feed(s);
}
/** Clears the other side's rooms, and closes up what was reached through them. */
function repack(s, side) { const list = s.bunk.rooms.filter((r) => !ROOMS[r.k].side || ROOMS[r.k].side === side); s.bunk.rooms = []; s.bunk.shafts = [[SHAFT, 0], [SHAFT, 1]]; for (const r of list) { const q = place(s, r.k); if (q) Object.assign(q, { lv: r.lv, hurt: r.hurt }); } }

// ---- Mondays
export const washes = (s) => { const r = find(s, 'count'); return r && !r.hurt ? WASH[r.lv - 1] : 0; };
export function bunkMonday(s) {
  if (!s.bunk || s.bureau) return; const x = Math.min(washes(s), Math.floor(dirtyTotal(s))); if (x < 1) return; let left = x; for (const k of ['loose', 'gun', 'drug']) { const y = Math.min(left, s.dirty[k]); s.dirty[k] = r2(s.dirty[k] - y); left = r2(left - y); } const out = r2(x * (1 - FEE)); s.clean = r2(s.clean + out); note(s, `The counting room washed ${usd(x)}.`, out, 'good');
}

// ---- raids: they come down the hatch and walk to the vault, through whatever you put in the way
/** Every cell from the hatch to the vault, the shortest way: [x, y, what is there]. */
export function route(s) {
  const v = find(s, 'vault'), from = new Map([[SHAFT + ',0', null]]), q = [[SHAFT, 0]]; let end = null;
  while (q.length) { const [x, y] = q.shift(), c = cellAt(s, x, y); if (c === v) { end = [x, y]; break; } const go = [[x - 1, y], [x + 1, y]]; if (c.k === 'shaft') go.push([x, y + 1], [x, y - 1]); for (const [a, b] of go) { const n = cellAt(s, a, b); if (!n || from.has(a + ',' + b) || (b !== y && n.k !== 'shaft')) continue; from.set(a + ',' + b, [x, y]); q.push([a, b]); } }
  const out = []; for (let p = end; p; p = from.get(p[0] + ',' + p[1])) out.unshift([...p, cellAt(s, ...p)]); return out;
}
/** Strength of one defence. On the way to the vault it counts in full. */
export const force = (s, r) => { const R = ROOMS[r.k]; return R.cat !== 'def' || r.hurt || r.k === 'cams' ? 0 : R.key ? steps(R.key)[s.trade[R.key]].x : R.x[r.lv - 1]; };
export const OFF = .35;
export function guardUp(s, mod = 1) { const on = new Set(route(s).map((c) => c[2])); return Math.round(s.bunk.rooms.reduce((t, r) => t + force(s, r) * (on.has(r) ? 1 : OFF) * (r.k === 'guard' ? mod : 1), 0)); }
/** A raid you can watch. Times in seconds, places in steps along the route. */
export function startRaid(s, str) {
  const path = route(s), n = Math.min(12, 3 + Math.floor(str / 22)), hp = str * 10 / n, on = new Map(); path.forEach(([, , r], i) => { if (r.id && !on.has(r)) on.set(r, i); });
  const guns = s.bunk.rooms.filter((r) => force(s, r) > 0).map((r) => ({ r, k: r.k, x: force(s, r), at: on.get(r) ?? null, len: on.has(r) ? path.filter((c) => c[2] === r).length : 0 }));
  return { path, t: 0, str, guns, foes: Array.from({ length: n }, (_, i) => ({ at: -1 - i * .9, hp, max: hp, held: 0, seen: [] })), dead: 0, through: 0, tap: str * 10 / 32, over: false };
}
const SPEED = .85;
export function stepRaid(g, dt) {
  if (g.over) return g; g.t += dt; const end = g.path.length - 1;
  for (const f of g.foes) {
    if (f.gone) continue; let v = SPEED;
    for (const q of g.guns) {
      const on = q.at !== null && f.at >= q.at - .5 && f.at < q.at + q.len; if (q.at === null) { if (f.at > 0 && !f.held) f.hp -= q.x * OFF * 2.2 * SPEED / end * dt; continue; }
      if (q.k === 'gate') { if (on && !f.seen.includes('gate')) { f.seen.push('gate'); f.held = Math.min(4, 6 * q.x / (q.x + g.str)); } } else if (q.k === 'decoy') { if (on && !f.seen.includes('decoy')) { f.seen.push('decoy'); f.held = 1.2 + 2.4 * q.x / (q.x + g.str); f.hp -= q.x * .5; } }
      else if (q.k === 'gas') { if (on) { v *= .55; f.hp -= q.x * 1.1 * dt; } } else if (q.k === 'zap') { if (on && !f.seen.includes('zap')) { f.seen.push('zap'); f.hp -= q.x * 1.3; } }
      else { const near = f.at > -0.5 && Math.abs(f.at - q.at - q.len / 2) < 3; if (near) f.hp -= q.x * .4 * dt; }
    }
    if (f.held > 0) f.held -= dt; else f.at += v * dt;
    if (f.hp <= 0) { f.gone = 'down'; g.dead++; } else if (f.at >= end) { f.gone = 'in'; g.through++; }
  }
  if (g.foes.every((f) => f.gone)) { g.over = true; g.score = r2(1 - g.through / g.foes.length); } return g;
}
/** One tap on one of them. */
export function hit(g, i) { const f = g.foes[i]; if (!f || f.gone || f.at < -.6) return false; f.hp -= g.tap; if (f.hp <= 0) { f.gone = 'down'; g.dead++; } return true; }
/** The odds without watching: the same fight, with nobody tapping. */
export function alone(s, str) { const g = startRaid(s, str); for (let i = 0; i < 2400 && !g.over; i++) stepRaid(g, .05); return g.score ?? 0; }
/** They got in: rooms on their way are wrecked, and a good vault keeps part of what they came for. Returns the names. */
export function wreck(s, n) { const list = [...new Set(route(s).map((c) => c[2]))].filter((r) => r.id && !r.hurt && !['vault', 'power', 'air', 'beds'].includes(r.k)), out = []; while (n-- > 0 && list.length) { const [r] = list.splice(Math.floor(rand(s) * list.length), 1); r.hurt = true; out.push(ROOMS[r.k].name); } return out; }
/** How much more fits on the shelves before the police notice. */
export const stockUp = (s) => { const r = s.bunk && find(s, 'stock'); return r && !r.hurt ? 1 + .25 * r.lv : 1; };
export const kept = (s) => (s.bunk ? .1 + .2 * (find(s, 'vault')?.lv || 0) : 0);
/** What an agent's bunker is worth breaking into. */
export const lawRaid = { from: 1, base: .05, each: .02, str: [0, 14, 26, 45, 75, 110, 150, 190, 230, 280] };
