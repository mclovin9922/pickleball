// The bunker under the headquarters: a grid of cells you dig, one layer of rock for every chapter. Crime and the bureau both live down here.
// What a room is good for stays where it always was (s.trade, s.rackets, s.bureau.units). A room is the place it has to happen. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, usd, dirtyTotal } from './life.js';
import { newCity } from './city.js';
import { mod } from './self.js';

/** The rock, from the top. Every chapter opens the next, three floors deep. */
export const ROCK = [['Heavy clay', '#7a5236'], ['Dark stone', '#4d4a4c'], ['Wet limestone', '#8a8468'], ['Red granite', '#74463c'], ['Black basalt', '#2f3036'], ['The old rock', '#3b2f4a']];
export const FLOORS = 4, MINW = 18, MAXW = 34, SHAFT = 5;
const CELL = [100, 700, 5000, 40000, 400000, 4000000];
export const layerOf = (y) => Math.min(5, Math.floor(y / FLOORS));
export const depth = (s) => FLOORS * (s.saga?.ch || 1);

/** A room you can have any number of. day: what it makes a day, or for an agent, what it seizes a week. */
const many = (name, cost, day, min, use, line, side, slot = 'drug') => ({ cat: 'ops', name, w: 2, cost, use, line, side, min, day, slot, many: 1.35, top: 4, more: 'about half as much again' });
const trap = (name, cost, min, x, how, line, o) => ({ cat: 'def', name, w: 1, cost, min, x: [1, 1.7, 2.8, 4.4, 7].map((k) => Math.round(x * k)), how, line, trap: 1, many: 1.45, use: [1, 0], ...o });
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
  count: ops('Counting room', 2, 4000, [1, 1], 'Washes dirty cash every Monday, for 15%.', { side: 'crime', top: 5, many: 1.6 }),
  // operations, for an agent
  ready: ops('Ready room', 3, 1500, [1, 1], 'Street team, narcotics and organised crime.', { side: 'law', top: 3, more: '8% more from its units', holds: ['street', 'narc', 'crime'] }),
  bench: ops('Crime lab', 2, 2500, [2, 1], 'A lab, and somebody who enjoys it.', { side: 'law', top: 3, more: '8% more from its units', holds: ['lab'] }),
  kennel: ops('Kennels', 2, 5000, [0, 1], 'Dogs, and the port teams that walk them.', { side: 'law', top: 3, more: '8% more from its units', holds: ['dogs', 'ports'] }),
  records: ops('Records room', 2, 12000, [1, 1], 'Fraud and treasury. Mostly paper.', { side: 'law', top: 3, more: '8% more from its units', holds: ['fraud', 'treasury'] }),
  server: ops('Server room', 2, 90000, [3, 1], 'For the people who arrest computers.', { side: 'law', top: 3, min: 1, more: '8% more from its units', holds: ['cyber'] }),
  cells: ops('Holding cells', 2, 3000, [0, 1], 'Quiet rooms help people remember.', { side: 'law', top: 3, more: 'cases are worth 5% more' }),
  // rooms that run themselves. As many as you like, and each one costs more than the last
  grow: many('Grow room', 900, 45, 0, [2, 1], 'Weed, under lamps, with a radio on. The plants like jazz.', 'crime'),
  press: many('Pill press', 2500, 110, 0, [2, 1], 'It makes four hundred smiley faces an hour. None of them mean it.', 'crime'),
  cutting: many('Cutting room', 1e4, 450, 1, [2, 2], 'Everybody works in their underwear. It is policy.', 'crime'),
  cook: many('Cookhouse', 57e3, 2600, 2, [3, 2], 'Do not touch the walls. Do not lick anything.', 'crime'),
  forge: many('Gun works', 7e5, 3e4, 3, [4, 2], 'No numbers, no names, no returns.', 'crime', 'gun'),
  design: many('Design lab', 9e6, 4e5, 4, [5, 3], 'Drugs that are not illegal yet, because nobody has heard of them.', 'crime'),
  empire: many('The long room', 2e8, 9e6, 5, [6, 4], 'What is made here has no name. Governments ask for it by a hum.', 'crime'),
  desk: many('Case room', 1200, 420, 0, [1, 1], 'A detective, a corkboard and too much string. Works a small case by itself.', 'law'),
  ears: many('Listening room', 1e4, 3600, 1, [2, 1], 'They have heard some things about soup.', 'law'),
  sting: many('Sting office', 57e3, 2e4, 2, [2, 2], 'A shop that sells nothing, to people who should not be buying it.', 'law'),
  cold: many('Cold case room', 7e5, 2.4e5, 3, [2, 3], 'Nobody retires here. They just get quieter.', 'law'),
  site: many('Room without a number', 9e6, 3e6, 4, [4, 3], 'It is not on the plans. Neither are you.', 'law'),
  world: many('Foreign desk', 2e8, 7e7, 5, [5, 4], 'Eleven clocks, all of them wrong on purpose.', 'law'),
  // defences
  gate: def('Blast door', 1, 0, null, 'Shuts the way until they break it down.', { key: 'wall', trap: 1, many: 1.45, how: 'door' }),
  gun: trap('Sentry gun', 1500, 0, 14, 'line', 'Shoots along its floor as far as it can see. It does not know anybody.'),
  pit: trap('Trapdoor', 900, 0, 9, 'drop', 'Drops them to the floor below, one at a time.', { use: [0, 0] }),
  wire: trap('Tripwire', 500, 0, 8, 'trip', 'Everybody falls over it once. Nobody learns.', { use: [0, 0] }),
  guard: def('Guard post', 2, 0, null, 'People who are paid to stand there, and then not to.', { key: 'guard', use: [0, 2], many: 1.45, how: 'near', reach: 3 }),
  dogs: def('Dog run', 2, 1200, [10, 17, 28, 44, 70], 'They have not been told it is a job.', { use: [0, 1], many: 1.45, how: 'near', reach: 6 }),
  cams: def('Camera room', 2, 0, null, 'Fewer raids, and fewer busts.', { key: 'eyes', use: [1, 1] }),
  gas: trap('Gas pipes', 6000, 1, 24, 'cloud', 'Fills the tunnel two spaces each way. Twice as bad if they are standing still.'),
  zap: trap('Live floor', 9000, 1, 26, 'floor', 'Hits everybody standing on it at once. Then it needs three seconds.', { use: [2, 0], every: 3, hit: 2.4 }),
  decoy: def('False vault', 2, 9000, [10, 22, 45, 80, 140], 'Half of them go there first. It is full of telephone books.', { min: 1, use: [0, 0] }),
  flame: trap('Flame jets', 5e4, 2, 46, 'burst', 'Everybody within two spaces, every four seconds.', { use: [2, 0], every: 4, hit: 1.9, reach: 2 }),
  ice: trap('Cold room', 4e4, 2, 30, 'cloud', 'They slow to a crawl. Nobody dies of it. They wish they would.', { slow: .3, weak: .4 }),
  crush: trap('Falling ceiling', 6e5, 3, 90, 'floor', 'A very large flat thing. Slow to lift back up.', { use: [3, 0], every: 7, hit: 5 }),
  flood: trap('Flood gate', 5e5, 3, 60, 'push', 'Washes everybody near it five spaces back.', { use: [3, 0], every: 8, hit: .9, reach: 2 }),
  beam: trap('Light grid', 8e6, 4, 170, 'line', 'Hits everybody in sight at once, as far as the tunnel is straight.', { use: [4, 0], all: 1 }),
  wrong: trap('The wrong door', 1.5e8, 5, 320, 'send', 'It leads back to the ladder. Nobody has explained why.', { use: [5, 0] }),
  // utilities
  power: util('Generator', 2, 500, 'Runs everything else.', { gives: 'power', top: 6, many: 1.6 }),
  air: util('Air plant', 2, 500, 'One breath for every room.', { gives: 'air', top: 6, many: 1.6 }),
  beds: util('Quarters', 2, 500, 'Somewhere for the crew to sleep.', { gives: 'crew', top: 6, many: 1.6 }),
  vault: util('Vault', 2, 800, 'What they come for. The better it is, the less they carry out.', { top: 4 }),
  stock: util('Stockroom', 2, 900, 'A full shelf draws less attention.', { top: 3 }),
  exit: util('Back way out', 1, 2500, 'If they get in, you lose half as much. Burglars know about it too.', { top: 1, edge: 1 }),
  sick: util('Sick bay', 2, 900, 'Repairs cost half while it is open.', { top: 1 }),
};
const GIVES = { power: [8, 14, 22, 32, 46, 64], air: [9, 15, 22, 30, 42, 58], crew: [6, 11, 17, 25, 36, 50] };
export const CATS = { ops: 'Operations', def: 'Defenses', util: 'Utilities' }, WASH = [1500, 10000, 70000, 600000, 6000000], FEE = .15;
export const sideOf = (s) => (s.bureau ? 'law' : 'crime');
export const offered = (s, cat) => Object.keys(ROOMS).filter((k) => ROOMS[k].cat === cat && (!ROOMS[k].side || ROOMS[k].side === sideOf(s)));
const steps = (k) => (C.TRADE[k] || C.COMPOUND[k]).steps;

