import * as THREE from 'three';
import { clamp } from './constants.js';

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
// what gets drawn: [a, b, radius, material]
const LIMBS = [
  ['pelvis', 'chest', 0.15, 'shirt'], ['sR', 'eR', 0.05, 'skin'], ['eR', 'hR', 0.045, 'skin'],
  ['sL', 'eL', 0.05, 'skin'], ['eL', 'hL', 0.045, 'skin'], ['hipR', 'kR', 0.075, 'shorts'],
  ['kR', 'fR', 0.058, 'skin'], ['hipL', 'kL', 0.075, 'shorts'], ['kL', 'fL', 0.058, 'skin'],
  ['sR', 'sL', 0.07, 'shirt'],
];
const STIFF = { pelvis: 0.5, chest: 0.14, head: 0.25, sR: 0.3, sL: 0.3, eR: 0.04, eL: 0.05, hR: 0, hL: 0.07, hipR: 0.7, hipL: 0.7, kR: 0.12, kL: 0.12, fR: 0, fL: 0 };
const W = J.map((n) => (n === 'hR' || n === 'fR' || n === 'fL' ? 0 : n === 'pelvis' ? 0.3 : 1));

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);

export class Ragdoll {
  constructor(scene, colors) {
    this.p = J.map(() => v3());
    this.prev = J.map(() => v3());
    this.anchor = J.map(() => v3());
    this.feet = [{ at: v3(), step: null }, { at: v3(), step: null }];
    this.init = false;
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
    this.mats = { shirt: mat(colors.shirt), shorts: mat(colors.shorts), skin: mat(colors.skin), shoe: mat(0xf2f2f2), joint: mat(colors.joint ?? 0x2a2f38) };
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
    const sph = new THREE.SphereGeometry(1, 14, 10);
    this.limbs = LIMBS.map(([a, b, r, m]) => {
      const mesh = new THREE.Mesh(cyl, this.mats[m]);
      mesh.castShadow = true; scene.add(mesh);
      return { a: I[a], b: I[b], r, mesh };
    });
    this.joints = ['eR', 'eL', 'kR', 'kL', 'hL', 'sR', 'sL'].map((n) => {
      const mesh = new THREE.Mesh(sph, this.mats.joint);
      mesh.scale.setScalar(n[0] === 'k' ? 0.07 : n[0] === 's' ? 0.075 : 0.05);
      mesh.castShadow = true; scene.add(mesh);
      return { i: I[n], mesh };
    });
    this.head = new THREE.Mesh(sph, this.mats.skin); this.head.scale.setScalar(0.12); this.head.castShadow = true; scene.add(this.head);
    this.cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, 1.25), this.mats.shorts); this.cap.castShadow = true; scene.add(this.cap);
    this.pelvisMesh = new THREE.Mesh(sph, this.mats.shorts); this.pelvisMesh.scale.set(0.17, 0.12, 0.13); this.pelvisMesh.castShadow = true; scene.add(this.pelvisMesh);
    this.shoes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.26), this.mats.shoe); m.castShadow = true; scene.add(m); return m; });
    // paddle
    const pad = new THREE.Group();
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.016), mat(colors.paddle));
    face.castShadow = true; pad.add(face);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.27, 0.01), mat(0x111111)); pad.add(edge);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 8), mat(0x15171b));
    handle.position.y = -0.19; pad.add(handle);
    scene.add(pad);
    this.pad = pad;
    // ground shadow under the paddle: lines the paddle up with the ball's shadow
    this.padShadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: colors.paddle, transparent: true, opacity: 0.45, depthWrite: false }));
    this.padShadow.rotation.x = -Math.PI / 2;
    this.padShadow.scale.set(1, 0.7, 1);
    scene.add(this.padShadow);
    this.tmpM = new THREE.Matrix4();
  }

  /** Push the chest back on a hard hit. */
  recoil(a, power) {
    const f = v3(0, 0, -a.side);
    this.p[I.chest].addScaledVector(f, -power * 0.004);
    this.p[I.head].addScaledVector(f, -power * 0.006);
  }

  update(dt, a) {
    const s = a.side;
    const f = v3(0, 0, -s), r = v3(s, 0, 0);
    const root = v3(a.pos.x, 0, a.pos.z);
    const vel = v3(a.vel.x, 0, a.vel.z);
    const pad = a.paddle;
    const padP = v3(pad.p.x, pad.p.y, pad.p.z), n = v3(pad.n.x, pad.n.y, pad.n.z);
    if (!this.init) this.reset(root, f, r);
    const P = this.p, A = this.anchor;
    const crouch = 0.06 + clamp((0.8 - pad.p.y) * 0.45, 0, 0.32) + Math.min(a.speed() / 6.4, 1) * 0.05;
    // anchors: where a balanced athlete would hold each joint
    const lean = v3(-a.acc.x, 0, -a.acc.z).multiplyScalar(0.006).clampLength(0, 0.18);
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
    this.stepFeet(dt, root, f, r, vel);
    A[I.kR].copy(P[I.hipR]).add(P[I.fR]).multiplyScalar(0.5).addScaledVector(f, 0.14 + crouch * 0.5);
    A[I.kL].copy(P[I.hipL]).add(P[I.fL]).multiplyScalar(0.5).addScaledVector(f, 0.14 + crouch * 0.5);
    // integrate
    const damp = Math.pow(0.82, dt * 60);
    for (let i = 0; i < J.length; i++) {
      if (!W[i]) { this.prev[i].copy(P[i]); continue; }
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
        const wa = W[ia], wb = W[ib];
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
      l.mesh.scale.set(l.r, L + (l.r > 0.1 ? 0.12 : 0), l.r);
    }
    for (const j of this.joints) j.mesh.position.copy(P[j.i]);
    this.head.position.copy(P[I.head]);
    this.cap.position.copy(P[I.head]).y += 0.02;
    this.pelvisMesh.position.copy(P[I.pelvis]);
    for (const [k, fi] of [[0, I.fR], [1, I.fL]]) {
      const shoe = this.shoes[k];
      shoe.position.copy(P[fi]);
      shoe.rotation.y = shoe.userData.yaw ?? 0;
    }
    // paddle: face normal n, handle toward the hand
    const y = this.handle.clone().negate();
    const x = new THREE.Vector3().crossVectors(y, n).normalize();
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    this.tmpM.makeBasis(x, y, z);
    this.pad.quaternion.setFromRotationMatrix(this.tmpM);
    this.pad.position.copy(padP);
    this.padShadow.position.set(padP.x, 0.009, padP.z);
  }

  setFacing(side) {
    for (const s of this.shoes) s.userData.yaw = side > 0 ? Math.PI : 0;
  }
}
