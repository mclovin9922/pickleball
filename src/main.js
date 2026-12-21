import { COURT, DIFFICULTY, clamp } from './constants.js';
import { Renderer } from './render.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { Net } from './net.js';
import { READY } from './athlete.js';
import { haptic, hapticWin, setHaptics, initNative, isNative } from './native.js';

// Inside the Claude app the page can be taller than the part that's on screen
// (the app's header pushes it down). Measure what's really visible and fit the
// whole game, canvas and controls, into that.
// When the app clips the page in a way the page can't see, the frame is as
// tall as the whole screen even though a header sits above it: then "Auto"
// assumes the header's height is lost at the bottom. Settings has a manual override.
const vis = { l: 0, t: 0, w: innerWidth, h: innerHeight };
let seen = { t: 0, l: 0, b: 0, r: 0 };
const FIT_CUT = { s: 0.12, m: 0.2, l: 0.28 };
function fitMode() { try { return JSON.parse(localStorage.getItem('pb-settings') || '{}').fit || 'auto'; } catch { return 'auto'; } }
function fitVisible(r) {
  if (r !== undefined) {
    const ok = r && r.width > 120 && r.height > 120;
    seen = ok ? { t: r.top, l: r.left, b: innerHeight - r.bottom, r: innerWidth - r.right } : { t: 0, l: 0, b: 0, r: 0 };
  }
  const c = { ...seen }, mode = fitMode();
  const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
  const fullTall = innerHeight >= Math.min(screen.width, screen.height) - 4 && innerWidth > innerHeight;
  let guess = 0;
  if (mode === 'auto' && framed && fullTall && matchMedia('(pointer: coarse)').matches) guess = innerHeight * 0.2;
  else if (FIT_CUT[mode]) guess = innerHeight * FIT_CUT[mode];
  if (mode !== 'full' || c.b > 0) c.b = Math.max(c.b, guess);
  for (const k in c) c[k] = Math.max(0, Math.round(c[k]));
  const st = document.documentElement.style;
  st.setProperty('--ct', `${c.t}px`); st.setProperty('--cl', `${c.l}px`);
  st.setProperty('--cb', `${c.b}px`); st.setProperty('--cr', `${c.r}px`);
  Object.assign(vis, { l: c.l, t: c.t, w: innerWidth - c.l - c.r, h: innerHeight - c.t - c.b });
  dispatchEvent(new Event('viewfit'));
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => fitVisible(es[es.length - 1].intersectionRect),
    { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
  io.observe(document.documentElement);
  addEventListener('resize', () => { io.unobserve(document.documentElement); io.observe(document.documentElement); });
} else fitVisible(null);
addEventListener('resize', () => fitVisible());

const $ = (id) => document.getElementById(id);
const savedGfx = (() => { try { return JSON.parse(localStorage.getItem('pb-settings') || '{}').gfx; } catch { return null; } })();
const view = new Renderer($('c'), savedGfx || (matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'));
const sound = new Sound();

let touchMode = isNative || matchMedia('(pointer: coarse)').matches;
const setTouch = (on) => { touchMode = on; document.body.classList.toggle('touch', on); };
setTouch(touchMode);

// ---------- HUD ----------
let bannerTimer = 0, qTimer = 0, toastTimer = 0;
const hud = {
  update(g) {
    $('pH').textContent = g.ref.score[0]; $('pA').textContent = g.ref.score[1];
    $('gH').textContent = g.ref.games[0]; $('gA').textContent = g.ref.games[1];
    $('srvH').classList.toggle('on', g.ref.server === 0);
    $('srvA').classList.toggle('on', g.ref.server === 1);
    $('cpuName').textContent = g.names[1];
  },
  call(sc, who, alert) {
    $('callSc').textContent = sc; $('callWho').textContent = who; $('callAl').textContent = alert;
    $('callHint').textContent = who === 'Your serve'
      ? (touchMode ? 'Touch the pad, pull down for power, push toward the box to aim, lift to serve' : 'Press, drag down for power, then toward the box to aim, release to serve')
      : '';
  },
  speed(mps) { $('spd').textContent = Math.round(mps * 2.237); },
  rally(n) { $('ral').textContent = n; },
  quality(off, sp) {
    const [txt, col] = off < 0.3 ? ['SWEET SPOT', 'var(--ball)'] : off < 0.62 ? ['CLEAN', '#7fe0d6'] : off < 0.88 ? ['OFF-CENTRE', '#cfd9e8'] : ['EDGE!', '#ff8a8a'];
    const el = $('q'); el.textContent = `${txt} · ${Math.round(sp * 2.237)} mph`; el.style.color = col;
    el.classList.add('on'); qTimer = 0.9;
  },
  banner(t, s, good) {
    $('bT').textContent = t; $('bS').textContent = s;
    $('banner').className = `banner on ${good ? 'good' : 'bad'}`; bannerTimer = 2;
  },
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastTimer = 3.4; },
  over(won, g, extra = '') {
    $('oT').textContent = won ? 'Match won' : 'Match lost';
    $('oS').textContent = `${won ? 'You beat' : 'You fell to'} ${g.names[1]}, ${g.ref.games[0]}–${g.ref.games[1]} in games. ${extra}`;
    const st = [
      [g.ref.stats.longest, 'longest rally'],
      [g.ref.stats.winners[0], 'your winners & aces'],
      [g.ref.stats.errors[0], 'your errors'],
      [Math.round(g.topSpeed * 2.237), 'fastest ball, mph'],
    ];
    $('oStats').innerHTML = st.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
    $('over').hidden = false;
    if (won) hapticWin();
  },
};

const bodies = [
  view.makeBody({ shirt: 0x2ec4b6, shorts: 0x1d2433, skin: 0xe0b48f, paddle: 0x2ec4b6 }),
  view.makeBody({ shirt: 0xe5484d, shorts: 0x22252b, skin: 0xb98463, paddle: 0xe5484d }),
];
bodies[0].setFacing(1); bodies[1].setFacing(-1);

const fx = {
  shake: (a) => { view.shake = Math.max(view.shake, a); },
  mark: (x, z, c) => view.mark(x, z, c),
  cheer: (l) => { view.excite = Math.max(view.excite, l); },
  recoil: (i, sp) => bodies[i].recoil(game.players[i], sp),
  haptic,
  won: () => haptic('LIGHT'),
};

const game = new Game(hud, sound, fx);

// ---------- menus ----------
const choice = { diff: 'club', points: 11, games: 3, tracking: 'full', assist: true, haptics: true, name: '', server: '' };
try { Object.assign(choice, JSON.parse(localStorage.getItem('pb-settings') || '{}')); } catch {}
const save = () => { try { localStorage.setItem('pb-settings', JSON.stringify(choice)); } catch {} };
const opts = (row, key, list, onChange) => {
  const el = $(row);
  list.forEach(([val, label]) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = label; b.id = `${key}-${val}`;
    b.setAttribute('aria-pressed', String(choice[key] === val));
    b.onclick = () => {
      choice[key] = val;
      el.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      if (onChange) { save(); onChange(val); }
    };
    el.appendChild(b);
  });
};
opts('diffRow', 'diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name]));
opts('ptsRow', 'points', [[11, '11'], [15, '15'], [21, '21']]);
opts('gmsRow', 'games', [[1, 'Single game'], [3, 'Best of 3']]);
opts('trkRow', 'tracking', [['full', 'Full'], ['light', 'Light'], ['off', 'Off']]);
if (!choice.gfx) choice.gfx = savedGfx || (matchMedia('(pointer: coarse)').matches ? 'medium' : 'high');
opts('gfxRow', 'gfx', [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], (v) => view.setQuality(v));
if (!choice.fit) choice.fit = 'auto';
const FITS = [['auto', 'Auto'], ['full', 'Full'], ['s', 'Raise'], ['m', 'More'], ['l', 'Most']];
const fitLabel = () => { $('fitCycle').textContent = `Screen fit: ${(FITS.find((f) => f[0] === choice.fit) || FITS[0])[1]}`; };
const setFit = (v) => {
  choice.fit = v; save(); fitVisible(); fitLabel();
  $('fitRow').querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o.id === `fit-${v}`)));
};
opts('fitRow', 'fit', FITS, setFit);
fitLabel();
$('fitCycle').onclick = () => setFit(FITS[(FITS.findIndex((f) => f[0] === choice.fit) + 1) % FITS.length][0]);
$('assist').checked = choice.assist !== false;
$('haptics').checked = choice.haptics !== false;
$('nameIn').value = choice.name || '';
const defaultServer = () => {
  if (location.protocol.startsWith('http') && /localhost|127\.0\.0\.1|^\d+\.\d+\.\d+\.\d+$/.test(location.hostname)) return `ws://${location.hostname}:8787`;
  return '';
};
$('srvIn').value = choice.server || defaultServer();

