import * as THREE from 'three';
import { canvasTex, grain, rnd, COND, makeCrowd, stands } from './gfx.js';
import { COURT } from './constants.js';
import { surface } from './pbr.js';

// A "setting" is the place the match is played: scenery, lights and sky.
// build(R) returns { group, look, update?, crowd?, spots?, beams?, glows? }:
//   look   sky colours, fog, light levels (applied by the renderer)
//   spots / beams / glows / crowd are thinned out on lower graphics settings.
const FX = COURT.HW + 3.6, FZ = COURT.HL + 4.6;
const std = (o) => new THREE.MeshStandardMaterial(o);

function makeBoard(R, w, h) {
  const st = { key: '' };
  const draw = (x, W, H) => {
    x.fillStyle = '#050a14'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(46,196,182,0.25)'); g.addColorStop(1, 'rgba(255,122,26,0.18)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#dfff2e'; x.font = `800 30px ${COND}`; x.fillText('PICKLEBALL SHOWDOWN', W / 2, 30);
    x.font = `800 112px ${COND}`;
    x.fillStyle = '#2ec4b6'; x.fillText(st.a ?? '0', W * 0.28, H * 0.56);
    x.fillStyle = '#ffffff'; x.fillText('–', W / 2, H * 0.53);
    x.fillStyle = '#e5484d'; x.fillText(st.b ?? '0', W * 0.72, H * 0.56);
    x.font = `700 26px ${COND}`; x.fillStyle = 'rgba(255,255,255,0.8)';
    x.fillText(st.na ?? 'YOU', W * 0.28, H * 0.86); x.fillText(st.nb ?? 'CPU', W * 0.72, H * 0.86);
    x.fillStyle = 'rgba(0,0,0,0.3)';
    for (let j = 0; j < H; j += 3) x.fillRect(0, j, W, 1);
  };
  const tex = canvasTex(512, 256, draw);
  R.texts.push(tex);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) }));
  return {
    mesh,
    update(game) {
      const Rf = game.ref, nb = (game.names?.[1] || 'CPU').toUpperCase();
      const key = `${Rf.score[0]}-${Rf.score[1]}-${Rf.games[0]}-${Rf.games[1]}-${nb}`;
      if (key === st.key) return;
      Object.assign(st, { key, a: String(Rf.score[0]), b: String(Rf.score[1]), na: `YOU · GAMES ${Rf.games[0]}`, nb: `${nb} · GAMES ${Rf.games[1]}` });
      tex.userData.redraw();
    },
  };
}

function flame(R, color = 0xff8a2a, size = 1.4) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.flameTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.set(size, size * 1.5, 1);
  s.userData = { size, phase: Math.random() * 6.28 };
  return s;
}
function flicker(flames, t) {
  for (const f of flames) {
    const k = 1 + 0.14 * Math.sin(t * 13 + f.userData.phase) + 0.08 * Math.sin(t * 31 + f.userData.phase * 2);
    f.scale.set(f.userData.size * k, f.userData.size * 1.5 * k, 1);
  }
}

/** Block-work stone texture, one course tall by default. */
function stoneTex(base, line, rep, { w = 256, h = 128, noise = 26 } = {}) {
  return canvasTex(w, h, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    grain(x, W, H, noise, 2);
    x.strokeStyle = line; x.lineWidth = 3;
    x.strokeRect(0, 0, W, H);
    x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
  }, { repeat: rep, grain: true, aniso: 8 });
}

