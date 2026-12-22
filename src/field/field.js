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
{
  const pad = new THREE.Mesh(new THREE.CircleGeometry(HAMMER.CIRCLE_R, 40), new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.9 }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = 0.015; pad.receiveShadow = true; hammerField.add(pad);
  const ring = new THREE.Mesh(new THREE.RingGeometry(HAMMER.CIRCLE_R, HAMMER.CIRCLE_R + 0.06, 48), white);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; hammerField.add(ring);
  for (const s of [-1, 1]) ray(hammerField, 0, 0, s * HAMMER.SECTOR, 100);
  for (let d = 20; d <= 90; d += 10) arc(hammerField, 0, 0, d + HAMMER.CIRCLE_R, HAMMER.SECTOR, d % 20 ? 0.08 : 0.16);
  // the runway and foul line
  const track = new THREE.Mesh(new THREE.PlaneGeometry(JAV.LANE * 2, JAV.RUN + 12), new THREE.MeshStandardMaterial({ color: 0xc4573a, roughness: 1 }));
  track.rotation.x = -Math.PI / 2; track.position.set(0, 0.012, (JAV.RUN + 12) / 2 - 8); track.receiveShadow = true; javField.add(track);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.08, JAV.RUN + 12), white); l.rotation.x = -Math.PI / 2; l.position.set(s * JAV.LANE, 0.02, (JAV.RUN + 12) / 2 - 8); javField.add(l); }
  arc(javField, 0, JAV.ARC_R, JAV.ARC_R, JAV.SECTOR, 0.2);
  for (const s of [-1, 1]) ray(javField, 0, JAV.ARC_R, s * JAV.SECTOR, 110);
  for (let d = 20; d <= 100; d += 10) arc(javField, 0, JAV.ARC_R, JAV.ARC_R + d, JAV.SECTOR, d % 20 ? 0.08 : 0.16);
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
const S = { mode: 'menu', event: 'hammer', level: 0.3, turn: 0, ev: null, bot: null, who: 'you', timer: 0, scores: { you: [], cpu: [] }, held: false };
const input = { spin: false, run: false, lean: 0, loft: 0.5 };
const keys = { go: false, l: false, r: false, u: false, d: false };
const ui = { l: false, r: false, u: false, d: false, go: false };
const look = new THREE.Vector3(0, 1.5, -2);
const camGoal = new THREE.Vector3(0, 3, 8), lookGoal = new THREE.Vector3(0, 1.5, -2);
let excite = 0, last = null, tNow = 0;

const NAMES = { hammer: 'Hammer throw', javelin: 'Javelin' };
const HOW = {
  hammer: 'Hold the button, circle the stick to spin up, release the button to throw.',
  javelin: 'Run with the left stick. Flick the right stick up to throw, about 3 m before the line.',
};
const fmt = (r) => (r.foul ? 'FOUL' : r.distance.toFixed(2) + ' m');