// ---- what is down there
export const find = (s, k) => s.bunk?.rooms.find((r) => r.k === k);
export const all = (s, k) => s.bunk?.rooms.filter((r) => r.k === k) || [];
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
export const lift = (s, id, k = roomFor(id), by = .08) => { if (!s.bunk || !k) return 1; const r = find(s, k); return !r || r.hurt ? .5 : (1 + by * (r.lv - 1)) * (near(s, r) ? 1 + PAL : 1); };
export function supply(s) {
  const out = { power: { got: 0, used: 0 }, air: { got: 0, used: 0 }, crew: { got: 0, used: 0 } };
  for (const r of s.bunk.rooms) { const R = ROOMS[r.k]; if (R.gives) out[R.gives].got += GIVES[R.gives][r.lv - 1] * (r.hurt ? .5 : 1) | 0; out.power.used += R.use?.[0] || 0; out.crew.used += R.use?.[1] || 0; if (R.cat !== 'util' && !R.trap) out.air.used++; }
  return out;
}

// ---- digging
const W = (k) => (k === 'shaft' || k === 'hall' ? 1 : ROOMS[k].w), covers = (r, x, y) => r.y === y && x >= r.x && x < r.x + W(r.k);
const at = (list, x, y) => list.some(([a, b]) => a === x && b === y);
/** What fills a space: a ladder, a tunnel, a room, or nothing but rock. */
export const cellAt = (s, x, y) => (at(s.bunk.shafts, x, y) ? { k: 'shaft', x, y } : s.bunk.rooms.find((r) => covers(r, x, y)) || (at(s.bunk.halls, x, y) ? { k: 'hall', x, y } : undefined));
/** Is the way between this space and the one to its right bricked up? */
export const bricked = (s, x, y) => at(s.bunk.bricks, x, y);
const inside = (s, x, y, w = 1) => x >= 0 && x + w <= s.bunk.w && y >= 0 && y < depth(s), open = (c) => c && (c.k === 'shaft' || c.k === 'hall');
const free = (s, x, y, w, but) => { for (let i = 0; i < w; i++) { const q = cellAt(s, x + i, y); if (q && q !== but && q.k !== 'hall') return false; } return true; };
const touches = (s, k, x, y, but) => { const w = W(k), l = !bricked(s, x - 1, y) && cellAt(s, x - 1, y), r = !bricked(s, x + w - 1, y) && cellAt(s, x + w, y); if ((l && l !== but) || (r && r !== but)) return true; for (let i = 0; i < w; i++) if (at(s.bunk.halls, x + i, y)) return true; return k === 'shaft' && [y - 1, y + 1].some((v) => open(cellAt(s, x, v))); };
/** Can it stand here? Rooms may take the place of a tunnel. */
export const fits = (s, k, x, y, but) => inside(s, x, y, W(k)) && free(s, x, y, W(k), but) && touches(s, k, x, y, but) && (k === 'shaft' || k === 'hall' || ((ROOMS[k].cat === 'def' || ROOMS[k].many || layerOf(y) >= (ROOMS[k].min || 0)) && (!ROOMS[k].edge || x === 0 || x === s.bunk.w - 1)));
export const spots = (s, k, but) => { const out = []; for (let y = 0; y < depth(s); y++) for (let x = 0; x < s.bunk.w; x++) if (fits(s, k, x, y, but)) out.push([x, y]); return out; };
const spent = (key, lv) => steps(key).slice(1, lv + 1).reduce((n, q) => n + q.cost, 0);
/** What goes in the hole. The more of them you have, the more the next one costs. */
export const roomCost = (s, k) => { const R = ROOMS[k], n = all(s, k).length, x = (R.many || 1) ** n; return Math.round((R.key && R.cat === 'def' ? (n ? spent(R.key, s.trade[R.key]) * .5 : s.trade[R.key] ? 0 : steps(R.key)[1].cost) : R.cost + (R.key && k !== 'lab' && !s.trade[R.key] ? steps(R.key)[1].cost : 0)) * x / 50) * 50; };
export const tunnelCost = (y) => CELL[layerOf(y)] * .4;
/** The price of a hole: the rock, and what goes in it. A room that is an upgrade comes with its first step. */
export const digCost = (s, k, y) => (k === 'hall' ? tunnelCost(y) : W(k) * CELL[layerOf(y)] + (k === 'shaft' ? 0 : roomCost(s, k)));
const money = (s) => (s.bureau ? r2(s.bureau.budget + s.clean) : s.clean);
/** The bureau's budget pays first, for an agent. */
function pay(s, c, why) { if (money(s) < c) need(s, c); let left = c; if (s.bureau) { const x = Math.min(left, s.bureau.budget); s.bureau.budget = r2(s.bureau.budget - x); left = r2(left - x); } s.clean = r2(s.clean - left); note(s, why, -c, s.bureau ? 'bill' : 'crime'); }
export const purse = money;
/** Why a room cannot be built at all, or ''. */
export function noBuild(s, k) {
  if (k === 'shaft') return spots(s, k).length ? '' : 'No room for another ladder.'; const R = ROOMS[k]; if (find(s, k) && !R.many) return 'You have one.'; if ((R.min || 0) >= (s.saga?.ch || 1)) return `Needs ${ROCK[R.min][0].toLowerCase()}, further down.`; if (R.day && R.side === 'crime' && !s.ops[R.slot]) return R.slot === 'gun' ? 'Start dealing guns first.' : 'Start something in the product room first.';
  const u = supply(s), [p, c] = R.use || [0, 0]; if (u.power.used + p > u.power.got && p) return 'Not enough power. Raise a generator, or add one.'; if (R.cat !== 'util' && !R.trap && u.air.used >= u.air.got) return 'Not enough air. Raise an air plant, or add one.'; if (c && u.crew.used + c > u.crew.got) return 'Not enough crew. Raise the quarters, or add some.';
  return spots(s, k).length ? '' : R.edge ? 'It has to stand at the very edge. Dig a tunnel there.' : 'No space for it. Dig a tunnel or a ladder.';
}
function put(s, k, x, y) { if (k === 'shaft') { s.bunk.halls = s.bunk.halls.filter(([a, b]) => a !== x || b !== y); if (!at(s.bunk.shafts, x, y)) s.bunk.shafts.push([x, y]); return; } const key = ROOMS[k].key; if (key && k !== 'lab' && !s.trade[key]) s.trade[key] = 1; const w = W(k); s.bunk.halls = s.bunk.halls.filter(([a, b]) => b !== y || a < x || a >= x + w); s.bunk.bricks = s.bunk.bricks.filter(([a, b]) => b !== y || a < x || a >= x + w - 1); const r = { id: s.bunk.next++, k, x, y, lv: 1, hurt: false }; s.bunk.rooms.push(r); return r; }
export function build(s, k, x, y) {
  away(s); if (k !== 'shaft' && (!ROOMS[k] || (ROOMS[k].side && ROOMS[k].side !== sideOf(s)))) fail('No such room.'); const no = noBuild(s, k); if (no) fail(no); if (!fits(s, k, x, y)) fail('It has to join on to something.');
  pay(s, digCost(s, k, y), k === 'shaft' ? 'Dug a ladder down.' : `Built: ${ROOMS[k].name.toLowerCase()}.`); return put(s, k, x, y);
}
/** Where you can go from a space. Along the floor unless it is bricked up, and up or down from one ladder to the next. */
export function ways(s, x, y) { const c = cellAt(s, x, y), out = []; if (!c) return out; if (!bricked(s, x - 1, y) && cellAt(s, x - 1, y)) out.push([x - 1, y]); if (!bricked(s, x, y) && cellAt(s, x + 1, y)) out.push([x + 1, y]); if (c.k === 'shaft') for (const v of [y - 1, y + 1]) if (at(s.bunk.shafts, x, v)) out.push([x, v]); return out; }
const reached = (s) => { const seen = new Set(), q = [[SHAFT, 0]]; while (q.length) { const [x, y] = q.pop(), key = x + ',' + y; if (seen.has(key)) continue; seen.add(key); q.push(...ways(s, x, y)); } return seen; };
/** Everything still reachable from the hatch? */
function joined(s) { const seen = reached(s); return s.bunk.rooms.every((r) => seen.has(r.x + ',' + r.y)) && [...s.bunk.shafts, ...s.bunk.halls].every(([x, y]) => seen.has(x + ',' + y)); }
/** A wall with nothing on one side of it is just rock again. */
const prune = (s) => { s.bunk.bricks = s.bunk.bricks.filter(([x, y]) => cellAt(s, x, y) && cellAt(s, x + 1, y)); };
/** Leaves a tunnel where a room stood. */
const leaveHall = (s, x, y, w) => { for (let i = 0; i < w; i++) if (!cellAt(s, x + i, y)) s.bunk.halls.push([x + i, y]); };

