import * as THREE from 'three';
import { COURT, BALL, clamp, lerp } from './constants.js';
import { netHeight } from './physics.js';

const BALL_VIS = 1.7; // draw the ball a touch larger than life so it reads on screen

export class Renderer {
  constructor(canvas) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    this.r = r;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1424);
    this.scene.fog = new THREE.Fog(0x0b1424, 30, 70);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
    this.camPos = new THREE.Vector3(0, 5.2, COURT.HL + 7);
    this.camLook = new THREE.Vector3(0, 0, -2);
    this.shake = 0;
    this.markers = [];
    this.buildLights();
    this.buildCourt();
    this.buildNet();
    this.buildArena();
    this.buildBall();
    this.buildReticle();
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the whole court in frame on tall screens
    this.camera.fov = w / h < 1 ? 62 : w / h > 1.9 ? 41 : 48;
    this.camera.updateProjectionMatrix();
  }

  buildLights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xbfd8ff, 0x1b2a1f, 0.9));
    const sun = new THREE.DirectionalLight(0xfff3e0, 2.2);
    sun.position.set(-6, 16, 5);
    sun.castShadow = true;
    const coarse = matchMedia("(pointer: coarse)").matches;
    sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
    const sc = sun.shadow.camera;
    sc.left = -12; sc.right = 12; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 40;
    sun.shadow.bias = -0.0005;
    s.add(sun);
    const fill = new THREE.DirectionalLight(0x88aaff, 0.5);
    fill.position.set(8, 10, -8);
    s.add(fill);
  }

  plane(w, l, color, x, y, z) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, l),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  buildCourt() {
    const { W, L, HW, HL, NVZ } = COURT;
    this.plane(120, 120, 0x123a2c, 0, -0.01, 0);           // outer ground
    this.plane(W + 7, L + 9, 0x1f6b4f, 0, 0, 0);            // surround
    this.plane(W, L - 2 * NVZ, 0x2b5c9c, 0, 0.002, 0);     // court is split so
    this.plane(W, NVZ, 0x3c7bc0, 0, 0.002, -NVZ / 2);       // the kitchens read
    this.plane(W, NVZ, 0x3c7bc0, 0, 0.002, NVZ / 2);        // at a glance
    this.plane(W, (L - 2 * NVZ) / 2, 0x2b5c9c, 0, 0.002, -(HL + NVZ) / 2);
    this.plane(W, (L - 2 * NVZ) / 2, 0x2b5c9c, 0, 0.002, (HL + NVZ) / 2);
    const lw = 0.05, white = 0xf4f7fb, y = 0.004;
    const line = (w, l, x, z) => this.plane(w, l, white, x, y, z);
    line(lw, L + lw, -HW, 0); line(lw, L + lw, HW, 0);
    line(W, lw, 0, -HL); line(W, lw, 0, HL);
    line(W, lw, 0, -NVZ); line(W, lw, 0, NVZ);
    const cl = HL - NVZ;
    line(lw, cl, 0, -(NVZ + cl / 2)); line(lw, cl, 0, NVZ + cl / 2);
  }

  buildNet() {
    const g = new THREE.Group();
    const post = new THREE.MeshStandardMaterial({ color: 0x20242a, metalness: 0.6, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 12), post);
      p.position.set(sx * COURT.POST_X, 0.475, 0);
      p.castShadow = true;
      g.add(p);
    }
    // mesh texture
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.strokeStyle = 'rgba(20,20,24,0.9)'; x.lineWidth = 3;
    x.strokeRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(170, 22);
    const seg = 24;
    const geo = new THREE.PlaneGeometry(COURT.POST_X * 2, 1, seg, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i);
      const top = netHeight(px);
      pos.setY(i, py > 0 ? top : 0.03);
    }
    geo.computeVertexNormals();
    const net = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05, color: 0x222,
    }));
    net.castShadow = true;
    g.add(net);
    // white tape following the sag
    const pts = [];
    for (let i = 0; i <= seg; i++) {
      const px = -COURT.POST_X + (i / seg) * COURT.POST_X * 2;
      pts.push(new THREE.Vector3(px, netHeight(px), 0));
    }
    const tape = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.025, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    );
    tape.castShadow = true;
    g.add(tape);
    this.scene.add(g);
  }

  buildArena() {
    const s = this.scene;
    // windscreen fence
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x0e2c22, roughness: 1 });
    const fx = COURT.HW + 3.6, fz = COURT.HL + 4.6, fh = 2.2;
    const wall = (w, x, z, ry) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, fh, 0.08), fenceMat);
      m.position.set(x, fh / 2, z); m.rotation.y = ry; s.add(m);
    };
    wall(fx * 2, 0, -fz, 0); wall(fx * 2, 0, fz + 3, 0);
    wall(fz * 2, -fx, 0, Math.PI / 2); wall(fz * 2, fx, 0, Math.PI / 2);
    // sponsor-free boards: a bright stripe along the fence top
    const stripe = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, fz * 2), stripe);
      b.position.set(sx * fx, fh + 0.06, 0); s.add(b);
    }
    // stands with a crowd on both sides and behind the far baseline
    const seats = [];
    const tier = (cx, cz, along, rows, len, dir) => {
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < len; i++) {
          if (Math.random() < 0.12) continue;
          const off = (i - len / 2) * 0.62 + (Math.random() - 0.5) * 0.15;
          const back = r * 0.85;
          const x = along === 'z' ? cx + dir * back : cx + off;
          const z = along === 'z' ? cz + off : cz + dir * back;
          seats.push({ x, y: 0.6 + r * 0.55, z });
        }
      }
      const standMat = new THREE.MeshStandardMaterial({ color: 0x1a2233, roughness: 0.9 });
      for (let r = 0; r < rows; r++) {
        const w = len * 0.62;
        const g = along === 'z' ? new THREE.BoxGeometry(0.85, 0.3 + r * 0.55, w) : new THREE.BoxGeometry(w, 0.3 + r * 0.55, 0.85);
        const m = new THREE.Mesh(g, standMat);
        const back = r * 0.85;
        m.position.set(along === 'z' ? cx + dir * back : cx, (0.3 + r * 0.55) / 2, along === 'z' ? cz : cz + dir * back);
        s.add(m);
      }
    };
    tier(-(fx + 0.8), 0, 'z', 7, 34, -1);
    tier(fx + 0.8, 0, 'z', 7, 34, 1);
    tier(0, -(fz + 0.8), 'x', 6, 22, -1);
    const shirt = [0xff7a1a, 0xffffff, 0x4fb3e8, 0xe8e04f, 0xd94a4a, 0x2f3b52, 0x9fd36b, 0xf2a6c4];
    const geo = new THREE.CapsuleGeometry(0.17, 0.35, 3, 6);
    const mat = new THREE.MeshLambertMaterial();
    const crowd = new THREE.InstancedMesh(geo, mat, seats.length);
    const col = new THREE.Color();
    seats.forEach((p, i) => {
      col.setHex(shirt[(Math.random() * shirt.length) | 0]).multiplyScalar(0.55 + Math.random() * 0.45);
      crowd.setColorAt(i, col);
      p.phase = Math.random() * Math.PI * 2;
    });
    this.crowd = crowd; this.seats = seats; this.excite = 0;
    this.dummy = new THREE.Object3D();
    this.updateCrowd(0);
    s.add(crowd);
    // light towers
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.5 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 14, 8), poleMat);
      pole.position.set(sx * (fx + 7), 7, sz * (fz - 1)); s.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.3), headMat);
      head.position.set(sx * (fx + 6.6), 14, sz * (fz - 1)); head.lookAt(0, 0, 0); s.add(head);
    }
  }

  updateCrowd(t) {
    const d = this.dummy, ex = this.excite;
    this.seats.forEach((p, i) => {
      const jump = ex > 0.05 ? Math.max(0, Math.sin(t * 9 + p.phase)) * 0.35 * ex : Math.sin(t * 1.5 + p.phase) * 0.02;
      d.position.set(p.x, p.y + 0.35 + jump, p.z);
      d.updateMatrix();
      this.crowd.setMatrixAt(i, d.matrix);
    });
    this.crowd.instanceMatrix.needsUpdate = true;
  }

  buildBall() {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(BALL.R * BALL_VIS, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0xdfff2e, emissive: 0x4a5a00, roughness: 0.5 }),
    );
    m.castShadow = true;
    this.ballMesh = m;
    this.scene.add(m);
    // contact shadow helps judge height
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(BALL.R * 2.2, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    sh.rotation.x = -Math.PI / 2;
    this.ballShadow = sh;
    this.scene.add(sh);
    // motion trail
    this.trailN = 14;
    this.trailPts = Array.from({ length: this.trailN }, () => new THREE.Vector3());
    const tg = new THREE.BufferGeometry().setFromPoints(this.trailPts);
    this.trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xeaff6a, transparent: true, opacity: 0.5 }));
    this.trail.frustumCulled = false;
    this.scene.add(this.trail);
  }

  buildReticle() {
    const g = new THREE.RingGeometry(0.22, 0.3, 32);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.012;
    this.reticle = m;
    this.scene.add(m);
    const pg = new THREE.RingGeometry(0.12, 0.17, 24);
    const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    pm.rotation.x = -Math.PI / 2;
    pm.position.y = 0.011;
    pm.visible = false;
    this.preview = pm;
    this.scene.add(pm);
  }

  mark(x, z, color) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.1, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.013, z);
    this.scene.add(m);
    this.markers.push({ m, life: 1.6 });
  }

  /** Simple athletic figure; forward is +z in local space. */
  makeRig(shirt, shorts, skin = 0xe0b48f) {
    const root = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    const add = (parent, geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
    };
    const body = new THREE.Group(); root.add(body);
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.11, 0.92, 0); body.add(hip);
      add(hip, new THREE.CapsuleGeometry(0.075, 0.42, 4, 8), mat(shorts), 0, -0.25, 0);
      add(hip, new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), mat(skin), 0, -0.68, 0);
      add(hip, new THREE.BoxGeometry(0.11, 0.07, 0.24), mat(0xf2f2f2), 0, -0.9, 0.04);
      legs.push(hip);
    }
    const torso = new THREE.Group(); torso.position.y = 0.95; body.add(torso);
    add(torso, new THREE.CapsuleGeometry(0.17, 0.38, 4, 10), mat(shirt), 0, 0.3, 0);
    add(torso, new THREE.SphereGeometry(0.115, 16, 12), mat(skin), 0, 0.73, 0);
    add(torso, new THREE.SphereGeometry(0.118, 16, 8, 0, Math.PI * 2, 0, 1.2), mat(shorts), 0, 0.76, 0);
    // off arm
    const off = new THREE.Group(); off.position.set(0.22, 0.5, 0); torso.add(off);
    add(off, new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), mat(skin), 0, -0.28, 0);
    off.rotation.x = -0.6; off.rotation.z = 0.25;
    // paddle arm: yaw -> pitch -> arm along local -x
    const yaw = new THREE.Group(); yaw.position.set(-0.22, 0.5, 0); torso.add(yaw);
    const pitch = new THREE.Group(); yaw.add(pitch);
    const arm = add(pitch, new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), mat(skin), -0.3, 0, 0);
    arm.rotation.z = Math.PI / 2;
    const paddle = new THREE.Group(); paddle.position.set(-0.6, 0, 0); pitch.add(paddle);
    add(paddle, new THREE.BoxGeometry(0.12, 0.035, 0.035), mat(0x111111), -0.06, 0, 0);
    add(paddle, new THREE.BoxGeometry(0.26, 0.2, 0.016), mat(shirt), -0.24, 0, 0);
    root.userData = { legs, torso, yaw, pitch, body };
    this.scene.add(root);
    return root;
  }

  poseRig(rig, a, dt) {
    const u = rig.userData;
    rig.position.set(a.pos.x, 0, a.pos.z);
    rig.rotation.y = a.heading;
    const sp = Math.hypot(a.vel.x, a.vel.z);
    a.runPhase += sp * dt * 3.2;
    const swingL = Math.sin(a.runPhase) * Math.min(sp / 4, 1) * 0.8;
    u.legs[0].rotation.x = swingL; u.legs[1].rotation.x = -swingL;
    const crouch = a.ready ? 0.12 : 0.04;
    u.body.position.y = -crouch + Math.abs(Math.sin(a.runPhase)) * Math.min(sp / 5, 1) * 0.05;
    u.torso.rotation.x = crouch * 1.2 + Math.min(sp / 6, 1) * 0.15;
    // arm
    let yaw = 0.6, pitch = 0.9;
    const s = a.swing;
    if (s) {
      const k = clamp(s.t / s.dur, 0, 1);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      if (s.backhand) yaw = lerp(4.3, 1.9, e);
      else yaw = lerp(-1.3, 1.5, e);
      pitch = lerp(s.pitch, s.pitch - 0.2, e);
      if (s.overhead) { pitch = lerp(-1.1, 0.9, e); yaw = lerp(0.3, 1.2, e); }
      u.torso.rotation.y = (s.backhand ? 1 : -1) * lerp(0.5, -0.5, e);
    } else {
      u.torso.rotation.y = 0;
    }
    u.yaw.rotation.y = yaw;
    u.pitch.rotation.z = pitch;
  }

  update(dt, t, game) {
    const b = game.ball;
    this.ballMesh.position.set(b.p.x, b.p.y, b.p.z);
    this.ballMesh.visible = game.ballLive || game.state === 'point';
    this.ballShadow.visible = this.ballMesh.visible;
    this.ballShadow.position.set(b.p.x, 0.008, b.p.z);
    this.ballShadow.material.opacity = clamp(0.55 - b.p.y * 0.12, 0.12, 0.55);
    this.ballShadow.scale.setScalar(1 + b.p.y * 0.3);
    // trail
    for (let i = this.trailN - 1; i > 0; i--) this.trailPts[i].copy(this.trailPts[i - 1]);
    this.trailPts[0].set(b.p.x, b.p.y, b.p.z);
    if (!this.ballMesh.visible) this.trailPts.forEach((p) => p.copy(this.trailPts[0]));
    this.trail.geometry.setFromPoints(this.trailPts);
    const sp = Math.hypot(b.v.x, b.v.y, b.v.z);
    this.trail.material.opacity = clamp((sp - 6) / 14, 0, 0.7);
    // markers
    this.markers = this.markers.filter((k) => {
      k.life -= dt;
      k.m.material.opacity = clamp(k.life, 0, 0.9);
      k.m.scale.setScalar(1 + (1.6 - k.life) * 0.6);
      if (k.life <= 0) { this.scene.remove(k.m); k.m.geometry.dispose(); return false; }
      return true;
    });
    // crowd
    this.excite = Math.max(0, this.excite - dt * 0.35);
    this.updateCrowd(t);
    // camera: behind the near baseline, drifting with the player and ball
    const h = game.human.pos;
    const tx = h.x * 0.45 + b.p.x * 0.1;
    this.camPos.lerp(new THREE.Vector3(tx, 4.9, Math.max(COURT.HL + 5.6, h.z + 4.8)), 1 - Math.exp(-dt * 3));
    this.camLook.lerp(new THREE.Vector3(tx * 0.5, 0.2, -2.8 + Math.max(0, h.z - COURT.HL) * 0.3), 1 - Math.exp(-dt * 3));
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 0.8);
    }
    this.camera.lookAt(this.camLook);
    this.r.render(this.scene, this.camera);
  }

  /** Mouse ray onto the court surface. */
  pick(ndcX, ndcY) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y >= -1e-4) return null;
    const t = -o.y / d.y;
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
}
