// Field events: hammer throw and javelin against a CPU, three throws each.
// The rules live in src/sports/athletics; this file is the scene, the controls and the turn order.
import * as THREE from 'three';
import { Ragdoll } from '../ragdoll.js';
import { makeCrowd, stands, updateCrowd } from '../gfx.js';
import { HammerThrow, HAMMER } from '../sports/athletics/hammer.js';
import { JavelinThrow, JAV } from '../sports/athletics/javelin.js';
import { Bot } from '../sports/athletics/bot.js';

const $ = (id) => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DT = 1 / 120;
const manual = new URLSearchParams(location.search).has('manual');
const ATTEMPTS = 3;

// ---------- scene ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: new URLSearchParams(location.search).has('manual') });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ad0f0);
scene.fog = new THREE.Fog(0x9ad0f0, 90, 260);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xffffff, 0x5c8a4a, 1.0));
const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
sun.position.set(-8, 14, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

function grassTexture() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#5fa04a'; x.fillRect(0, 0, 8, 32);
  x.fillStyle = '#549443'; x.fillRect(0, 32, 8, 32);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 36); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -60); ground.receiveShadow = true;
scene.add(ground);

const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
function arc(g, cx, cz, r, half, w = 0.12, mat = white) {
  const geo = new THREE.RingGeometry(r - w / 2, r + w / 2, 72, 1, Math.PI / 2 - half, half * 2);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat); m.position.set(cx, 0.02, cz); g.add(m);
}
function ray(g, cx, cz, ang, len, w = 0.12) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), white);
  m.rotation.x = -Math.PI / 2; m.rotation.z = ang; // plane's long side along -z once laid flat
  m.position.set(cx - Math.sin(ang) * len / 2, 0.02, cz - Math.cos(ang) * len / 2); g.add(m);
}

const hammerField = new THREE.Group(), javField = new THREE.Group();
scene.add(hammerField, javField);
const strip = (g, x0, x1, z, w = 0.15) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, w), white); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.02, z); g.add(m); };
{
  // hammer: one circle, then only distance markers across the field
  const pad = new THREE.Mesh(new THREE.CircleGeometry(HAMMER.CIRCLE_R, 48), new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.9 }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = 0.015; pad.receiveShadow = true; hammerField.add(pad);
  const ring = new THREE.Mesh(new THREE.RingGeometry(HAMMER.CIRCLE_R, HAMMER.CIRCLE_R + 0.08, 64), white);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; hammerField.add(ring);
  for (let d = 10; d <= 90; d += 10) strip(hammerField, -30, 30, -(d + HAMMER.CIRCLE_R), d % 50 ? 0.1 : 0.2);
  // javelin: a run-up, the foul line, distance markers
  const track = new THREE.Mesh(new THREE.PlaneGeometry(14, JAV.RUN + 14), new THREE.MeshStandardMaterial({ color: 0xc4573a, roughness: 1 }));
  track.rotation.x = -Math.PI / 2; track.position.set(0, 0.012, (JAV.RUN + 14) / 2 - 8); track.receiveShadow = true; javField.add(track);
  strip(javField, -JAV.HALF_W, JAV.HALF_W, 0, 0.3);
  for (let d = 10; d <= 100; d += 10) strip(javField, -30, 30, -d, d % 50 ? 0.1 : 0.2);
}

// the stadium: stands down both sides and behind the thrower
const seats = [];
{
  const g = new THREE.Group(); scene.add(g);
  const mats = { step: new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.9 }), seat: new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.7 }), rail: new THREE.MeshStandardMaterial({ color: 0x8a94a2 }) };
  const batches = [];
  const add = (opts, ry) => { const before = seats.length; stands(g, seats, mats, { rows: 6, rowH: 0.6, rowD: 0.9, ...opts }); batches.push([before, seats.length, ry]); };
  for (const z of [-16, -52, -88]) {
    add({ cx: -34, cz: z, along: 'z', len: 56, dir: -1 }, Math.PI / 2);
    add({ cx: 34, cz: z, along: 'z', len: 56, dir: 1 }, -Math.PI / 2);
  }
  add({ cx: 0, cz: 52, along: 'x', len: 90, dir: 1 }, Math.PI);
  add({ cx: 0, cz: -118, along: 'x', len: 90, dir: -1 }, 0);
  for (const [a, b, ry] of batches) for (let i = a; i < b; i++) seats[i].ry = ry;
}
const crowd = makeCrowd(scene, seats);