const panels = ['menu', 'over', 'pause', 'how', 'online'];
const show = (id) => panels.forEach((p) => { $(p).hidden = p !== id; });

function beginCpu() {
  sound.init();
  choice.assist = $('assist').checked;
  choice.haptics = $('haptics').checked;
  setHaptics(choice.haptics);
  save();
  leaveOnline();
  show(null);
  game.startCpu({ ...choice });
}
const toMenu = () => { leaveOnline(); show('menu'); game.state = 'menu'; };
$('go').onclick = beginCpu;
$('again').onclick = () => (game.mode === 'online' ? show('online') : beginCpu());
$('menuBtn').onclick = toMenu;
$('quit').onclick = toMenu;
$('howBtn').onclick = () => { $('how').hidden = false; };
$('howClose').onclick = () => { $('how').hidden = true; };
const setPaused = (p) => {
  if (game.mode === 'online') { if (!p) $('pause').hidden = true; else if (['serve', 'live', 'point', 'wait'].includes(game.state)) $('pause').hidden = false; return; }
  if (p && !['serve', 'live', 'point'].includes(game.state)) return;
  if (p) { game.prevState = game.state; game.state = 'paused'; stick.active = null; }
  else if (game.state === 'paused') game.state = game.prevState;
  $('pause').hidden = !p;
};
$('resume').onclick = () => setPaused(false);
$('pauseBtn').onclick = () => setPaused($('pause').hidden);
const syncMute = () => $('muteBtn').classList.toggle('off', sound.muted);
$('muteBtn').onclick = () => { sound.init(); sound.setMuted(!sound.muted); syncMute(); };
initNative({
  onPause: () => setPaused(true),
  onBack: () => { if (!$('pause').hidden) setPaused(false); else if ($('menu').hidden) setPaused(true); },
});
const portrait = matchMedia('(orientation: portrait) and (max-width: 820px)');
portrait.addEventListener?.('change', () => { if (portrait.matches) setPaused(true); });