// ---- tunnels, ladders and bricks: how you decide which way they have to walk
/** The rock between a space and the nearest thing already dug on its floor, nearest first, or null. */
export function stretch(s, x, y) { if (!inside(s, x, y) || cellAt(s, x, y)) return null; let best = null; for (const d of [-1, 1]) { const out = [[x, y]]; let a = x + d; while (inside(s, a, y) && !cellAt(s, a, y)) { out.unshift([a, y]); a += d; } if (inside(s, a, y) && (!best || out.length < best.length)) best = out; } return best; }
/** Some of the digging has been done for you already. */
export const tunnelPrice = (s, n, y) => Math.max(0, n - (s.bunk.gift || 0)) * tunnelCost(y);
export const tunnelSpots = (s) => { const out = []; for (let y = 0; y < depth(s); y++) for (let x = 0; x < s.bunk.w; x++) if (stretch(s, x, y)) out.push([x, y]); return out; };
export function tunnel(s, x, y) { away(s); const list = stretch(s, x, y) || fail('A tunnel has to start from something on the same floor.'), c = tunnelPrice(s, list.length, y); s.bunk.gift = Math.max(0, (s.bunk.gift || 0) - list.length); pay(s, c, `Dug ${list.length > 1 ? `${list.length} spaces of tunnel` : 'a bit of tunnel'}.`); s.bunk.halls.push(...list); return list.length; }
/** A ladder goes in rock or in a tunnel, next to anything, or above or below another ladder or a tunnel. */
export const ladderSpots = (s) => spots(s, 'shaft').filter(([x, y]) => !(x === SHAFT && y === 0));
export function ladder(s, x, y) { away(s); if (!fits(s, 'shaft', x, y)) fail('It has to join on to something.'); const side = [x - 1, x + 1].some((a) => cellAt(s, a, y)) || at(s.bunk.halls, x, y), up = [y - 1, y + 1].filter((v) => at(s.bunk.halls, x, v)), link = [y - 1, y + 1].some((v) => at(s.bunk.shafts, x, v)); const more = !side && !link ? up.slice(0, 1) : []; pay(s, digCost(s, 'shaft', y) + more.reduce((n, v) => n + digCost(s, 'shaft', v), 0), 'Dug a ladder.'); put(s, 'shaft', x, y); for (const v of more) put(s, 'shaft', x, v); }
/** Doorways that can be bricked up without cutting anything off, and those that already are. */
export function brickSpots(s) { const out = []; for (let y = 0; y < depth(s); y++) for (let x = 0; x < s.bunk.w - 1; x++) { const a = cellAt(s, x, y), b = cellAt(s, x + 1, y); if (!a || !b || a === b || (a.id && a.id === b.id)) continue; if (bricked(s, x, y)) out.push([x, y, 1]); else { s.bunk.bricks.push([x, y]); if (joined(s)) out.push([x, y, 0]); s.bunk.bricks.pop(); } } return out; }
export const brickCost = (y) => CELL[layerOf(y)] * .5;
export function brick(s, x, y) { away(s); if (bricked(s, x, y)) { s.bunk.bricks = s.bunk.bricks.filter(([a, b]) => a !== x || b !== y); return false; } if (!brickSpots(s).some(([a, b, on]) => a === x && b === y && !on)) fail('Something would be cut off.'); pay(s, brickCost(y), 'Bricked up a doorway.'); s.bunk.bricks.push([x, y]); return true; }
/** Tunnels and ladders that can go without cutting anything off. */
export function fillSpots(s) { const try1 = (k) => { const list = s.bunk[k], out = []; for (const c of list) { if (k === 'shafts' && c[0] === SHAFT && !c[1]) continue; s.bunk[k] = list.filter((q) => q !== c); if (joined(s)) out.push(c); } s.bunk[k] = list; return out; }; return [...try1('halls'), ...try1('shafts')]; }
export function fillIn(s, x, y) { away(s); if (!fillSpots(s).some(([a, b]) => a === x && b === y)) fail('Something would be cut off.'); for (const k of ['halls', 'shafts']) s.bunk[k] = s.bunk[k].filter(([a, b]) => a !== x || b !== y); prune(s); }

