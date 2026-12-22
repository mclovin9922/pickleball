// Fencing: a side-on duel on a piste. The rules are in src/sports/fencing; this is the scene and the controls.
import * as THREE from 'three';
import { Ragdoll } from '../ragdoll.js';
import { makeCrowd, stands, updateCrowd } from '../gfx.js';
import { Bout, FENCE, dirOf, rightOf, zoneOf } from '../sports/fencing/bout.js';
import { FenceBot } from '../sports/fencing/bot.js';

const $ = (id) => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DT = 1 / 120;
const manual = new URLSearchParams(location.search).has('manual');

const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: manual });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d2433);
scene.fog = new THREE.Fog(0x1d2433, 28, 70);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 150);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.1));
const spot = new THREE.DirectionalLight(0xfff4dd, 2.4);
spot.position.set(-3, 9, 6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
Object.assign(spot.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 30 });
spot.shadow.bias = -0.0005; scene.add(spot, spot.target);

// the hall: a wooden floor, a round metal fencing ring, and stands on all four sides
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const ring = new THREE.Mesh(new THREE.CircleGeometry(FENCE.RADIUS + 0.4, 64), new THREE.MeshStandardMaterial({ color: 0x6f7b8a, metalness: 0.4, roughness: 0.45 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true; scene.add(ring);
const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
const rim = new THREE.Mesh(new THREE.RingGeometry(FENCE.RADIUS + 0.4, FENCE.RADIUS + 0.5, 64), white);
rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02; scene.add(rim);
const mid = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.96, 48), white); mid.rotation.x = -Math.PI / 2; mid.position.y = 0.02; scene.add(mid);
for (const x of [-FENCE.START, FENCE.START]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), white); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, 0); scene.add(m); }

const seats = [];
{
  const g = new THREE.Group(); scene.add(g);
  const mats = { step: new THREE.MeshStandardMaterial({ color: 0x8a94a2, roughness: 0.9 }), seat: new THREE.MeshStandardMaterial({ color: 0xc2383d, roughness: 0.7 }), rail: new THREE.MeshStandardMaterial({ color: 0xaab2bd }) };
  const R = FENCE.RADIUS + 4.5;
  const add = (o) => stands(g, seats, mats, { rows: 6, rowH: 0.6, rowD: 0.9, ...o });
  add({ cx: 0, cz: -R, along: 'x', len: 30, dir: -1 });
  add({ cx: 0, cz: R, along: 'x', len: 30, dir: 1 });
  add({ cx: -R, cz: 0, along: 'z', len: 30, dir: -1 });
  add({ cx: R, cz: 0, along: 'z', len: 30, dir: 1 });
}
const crowd = makeCrowd(scene, seats); // the crowd faces the middle of the ring

const TEAM = [
  { shirt: 0xf4f4f4, shorts: 0xf4f4f4, skin: 0xe0b48f, paddle: 0x2ec4b6, number: '1', avatar: 'pro' },
  { shirt: 0xf4f4f4, shorts: 0xf4f4f4, skin: 0xd9a07a, paddle: 0xc2383d, number: '9', avatar: 'pro' },
];
const bodies = TEAM.map((t) => new Ragdoll(scene, t));
bodies.forEach((b) => { b.noPad = true; });

// swords: the tip points down -z in the group, the group is turned to face the blade's direction
const steel = new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 0.9, roughness: 0.25 });
const swords = [0, 1].map((i) => {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.9, 6), steel);
  blade.rotation.x = Math.PI / 2; blade.position.z = -0.45; blade.castShadow = true;
  const guard = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: i ? 0xc2383d : 0x2ec4b6, metalness: 0.5, roughness: 0.4 }));
  guard.rotation.x = -Math.PI / 2; guard.position.z = -0.02;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  grip.rotation.x = Math.PI / 2; grip.position.z = 0.08;
  g.add(blade, guard, grip); scene.add(g); return g;
});

// ---------- game ----------
const S = { mode: 'menu', level: 0.3, bout: null, bot: null, seen: null, msgT: 0, parryFlash: 0 };
const inp = { fwd: 0, side: 0, sx: 0, sy: 0, slx: 0, sly: 0, off: false };
const ui = { off: false }, keys = { w: false, s: false, a: false, d: false, i: false, k: false, j: false, l: false, zl: false, zr: false, zb: false, zf: false };
let tNow = 0, excite = 0, last = null, acc = 0;
const camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), look = new THREE.Vector3();

