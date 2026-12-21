import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// Realistic rigged people (CC0, built from MakeHuman data with ara3d), driven by the
// ragdoll. The physics stays exactly the same: each frame every bone is turned to
// point the way the matching ragdoll bone points, so the model runs, lunges and
// swings with the same wobbly, physical motion. Nothing here changes reach or timing.

const BASE = new URL('../assets/chars/', import.meta.url).href;
const loader = new GLTFLoader();
const cache = new Map();
// urls.json can send a model elsewhere (hosts that store .glb files apart from the page)
let where = null;
const urlFor = (name) => (where ||= fetch(`${BASE}urls.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
  .then((m) => (m[name] ? new URL(m[name], location.href).href : `${BASE}${name}.glb`));

export function loadModel(name) {
  if (!cache.has(name)) cache.set(name, urlFor(name).then((u) => loader.loadAsync(u)).then((g) => g.scene));
  return cache.get(name);
}

const HIP_H = 0.93; // every model is scaled so its hips sit at the ragdoll's standing hip height
const v = () => new THREE.Vector3();
const q = () => new THREE.Quaternion();
const _a = v(), _b = v(), _c = v(), _m = new THREE.Matrix4(), _q = q(), _q2 = q();
// rest pose basis of a model: it faces +Z, its right hand is at -X
const REST = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
const REST_INV = REST.clone().invert();

/** Rotation taking the model's rest frame onto a body frame (right, up, forward). */
function frameQ(right, up, out) {
  _a.copy(up).normalize();
  _c.crossVectors(_a, right).normalize(); // forward
  _b.crossVectors(_c, _a).normalize(); // right, made square to up
  _m.makeBasis(_b, _a, _c).multiply(REST_INV);
  return out.setFromRotationMatrix(_m);
}

// bones the ragdoll turns, with the joints they point between
// [bone, from joint, to joint, frame]  frame: which body frame gives the twist
const AIM = [
  ['Spine', 'pelvis', 'chest', 'torso'], ['Spine1', 'pelvis', 'chest', 'torso'], ['Spine2', 'pelvis', 'chest', 'torso'],
  ['Neck', 'chest', 'head', 'torso'],
  ['LeftArm', 'sL', 'eL', 'torso'], ['LeftForeArm', 'eL', 'hL', 'torso'],
  ['RightArm', 'sR', 'eR', 'torso'], ['RightForeArm', 'eR', 'hR', 'torso'],
  ['LeftUpLeg', 'hipL', 'kL', 'pelvis'], ['LeftLeg', 'kL', 'fL', 'pelvis'],
  ['RightUpLeg', 'hipR', 'kR', 'pelvis'], ['RightLeg', 'kR', 'fR', 'pelvis'],
];

export class SkinnedBody {
  constructor(template) {
    const o = this.obj = clone(template);
    const bones = {};
    o.traverse((n) => {
      if (n.isBone) bones[n.name.replace(/^mixamorig:?/, '')] = n;
      if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; }
    });
    this.bones = bones;
    o.updateMatrixWorld(true);
    // scale so the hips are at the ragdoll's hip height
    const hipY = bones.Hips.getWorldPosition(v()).y;
    o.scale.setScalar(HIP_H / hipY);
    o.updateMatrixWorld(true);
    // rest data: each bone's world rotation and the direction it points (to its child)
    this.rest = {};
    const child = { Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', RightArm: 'RightForeArm', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot' };
    for (const [name, b] of Object.entries(bones)) {
      const r = { q: b.getWorldQuaternion(q()), local: b.quaternion.clone() };
      if (child[name] && bones[child[name]]) r.dir = bones[child[name]].getWorldPosition(v()).sub(b.getWorldPosition(v())).normalize();
      this.rest[name] = r;
    }
    // bones in parent-first order, and the fixed world rotation above the hips
    this.order = [];
    bones.Hips.traverse((n) => { if (n.isBone) this.order.push(n); });
    this.top = bones.Hips.parent.getWorldQuaternion(q());
    this.topInv = bones.Hips.parent.matrixWorld.clone().invert();
    this.world = new Map();
    this.drive = new Map(AIM.map((a) => [a[0], a]));
    this.Qt = q(); this.Qp = q(); this.Qh = q(); this.Qf = q();
  }

  /** Fix extra meshes (armour and the like) to bones, placed in the rest pose. */
  addGear(build, M) {
    const o = this.obj, s = o.scale.x;
    build({
      M,
      at: (name, x, y, z) => {
        const b = this.bones[name], g = new THREE.Group();
        o.add(g);
        g.position.copy(b.getWorldPosition(v())).divideScalar(s).add(new THREE.Vector3(x, y, z).divideScalar(s));
        g.scale.setScalar(1 / s);
        o.updateMatrixWorld(true);
        b.attach(g); // keeps where it is now, then follows the bone
        return g;
      },
    });
  }

  /** Pose the model from ragdoll joint positions P (by name lookup I). */
  pose(P, I) {
    const B = this.bones, R = this.rest;
    // body frames: torso from the shoulders, pelvis from the hips, head and feet turned flat to the facing
    const right = _a.subVectors(P[I.sR], P[I.sL]).clone();
    const spine = v().subVectors(P[I.chest], P[I.pelvis]);
    frameQ(right, spine, this.Qt);
    frameQ(v().subVectors(P[I.hipR], P[I.hipL]), spine, this.Qp);
    const fwd = v().crossVectors(spine, right).normalize();
    const flatR = v(-fwd.z, 0, fwd.x); // right, level with the ground
    if (flatR.lengthSq() < 1e-6) flatR.set(1, 0, 0);
    frameQ(flatR, v(0, 1, 0), this.Qf);
    frameQ(right, v().subVectors(P[I.head], P[I.chest]).lerp(v(0, 1, 0), 0.4), this.Qh);
    // hips: where the ragdoll's pelvis is, turned with the hips
    const hp = v().copy(P[I.pelvis]);
    B.Hips.position.copy(hp.applyMatrix4(this.topInv));
    const W = this.world;
    for (const b of this.order) {
      const pw = b === B.Hips ? this.top : W.get(b.parent);
      const name = b.name.replace(/^mixamorig:?/, '');
      const r = R[name];
      let wq = null;
      if (b === B.Hips) wq = _q.copy(this.Qp).multiply(r.q);
      else if (this.drive.has(name)) {
        const [, a, c, fr] = this.drive.get(name);
        const F = fr === 'torso' ? this.Qt : this.Qp;
        wq = _q.copy(F).multiply(r.q);
        const now = _b.copy(r.dir).applyQuaternion(F);
        const want = _c.subVectors(P[I[c]], P[I[a]]);
        if (want.lengthSq() > 1e-8) wq.premultiply(_q2.setFromUnitVectors(now, want.normalize()));
      } else if (name === 'Head') wq = _q.copy(this.Qh).multiply(r.q);
      else if (name === 'LeftFoot' || name === 'RightFoot') wq = _q.copy(this.Qf).multiply(r.q);
      if (wq) {
        b.quaternion.copy(pw).invert().multiply(wq);
        W.set(b, (W.get(b) || q()).copy(wq));
      } else {
        W.set(b, (W.get(b) || q()).copy(pw).multiply(b.quaternion));
      }
    }
  }
}