const get = (s, id) => s.bunk.rooms.find((r) => r.id === +id) || fail('No such room.');
/** What still uses a room, or ''. */
export function inUse(s, r) {
  const R = ROOMS[r.k]; if (r.k === 'lab' && (s.ops.drug || s.trade.size)) return 'Product is made here. Close that down first.'; if (r.k === 'arms' && s.ops.gun) return 'Guns are kept here. Close that down first.'; if (r.k === 'plan' && s.heist) return 'There is a job on the table.';
  if (all(s, r.k).length > 1 && R.cat !== 'util') return '';
  if (R.key && R.cat === 'ops' && s.trade[R.key]) return 'It is running.'; if (R.holds?.some((k) => s.rackets[k] || s.bureau?.units[k])) return 'Something is running in it.';
  if (r.k === 'vault') return 'Everything else is built around it.'; if (R.gives) { const u = supply(s)[R.gives]; if (u.got - GIVES[R.gives][r.lv - 1] < u.used) return 'The others cannot do without it.'; } return '';
}
export const worth = (s, r) => Math.round((W(r.k) * CELL[layerOf(r.y)] + ROOMS[r.k].cost) * .4);
export function remove(s, id) {
  away(s); if (s.raid) fail('Not now.'); const r = get(s, id), no = inUse(s, r); if (no) fail(no); s.bunk.rooms = s.bunk.rooms.filter((q) => q !== r); if (ROOMS[r.k].trap || !joined(s)) leaveHall(s, r.x, r.y, W(r.k)); prune(s);
  if (ROOMS[r.k].key && !find(s, r.k)) s.trade[ROOMS[r.k].key] = 0; const x = worth(s, r); s.clean = r2(s.clean + x); note(s, `Filled in the ${ROOMS[r.k].name.toLowerCase()}.`, x, 'crime');
}
export const moveCost = (s, r, y) => (s.day < (s.bunk.calm || 0) ? 0 : Math.round(W(r.k) * CELL[layerOf(y)] * .5));
export function move(s, id, x, y) {
  away(s); if (s.raid) fail('Not now.'); const r = get(s, id), was = [r.x, r.y]; if (!fits(s, r.k, x, y, r)) fail('It has to join on to something.'); const c = moveCost(s, r, y); pay(s, c, `Moved the ${ROOMS[r.k].name.toLowerCase()}.`); const w = W(r.k); [r.x, r.y] = [x, y]; s.bunk.halls = s.bunk.halls.filter(([a, b]) => b !== y || a < x || a >= x + w); s.bunk.bricks = s.bunk.bricks.filter(([a, b]) => b !== y || a < x || a >= x + w - 1); if (ROOMS[r.k].trap || !joined(s)) leaveHall(s, ...was, w); prune(s); if (!joined(s)) s.bunk.bricks = [];
}
/** The next level of a room without an upgrade of its own. Costs climb with the level. */
export const upCost = (s, r) => { const R = ROOMS[r.k]; if (R.key) return steps(R.key)[s.trade[R.key] + 1]?.cost || 0; return r.lv >= topOf(r.k) ? 0 : Math.round((R.cost + 400) * (R.many && R.day ? [0, 1.3, 2.6, 5.5] : [0, 2.2, 5, 11, 24, 50])[r.lv] / 100) * 100; };
export function raise(s, id) { away(s); const r = get(s, id), R = ROOMS[r.k], c = upCost(s, r); if (r.hurt) fail('Mend it first.'); if (!c) fail('There is nothing better.'); if (r.k === 'lab' && !s.ops.drug) fail('Nothing is made here yet.'); pay(s, c, `${R.name}: ${R.key ? steps(R.key)[s.trade[R.key] + 1].name.toLowerCase() : `level ${r.lv + 1}`}.`); if (R.key) s.trade[R.key]++; else r.lv++; }
export const mendCost = (s, r) => Math.round((W(r.k) * CELL[layerOf(r.y)] + (ROOMS[r.k].cost || 1000) * r.lv) * .3 * (works(s, 'sick') && find(s, 'sick') ? .5 : 1));
export function mend(s, id) { away(s); const r = get(s, id); if (!r.hurt) fail('Nothing is broken.'); pay(s, mendCost(s, r), `Mended the ${ROOMS[r.k].name.toLowerCase()}.`); r.hurt = false; }
export const wideCost = (s) => (s.bunk.w >= MAXW ? 0 : [6000, 40000, 300000, 3e6][(s.bunk.w - MINW) / 4 | 0]);
export function widen(s) { away(s); const c = wideCost(s); if (!c) fail('Any wider and you are under the police station.'); pay(s, c, 'Dug the bunker wider.'); s.bunk.w += 4; }