// ---------- athletes and implements ----------
const TEAM = {
  you: { shirt: 0x2ec4b6, shorts: 0x1d2433, skin: 0xe0b48f, paddle: 0x2ec4b6, number: '1', avatar: 'pro' },
  cpu: { shirt: 0xc2383d, shorts: 0x22252b, skin: 0xd9a07a, paddle: 0xc2383d, number: '9', avatar: 'pro' },
};
const bodies = { you: new Ragdoll(scene, TEAM.you), cpu: new Ragdoll(scene, TEAM.cpu) };
for (const b of Object.values(bodies)) { b.noPad = true; b.setVisible(false); }

const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.7, roughness: 0.35 });
const hammerMesh = new THREE.Group();
const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), steel); hHead.castShadow = true;
const hWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshBasicMaterial({ color: 0xdddddd }));
const hGrip = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 14), steel);
hammerMesh.add(hHead, hWire, hGrip); scene.add(hammerMesh);

const javMesh = new THREE.Group();
{
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5 }));
  shaft.rotation.x = Math.PI / 2; shaft.castShadow = true;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.28, 8), steel);
  tip.rotation.x = -Math.PI / 2; tip.position.z = -1.4;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  grip.rotation.x = Math.PI / 2;
  javMesh.add(shaft, tip, grip); scene.add(javMesh); // the tip points down -z
}
const flag = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 10), new THREE.MeshBasicMaterial({ color: 0xffb703 }));
flag.position.y = 0.7; flag.visible = false; scene.add(flag);

// ---------- game state ----------
const S = { mode: 'menu', event: 'hammer', level: 0.3, turn: 0, ev: null, bot: null, who: 'you', timer: 0, scores: { you: [], cpu: [] } };
const hIn = { spin: false, release: false, aim: 0, loft: 0.5 };       // hammer: hold, swipe/let go, steer, lift
const jIn = { mx: 0, my: 0, ax: 0, ay: 0 };                         // javelin: run stick, arm stick
const keys = { go: false, l: false, r: false, u: false, d: false };
const ui = { go: false };
const look = new THREE.Vector3(0, 1.5, -2);
const camGoal = new THREE.Vector3(0, 3, 8), lookGoal = new THREE.Vector3(0, 1.5, -2);
let excite = 0, last = null, tNow = 0;

const NAMES = { hammer: 'Hammer throw', javelin: 'Javelin' };
const HINT = {
  hammer: 'Hold to spin. Watch the power bar and the hammer: swipe the stick (or let go) when the bar is high and the hammer is out in front.',
  javelin: 'Left stick runs. Right stick is your throwing arm: pull it down to draw back, flick it up to throw. Stay behind the line.',
};
const fmt = (r) => (r.foul ? 'FOUL' : r.distance.toFixed(2) + ' m');

