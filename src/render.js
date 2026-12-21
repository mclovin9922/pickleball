import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { COURT, BALL, clamp } from './constants.js';
import { netHeight } from './physics.js';
import { Ragdoll } from './ragdoll.js';

import { canvasTex, glowTex, grain, rnd, setCrowdDensity, updateCrowd } from './gfx.js';
import { SETTINGS } from './settings.js';
import { surface, loadEnv, setMaxAniso } from './pbr.js';

const BALL_VIS = 1.7; // draw the ball a touch larger than life so it reads on screen

// Graphics presets. "auto" starts on medium (phones) or high and steps down if frames run long.
export const QUALITY = {
  high: { dpr: 2, post: true, ao: true, bloomScale: 0.5, shadow: 2048, soft: true, spots: 2, beams: true, glow: true, env: true, crowd: 1 },
  medium: { dpr: 1.5, post: false, shadow: 1024, soft: true, spots: 0, beams: false, glow: true, env: true, crowd: 0.7 },
  low: { dpr: 1, post: false, shadow: 512, soft: false, spots: 0, beams: false, glow: false, env: false, crowd: 0.4 },
};
const ORDER = ['high', 'medium', 'low'];

/** How much court height (in metres at the look point) a landscape screen should show. */
const LAND_FIT = 6.4;

