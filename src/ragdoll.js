import * as THREE from 'three';
import { clamp } from './constants.js';
import { AVATARS } from './avatars.js';
import { loadModel, SkinnedBody } from './skinned.js';

// Joints of the body. Each is a verlet particle pulled toward a posed anchor
// by a spring of its own stiffness; bones are distance constraints. Soft
// springs on the torso and free arms give the heavy, wobbly, physical feel;
// the paddle hand is pinned to the paddle grip so the body follows the swing.
const J = ['pelvis', 'chest', 'head', 'sR', 'eR', 'hR', 'sL', 'eL', 'hL', 'hipR', 'kR', 'fR', 'hipL', 'kL', 'fL'];
const I = Object.fromEntries(J.map((n, i) => [n, i]));
const BONES = [
  ['pelvis', 'chest', 0.48], ['chest', 'head', 0.3], ['chest', 'sR', 0.2], ['chest', 'sL', 0.2],
  ['sR', 'eR', 0.3], ['eR', 'hR', 0.3], ['sL', 'eL', 0.3], ['eL', 'hL', 0.28],
  ['pelvis', 'hipR', 0.11], ['pelvis', 'hipL', 0.11], ['hipR', 'kR', 0.45], ['kR', 'fR', 0.45],
  ['hipL', 'kL', 0.45], ['kL', 'fL', 0.45], ['sR', 'sL', 0.4], ['hipR', 'hipL', 0.22],
];
// what gets drawn: [a, b, radius at a, radius at b, material]
const LIMBS = [
  ['sR', 'eR', 0.056, 0.046, 'arm'], ['eR', 'hR', 0.044, 0.034, 'arm'],
  ['sL', 'eL', 0.056, 0.046, 'arm'], ['eL', 'hL', 0.044, 0.034, 'arm'],
  ['hipR', 'kR', 0.085, 0.062, 'thigh'], ['kR', 'fR', 0.058, 0.04, 'calf'],
  ['hipL', 'kL', 0.085, 0.062, 'thigh'], ['kL', 'fL', 0.058, 0.04, 'calf'],
  ['sR', 'sL', 0.075, 0.075, 'shirt'], ['chest', 'head', 0.045, 0.04, 'skin'],
];
const STIFF = { pelvis: 0.5, chest: 0.14, head: 0.25, sR: 0.3, sL: 0.3, eR: 0.04, eL: 0.05, hR: 0, hL: 0.07, hipR: 0.7, hipL: 0.7, kR: 0.12, kL: 0.12, fR: 0, fL: 0 };
const W = J.map((n) => (n === 'hR' || n === 'fR' || n === 'fL' ? 0 : n === 'pelvis' ? 0.3 : 1));

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/**
 * A limb segment shaped like muscle: radius ra at the a end (y = -0.5) to rb at
 * the b end (y = +0.5), swelling by `bulge` around `at` (0..1 from a). Drop-in
 * for the unit-height cylinder the limbs used to be.
 */
function limbGeo(ra, rb, bulge = 1, at = 0.35, seg = 14) {
  const pts = [], N = 10;
  for (let j = 0; j <= N; j++) {
    const t = j / N;
    const base = ra + (rb - ra) * t;
    const sw = Math.exp(-((t - at) ** 2) / 0.06) * (bulge - 1);
    // round the ends in toward the joint spheres
    const end = Math.min(1, Math.sin(Math.min(t, 1 - t) * Math.PI * 4 + 0.6) * 0.5 + 0.5);
    pts.push(new THREE.Vector2(base * (1 + sw) * (0.86 + 0.14 * end), t - 0.5));
  }
  const g = new THREE.LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return g;
}

/** Torso: broad chest and lats, a narrower waist, a little hip, rounded over the shoulders. */
function torsoGeo() {
  const prof = [[0.88, 0], [0.9, 0.08], [0.86, 0.22], [0.88, 0.36], [0.96, 0.52], [1.02, 0.68], [1.04, 0.8], [1.0, 0.88], [0.86, 0.95], [0.6, 0.99], [0.3, 1.0]];
  const pts = prof.map(([r, t]) => new THREE.Vector2(r * 0.165, t - 0.5));
  const g = new THREE.LatheGeometry(pts, 24);
  g.computeVertexNormals();
  return g;
}