// ======================================================================
// Night stadium
// ======================================================================
function stadium(R) {
  const g = new THREE.Group();
  const fx = FX, fz = FZ, fh = 2.2;
  const glows = [], beams = [], spots = [];
  // windscreens with the event name printed on them
  const drawScreen = (x, w, h) => {
    x.fillStyle = '#0d2a21'; x.fillRect(0, 0, w, h);
    x.font = `800 72px ${COND}`; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillStyle = 'rgba(255,255,255,0.82)'; x.textAlign = 'right'; x.fillText('PICKLEBALL', w / 2 - 8, h / 2 + 4);
    x.textAlign = 'left'; x.fillStyle = '#dfff2e'; x.fillText('SHOWDOWN', w / 2 + 8, h / 2 + 4);
    x.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < w; i += 3) x.fillRect(i, 0, 1, h);
  };
  const wall = (w, x, z, ry) => {
    const t = canvasTex(768, 128, drawScreen, { repeat: [Math.max(1, Math.round(w / 7)), 1] });
    R.texts.push(t);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, fh, 0.08), std({ map: t, roughness: 0.95 }));
    m.position.set(x, fh / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m);
  };
  wall(fx * 2, 0, -fz, 0); wall(fx * 2, 0, fz + 3, Math.PI);
  wall(fz * 2, -fx, 0, Math.PI / 2); wall(fz * 2, fx, 0, -Math.PI / 2);
  // scrolling LED boards on top of the windscreens
  const led = canvasTex(2048, 64, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#ff7a1a'); gr.addColorStop(0.5, '#ff3d6e'); gr.addColorStop(1, '#ff7a1a');
    x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h);
    x.font = `800 44px ${COND}`; x.textBaseline = 'middle'; x.textAlign = 'left';
    const msg = ['PICKLEBALL SHOWDOWN', '•', 'PRO TOUR', '•', 'DINK RESPONSIBLY', '•', 'NIGHT SESSION', '•', 'SHOWDOWN', '•', 'THIRD SHOT DROP', '•'];
    let px = 10;
    for (const m of msg) {
      if (px + x.measureText(m).width > w - 10) break;
      x.fillStyle = m === '•' ? '#dfff2e' : gr; x.fillText(m, px, h / 2 + 2); px += x.measureText(m).width + 26;
    }
    x.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
    for (let j = 0; j < h; j += 4) x.fillRect(0, j, w, 1);
  }, { repeat: [1.5, 1] });
  R.texts.push(led);
  const ledMat = std({ color: 0x000000, emissive: 0xffffff, emissiveMap: led, emissiveIntensity: 1.8, roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(fz * 2 - 0.2, 0.34), ledMat);
    b.position.set(sx * (fx - 0.05), fh + 0.17, 0); b.rotation.y = -sx * Math.PI / 2; g.add(b);
  }
  const far = new THREE.Mesh(new THREE.PlaneGeometry(fx * 2 - 0.2, 0.34), ledMat);
  far.position.set(0, fh + 0.17, -fz + 0.05); g.add(far);

  // stands with a crowd
  const seats = [];
  const concrete = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2a3140'; x.fillRect(0, 0, w, h); grain(x, w, h, 26, 2); }, { repeat: [8, 1], grain: true });
  const mats = {
    step: surface(std({ map: concrete, roughness: 0.92 }), 'concrete_layers_02', { repeat: [10, 0.6], tint: 0x59606e }), seat: std({ color: 0x1c3f6e, roughness: 0.6 }),
    rail: std({ color: 0x9aa3b2, metalness: 0.9, roughness: 0.25 }),
  };
  stands(g, seats, mats, { cx: -(fx + 0.8), cz: 0, along: 'z', rows: 9, len: 36, dir: -1 });
  stands(g, seats, mats, { cx: fx + 0.8, cz: 0, along: 'z', rows: 9, len: 36, dir: 1 });
  stands(g, seats, mats, { cx: 0, cz: -(fz + 0.8), along: 'x', rows: 8, len: 24, dir: -1 });
  const crowd = makeCrowd(g, seats);

  // roof ring: a dark truss with an LED ribbon under it
  const truss = std({ color: 0x151a22, metalness: 0.7, roughness: 0.5 });
  const ribbon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 2.2, 2.0) });
  const rx = fx + 8.6, rz = fz + 8.4, ry = 7.6;
  const beam = (w, x, z, rot) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, 0.6), truss); b.position.set(x, ry, z); b.rotation.y = rot; g.add(b);
    const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.08), ribbon); l.position.set(x, ry - 0.34, z); l.rotation.y = rot; g.add(l);
  };
  beam(rx * 2, 0, -rz, 0); beam(rz * 2, -rx, 0, Math.PI / 2); beam(rz * 2, rx, 0, Math.PI / 2);

  // video board above the far windscreen
  const board = makeBoard(R, 4.4, 2.2);
  const bz = -(fz + 0.35), by = fh + 1.45;
  board.mesh.position.set(0, by, bz); g.add(board.mesh);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.7, 2.5, 0.25), truss);
  frame.position.set(0, by, bz - 0.14); g.add(frame);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, by, 0.16), truss);
    leg.position.set(sx * 1.6, by / 2, bz - 0.2); g.add(leg);
  }

  // light towers: a pole, a bank of lamps, a glow and a faint beam
  const poleMat = std({ color: 0x2a2f38, metalness: 0.7, roughness: 0.45 });
  const lamps = canvasTex(256, 128, (x) => {
    x.fillStyle = '#20242c'; x.fillRect(0, 0, 256, 128);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const cx = 22 + i * 42, cy = 22 + j * 42;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, 18);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#fff1cf'); gr.addColorStop(1, '#5a5244');
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 17, 0, Math.PI * 2); x.fill();
    }
  });
  const lampMat = new THREE.MeshBasicMaterial({ map: lamps, color: new THREE.Color(4, 3.8, 3.4) });
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(0xfff1d6) } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(c, 0.045 * vY * vY * edge); }',
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * (fx + 10.6), pz = sz * (fz - 1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 15, 10), poleMat);
    pole.position.set(px, 7.5, pz); g.add(pole);
    const head = new THREE.Group();
    head.position.set(px - sx * 0.3, 15, pz);
    head.lookAt(0, 0, 0);
    head.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.3), poleMat));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.1), lampMat); face.position.z = 0.16; head.add(face);
    g.add(head);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.glow, color: 0xfff2d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    spr.scale.set(9, 9, 1); spr.position.copy(head.position).multiplyScalar(0.97); g.add(spr); glows.push(spr);
    const tgt = new THREE.Vector3(sx * 1.2, 0, sz * 2.5);
    const dir = tgt.clone().sub(head.position);
    const len = dir.length();
    const coneGeo = new THREE.CylinderGeometry(0.9, 5.5, len, 24, 1, true);
    coneGeo.translate(0, -len / 2, 0);
    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.copy(head.position);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    g.add(cone); beams.push(cone);
    const sp = new THREE.SpotLight(0xfff4e0, 55, 70, 0.5, 0.7, 1.5);
    sp.position.set(sx * (fx + 10.6), 15, sz * (fz - 1));
    sp.target.position.set(sx * 1.2, 0, sz * 2.5);
    g.add(sp, sp.target); spots.push(sp);
  }
  // a skyline of distant buildings with lit windows
  const win = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#0a0f18'; x.fillRect(0, 0, w, h);
    for (let j = 4; j < h; j += 12) for (let i = 4; i < w; i += 10) {
      if (Math.random() < 0.28) { x.fillStyle = Math.random() < 0.8 ? '#f6d28a' : '#9fd0ff'; x.fillRect(i, j, 5, 6); }
    }
  }, { repeat: [2, 2] });
  const cityMat = std({ color: 0x000000, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 0.6, fog: false });
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + rnd(-0.04, 0.04), d = rnd(110, 150);
    const h = rnd(8, 40), w = rnd(6, 14);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cityMat);
    b.position.set(Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d); b.lookAt(0, h / 2 - 1, 0);
    g.add(b);
  }
  return {
    group: g, crowd, spots, beams, glows,
    look: {
      sky: { top: 0x02050c, mid: 0x0a1630, hor: 0x2b2838 }, stars: 0.7, fog: [0x0a1322, 0.009],
      hemi: [0x9bb8ff, 0x10202a, 0.5], sun: { color: 0xfff1dc, intensity: 1.9, pos: [-7, 18, 6] },
      fill: { color: 0x7fa6ff, intensity: 0.5, pos: [8, 10, -12] }, exposure: 1.0,
      ground: 0x1a2c24, surround: { color: '#1e6a4c', grain: 22 }, env: 0.45,
      pool: 0.85, grade: { sat: 1.12, warm: -0.25, con: 0.2 },
    },
    update(dt, t, game) { led.offset.x = (t * 0.06) % 1; board.update(game); },
  };
}