// ---- opening it, and lives that were running before there was one
/** Puts a room in the first place it fits, digging whatever ladder and width that takes. */
function place(s, k) {
  for (let n = 0; n < 40; n++) {
    const at = spots(s, k).sort((a, b) => a[1] - b[1] || Math.abs(a[0] - SHAFT) - Math.abs(b[0] - SHAFT))[0]; if (at) return put(s, k, ...at);
    const low = Math.max(...s.bunk.shafts.filter(([x]) => x === SHAFT).map(([, y]) => y)); if (low + 1 < depth(s) && !cellAt(s, SHAFT, low + 1)) s.bunk.shafts.push([SHAFT, low + 1]); else if (s.bunk.w < MAXW) s.bunk.w += 4; else return null;
  }
}
const feed = (s) => { for (const [k, r] of [['power', 'power'], ['air', 'air'], ['crew', 'beds']]) { const q = find(s, r); while (q && supply(s)[k].used > supply(s)[k].got && q.lv < 6) q.lv++; } };
/** What this life already runs needs rooms, whoever set it up. */
export function wanted(s) {
  const out = []; for (const [k, r] of [['wall', 'gate'], ['guard', 'guard'], ['eyes', 'cams']]) if (s.trade[k]) out.push(r);
  if (s.bureau) { for (const u of Object.keys(s.bureau.units || {})) out.push(roomFor(u)); return [...new Set(out)]; }
  if (s.ops.drug || s.trade.size) out.push('lab'); for (const [k, r] of [['grade', 'still'], ['auto', 'pack'], ['run', 'disp']]) if (s.trade[k]) out.push(r); if (s.ops.gun) out.push('arms'); if (s.heist) out.push('plan'); for (const k of Object.keys(s.rackets)) out.push(roomFor(k)); return [...new Set(out)];
}
/** Opens the bunker, and keeps it in step with the life above. Safe to call at any time. */
export function settle(s) {
  if (!s.saga) return; s.city ||= newCity(s.saga.ch);
  if (!s.bunk) { s.bunk = { w: MINW, shafts: [[SHAFT, 0], [SHAFT, 1]], rooms: [], next: 1, seen: 0, held: 0, halls: [], bricks: [], gift: 12, calm: 0 }; for (const [k, x, y] of [['power', 3, 0], ['beds', 6, 0], ['air', 3, 1], ['vault', 6, 1]]) put(s, k, x, y); }
  if (!s.bunk.halls) Object.assign(s.bunk, { halls: [], bricks: [], gift: 30, calm: s.day + 10 }); if (s.bunk.w < MINW) s.bunk.w = MINW; else if ((s.bunk.w - MINW) % 4) s.bunk.w += 2;
  const side = sideOf(s), had = s.bunk.rooms, keep = had.filter((r) => !ROOMS[r.k].side || ROOMS[r.k].side === side); if (keep.length < had.length) { const was = s.bunk.rooms; s.bunk.rooms = keep; if (!joined(s)) { s.bunk.rooms = was; repack(s, side); } }
  for (const k of wanted(s)) if (!find(s, k)) place(s, k); feed(s);
}
/** Clears the other side's rooms, and closes up what was reached through them. */
function repack(s, side) { const list = s.bunk.rooms.filter((r) => !ROOMS[r.k].side || ROOMS[r.k].side === side); s.bunk.rooms = []; s.bunk.halls = []; s.bunk.bricks = []; s.bunk.shafts = [[SHAFT, 0], [SHAFT, 1]]; for (const r of list) { const q = place(s, r.k); if (q) Object.assign(q, { lv: r.lv, hurt: r.hurt }); } }