export class Renderer {
  constructor(canvas, quality = 'high') {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    this.r = r;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a1322, 0.009);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 600);
    this.camPos = new THREE.Vector3(0, 5.2, COURT.HL + 7);
    this.camLook = new THREE.Vector3(0, 0, -2);
    this.shake = 0;
    this.excite = 0;
    this.markers = [];
    this.puffs = [];
    this.texts = [];
    this.glow = glowTex();
    this.flameTex = glowTex('rgba(255,250,200,1)', 'rgba(255,170,60,0.7)', 'rgba(255,90,20,0.18)');
    this.built = {};      // settings built so far (built lazily)
    this.setting = null;  // the one on show
    this.showcase = null; // turntable view of the characters: {x, z, r}
    this.q = QUALITY[quality] || QUALITY.high;
    this.qName = quality in QUALITY ? quality : 'high';
    this.frames = { n: 0, sum: 0 };
    this.onAdapt = null;
    this.buildSky();
    this.buildEnvironment();
    this.buildLights();
    this.buildCourt();
    this.buildNet();
    this.buildBall();
    this.buildReticle();
    this.buildDrillProps();
    this.buildComposer();
    this.setSetting('stadium');
    this.setQuality(this.qName);
    addEventListener('resize', () => this.resize());
    addEventListener('viewfit', () => this.resize());
    // canvas text uses the web font: redraw once it has loaded
    document.fonts?.ready.then(() => this.texts.forEach((t) => t.userData.redraw()));
  }

  // ---------- quality & sizing ----------
  /** name: high | medium | low, or 'auto' (start from the device's default and step down if slow). */
  setQuality(name, auto = false) {
    this.auto = auto;
    this.qName = name;
    const q = this.q = QUALITY[name] || QUALITY.high;
    this.r.shadowMap.type = THREE.PCFShadowMap; // soft edges come from the shadow radius
    this.sun.shadow.radius = q.soft ? 3 : 1;
    if (this.ao) this.ao.enabled = !!q.ao;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.scene.environmentIntensity = q.env ? (this.look?.env ?? 0.45) : 0;
    this.applyDetail();
    this.frames = { n: 0, sum: 0 };
    this.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
    this.resize();
  }

  /** Thin out the scenery of the current setting to match the graphics level. */
  applyDetail() {
    const q = this.q, cur = this.built[this.setting];
    if (!cur) return;
    (cur.spots || []).forEach((s, i) => { s.visible = i < q.spots; });
    (cur.beams || []).forEach((b) => { b.visible = q.beams; });
    (cur.glows || []).forEach((g) => { g.visible = q.glow; });
    setCrowdDensity(cur.crowd, q.crowd);
  }

  resize() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio, this.q.dpr);
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.w = w; this.h = h;
    this.camera.aspect = w / h;
    this.frameCamera();
  }

  /**
   * Field of view and how far the picture is shifted up. The controls cover the
   * bottom of the screen, so the court is framed in the part above them and the
   * players' feet stay visible.
   */
  frameCamera() {
    const asp = this.w / this.h, cam = this.camera;
    this.portrait = asp < 1;
    cam.fov = this.replayCam ? this.replayCam.fov : this.portrait ? 46 : 40;
    // positive offset moves the view window down, so everything on screen moves up
    const lift = this.portrait ? 0.1 : 0.15; // portrait leaves a band at the top for the score call and messages
    // the character preview sits to the right of the menu (or above it in portrait)
    const sx = this.showcase && !this.portrait ? -this.w * 0.2 : 0;
    const sy = this.showcase ? (this.portrait ? this.h * 0.22 : 0) : this.replayCam ? 0 : this.h * lift;
    cam.setViewOffset(this.w, this.h, Math.round(sx), Math.round(sy), this.w, this.h);
    cam.updateProjectionMatrix();
  }

  buildComposer() {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const cp = new EffectComposer(this.r, rt);
    cp.addPass(new RenderPass(this.scene, this.camera));
    // ambient occlusion: soft darkening where things meet (feet on the court, seats in the stands, wall corners)
    const ao = this.ao = new GTAOPass(this.scene, this.camera, 512, 512);
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1.2, scale: 1.1, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    ao.blendIntensity = 0.85;
    // at half resolution: the occlusion is soft anyway, and it's the costliest pass
    const aoSize = ao.setSize.bind(ao);
    ao.setSize = (w, h) => aoSize(Math.max(64, Math.round(w / 2)), Math.max(64, Math.round(h / 2)));
    // glows, beams, flames and see-through overlays aren't solid: keep them out of the occlusion pass
    const aoRender = ao.render.bind(ao);
    ao.render = (...args) => {
      const hide = [];
      this.scene.traverseVisible((o) => {
        const m = o.material;
        if (o.isSprite || o.isPoints || (m && !Array.isArray(m) && (m.transparent || m.blending === THREE.AdditiveBlending || m.isShaderMaterial))) hide.push(o);
      });
      hide.forEach((o) => { o.visible = false; });
      aoRender(...args);
      hide.forEach((o) => { o.visible = true; });
    };
    cp.addPass(ao);
    // only really bright things bloom: lamps, LED boards, the ball's glow
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 1.3);
    // blur at a fraction of the screen's resolution: the glow is soft anyway, and it's much cheaper
    const setSize = this.bloom.setSize.bind(this.bloom);
    this.bloom.setSize = (w, h) => setSize(Math.max(64, Math.round(w * this.q.bloomScale * 2)), Math.max(64, Math.round(h * this.q.bloomScale * 2)));
    cp.addPass(this.bloom);
    cp.addPass(new OutputPass());
    // colour grade, vignette and a whisper of film grain, after tone mapping (like a broadcast camera)
    const gp = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, amount: { value: 0.32 }, sat: { value: 1.08 }, warm: { value: 0 }, con: { value: 0.18 }, tint: { value: new THREE.Color(0xffffff) }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float amount, sat, warm, con, time; uniform vec3 tint; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
        void main(){
          vec2 d = vUv - 0.5;
          // the faintest colour fringe toward the corners, like a real lens
          float ca = dot(d, d) * 0.006;
          vec4 c = texture2D(tDiffuse, vUv);
          c.r = texture2D(tDiffuse, vUv + d * ca).r; c.b = texture2D(tDiffuse, vUv - d * ca).b;
          float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
          c.rgb = mix(vec3(l), c.rgb, sat);
          c.rgb *= tint;
          c.rgb += vec3(warm, warm * 0.35, -warm) * (1.0 - l) * 0.12;
          c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), con);
          float v = smoothstep(0.85, 0.25, length(d * vec2(1.0, 1.3)));
          c.rgb = mix(c.rgb * (1.0 - amount), c.rgb, v);
          c.rgb += (hash(vUv * 731.0) - 0.5) * 0.018;
          gl_FragColor = c; }`,
    });
    cp.addPass(gp);
    this.grade = gp.uniforms;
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
    this.sky = mat.uniforms;
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat));
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rnd(0.2, 1));
      pos.set([Math.sin(ph) * Math.cos(th) * 280, Math.cos(ph) * 280, Math.sin(ph) * Math.sin(th) * 280], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfd0ff, size: 0.9, fog: false, transparent: true, opacity: 0.7 }));
    this.scene.add(this.stars);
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
    this.envDefault = this.scene.environment = pm.fromScene(env, 0.03).texture;
    this.scene.environmentIntensity = 0.45;
    setMaxAniso(Math.min(8, this.r.capabilities.getMaxAnisotropy()));
    pm.dispose();
  }

  buildLights() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0x9bb8ff, 0x10202a, 0.5);
    s.add(this.hemi);
    // the main light, high above: the only shadow caster
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.9);
    sun.position.set(-7, 18, 6);
    sun.castShadow = true;
    const sc = sun.shadow.camera;
    sc.left = -12; sc.right = 12; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 80;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    s.add(sun);
    this.sun = sun;
    // key light for the character preview: in front of them, off while playing
    this.key = new THREE.DirectionalLight(0xfff4e6, 0);
    s.add(this.key, this.key.target);
    this.fill = new THREE.DirectionalLight(0x7fa6ff, 0.5);
    this.fill.position.set(8, 10, -12);
    s.add(this.fill);
  }

  /** Switch the place the match is played. Settings are built the first time they're used. */
  setSetting(name) {
    if (!SETTINGS[name]) name = 'stadium';
    if (this.setting === name) return;
    const prev = this.built[this.setting];
    if (prev) prev.group.visible = false;
    if (!this.built[name]) {
      const b = SETTINGS[name].build(this);
      this.scene.add(b.group);
      this.built[name] = b;
    }
    const cur = this.built[name];
    cur.group.visible = true;
    this.setting = name;
    const L = this.look = cur.look;
    this.sky.top.value.set(L.sky.top); this.sky.mid.value.set(L.sky.mid); this.sky.hor.value.set(L.sky.hor);
    this.stars.material.opacity = L.stars;
    this.stars.visible = L.stars > 0;
    this.scene.fog.color.set(L.fog[0]); this.scene.fog.density = L.fog[1];
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.sun.color.set(L.sun.color); this.sun.intensity = L.sun.intensity; this.sun.position.set(...L.sun.pos);
    this.fill.color.set(L.fill.color); this.fill.intensity = L.fill.intensity; this.fill.position.set(...L.fill.pos);
    this.r.toneMappingExposure = L.exposure;
    this.poolMat.opacity = L.pool ?? 0.85;
    this.pool.visible = (L.pool ?? 0.85) > 0;
    const G = L.grade || {};
    this.grade.sat.value = G.sat ?? 1.08; this.grade.warm.value = G.warm ?? 0; this.grade.con.value = G.con ?? 0.18; this.grade.tint.value.set(G.tint ?? 0xffffff);
    this.outMat.color.set(L.ground);
    this.out.visible = !L.hideOut;
    this.sur.visible = !L.hideSurround;
    this.surMat.color.set(L.surround.tint ?? 0xffffff);
    this.surTex.userData.paint(L.surround.color, L.surround.grain);
    if (this.q) { this.scene.environmentIntensity = this.q.env ? L.env : 0; this.applyDetail(); }
    // a real place's light for reflections; the built-in night arena until it arrives
    this.scene.environment = this.envDefault;
    if (L.hdri) loadEnv(this.r, L.hdri).then((t) => { if (this.setting === name) this.scene.environment = t; }).catch(() => {});
  }

  // ---------- court ----------
  buildCourt() {
    const { W, L, HW, HL, NVZ } = COURT;
    const s = this.scene;
    this.outMat = new THREE.MeshStandardMaterial({ color: 0x0d1a14, roughness: 1 });
    const out = this.out = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), this.outMat);
    out.rotation.x = -Math.PI / 2; out.position.y = -0.02; out.receiveShadow = true; s.add(out);
    // surround: textured green acrylic
    const SW = W + 7.2, SL = L + 9.2;
    const sp = { color: '#1e6a4c', grain: 22 };
    const sTex = this.surTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = sp.color; x.fillRect(0, 0, w, h); grain(x, w, h, sp.grain, 2); }, { repeat: [SW / 3, SL / 3], aniso: 8, grain: true });
    sTex.userData.paint = (c, g) => { sp.color = c; sp.grain = g; sTex.userData.redraw(); };
    this.surMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.78 });
    const sur = this.sur = new THREE.Mesh(new THREE.PlaneGeometry(SW, SL), this.surMat);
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
    // roughness: fine, soft variation (coarse blocks showed up as blotches in the spotlights)
    const rough = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); grain(x, w, h, 22, 1); x.filter = 'blur(1px)'; x.drawImage(x.canvas, 0, 0); x.filter = 'none'; }, { data: true, grain: true, repeat: [CW / 1.5, CL / 1.5] });
    const court = new THREE.Mesh(new THREE.PlaneGeometry(CW, CL), new THREE.MeshStandardMaterial({ map: tex, roughnessMap: rough, roughness: 0.62 }));
    court.rotation.x = -Math.PI / 2; court.position.y = 0.003; court.receiveShadow = true; s.add(court);
    // light pool: the floodlit court is brightest in the middle and falls off toward the walls.
    // A dark ring over the floor, clear where the lights are: cheap, and it gives the floor depth at every graphics level.
    const pool = canvasTex(256, 256, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.5);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, 'rgba(0,0,0,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    this.poolMat = new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pm = this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.poolMat);
    pm.rotation.x = -Math.PI / 2; pm.position.y = 0.006; pm.scale.set(W + 12, L + 16, 1); pm.renderOrder = 1; s.add(pm);
    // fine acrylic texture: catches the floodlights as a soft sheen
    const bump = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); grain(x, w, h, 60, 1); }, { data: true, grain: true, repeat: [CW * 2, CL * 2] });
    court.material.bumpMap = bump; court.material.bumpScale = 0.12;
    this.surMat.bumpMap = bump; this.surMat.bumpScale = 0.15;
    // then the scanned surface: acrylic paint over asphalt, a fine grain that catches the lights
    surface(court.material, 'asphalt_02', { color: false, rough: false, ao: false, normal: 0.35, repeat: [CW / 1.6, CL / 1.6] });
    surface(this.surMat, 'asphalt_02', { color: false, rough: false, ao: false, normal: 0.45, repeat: [SW / 1.6, SL / 1.6] });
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

  /** Ball machine and target cone for drills. */
  buildDrillProps() {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: 0.6, metalness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.7), dark); body.position.y = 0.55;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), dark);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0xe5484d, roughness: 0.5 }));
    barrel.rotation.x = Math.PI / 2 - 0.12; barrel.position.set(0, 1.0, 0.5);
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.4, 14), new THREE.MeshStandardMaterial({ color: 0xdfff2e, roughness: 0.7 })); hopper.position.y = 1.15;
    legs.position.y = 0.25;
    [body, legs, barrel, hopper].forEach((m) => { m.castShadow = true; g.add(m); });
    g.position.set(0, 0, -(COURT.HL + 0.7));
    g.visible = false;
    this.machine = g; this.scene.add(g);
    const cone = new THREE.Group();
    const orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5, emissive: 0x401800 });
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 20), orange); c.position.y = 0.25; c.castShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.27, 48), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(1.27, 48), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.16, side: THREE.DoubleSide }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.01;
    cone.add(c, ring, fill); cone.visible = false;
    this.cone = cone; this.scene.add(cone);
  }

  /** Show the ball machine (and a target at [x, z] when given), or hide both. */
  drillProps(on, target) {
    this.machine.visible = !!on;
    this.cone.visible = !!(on && target);
    if (on && target) this.cone.position.set(target[0], 0, target[1]);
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
    bm.visible = game.ballLive || game.state === 'point' || game.state === 'replay';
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
    // the setting's own animation (flames, LED boards, scoreboard) and its crowd
    const cur = this.built[this.setting];
    cur.update?.(dt, t, game);
    this.excite = Math.max(0, this.excite - dt * 0.35);
    updateCrowd(cur.crowd, t, this.excite);
    this.stepCamera(dt, game, b);
    this.grade.time.value = t % 100;
    if (this.q.post) this.composer.render(dt);
    else this.r.render(this.scene, this.camera);
    this.adapt(dt);
  }

  /**
   * Camera: behind the near baseline, drifting with the player and ball. It sits
   * high and back enough to see the players' feet; in portrait it pulls back
   * until the whole width of the court fits.
   */
  stepCamera(dt, game, b) {
    const k = 1 - Math.exp(-dt * 3);
    if (!!this.showcase !== !!this._sc) { this._sc = !!this.showcase; this.frameCamera(); }
    if (!!this.replayCam !== !!this._rc) {
      this._rc = !!this.replayCam; this.frameCamera();
      if (this.replayCam) { this.camPos.set(this.replayCam.pos.x, this.replayCam.pos.y, this.replayCam.pos.z); this.camLook.set(this.replayCam.look.x, this.replayCam.look.y, this.replayCam.look.z); }
    }
    if (this.replayCam) {
      const rc = this.replayCam;
      this.camPos.lerp(new THREE.Vector3(rc.pos.x, rc.pos.y, rc.pos.z), 1 - Math.exp(-dt * 2.5));
      this.camLook.lerp(new THREE.Vector3(rc.look.x, rc.look.y, rc.look.z), 1 - Math.exp(-dt * 6));
      this.key.intensity = 0;
    } else if (this.attract && !this.showcase) {
      // menu backdrop: a slow orbit around the court
      const a = this.attractT = (this.attractT || 0) + dt * 0.12;
      const R = this.portrait ? 24 : 17;
      this.camPos.lerp(new THREE.Vector3(Math.sin(a) * R * 0.7, 6.5, Math.cos(a) * R), k * 2);
      this.camLook.lerp(new THREE.Vector3(0, 0.9, 0), k * 2);
      this.key.intensity = 0;
    } else if (this.showcase) {
      const c = this.showcase, a = c.angle ?? 0.5;
      this.camPos.lerp(new THREE.Vector3(c.x + Math.sin(a) * c.r, c.y + 0.35, c.z + Math.cos(a) * c.r), k * 2);
      this.camLook.lerp(new THREE.Vector3(c.x, c.y, c.z), k * 2);
      this.key.intensity = 2.6;
      this.key.position.set(c.x + Math.sin(a) * 6 + 2, c.y + 4, c.z + Math.cos(a) * 6);
      this.key.target.position.set(c.x, c.y, c.z);
    } else {
      this.key.intensity = 0;
      const h = game.human.pos;
      const tx = h.x * 0.45 + b.p.x * 0.1;
      let pos, look;
      // one camera angle for both orientations: high and steep behind the baseline, with the
      // distance chosen so the court fills the width (portrait) or the height (landscape)
      const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
      const D = this.portrait ? clamp(4.0 / (tanV * this.camera.aspect), 9, 28) : clamp(LAND_FIT / tanV, 10, 28);
      const kx = this.portrait ? 0.55 : 0.7;
      pos = new THREE.Vector3(tx * kx, 0.5 * D + 1.6, Math.max(COURT.HL + 0.42 * D, h.z + 0.4 * D));
      look = new THREE.Vector3(tx * 0.35, 0.1, -2.2 + Math.max(0, h.z - COURT.HL) * 0.3);
      this.camPos.lerp(pos, k);
      this.camLook.lerp(look, k);
    }
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 0.8);
    }
    this.camera.lookAt(this.camLook);
  }

  /** Auto graphics: if frames keep running long, drop a level. Never goes back up. */
  adapt(dt) {
    if (!this.auto || this.qName === 'low' || dt > 0.25) return;
    const f = this.frames;
    f.n++; f.sum += dt;
    if (f.n < 150) return;
    const avg = f.sum / f.n;
    f.n = 0; f.sum = 0;
    if (avg > 1 / 24) {
      const next = ORDER[ORDER.indexOf(this.qName) + 1];
      this.setQuality(next, true);
      this.onAdapt?.(next);
    }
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