function begin() {
  const seed = (Math.random() * 1e6) | 0;
  S.bout = new Bout(seed); S.bot = new FenceBot(S.bout, 1, S.level, seed);
  S.mode = 'bout'; S.seen = null; ui.off = false; stick.reset(); sword.reset(); slipS.reset();
  $('menu').classList.add('hide');
  for (const id of ['stL', 'stR', 'stS', 'bStance']) $(id).classList.remove('hide');
  $('sY').textContent = $('sC').textContent = '0';
  snapCamera();
}
function over() {
  S.mode = 'menu';
  for (const id of ['stL', 'stR', 'stS', 'bStance']) $(id).classList.add('hide');
  const w = S.bout.winner, b = S.bout;
  $('menu').classList.remove('hide');
  $('menu').querySelector('h1').textContent = w === 0 ? 'You win!' : 'CPU wins';
  $('menu').querySelector('p').textContent = `Final score ${b.score[0]} to ${b.score[1]}.`;
  $('mStart').textContent = 'Fence again';
}

class Stick {
  constructor(el) {
    this.el = el; this.knob = el.querySelector('i'); this.x = 0; this.y = 0; this.on = false; this.id = null;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.id = e.pointerId; el.setPointerCapture?.(e.pointerId); this.on = true; this.move(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) this.move(e); });
    const up = (e) => { if (e.pointerId === this.id) this.reset(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  }
  move(e) {
    const r = this.el.getBoundingClientRect(), R = r.width / 2 - 8;
    let x = (e.clientX - r.left - r.width / 2) / R, y = -(e.clientY - r.top - r.height / 2) / R;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.x = x; this.y = y; this.draw();
  }
  reset() { this.x = this.y = 0; this.on = false; this.id = null; this.draw(); }
  draw() { this.knob.style.transform = `translate(${(this.x * (this.el.clientWidth / 2 - 8)).toFixed(0)}px, ${(-this.y * (this.el.clientHeight / 2 - 8)).toFixed(0)}px)`; }
}
const stick = new Stick($('stL')), sword = new Stick($('stR')), slipS = new Stick($('stS'));

function readInput(dt) {
  // left stick: up steps toward them, down backs off, sideways circles them. Right stick: the sword.
  const kf = (keys.w ? 1 : 0) - (keys.s ? 1 : 0), ks = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  inp.fwd = clamp(stick.y + kf, -1, 1); inp.side = clamp(stick.x + ks, -1, 1);
  const kx = (keys.l ? 1 : 0) - (keys.j ? 1 : 0), ky = (keys.i ? 1 : 0) - (keys.k ? 1 : 0);
  inp.sx = clamp(sword.x + kx, -1, 1); inp.sy = clamp(sword.y + ky, -1, 1);
  inp.slx = clamp(slipS.x + (keys.zr ? 1 : 0) - (keys.zl ? 1 : 0), -1, 1); inp.sly = clamp(slipS.y + (keys.zf ? 1 : 0) - (keys.zb ? 1 : 0), -1, 1);
  inp.off = ui.off;
  const me = S.bout.f[0];
  $('bStance').textContent = me.stanceT > 0 ? '…' : me.stance === 'off' ? 'OFF' : 'DEF';
  $('bStance').classList.toggle('off', ui.off); $('bStance').classList.toggle('sw', me.stanceT > 0);
}

