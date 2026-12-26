// The bunker: what you can do with the rooms under your headquarters, and the raid that comes down the ladder. ui/deep.js paints it.
import * as C from '../engine/config.js';
import * as L from '../engine/life.js';
import * as B from '../engine/bunker.js';
import * as U from '../engine/turf.js';
import { sprite } from './cast.js';
import { who } from './trade.js';
import { nice } from './crew.js';
import { rig } from './games.js';
import { Deep, CW, FH, cellX, cellY, onArt, thumb } from './deep.js';

const { usd } = L, pc = (x) => Math.round(x * 100) + '%', low = (x) => x.charAt(0).toLowerCase() + x.slice(1), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const name = (k) => B.ROOMS[k].name, act = (a, v, t, off, cls = '') => `<button class="${cls}" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
/** Invisible buttons that lie over the painting, in its own units. */
const over = (k, x, y, a, v, label, off, cls = '') => `<button class="spot ${cls}" style="left:${cellX(x)}px;top:${cellY(y)}px;width:${(k === 'shaft' ? 1 : B.ROOMS[k].w) * CW - 14}px" data-act="${a}" data-v="${v}" ${off ? 'disabled' : ''} aria-label="${label}"></button>`;
let ghosts = [];

const OPEN = { lab: ['jobs', 'See today’s work'], arms: ['jobs', 'See today’s work'], plan: ['heist', 'Plan a heist'], office: ['rackets', 'See the rackets'], shop: ['rackets', 'See the rackets'], radio: ['rackets', 'See the rackets'], ready: ['force', 'Your units'], bench: ['force', 'Your units'], kennel: ['force', 'Your units'], records: ['force', 'Your units'], server: ['force', 'Your units'], cells: ['case', 'The case'] };
const WHY = { gate: 'Raiders stop here and work on the door.', guard: 'They shoot at anybody within three rooms. They also take districts for you.', cams: 'Fewer raids find you, and fewer busts.', dogs: 'They go for anybody within three rooms.', gun: 'It fires at anybody within three rooms.', gas: 'Raiders walk through it at half speed, and it hurts all the way.', zap: 'One large shock for everybody who crosses it.', decoy: 'Raiders stop to rob it. It takes them a while to read the covers.' };
function what(s, r) {
  const R0 = B.ROOMS[r.k], on = B.route(s).some((c) => c[2] === r), f = B.force(s, r); if (r.hurt) return R0.cat === 'ops' ? 'Broken. Whatever runs in here makes half until it is mended.' : R0.cat === 'def' ? 'Broken. It does nothing until it is mended.' : 'Broken. It does half its job until it is mended.';
  if (R0.gives) { const u = B.supply(s)[R0.gives]; return `Gives ${u.got} ${{ power: 'power', air: 'air', crew: 'crew' }[R0.gives]}, and ${u.used} is in use.`; }
  if (r.k === 'vault') return `If raiders reach it, ${pc(B.kept(s))} of what they came for stays put.`; if (r.k === 'count') return `Washes up to ${usd(B.washes(s))} of dirty cash every Monday and keeps ${pc(B.FEE)}.`; if (r.k === 'stock') return `You can hold ${pc(.25 * r.lv)} more product before the police start to notice.`;
  if (R0.cat === 'def' && r.k !== 'cams') return `${WHY[r.k]} <b>Worth ${Math.round(f * (on ? 1 : B.OFF))} strength${on ? ', on the way to the vault' : `. It would be ${f} on the way to the vault`}.</b>`;
  return WHY[r.k] || R0.line;
}
const bars = (s) => { const u = B.supply(s); return `<div class="supply">${[['power', 'Power'], ['air', 'Air'], ['crew', 'Crew']].map(([k, n]) => `<div class="${u[k].used >= u[k].got ? 'full' : ''}"><b>${n}</b><span>${u[k].used} of ${u[k].got}</span><i><u style="width:${Math.min(100, u[k].used / Math.max(1, u[k].got) * 100)}%"></u></i></div>`).join('')}<div><b>Defense</b><span>${U.defence(s)}</span></div></div>`; };
/** sel.bk says what the sheet under the picture is about: '' nothing, r:id a room, b:cat what to build, p:key where to put it, m:id where to move it. */
export function bunker(s, sel) {
  let [m, v] = String(sel.bk || '').split(':'); let r = 'rm'.includes(m) && m ? s.bunk.rooms.find((q) => q.id === +v) : null; if ((m === 'r' || m === 'm') && !r) m = ''; const cash = B.purse(s), pocket = s.bureau ? ` You have ${nice(s.bureau.budget)} of the bureau’s money to spend first.` : '';
  let spots = '', body, foot; ghosts = [];
  if (m === 'p' || m === 'm') {
    const k = m === 'p' ? v : r.k, list = B.spots(s, k, m === 'm' ? r : undefined).filter(([x, y]) => !r || x !== r.x || y !== r.y), n = k === 'shaft' ? 'ladder' : name(k).toLowerCase();
    spots = list.map(([x, y]) => { const c = m === 'p' ? B.digCost(s, k, y) : B.moveCost(s, r, y); ghosts.push({ k, x, y, can: cash >= c, text: nice(c) }); return over(k, x, y, m === 'p' ? 'bkbuild' : 'bkplace', `${m === 'p' ? k : r.id}:${x}:${y}`, `Here, ${usd(c)}`, cash < c, 'ghost'); }).join('');
    body = `<div class="detail"><h3>${m === 'p' ? 'Where does the ' + n + ' go' : 'Move the ' + n}?</h3><p>${list.length ? `Tap a marked space. Deeper rock costs more to dig.${k === 'shaft' ? ' Rooms on a new floor need a ladder beside them.' : ''}` : 'Nowhere fits it now. Dig a ladder down, or widen the bunker.'}</p></div>`; foot = act('bkpick', m === 'p' ? 'b:' + (k === 'shaft' ? 'util' : B.ROOMS[k].cat) : 'r:' + r.id, 'Back', false, 'pale') + (list.length || k === 'shaft' ? '' : act('bkpick', 'p:shaft', 'Dig a ladder', !!B.noBuild(s, 'shaft'), 'main'));
  } else if (m === 'b') {
    const cat = B.CATS[v] ? v : 'ops', list = [...B.offered(s, cat), ...(cat === 'util' ? ['shaft'] : [])];
    body = `<div class="tabs2 three">${Object.entries(B.CATS).map(([k, n]) => `<button data-act="bkpick" data-v="b:${k}" aria-pressed="${k === cat}">${n}<small>${s.bunk.rooms.filter((q) => B.ROOMS[q.k].cat === k).length} of ${B.offered(s, k).length}</small></button>`).join('')}</div><div class="picks bk">${list.map((k) => { const sh = k === 'shaft', no = B.noBuild(s, k), y = sh ? 0 : 3 * (B.ROOMS[k].min || 0), c = B.digCost(s, k, y), u = sh ? null : B.ROOMS[k].use; return `<button data-act="bkpick" data-v="p:${k}" ${no ? 'disabled' : ''}><canvas class="thumb" data-room="${k}" width="300" height="150"></canvas><b>${sh ? 'Ladder' : name(k)}<i>${no === 'You have one.' ? 'Built' : `from ${nice(c)}`}</i></b><small>${no && no !== 'You have one.' ? no : sh ? 'Down to the next floor, or up from it.' : B.ROOMS[k].line}${!no && u && (u[0] || u[1]) ? ` Uses ${[u[0] && `${u[0]} power`, u[1] && `${u[1]} crew`].filter(Boolean).join(', ')}.` : ''}</small></button>`; }).join('')}</div>`; foot = act('bkpick', '', 'Back', false, 'pale');
  } else if (m === 'r') {
    const R0 = B.ROOMS[r.k], lv = B.levelOf(s, r), c = B.upCost(s, r), use = B.inUse(s, r), o = OPEN[r.k], next = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv + 1] : null, now = R0.key ? (C.TRADE[R0.key] || C.COMPOUND[R0.key]).steps[lv].name : `Level ${lv}`;
    body = `<div class="detail"><h3>${R0.name}<i>${now}</i></h3><p>${what(s, r)}</p>${!r.hurt && c ? `<p class="soft">Next: ${next ? low(next.name) : R0.more ? `level ${lv + 1}, ${R0.more}` : `level ${lv + 1}`}, ${usd(c)}.</p>` : ''}<div class="acts">${r.hurt ? '' : act('bkpick', 'm:' + r.id, 'Move it', false, 'pale')}${use ? '' : act('bkfill', r.id, `Fill it in, get ${nice(B.worth(s, r))}`, false, 'pale')}${r.k === 'gate' || r.k === 'guard' ? act('bkopen', 'turf', 'Turf', !!s.bureau, 'pale') : ''}</div></div>`;
    foot = act('bkpick', '', 'Back', false, 'pale') + (o && !r.hurt ? act('bkopen', o[0], r.k === 'lab' && !s.ops.drug ? 'Choose a product' : r.k === 'arms' && !s.ops.gun ? 'Start dealing' : o[1], false, c ? 'pale' : 'main') : '') + (r.hurt ? act('bkmend', r.id, `Mend it, ${nice(B.mendCost(s, r))}`, cash < B.mendCost(s, r), 'main') : c ? act('bkraise', r.id, `Improve, ${nice(c)}`, cash < c || (r.k === 'lab' && !s.ops.drug), 'main') : '');
  } else {
    const p = U.raidChance(s), wide = B.wideCost(s), broke = s.bunk.rooms.filter((q) => q.hurt).length, path = B.route(s).length - 1;
    const talk = !s.bunk.seen ? `<p><b>${s.bureau ? 'The bureau' : 'Everything crooked'} works down here now.</b> Each operation needs its own room, joined to a ladder or another room. Raiders come down the ladder for the vault, so keep defenses in their way.${pocket}</p>` : p || broke ? `<p>${broke ? `<b class="red-t">${broke} room${broke > 1 ? 's' : ''} broken.</b> ` : ''}${p ? `About a ${pc(p)} chance of a raid each week. They pass ${path} step${path > 1 ? 's' : ''} on the way to the vault.` : ''}</p>` : '';
    body = bars(s) + talk;
    foot = act('bkpick', 'b:ops', 'Build', false, 'main') + (wide ? act('bkwide', '', `Dig wider, ${nice(wide)}`, cash < wide, 'pale') : '') + (s.saga.ch < 6 ? act('bkdeep', '', 'Dig deeper', false, 'pale') : '');
  }
  return [s.saga.ch > 1 ? 'Headquarters' : 'Under the garage', `<div class="deep"><div class="spots">${s.bunk.rooms.map((q) => over(q.k, q.x, q.y, 'bkpick', 'r:' + q.id, name(q.k) + (q.hurt ? ', broken' : ''), !!ghosts.length)).join('')}${spots}</div><div class="deepzoom"><button data-z="1.5" aria-label="Closer">+</button><button data-z=".667" aria-label="Further away">−</button></div></div><div class="under-low">${body}</div>`, foot];
}

// ---- one camera, kept from one drawing to the next
let D = null;
export function mounted(root, s, sel, look) {
  const v = root.querySelector('.deep'); if (!v) return; const fresh = !D || D.s.id !== s.id || !D.live; if (fresh) { D = new Deep(s); D.live = true; } D.s = s; D.look = look; D.ghosts = ghosts; const [m, id] = String(sel.bk || '').split(':'), r = 'rm'.includes(m) && m ? s.bunk.rooms.find((q) => q.id === +id) : null, was = D.on; D.on = r ? r.id : 0;
  v.prepend(D.cv); D.fit(); const spots = v.querySelector('.spots'); D.after = () => { spots.style.transform = `translate(${D.w / 2 - D.x * D.z}px,${D.h / 2 - D.y * D.z}px) scale(${D.z})`; };
  onArt(() => { D.go(); for (const f of paints) f(); }); const paints = [...root.querySelectorAll('.thumb')].map(thumb);
  if (r && D.on !== was) { const w = B.ROOMS[r.k].w; D.walk(r.x + (w > 2 ? 1 : r.x < B.SHAFT ? w - 1 : 0), r.y); D.aim(cellX(r.x) + w * CW / 2, cellY(r.y) + 64); }
  else if (ghosts.length) { const near = ghosts.map((g) => [Math.hypot(cellX(g.x) - D.x, cellY(g.y) - D.y), g]).sort((a, b) => a[0] - b[0])[0][1], X = cellX(near.x) + (near.k === 'shaft' ? 1 : B.ROOMS[near.k].w) * CW / 2, Y = cellY(near.y) + 64; if (Math.abs(X - D.x) > D.w / 2 / D.z - 110 || Math.abs(Y - D.y) > D.h / 2 / D.z - 110) D.aim(X, Y); }
  drag(v); new ResizeObserver(() => { if (v.isConnected && v.clientWidth) { D.fit(); D.paint(); D.after(); } }).observe(v); D.old = 0; D.paint(); D.after(); D.go();
}
/** You went back up: next time starts at the ladder again. */
export const closed = () => { if (D) D.live = false; };
function drag(v) {
  const at = new Map(); let far = 0, gap = 0; const mid = () => { const p = [...at.values()]; return [Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; };
  v.onpointerdown = (e) => { if (e.target.closest('.deepzoom')) return; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 1) far = 0; if (at.size === 2) { gap = mid()[0]; far = 99; } };
  v.onpointermove = (e) => { const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2) { const [g, x, y] = mid(), b = v.getBoundingClientRect(); D.zoom(g / (gap || g), x - b.left, y - b.top); gap = g; return; } far += Math.hypot(dx, dy); if (far > 7) { D.pan(dx, dy); if (!v.hasPointerCapture(e.pointerId)) try { v.setPointerCapture(e.pointerId); } catch { /* it already let go */ } } };
  v.onpointerup = v.onpointercancel = (e) => { at.delete(e.pointerId); }; v.onwheel = (e) => { e.preventDefault(); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { const b = v.getBoundingClientRect(); D.zoom(Math.exp(-e.deltaY * .0016), e.clientX - b.left, e.clientY - b.top); } else D.pan(-e.deltaX - (e.shiftKey ? e.deltaY : 0), 0); };
  v.addEventListener('click', (e) => { const z = e.target.closest('[data-z]'); if (z) { e.stopPropagation(); D.zoom(+z.dataset.z); return; } if (far > 7) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true);
}

// ---- a raid, played: they come down the ladder, and every tap is a shot
export function raidView(app, s, str, theirs) {
  if (rig.on) return Promise.resolve(1); const g = B.startRaid(s, str), n = g.foes.length, cast = g.foes.map((_, i) => ({ ...who(i * 3 + 2), hat: 'beanie' })), sparks = [], bump = g.foes.map(() => 0);
  app.innerHTML = `<div class="game raidgame"><header><div><h2>${theirs}</h2><p>Tap them before they reach the vault.</p></div><b class="tally2">${n} left</b></header><div class="deep"></div></div>`;
  const v = app.querySelector('.deep'), left = app.querySelector('.tally2'), d = new Deep(s); v.append(d.cv); d.fit(); d.z = Math.min(1.7, Math.max(1.35, d.w / (3.4 * CW))); onArt(() => {});
  const xy = (a) => { if (a < 0) return [cellX(B.SHAFT) + CW / 2 - 7, cellY(0) + 119 + a * FH]; const i = Math.min(g.path.length - 1, Math.floor(a)), p = g.path[i], q = g.path[Math.min(g.path.length - 1, i + 1)], f = a - i; return d.foot(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); }, at0 = xy(0); d.aim(at0[0], at0[1] - 60, true);
  d.foes = (c, stand, step) => {
    g.foes.forEach((f, i) => { if (f.gone || f.at < -1) return; const [x, y] = xy(f.at), dx = xy(f.at + .1)[0] - x; stand(sprite(cast[i], { mood: 8 }, step(f.held <= 0, d.t + i)), x + (f.held > 0 ? Math.sin(d.t * 40) * 1.5 : 0) + bump[i] * 5, y, .43, dx < -.5 ? -1 : 1); c.fillStyle = '#17100c'; c.fillRect(x - 17, y - 92, 34, 6); c.fillStyle = '#d8604e'; c.fillRect(x - 16, y - 91, 32 * Math.max(0, f.hp / f.max), 4); });
    for (const p of sparks) { const a = p.t / .28, r = (p.r || 13) * (.5 + a); const q = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); q.addColorStop(0, `rgba(255,246,216,${1 - a})`); q.addColorStop(.5, `rgba(243,184,78,${.8 * (1 - a)})`); q.addColorStop(1, 'rgba(243,184,78,0)'); c.fillStyle = q; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
  };
  return new Promise((ok) => {
    v.style.touchAction = 'none'; const tap = (e) => { const b = v.getBoundingClientRect(), x = d.x + (e.clientX - b.left - d.w / 2) / d.z, y = d.y + (e.clientY - b.top - d.h / 2) / d.z; let best = -1, near = 58; g.foes.forEach((f, i) => { if (f.gone || f.at < -.6) return; const [a, c] = xy(f.at), q = Math.hypot(a - x, c - 45 - y); if (q < near) { near = q; best = i; } }); sparks.push({ x, y, t: 0, r: best < 0 ? 6 : 16 }); if (best >= 0) { B.hit(g, best); bump[best] = 1; } };
    v.addEventListener('pointerdown', tap); let zap = 0;
    d.tick = (dt) => {
      const was = g.foes.map((f) => f.hp); B.stepRaid(g, dt); for (const p of sparks) p.t += dt; for (let i = sparks.length; i--;) if (sparks[i].t > .28) sparks.splice(i, 1); let lead = null; zap -= dt;
      g.foes.forEach((f, i) => { bump[i] *= .8; if (f.gone) return; if (was[i] - f.hp > .01 && zap < 0) { zap = .12; const [x, y] = xy(f.at); sparks.push({ x: x + (i % 3) * 6 - 6, y: y - 48, t: 0, r: 8 }); } if (!lead || f.at > lead.at) lead = f; }); if (lead) { const [x, y] = xy(Math.max(0, lead.at)), k = calm() ? 1 : 1 - .01 ** dt; d.x += (x - d.x) * k; d.y += (y - 60 - d.y) * k; d.clamp(); }
      left.textContent = g.through ? `${g.through} got in` : `${n - g.dead} left`; if (g.over) { d.stop = true; v.removeEventListener('pointerdown', tap); d.paint(); setTimeout(() => ok(g.score), 500); }
    }; d.go();
  });
}
