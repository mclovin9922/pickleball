import * as THREE from 'three';

export const COND = "'Barlow Condensed', 'Arial Narrow', sans-serif";
export const rnd = (a, b) => a + Math.random() * (b - a);

/** A canvas-drawn texture. `redraw()` repaints it (used once the web font has loaded). */
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: !!opts.grain });
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = opts.aniso ?? 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  t.userData.redraw = () => { x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; };
  return t;
}

/** Speckle noise over a canvas: the grain of acrylic court paint, sand, fabric, concrete. */
export function grain(x, w, h, amt, size = 1) {
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y += size) {
    for (let i = 0; i < w; i += size) {
      const n = (Math.random() - 0.5) * amt;
      for (let yy = 0; yy < size && y + yy < h; yy++) {
        for (let ii = 0; ii < size && i + ii < w; ii++) {
          const k = ((y + yy) * w + i + ii) * 4;
          d[k] += n; d[k + 1] += n; d[k + 2] += n;
        }
      }
    }
  }
  x.putImageData(img, 0, 0);
}

export function glowTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,250,235,0.55)', outer = 'rgba(255,240,210,0.12)') {
  return canvasTex(128, 128, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, inner); g.addColorStop(0.25, mid); g.addColorStop(0.6, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
}

// ---------- stands and crowd, shared by the settings that have spectators ----------
const SHIRTS = [0xe8742a, 0xf2f2ee, 0x3f8fc4, 0xd8c84a, 0xb53b3b, 0x2a3346, 0x7fb35a, 0xd994b0, 0x2aa59a, 0x5a46c8, 0x1b1d22, 0x8a8f99];
const SKINS = [0xf1c7a5, 0xe0b48f, 0xc98e66, 0x9a6544, 0x6b4430, 0xf6d8bf];
const HAIRS = [0x1a120c, 0x2e1c10, 0x5a3a1e, 0x8a6a3a, 0xc9a35a, 0x3a3a3a, 0xbdbdbd, 0x6e2a14];
const PANTS = [0x1c2433, 0x2b2b2b, 0x3a4660, 0x5a5048, 0x6a7280, 0x232a20];

// One seated spectator built from simple parts. Each vertex carries which part
// it belongs to (0 shirt, 1 skin, 2 hair, 3 pants, 4 arm sleeve / hand) so a
// single instanced draw can colour every person differently and raise their arms.
let PERSON = null;
function personGeo() {
  if (PERSON) return PERSON;
  const parts = [];
  const add = (geo, part, tf) => { tf(geo); const n = geo.attributes.position.count; geo.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); parts.push(geo.toNonIndexed()); };
  // torso: wider at the shoulders, slightly hunched
  add(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 10, 2), 0, (g) => { g.scale(1, 1, 0.62); g.translate(0, 0.56, 0); });
  add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, (g) => { g.scale(1, 0.4, 0.62); g.translate(0, 0.8, 0); });
  // neck and head
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8), 1, (g) => g.translate(0, 0.86, 0.01));
  add(new THREE.SphereGeometry(0.105, 12, 9), 1, (g) => { g.scale(0.92, 1.08, 1); g.translate(0, 0.99, 0.02); });
  // hair: a cap over the back and top of the head
  add(new THREE.SphereGeometry(0.112, 12, 8, 0, Math.PI * 2, 0, 1.25), 2, (g) => { g.rotateX(-0.35); g.scale(0.95, 1.05, 1.02); g.translate(0, 1.0, 0.0); });
  // thighs forward on the seat, shins down
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8), 3, (g) => { g.rotateX(Math.PI / 2); g.translate(sx * 0.09, 0.33, 0.2); });
    add(new THREE.CapsuleGeometry(0.06, 0.34, 3, 8), 3, (g) => { g.translate(sx * 0.09, 0.12, 0.38); });
    // arms hang from the shoulder to the lap; the shader swings them up to cheer
    add(new THREE.CapsuleGeometry(0.055, 0.42, 3, 8), 4, (g) => { g.translate(0, -0.25, 0); g.rotateX(-0.45); g.translate(sx * 0.215, 0.76, 0.0); });
  }
  const g = mergeGeos(parts);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  PERSON = g;
  return g;
}