function messages() {
  const b = S.bout;
  $('sY').textContent = b.score[0]; $('sC').textContent = b.score[1];
  $('stamY').style.width = (100 * b.f[0].stam / FENCE.STAMINA).toFixed(0) + '%'; $('stamC').style.width = (100 * b.f[1].stam / FENCE.STAMINA).toFixed(0) + '%';
  $('sub').textContent = b.sudden ? 'Sudden death' : b.phase === 'live' || b.phase === 'point' ? Math.max(0, FENCE.TIME - b.t).toFixed(0) + ' s' : 'En garde';
  if (b.last !== S.seen) {
    S.seen = b.last;
    const K = b.last && b.last.kind, mine = b.last && b.last.who === 0;
    if (K === 'parry') { S.parryFlash = 0.9; $('msg').innerHTML = `<div class="big">Parried!</div><div class="sm">${mine ? 'Hit back now' : 'Watch the riposte'}</div>`; }
    if (K === 'block') { S.parryFlash = 0.6; $('msg').innerHTML = `<div class="big">Blocked</div>`; }
    if (K === 'broken') { S.parryFlash = 0.9; $('msg').innerHTML = `<div class="big">Guard broken</div><div class="sm">${mine ? 'Out of stamina' : 'Press the attack'}</div>`; }
    if (K === 'slipped') { S.parryFlash = 0.6; $('msg').innerHTML = `<div class="big">Slipped</div><div class="sm">${mine ? 'Strike back' : 'Missed'}</div>`; }
    if (b.last && b.last.kind === 'touch') { excite = 1; $('msg').innerHTML = `<div class="big">${b.last.who === 0 ? 'Touch!' : 'Touch, CPU'}</div><div class="sm">${b.last.reason}</div>`; }
    if (b.last && b.last.kind === 'double') $('msg').innerHTML = `<div class="big">No point</div><div class="sm">Both of you hit</div>`;
  }
  if (b.phase === 'ready') $('msg').innerHTML = `<div class="big">${b.pt > 0.7 ? 'En garde' : 'Fence!'}</div>`;
  else if (b.phase === 'live' && S.parryFlash <= 0 && $('msg').innerHTML.includes('Fence!')) $('msg').innerHTML = '';
  else if (b.phase === 'live' && S.parryFlash <= 0 && !$('msg').innerHTML.includes('Parried')) $('msg').innerHTML = '';
}

function pose() {
  const b = S.bout;
  b.f.forEach((f, i) => {
    const body = bodies[i], A = (pose.A ||= [{}, {}].map(() => ({ side: 1, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, acc: { x: 0, y: 0, z: 0 }, paddle: { p: { x: 0, y: 1, z: 0 }, n: { x: 0, y: 1, z: 0 } }, speed: () => 0, lv: new THREE.Vector3(), sv: { x: 0, y: 0 } })))[i];
    const d = dirOf(f), r = rightOf(f);
    A.yaw = Math.atan2(d.x, -d.z);
    A.pos.x = f.pos.x; A.pos.z = f.pos.z; A.vel.x = f.vel.x; A.vel.z = f.vel.z;
    A.acc.x = f.st === 'active' ? -d.x * 40 : 0; A.acc.z = f.st === 'active' ? -d.z * 40 : 0;
    A.speed = () => Math.hypot(f.vel.x, f.vel.z);
    // upper body slips out of the way: sideways, back, or forward into a crouch
    A.leanVec = A.lv.set(r.x * f.slipV.x * 0.55 + d.x * f.slipV.y * (f.slipV.y < 0 ? 0.5 : 0.3), 0, r.z * f.slipV.x * 0.55 + d.z * f.slipV.y * (f.slipV.y < 0 ? 0.5 : 0.3));
    A.duck = Math.max(0, f.slipV.y);
    // where the blade is: the stick while guarding, drawn back to the side it will strike from, then swept across
    let vx = f.s.x, vy = f.s.y, fw = 0.7;
    const hx = f.hold.x, hy = f.hold.y;
    if (f.kind === 'thrust' && (f.st === 'windup' || f.st === 'active' || f.st === 'recover')) {
      const zx = Math.cos(f.sz * Math.PI / 4) * 0.85, zy = Math.sin(f.sz * Math.PI / 4) * 0.85;
      if (f.st === 'windup') { const u = Math.min(1, f.t / f.windT); vx = zx * 0.5; vy = zy * 0.5; fw = 0.45 - 0.3 * u; }       // draw the point back
      else if (f.st === 'active') { vx = zx; vy = zy; fw = 1.35; }                                                          // and drive it straight out
      else { vx = zx * 0.5; vy = zy * 0.5; fw = 0.7; }
    }
    else if (f.st === 'windup') { const u = Math.min(1, f.t / f.windT); vx = hx; vy = hy; fw = 0.35 - 0.1 * u; }
    else if (f.st === 'active') { const u = Math.min(1, f.t / FENCE.ACTIVE); vx = lerp(hx, -hx, u); vy = lerp(hy, -hy, u); fw = 0.95; }
    else if (f.st === 'recover') { vx = -hx; vy = -hy; fw = 0.6; }
    // the visible blade eases to where the stick is so it never snaps
    A.sv.x += (vx - A.sv.x) * Math.min(1, DT * 2 * (f.st === 'active' ? 40 : 14)); A.sv.y += (vy - A.sv.y) * Math.min(1, DT * 2 * (f.st === 'active' ? 40 : 14));
    const bx = A.sv.x, by = A.sv.y;
    A.paddle.p.x = f.pos.x + d.x * 0.5 + r.x * (0.22 + 0.18 * bx); A.paddle.p.z = f.pos.z + d.z * 0.5 + r.z * (0.22 + 0.18 * bx);
    A.paddle.p.y = 1.15 + 0.3 * by;
    body.update(DT * 2, A);
    const sw = swords[i], hand = new THREE.Vector3(A.paddle.p.x, A.paddle.p.y, A.paddle.p.z).addScaledVector(body.handle, 0.22);
    const dir = new THREE.Vector3(d.x * fw + r.x * bx * 0.7, by * 0.7, d.z * fw + r.z * bx * 0.7).normalize();
    sw.position.copy(hand);
    sw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
  });
}

