import { COURT, DIFFICULTY, clamp } from './constants.js';
import { Renderer } from './render.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { haptic, hapticWin, setHaptics, initNative, isNative } from './native.js';

const $ = (id) => document.getElementById(id);
const view = new Renderer($('c'));
const sound = new Sound();

// Touch devices get the thumb controls; a mouse or keyboard switches back.
let touchMode = isNative || matchMedia('(pointer: coarse)').matches;
const setTouch = (on) => { touchMode = on; document.body.classList.toggle('touch', on); };
setTouch(touchMode);

// ---------- HUD ----------
let bannerTimer = 0, qTimer = 0, toastTimer = 0;
const hud = {
  update(g) {
    $('pH').textContent = g.score.human; $('pA').textContent = g.score.ai;
    $('gH').textContent = g.games.human; $('gA').textContent = g.games.ai;
    $('srvH').classList.toggle('on', g.server === 'human');
    $('srvA').classList.toggle('on', g.server === 'ai');
    $('cpuName').textContent = g.D.name;
  },
  call(sc, who, alert) {
    $('callSc').textContent = sc; $('callWho').textContent = who; $('callAl').textContent = alert;
    $('callHint').textContent = who === 'Your serve'
      ? (touchMode ? 'Tap Drive for pace or Dink for a safe serve. Drag to aim.' : 'Click to drive it or right-click for a safe serve')
      : '';
  },
  speed(mps) { $('spd').textContent = Math.round(mps * 2.237); },
  rally(n) { $('ral').textContent = n; },
  quality(q, type) {
    const [txt, col] = q > 0.85 ? ['PERFECT', 'var(--ball)'] : q > 0.62 ? ['GOOD', '#7fe0d6'] : q > 0.38 ? ['OK', '#cfd9e8'] : ['STRETCHED', '#ff8a8a'];
    const el = $('q'); el.textContent = `${txt} ${type === 'soft' ? 'touch' : type}`; el.style.color = col;
    el.classList.add('on'); qTimer = 0.9;
  },
  banner(t, s, good) {
    $('bT').textContent = t; $('bS').textContent = s;
    $('banner').className = `banner on ${good ? 'good' : 'bad'}`; bannerTimer = 1.9;
  },
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastTimer = 3.2; },
  over(won, g) {
    $('oT').textContent = won ? 'Match won' : 'Match lost';
    $('oS').textContent = `${won ? 'You beat' : 'You fell to'} the ${g.D.name} opponent, ${g.games.human}–${g.games.ai} in games.`;
    const st = [
      [g.stats.longest, 'longest rally'],
      [g.stats.winners, 'your winners & aces'],
      [g.stats.errors, 'your errors'],
      [Math.round(g.stats.topSpeed * 2.237), 'fastest ball, mph'],
    ];
    $('oStats').innerHTML = st.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
    $('over').hidden = false;
    if (won) hapticWin();
  },
};

const fx = {
  shake: (a) => { view.shake = Math.max(view.shake, a); },
  mark: (x, z, c) => view.mark(x, z, c),
  cheer: (l) => { view.excite = Math.max(view.excite, l); },
  haptic,
  won: () => haptic('LIGHT'),
};

const game = new Game(hud, sound, fx);
game.D = DIFFICULTY.club;
const rigH = view.makeRig(0x2ec4b6, 0x1d2433);
const rigA = view.makeRig(0xe5484d, 0x22252b, 0xb98463);