function mergeGeos(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'part']) {
    const size = list[0].attributes[name].itemSize, arr = new Float32Array(n * size);
    let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

function crowdMaterial() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float part; attribute vec3 cShirt; attribute vec3 cSkin; attribute vec3 cHair; attribute vec3 cPants; attribute float cheer;
        varying vec3 vCol;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCol = part < 0.5 ? cShirt : part < 1.5 ? cSkin : part < 2.5 ? cHair : part < 3.5 ? cPants : cShirt;
        if (part > 3.5) {
          // swing the arm up around its shoulder: a two-handed cheer
          float side = sign(transformed.x);
          vec3 sh = vec3(side * 0.215, 0.76, 0.0);
          vec3 q = transformed - sh;
          float a = cheer * 2.7;
          float c = cos(a), s = sin(a);
          q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c);
          float o = -side * cheer * 0.35; float co = cos(o), so = sin(o);
          q = vec3(q.x * co - q.y * so, q.x * so + q.y * co, q.z);
          transformed = sh + q;
          // hands: skin at the far end of the arm
          if (length(q) > 0.42) vCol = cSkin;
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        if (part > 3.5) { float a = cheer * 2.7; float c = cos(a), s = sin(a); objectNormal = vec3(objectNormal.x, objectNormal.y * c - objectNormal.z * s, objectNormal.y * s + objectNormal.z * c); }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCol;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * vCol, opacity );');
  };
  return m;
}

/**
 * Instanced spectators on the given seats ({x, y, z, ry?}). Returns a handle for
 * updateCrowd(). Everyone is one instanced draw; shirts, skin, hair and trousers
 * vary per person, and arms go up when the crowd cheers.
 */
export function makeCrowd(parent, seats, palette = SHIRTS) {
  seats.sort(() => Math.random() - 0.5); // so thinning for lower graphics settings is even
  const geo = personGeo().clone();
  const N = seats.length;
  const mk = (n) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n);
  const cs = mk(3), ck = mk(3), chh = mk(3), cp = mk(3), cheer = mk(1);
  cheer.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('cShirt', cs); geo.setAttribute('cSkin', ck); geo.setAttribute('cHair', chh); geo.setAttribute('cPants', cp); geo.setAttribute('cheer', cheer);
  const crowd = new THREE.InstancedMesh(geo, crowdMaterial(), N);
  const col = new THREE.Color();
  const pick = (a) => a[(Math.random() * a.length) | 0];
  seats.forEach((p, i) => {
    col.setHex(pick(palette)).multiplyScalar(rnd(0.7, 1)); cs.setXYZ(i, col.r, col.g, col.b);
    col.setHex(pick(SKINS)); ck.setXYZ(i, col.r, col.g, col.b);
    col.setHex(Math.random() < 0.12 ? pick(palette) : pick(HAIRS)); chh.setXYZ(i, col.r, col.g, col.b);
    col.setHex(pick(PANTS)); cp.setXYZ(i, col.r, col.g, col.b);
    p.phase = Math.random() * Math.PI * 2;
    p.size = rnd(0.9, 1.08);
    p.fan = Math.random(); // how readily this one jumps up
    p.cheer = 0;
    if (p.ry === undefined) p.ry = Math.atan2(-p.x, -p.z); // face the court
  });
  crowd.frustumCulled = false;
  crowd.castShadow = false;
  parent.add(crowd);
  // camera flashes: a few bright points that pop when the crowd goes wild
  const fp = new Float32Array(Math.min(N, 220) * 3);
  for (let i = 0; i < fp.length / 3; i++) { const p = seats[(Math.random() * N) | 0]; fp.set([p.x, p.y + 1.05, p.z], i * 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  fg.setAttribute('a', new THREE.BufferAttribute(new Float32Array(fp.length / 3), 1).setUsage(THREE.DynamicDrawUsage));
  const flashes = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float a; varying float vA; void main(){ vA = a; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = 90.0 * a / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * g * vA * 2.0, g * vA); }',
  }));
  flashes.frustumCulled = false;
  parent.add(flashes);
  const h = { crowd, flashes, seats, total: N, frame: 0, dummy: new THREE.Object3D(), cheer };
  updateCrowd(h, 0, 0, true);
  return h;
}