class Stick {
  constructor(el) {
    this.el = el; this.knob = el.querySelector('i'); this.x = 0; this.y = 0; this.on = false; this.id = null; this.vx = 0; this.vy = 0;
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
const stL = new Stick($('stL')), stR = new Stick($('stR'));
const G = { px: 0, py: 0, kf: 0, loft: 0.5 };
function resetGesture() { Object.assign(G, { px: 0, py: 0, kf: 0, loft: 0.5 }); }

function readInput(dt) {
  const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.u ? 1 : 0) - (keys.d ? 1 : 0);
  // how fast the right stick moved this frame (units per second)
  const vx = (stR.x - G.px) / dt, vy = (stR.y - G.py) / dt; G.px = stR.x; G.py = stR.y;
  const flick = Math.hypot(vx, vy) > 6 && Math.hypot(stR.x, stR.y) > 0.45;
  if (S.event === 'hammer') {
    const spin = keys.go || ui.go;
    hIn.spin = spin;
    hIn.release = !!(S.ev && S.ev.phase === 'spin' && (flick || (!keys.go && G.kHeld)));
    G.kHeld = keys.go;
    hIn.aim = clamp(stR.x + kx, -1, 1);
    hIn.loft = stR.on ? clamp(0.5 + 0.5 * stR.y, 0, 1) : clamp(0.5 + 0.5 * ky, 0, 1);
    $('bGo').classList.toggle('on', spin);
    $('bGo').textContent = spin ? 'RELEASE' : 'HOLD';
  } else {
    jIn.mx = clamp(stL.x + kx, -1, 1); jIn.my = clamp(stL.y + ky, -1, 1);
    // keyboard stand-in for the arm: hold space to draw back, let go to throw
    if (!stR.on) {
      if (keys.go) { jIn.ax = 0; jIn.ay = -1; G.kf = 0.35; }
      else if (G.kf > 0) { G.kf -= dt; jIn.ax = 0; jIn.ay = 0.55; }
      else { jIn.ax = 0; jIn.ay = 0; }
    } else { jIn.ax = stR.x; jIn.ay = stR.y; }
  }
}

function startTurn() {
  S.who = S.turn % 2 === 0 ? 'you' : 'cpu';
  const n = Math.floor(S.turn / 2) + 1;
  const seed = (Math.random() * 1e6) | 0;
  S.ev = S.event === 'hammer' ? new HammerThrow(seed) : new JavelinThrow(seed);
  S.bot = S.who === 'cpu' ? new Bot(S.ev, S.level, seed) : null;
  S.mode = 'turn'; S.timer = 0;
  flag.visible = false;
  hammerMesh.visible = S.event === 'hammer'; javMesh.visible = S.event === 'javelin';
  hammerField.visible = S.event === 'hammer'; javField.visible = S.event === 'javelin';
  for (const [k, b] of Object.entries(bodies)) b.setVisible(k === S.who);
  $('attempt').textContent = `Throw ${n} of ${ATTEMPTS}`;
  $('who').textContent = S.who === 'you' ? 'You' : 'CPU';
  $('evName').textContent = NAMES[S.event];
  const you = S.who === 'you', hm = S.event === 'hammer';
  for (const id of ['meter', 'hint']) $(id).classList.toggle('hide', !you);
  $('bal').classList.add('hide');
  $('stL').classList.toggle('hide', !you || hm);
  $('stR').classList.toggle('hide', !you);
  $('bGo').classList.toggle('hide', !you || !hm);
  $('lbL').textContent = 'Run'; $('lbR').textContent = hm ? 'Swipe to throw' : 'Throwing arm';
  $('hint').textContent = HINT[S.event];
  $('msg').innerHTML = you ? `<div class="big">Your throw</div><div class="sm">${HINT[S.event]}</div>` : `<div class="big">CPU's throw</div>`;
  stL.reset(); stR.reset(); resetGesture();
  Object.assign(hIn, { spin: false, release: false, aim: 0, loft: 0.5 }); Object.assign(jIn, { mx: 0, my: 0, ax: 0, ay: 0 });
  scoreboard(); bodyPose(0); snapCamera();
}

function scoreboard() {
  const row = (k, name) => `${name}: ` + S.scores[k].map(fmt).join(' · ');
  $('score').innerHTML = row('you', 'You') + '<br>' + row('cpu', 'CPU');
}

function finishTurn() {
  const r = S.ev.res;
  S.scores[S.who].push(r);
  scoreboard();
  const name = S.who === 'you' ? 'You' : 'CPU';
  $('msg').innerHTML = r.foul
    ? `<div class="big">FOUL</div><div class="sm">${r.reason}</div>`
    : `<div class="big">${r.distance.toFixed(2)} m</div><div class="sm">${name}</div>`;
  if (!r.foul) excite = Math.min(1, r.distance / (S.event === 'hammer' ? 70 : 85));
  const p = S.event === 'hammer' ? S.ev.hammer.p : S.ev.jav.p;
  flag.position.set(p.x, 0.7, p.z); flag.visible = !r.foul;
  S.mode = 'result'; S.timer = 0;
}

function nextTurn() { S.turn++; if (S.turn >= ATTEMPTS * 2) return endMatch(); startTurn(); }
function best(list) { return Math.max(0, ...list.filter((r) => !r.foul).map((r) => r.distance)); }
function endMatch() {
  const y = best(S.scores.you), c = best(S.scores.cpu);
  S.mode = 'menu';
  for (const id of ['stL', 'stR', 'bGo', 'meter', 'bal', 'hint']) $(id).classList.add('hide');
  $('menu').classList.remove('hide');
  $('menu').querySelector('h1').textContent = y > c ? 'You win!' : y < c ? 'CPU wins' : 'A tie';
  $('menu').querySelector('p').textContent = `Your best ${y ? y.toFixed(2) + ' m' : 'no legal throw'}. CPU best ${c ? c.toFixed(2) + ' m' : 'no legal throw'}.`;
}
function begin(event) { S.event = event; S.turn = 0; S.scores = { you: [], cpu: [] }; $('menu').classList.add('hide'); startTurn(); }

// ---------- posing ----------
const A = { side: 1, yaw: 0, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, acc: { x: 0, y: 0, z: 0 }, paddle: { p: { x: 0, y: 1.2, z: 0 }, n: { x: 0, y: 1, z: 0 } }, speed: () => 0, twoHand: false, leanVec: new THREE.Vector3() };

function bodyPose(dt) {
  const ev = S.ev, body = bodies[S.who];
  if (S.event === 'hammer') {
    const h = ev.head();
    const dx = h.x - ev.pos.x, dz = h.z - ev.pos.z, dl = Math.hypot(dx, dz) || 1;
    const th = ev.theta, phi = ev.phi, st = ev.stress;
    A.yaw = Math.atan2(-Math.sin(th), Math.cos(th) * Math.cos(phi));
    A.pos.x = ev.pos.x; A.pos.z = ev.pos.z; A.vel.x = A.vel.z = 0; A.speed = () => 0;
    A.paddle.p.x = ev.pos.x + (dx / dl) * 0.55; A.paddle.p.z = ev.pos.z + (dz / dl) * 0.55; A.paddle.p.y = HAMMER.HC;
    A.twoHand = true;
    A.leanVec.set(-(dx / dl) * 0.25 * st, 0, -(dz / dl) * 0.25 * st); // leaning back against the pull
    body.update(dt, A);
    const hp = ev.phase === 'flight' || ev.phase === 'done' ? ev.hammer.p : h;
    hHead.position.set(hp.x, hp.y, hp.z);
    const g0 = new THREE.Vector3(A.paddle.p.x, A.paddle.p.y, A.paddle.p.z);
    hGrip.position.copy(g0);
    const wire = new THREE.Vector3(hp.x, hp.y, hp.z).sub(g0), L = wire.length() || 1;
    hWire.visible = ev.phase !== 'flight' && ev.phase !== 'done';
    hWire.position.copy(g0).addScaledVector(wire, 0.5); hWire.scale.set(1, L, 1);
    hWire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wire.normalize());
    hGrip.lookAt(hp.x, hp.y, hp.z);
  } else {
    const hd = ev.heading, f = { x: Math.sin(hd), z: -Math.cos(hd) }, r = { x: Math.cos(hd), z: Math.sin(hd) };
    A.yaw = hd; A.pos.x = ev.pos.x; A.pos.z = ev.pos.z;
    const sp = ev.speed;
    A.vel.x = f.x * sp; A.vel.z = f.z * sp; A.speed = () => sp;
    A.acc.x = -f.x * sp * 0.5; A.acc.z = -f.z * sp * 0.5; // a runner leans into it
    // the right arm follows the right stick: down is drawn back, up is thrown forward
    const ay = ev.arm.y, ax = ev.arm.x;
    const fwd = lerp(-0.55, 0.65, (ay + 1) / 2);
    A.paddle.p.x = ev.pos.x + f.x * fwd + r.x * (0.28 + 0.2 * ax); A.paddle.p.z = ev.pos.z + f.z * fwd + r.z * (0.28 + 0.2 * ax);
    A.paddle.p.y = 1.5 + 0.35 * ay;
    A.twoHand = false; A.leanVec.set(0, 0, 0);
    body.update(dt, A);
    if (ev.phase === 'flight' || ev.phase === 'done') {
      const j = ev.jav;
      javMesh.position.set(j.p.x, Math.max(0.05, j.p.y), j.p.z);
      javMesh.rotation.set(0, 0, 0); javMesh.rotateY(-(j.heading ?? 0)); javMesh.rotateX(j.pitch ?? 0);
    } else {
      const pitch = lerp(0.15, 0.6, (ay + 1) / 2) + 0.2 * ev.cock;
      javMesh.position.set(A.paddle.p.x, A.paddle.p.y, A.paddle.p.z);
      javMesh.rotation.set(0, 0, 0); javMesh.rotateY(-hd); javMesh.rotateX(pitch);
    }
  }
  sun.position.set(ev.pos.x - 8, 14, ev.pos.z + 6);
  sun.target.position.set(ev.pos.x, 0, ev.pos.z);
}