// ---------- menus ----------
const choice = { diff: 'club', points: 11, games: 3, assist: true, haptics: true };
try { Object.assign(choice, JSON.parse(localStorage.getItem('pb-settings') || '{}')); } catch {}
const opts = (row, key, list) => {
  const el = $(row);
  list.forEach(([val, label]) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = label; b.id = `${key}-${val}`;
    b.setAttribute('aria-pressed', String(choice[key] === val));
    b.onclick = () => {
      choice[key] = val;
      el.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    };
    el.appendChild(b);
  });
};
opts('diffRow', 'diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name]));
opts('ptsRow', 'points', [[11, '11'], [15, '15'], [21, '21']]);
opts('gmsRow', 'games', [[1, 'Single game'], [3, 'Best of 3']]);
$('assist').checked = choice.assist !== false;
$('haptics').checked = choice.haptics !== false;

function begin() {
  sound.init();
  choice.assist = $('assist').checked;
  choice.haptics = $('haptics').checked;
  setHaptics(choice.haptics);
  try { localStorage.setItem('pb-settings', JSON.stringify(choice)); } catch {}
  for (const id of ['menu', 'over', 'pause', 'how']) $(id).hidden = true;
  game.start({ ...choice });
}
const toMenu = () => {
  for (const id of ['over', 'pause', 'how']) $(id).hidden = true;
  $('menu').hidden = false; game.state = 'menu';
};
$('go').onclick = begin;
$('again').onclick = begin;
$('menuBtn').onclick = toMenu;
$('quit').onclick = toMenu;
$('howBtn').onclick = () => { $('how').hidden = false; };
$('howClose').onclick = () => { $('how').hidden = true; };
const setPaused = (p) => {
  if (p && !['serve', 'rally', 'point'].includes(game.state)) return;
  if (p) { game.prevState = game.state; game.state = 'paused'; stick.active = null; releaseShots(); }
  else if (game.state === 'paused') game.state = game.prevState;
  $('pause').hidden = !p;
};
$('resume').onclick = () => setPaused(false);
$('pauseBtn').onclick = () => setPaused(game.state !== 'paused');
const syncMute = () => $('muteBtn').classList.toggle('off', sound.muted);
$('muteBtn').onclick = () => { sound.init(); sound.setMuted(!sound.muted); syncMute(); };
initNative({
  onPause: () => setPaused(true),
  onBack: () => { if (game.state === 'paused') setPaused(false); else if ($('menu').hidden) setPaused(true); },
});

const portrait = matchMedia('(orientation: portrait) and (max-width: 820px)');
portrait.addEventListener?.('change', () => { if (portrait.matches) setPaused(true); });

// ---------- keyboard & mouse ----------
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (touchMode && !isNative && /^[wasdjkl ]$|^arrow/.test(k)) setTouch(false);
  if (k === 'escape') { setPaused(game.state !== 'paused'); return; }
  if (k === 'm') { sound.setMuted(!sound.muted); syncMute(); }
  if (game.state === 'paused') return;
  if (k === 'j') game.input('drive');
  if (k === 'k') game.input('soft');
  if (k === 'l' || k === ' ') { game.input('lob'); e.preventDefault(); }
  if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('contextmenu', (e) => e.preventDefault());
const canvas = $('c');
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || game.state === 'paused') return;
  if (touchMode && !isNative) setTouch(false);
  game.input(e.button === 2 ? 'soft' : e.button === 1 ? 'lob' : 'drive');
});
let mouse = null;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  mouse = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 };
});
document.addEventListener('touchstart', () => { if (!touchMode) setTouch(true); sound.init(); }, { passive: true });

// ---------- touch: floating thumbstick ----------
const stick = { active: null, ox: 0, oy: 0, x: 0, y: 0 };
const stickEl = $('stick'), knob = stickEl.querySelector('i');
const STICK_R = 52;
const placeStick = (x, y) => { stickEl.style.left = `${x}px`; stickEl.style.top = `${y}px`; };
const homeStick = () => placeStick(Math.max(110, innerWidth * 0.13), innerHeight - Math.max(110, innerHeight * 0.26));
homeStick(); addEventListener('resize', homeStick);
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
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
  stick.x = dx / STICK_R; stick.y = dy / STICK_R;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  stickEl.classList.toggle('sprint', d > STICK_R * 1.15);
  stick.sprint = d > STICK_R * 1.15;
});
const stickUp = (e) => {
  if (e.pointerId !== stick.active) return;
  stick.active = null; stick.x = stick.y = 0; stick.sprint = false;
  knob.style.transform = ''; stickEl.classList.remove('on', 'sprint'); homeStick();
};
zone.addEventListener('pointerup', stickUp);
zone.addEventListener('pointercancel', stickUp);

