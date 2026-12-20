import { COURT, DIFFICULTY, clamp } from './constants.js';
import { Renderer } from './render.js';
import { Sound } from './audio.js';
import { Game } from './game.js';

const $ = (id) => document.getElementById(id);
const view = new Renderer($('c'));
const sound = new Sound();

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
    const b = $('banner'); b.className = `banner on ${good ? 'good' : 'bad'}`; bannerTimer = 1.9;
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
  },
};

const fx = {
  shake: (a) => { view.shake = Math.max(view.shake, a); },
  mark: (x, z, c) => view.mark(x, z, c),
  cheer: (l) => { view.excite = Math.max(view.excite, l); },
};

const game = new Game(hud, sound, fx);
const rigH = view.makeRig(0x2ec4b6, 0x1d2433);
const rigA = view.makeRig(0xe5484d, 0x22252b, 0xb98463);

// ---------- menu ----------
const choice = { diff: 'club', points: 11, games: 3 };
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
opts('ptsRow', 'points', [[11, '11 points'], [15, '15 points'], [21, '21 points']]);
opts('gmsRow', 'games', [[1, 'Single game'], [3, 'Best of 3']]);
if (choice.assist === false) $('assist').checked = false;

function begin() {
  sound.init();
  choice.assist = $('assist').checked;
  try { localStorage.setItem('pb-settings', JSON.stringify(choice)); } catch {}
  $('menu').hidden = true; $('over').hidden = true; $('pause').hidden = true;
  game.start({ ...choice });
}
$('go').onclick = begin;
$('again').onclick = begin;
$('menuBtn').onclick = () => { $('over').hidden = true; $('menu').hidden = false; game.state = 'menu'; };
const setPaused = (p) => {
  if (p && (game.state === 'menu' || game.state === 'over')) return;
  if (p) { game.prevState = game.state; game.state = 'paused'; }
  else if (game.state === 'paused') game.state = game.prevState;
  $('pause').hidden = !p;
};
$('resume').onclick = () => setPaused(false);
$('quit').onclick = () => { $('pause').hidden = true; game.state = 'menu'; $('menu').hidden = false; };

// ---------- input ----------
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'escape') { setPaused(game.state !== 'paused'); return; }
  if (k === 'm') sound.setMuted(!sound.muted);
  if (game.state === 'paused') return;
  if (k === 'j') game.input('drive');
  if (k === 'k') game.input('soft');
  if (k === 'l' || k === ' ') { game.input('lob'); e.preventDefault(); }
  if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
const canvas = $('c');
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (game.state === 'paused') return;
  game.input(e.button === 2 ? 'soft' : e.button === 1 ? 'lob' : 'drive');
});
let mouse = null;
canvas.addEventListener('mousemove', (e) => {
  mouse = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 };
});

function moveDir() {
  let x = 0, z = 0;
  if (keys.has('w') || keys.has('arrowup')) z -= 1;
  if (keys.has('s') || keys.has('arrowdown')) z += 1;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  const l = Math.hypot(x, z) || 1;
  return { x: x / l, z: z / l };
}

function updateAim() {
  if (!mouse) return;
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
  const sprint = keys.has('shift');
  while (acc >= DT) { game.step(DT, dir, sprint); acc -= DT; }

  // facing: turn slightly toward the ball
  for (const a of [game.human, game.ai]) {
    const base = a.side > 0 ? Math.PI : 0;
    const dx = game.ball.p.x - a.pos.x;
    a.heading = base + clamp(dx * 0.12, -0.5, 0.5) * (a.side > 0 ? -1 : 1);
  }
  view.poseRig(rigH, game.human, dt);
  view.poseRig(rigA, game.ai, dt);

  // reticle & helpers
  const r = view.reticle;
  const playing = game.state === 'rally' || game.state === 'serve';
  const t = game.state === 'serve' && game.server === 'human' ? game.serveTarget()
    : game.aim.manual ? game.aim : game.autoTarget('drive');
  r.visible = playing && game.aim.manual || (game.state === 'serve' && game.server === 'human');
  r.position.x = t.x; r.position.z = t.z;
  r.material.color.setHex(game.buffer ? 0xdfff2e : 0xff7a1a);
  const pv = game.preview;
  view.preview.visible = !!(game.settings.assist && pv && game.state === 'rally' && game.rally.last === 'ai' && game.rally.bounces === 0);
  if (pv) view.preview.position.set(pv.x, 0.011, pv.z);

  $('stam').style.width = `${game.human.stamina * 100}%`;
  $('stam').style.background = game.human.stamina < 0.3 ? 'var(--cpu)' : 'var(--you)';
  const inKitchen = game.state === 'rally' && Math.abs(game.human.pos.z) < COURT.NVZ;
  $('kit').classList.toggle('on', inKitchen);
  $('lib').classList.toggle('on', game.state === 'rally' && game.rally.last === 'ai' && game.mustBounce());

  if ((bannerTimer -= dt) <= 0) $('banner').classList.remove('on');
  if ((qTimer -= dt) <= 0) $('q').classList.remove('on');
  if ((toastTimer -= dt) <= 0) $('toast').classList.remove('on');
  if (game.state !== 'serve') hud.call('', '', '');

  view.update(dt, clock, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

game.D = DIFFICULTY.club;
window.__game = game;