// ---- Mondays
/** Rooms that like company: within three steps of it they do a tenth better. */
export const PALS = { grow: 'stock', press: 'stock', cutting: 'stock', cook: 'air', forge: 'arms', design: 'stock', empire: 'stock', plan: 'arms', arms: 'plan', office: 'count', count: 'vault', shop: 'power', radio: 'cams', desk: 'records', ears: 'cams', sting: 'ready', cold: 'records', site: 'cells', world: 'server', ready: 'beds', bench: 'ready', kennel: 'dogs', records: 'server', server: 'power', cells: 'guard' }, PAL = .1;
/** The one it likes, if it is close enough. */
export function near(s, r) { const pal = PALS[r.k]; if (!pal || !find(s, pal)) return null; const seen = new Map(), q = []; for (let i = 0; i < W(r.k); i++) { q.push([r.x + i, r.y, 0]); seen.set(r.x + i + ',' + r.y, 1); } while (q.length) { const [x, y, n] = q.shift(), c = cellAt(s, x, y); if (c.k === pal && !c.hurt) return c; if (n < 3) for (const [a, b] of ways(s, x, y)) if (!seen.has(a + ',' + b)) { seen.set(a + ',' + b, 1); q.push([a, b, n + 1]); } } return null; }
/** What one of the rooms that run themselves brings: a day of product, or a week of seizures. */
export const makes = (s, r) => (r.hurt ? .5 : 1) * ROOMS[r.k].day * [1, 1.6, 2.5, 4][r.lv - 1] * (near(s, r) ? 1 + PAL : 1);
export const running = (s) => (s.bunk ? s.bunk.rooms.filter((r) => ROOMS[r.k].day) : []);
/** A day of stock from all of them, for one shelf. */
export const roomsDay = (s, slot) => (s.bunk && !s.bureau && s.ops[slot] ? Math.round(running(s).filter((r) => ROOMS[r.k].slot === slot).reduce((n, r) => n + makes(s, r), 0)) : 0);
export const roomsWeek = (s) => (s.bunk && s.bureau ? Math.round(running(s).reduce((n, r) => n + makes(s, r), 0)) : 0);

export const washes = (s) => all(s, 'count').reduce((n, r) => n + (r.hurt ? 0 : WASH[r.lv - 1] * (near(s, r) ? 1 + PAL : 1)), 0);
export function bunkMonday(s) {
  if (!s.bunk || s.bureau) return; const x = Math.min(washes(s), Math.floor(dirtyTotal(s))); if (x < 1) return; let left = x; for (const k of ['loose', 'gun', 'drug']) { const y = Math.min(left, s.dirty[k]); s.dirty[k] = r2(s.dirty[k] - y); left = r2(left - y); } const out = r2(x * (1 - FEE)); s.clean = r2(s.clean + out); note(s, `The counting room washed ${usd(x)}.`, out, 'good');
}

