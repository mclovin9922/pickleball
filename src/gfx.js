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
const SHIRTS = [0xff7a1a, 0xffffff, 0x4fb3e8, 0xe8e04f, 0xd94a4a, 0x2f3b52, 0x9fd36b, 0xf2a6c4, 0x2ec4b6, 0x6a4cff];
const SKINS = [0xf1c7a5, 0xe0b48f, 0xc98e66, 0x9a6544, 0x6b4430, 0xf6d8bf];

/**
 * Instanced spectators on the given seats ({x, y, z}). Returns a handle for
 * updateCrowd(). Bodies and heads are separate instanced meshes.
 */
export function makeCrowd(parent, seats, palette = SHIRTS) {
  seats.sort(() => Math.random() - 0.5); // so thinning for lower graphics settings is even
  const bodyGeo = new THREE.CapsuleGeometry(0.19, 0.34, 3, 6);
  bodyGeo.translate(0, 0.36, 0);
  const crowd = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), seats.length);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshLambertMaterial(), seats.length);
  const col = new THREE.Color();
  seats.forEach((p, i) => {
    col.setHex(palette[(Math.random() * palette.length) | 0]).multiplyScalar(rnd(0.6, 1));
    crowd.setColorAt(i, col);
    heads.setColorAt(i, col.setHex(SKINS[(Math.random() * SKINS.length) | 0]));
    p.phase = Math.random() * Math.PI * 2;
    p.size = rnd(0.9, 1.1);
  });
  crowd.frustumCulled = heads.frustumCulled = false;
  parent.add(crowd, heads);
  const h = { crowd, heads, seats, total: seats.length, frame: 0, dummy: new THREE.Object3D() };
  updateCrowd(h, 0, 0, true);
  return h;
}

export function setCrowdDensity(h, f) {
  if (!h) return;
  h.crowd.count = h.heads.count = Math.floor(h.total * f);
  updateCrowd(h, 0, 0, true);
}

/** Animate the crowd. Throttled: idle sway updates rarely, a cheering crowd every other frame. */
export function updateCrowd(h, t, excite, force = false) {
  if (!h) return;
  h.frame++;
  if (!force && h.frame % (excite > 0.05 ? 2 : 8) !== 0) return;
  const d = h.dummy, n = h.crowd.count;
  for (let i = 0; i < n; i++) {
    const p = h.seats[i];
    const jump = excite > 0.05 ? Math.max(0, Math.sin(t * 9 + p.phase)) * 0.4 * excite : Math.sin(t * 1.5 + p.phase) * 0.015;
    const sway = Math.sin(t * 0.9 + p.phase * 2) * 0.05;
    d.position.set(p.x, p.y + jump, p.z);
    d.rotation.set(0, 0, sway);
    d.scale.setScalar(p.size);
    d.updateMatrix();
    h.crowd.setMatrixAt(i, d.matrix);
    d.position.y += 0.82 * p.size;
    d.updateMatrix();
    h.heads.setMatrixAt(i, d.matrix);
  }
  h.crowd.instanceMatrix.needsUpdate = true;
  h.heads.instanceMatrix.needsUpdate = true;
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