// ---------- camera ----------
function aimCamera() {
  const ev = S.ev;
  if (!ev) return;
  if (S.event === 'hammer') {
    if (ev.phase === 'flight' || ev.phase === 'done') {
      const p = ev.hammer.p;
      camGoal.set(p.x * 0.3, Math.max(4, p.y * 0.5 + 3.5), Math.min(10, p.z + 20));
      lookGoal.set(p.x, Math.max(1, p.y * 0.8), p.z);
    } else { camGoal.set(0, 3.2, 8.5); lookGoal.set(0, 1.9, -3); }
  } else if (ev.phase === 'flight' || ev.phase === 'done') {
    const p = ev.jav.p;
    camGoal.set(p.x + 11, Math.max(3.5, p.y + 1.5), p.z + 9);
    lookGoal.set(p.x, Math.max(1, p.y), p.z - 4);
  } else {
    // behind the runner, turning with them
    const hd = ev.heading;
    camGoal.set(ev.pos.x - Math.sin(hd) * 7.5, 2.8, ev.pos.z + Math.cos(hd) * 7.5);
    lookGoal.set(ev.pos.x + Math.sin(hd) * 6, 1.5, ev.pos.z - Math.cos(hd) * 6);
  }
}
function snapCamera() { aimCamera(); camera.position.copy(camGoal); look.copy(lookGoal); camera.lookAt(look); }
function moveCamera(dt) {
  aimCamera();
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 3.5));
  look.lerp(lookGoal, 1 - Math.exp(-dt * 5));
  camera.lookAt(look);
}