// over-the-shoulder camera behind you, looking at the middle of the two of you
function aim() {
  const b = S.bout, me = b.f[0], op = b.f[1], d = dirOf(me), r = rightOf(me);
  const gap = b.gap(), back = 4.4 + 0.4 * gap;
  camGoal.set(me.pos.x - d.x * back + r.x * 0.9, 2.4 + 0.15 * gap, me.pos.z - d.z * back + r.z * 1.1);
  lookGoal.set((me.pos.x + op.pos.x) / 2 + d.x * 0.5, 1.05, (me.pos.z + op.pos.z) / 2 + d.z * 0.5);
}
function snapCamera() { aim(); camera.position.copy(camGoal); look.copy(lookGoal); camera.lookAt(look); }

function tick(dt) {
  tNow += dt;
  if (S.mode === 'bout') {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      readInput(DT);
      if (S.bout.phase === 'live') S.bot.step(DT);
      S.bout.step(DT, [inp, S.bot.input]);
      S.parryFlash = Math.max(0, S.parryFlash - DT);
      if (S.bout.phase === 'done') break;
    }
    messages();
    if (S.bout.phase === 'done') { S.mode = 'ending'; S.endT = 0; }
  } else if (S.mode === 'ending') { S.endT += dt; if (S.endT > 2.2) over(); }
  if (S.bout) pose();
  if (S.bout) aim();
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 4)); look.lerp(lookGoal, 1 - Math.exp(-dt * 5)); camera.lookAt(look);
  spot.position.set(look.x - 3, 9, look.z + 6); spot.target.position.set(look.x, 0, look.z);
  excite = Math.max(0, excite - dt * 0.3);
  updateCrowd(crowd, tNow, excite);
  renderer.render(scene, camera);
}

function frame(ts) { const t = ts / 1000; const dt = last === null ? 0 : Math.min(0.05, t - last); last = t; tick(dt); requestAnimationFrame(frame); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 70 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function hold(id, key) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); ui[key] = true; el.setPointerCapture?.(e.pointerId); };
  const off = (e) => { e.preventDefault(); ui[key] = false; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
$('bStance').addEventListener('pointerdown', (e) => { e.preventDefault(); ui.off = !ui.off; });
const MAP = { ArrowLeft: 'a', a: 'a', ArrowRight: 'd', d: 'd', ArrowUp: 'w', w: 'w', ArrowDown: 's', s: 's', ' ': 'zf', z: 'zl', c: 'zr', x: 'zb', i: 'i', k: 'k', j: 'j', l: 'l' };
addEventListener('keydown', (e) => { if (e.key === 'e') { ui.off = !ui.off; return; } const k = MAP[e.key]; if (k) { keys[k] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = MAP[e.key]; if (k) keys[k] = false; });
$('mStart').onclick = begin;
for (const x of document.querySelectorAll('[data-lvl]')) x.onclick = () => { S.level = +x.dataset.lvl; document.querySelectorAll('[data-lvl]').forEach((y) => y.classList.toggle('on', y === x)); };

// shared with the sports hub: the chosen CPU level, and starting straight into a game
{
  const q = new URLSearchParams(location.search);
  let lv = null; try { lv = localStorage.getItem('ws_level'); } catch (e) {}
  if (lv) { S.level = +lv; document.querySelectorAll('[data-lvl]').forEach((x) => x.classList.toggle('on', x.dataset.lvl === lv)); }
  if (!manual && (q.has('auto'))) setTimeout(() => begin(), 0);
}
window.__fence = { S, inp, ui, keys, begin, tick, bodies, camera, renderer, stick, sword, slipS };
if (!manual) requestAnimationFrame(frame);