// ---------- online ----------
let net = null;
const status = (t) => { $('netStatus').textContent = t; };
function leaveOnline() { if (net) { const n = net; net = null; n.close(); } }
async function ensureNet() {
  const name = $('nameIn').value.trim().slice(0, 16);
  const url = $('srvIn').value.trim();
  if (!name) { status('Pick a player name first.'); $('nameIn').focus(); return null; }
  if (!/^wss?:\/\//.test(url)) { status('Enter the match server address (starts with ws:// or wss://).'); $('srvIn').focus(); return null; }
  choice.name = name; choice.server = url; save();
  if (net) return net;
  status('Connecting…');
  const n = new Net({
    status,
    top: (list) => {
      $('board').innerHTML = list.length
        ? '<ol>' + list.map((r) => `<li>${esc(r.name)}: ${r.rating} (${r.wins}–${r.losses})</li>`).join('') + '</ol>'
        : '<p>No ranked matches yet.</p>';
    },
    start: (info) => { sound.init(); show(null); game.startOnline(n, info); },
    serve: (s) => { game.ref.score = s.score; game.ref.games = s.games; game.setupServe(s); },
    drop: (b) => game.remoteDrop(b),
    hit: (b, el) => game.remoteHit(b, el),
    ball: (b, el) => game.remoteHit(b, el),
    point: (r) => game.endPoint(r),
    end: (e) => {
      game.state = 'over';
      const why = e.reason === 'forfeit' ? (e.won ? 'Your opponent left.' : 'You left the match.') : '';
      hud.over(e.won, game, `${why} Rating ${e.rating} (${e.delta >= 0 ? '+' : ''}${e.delta}).`);
    },
    closed: () => {
      if (net !== n) return;
      net = null;
      if (game.mode === 'online' && game.state !== 'over') { game.state = 'menu'; show('online'); }
      status('Disconnected from the match server.');
    },
  });
  try { await n.connect(url, name); } catch (e) { status(e.message); return null; }
  net = n;
  return n;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
$('onlineBtn').onclick = () => { sound.init(); show('online'); status(''); };
$('onlineBack').onclick = () => { leaveOnline(); show('menu'); };
$('quickBtn').onclick = async () => { const n = await ensureNet(); n?.quick(); };
$('createBtn').onclick = async () => { const n = await ensureNet(); n?.create(); };
$('joinBtn').onclick = async () => {
  const c = $('codeIn').value.trim();
  if (c.length !== 4) { status('Room codes are 4 characters.'); return; }
  const n = await ensureNet(); n?.join(c);
};
$('boardBtn').onclick = async () => { const n = await ensureNet(); n?.leaderboard(); };

// ---------- input: keyboard & mouse ----------
const keys = new Set();
const ctl = { px: READY.px, py: READY.py, open: 0, hold: false, power: 0, aimX: 0 };
// A swing gesture in two parts. Pull down from where you touched to set the
// power (further = harder). The moment the finger turns and moves forward,
// the power is locked in and the rest of the swipe only aims: its direction
// from the turning point points across the other court.
const swipe = { x0: 0, y0: 0, px: 0, py: 0, x: 0, y: 0, pull: 0, aiming: false, dx: 0, dy: 0 };
function startSwipe(x, y) {
  Object.assign(swipe, { x0: x, y0: y, px: x, py: y, x, y, pull: 0, aiming: false, dx: 0, dy: 0, ox: x, oy: y });
  // a full pull is about a third of the screen, or as far as the screen's edge allows
  swipe.full = clamp(Math.min(vis.h * 0.3, vis.t + vis.h - y - 8), 60, 220);
  ctl.power = 0; ctl.aimX = 0; ctl.hold = true;
}
function moveSwipe(x, y, full) {
  swipe.x = x; swipe.y = y;
  if (!swipe.aiming) {
    // pulling back: the lowest point reached is the power
    if (y >= swipe.py) { swipe.py = y; swipe.px = x; }
    swipe.pull = Math.max(0, swipe.py - swipe.y0);
    ctl.power = clamp((swipe.pull - SWIPE_DEAD) / ((swipe.full || full) - SWIPE_DEAD), 0, 1) ** SWIPE_CURVE;
    if (swipe.py - y > SWIPE_TURN) swipe.aiming = true; // turned forward: power locked
  }
  if (swipe.aiming) {
    const dx = x - swipe.px, dy = y - swipe.py;
    // aim from the forward stroke's angle off straight up: about 35 degrees reaches a sideline
    if (Math.hypot(dx, dy) > 10) ctl.aimX = clamp(Math.atan2(dx, Math.max(-dy, 8)) / 0.62, -1, 1);
  }
  // the line drawn on the pad: the pull, then the forward stroke
  const ox = swipe.aiming ? swipe.px : swipe.x0, oy = swipe.aiming ? swipe.py : swipe.y0;
  swipe.ox = ox; swipe.oy = oy; swipe.dx = x - ox; swipe.dy = y - oy;
}
const SWIPE_DEAD = 6, SWIPE_CURVE = 1.3, SWIPE_TURN = 12;
const swipeFull = () => clamp(vis.h * 0.32, 90, 220);
const typing = () => document.activeElement?.tagName === 'INPUT';
addEventListener('keydown', (e) => {
  if (typing() || e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (touchMode && !isNative && /^[wasd]$|^arrow/.test(k)) setTouch(false);
  if (k === 'escape') { setPaused($('pause').hidden); return; }
  if (k === 'm') { sound.setMuted(!sound.muted); syncMute(); }
  if (k === ' ') { game.drop(0); e.preventDefault(); }
  if (k === 'shift') e.preventDefault();
  if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('contextmenu', (e) => e.preventDefault());
const canvas = $('c');
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (touchMode && !isNative) setTouch(false);
  if (e.button === 2) ctl.open = 1;
  else if (e.button === 0) startSwipe(e.clientX, e.clientY);
});
addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (e.button === 2) ctl.open = 0;
  if (e.button === 0 && ctl.hold) { ctl.hold = false; game.releaseServe(); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  // while the button is down the mouse swipes; otherwise it picks the stroke
  if (ctl.hold) { moveSwipe(e.clientX, e.clientY, swipeFull()); return; }
  ctl.px = clamp(((e.clientX - vis.l) / vis.w - 0.5) * 2.6, -1, 1);
  ctl.py = clamp((0.58 - (e.clientY - vis.t) / vis.h) * 2.8, -1, 1);
});
document.addEventListener('touchstart', () => { if (!touchMode) setTouch(true); sound.init(); }, { passive: true });

// ---------- touch: thumbstick (left) and paddle pad (right) ----------
const stick = { active: null, ox: 0, oy: 0, x: 0, y: 0, sprint: false };
const stickEl = $('stick'), knob = stickEl.querySelector('i');
const STICK_R = 52;
const placeStick = (x, y) => { stickEl.style.left = `${x - vis.l}px`; stickEl.style.top = `${y - vis.t}px`; };
const homeStick = () => placeStick(vis.l + Math.max(110, vis.w * 0.13), vis.t + vis.h - Math.max(110, vis.h * 0.26));
homeStick(); addEventListener('resize', homeStick); addEventListener('viewfit', () => { if (stick.active === null) homeStick(); });
const zone = $('stickZone');
zone.addEventListener('pointerdown', (e) => {
  if (stick.active !== null) return;
  stick.active = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
  zone.setPointerCapture(e.pointerId);
  placeStick(e.clientX, e.clientY); stickEl.classList.add('on');
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.active) return;
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
  const d = Math.hypot(dx, dy);
  stick.sprint = d > STICK_R * 1.15;
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
  stick.x = dx / STICK_R; stick.y = dy / STICK_R;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  stickEl.classList.toggle('sprint', stick.sprint);
});
const stickUp = (e) => {
  if (e.pointerId !== stick.active) return;
  stick.active = null; stick.x = stick.y = 0; stick.sprint = false;
  knob.style.transform = ''; stickEl.classList.remove('on', 'sprint'); homeStick();
};
zone.addEventListener('pointerup', stickUp);
zone.addEventListener('pointercancel', stickUp);

// The pad is four quadrants: left half backhand, right half forehand, top high, bottom low.
// With tracking off it's an absolute map of the paddle: where your thumb is, the paddle is.
const padZone = $('padZone'), padBox = $('padBox'), padDot = $('padDot'), padQ = $('padQ'), padLine = $('padLine');
let padId = null;
const padPick = (e) => {
  const r = padBox.getBoundingClientRect();
  ctl.px = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * 1.05;
  ctl.py = clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1) * 1.05;
};
padZone.addEventListener('pointerdown', (e) => {
  if (padId !== null) return;
  padId = e.pointerId; padZone.setPointerCapture(e.pointerId);
  sound.init();
  padPick(e); // where you touch down picks the stroke
  startSwipe(e.clientX, e.clientY);
});
padZone.addEventListener('pointermove', (e) => { if (e.pointerId === padId) moveSwipe(e.clientX, e.clientY, swipeFull()); });
const padUp = (e) => { if (e.pointerId === padId) { padId = null; ctl.hold = false; game.releaseServe(); } };
padZone.addEventListener('pointerup', padUp);
padZone.addEventListener('pointercancel', padUp);