// ---- raids: four kinds of people, who come in different ways, against whatever you put where
/** n, hp and v against an ordinary crew. ram: how fast they get through a door. */
export const RAIDERS = {
  crew: { name: 'A crew', from: 0, n: 1, hp: 1, v: 1, ram: 1, line: 'They come down the ladder and take the shortest way to the vault.' },
  thief: { name: 'Burglars', from: 0, n: 1, hp: .8, v: 1.3, ram: .5, line: 'Quick and careful. They go around your defenses if there is any way around, and they use the back way out.' },
  heavy: { name: 'Heavies', from: 1, n: .5, hp: 1.15, v: .75, ram: 3, line: 'Few, slow, and very hard to stop. Doors do not hold them for long.' },
  dig: { name: 'Diggers', from: 1, n: 1, hp: .95, v: 1, ram: 1, line: 'They skip the ladder and break in from the side, wherever you have dug closest to the edge.' },
};
export const kindsFor = (s) => Object.keys(RAIDERS).filter((k) => RAIDERS[k].from < (s.saga?.ch || 1));
const id = (x, y) => y * 64 + x, SPEED = 1.5;
/** Strength of one defence, wherever it stands. */
export const force = (s, r) => { const R = ROOMS[r.k]; return R.cat !== 'def' || r.hurt || r.k === 'cams' ? 0 : R.key ? steps(R.key)[s.trade[R.key]].x * (r.k === 'guard' ? mod(s, 'raid') : 1) : R.x[r.lv - 1]; };
/** The spaces one defence reaches, as [x, y, doors in between]. */
export function reach(s, r) {
  const R = ROOMS[r.k], out = [], run = (max, seen) => { for (const d of [-1, 1]) { const doors = []; for (let i = 1, x = r.x; i <= max; i++, x += d) { if (bricked(s, d > 0 ? x : x - 1, r.y)) break; const c = cellAt(s, x + d, r.y); if (!c || (seen && !open(c) && !ROOMS[c.k].trap)) break; if (c.k === 'gate') doors.push(c.id); out.push([x + d, r.y, [...doors]]); } } };
  if (R.how === 'line') { out.push([r.x, r.y, []]); run(99, true); } else if (R.how === 'cloud' || R.how === 'burst' || R.how === 'push') { out.push([r.x, r.y, []]); run(R.reach || 2); }
  else if (R.how === 'near') { const seen = new Set(), q = []; for (let i = 0; i < W(r.k); i++) { q.push([r.x + i, r.y, 0]); seen.add(id(r.x + i, r.y)); } while (q.length) { const [x, y, n] = q.shift(); out.push([x, y, []]); if (n < R.reach) for (const [a, b] of ways(s, x, y)) if (!seen.has(id(a, b))) { seen.add(id(a, b)); q.push([a, b, n + 1]); } } }
  else for (let i = 0; i < W(r.k); i++) out.push([r.x + i, r.y, []]); return out;
}
/** Cheapest way from a space to a room. fear adds to the cost of a space. */
function path(s, from, goal, fear) {
  const best = new Map([[id(...from), 0]]), back = new Map(), q = [[0, ...from]]; let end = null;
  while (q.length) { let m = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[m][0]) m = i; const [n, x, y] = q.splice(m, 1)[0]; if (n > best.get(id(x, y))) continue; if (covers(goal, x, y)) { end = [x, y]; break; } for (const [a, b] of ways(s, x, y)) { const c = n + 1 + (fear?.get(id(a, b)) || 0), k = id(a, b); if (c < (best.get(k) ?? 1e9)) { best.set(k, c); back.set(k, [x, y]); q.push([c, a, b]); } } }
  const out = []; for (let p = end; p; p = back.get(id(...p))) out.unshift(p); return out;
}
const cost = (p, fear) => p.reduce((n, [x, y]) => n + 1 + (fear.get(id(x, y)) || 0), 0);
function dread(s) { const f = new Map(); for (const r of s.bunk.rooms) if (force(s, r) > 0) for (const [x, y] of reach(s, r)) f.set(id(x, y), (f.get(id(x, y)) || 0) + (ROOMS[r.k].how === 'line' ? 1.5 : r.k === 'gate' ? 6 : 3)); return f; }
/** Where diggers come through: the space closest to either edge, and of those the one closest to the vault. */
export function breach(s) { const v = find(s, 'vault'), seen = new Map([[id(v.x, v.y), 0]]), q = [[v.x, v.y]]; let best = null; while (q.length) { const [x, y] = q.shift(), n = seen.get(id(x, y)), e = Math.min(x, s.bunk.w - 1 - x), k = e * 1000 + n; if (!best || k < best[0]) best = [k, x, y]; for (const [a, b] of ways(s, x, y)) if (!seen.has(id(a, b))) { seen.set(id(a, b), n + 1); q.push([a, b]); } } return best.slice(1); }
/** The way they will take to the vault: [x, y, what is there]. */
export function route(s, kind = 'crew') {
  const v = find(s, 'vault'), top = [SHAFT, 0]; let p; if (kind === 'thief') { const f = dread(s); p = path(s, top, v, f); const e = find(s, 'exit'); if (e) { const o = path(s, [e.x, e.y], v, f); if (cost(o, f) < cost(p, f)) p = o; } } else p = path(s, kind === 'dig' ? breach(s) : top, v); return p.map(([x, y]) => [x, y, cellAt(s, x, y)]);
}
/** A raid you can watch. Times in seconds; every raider carries their own way, and a place along it. */
export function startRaid(s, str, kind = 'crew') {
  const K = RAIDERS[kind], way = route(s, kind).map(([x, y]) => [x, y]), n = Math.max(2, Math.round(Math.min(12, 3 + str / 22) * K.n)), hp = str * 10 * K.hp / n, fear = kind === 'thief' ? dread(s) : null, v = find(s, 'vault'), fake = find(s, 'decoy'), vaultFrom = (from) => path(s, from, v, fear), start = way[0], side = fake && !fake.hurt ? path(s, start, fake, fear) : null;
  const guns = s.bunk.rooms.filter((r) => force(s, r) > 0 && r.k !== 'decoy').map((r) => ({ r, k: r.k, R: ROOMS[r.k], x: force(s, r), cells: new Map(reach(s, r).map(([x, y, d]) => [id(x, y), d])), ready: 0, hp: r.k === 'gate' ? force(s, r) * 12 : 0 }));
  const g = { s, kind, K, path: way, t: 0, str, guns, doors: new Map(guns.filter((q) => q.k === 'gate').map((q) => [id(q.r.x, q.r.y), q])), byId: new Map(guns.map((q) => [q.r.id, q])), entry: start, vaultFrom, foes: [], did: {}, fell: [], shots: [], dead: 0, through: 0, tap: str * 10 / 50, over: false };
  g.foes = Array.from({ length: n }, (_, i) => ({ at: -1 - i * (kind === 'heavy' ? 1.6 : 1.1), hp, max: hp, held: 0, seen: {}, path: side && i % 2 ? side : way, fake: !!(side && i % 2) })); return g;
}
const spot = (f) => f.path[Math.min(f.path.length - 1, Math.max(0, Math.round(f.at)))];
function hurt(g, f, n, who) { if (f.gone) return; const x = Math.min(n, f.hp); f.hp -= n; g.did[who] = (g.did[who] || 0) + x; if (f.hp <= 0) { f.gone = 'down'; g.dead++; g.fell.push(spot(f)); } }
const shut = (g, list) => list.some((d) => (g.byId.get(d)?.hp || 0) > 0);
const back = (g, f, from) => { f.path = g.vaultFrom(from); f.at = 0; f.fake = false; f.cell = null; };
export function stepRaid(g, dt) {
  if (g.over) return g; g.t += dt; const live = g.foes.filter((f) => !f.gone && f.at >= -.5), K = g.K; for (const f of live) { [f.x, f.y] = spot(f); f.id = id(f.x, f.y); f.slow = 1; }
  for (const q of g.guns) {
    const R = q.R; if (R.how === 'door' || R.how === 'trip' || R.how === 'drop' || R.how === 'send') continue; const inn = live.filter((f) => !f.gone && q.cells.has(f.id) && !(R.how === 'push' && f.seen[q.r.id] > 1) && !shut(g, q.cells.get(f.id))); if (!inn.length) continue; const show = (f) => { if (g.t > (q.shown || 0)) { q.shown = g.t + .16; g.shots.push({ q, f, t: g.t }); } };
    if (R.how === 'cloud') for (const f of inn) { f.slow = Math.min(f.slow, R.slow || .7); hurt(g, f, q.x * .32 * (R.weak || 1) * (f.stuck || f.held > 0 ? 2 : 1) * dt, q.k); }
    else if (R.how === 'line') { if (R.all) { for (const f of inn) hurt(g, f, q.x * .4 * dt, q.k); show(inn[0]); } else { const f = inn.reduce((a, b) => (b.at > a.at ? b : a)); hurt(g, f, q.x * .95 * dt, q.k); show(f); } }
    else if (R.how === 'near') { const f = inn.reduce((a, b) => (b.at > a.at ? b : a)); hurt(g, f, q.x * (q.k === 'dogs' && g.kind === 'thief' ? 1.6 : .9) * dt, q.k); f.slow = Math.min(f.slow, .75); show(f); }
    else if (g.t >= q.ready) { q.ready = g.t + R.every; q.went = g.t; for (const f of inn) { hurt(g, f, q.x * R.hit, q.k); if (R.how === 'push') { f.seen[q.r.id] = (f.seen[q.r.id] || 0) + 1; f.at = Math.max(0, f.at - 5); f.cell = null; } } }
  }
  for (const f of g.foes) {
    if (f.gone) continue; if (f.at < -.5) { f.at += SPEED * dt; continue; } f.stuck = false; if (f.held > 0) { f.held -= dt; continue; }
    const v = SPEED * K.v * (f.slow || 1) * dt, n = Math.floor(f.at + .55), next = f.path[Math.min(f.path.length - 1, Math.floor(f.at + v + .55))], door = next && g.doors.get(id(...next));
    if (door && door.hp > 0 && Math.floor(f.at + v + .55) > n) { f.stuck = true; door.hp -= g.str * 10 / g.foes.length * .2 * K.ram * dt; if (door.hp <= 0) door.broke = g.t; continue; }
    f.at += v; const [x, y] = spot(f), c = id(x, y);
    if (f.cell !== c) { f.cell = c; for (const q of g.guns) { if (!q.cells.has(c)) continue; const h = q.R.how;
      if (h === 'trip' && !f.seen[q.r.id]) { f.seen[q.r.id] = 1; f.held = 1.2; q.went = g.t; hurt(g, f, q.x * .8, q.k); }
      else if (h === 'drop' && g.t >= q.ready && !f.seen[q.r.id]) { f.seen[q.r.id] = 1; q.ready = g.t + 1.6; q.went = g.t; hurt(g, f, q.x * 1.2, q.k); if (!f.gone) { f.held = .8; if (cellAt(g.s, x, y + 1)) back(g, f, [x, y + 1]); } break; }
      else if (h === 'send' && !f.seen[q.r.id]) { f.seen[q.r.id] = 1; q.went = g.t; hurt(g, f, q.x * .5, q.k); if (!f.gone) { back(g, f, g.entry); } break; } } }
    if (f.gone) continue; if (f.at >= f.path.length - 1) { if (f.fake) { f.held = 3; back(g, f, f.path.at(-1)); } else { f.gone = 'in'; g.through++; } }
  }
  if (g.shots.length > 40) g.shots.splice(0, 20); if (g.foes.every((f) => f.gone) || g.t > 240) { g.over = true; for (const f of g.foes) if (!f.gone) f.gone = 'left'; g.score = r2(1 - g.through / g.foes.length); } return g;
}
/** One tap on one of them. A help, not a defense. */
export function hit(g, i) { const f = g.foes[i]; if (!f || f.gone || f.at < -.6) return false; hurt(g, f, g.tap, 'you'); return true; }
/** The same fight with nobody watching. */
export function drill(s, str, kind) { const g = startRaid(s, str, kind); for (let i = 0; i < 3000 && !g.over; i++) stepRaid(g, .1); return g; }
export const alone = (s, str, kind) => drill(s, str, kind).score ?? 0;
const known = new Map();
/** The strongest raid of a kind that your layout stops by itself. This is what defense means down here. */
export function hold(s, kind = 'crew') {
  const key = [kind, s.bunk.w, s.trade.wall, s.trade.guard, mod(s, 'raid'), s.bunk.shafts.join(';'), s.bunk.halls.join(';'), s.bunk.bricks.join(';'), s.bunk.rooms.map((r) => [r.k, r.x, r.y, r.lv, +r.hurt].join('.')).join(';')].join('|'); if (known.has(key)) return known.get(key);
  let lo = 0, hi = 0; if (s.bunk.rooms.some((r) => force(s, r) > 0)) { hi = 8; while (hi < 1e6 && alone(s, hi, kind) >= C.TURF.raid.hold) { lo = hi; hi *= 2; } for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (alone(s, m, kind) >= C.TURF.raid.hold) lo = m; else hi = m; } } const x = Math.round(lo); if (known.size > 300) known.clear(); known.set(key, x); return x;
}
/** You are as safe as your weakest side. */
export const guardUp = (s) => Math.min(...kindsFor(s).map((k) => hold(s, k)));
/** They got in: rooms on their way are wrecked, and a good vault keeps part of what they came for. Returns the names. */
export function wreck(s, n, kind) { const list = [...new Set(route(s, kind).map((c) => c[2]))].filter((r) => r.id && !r.hurt && !['vault', 'power', 'air', 'beds', 'exit'].includes(r.k)), out = []; while (n-- > 0 && list.length) { const [r] = list.splice(Math.floor(rand(s) * list.length), 1); r.hurt = true; out.push(ROOMS[r.k].name); } return out; }
/** How much more fits on the shelves before the police notice. */
export const stockUp = (s) => { const r = s.bunk && find(s, 'stock'); return r && !r.hurt ? 1 + .25 * r.lv : 1; };
export const kept = (s) => { if (!s.bunk) return 0; const k = .1 + .2 * (find(s, 'vault')?.lv || 0); return works(s, 'exit') ? 1 - (1 - k) / 2 : k; };
/** What an agent's bunker is worth breaking into. */
export const lawRaid = { from: 1, base: .05, each: .02, str: [0, 14, 26, 45, 75, 110, 150, 190, 230, 280] };