// ---------- the loop ----------
let acc = 0;
function tick(dt) {
  tNow += dt;
  if (S.mode === 'turn' && S.ev) {
    if (S.who === 'you') readInput(dt);
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (S.who === 'cpu') { S.timer += DT; if (S.timer > 1.2) S.bot.step(DT); }
      else S.ev.step(DT, S.event === 'hammer' ? hIn : jIn);
      hIn.release = false; // a swipe counts once
      if (S.ev.phase === 'done') { finishTurn(); break; }
    }
    if (S.mode === 'turn' && S.ev.phase !== 'ready' && !(S.who === 'you' && S.ev.phase === 'ready')) $('msg').innerHTML = '';
    hud();
  } else if (S.mode === 'result') {
    S.timer += dt;
    if (S.timer > 3.2) nextTurn();
  }
  if (S.ev) bodyPose(dt);
  excite = Math.max(0, excite - dt * 0.18);
  updateCrowd(crowd, tNow, excite);
  moveCamera(dt);
  renderer.render(scene, camera);
}

function hud() {
  const ev = S.ev;
  if (S.event === 'hammer') {
    $('speed').textContent = (ev.omega * HAMMER.R).toFixed(1) + ' m/s';
    // the fluctuating power bar: time the release for when it is full
    const v = ev.phase === 'spin' ? ev.bar : 0;
    const m = $('meter').firstElementChild; m.style.width = (v * 100).toFixed(0) + '%';
  } else {
    $('speed').textContent = ev.speed.toFixed(1) + ' m/s';
    $('meter').firstElementChild.style.width = (clamp(ev.speed / JAV.V_MAX, 0, 1) * 100).toFixed(0) + '%';
  }
}

function frame(ts) { const t = ts / 1000; const dt = last === null ? 0 : Math.min(0.05, t - last); last = t; tick(dt); requestAnimationFrame(frame); }
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 70 : 55; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function hold(id, key) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); ui[key] = true; el.setPointerCapture?.(e.pointerId); };
  const off = (e) => { e.preventDefault(); ui[key] = false; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
hold('bGo', 'go');
const MAP = { ' ': 'go', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
addEventListener('keydown', (e) => { const k = MAP[e.key]; if (k) { keys[k] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = MAP[e.key]; if (k) keys[k] = false; });
$('mHammer').onclick = () => begin('hammer');
$('mJav').onclick = () => begin('javelin');
for (const b of document.querySelectorAll('[data-lvl]')) b.onclick = () => {
  S.level = +b.dataset.lvl;
  document.querySelectorAll('[data-lvl]').forEach((x) => x.classList.toggle('on', x === b));
};
$('how').textContent = 'Hammer: hold to spin, time the power bar, swipe to throw. Javelin: run, draw back, flick.';

// test hooks: ?manual stops the clock so a script can step and take pictures
// shared with the sports hub: the chosen CPU level, and starting straight into a game
{
  const q = new URLSearchParams(location.search);
  let lv = null; try { lv = localStorage.getItem('ws_level'); } catch (e) {}
  if (lv) { S.level = +lv; document.querySelectorAll('[data-lvl]').forEach((x) => x.classList.toggle('on', x.dataset.lvl === lv)); }
  if (!manual && (q.get('event') === 'hammer' || q.get('event') === 'javelin')) setTimeout(() => begin(q.get('event')), 0);
}
window.__field = { S, hIn, jIn, ui, keys, begin, tick, bodies, camera, scene, renderer, stL, stR };
if (!new URLSearchParams(location.search).has('manual')) requestAnimationFrame(frame);