function startTurn() {
  const sequence = ['you', 'cpu'];
  S.who = sequence[S.turn % 2];
  const n = Math.floor(S.turn / 2) + 1;
  const seed = (Math.random() * 1e6) | 0;
  S.ev = S.event === 'hammer' ? new HammerThrow(seed) : new JavelinThrow(seed);
  S.bot = S.who === 'cpu' ? new Bot(S.ev, S.level, seed) : null;
  input.spin = input.run = false; input.lean = 0; input.loft = 0.5;
  S.mode = 'turn'; S.timer = 0; S.held = false;
  flag.visible = false; javMesh.visible = hammerMesh.visible = true;
  hammerMesh.visible = S.event === 'hammer'; javMesh.visible = S.event === 'javelin';
  hammerField.visible = S.event === 'hammer'; javField.visible = S.event === 'javelin';
  for (const [k, b] of Object.entries(bodies)) b.setVisible(k === S.who);
  $('attempt').textContent = `Throw ${n} of ${ATTEMPTS}`;
  $('who').textContent = S.who === 'you' ? 'You' : 'CPU';
  $('evName').textContent = NAMES[S.event];
  const you = S.who === 'you';
  for (const id of ['meter', 'bal', 'hint']) $(id).classList.toggle('hide', !you);
  const hm = S.event === 'hammer';
  $('stL').classList.toggle('hide', !you);
  $('stR').classList.toggle('hide', !you || hm);
  $('bGo').classList.toggle('hide', !you || !hm);
  $('lbL').textContent = hm ? 'Circle to spin' : 'Push up to run';
  $('lbR').textContent = 'Flick up to throw';
  $('hint').textContent = hm ? 'Hold the button to start, circle the stick to spin, keep the circle centred to stay upright, release the button to throw.' : 'Push the left stick up to run. Flick the right stick up to throw. Sway the left stick to balance.';
  stL.reset(); stR.reset(); resetGesture();
  $('msg').innerHTML = you ? `<div class="big">Your throw</div><div class="sm">${HOW[S.event]}</div>` : `<div class="big">CPU's throw</div>`;
  scoreboard();
  bodyPose(0);
  snapCamera();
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

function nextTurn() {
  S.turn++;
  if (S.turn >= ATTEMPTS * 2) return endMatch();
  startTurn();
}

function best(list) { return Math.max(0, ...list.filter((r) => !r.foul).map((r) => r.distance)); }
function endMatch() {
  const y = best(S.scores.you), c = best(S.scores.cpu);
  S.mode = 'menu';
  for (const id of ['stL', 'stR', 'bGo', 'meter', 'bal', 'hint']) $(id).classList.add('hide');
  $('menu').classList.remove('hide');
  const head = y > c ? 'You win!' : y < c ? 'CPU wins' : 'A tie';
  $('menu').querySelector('h1').textContent = head;
  $('menu').querySelector('p').textContent = `Your best ${y ? y.toFixed(2) + ' m' : 'no legal throw'}. CPU best ${c ? c.toFixed(2) + ' m' : 'no legal throw'}.`;
}

function begin(event) {
  S.event = event; S.turn = 0; S.scores = { you: [], cpu: [] };
  $('menu').classList.add('hide');
  startTurn();
}

// ---------- posing ----------
const A = { side: 1, yaw: 0, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, acc: { x: 0, y: 0, z: 0 }, paddle: { p: { x: 0, y: 1.2, z: 0 }, n: { x: 0, y: 1, z: 0 } }, speed: () => 0, twoHand: false, leanVec: null };
A.leanVec = new THREE.Vector3();

function bodyPose(dt) {
  const ev = S.ev, body = bodies[S.who];
  if (S.event === 'hammer') {
    const h = ev.head();
    const dx = h.x - ev.pos.x, dz = h.z - ev.pos.z, dl = Math.hypot(dx, dz) || 1;
    const th = ev.theta, phi = ev.phi;
    A.yaw = Math.atan2(-Math.sin(th), Math.cos(th) * Math.cos(phi));
    A.pos.x = ev.pos.x; A.pos.z = ev.pos.z;
    A.vel.x = A.vel.z = 0;
    A.paddle.p.x = ev.pos.x + (dx / dl) * 0.55; A.paddle.p.z = ev.pos.z + (dz / dl) * 0.55; A.paddle.p.y = HAMMER.HC;
    A.twoHand = true;
    const lam = ev.bal.lam, st = ev.stress;
    const rx = Math.cos(A.yaw), rz = Math.sin(A.yaw);
    A.leanVec.set(rx * lam * 0.6 - (dx / dl) * 0.22 * st, 0, rz * lam * 0.6 - (dz / dl) * 0.22 * st).clampLength(0, 0.45);
    body.update(dt, A);
    hammerMesh.position.set(0, 0, 0);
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
    A.yaw = hd;
    A.pos.x = ev.pos.x; A.pos.z = ev.pos.z;
    const sp = ev.phase === 'ready' ? 0 : ev.speed;
    A.vel.x = f.x * sp; A.vel.z = f.z * sp;
    A.acc.x = -f.x * sp * 0.5; A.acc.z = -f.z * sp * 0.5; // a runner leans into it
    const w = ev.phase === 'throw' ? clamp(ev.whip / JAV.WHIP_T, 0, 1) : ev.phase === 'flight' || ev.phase === 'done' ? 1 : 0;
    const back = ev.cock;
    const fwd = lerp(-0.1 - 0.5 * back, 0.6, w);
    const up = 1.55 + 0.2 * back + 0.45 * Math.sin(w * Math.PI) * w + 0.1 * w;
    A.paddle.p.x = ev.pos.x + f.x * fwd + r.x * 0.28; A.paddle.p.z = ev.pos.z + f.z * fwd + r.z * 0.28; A.paddle.p.y = up;
    A.twoHand = false;
    A.leanVec.set(r.x * ev.bal.lam * 0.6, 0, r.z * ev.bal.lam * 0.6);
    body.update(dt, A);
    if (ev.phase === 'flight' || ev.phase === 'done') {
      const j = ev.jav;
      javMesh.position.set(j.p.x, Math.max(0.05, j.p.y), j.p.z);
      javMesh.rotation.set(0, 0, 0);
      javMesh.rotateY(-(j.heading ?? 0));
      javMesh.rotateX(j.pitch ?? 0);
    } else {
      const pitch = lerp(0.2, 0.55, ev.loft) * (1 - 0.3 * w);
      javMesh.position.set(A.paddle.p.x, A.paddle.p.y, A.paddle.p.z);
      javMesh.rotation.set(0, 0, 0);
      javMesh.rotateY(-hd);
      javMesh.rotateX(pitch);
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
    } else { camGoal.set(0, 2.7, 7.5); lookGoal.set(0, 1.9, -3); }
  } else {
    if (ev.phase === 'flight' || ev.phase === 'done') {
      const p = ev.jav.p;
      camGoal.set(p.x + 11, Math.max(3.5, p.y + 1.5), p.z + 9);
      lookGoal.set(p.x, Math.max(1, p.y), p.z - 4);
    } else if (ev.phase === 'throw') {
      camGoal.set(ev.pos.x + 7, 2.2, ev.pos.z + 1);
      lookGoal.set(ev.pos.x - 1, 1.6, ev.pos.z - 4);
    } else {
      camGoal.set(ev.pos.x * 0.5 - 1.5, 2.6, ev.pos.z + 7.5);
      lookGoal.set(ev.pos.x, 1.5, ev.pos.z - 6);
    }
  }
}
function snapCamera() { aimCamera(); camera.position.copy(camGoal); look.copy(lookGoal); camera.lookAt(look); }
function moveCamera(dt) {
  aimCamera();
  const k = 1 - Math.exp(-dt * 3.5);
  camera.position.lerp(camGoal, k);
  look.lerp(lookGoal, 1 - Math.exp(-dt * 5));
  camera.lookAt(look);
}

// ---------- the loop ----------
// ---------- joysticks ----------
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
const stL = new Stick($('stL')), stR = new Stick($('stR'));

// reading the sticks
const G = { pts: [], lastA: null, prevA: null, power: 0, cx: 0, cy: 0, ys: [], latch: false, loft: 0.5 };
function resetGesture() { Object.assign(G, { pts: [], lastA: null, prevA: null, power: 0, cx: 0, cy: 0, ys: [], latch: false, loft: 0.5 }); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function readInput(dt) {
  const kb = { go: keys.go, lean: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), du: (keys.u ? 1 : 0) - (keys.d ? 1 : 0) };
  if (S.event === 'hammer') {
    const btn = kb.go || ui.go;
    input.spin = btn;
    // circling speed of the thumb is the spin power; where the circle sits is the lean and the angle
    const r = Math.hypot(stL.x, stL.y);
    let target = 0;
    if (r > 0.35) {
      const a = Math.atan2(stL.y, stL.x);
      if (G.prevA !== null) target = clamp(Math.abs(wrap(a - G.prevA)) / dt / 7, 0, 1);
      G.prevA = a;
    } else G.prevA = null;
    if (kb.go && !stL.on) target = 1;
    G.power += (target - G.power) * Math.min(1, dt * 12);
    // centre of the circle = average stick position over the last full turn (or just the stick when not circling)
    if (stL.on && G.prevA !== null) { G.pts.push([stL.x, stL.y, Math.abs(wrap(Math.atan2(stL.y, stL.x) - (G.lastA ?? Math.atan2(stL.y, stL.x))))]); }
    else G.pts.length = 0;
    G.lastA = Math.atan2(stL.y, stL.x);
    let sum = 0, n = 0; for (let i = G.pts.length - 1; i >= 0 && sum < 2 * Math.PI; i--) { sum += G.pts[i][2]; n++; }
    G.pts.splice(0, G.pts.length - n);
    let cx = 0, cy = 0;
    if (stL.on) {
      if (G.pts.length > 1 && sum > 3) { for (const q of G.pts) { cx += q[0]; cy += q[1]; } cx /= G.pts.length; cy /= G.pts.length; }
      else { cx = stL.x; cy = stL.y; }
    }
    G.cx += (cx - G.cx) * Math.min(1, dt * 20); G.cy += (cy - G.cy) * Math.min(1, dt * 20);
    input.spinPower = G.power;
    input.lean = clamp(G.cx * 1.8 + kb.lean, -1, 1);
    G.loft = clamp(G.loft + kb.du * 0.6 * dt, 0, 1);
    input.loft = stL.on ? clamp(0.5 + G.cy * 0.9, 0, 1) : G.loft;
    $('bGo').classList.toggle('on', btn);
    $('bGo').textContent = btn ? 'RELEASE' : 'HOLD';
  } else {
    // left stick runs and balances, a quick flick up on the right stick throws
    const running = stL.y > 0.3 || keys.go;
    input.lean = clamp(stL.x * 1.4 + kb.lean, -1, 1);
    G.ys.push([tNow, stR.y]); while (G.ys.length && G.ys[0][0] < tNow - 0.25) G.ys.shift();
    const lo = Math.min(...G.ys.map((v) => v[1]));
    if (!G.latch && stR.on && stR.y > 0.3 && stR.y - lo > 0.9) { G.latch = true; input.loft = clamp(0.5 + stR.x * 0.5, 0, 1); }
    G.loft = clamp(G.loft + kb.du * 0.6 * dt, 0, 1);
    if (!G.latch) input.loft = G.loft;
    if (S.ev && S.ev.phase === 'run' && keys.u) G.latch = true; // keyboard: W throws
    input.run = running && !G.latch;
    $('hint').textContent = S.ev && S.ev.phase === 'run' ? 'Now flick the right stick up to throw!' : 'Push the left stick up to run. Flick the right stick up to throw. Sway the left stick to balance.';
  }
}

let acc = 0;
function tick(dt) {
  tNow += dt;
  if (S.mode === 'turn' && S.ev) {
    if (S.who === 'you') readInput(dt);
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (S.who === 'cpu') {
        S.timer += DT;
        if (S.timer > 1.2) S.bot.step(DT);
      } else { S.ev.step(DT, input); }
      if (S.ev.phase === 'done') { finishTurn(); break; }
    }
    if (S.who === 'you' && S.ev.phase === 'ready') {
      // keep the message up until the athlete starts
    } else if (S.ev.phase !== 'done' && S.mode === 'turn') $('msg').innerHTML = '';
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
    $('meter').firstElementChild.style.width = (clamp(ev.omega / HAMMER.OMEGA_MAX, 0, 1) * 100).toFixed(0) + '%';
  } else {
    $('speed').textContent = ev.speed.toFixed(1) + ' m/s';
    $('meter').firstElementChild.style.width = (clamp(ev.speed / JAV.V_MAX, 0, 1) * 100).toFixed(0) + '%';
  }
  $('bal').firstElementChild.style.left = (50 + clamp(ev.bal.lam / ev.bal.fall, -1, 1) * 50).toFixed(1) + '%';
}

function frame(ts) {
  const t = ts / 1000;
  const dt = last === null ? 0 : Math.min(0.05, t - last);
  last = t;
  tick(dt);
  requestAnimationFrame(frame);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1 ? 70 : 55;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- controls ----------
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
$('how').textContent = 'Hammer: spin, balance, release. Javelin: run, balance, throw before the line.';

// test hooks: ?manual stops the clock so a script can step and take pictures
window.__field = { S, input, ui, keys, begin, tick, bodies, camera, scene, renderer, stL, stR };
if (!new URLSearchParams(location.search).has('manual')) requestAnimationFrame(frame);