export function setCrowdDensity(h, f) {
  if (!h) return;
  h.crowd.count = Math.floor(h.total * f);
  updateCrowd(h, 0, 0, true);
}

/** Animate the crowd. Throttled: idle sway updates rarely, a cheering crowd every other frame. */
export function updateCrowd(h, t, excite, force = false) {
  if (!h) return;
  h.frame++;
  const hot = excite > 0.05;
  // flashes: cheap, every frame while hot
  const fa = h.flashes.geometry.attributes.a;
  if (hot || h.flashOn) {
    h.flashOn = hot;
    for (let i = 0; i < fa.count; i++) {
      let v = fa.array[i] * 0.8;
      if (hot && Math.random() < 0.012 * excite) v = 1;
      fa.array[i] = v < 0.02 ? 0 : v;
    }
    fa.needsUpdate = true;
  }
  if (!force && h.frame % (hot ? 2 : 8) !== 0) return;
  const d = h.dummy, n = h.crowd.count, ch = h.cheer.array;
  for (let i = 0; i < n; i++) {
    const p = h.seats[i];
    // the keenest fans are up first; everyone joins when it's loud
    const want = hot && p.fan < 0.35 + excite * 0.8 ? 1 : 0;
    p.cheer += (want - p.cheer) * (hot ? 0.35 : 0.15);
    const bounce = p.cheer > 0.3 ? Math.max(0, Math.sin(t * 9 + p.phase)) * 0.12 * excite : 0;
    const stand = p.cheer * 0.3;
    const sway = Math.sin(t * 0.9 + p.phase * 2) * 0.04;
    d.position.set(p.x, p.y - 0.26 + stand + bounce, p.z);
    d.rotation.set(-p.cheer * 0.1, p.ry + Math.sin(t * 0.3 + p.phase) * 0.15, sway);
    d.scale.setScalar(p.size);
    d.updateMatrix();
    h.crowd.setMatrixAt(i, d.matrix);
    ch[i] = p.cheer * (0.75 + 0.25 * Math.sin(t * 6 + p.phase));
  }
  h.crowd.instanceMatrix.needsUpdate = true;
  h.cheer.needsUpdate = true;
}

/** A tier of stepped seating along one side. Pushes seat positions into `seats`. */
export function stands(group, seats, mats, { cx, cz, along, rows, len, dir, rowH = 0.55, rowD = 0.85, skip = 0.1 }) {
  const Z = along === 'z', w = len * 0.62;
  for (let r = 0; r < rows; r++) {
    const hgt = 0.3 + r * rowH, back = r * rowD;
    const m = new THREE.Mesh(Z ? new THREE.BoxGeometry(rowD, hgt, w) : new THREE.BoxGeometry(w, hgt, rowD), mats.step);
    m.position.set(Z ? cx + dir * back : cx, hgt / 2, Z ? cz : cz + dir * back);
    m.receiveShadow = true; group.add(m);
    const seat = new THREE.Mesh(Z ? new THREE.BoxGeometry(0.42, 0.08, w - 0.4) : new THREE.BoxGeometry(w - 0.4, 0.08, 0.42), mats.seat);
    seat.position.set(Z ? cx + dir * (back + 0.12) : cx, hgt + 0.04, Z ? cz : cz + dir * (back + 0.12));
    group.add(seat);
    for (let i = 0; i < len; i++) {
      if (Math.random() < skip) continue;
      const off = (i - len / 2) * 0.62 + rnd(-0.07, 0.07);
      seats.push({ x: Z ? cx + dir * (back + 0.12) : cx + off, y: hgt + 0.08, z: Z ? cz + off : cz + dir * (back + 0.12) });
    }
  }
  if (mats.rail) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w, 8), mats.rail);
    if (Z) rail.rotation.x = Math.PI / 2; else rail.rotation.z = Math.PI / 2;
    rail.position.set(Z ? cx - dir * 0.45 : cx, 1.05, Z ? cz : cz - dir * 0.45);
    group.add(rail);
  }
}