// ======================================================================
// Coliseum at sunset
// ======================================================================
function ellipseRing(rxi, rzi, rxo, rzo) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, rxo, rzo, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, rxi, rzi, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ShapeGeometry(s, 72);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
const ellipsePerimeter = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

function coliseum(R) {
  const g = new THREE.Group();
  const rx0 = 13, rz0 = 21, step = 0.95, tiers = 8, h0 = 0.7, dh = 0.62;
  const flames = [];
  const sandTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#d6b57a'; x.fillRect(0, 0, w, h); grain(x, w, h, 30, 2);
    x.strokeStyle = 'rgba(150,110,60,0.18)'; x.lineWidth = 3;
    for (let i = 0; i < 40; i++) { x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + rnd(-14, 14), w * 0.7, y + rnd(-14, 14), w, y + rnd(-8, 8)); x.stroke(); }
  }, { repeat: [6, 9], grain: true });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 72), surface(std({ map: sandTex, roughness: 1 }), 'sand_01', { repeat: [9, 14], tint: 0xf2dcb4 }));
  floor.rotation.x = -Math.PI / 2; floor.scale.set(rx0 + 0.1, rz0 + 0.1, 1); floor.position.y = -0.03; floor.receiveShadow = true; g.add(floor);

  const riserTex = stoneTex('#b79b73', 'rgba(70,45,25,0.5)', [(ellipsePerimeter(rx0, rz0)) / 2.4, 1]);
  const riserMat = surface(std({ map: riserTex, roughness: 0.95, side: THREE.BackSide }), 'medieval_blocks_03', { repeat: [ellipsePerimeter(rx0, rz0) / 2.2, 0.3], tint: 0xe8d2b0 });
  const treadMat = surface(std({ color: 0xa88b62, roughness: 0.95 }), 'medieval_blocks_03', { repeat: [0.45, 0.45], tint: 0xd8c09a });
  const seats = [];
  for (let k = 0; k < tiers; k++) {
    const rxi = rx0 + k * step, rzi = rz0 + k * step;
    const top = h0 + k * dh, prev = k ? h0 + (k - 1) * dh : 0;
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, top - prev, 72, 1, true), riserMat);
    riser.scale.set(rxi, 1, rzi); riser.position.y = (prev + top) / 2; g.add(riser);
    const tread = new THREE.Mesh(ellipseRing(rxi, rzi, rxi + step, rzi + step), treadMat);
    tread.position.y = top; tread.receiveShadow = true; g.add(tread);
    if (k >= 1) {
      const a = rxi + step * 0.55, b = rzi + step * 0.55;
      const n = Math.floor(ellipsePerimeter(a, b) / 0.85);
      for (let i = 0; i < n; i++) {
        if (Math.random() < 0.12) continue;
        const th = (i / n) * Math.PI * 2;
        seats.push({ x: a * Math.cos(th), y: top + 0.02, z: b * Math.sin(th) });
      }
    }
  }
  const crowd = makeCrowd(g, seats, [0xf2ead8, 0xd9c7a0, 0xb04a3a, 0x7a2f2a, 0xe8d8b0, 0x2f4a6a, 0xcfa24a, 0x8a6a4a, 0xf0f0f0]);
  // outer wall with two storeys of arches
  const rxw = rx0 + tiers * step, rzw = rz0 + tiers * step, topH = h0 + (tiers - 1) * dh + 0.2, wallH = 11;
  const arches = canvasTex(256, 440, (x, w, h) => {
    x.fillStyle = '#b79b73'; x.fillRect(0, 0, w, h); grain(x, w, h, 26, 2);
    x.strokeStyle = 'rgba(70,45,25,0.35)'; x.lineWidth = 2;
    for (let j = 0; j < h; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    for (const y0 of [40, 250]) {
      const gr = x.createLinearGradient(0, y0, 0, y0 + 170);
      gr.addColorStop(0, '#120a06'); gr.addColorStop(1, '#3a2412');
      x.fillStyle = gr; x.beginPath(); x.moveTo(60, y0 + 170); x.lineTo(60, y0 + 60); x.arc(w / 2, y0 + 60, 68, Math.PI, 0); x.lineTo(196, y0 + 170); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(40,25,12,0.6)'; x.lineWidth = 6; x.stroke();
    }
    x.fillStyle = 'rgba(40,25,12,0.5)'; x.fillRect(0, 232, w, 8); x.fillRect(0, 428, w, 12);
  }, { repeat: [ellipsePerimeter(rxw, rzw) / 6, 1], grain: true });
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, wallH, 96, 1, true), surface(std({ map: arches, roughness: 0.95, side: THREE.BackSide }), 'medieval_blocks_03', { color: false, repeat: [ellipsePerimeter(rxw, rzw) / 2.2, 5], ao: false }));
  outer.scale.set(rxw, 1, rzw); outer.position.y = topH + wallH / 2; g.add(outer);
  // banners and torches
  const banner = canvasTex(128, 320, (x, w, h) => {
    x.fillStyle = '#7a1620'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d9a93a'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10);
    x.strokeStyle = '#d9a93a'; x.lineWidth = 4; x.strokeRect(10, 20, w - 20, h - 40);
    x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.fillStyle = '#e8c15a'; x.font = `800 52px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('SHOWDOWN', 0, 0); x.restore();
  });
  R.texts.push(banner);
  for (let i = 0; i < 8; i++) {
    const th = 0.2 + i * (Math.PI * 2 / 8);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6), std({ map: banner, roughness: 0.9, side: THREE.DoubleSide }));
    m.position.set((rxw - 0.2) * Math.cos(th), topH + 5.4, (rzw - 0.2) * Math.sin(th));
    m.lookAt(0, topH + 5.4, 0); g.add(m);
  }
  const poleMat = std({ color: 0x3a2c20, roughness: 0.8 });
  const bowlMat = std({ color: 0x4a4038, metalness: 0.6, roughness: 0.5 });
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2 + 0.26;
    const x = (rx0 - 0.4) * Math.cos(th), z = (rz0 - 0.4) * Math.sin(th);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2, 8), poleMat); pole.position.set(x, 1, z); g.add(pole);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.25, 12), bowlMat); bowl.position.set(x, 2.05, z); g.add(bowl);
    const f = flame(R, 0xff9a3a, 1.2); f.position.set(x, 2.55, z); g.add(f); flames.push(f);
  }
  return {
    group: g, crowd, glows: flames,
    look: {
      sky: { top: 0x1a1240, mid: 0x7a3a62, hor: 0xffa458 }, stars: 0.12, fog: [0x7a4a48, 0.005],
      hemi: [0xffd2a8, 0x3b2a22, 0.8], sun: { color: 0xffc58a, intensity: 2.5, pos: [-10, 10, -8] },
      fill: { color: 0xffe0c0, intensity: 0.55, pos: [6, 8, 14] }, exposure: 1.05, hideOut: true, hideSurround: false,
      ground: 0x8a6d44, surround: { color: '#c2a57a', grain: 30, tiles: true }, env: 0.55, hdri: 'venice_sunset',
      pool: 0.45, grade: { sat: 1.06, warm: 0.7, con: 0.16 },
    },
    update(dt, t) { flicker(flames, t); },
  };
}

// ======================================================================
// Pyramid summit at golden hour
// ======================================================================
function pyramid(R) {
  const g = new THREE.Group();
  const flames = [];
  const hx = 7.5, hz = 12.5;
  const block = (w, h, rep) => canvasTex(w, h, (x, W, H) => {
    x.fillStyle = '#c9a36a'; x.fillRect(0, 0, W, H); grain(x, W, H, 28, 2);
    x.fillStyle = 'rgba(255,230,170,0.25)'; x.fillRect(0, 0, W, 6);
    x.fillStyle = 'rgba(70,45,20,0.45)'; x.fillRect(0, H - 6, W, 6);
    x.fillStyle = 'rgba(70,45,20,0.3)';
    for (let i = 0; i < W; i += 96) x.fillRect(i + (Math.random() * 20), 6, 3, H - 12);
  }, { repeat: rep, grain: true, aniso: 8 });
  const stone = block(512, 64, [1, 1]);
  // the summit slab and the pyramid it sits on
  const slab = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.6, hz * 2), surface(std({ color: 0xc9a36a, map: block(256, 128, [6, 10]), roughness: 0.95 }), 'sandstone_blocks_05', { repeat: [6, 10], tint: 0xf0d8b0 }));
  slab.position.y = -0.31; slab.receiveShadow = true; g.add(slab);
  const bodyTex = block(512, 64, [4, 90]);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(hz * Math.SQRT2, (hz + 80) * Math.SQRT2, 100, 4, 1, true), surface(std({ map: bodyTex, roughness: 1 }), 'sandstone_blocks_05', { repeat: [16, 45], tint: 0xe8cc9c }));
  body.rotation.y = Math.PI / 4; body.scale.x = hx / hz; body.position.y = -50.6; g.add(body);
  // low parapet around the edge
  const par = surface(std({ map: block(256, 64, [6, 1]), roughness: 0.95 }), 'sandstone_blocks_05', { repeat: [7, 0.4], tint: 0xf0d8b0 });
  const wallBox = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, d), par); m.position.set(x, 0.4, z); m.castShadow = true; m.receiveShadow = true; g.add(m); };
  wallBox(hx * 2, 0.5, 0, -hz + 0.25); wallBox(hx * 2, 0.5, 0, hz - 0.25);
  wallBox(0.5, hz * 2, -hx + 0.25, 0); wallBox(0.5, hz * 2, hx - 0.25, 0);
  // gateway behind the far baseline, framing the horizon
  const gold = std({ color: 0xd9a93a, metalness: 0.8, roughness: 0.35 });
  const pm = surface(std({ map: block(128, 256, [1, 3]), roughness: 0.95 }), 'sandstone_blocks_05', { repeat: [0.6, 3.6], tint: 0xf0d8b0 });
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.5, 1.2), pm); p.position.set(sx * 4.4, 3.75, -hz + 1.2); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), gold); cap.position.set(sx * 4.4, 7.7, -hz + 1.2); g.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11, 1.1, 1.5), pm); lintel.position.set(0, 8.4, -hz + 1.2); lintel.castShadow = true; g.add(lintel);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.18, 1.6), gold); trim.position.set(0, 8.95, -hz + 1.2); g.add(trim);
  // obelisks and braziers
  for (const sx of [-1, 1]) {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 8.5, 4), pm); ob.position.set(sx * 6.5, 4.25, -hz + 2.6); ob.rotation.y = Math.PI / 4; ob.castShadow = true; g.add(ob);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4), gold); tip.position.set(sx * 6.5, 8.95, -hz + 2.6); tip.rotation.y = Math.PI / 4; g.add(tip);
  }
  const iron = std({ color: 0x2a2420, metalness: 0.7, roughness: 0.5 });
  for (const [x, z] of [[-6.6, -4], [6.6, -4], [-6.6, 4], [6.6, 4], [-6.6, 10], [6.6, 10]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.3, 8), iron); pole.position.set(x, 0.65, z); g.add(pole);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.28, 12), gold); bowl.position.set(x, 1.4, z); g.add(bowl);
    const f = flame(R, 0xffa040, 1.3); f.position.set(x, 1.95, z); g.add(f); flames.push(f);
  }
  // desert far below, distant pyramids and a low sun
  const sand = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c99a5a'; x.fillRect(0, 0, w, h); grain(x, w, h, 40, 4); }, { repeat: [200, 200], grain: true });
  const desert = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), surface(std({ map: sand, roughness: 1 }), 'coast_sand_01', { repeat: [400, 400], tint: 0xe0b078, normal: 0 }));
  desert.rotation.x = -Math.PI / 2; desert.position.y = -100; g.add(desert);
  const farMat = surface(std({ color: 0xc9a06a, roughness: 1 }), 'sandstone_blocks_05', { repeat: [40, 30], tint: 0xd8b888, normal: 0 });
  for (const [x, z, s] of [[-420, -520, 1], [260, -700, 1.3], [-120, -950, 1.6], [620, -300, 0.8]]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(220 * s, 190 * s, 4), farMat);
    p.rotation.y = Math.PI / 4; p.position.set(x, -100 + 95 * s, z); g.add(p);
  }
  const sunPos = new THREE.Vector3(-380, 30, -80);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4, 1.8), fog: false }));
  sun.position.copy(sunPos); sun.lookAt(0, 5, 0); g.add(sun);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.glow, color: 0xffb870, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.set(190, 190, 1); halo.position.copy(sunPos); g.add(halo);
  return {
    group: g, glows: [...flames, halo],
    look: {
      sky: { top: 0x1c1a4a, mid: 0xa8466e, hor: 0xffc070 }, stars: 0.25, fog: [0xe0a070, 0.0026],
      hemi: [0xffd9b0, 0x6a4a30, 0.9], sun: { color: 0xffcf9a, intensity: 3.0, pos: [-22, 9, -4] },
      fill: { color: 0x9fb4ff, intensity: 0.55, pos: [6, 6, 16] }, exposure: 1.05, hideOut: true,
      ground: 0xc99a5a, surround: { color: '#cfae78', grain: 30, tiles: true }, env: 0.6, hdri: 'rogland_sunset',
      pool: 0.3, grade: { sat: 1.1, warm: 0.85, con: 0.14 },
    },
    update(dt, t) { flicker(flames, t); },
  };
}

// ======================================================================
// Boxing ring
// ======================================================================
function ring(R) {
  const g = new THREE.Group();
  const spots = [], beams = [], glows = [];
  const RX = 6.9, RZ = 11.1;
  // the canvas
  const top = canvasTex(512, 800, (x, w, h) => {
    x.fillStyle = '#16213a'; x.fillRect(0, 0, w, h); grain(x, w, h, 20, 2);
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 10; x.strokeRect(24, 24, w - 48, h - 48);
    x.fillStyle = 'rgba(255,255,255,0.05)'; x.font = `800 150px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.save(); x.translate(w / 2, h * 0.14); x.fillText('KITCHEN', 0, 0); x.restore();
    x.save(); x.translate(w / 2, h * 0.86); x.rotate(Math.PI); x.fillText('KITCHEN', 0, 0); x.restore();
  }, { grain: true });
  const skirt = canvasTex(512, 64, (x, w, h) => {
    x.fillStyle = '#080a10'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e5484d'; x.fillRect(0, 0, w, 6);
    x.font = `800 40px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
    x.fillText('PICKLEBALL SHOWDOWN  ·  FIGHT NIGHT', w / 2, h / 2 + 3);
  }, { repeat: [3, 1] });
  R.texts.push(skirt);
  const sideMat = std({ map: skirt, roughness: 0.8 });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(RX * 2 + 0.4, 1.2, RZ * 2 + 0.4),
    [sideMat, sideMat, surface(std({ map: top, roughness: 0.85 }), 'denim_fabric', { color: false, repeat: [14, 22], normal: 0.7 }), std({ color: 0x050608 }), sideMat, sideMat]);
  plat.position.y = -0.61; plat.receiveShadow = true; g.add(plat);
  // ropes, corner posts and pads
  const ropeCols = [0xd8232a, 0xf4f4f4, 0x2358d8];
  const ropeY = [0.55, 0.98, 1.42];
  ropeY.forEach((y, i) => {
    const m = std({ color: ropeCols[i], roughness: 0.5 });
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, RX * 2, 8), m);
      r.rotation.z = Math.PI / 2; r.position.set(0, y, sz * RZ); g.add(r);
    }
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, RZ * 2, 8), m);
      r.rotation.x = Math.PI / 2; r.position.set(sx * RX, y, 0); g.add(r);
    }
  });
  const postCols = [0xd8232a, 0x2358d8, 0xf4f4f4, 0xf4f4f4];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.5), std({ color: postCols[i], roughness: 0.6 }));
    p.position.set(sx * RX, 0.85, sz * RZ); p.castShadow = true; g.add(p);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.9, 10), std({ color: 0x15171c, metalness: 0.7, roughness: 0.4 }));
    base.position.set(sx * RX, 0.95, sz * RZ); g.add(base);
  });
  // dark arena floor, ringside chairs and tiered seating
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), surface(std({ color: 0x0a0b10, roughness: 0.9 }), 'concrete_layers_02', { repeat: [60, 60], tint: 0x1c1e26 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.22; floor.receiveShadow = true; g.add(floor);
  const rise = new THREE.Group(); rise.position.y = -1.22; g.add(rise);
  const seats = [];
  const mats = {
    step: surface(std({ color: 0x1a1d27, roughness: 0.9 }), 'concrete_layers_02', { repeat: [10, 0.6], tint: 0x2a2d38 }), seat: std({ color: 0x7a1620, roughness: 0.6 }),
    rail: std({ color: 0x9aa3b2, metalness: 0.9, roughness: 0.25 }),
  };
  stands(rise, seats, mats, { cx: 0, cz: -(RZ + 4.5), along: 'x', rows: 8, len: 34, dir: -1, rowH: 0.6, rowD: 0.9 });
  stands(rise, seats, mats, { cx: -(RX + 4.5), cz: 0, along: 'z', rows: 8, len: 48, dir: -1, rowH: 0.6, rowD: 0.9 });
  stands(rise, seats, mats, { cx: RX + 4.5, cz: 0, along: 'z', rows: 8, len: 48, dir: 1, rowH: 0.6, rowD: 0.9 });
  const crowd = makeCrowd(rise, seats, [0x111218, 0x2a2f3a, 0x7a1620, 0xdadada, 0x3a4a6a, 0x8a6a3a, 0x1c3f6e, 0xb04a3a]);
  // overhead lighting rig
  const truss = std({ color: 0x15181f, metalness: 0.7, roughness: 0.5 });
  const rigY = 12;
  for (const [w, d, x, z] of [[RX * 2 + 8, 0.5, 0, -RZ - 3], [RX * 2 + 8, 0.5, 0, RZ + 3], [0.5, RZ * 2 + 6, -RX - 4, 0], [0.5, RZ * 2 + 6, RX + 4, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), truss); b.position.set(x, rigY, z); g.add(b);
  }
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.2) });
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(0xfff1d6) } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(c, 0.05 * vY * vY * edge); }',
  });
  for (const [x, z] of [[-4.5, -7], [4.5, -7], [-4.5, 7], [4.5, 7], [-4.5, 0], [4.5, 0]]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.9, 12), truss); can.position.set(x, rigY - 0.6, z); g.add(can);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16), lamp); face.rotation.x = Math.PI / 2; face.position.set(x, rigY - 1.06, z); g.add(face);
    const len = rigY - 0.2;
    const geo = new THREE.CylinderGeometry(0.45, 3.4, len, 20, 1, true); geo.translate(0, -len / 2, 0);
    const cone = new THREE.Mesh(geo, beamMat); cone.position.set(x, rigY - 1, z); g.add(cone); beams.push(cone);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.glow, color: 0xfff2d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    spr.scale.set(4, 4, 1); spr.position.set(x, rigY - 1.1, z); g.add(spr); glows.push(spr);
  }
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 6], [4, 6]]) {
    const sp = new THREE.SpotLight(0xfff0dd, 90, 40, 0.55, 0.8, 1.4);
    sp.position.set(x, rigY - 1, z); sp.target.position.set(x * 0.3, 0, z * 0.4);
    g.add(sp, sp.target); spots.push(sp);
  }
  // neon strips on the far wall and a big board above the far stand
  const neon = (c, x, y, w) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, -RZ - 17); g.add(m); };
  neon(new THREE.Color(0.3, 2.2, 2.4), 0, 7, 30); neon(new THREE.Color(2.4, 0.3, 1.2), 0, 6.3, 24); neon(new THREE.Color(2.4, 0.5, 0.3), 0, 5.6, 18);
  const board = makeBoard(R, 7, 3.5);
  board.mesh.position.set(0, 9.5, -RZ - 17.2); g.add(board.mesh);
  return {
    group: g, crowd, spots, beams, glows,
    look: {
      sky: { top: 0x020308, mid: 0x04060c, hor: 0x0a0c14 }, stars: 0, fog: [0x06070c, 0.016],
      hemi: [0x6677aa, 0x0a0a10, 0.34], sun: { color: 0xfff1e0, intensity: 1.35, pos: [0, 22, 3] },
      fill: { color: 0x5f7fff, intensity: 0.35, pos: [-8, 8, 10] }, exposure: 1.1, hideOut: true, hideSurround: true,
      ground: 0x0a0b10, surround: { color: '#16213a', grain: 20 }, env: 0.5, hdri: 'circus_arena',
      pool: 0.9, grade: { sat: 1.0, warm: 0.1, con: 0.26 },
    },
    update(dt, t, game) { board.update(game); },
  };
}

export const SETTINGS = {
  stadium: { name: 'Night Stadium', icon: '🏟️', blurb: 'Floodlit arena, roaring crowd', build: stadium },
  coliseum: { name: 'Coliseum', icon: '🏛️', blurb: 'Sunset over the sand', build: coliseum },
  pyramid: { name: 'Pyramid Summit', icon: '🔺', blurb: 'Golden hour above the desert', build: pyramid },
  ring: { name: 'Boxing Ring', icon: '🥊', blurb: 'Fight night under the lights', build: ring },
};
