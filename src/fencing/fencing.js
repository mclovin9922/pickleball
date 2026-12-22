// Fencing: a side-on duel on a piste. The rules are in src/sports/fencing; this is the scene and the controls.
import * as THREE from 'three';
import { Ragdoll } from '../ragdoll.js';
import { makeCrowd, stands, updateCrowd } from '../gfx.js';
import { Bout, FENCE } from '../sports/fencing/bout.js';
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
scene.fog = new THREE.Fog(0x1d2433, 30, 80);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 150);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.1));
const spot = new THREE.DirectionalLight(0xfff4dd, 2.4);
spot.position.set(-3, 9, 6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
Object.assign(spot.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 30 });
spot.shadow.bias = -0.0005; scene.add(spot, spot.target);

// the hall: wooden floor, a metal piste with its lines, and stands behind and at the ends
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const piste = new THREE.Mesh(new THREE.PlaneGeometry(2 * FENCE.END + 1, 1.7), new THREE.MeshStandardMaterial({ color: 0x6f7b8a, metalness: 0.4, roughness: 0.45 }));
piste.rotation.x = -Math.PI / 2; piste.position.y = 0.01; piste.receiveShadow = true; scene.add(piste);
const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
const line = (x, w = 0.05) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.7), white); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, 0); scene.add(m); };
line(0); line(-FENCE.START, 0.04); line(FENCE.START, 0.04); line(-FENCE.END, 0.08); line(FENCE.END, 0.08);
const edge = (z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * FENCE.END + 1, 0.05), white); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, z); scene.add(m); };
edge(0.85); edge(-0.85);

const seats = [];
{
  const g = new THREE.Group(); scene.add(g);
  const mats = { step: new THREE.MeshStandardMaterial({ color: 0x8a94a2, roughness: 0.9 }), seat: new THREE.MeshStandardMaterial({ color: 0xc2383d, roughness: 0.7 }), rail: new THREE.MeshStandardMaterial({ color: 0xaab2bd }) };
  const batches = [];
  const add = (o, ry) => { const a = seats.length; stands(g, seats, mats, { rows: 6, rowH: 0.6, rowD: 0.9, ...o }); batches.push([a, seats.length, ry]); };
  add({ cx: 0, cz: -7, along: 'x', len: 52, dir: -1 }, 0);
  add({ cx: -13, cz: 0, along: 'z', len: 24, dir: -1 }, Math.PI / 2);
  add({ cx: 13, cz: 0, along: 'z', len: 24, dir: 1 }, -Math.PI / 2);
  for (const [a, b, ry] of batches) for (let i = a; i < b; i++) seats[i].ry = ry;
}
const crowd = makeCrowd(scene, seats);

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
const inp = { move: 0, lunge: false, parry: false, height: 0.5 };
const ui = { b: false, f: false, u: false, d: false, p: false, go: false }, keys = { b: false, f: false, u: false, d: false, p: false, go: false };
let tNow = 0, excite = 0, last = null, acc = 0;
const camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), look = new THREE.Vector3();

function begin() {
  const seed = (Math.random() * 1e6) | 0;
  S.bout = new Bout(seed); S.bot = new FenceBot(S.bout, 1, S.level, seed);
  S.mode = 'bout'; S.seen = null; inp.height = 0.5;
  $('menu').classList.add('hide');
  for (const id of ['padL', 'padR', 'hgt']) $(id).classList.remove('hide');
  $('sY').textContent = $('sC').textContent = '0';
  snapCamera();
}
function over() {
  S.mode = 'menu';
  for (const id of ['padL', 'padR', 'hgt']) $(id).classList.add('hide');
  const w = S.bout.winner, b = S.bout;
  $('menu').classList.remove('hide');
  $('menu').querySelector('h1').textContent = w === 0 ? 'You win!' : 'CPU wins';
  $('menu').querySelector('p').textContent = `Final score ${b.score[0]} to ${b.score[1]}.`;
  $('mStart').textContent = 'Fence again';
}

function readInput(dt) {
  const f = keys.f || ui.f, bk = keys.b || ui.b;
  inp.move = (f ? 1 : 0) - (bk ? 1 : 0);
  inp.parry = keys.p || ui.p;
  inp.lunge = keys.go || ui.go;
  const du = (keys.u || ui.u ? 1 : 0) - (keys.d || ui.d ? 1 : 0);
  inp.height = clamp(inp.height + du * 1.4 * dt, 0, 1);
  $('hgt').firstElementChild.style.bottom = `calc(${(inp.height * 100).toFixed(0)}% - 3px)`;
  $('bGo').classList.toggle('on', inp.lunge); $('bP').classList.toggle('on', inp.parry);
}

