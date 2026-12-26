// The bunker: what you can do with the rooms under your headquarters, and the raid that comes down the ladder. ui/deep.js paints it.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as B from '../engine/bunker.js';
import * as U from '../engine/turf.js';
import { sprite } from './cast.js';
import { who } from './trade.js';
import { nice } from './crew.js';
import { rig } from './games.js';
import { Deep, CW, FH, RH as RH1, cellX, cellY, onArt, thumb } from './deep.js';
import { word } from './kit.js';

const { usd } = L, pc = (x) => Math.round(x * 100) + '%', low = (x) => x.charAt(0).toLowerCase() + x.slice(1), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const name = (k) => B.ROOMS[k].name, act = (a, v, t, off, cls = '') => `<button class="${cls}" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
/** Invisible buttons that lie over the painting, in its own units. */
const over = (k, x, y, a, v, label, off, cls = '') => `<button class="spot ${cls}" style="left:${cellX(x)}px;top:${cellY(y)}px;width:${(B.ROOMS[k]?.w || 1) * CW - 14}px" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''} aria-label="${label}"></button>`;
let ghosts = [], trail = null, fell = [], drilled = null;

const OPEN = { lab: ['jobs', 'See today’s work'], arms: ['jobs', 'See today’s work'], plan: ['heist', 'Plan a heist'], office: ['rackets', 'See the rackets'], shop: ['rackets', 'See the rackets'], radio: ['rackets', 'See the rackets'], ready: ['force', 'Your units'], bench: ['force', 'Your units'], kennel: ['force', 'Your units'], records: ['force', 'Your units'], server: ['force', 'Your units'], cells: ['case', 'The case'] };
const HOW = { line: 'Shoots along a straight tunnel, as far as the first room or corner. A blast door in the way blocks it until the door is broken.', cloud: 'Reaches two spaces each way. Twice as bad for anybody standing still.', near: '', floor: 'Hits everybody standing on it at once.', burst: 'Hits everybody within two spaces at once.', push: 'Throws everybody near it back up the tunnel, twice at most.', drop: 'Drops them to the floor below, where they have to find another way.', trip: 'Everybody falls over it once.', send: 'Everybody has to start again, once.', door: 'Everybody stops here until it is broken.' };
const GOODS = { grow: 'weed', press: 'pills', cutting: 'powder', cook: 'crystal', forge: 'guns', design: 'something new', empire: 'something without a name' };
const CROOKS = ['Two-Coat Eddie', 'the Bakery Twins', 'a man called Gerald', 'the Vicar', 'Mrs. Pell', 'the Lighthouse Four', 'Small Ivan', 'Large Ivan', 'the Piano Tuner', 'Nobody Knows', 'Auntie Clamp', 'the Tuesday Gang'], DEEPCUT = B.PALS;
const kindsOn = (s, r) => { const at = new Set(B.reach(s, r).map(([x, y]) => x + ',' + y)); return B.kindsFor(s).filter((k) => B.route(s, k).some(([x, y]) => at.has(x + ',' + y))); };
const and = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
function friend(s, r) { const p = DEEPCUT[r.k]; return p && !r.hurt ? ` ${B.near(s, r) ? `<b>10% better</b>, with the ${name(p).toLowerCase()} close by.` : `It would do 10% better within three steps of ${/s$/.test(name(p)) ? '' : 'a '}${name(p).toLowerCase()}.`}` : ''; }
function what(s, r) {
  const R0 = B.ROOMS[r.k]; if (r.hurt) return R0.cat === 'ops' ? 'Broken. Whatever runs in here makes half until it is mended.' : R0.cat === 'def' ? 'Broken. It does nothing until it is mended.' : 'Broken. It does half its job until it is mended.';
  if (R0.gives) { const u = B.supply(s)[R0.gives]; return `The bunker has ${u.got} ${R0.gives}, and ${u.used} is in use.`; }
  if (R0.day) return `${R0.side === 'law' ? `This week: ${CROOKS[(r.id * 5 + L.week(s) * 3) % CROOKS.length]}. Seizes <b>${usd(Math.round(B.makes(s, r)))}</b> a week by itself.` : `Makes <b>${usd(Math.round(B.makes(s, r)))}</b> of ${GOODS[r.k]} a day by itself, onto your shelf.${s.ops[R0.slot] ? '' : ' <b>Stopped, because you have no operation running.</b>'}`}${friend(s, r)}`;
  if (r.k === 'vault') return `If raiders reach it, ${pc(B.kept(s))} of what they came for stays put.`; if (r.k === 'count') return `All your counting washes up to ${usd(Math.round(B.washes(s)))} of dirty cash every Monday, and keeps ${pc(B.FEE)}.${friend(s, r)}`; if (r.k === 'stock') return `You can hold ${pc(.25 * r.lv)} more product before the police start to notice.`;
  if (r.k === 'decoy') return 'Half of every raid goes here first, and stands around reading telephone books.'; if (r.k === 'cams') return 'Fewer raids find you, fewer busts, and you know who is most likely to come next.';
  if (R0.cat === 'def') { const on = kindsOn(s, r), n = R0.how === 'near' ? `Goes for anybody within ${R0.reach} steps.` : HOW[R0.how]; return `${n} Strength <b>${Math.round(B.force(s, r))}</b>. ${on.length ? `In the way of ${and(on.map((k) => B.RAIDERS[k].name.toLowerCase()))}.` : '<b class="red-t">Nobody comes past here.</b>'}`; }
  return R0.line + friend(s, r);
}
const weak = (s) => B.kindsFor(s).map((k) => [k, B.hold(s, k)]).sort((a, b) => a[1] - b[1])[0];
const bars = (s) => { const u = B.supply(s), h = weak(s)[1], e = U.expected(s); return `<div class="supply">${[['power', 'Power'], ['air', 'Air'], ['crew', 'Crew']].map(([k, n]) => `<div class="${u[k].used >= u[k].got ? 'full' : ''}"><b>${n}</b><span>${u[k].used} of ${u[k].got}</span><i><u style="width:${Math.min(100, u[k].used / Math.max(1, u[k].got) * 100)}%"></u></i></div>`).join('')}<div class="${h < e ? 'full' : ''}"><b>Holds</b><span>${nice0(h)} of ${nice0(e)}</span><i><u style="width:${Math.min(100, h / Math.max(1, e) * 100)}%"></u></i></div></div>`; };
const nice0 = (x) => (x >= 1e6 ? Math.round(x / 1e5) / 10 + 'M' : x >= 1e4 ? Math.round(x / 1e3) + 'K' : x);
const TOOLS = { hall: ['Tunnel', 'Tap any marked space. The tunnel is dug all the way to it.'], shaft: ['Ladder', 'Two ladders, one above the other, are the only way between floors. Put them far apart and raiders have to walk.'], brick: ['Brick up', 'Close a doorway and everybody has to go round. Tap a red one to open it again.'], fill: ['Fill in', 'Put the rock back. Costs nothing.'] };
/** The digging tools: they stay in your hand until you put them down. */
function dig(s, on, cash) {
  const list = on === 'hall' ? B.tunnelSpots(s) : on === 'shaft' ? B.ladderSpots(s) : on === 'brick' ? B.brickSpots(s) : B.fillSpots(s);
  const html = list.map(([x, y, is]) => { const n = on === 'hall' ? B.stretch(s, x, y).length : 1, c = on === 'hall' ? B.tunnelPrice(s, n, y) : on === 'shaft' ? B.digCost(s, 'shaft', y) : on === 'brick' && !is ? B.brickCost(y) : 0, can = cash >= c, text = on === 'fill' ? 'Fill' : is ? 'Open' : c ? nice(c) : 'Free'; ghosts.push({ k: on === 'brick' ? 'brick' : 'hall', soft: on !== 'brick', on: is, x, y, can, text });
    return on === 'brick' ? `<button class="spot ghost brick" style="left:${cellX(x + 1) - 30}px;top:${cellY(y)}px;width:46px" data-act="bktool" data-v="brick:${x}:${y}" ${can ? '' : 'disabled'} aria-label="${is ? 'Open the doorway' : `Brick it up, ${usd(c)}`}"></button>` : over('hall', x, y, 'bktool', `${on}:${x}:${y}`, `${TOOLS[on][0]}, ${c ? usd(c) : 'free'}`, !can, 'ghost'); }).join('');
  return [html, `<div class="tabs2 n4">${Object.entries(TOOLS).map(([k, [n]]) => `<button data-act="bkpick" data-v="d:${k}" aria-pressed="${k === on}">${n}</button>`).join('')}</div><p>${list.length ? TOOLS[on][1] : on === 'brick' ? 'You can only brick up a doorway when there is another way round. Dig a second route first.' : 'Nowhere to do that now.'}${on === 'hall' && s.bunk.gift ? ` <b>${s.bunk.gift} space${s.bunk.gift > 1 ? 's' : ''} free.</b>` : ''}</p>`, act('bkpick', '', 'Done', false, 'main')];
}
/** Which way they would come, how much of them you can stop, and what did the stopping last time. */
function test(s, on) {
  const kinds = B.kindsFor(s), k = kinds.includes(on) ? on : weak(s)[0], way = B.route(s, k), h = B.hold(s, k), e = U.expected(s), cover = s.bunk.rooms.filter((r) => B.force(s, r) > 0 && r.k !== 'decoy').flatMap((r) => B.reach(s, r)); trail = { path: way, cover, fell: drilled === k ? fell : [] }; const next = B.works(s, 'cams') && s.bunk.next2;
  return [`<div class="tabs2 n${kinds.length}">${kinds.map((x) => `<button data-act="bkpick" data-v="t:${x}" aria-pressed="${x === k}">${B.RAIDERS[x].name}<small class="${B.hold(s, x) < e ? 'red-t' : ''}">holds ${nice0(B.hold(s, x))}</small></button>`).join('')}</div><p>${B.RAIDERS[k].line} <b>${way.length - 1} steps</b> to the vault.${next === k ? ' <b>The cameras say these are next.</b>' : ''}</p><p>${h >= e ? `The bunker stops them by itself, up to a strength of <b>${nice0(h)}</b>. Expect about ${nice0(e)}.` : `Expect a strength of about <b>${nice0(e)}</b>. The bunker stops <b class="red-t">${nice0(h)}</b> by itself.`}${drilled === k && last ? ` ${last}` : ''}</p>`, act('bkpick', '', 'Back', false, 'pale') + act('bkdrill', k, 'Watch a drill', false, 'main')];
}
let last = '';
/** After a fight: what stopped them, in one sentence, and crosses on the map where they fell. */
export function report(g) { const all = Object.entries(g.did).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]), sum = all.reduce((n, [, x]) => n + x, 0); fell = g.fell; drilled = g.kind; last = `<b>${g.dead} of ${g.foes.length} stopped.</b>${all.length ? ` Most of it was ${and(all.slice(0, 3).map(([k, x]) => `${k === 'you' ? 'you' : name(k).toLowerCase()}, ${pc(x / sum)}`))}.` : ' Nothing touched them.'}`; return last; }
export const forget = () => { drilled = null; last = ''; };
/** sel.bk says what the sheet under the picture is about: '' nothing, r:id a room, b:cat what to build, p:key where to put it, m:id where to move it. */
export function bunker(s, sel) {
  let [m, v] = String(sel.bk || '').split(':'); let r = 'rm'.includes(m) && m ? s.bunk.rooms.find((q) => q.id === +v) : null; if ((m === 'r' || m === 'm') && !r) m = ''; const cash = B.purse(s), pocket = s.bureau ? ` You have ${nice(s.bureau.budget)} of the bureau’s money to spend first.` : '';
  let spots = '', body, foot; ghosts = []; trail = null;
  if (m === 'd') [spots, body, foot] = dig(s, TOOLS[v] ? v : 'hall', cash);
  else if (m === 't') { [body, foot] = test(s, v); body = bars(s) + body; }
  else if (m === 'p' || m === 'm') {
    const k = m === 'p' ? v : r.k, list = B.spots(s, k, m === 'm' ? r : undefined).filter(([x, y]) => !r || x !== r.x || y !== r.y), n = k === 'shaft' ? 'ladder' : name(k).toLowerCase();
    spots = list.map(([x, y]) => { const c = m === 'p' ? B.digCost(s, k, y) : B.moveCost(s, r, y); ghosts.push({ k, x, y, can: cash >= c, text: c ? nice(c) : 'Free' }); return over(k, x, y, m === 'p' ? 'bkbuild' : 'bkplace', `${m === 'p' ? k : r.id}:${x}:${y}`, `Here, ${usd(c)}`, cash < c, 'ghost'); }).join('');
    body = `<div class="detail"><h3>${m === 'p' ? 'Where does the ' + n + ' go' : 'Move the ' + n}?</h3><p>${list.length ? `Tap a marked space. ${k !== 'shaft' && B.ROOMS[k].cat === 'def' ? `It works best where they have to pass, or stand still.` : 'Deeper rock costs more to dig.'}` : `Nowhere fits it now. ${k !== 'shaft' && B.ROOMS[k].edge ? 'It has to stand at the very edge, so dig a tunnel there.' : 'Dig a tunnel or a ladder first.'}`}</p></div>`; foot = act('bkpick', m === 'p' ? 'b:' + (k === 'shaft' ? 'util' : B.ROOMS[k].cat) : 'r:' + r.id, 'Back', false, 'pale') + (list.length ? '' : act('bkpick', 'd:hall', 'Dig', false, 'main'));
  } else if (m === 'b') {
    const cat = B.CATS[v] ? v : 'ops', ord = (k) => { const no = B.noBuild(s, k); return no === 'You have one.' ? 2 : /further down/.test(no) ? 3 : 0; }, list = B.offered(s, cat).sort((a, b) => ord(a) - ord(b));
    body = `<div class="tabs2 three">${Object.entries(B.CATS).map(([k, n]) => `<button data-act="bkpick" data-v="b:${k}" aria-pressed="${k === cat}">${n}<small>${s.bunk.rooms.filter((q) => B.ROOMS[q.k].cat === k).length} built</small></button>`).join('')}</div><div class="picks bk">${list.map((k) => { const sh = false, R1 = B.ROOMS[k], no = B.noBuild(s, k), y = R1.cat === 'def' || R1.many ? 0 : B.FLOORS * (R1.min || 0), c = B.digCost(s, k, y), u = R1.use, n = B.all(s, k).length, does = R1.day ? ` ${usd(R1.day)} a ${R1.side === 'law' ? 'week' : 'day'}.` : ''; return `<button data-act="bkpick" data-v="p:${k}" ${no ? 'disabled' : ''}><canvas class="thumb" data-room="${k}" width="300" height="150"></canvas><b>${name(k)}${n && R1.many ? ` ×${n}` : ''}<i>${no === 'You have one.' ? 'Built' : `from ${nice(c)}`}</i></b><small>${no && no !== 'You have one.' ? no : `${R1.line}${does}`}${!no && u && (u[0] || u[1]) ? ` Uses ${[u[0] && `${u[0]} power`, u[1] && `${u[1]} crew`].filter(Boolean).join(', ')}.` : ''}</small></button>`; }).join('')}</div>`; foot = act('bkpick', '', 'Back', false, 'pale');
  } else if (m === 'r') {
    const R0 = B.ROOMS[r.k], lv = B.levelOf(s, r), c = B.upCost(s, r), use = B.inUse(s, r), o = OPEN[r.k], next = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv + 1] : null, now = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv].name : `Level ${lv}`;
    body = `<div class="detail"><h3>${R0.name}<i>${now}</i></h3><p>${what(s, r)}</p>${!r.hurt && c ? `<p class="soft">Next: ${next ? low(next.name) : R0.more ? `level ${lv + 1}, ${R0.more}` : `level ${lv + 1}`}, ${usd(c)}.</p>` : ''}<div class="acts">${r.hurt ? '' : act('bkpick', 'm:' + r.id, 'Move it', false, 'pale')}${use || r.k === 'vault' ? '' : act('bkfill', r.id, `Fill it in, get ${nice(B.worth(s, r))}`, false, 'pale')}${r.k === 'gate' || r.k === 'guard' ? act('bkopen', 'turf', 'Turf', !!s.bureau, 'pale') : ''}</div></div>`;
    foot = act('bkpick', '', 'Back', false, 'pale') + (o && !r.hurt ? act('bkopen', o[0], r.k === 'lab' && !s.ops.drug ? 'Choose a product' : r.k === 'arms' && !s.ops.gun ? 'Start dealing' : o[1], false, c ? 'pale' : 'main') : '') + (r.hurt ? act('bkmend', r.id, `Mend it, ${nice(B.mendCost(s, r))}`, cash < B.mendCost(s, r), 'main') : c ? act('bkraise', r.id, `Improve, ${nice(c)}`, cash < c || (r.k === 'lab' && !s.ops.drug), 'main') : '');
  } else {
    const p = U.raidChance(s), wide = B.wideCost(s), broke = s.bunk.rooms.filter((q) => q.hurt).length, [wk, hold] = weak(s), e = U.expected(s), calm1 = s.bunk.calm > s.day ? s.bunk.calm - s.day : 0;
    const talk = !s.bunk.seen ? `<p><b>${s.bureau ? 'The bureau' : 'Everything crooked'} works down here now.</b> Raiders come for the vault, and how you dig decides how far they have to walk and past what.${pocket}</p>` : p || broke ? `<p>${broke ? `<b class="red-t">${broke} room${broke > 1 ? 's' : ''} broken.</b> ` : ''}${p ? `About a ${pc(p)} chance of a raid each week. ${hold >= e ? 'The bunker should hold.' : `<b>Weakest against ${B.RAIDERS[wk].name.toLowerCase()}.</b>`}` : ''}</p>` : '';
    body = bars(s) + (calm1 ? `<p><b>${calm1} quiet day${calm1 > 1 ? 's' : ''} left.</b> No raids until then, and moving rooms is free.</p>` : '') + talk;
    foot = act('bkpick', 'b:ops', 'Build', false, 'main') + act('bkpick', 'd:hall', 'Tunnels', false, 'pale') + act('bkpick', 't:', 'Test it', false, 'pale') + (wide ? act('bkwide', '', `Wider, ${nice(wide)}`, cash < wide, 'pale') : '') + (s.saga.ch < 6 ? act('bkdeep', '', 'Deeper', false, 'pale') : '');
  }
  return [s.saga.ch > 1 ? 'Headquarters' : 'Under the garage', `<div class="deep"><div class="spots">${s.bunk.rooms.map((q) => over(q.k, q.x, q.y, 'bkpick', 'r:' + q.id, name(q.k) + (q.hurt ? ', broken' : ''), !!ghosts.length)).join('')}${spots}</div><div class="deepzoom"><button data-z="1.5" aria-label="Closer">+</button><button data-z=".667" aria-label="Further away">−</button></div></div><div class="under-low">${body}</div>`, foot];
}

// ---- one camera, kept from one drawing to the next
let D = null, was2 = '';
export function mounted(root, s, sel, look) {
  const v = root.querySelector('.deep'); if (!v) return; const fresh = !D || D.s.id !== s.id || !D.live; if (fresh) { D = new Deep(s); D.live = true; } D.s = s; D.look = look; D.ghosts = ghosts; D.trail = trail; const [m, id] = String(sel.bk || '').split(':'), r = 'rm'.includes(m) && m ? s.bunk.rooms.find((q) => q.id === +id) : null, was = D.on; D.on = r ? r.id : 0; if (r && m === 'r' && B.ROOMS[r.k].cat === 'def' && B.ROOMS[r.k].how && !r.hurt) D.trail = { cover: B.reach(s, r).map(([x, y]) => [x, y, 'rgba(240,197,102,.5)']) };
  v.prepend(D.cv); D.fit(); const spots = v.querySelector('.spots'); D.after = () => { spots.style.transform = `translate(${D.w / 2 - D.x * D.z}px,${D.h / 2 - D.y * D.z}px) scale(${D.z})`; };
  onArt(() => { D.go(); for (const f of paints) f(); }); const paints = [...root.querySelectorAll('.thumb')].map(thumb);
  if (r && D.on !== was) { const w = B.ROOMS[r.k].w; D.walk(r.x + (w > 2 ? 1 : r.x < B.SHAFT ? w - 1 : 0), r.y); D.aim(cellX(r.x) + w * CW / 2, cellY(r.y) + 64); }
  else if (m === 't' && was2 !== sel.bk) { const p = trail.path, xs = p.map((q) => cellX(q[0])), ys = p.map((q) => cellY(q[1])), a = Math.min(...xs), b = Math.max(...xs) + CW, c = Math.min(...ys), d = Math.max(...ys) + FH; D.z = Math.min(1.35, D.w / (b - a + 60), D.h / (d - c + 90)); D.clamp(); D.aim((a + b) / 2, (c + d) / 2, true); }
  else if (ghosts.length && !ghosts[0].soft && ghosts[0].k !== 'brick') { const near = ghosts.map((g) => [Math.hypot(cellX(g.x) - D.x, cellY(g.y) - D.y), g]).sort((a, b) => a[0] - b[0])[0][1], X = cellX(near.x) + (B.ROOMS[near.k]?.w || 1) * CW / 2, Y = cellY(near.y) + 64; if (Math.abs(X - D.x) > D.w / 2 / D.z - 110 || Math.abs(Y - D.y) > D.h / 2 / D.z - 110) D.aim(X, Y); }
  if (diveTo !== null) { const y = diveTo; diveTo = null; D.y = cellY(Math.max(0, y - 2)); D.aim(cellX(B.SHAFT) + CW / 2, cellY(y) + (D.h / D.z) * .2); }
  if (m === 'd' && D.z > .8 && !'d'.includes(String(was2 || '').split(':')[0] || '-')) { D.z = .72; D.clamp(); } was2 = sel.bk; drag(v); new ResizeObserver(() => { if (v.isConnected && v.clientWidth) { D.fit(); D.paint(); D.after(); } }).observe(v); D.old = 0; D.paint(); D.after(); D.go();
}
/** You went back up: next time starts at the ladder again. */
/** The camera goes down to look at whatever is new. */
let diveTo = null; export const dive = (y) => { diveTo = y; };
export const closed = () => { was2 = ''; if (D) D.live = false; };
function drag(v) {
  const at = new Map(); let far = 0, gap = 0; const mid = () => { const p = [...at.values()]; return [Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; };
  v.onpointerdown = (e) => { if (e.target.closest('.deepzoom')) return; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 1) far = 0; if (at.size === 2) { gap = mid()[0]; far = 99; } };
  v.onpointermove = (e) => { const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2) { const [g, x, y] = mid(), b = v.getBoundingClientRect(); D.zoom(g / (gap || g), x - b.left, y - b.top); gap = g; return; } far += Math.hypot(dx, dy); if (far > 7) { D.pan(dx, dy); if (!v.hasPointerCapture(e.pointerId)) try { v.setPointerCapture(e.pointerId); } catch { /* it already let go */ } } };
  v.onpointerup = v.onpointercancel = (e) => { at.delete(e.pointerId); }; v.onwheel = (e) => { e.preventDefault(); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { const b = v.getBoundingClientRect(); D.zoom(Math.exp(-e.deltaY * .0016), e.clientX - b.left, e.clientY - b.top); } else D.pan(-e.deltaX - (e.shiftKey ? e.deltaY : 0), 0); };
  v.addEventListener('click', (e) => { const z = e.target.closest('[data-z]'); if (z) { e.stopPropagation(); D.zoom(+z.dataset.z); return; } if (far > 7) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true);
}

// ---- a raid, played: they come in, and what you built does most of the work
const DOT = { gun: '#ffd27a', beam: '#ff6a5a', guard: '#ffd27a', dogs: '#e8dcc2' };
export function raidView(app, s, str, theirs, kind = 'crew', only = false) {
  if (rig.on) { const g = B.drill(s, str, kind); return Promise.resolve(only ? g : { ...g, score: 1 }); } const g = B.startRaid(s, str, kind), n = g.foes.length, cast = g.foes.map((_, i) => ({ ...who(i * 3 + 2 + kind.length), hat: 'beanie' })), sparks = [], bump = g.foes.map(() => 0); let quick = only ? 2 : 1;
  app.innerHTML = `<div class="game raidgame"><header><div><h2>${theirs}</h2><p>${only ? 'A drill. Nobody is really hurt.' : 'What you built does the work. Your taps help.'}</p></div><button class="pale" data-fast>${quick > 1 ? 'Slower' : 'Faster'}</button><b class="tally2">${n} left</b></header><div class="deep"></div></div>`;
  const v = app.querySelector('.deep'), left = app.querySelector('.tally2'), d = new Deep(s), fast = app.querySelector('[data-fast]'); fast.onclick = (e) => { e.stopPropagation(); quick = quick > 1 ? 1 : 3; fast.textContent = quick > 1 ? 'Slower' : 'Faster'; }; v.append(d.cv); d.fit(); d.z = Math.min(1.5, Math.max(.95, d.w / (4.6 * CW))); onArt(() => {});
  const top = g.path[0][0] === B.SHAFT && g.path[0][1] === 0, from = g.path[0][0] < s.bunk.w / 2 ? -1 : 1, xy = (f, a = f.at) => { const P = f.path; if (a < 0) { const [x, y] = d.foot(...P[0]); return top ? [x, y + a * FH] : [x + from * -a * CW, y]; } const i = Math.min(P.length - 1, Math.floor(a)), p = P[i], q = P[Math.min(P.length - 1, i + 1)], k = a - i; return d.foot(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); }, at0 = xy(g.foes[0], 0); d.aim(at0[0], at0[1] - 60, true);
  const size = kind === 'heavy' ? .52 : kind === 'thief' ? .4 : .43;
  d.foes = (c, stand, step) => {
    if (kind === 'dig') { const [x, y] = xy(g.foes[0], 0), X = x + from * 52; c.fillStyle = '#0a0605'; c.beginPath(); c.ellipse(X, y - 46, 34, 52, 0, 0, 7); c.fill(); }
    for (const q of g.guns) { const X = cellX(q.r.x), Y = cellY(q.r.y); if (q.k === 'gate') { const k = Math.max(0, q.hp) / (B.force(s, q.r) * 12 || 1); c.fillStyle = '#17100c'; c.fillRect(X + 12, Y + 6, 74, 9); c.fillStyle = k ? '#8fb0bc' : '#a8323a'; c.fillRect(X + 14, Y + 8, 70 * (k || 1), 5); if (!k) word(c, 'BROKEN IN', X + 49, Y + 68, 17, '#ffb8a8'); } if (q.went !== undefined && g.t - q.went < .4) { const k = 1 - (g.t - q.went) / .4, w = B.ROOMS[q.k].reach || 0, G = c.createRadialGradient(X + 49, Y + 90, 0, X + 49, Y + 90, 70 + w * CW); G.addColorStop(0, `rgba(${q.k === 'flood' ? '150,220,235' : '255,214,130'},${.8 * k})`); G.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = G; c.fillRect(X - w * CW, Y, CW * (w * 2 + 1), RH1); } }
    for (const { q, f, t: at } of g.shots) { if (g.t - at > .13 || !DOT[q.k]) continue; const [x, y] = xy(f), X = cellX(q.r.x) + B.ROOMS[q.k].w * CW / 2 - 7; if (Math.abs(y - cellY(q.r.y) - 119) > 40) continue; c.strokeStyle = DOT[q.k]; c.lineWidth = q.k === 'beam' ? 4 : 2; c.beginPath(); c.moveTo(X, cellY(q.r.y) + 58); c.lineTo(x, y - 42); c.stroke(); }
    g.foes.forEach((f, i) => { if (f.gone || f.at < -1) return; const [x, y] = xy(f), dx = xy(f, f.at + .1)[0] - x, still = f.held > 0 || f.stuck; stand(sprite(cast[i], { mood: 8 }, step(!still, d.t * quick + i)), x + (still ? Math.sin(d.t * 40) * 1.5 : 0) + bump[i] * 5, y, size, dx < -.5 ? -1 : 1); c.fillStyle = '#17100c'; c.fillRect(x - 17, y - 92, 34, 6); c.fillStyle = '#d8604e'; c.fillRect(x - 16, y - 91, 32 * Math.max(0, f.hp / f.max), 4); });
    for (const p of sparks) { const a = p.t / .28, r = (p.r || 13) * (.5 + a); const q = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); q.addColorStop(0, `rgba(255,246,216,${1 - a})`); q.addColorStop(.5, `rgba(243,184,78,${.8 * (1 - a)})`); q.addColorStop(1, 'rgba(243,184,78,0)'); c.fillStyle = q; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
  };
  return new Promise((ok) => {
    v.style.touchAction = 'none'; const tap = (e) => { const b = v.getBoundingClientRect(), x = d.x + (e.clientX - b.left - d.w / 2) / d.z, y = d.y + (e.clientY - b.top - d.h / 2) / d.z; let best = -1, near = 58; g.foes.forEach((f, i) => { if (f.gone || f.at < -.6) return; const [a, c] = xy(f), q = Math.hypot(a - x, c - 45 - y); if (q < near) { near = q; best = i; } }); sparks.push({ x, y, t: 0, r: best < 0 ? 6 : 16 }); if (best >= 0) { B.hit(g, best); bump[best] = 1; } };
    if (!only) v.addEventListener('pointerdown', tap); let zap = 0;
    d.tick = (dt) => {
      const was = g.foes.map((f) => f.hp); for (let i = 0; i < quick; i++) B.stepRaid(g, dt); for (const p of sparks) p.t += dt; for (let i = sparks.length; i--;) if (sparks[i].t > .28) sparks.splice(i, 1); let lead = null; zap -= dt;
      g.foes.forEach((f, i) => { bump[i] *= .8; if (f.gone) return; if (was[i] - f.hp > .01 && zap < 0) { zap = .1; const [x, y] = xy(f); sparks.push({ x: x + (i % 3) * 6 - 6, y: y - 48, t: 0, r: 8 }); } if (!lead || (lead.fake && !f.fake) || (f.fake === lead.fake && f.path.length - f.at < lead.path.length - lead.at)) lead = f; }); if (lead) { const [x, y] = xy(lead, Math.max(0, lead.at)), k = calm() ? 1 : 1 - .01 ** (dt * Math.min(2, quick)); d.x += (x - d.x) * k; d.y += (y - 60 - d.y) * k; d.clamp(); }
      left.textContent = g.through ? `${g.through} got in` : `${g.foes.filter((f) => !f.gone).length} left`; if (g.over) { d.stop = true; v.removeEventListener('pointerdown', tap); d.paint(); setTimeout(() => ok(g), 500); }
    }; d.go();
  });
}