function readInput(a) {
  const inp = a.input;
  if (touchMode && stick.active !== null) { inp.mx = stick.x; inp.mz = stick.y; inp.sprint = stick.sprint; }
  else {
    let x = 0, z = 0;
    if (keys.has('w') || keys.has('arrowup')) z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) z += 1;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    const l = Math.hypot(x, z) || 1;
    inp.mx = x / l; inp.mz = z / l; inp.sprint = keys.has('shift');
  }
  inp.px = ctl.px; inp.py = ctl.py; inp.open = ctl.open; inp.hold = ctl.hold; inp.power = ctl.power; inp.aimX = ctl.aimX;
}

// ---------- loop ----------
const DT = 1 / 240;
let acc = 0, last = performance.now(), clock = 0, previewTick = 0, preview = null;
function frame(now) {
  // online play must track real time; offline we clamp long frames instead
  const dt = Math.min(game.mode === 'online' ? 0.25 : 0.05, (now - last) / 1000);
  last = now; clock += dt;
  readInput(game.human);
  if (game.mode === 'online' && net) net.applyRemote(game.opp);
  acc += dt;
  while (acc >= DT) { game.step(DT); acc -= DT; }
  if (game.mode === 'online' && net && ['serve', 'live', 'point'].includes(game.state)) net.sendPose(game.human, game.t);

  bodies[0].update(dt, game.human);
  bodies[1].update(dt, game.opp);

  // aim line while it's your ball to hit: your serve, or a ball coming to you
  const me = game.human, R = game.ref.rally;
  const myBall = (game.state === 'serve' && game.setup?.server === 0) || (game.state === 'live' && R?.last === 1);
  // while you swipe: where a clean, on-time hit would land
  const serving = game.state === 'serve' && game.setup?.server === 0;
  if (myBall && ctl.hold && (me.aim || serving)) {
    if ((previewTick = (previewTick + 1) % 4) === 0) preview = serving ? game.servePreview() : me.previewLanding();
    const from = serving ? game.ball.p : { x: me.aim.x, z: me.paddle.p.z };
    if (preview) view.showShot(from.x, from.z, preview.x, preview.z, preview.net);
    else view.hideShot();
  } else { view.hideShot(); preview = null; }
  const pv = game.preview;
  view.preview.visible = !!(game.mode === 'cpu' && game.settings.assist && pv && game.state === 'live' && game.ref.rally.last === 1 && game.ref.rally.bounces === 0);
  if (pv) view.preview.position.set(pv.x, 0.011, pv.z);

  padDot.style.left = `${(clamp(ctl.px, -1, 1) + 1) * 50}%`;
  padDot.style.top = `${(1 - clamp(ctl.py, -1, 1)) * 50}%`;
  padDot.style.background = ctl.hold ? 'var(--ball)' : '';
  if (ctl.hold && touchMode) {
    const len = Math.hypot(swipe.dx, swipe.dy), r = padBox.getBoundingClientRect();
    padLine.style.display = 'block';
    padLine.style.left = `${(swipe.ox ?? swipe.x0) - r.left}px`; padLine.style.top = `${(swipe.oy ?? swipe.y0) - r.top}px`;
    padLine.style.width = `${len}px`;
    padLine.style.transform = `rotate(${Math.atan2(swipe.dy, swipe.dx)}rad)`;
    // pulling: yellow, red at full power; aiming: teal
    padLine.style.background = swipe.aiming ? 'var(--you)' : ctl.power >= 1 ? 'var(--cpu)' : 'var(--ball)';
    padDot.style.left = `${swipe.x0 - r.left}px`; padDot.style.top = `${swipe.y0 - r.top}px`;
  } else padLine.style.display = 'none';
  padQ.style.left = ctl.px >= 0 ? '50%' : '0';
  padQ.style.top = ctl.py > 0 ? '0' : '50%';
  const w = ctl.hold ? ctl.power : 0;
  $('wind').style.width = `${w * 100}%`;
  $('wind').style.background = w >= 1 ? 'var(--cpu)' : 'var(--ball)';
  $('stam').style.width = `${game.human.stamina * 100}%`;
  $('stam').style.background = game.human.stamina < 0.3 ? 'var(--cpu)' : 'var(--you)';
  const r = game.ref.rally;
  $('kit').classList.toggle('on', game.state === 'live' && Math.abs(game.human.pos.z) < COURT.NVZ);
  $('lib').classList.toggle('on', game.state === 'live' && r?.last === 1 && r.shots <= 2 && r.bounces === 0);

  if ((bannerTimer -= dt) <= 0) $('banner').classList.remove('on');
  if ((qTimer -= dt) <= 0) $('q').classList.remove('on');
  if ((toastTimer -= dt) <= 0) $('toast').classList.remove('on');
  if (game.state !== 'serve' && $('callSc').textContent) hud.call('', '', '');

  view.update(dt, clock, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = game;
