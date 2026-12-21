import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { COURT, BALL, clamp } from './constants.js';
import { netHeight } from './physics.js';
import { Ragdoll } from './ragdoll.js';

const BALL_VIS = 1.7; // draw the ball a touch larger than life so it reads on screen

// Graphics presets. Phones default to medium.
export const QUALITY = {
  high: { dpr: 2, post: true, bloomScale: 0.5, shadow: 2048, soft: true, spots: true, crowd: 1 },
  medium: { dpr: 1.5, post: true, bloomScale: 0.35, shadow: 1024, soft: true, spots: true, crowd: 0.75 },
  low: { dpr: 1, post: false, bloomScale: 0.25, shadow: 1024, soft: false, spots: false, crowd: 0.5 },
};

const COND = "'Barlow Condensed', 'Arial Narrow', sans-serif";
const rnd = (a, b) => a + Math.random() * (b - a);

function canvasTex(w, h, draw, opts = {}) {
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

/** Speckle noise over a canvas: the grain of acrylic court paint, fabric, concrete. */
function grain(x, w, h, amt, size = 1) {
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

function glowTex() {
  return canvasTex(128, 128, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,250,235,0.55)');
    g.addColorStop(0.6, 'rgba(255,240,210,0.12)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
}

export class Renderer {
  constructor(canvas, quality = 'high') {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    this.r = r;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a1322, 0.009);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
    this.camPos = new THREE.Vector3(0, 5.2, COURT.HL + 7);
    this.camLook = new THREE.Vector3(0, 0, -2);
    this.shake = 0;
    this.markers = [];
    this.puffs = [];
    this.texts = [];
    this.glow = glowTex();
    this.q = QUALITY[quality] || QUALITY.high;
    this.buildSky();
    this.buildEnvironment();
    this.buildLights();
    this.buildCourt();
    this.buildNet();
    this.buildArena();
    this.buildBall();
    this.buildReticle();
    this.buildComposer();
    this.setQuality(quality);
    addEventListener('resize', () => this.resize());
    addEventListener('viewfit', () => this.resize());
    // canvas text uses the web font: redraw once it has loaded
    document.fonts?.ready.then(() => this.texts.forEach((t) => t.userData.redraw()));
  }

  // ---------- quality & sizing ----------
  setQuality(name) {
    const q = this.q = QUALITY[name] || QUALITY.high;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.sun.shadow.radius = q.soft ? 3 : 1;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    for (const s of this.spots) s.visible = q.spots;
    const n = Math.floor(this.seats.length * q.crowd);
    this.crowd.count = n; this.heads.count = n;
    this.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
    this.resize();
  }

  resize() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio, this.q.dpr);
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // keep the whole court in frame on tall screens
    this.camera.fov = w / h < 1 ? 62 : w / h > 1.9 ? 41 : 48;
    this.camera.updateProjectionMatrix();
  }

  buildComposer() {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const cp = new EffectComposer(this.r, rt);
    cp.addPass(new RenderPass(this.scene, this.camera));
    // only really bright things bloom: lamps, LED boards, the ball's glow
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 1.3);
    // blur at a fraction of the screen's resolution: the glow is soft anyway, and it's much cheaper
    const setSize = this.bloom.setSize.bind(this.bloom);
    this.bloom.setSize = (w, h) => setSize(Math.max(64, Math.round(w * this.q.bloomScale * 2)), Math.max(64, Math.round(h * this.q.bloomScale * 2)));
    cp.addPass(this.bloom);
    cp.addPass(new OutputPass());
    // vignette and a touch of contrast, after tone mapping
    cp.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null }, amount: { value: 0.3 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5;
          float v = smoothstep(0.85, 0.25, length(d * vec2(1.0, 1.3)));
          c.rgb = mix(c.rgb * (1.0 - amount), c.rgb, v);
          c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.15);
          gl_FragColor = c; }`,
    }));
    this.composer = cp;
  }

  // ---------- sky & environment ----------
  buildSky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x02050c) }, mid: { value: new THREE.Color(0x0a1630) }, hor: { value: new THREE.Color(0x2b2838) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP;
        void main(){ float h = vP.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.2, h)); c = mix(c, top, smoothstep(0.2, 0.75, h));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat));
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rnd(0.2, 1));
      pos.set([Math.sin(ph) * Math.cos(th) * 280, Math.cos(ph) * 280, Math.sin(ph) * Math.sin(th) * 280], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfd0ff, size: 0.9, fog: false, transparent: true, opacity: 0.7 })));
  }

  buildEnvironment() {
    // a dim arena with bright floodlight panels, for reflections on paddles, posts and the court's sheen
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0a1220);
    const panel = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.8, 5.2) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), panel);
      m.position.set(sx * 14, 16, sz * 14); m.lookAt(0, 0, 0); env.add(m);
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0x143a5e }));
    ground.rotation.x = -Math.PI / 2; env.add(ground);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x1a2438, side: THREE.BackSide }));
    ring.position.y = 3; env.add(ring);
    const pm = new THREE.PMREMGenerator(this.r);
    this.scene.environment = pm.fromScene(env, 0.03).texture;
    this.scene.environmentIntensity = 0.45;
    pm.dispose();
  }

  buildLights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0x9bb8ff, 0x10202a, 0.5));
    // the main floodlight bank, high above: the only shadow caster
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.9);
    sun.position.set(-7, 18, 6);
    sun.castShadow = true;
    const sc = sun.shadow.camera;
    sc.left = -12; sc.right = 12; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 45;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    s.add(sun);
    this.sun = sun;
    // the four light towers pool light on the court
    this.spots = [];
    const fx = COURT.HW + 14.2, fz = COURT.HL + 3.6;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const sp = new THREE.SpotLight(0xfff4e0, 55, 70, 0.5, 0.7, 1.5);
      sp.position.set(sx * fx, 15, sz * fz);
      sp.target.position.set(sx * 1.2, 0, sz * 2.5);
      s.add(sp, sp.target);
      this.spots.push(sp);
    }
    const rim = new THREE.DirectionalLight(0x7fa6ff, 0.5);
    rim.position.set(8, 10, -12);
    s.add(rim);
  }

  // ---------- court ----------
  buildCourt() {
    const { W, L, HW, HL, NVZ } = COURT;
    const s = this.scene;
    const out = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: 0x0d1a14, roughness: 1 }));
    out.rotation.x = -Math.PI / 2; out.position.y = -0.02; out.receiveShadow = true; s.add(out);
    // surround: textured green acrylic
    const SW = W + 7.2, SL = L + 9.2;
    const sTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1e6a4c'; x.fillRect(0, 0, w, h); grain(x, w, h, 22, 2); }, { repeat: [SW / 3, SL / 3], aniso: 8, grain: true });
    const sur = new THREE.Mesh(new THREE.PlaneGeometry(SW, SL), new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.78 }));
    sur.rotation.x = -Math.PI / 2; sur.receiveShadow = true; s.add(sur);
    // the court: one painted texture with the lines in it
    const M = 0.12, CW = W + 2 * M, CL = L + 2 * M, PX = 160;
    const tex = canvasTex(Math.round(CW * PX), Math.round(CL * PX), (x, w, h) => {
      const m = (v) => v * PX;
      const cx = (v) => m(v + HW + M), cz = (v) => m(v + HL + M);
      x.fillStyle = '#1e6a4c'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#25579a'; x.fillRect(cx(-HW), cz(-HL), m(W), m(L));
      x.fillStyle = '#3577bd'; x.fillRect(cx(-HW), cz(-NVZ), m(W), m(2 * NVZ));
      grain(x, w, h, 14, 2);
      // a soft sheen in the middle where play polishes the court
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.6);
      g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.07)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const lw = m(0.05);
      x.fillStyle = '#f2f5f8';
      const hl = (z) => x.fillRect(cx(-HW) - lw / 2, cz(z) - lw / 2, m(W) + lw, lw);
      const vl = (xx, z0, z1) => x.fillRect(cx(xx) - lw / 2, cz(z0) - lw / 2, lw, m(z1 - z0) + lw);
      hl(-HL); hl(HL); hl(-NVZ); hl(NVZ);
      vl(-HW, -HL, HL); vl(HW, -HL, HL);
      vl(0, -HL, -NVZ); vl(0, NVZ, HL);
      grain(x, w, h, 6, 1);
    }, { aniso: 16, grain: true });
    const rough = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, w, h); grain(x, w, h, 50, 4); }, { data: true, grain: true });
    const court = new THREE.Mesh(new THREE.PlaneGeometry(CW, CL), new THREE.MeshStandardMaterial({ map: tex, roughnessMap: rough, roughness: 0.62 }));
    court.rotation.x = -Math.PI / 2; court.position.y = 0.003; court.receiveShadow = true; s.add(court);
  }

  buildNet() {
    const g = new THREE.Group();
    const post = new THREE.MeshStandardMaterial({ color: 0x1b1f26, metalness: 0.85, roughness: 0.3 });
    const capM = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.95, 16), post);
      p.position.set(sx * COURT.POST_X, 0.475, 0); p.castShadow = true; g.add(p);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), capM);
      cap.position.set(sx * COURT.POST_X, 0.95, 0); g.add(cap);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.7), post);
      base.position.set(sx * COURT.POST_X, 0.025, 0); base.castShadow = true; base.receiveShadow = true; g.add(base);
      for (const z of [-0.3, 0.3]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), post);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(sx * COURT.POST_X, 0.035, z); g.add(wheel);
      }
    }
    // mesh: thin knotted cord
    const tex = canvasTex(64, 64, (x, w) => {
      x.clearRect(0, 0, w, w);
      x.strokeStyle = 'rgba(12,14,18,0.95)'; x.lineWidth = 4; x.strokeRect(0, 0, w, w);
      x.fillStyle = 'rgba(12,14,18,1)';
      for (const [a, b] of [[0, 0], [w, 0], [0, w], [w, w]]) { x.beginPath(); x.arc(a, b, 4, 0, Math.PI * 2); x.fill(); }
    }, { repeat: [150, 20] });
    const seg = 32;
    const geo = new THREE.PlaneGeometry(COURT.POST_X * 2, 1, seg, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i);
      pos.setY(i, py > 0 ? netHeight(px) - 0.03 : 0.04);
    }
    geo.computeVertexNormals();
    const net = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2, color: 0x333333, roughness: 0.9 }));
    net.castShadow = true;
    g.add(net);
    // white tape following the sag, and the centre strap
    const pts = [];
    for (let i = 0; i <= seg; i++) {
      const px = -COURT.POST_X + (i / seg) * COURT.POST_X * 2;
      pts.push(new THREE.Vector3(px, netHeight(px) - 0.02, 0));
    }
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.55 });
    const tape = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.028, 8), white);
    tape.castShadow = true; g.add(tape);
    const sh = netHeight(0) - 0.03;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, sh, 0.012), white);
    strap.position.set(0, sh / 2, 0); g.add(strap);
    const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.05), post);
    anchor.position.set(0, 0.01, 0); g.add(anchor);
    this.scene.add(g);
  }

  // ---------- arena ----------
  buildArena() {
    const s = this.scene;
    const fx = COURT.HW + 3.6, fz = COURT.HL + 4.6, fh = 2.2;
    // windscreens with the event name printed on them
    const drawScreen = (x, w, h) => {
      x.fillStyle = '#0d2a21'; x.fillRect(0, 0, w, h);
      x.font = `800 72px ${COND}`; x.textBaseline = 'middle'; x.textAlign = 'center';
      x.fillStyle = 'rgba(255,255,255,0.82)'; x.fillText('KITCHEN LINE', w / 2 - 50, h / 2 + 4);
      x.fillStyle = '#dfff2e'; x.fillText('PRO', w / 2 + 180, h / 2 + 4);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < w; i += 3) x.fillRect(i, 0, 1, h);
    };
    const wall = (w, x, z, ry) => {
      const t = canvasTex(768, 128, drawScreen, { repeat: [Math.max(1, Math.round(w / 7)), 1] });
      this.texts.push(t);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, fh, 0.08), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
      m.position.set(x, fh / 2, z); m.rotation.y = ry; m.receiveShadow = true; s.add(m);
    };
    wall(fx * 2, 0, -fz, 0); wall(fx * 2, 0, fz + 3, Math.PI);
    wall(fz * 2, -fx, 0, Math.PI / 2); wall(fz * 2, fx, 0, -Math.PI / 2);
    // scrolling LED boards on top of the windscreens
    const led = canvasTex(2048, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#ff7a1a'); g.addColorStop(0.5, '#ff3d6e'); g.addColorStop(1, '#ff7a1a');
      x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h);
      x.font = `800 44px ${COND}`; x.textBaseline = 'middle'; x.textAlign = 'left';
      const msg = ['KITCHEN LINE', '•', 'PRO TOUR', '•', 'DINK RESPONSIBLY', '•', 'NIGHT SESSION', '•', 'KITCHEN LINE', '•', 'THIRD SHOT DROP', '•'];
      let px = 10;
      for (const m of msg) {
        if (px + x.measureText(m).width > w - 10) break; x.fillStyle = m === '•' ? '#dfff2e' : g; x.fillText(m, px, h / 2 + 2); px += x.measureText(m).width + 26; }
      x.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
      for (let j = 0; j < h; j += 4) x.fillRect(0, j, w, 1);
    }, { repeat: [1.5, 1] });
    this.texts.push(led);
    this.led = led;
    const ledMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: led, emissiveIntensity: 1.8, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(fz * 2 - 0.2, 0.34), ledMat);
      b.position.set(sx * (fx - 0.05), fh + 0.17, 0); b.rotation.y = -sx * Math.PI / 2; s.add(b);
    }
    const far = new THREE.Mesh(new THREE.PlaneGeometry(fx * 2 - 0.2, 0.34), ledMat);
    far.position.set(0, fh + 0.17, -fz + 0.05); s.add(far);

    // stands: stepped concrete with seats, a crowd on both sides and behind the far baseline
    const seats = [];
    const concrete = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2a3140'; x.fillRect(0, 0, w, h); grain(x, w, h, 26, 2); }, { repeat: [8, 1], grain: true });
    const standMat = new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.92 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1c3f6e, roughness: 0.6 });
    const railM = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, metalness: 0.9, roughness: 0.25 });
    const tier = (cx, cz, along, rows, len, dir) => {
      const w = len * 0.62, Z = along === 'z';
      for (let r = 0; r < rows; r++) {
        const hgt = 0.3 + r * 0.55, back = r * 0.85;
        const m = new THREE.Mesh(Z ? new THREE.BoxGeometry(0.85, hgt, w) : new THREE.BoxGeometry(w, hgt, 0.85), standMat);
        m.position.set(Z ? cx + dir * back : cx, hgt / 2, Z ? cz : cz + dir * back);
        m.receiveShadow = true; s.add(m);
        const seat = new THREE.Mesh(Z ? new THREE.BoxGeometry(0.42, 0.08, w - 0.4) : new THREE.BoxGeometry(w - 0.4, 0.08, 0.42), seatMat);
        seat.position.set(Z ? cx + dir * (back + 0.12) : cx, hgt + 0.04, Z ? cz : cz + dir * (back + 0.12));
        s.add(seat);
        for (let i = 0; i < len; i++) {
          if (Math.random() < 0.1) continue;
          const off = (i - len / 2) * 0.62 + rnd(-0.07, 0.07);
          seats.push({
            x: Z ? cx + dir * (back + 0.12) : cx + off,
            y: hgt + 0.08,
            z: Z ? cz + off : cz + dir * (back + 0.12),
            face: Z ? -dir * Math.PI / 2 : 0,
          });
        }
      }
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w, 8), railM);
      if (Z) rail.rotation.x = Math.PI / 2; else rail.rotation.z = Math.PI / 2;
      rail.position.set(Z ? cx - dir * 0.45 : cx, 1.05, Z ? cz : cz - dir * 0.45);
      s.add(rail);
    };
    tier(-(fx + 0.8), 0, 'z', 9, 36, -1);
    tier(fx + 0.8, 0, 'z', 9, 36, 1);
    tier(0, -(fz + 0.8), 'x', 8, 24, -1);
    // the crowd: instanced bodies and heads
    seats.sort(() => Math.random() - 0.5); // so a lower graphics setting thins them evenly
    const shirt = [0xff7a1a, 0xffffff, 0x4fb3e8, 0xe8e04f, 0xd94a4a, 0x2f3b52, 0x9fd36b, 0xf2a6c4, 0x2ec4b6, 0x6a4cff];
    const skin = [0xf1c7a5, 0xe0b48f, 0xc98e66, 0x9a6544, 0x6b4430, 0xf6d8bf];
    const bodyGeo = new THREE.CapsuleGeometry(0.19, 0.34, 4, 8);
    bodyGeo.translate(0, 0.36, 0);
    const crowd = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), seats.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), seats.length);
    const col = new THREE.Color();
    seats.forEach((p, i) => {
      col.setHex(shirt[(Math.random() * shirt.length) | 0]).multiplyScalar(rnd(0.6, 1));
      crowd.setColorAt(i, col);
      heads.setColorAt(i, col.setHex(skin[(Math.random() * skin.length) | 0]));
      p.phase = Math.random() * Math.PI * 2;
      p.size = rnd(0.9, 1.1);
    });
    this.crowd = crowd; this.heads = heads; this.seats = seats; this.excite = 0;
    this.dummy = new THREE.Object3D();
    s.add(crowd, heads);
    this.updateCrowd(0);

    // roof ring: a dark truss with an LED ribbon under it
    const truss = new THREE.MeshStandardMaterial({ color: 0x151a22, metalness: 0.7, roughness: 0.5 });
    const ribbon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 2.2, 2.0) });
    const rx = fx + 8.6, rz = fz + 8.4, ry = 7.6;
    const beam = (w, x, z, rot) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, 0.6), truss); b.position.set(x, ry, z); b.rotation.y = rot; s.add(b);
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.08), ribbon); l.position.set(x, ry - 0.34, z); l.rotation.y = rot; s.add(l);
    };
    beam(rx * 2, 0, -rz, 0); beam(rz * 2, -rx, 0, Math.PI / 2); beam(rz * 2, rx, 0, Math.PI / 2);

    // jumbotron above the far stand with the live score
    this.board = { key: '' };
    const bt = canvasTex(512, 256, (x, w, h) => this.drawBoard(x, w, h));
    this.texts.push(bt);
    this.board.tex = bt;
    // a video board above the far windscreen, where the camera sees it
    const bz = -(fz + 0.35), by = fh + 1.45;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(1.5, 1.5, 1.5) }));
    scr.position.set(0, by, bz); s.add(scr);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.7, 2.5, 0.25), truss);
    frame.position.set(0, by, bz - 0.14); s.add(frame);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, by, 0.16), truss);
      leg.position.set(sx * 1.6, by / 2, bz - 0.2); s.add(leg);
    }

    // light towers: a pole, a bank of lamps, a glow and a faint beam
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.7, roughness: 0.45 });
    const lamps = canvasTex(256, 128, (x) => {
      x.fillStyle = '#20242c'; x.fillRect(0, 0, 256, 128);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
        const cx = 22 + i * 42, cy = 22 + j * 42;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, 18);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#fff1cf'); g.addColorStop(1, '#5a5244');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 17, 0, Math.PI * 2); x.fill();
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
      pole.position.set(px, 7.5, pz); s.add(pole);
      const head = new THREE.Group();
      head.position.set(px - sx * 0.3, 15, pz);
      head.lookAt(0, 0, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.3), poleMat));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.1), lampMat); face.position.z = 0.16; head.add(face);
      s.add(head);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xfff2d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      spr.scale.set(9, 9, 1); spr.position.copy(head.position).multiplyScalar(0.97); s.add(spr);
      const tgt = new THREE.Vector3(sx * 1.2, 0, sz * 2.5);
      const dir = tgt.clone().sub(head.position);
      const len = dir.length();
      const coneGeo = new THREE.CylinderGeometry(0.9, 5.5, len, 24, 1, true);
      coneGeo.translate(0, -len / 2, 0);
      const cone = new THREE.Mesh(coneGeo, beamMat);
      cone.position.copy(head.position);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
      s.add(cone);
    }
    // a skyline of distant buildings with lit windows
    const win = canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = '#0a0f18'; x.fillRect(0, 0, w, h);
      for (let j = 4; j < h; j += 12) for (let i = 4; i < w; i += 10) {
        if (Math.random() < 0.28) { x.fillStyle = Math.random() < 0.8 ? '#f6d28a' : '#9fd0ff'; x.fillRect(i, j, 5, 6); }
      }
    }, { repeat: [2, 2] });
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 0.6, fog: false });
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + rnd(-0.04, 0.04), d = rnd(110, 150);
      const h = rnd(8, 40), w = rnd(6, 14);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cityMat);
      b.position.set(Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d); b.lookAt(0, h / 2 - 1, 0);
      s.add(b);
    }
  }

  drawBoard(x, w, h) {
    x.fillStyle = '#050a14'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(46,196,182,0.25)'); g.addColorStop(1, 'rgba(255,122,26,0.18)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#dfff2e'; x.font = `800 30px ${COND}`; x.fillText('KITCHEN LINE PRO', w / 2, 30);
    const b = this.board || {};
    x.font = `800 112px ${COND}`;
    x.fillStyle = '#2ec4b6'; x.fillText(b.a ?? '0', w * 0.28, h * 0.56);
    x.fillStyle = '#ffffff'; x.fillText('–', w / 2, h * 0.53);
    x.fillStyle = '#e5484d'; x.fillText(b.b ?? '0', w * 0.72, h * 0.56);
    x.font = `700 26px ${COND}`; x.fillStyle = 'rgba(255,255,255,0.8)';
    x.fillText(b.na ?? 'YOU', w * 0.28, h * 0.86); x.fillText(b.nb ?? 'CPU', w * 0.72, h * 0.86);
    x.fillStyle = 'rgba(0,0,0,0.3)';
    for (let j = 0; j < h; j += 3) x.fillRect(0, j, w, 1);
  }

  updateBoard(game) {
    const R = game.ref, nb = (game.names?.[1] || 'CPU').toUpperCase();
    const key = `${R.score[0]}-${R.score[1]}-${R.games[0]}-${R.games[1]}-${nb}`;
    if (key === this.board.key) return;
    Object.assign(this.board, { key, a: String(R.score[0]), b: String(R.score[1]), na: `YOU · GAMES ${R.games[0]}`, nb: `${nb} · GAMES ${R.games[1]}` });
    this.board.tex.userData.redraw();
  }

  updateCrowd(t) {
    const d = this.dummy, ex = this.excite, n = this.crowd.count;
    for (let i = 0; i < n; i++) {
      const p = this.seats[i];
      const jump = ex > 0.05 ? Math.max(0, Math.sin(t * 9 + p.phase)) * 0.4 * ex : Math.sin(t * 1.5 + p.phase) * 0.015;
      const sway = Math.sin(t * 0.9 + p.phase * 2) * 0.05;
      d.position.set(p.x, p.y + jump, p.z);
      d.rotation.set(0, p.face, sway);
      d.scale.setScalar(p.size);
      d.updateMatrix();
      this.crowd.setMatrixAt(i, d.matrix);
      d.position.set(p.x, p.y + jump + 0.82 * p.size, p.z);
      d.updateMatrix();
      this.heads.setMatrixAt(i, d.matrix);
    }
    this.crowd.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;
  }

  // ---------- ball ----------
  buildBall() {
    // a pickleball: hard yellow plastic with rings of holes
    const tex = canvasTex(256, 128, (x, w, h) => {
      x.fillStyle = '#d8f22a'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#5d6c0a';
      const rows = [[5, 0.16], [10, 0.38], [10, 0.62], [5, 0.84]];
      rows.forEach(([n, v], row) => {
        for (let i = 0; i < n; i++) {
          const u = (i + (row % 2) * 0.5) / n;
          x.beginPath(); x.ellipse(u * w, v * h, 6 / Math.max(0.35, Math.sin(v * Math.PI)), 6, 0, 0, Math.PI * 2); x.fill();
        }
      });
    });
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(BALL.R * BALL_VIS, 28, 18),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0x485a00, emissiveIntensity: 0.9, roughness: 0.38 }),
    );
    m.castShadow = true;
    this.ballMesh = m;
    this.scene.add(m);
    // soft contact shadow helps judge height
    const st = canvasTex(64, 64, (x, w) => {
      const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.6, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(BALL.R * 5, BALL.R * 5), new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: 0.6, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    this.ballShadow = sh;
    this.scene.add(sh);
    // motion streak: glowing sprites along the recent path
    this.trailN = 16;
    this.trailPts = Array.from({ length: this.trailN }, () => new THREE.Vector3());
    this.trail = this.trailPts.map((_, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xeaff6a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(0.2 * (1 - i / this.trailN) + 0.05);
      sp.visible = false;
      this.scene.add(sp);
      return sp;
    });
  }

  buildReticle() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 40), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.012;
    m.visible = false;
    this.reticle = m;
    this.scene.add(m);
    const pm = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.17, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    pm.rotation.x = -Math.PI / 2;
    pm.position.y = 0.011;
    pm.visible = false;
    this.preview = pm;
    this.scene.add(pm);
    // aim line: from contact toward where the shot would land
    const ag = new THREE.PlaneGeometry(0.07, 1);
    ag.rotateX(-Math.PI / 2); ag.translate(0, 0, -0.5);
    this.aimLine = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0x2ec4b6, transparent: true, opacity: 0.6, depthWrite: false }));
    this.aimLine.visible = false;
    this.scene.add(this.aimLine);
  }

  /** Line from the contact point to where the shot would land, with a ring there. */
  showShot(x0, z0, x1, z1, net) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 0.01;
    this.aimLine.position.set(x0, 0.014, z0);
    this.aimLine.rotation.y = Math.atan2(-dx, -dz);
    this.aimLine.scale.set(1, 1, len);
    this.aimLine.material.color.setHex(net ? 0xff5a4a : 0x2ec4b6);
    this.aimLine.visible = true;
    this.reticle.position.set(x1, 0.013, z1);
    this.reticle.material.color.setHex(net ? 0xff5a4a : 0xff7a1a);
    this.reticle.visible = true;
  }

  hideShot() { this.aimLine.visible = false; this.reticle.visible = false; }

  /** A bounce: a ring where it landed and a little puff of dust. */
  mark(x, z, color) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.1, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.013, z);
    this.scene.add(m);
    this.markers.push({ m, life: 1.6 });
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xcfd8e6, transparent: true, opacity: 0.25, depthWrite: false }));
      sp.position.set(x, 0.05, z); sp.scale.setScalar(0.12);
      this.scene.add(sp);
      const a = Math.random() * Math.PI * 2;
      this.puffs.push({ sp, v: new THREE.Vector3(Math.cos(a) * 0.5, rnd(0.2, 0.5), Math.sin(a) * 0.5), life: 0.6 });
    }
  }

  makeBody(colors) {
    return new Ragdoll(this.scene, colors);
  }

  update(dt, t, game) {
    const b = game.ball, bm = this.ballMesh;
    bm.position.set(b.p.x, b.p.y, b.p.z);
    bm.visible = game.ballLive || game.state === 'point';
    // roll the ball with its flight and spin
    const sp = Math.hypot(b.v.x, b.v.y, b.v.z), R = BALL.R * BALL_VIS;
    bm.rotation.x -= (b.v.z / R) * dt * 0.25 + (b.spin || 0) * dt * 20;
    bm.rotation.z += (b.v.x / R) * dt * 0.25;
    this.ballShadow.visible = bm.visible;
    this.ballShadow.position.set(b.p.x, 0.008, b.p.z);
    this.ballShadow.material.opacity = clamp(0.7 - b.p.y * 0.15, 0.15, 0.7);
    this.ballShadow.scale.setScalar(1 + b.p.y * 0.35);
    // streak
    for (let i = this.trailN - 1; i > 0; i--) this.trailPts[i].copy(this.trailPts[i - 1]);
    this.trailPts[0].set(b.p.x, b.p.y, b.p.z);
    if (!bm.visible) this.trailPts.forEach((p) => p.copy(this.trailPts[0]));
    const op = bm.visible ? clamp((sp - 7) / 14, 0, 0.6) : 0;
    this.trail.forEach((s, i) => {
      s.position.copy(this.trailPts[i]);
      s.material.opacity = op * (1 - i / this.trailN);
      s.visible = op > 0.01;
    });
    // markers and dust
    this.markers = this.markers.filter((k) => {
      k.life -= dt;
      k.m.material.opacity = clamp(k.life, 0, 0.9);
      k.m.scale.setScalar(1 + (1.6 - k.life) * 0.6);
      if (k.life <= 0) { this.scene.remove(k.m); k.m.geometry.dispose(); k.m.material.dispose(); return false; }
      return true;
    });
    this.puffs = this.puffs.filter((p) => {
      p.life -= dt;
      p.sp.position.addScaledVector(p.v, dt);
      p.v.multiplyScalar(1 - dt * 3);
      p.sp.scale.setScalar(0.12 + (0.6 - p.life) * 0.6);
      p.sp.material.opacity = clamp(p.life / 0.6, 0, 1) * 0.25;
      if (p.life <= 0) { this.scene.remove(p.sp); p.sp.material.dispose(); return false; }
      return true;
    });
    // LED boards scroll, the scoreboard follows the score
    this.led.offset.x = (t * 0.06) % 1;
    this.updateBoard(game);
    // crowd
    this.excite = Math.max(0, this.excite - dt * 0.35);
    this.updateCrowd(t);
    // camera: behind the near baseline, drifting with the player and ball
    const h = game.human.pos;
    const tx = h.x * 0.45 + b.p.x * 0.1;
    this.camPos.lerp(new THREE.Vector3(tx * 0.8, 5.6, Math.max(COURT.HL + 6.2, h.z + 6)), 1 - Math.exp(-dt * 3));
    this.camLook.lerp(new THREE.Vector3(tx * 0.5, 0.2, -1.6 + Math.max(0, h.z - COURT.HL) * 0.3), 1 - Math.exp(-dt * 3));
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 0.8);
    }
    this.camera.lookAt(this.camLook);
    if (this.q.post) this.composer.render(dt);
    else this.r.render(this.scene, this.camera);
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