// muscle shape per limb: [bulge, where]
const SHAPE = { 'sR-eR': [1.14, 0.4], 'sL-eL': [1.14, 0.4], 'eR-hR': [1.16, 0.22], 'eL-hL': [1.16, 0.22], 'hipR-kR': [1.1, 0.3], 'hipL-kL': [1.1, 0.3], 'kR-fR': [1.28, 0.28], 'kL-fL': [1.28, 0.28] };
const UP = v3(0, 1, 0);

export class Ragdoll {
  constructor(parent, colors) {
    // everything of this body hangs off one group so doubles can hide the extra players
    const scene = new THREE.Group(); parent.add(scene); this.root = scene;
    this.p = J.map(() => v3());
    this.prev = J.map(() => v3());
    this.anchor = J.map(() => v3());
    this.feet = [{ at: v3(), step: null }, { at: v3(), step: null }];
    this.init = false;
    this.scene = scene;
    this.team = colors;
    const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, ...o });
    const tex = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return t;
    };
    const hex = (c) => `#${new THREE.Color(c).getHexString()}`;
    // one material per body part: an avatar recolours them (dress())
    this.mats = {};
    for (const k of ['shirt', 'thigh', 'arm', 'calf', 'hand', 'skin', 'shoe', 'sole', 'sock', 'hair', 'cap']) this.mats[k] = mat(0xffffff);
    this.mats.band = mat(colors.paddle, { roughness: 0.8 });
    const shadow = (m) => { m.castShadow = true; scene.add(m); return m; };
    this.limbs = LIMBS.map(([a, b, ra, rb, m]) => {
      const sh = SHAPE[`${a}-${b}`];
      const g = sh ? limbGeo(ra, rb, sh[0], sh[1]) : new THREE.CylinderGeometry(rb, ra, 1, 14);
      return { a: I[a], b: I[b], m, r: Math.max(ra, rb), mesh: shadow(new THREE.Mesh(g, this.mats[m])) };
    });
    const sph = new THREE.SphereGeometry(1, 16, 12);
    // joints: rounded, in the colour of whatever covers them
    this.joints = [['eR', 0.047, 'arm'], ['eL', 0.047, 'arm'], ['kR', 0.063, 'calf'], ['kL', 0.063, 'calf'],
      ['sR', 0.078, 'shirt'], ['sL', 0.078, 'shirt'], ['hR', 0.045, 'hand'], ['hL', 0.045, 'hand']].map(([n, r, m]) => {
      const mesh = shadow(new THREE.Mesh(sph, this.mats[m]));
      mesh.scale.setScalar(r);
      return { i: I[n], r, mesh };
    });
    // torso: a tapered body oriented to the shoulders. Its texture's middle is the back.
    this.torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.torso = shadow(new THREE.Mesh(torsoGeo(), this.torsoMat));
    this.pelvisMesh = shadow(new THREE.Mesh(sph, this.mats.thigh)); this.pelvisMesh.scale.set(0.165, 0.12, 0.13);
    // head: skin, hair, visor cap and eyes; avatars add hats, beards and so on
    this.headG = new THREE.Group(); scene.add(this.headG);
    const head = new THREE.Mesh(sph, this.mats.skin); head.scale.set(0.105, 0.12, 0.11); head.castShadow = true; this.headG.add(head);
    this.hair = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, 0, 1.4), this.mats.hair);
    this.hair.position.set(0, 0.012, -0.012); this.hair.castShadow = true; this.headG.add(this.hair);
    this.cap = new THREE.Group(); this.headG.add(this.cap);
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 8, 0, Math.PI * 2, 0, 1.05), this.mats.cap);
    capDome.position.y = 0.02; capDome.castShadow = true; this.cap.add(capDome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI), this.mats.cap);
    brim.position.set(0, 0.04, 0.06); brim.scale.set(1, 1, 0.9); brim.castShadow = true; this.cap.add(brim);
    this.eyes = new THREE.Group(); this.headG.add(this.eyes);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.3 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4 });
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(sph, white); w.scale.set(0.017, 0.012, 0.008); w.position.set(s * 0.038, 0.014, 0.097); this.eyes.add(w);
      const e = new THREE.Mesh(sph, eyeMat); e.scale.setScalar(0.0085); e.position.set(s * 0.038, 0.014, 0.103); this.eyes.add(e);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.01), this.mats.hair);
      brow.position.set(s * 0.039, 0.036, 0.1); brow.rotation.z = s * -0.12; this.eyes.add(brow);
      const ear = new THREE.Mesh(sph, this.mats.skin); ear.scale.set(0.012, 0.026, 0.02); ear.position.set(s * 0.104, 0.0, -0.005); ear.castShadow = true; this.eyes.add(ear);
    }
    const nose = new THREE.Mesh(sph, this.mats.skin); nose.scale.set(0.013, 0.02, 0.016); nose.position.set(0, -0.006, 0.108); this.eyes.add(nose);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.005, 0.006), new THREE.MeshStandardMaterial({ color: 0x7a3a30, roughness: 0.6 }));
    mouth.position.set(0, -0.045, 0.1); this.eyes.add(mouth);
    this.headAcc = new THREE.Group(); this.headG.add(this.headAcc);
    this.bodyAcc = new THREE.Group(); scene.add(this.bodyAcc);
    this.shAcc = [new THREE.Group(), new THREE.Group()]; this.shAcc.forEach((g) => scene.add(g));
    // shoes: an upper on a sole, with a sock above
    this.shoes = [0, 1].map(() => {
      const g = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.15, 4, 10), this.mats.shoe);
      upper.rotation.x = Math.PI / 2; upper.scale.set(1.05, 1, 0.8); upper.position.y = 0.035; upper.castShadow = true; g.add(upper);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.27), this.mats.sole);
      sole.position.y = 0.0; sole.castShadow = true; g.add(sole);
      scene.add(g); return g;
    });
    this.socks = [0, 1].map(() => shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.045, 0.09, 12), this.mats.sock)));
    this.band = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), this.mats.band));
    // short sleeves over the top of the upper arms, and shorts over the thighs
    this.sleeves = [0, 1].map(() => shadow(new THREE.Mesh(limbGeo(0.07, 0.062, 1.04, 0.4), this.mats.shirt)));
    this.shorts = [0, 1].map(() => shadow(new THREE.Mesh(limbGeo(0.098, 0.08, 1.03, 0.3), this.mats.thigh)));
    // soft contact shadow under the body: grounds the player even where the shadow map is blurry
    const cs = document.createElement('canvas'); cs.width = cs.height = 64;
    const cx = cs.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
    this.contact.rotation.x = -Math.PI / 2; this.contact.renderOrder = 1;
    scene.add(this.contact);
    this.torsoW = 1; this.limbK = 1;
    // paddle: textured composite face, edge guard and a wrapped grip
    const faceTex = tex(128, 160, (x, w, h) => {
      x.fillStyle = hex(colors.paddle); x.fillRect(0, 0, w, h);
      x.globalAlpha = 0.18; x.fillStyle = '#000';
      for (let j = 0; j < h; j += 6) for (let i = (j / 6) % 2 ? 3 : 0; i < w; i += 6) x.fillRect(i, j, 3, 3);
      x.globalAlpha = 1;
      x.fillStyle = '#0d1220'; x.fillRect(0, h * 0.72, w, h * 0.28);
      x.fillStyle = '#dfff2e'; x.fillRect(0, h * 0.7, w, h * 0.03);
      x.font = `800 26px 'Barlow Condensed', sans-serif`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('SHOWDOWN', w / 2, h * 0.88);
    });
    const pad = new THREE.Group();
    const shape = new THREE.Shape();
    const pw = 0.1, ph = 0.13, rr = 0.035;
    shape.moveTo(-pw, -ph); shape.lineTo(pw, -ph); shape.lineTo(pw, ph - rr); shape.quadraticCurveTo(pw, ph, pw - rr, ph);
    shape.lineTo(-pw + rr, ph); shape.quadraticCurveTo(-pw, ph, -pw, ph - rr); shape.lineTo(-pw, -ph);
    const fg = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.004, bevelSegments: 2, curveSegments: 8 });
    fg.translate(0, 0, -0.007);
    // map the face texture across the front and back
    const uv = fg.attributes.uv, ps = fg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + pw) / (2 * pw), (ps.getY(i) + ph) / (2 * ph));
    const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35, metalness: 0.1 }));
    face.castShadow = true; pad.add(face);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.13, 10), mat(0x15171b, { roughness: 0.9 }));
    handle.position.y = -0.195; handle.castShadow = true; pad.add(handle);
    const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 10), mat(colors.paddle));
    butt.position.y = -0.262; pad.add(butt);
    scene.add(pad);
    this.pad = pad;
    // ground shadow under the paddle: lines the paddle up with the ball's shadow
    this.padShadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: colors.paddle, transparent: true, opacity: 0.45, depthWrite: false }));
    this.padShadow.rotation.x = -Math.PI / 2;
    this.padShadow.scale.set(1, 0.7, 1);
    scene.add(this.padShadow);
    this.tmpM = new THREE.Matrix4();
    this.dress(colors.avatar || 'pro', colors);
  }

  /**
   * Put an avatar's look on this body. Purely visual: the skeleton, reach and
   * physics are the same for every avatar. `team` colours the Pro avatar and the paddle.
   */
  setVisible(v) { this.root.visible = v; }

  dress(id, team = this.team) {
    const A = AVATARS[id] || AVATARS.pro;
    this.team = team; this.avatar = AVATARS[id] ? id : 'pro';
    for (const [k, [c, r, m]] of Object.entries(A.mats)) {
      const mt = this.mats[k]; mt.color.set(c); mt.roughness = r; mt.metalness = m;
    }
    const from = { shirt: team.shirt, thigh: team.shorts, skin: team.skin, arm: team.skin, calf: team.skin, hand: team.skin, sole: team.paddle, cap: team.shorts };
    for (const k of A.team || []) this.mats[k].color.set(from[k]);
    if (!A.mats.band) this.mats.band.color.set(team.paddle);
    this.dressed = { sleeves: A.sleeves !== false, shorts: A.shorts !== false };
    // bare legs below the shorts for athletes; trousers and armour cover the whole thigh
    for (const l of this.limbs) if (l.m === 'thigh') l.mesh.material = A.bareThigh ? this.mats.calf : this.mats.thigh;
    this.hair.visible = !!A.hair; this.cap.visible = !!A.cap; this.eyes.visible = A.eyes !== false;
    this.torsoW = A.torsoW ?? 1; this.limbK = A.limbK ?? 1; this.headG.scale.setScalar(A.headS ?? 1);
    const paint = (fn) => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      fn(c.getContext('2d'), 256, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return t;
    };
    this.torsoMat.map?.dispose(); this.torsoMat.emissiveMap?.dispose();
    this.torsoMat.map = paint((x, w, h) => A.torso(x, w, h, { shirt: team.shirt, number: team.number }));
    this.torsoMat.emissiveMap = A.glow ? paint(A.glow) : null;
    this.torsoMat.emissive.set(A.glow ? 0xffffff : 0x000000);
    this.torsoMat.emissiveIntensity = 1.6;
    this.torsoMat.metalness = A.mats.shirt[2]; this.torsoMat.roughness = A.mats.shirt[1];
    this.torsoMat.needsUpdate = true;
    for (const g of [this.headAcc, this.bodyAcc, ...this.shAcc]) {
      for (const c of [...g.children]) { g.remove(c); c.material?.dispose?.(); }
    }
    A.build?.({
      head: this.headAcc, body: this.bodyAcc, sh: this.shAcc,
      M: (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }),
    });
    // realistic avatars: a rigged model replaces the built-up body once it has loaded
    if (this.skin) { this.root.remove(this.skin.obj); this.skin = null; }
    this.setBuilt(true);
    const want = this.wantModel = A.model || null;
    if (want) {
      loadModel(want).then((tpl) => {
        if (this.wantModel !== want) return; // dressed as someone else meanwhile
        if (this.skin) this.root.remove(this.skin.obj); // dressed twice: keep one
        this.skin = new SkinnedBody(tpl);
        if (A.tint) this.skin.obj.traverse((n) => { const c = n.isMesh && A.tint[n.material.name]; if (c) { n.material = n.material.clone(); n.material.color.setHex(c); } });
        if (A.gear) this.skin.addGear(A.gear, (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
        this.root.add(this.skin.obj);
        this.setBuilt(false);
        if (this.init) this.skin.pose(this.p, I);
      }).catch(() => {}); // offline: keep the built-up body
    }
  }

  /** Show or hide the body built from shapes (hidden while a rigged model stands in). */
  setBuilt(on) {
    for (const l of this.limbs) l.mesh.visible = on;
    for (const j of this.joints) j.mesh.visible = on;
    for (const o of [this.torso, this.pelvisMesh, this.headG, this.band, this.bodyAcc, ...this.shAcc, ...this.shoes, ...this.socks]) o.visible = on;
    this.built = on;
  }

  /** Push the chest back on a hard hit. */
  recoil(a, power) {
    const f = v3(0, 0, -a.side);
    this.p[I.chest].addScaledVector(f, -power * 0.004);
    this.p[I.head].addScaledVector(f, -power * 0.006);
  }

  update(dt, a) {
    const s = a.side;
    // field events: an athlete may face any way (a.yaw, 0 = toward -z)
    const f = a.yaw === undefined ? v3(0, 0, -s) : v3(Math.sin(a.yaw), 0, -Math.cos(a.yaw));
    const r = a.yaw === undefined ? v3(s, 0, 0) : v3(Math.cos(a.yaw), 0, Math.sin(a.yaw));
    const root = v3(a.pos.x, 0, a.pos.z);
    const vel = v3(a.vel.x, 0, a.vel.z);
    const pad = a.paddle;
    const padP = v3(pad.p.x, pad.p.y, pad.p.z), n = v3(pad.n.x, pad.n.y, pad.n.z);
    if (!this.init) this.reset(root, f, r);
    const P = this.p, A = this.anchor;
    const crouch = 0.06 + clamp((0.8 - pad.p.y) * 0.45, 0, 0.32) + Math.min(a.speed() / 6.4, 1) * 0.05 + (a.duck || 0) * 0.28;
    // anchors: where a balanced athlete would hold each joint
    const lean = v3(-a.acc.x, 0, -a.acc.z).multiplyScalar(0.006).clampLength(0, 0.18);
    if (a.leanVec) lean.add(a.leanVec); // field events: body lean in world space, metres at the chest
    A[I.pelvis].copy(root).addScaledVector(UP, 0.95 - crouch);
    A[I.chest].copy(P[I.pelvis]).addScaledVector(UP, 0.47).addScaledVector(f, 0.06 + crouch * 0.6).add(lean);
    A[I.head].copy(P[I.chest]).addScaledVector(UP, 0.3).addScaledVector(f, 0.03);
    A[I.sR].copy(P[I.chest]).addScaledVector(r, 0.2).addScaledVector(UP, 0.04);
    A[I.sL].copy(P[I.chest]).addScaledVector(r, -0.2).addScaledVector(UP, 0.04);
    A[I.hipR].copy(P[I.pelvis]).addScaledVector(r, 0.11).addScaledVector(UP, -0.04);
    A[I.hipL].copy(P[I.pelvis]).addScaledVector(r, -0.11).addScaledVector(UP, -0.04);
    // free hand counterbalances the paddle
    const swing = v3().subVectors(padP, root).dot(r);
    A[I.hL].copy(P[I.chest]).addScaledVector(r, -0.28 - swing * 0.15).addScaledVector(f, 0.22).addScaledVector(UP, -0.22 + Math.max(0, pad.p.y - 1.4) * 0.4);
    A[I.eR].copy(P[I.sR]).add(P[I.hR]).multiplyScalar(0.5).addScaledVector(UP, -0.12).addScaledVector(r, 0.08);
    A[I.eL].copy(P[I.sL]).add(P[I.hL]).multiplyScalar(0.5).addScaledVector(UP, -0.12).addScaledVector(r, -0.06);
    // paddle grip: handle points back toward the shoulder
    const toS = v3().subVectors(P[I.sR], padP);
    toS.addScaledVector(n, -toS.dot(n));
    if (toS.lengthSq() < 1e-4) toS.set(0, -1, 0);
    toS.normalize();
    this.handle = toS;
    P[I.hR].copy(padP).addScaledVector(toS, 0.22);
    // field events: both hands on the implement
    const two = !!a.twoHand;
    if (two) A[I.hL].copy(P[I.hR]).addScaledVector(toS, -0.08);
    const Wl = two ? W.map((w, i) => (i === I.hL ? 0 : w)) : W;
    if (two) P[I.hL].copy(A[I.hL]);
    this.stepFeet(dt, root, f, r, vel);
    A[I.kR].copy(P[I.hipR]).add(P[I.fR]).multiplyScalar(0.5).addScaledVector(f, 0.14 + crouch * 0.5);
    A[I.kL].copy(P[I.hipL]).add(P[I.fL]).multiplyScalar(0.5).addScaledVector(f, 0.14 + crouch * 0.5);
    // integrate
    const damp = Math.pow(0.82, dt * 60);
    for (let i = 0; i < J.length; i++) {
      if (!Wl[i]) { this.prev[i].copy(P[i]); continue; }
      const vx = (P[i].x - this.prev[i].x) * damp, vy = (P[i].y - this.prev[i].y) * damp, vz = (P[i].z - this.prev[i].z) * damp;
      this.prev[i].copy(P[i]);
      P[i].x += vx; P[i].y += vy; P[i].z += vz;
      const k = 1 - Math.pow(1 - STIFF[J[i]], dt * 60);
      P[i].lerp(A[i], k);
    }
    // bones
    const d = v3();
    for (let it = 0; it < 6; it++) {
      for (const [an, bn, len] of BONES) {
        const ia = I[an], ib = I[bn];
        const wa = Wl[ia], wb = Wl[ib];
        if (wa + wb === 0) continue;
        d.subVectors(P[ib], P[ia]);
        const L = d.length() || 1e-6;
        const diff = (L - len) / L / (wa + wb);
        P[ia].addScaledVector(d, diff * wa);
        P[ib].addScaledVector(d, -diff * wb);
      }
      for (const p of P) if (p.y < 0.03) p.y = 0.03;
    }
    this.draw(padP, n);
  }

  reset(root, f, r) {
    const pose = {
      pelvis: [0, 0.9, 0], chest: [0, 1.37, 0.05], head: [0, 1.67, 0.06], sR: [0.2, 1.41, 0.05], sL: [-0.2, 1.41, 0.05],
      eR: [0.3, 1.15, 0.1], hR: [0.35, 0.95, 0.3], eL: [-0.3, 1.15, 0.1], hL: [-0.3, 0.95, 0.25],
      hipR: [0.11, 0.86, 0], hipL: [-0.11, 0.86, 0], kR: [0.12, 0.45, 0.08], kL: [-0.12, 0.45, 0.08], fR: [0.14, 0.03, 0], fL: [-0.14, 0.03, 0],
    };
    J.forEach((n, i) => {
      const [x, y, z] = pose[n];
      this.p[i].copy(root).addScaledVector(r, x).addScaledVector(UP, y).addScaledVector(f, z);
      this.prev[i].copy(this.p[i]);
    });
    this.feet[0].at.copy(this.p[I.fR]); this.feet[1].at.copy(this.p[I.fL]);
    this.init = true;
  }

  /** Procedural stepping: a foot lifts when the body drifts too far from it. */
  stepFeet(dt, root, f, r, vel) {
    const sp = vel.length();
    const fi = [I.fR, I.fL];
    for (let k = 0; k < 2; k++) {
      const foot = this.feet[k], other = this.feet[1 - k];
      const home = v3().copy(root).addScaledVector(r, k === 0 ? 0.15 : -0.15).addScaledVector(vel, 0.16);
      home.y = 0.03;
      if (foot.step) {
        foot.step.t += dt / foot.step.dur;
        const t = Math.min(1, foot.step.t);
        foot.step.to.lerp(home.clone().addScaledVector(vel, 0.08), 0.2);
        foot.at.lerpVectors(foot.step.from, foot.step.to, t);
        foot.at.y = 0.03 + Math.sin(Math.PI * t) * (0.08 + Math.min(sp, 6) * 0.02);
        if (t >= 1) { foot.step = null; foot.at.y = 0.03; }
      } else if (!other.step && foot.at.distanceTo(home) > 0.26 - Math.min(sp, 6) * 0.015) {
        foot.step = { from: foot.at.clone(), to: home, t: 0, dur: clamp(0.24 - sp * 0.018, 0.11, 0.24) };
      }
      this.p[fi[k]].copy(foot.at);
    }
  }

  draw(padP, n) {
    const P = this.p, d = v3(), q = new THREE.Quaternion();
    for (const l of this.limbs) {
      d.subVectors(P[l.b], P[l.a]);
      const L = d.length();
      l.mesh.position.copy(P[l.a]).addScaledVector(d, 0.5);
      q.setFromUnitVectors(UP, d.normalize());
      l.mesh.quaternion.copy(q);
      l.mesh.scale.set(this.limbK, L, this.limbK);
    }
    for (const j of this.joints) { j.mesh.position.copy(P[j.i]); j.mesh.scale.setScalar(j.r * this.limbK); }
    // body frame from the shoulders: x across, y up the spine, z forward
    const across = v3().subVectors(P[I.sR], P[I.sL]).normalize();
    const spine = v3().subVectors(P[I.chest], P[I.pelvis]);
    const sl = spine.length();
    spine.normalize();
    const fwd = v3().crossVectors(spine, across).normalize(); // the way the player faces
    const x = v3().crossVectors(spine, fwd).normalize();
    this.tmpM.makeBasis(x, spine, fwd);
    this.torso.quaternion.setFromRotationMatrix(this.tmpM);
    this.torso.position.copy(P[I.pelvis]).addScaledVector(spine, sl * 0.55);
    const tw = this.torsoW;
    this.torso.scale.set(tw, sl + 0.14, 0.78 * tw);
    this.bodyAcc.position.copy(this.torso.position); this.bodyAcc.quaternion.copy(this.torso.quaternion);
    this.shAcc[0].position.copy(P[I.sR]); this.shAcc[1].position.copy(P[I.sL]);
    this.shAcc[0].quaternion.copy(this.torso.quaternion); this.shAcc[1].quaternion.copy(this.torso.quaternion);
    this.pelvisMesh.scale.set(0.165 * tw, 0.12, 0.13 * tw);
    this.pelvisMesh.position.copy(P[I.pelvis]);
    this.pelvisMesh.quaternion.copy(this.torso.quaternion);
    const hf = v3(fwd.x, 0, fwd.z).normalize();
    this.headG.position.copy(P[I.head]);
    this.headG.lookAt(P[I.head].x + hf.x, P[I.head].y + 0.15 * fwd.y, P[I.head].z + hf.z);
    for (const [k, fi, ki] of [[0, I.fR, I.kR], [1, I.fL, I.kL]]) {
      const shoe = this.shoes[k];
      shoe.position.copy(P[fi]).y -= 0.015;
      shoe.rotation.y = shoe.userData.yaw ?? 0;
      const sock = this.socks[k];
      d.subVectors(P[ki], P[fi]).normalize();
      sock.position.copy(P[fi]).addScaledVector(d, 0.07);
      sock.quaternion.setFromUnitVectors(UP, d);
    }
    // sleeves: the top 45% of each upper arm; shorts: the top 55% of each thigh
    for (const [m, a, b, f] of [[this.sleeves[0], I.sR, I.eR, 0.42], [this.sleeves[1], I.sL, I.eL, 0.42], [this.shorts[0], I.hipR, I.kR, 0.55], [this.shorts[1], I.hipL, I.kL, 0.55]]) {
      d.subVectors(P[b], P[a]);
      const L = d.length() * f;
      d.normalize();
      m.position.copy(P[a]).addScaledVector(d, L * 0.5);
      m.quaternion.setFromUnitVectors(UP, d);
      m.scale.set(this.limbK, L, this.limbK);
      m.visible = this.built !== false && (this.dressed.sleeves && (m === this.sleeves[0] || m === this.sleeves[1]) || this.dressed.shorts && (m === this.shorts[0] || m === this.shorts[1]));
    }
    if (this.skin) this.skin.pose(P, I);
    const mid = v3().addVectors(P[I.fR], P[I.fL]).multiplyScalar(0.5).lerp(P[I.pelvis], 0.5);
    this.contact.position.set(mid.x, 0.007, mid.z);
    const spread = P[I.fR].distanceTo(P[I.fL]);
    this.contact.scale.set(0.75 + spread * 0.6, 0.6 + spread * 0.6, 1);
    d.subVectors(P[I.hR], P[I.eR]).normalize();
    this.band.position.copy(P[I.hR]).addScaledVector(d, -0.05);
    this.band.quaternion.setFromUnitVectors(UP, d);
    // paddle: face normal n, handle toward the hand
    const y = this.handle.clone().negate();
    const px = v3().crossVectors(y, n).normalize();
    const z = v3().crossVectors(px, y).normalize();
    this.tmpM.makeBasis(px, y, z);
    this.pad.quaternion.setFromRotationMatrix(this.tmpM);
    this.pad.position.copy(padP);
    this.padShadow.position.set(padP.x, 0.009, padP.z);
    const showPad = !this.noPad;
    if (this.pad.visible !== showPad) this.pad.visible = this.padShadow.visible = showPad;
  }

  setFacing(side) {
    for (const s of this.shoes) s.userData.yaw = side > 0 ? Math.PI : 0;
  }
}