function messages() {
  const b = S.bout;
  $('sY').textContent = b.score[0]; $('sC').textContent = b.score[1];
  $('sub').textContent = b.sudden ? 'Sudden death' : b.phase === 'live' || b.phase === 'point' ? Math.max(0, FENCE.TIME - b.t).toFixed(0) + ' s' : 'En garde';
  if (b.last !== S.seen) {
    S.seen = b.last;
    if (b.last && b.last.kind === 'parry') { S.parryFlash = 0.9; $('msg').innerHTML = `<div class="big">Parried!</div><div class="sm">${b.last.who === 0 ? 'Hit back now' : 'Watch the riposte'}</div>`; }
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
    const body = bodies[i], A = (pose.A ||= [{}, {}].map(() => ({ side: 1, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, acc: { x: 0, y: 0, z: 0 }, paddle: { p: { x: 0, y: 1, z: 0 }, n: { x: 0, y: 1, z: 0 } }, speed: () => 0, lv: new THREE.Vector3() })))[i];
    const bal = b.bal[i];
    A.yaw = f.d > 0 ? Math.PI / 2 : -Math.PI / 2;
    A.pos.x = f.pos; A.pos.z = 0;
    A.vel.x = f.vel; A.acc.x = f.st === 'lunge' ? -f.d * 40 : 0;
    A.speed = () => Math.abs(f.vel);
    A.leanVec = A.lv.set(f.d * bal.lam * 0.7, 0, 0);
    const reach = 0.3 + 0.55 * f.e + (f.st === 'parry' ? 0.12 : 0);
    const hy = 0.85 + 0.7 * f.hgt;
    A.paddle.p.x = f.pos + f.d * (reach + 0.1); A.paddle.p.z = 0.18; A.paddle.p.y = hy;
    body.update(DT * 2, A);
    // the sword sits in the hand and points toward the height the blade is aimed at
    const sw = swords[i], hand = new THREE.Vector3(A.paddle.p.x, A.paddle.p.y, A.paddle.p.z).addScaledVector(body.handle, 0.22);
    const tipY = FENCE.H_LOW + (FENCE.H_HIGH - FENCE.H_LOW) * f.hgt + 0.35 * bal.lam;
    const dir = new THREE.Vector3(f.d * 0.9, clamp((tipY - hand.y) / 0.9, -0.6, 0.6) + (f.st === 'parry' ? 0.15 : 0), 0).normalize();
    sw.position.copy(hand);
    sw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
  });
}

function aim(dt) {
  const b = S.bout, mid = (b.f[0].pos + b.f[1].pos) / 2, gap = b.gap();
  camGoal.set(mid, 1.5 + 0.1 * gap, 5.2 + 0.6 * gap);
  lookGoal.set(mid, 1.05, 0);
}
function snapCamera() { aim(0); camera.position.copy(camGoal); look.copy(lookGoal); camera.lookAt(look); }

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
  aim(dt);
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 3)); look.lerp(lookGoal, 1 - Math.exp(-dt * 5)); camera.lookAt(look);
  spot.position.set(camera.position.x - 3, 9, 6); spot.target.position.set(look.x, 0, 0);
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
hold('bB', 'b'); hold('bF', 'f'); hold('bU', 'u'); hold('bD', 'd'); hold('bP', 'p'); hold('bGo', 'go');
const MAP = { ArrowLeft: 'b', a: 'b', ArrowRight: 'f', d: 'f', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ' ': 'go', Shift: 'p', p: 'p' };
addEventListener('keydown', (e) => { const k = MAP[e.key]; if (k) { keys[k] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = MAP[e.key]; if (k) keys[k] = false; });
$('mStart').onclick = begin;
for (const x of document.querySelectorAll('[data-lvl]')) x.onclick = () => { S.level = +x.dataset.lvl; document.querySelectorAll('[data-lvl]').forEach((y) => y.classList.toggle('on', y === x)); };

window.__fence = { S, inp, ui, keys, begin, tick, bodies, camera, renderer };
if (!manual) requestAnimationFrame(frame);