// ---------- touch: shot buttons, drag to aim ----------
const shot = { id: null, el: null, sx: 0, sy: 0, dragged: false };
function releaseShots() {
  if (shot.el) shot.el.classList.remove('on');
  shot.id = null; shot.el = null;
}
for (const el of document.querySelectorAll('.sb')) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sound.init();
    if (game.state === 'paused') return;
    releaseShots();
    shot.id = e.pointerId; shot.el = el; shot.sx = e.clientX; shot.sy = e.clientY; shot.dragged = false;
    el.setPointerCapture(e.pointerId);
    el.classList.add('on');
    game.aim.manual = false; // smart aim unless the player drags
    haptic('LIGHT');
    shot.type = el.dataset.shot;
    // serving waits for release so the player can aim the serve first
    if (game.state !== 'serve') game.input(shot.type);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== shot.id) return;
    const dx = e.clientX - shot.sx, dy = e.clientY - shot.sy;
    if (Math.hypot(dx, dy) < 12 && !shot.dragged) return;
    shot.dragged = true;
    const sx = clamp(dx / 90, -1, 1), sy = clamp(dy / 90, -1, 1);
    // left/right picks the line; up is deeper, down is shorter
    const base = shot.type === 'soft' ? 1.4 : COURT.HL - 1.3;
    const span = shot.type === 'soft' ? 0.8 : 2.6;
    const serveBox = game.state === 'serve' ? -Math.sign(game.serveX) : 0;
    let x = sx * (COURT.HW - 0.35);
    if (serveBox) x = serveBox * (0.4 + (sx * serveBox + 1) / 2 * (COURT.HW - 0.8));
    let z = clamp(base - sy * span, 0.6, COURT.HL - 0.3);
    if (serveBox) z = clamp(COURT.HL - 1.4 - sy * 1.4, COURT.NVZ + 0.6, COURT.HL - 0.3);
    game.aim.x = x; game.aim.z = -z; game.aim.manual = true;
  });
  const up = (e) => {
    if (e.pointerId !== shot.id) return;
    if (game.state === 'serve' && game.server === 'human') game.input(shot.type);
    releaseShots();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', () => releaseShots());
}

function moveDir() {
  if (touchMode && stick.active !== null) {
    // screen up is toward the net
    return { x: stick.x, z: stick.y };
  }
  let x = 0, z = 0;
  if (keys.has('w') || keys.has('arrowup')) z -= 1;
  if (keys.has('s') || keys.has('arrowdown')) z += 1;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  const l = Math.hypot(x, z) || 1;
  return { x: x / l, z: z / l };
}

function updateAim() {
  if (touchMode || !mouse) return;
  const p = view.pick(mouse.x, mouse.y);
  if (!p) return;
  game.aim.x = clamp(p.x, -COURT.HW - 1, COURT.HW + 1);
  game.aim.z = clamp(p.z, -COURT.HL - 1, -0.4);
  game.aim.manual = true;
}

// ---------- loop ----------
const DT = 1 / 240;
let acc = 0, last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; clock += dt;
  updateAim();
  acc += dt;
  const dir = moveDir();
  const sprint = touchMode ? !!stick.sprint : keys.has('shift');
  while (acc >= DT) { game.step(DT, dir, sprint); acc -= DT; }

  for (const a of [game.human, game.ai]) {
    const base = a.side > 0 ? Math.PI : 0;
    const dx = game.ball.p.x - a.pos.x;
    a.heading = base + clamp(dx * 0.12, -0.5, 0.5) * (a.side > 0 ? -1 : 1);
  }
  view.poseRig(rigH, game.human, dt);
  view.poseRig(rigA, game.ai, dt);

  const r = view.reticle;
  const humanServe = game.state === 'serve' && game.server === 'human';
  const t = humanServe ? game.serveTarget() : game.aim.manual ? game.aim : game.autoTarget('drive');
  r.visible = humanServe || (game.state === 'rally' && game.aim.manual && (!touchMode || shot.dragged));
  r.position.x = t.x; r.position.z = t.z;
  r.material.color.setHex(game.buffer ? 0xdfff2e : 0xff7a1a);
  const pv = game.preview;
  view.preview.visible = !!(game.settings.assist && pv && game.state === 'rally' && game.rally.last === 'ai' && game.rally.bounces === 0);
  if (pv) view.preview.position.set(pv.x, 0.011, pv.z);

  $('stam').style.width = `${game.human.stamina * 100}%`;
  $('stam').style.background = game.human.stamina < 0.3 ? 'var(--cpu)' : 'var(--you)';
  $('kit').classList.toggle('on', game.state === 'rally' && Math.abs(game.human.pos.z) < COURT.NVZ);
  $('lib').classList.toggle('on', game.state === 'rally' && game.rally.last === 'ai' && game.mustBounce());

  if ((bannerTimer -= dt) <= 0) $('banner').classList.remove('on');
  if ((qTimer -= dt) <= 0) $('q').classList.remove('on');
  if ((toastTimer -= dt) <= 0) $('toast').classList.remove('on');
  if (game.state !== 'serve' && $('callSc').textContent) hud.call('', '', '');

  view.update(dt, clock, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = game;
