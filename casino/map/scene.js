// The camera, the light and the film. Draws one of two models, a city or the province, and grades it like a still from a film.
import * as T from './three.js';
import { Builder, make, house, car, person, leg, signs, mix, mul } from './build.js';
import { LANDS, CITIES, TRADE, SEATS, REGION, JOINTS, rng } from './city.js';
import { layout, MAP } from './layout.js';

const clock = { value: 0 }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let gl, cam, W = 1, H = 1, tier = 0, dpr = 1, W2 = 1, H2 = 1;
const V = (x, y, z) => new T.Vector3(x, y, z), lin = (h) => new T.Color(h);

// ---- materials. Every solid takes moonlight, shadow, and the coloured light painted on the ground around it
const HEAD = `varying vec3 vW;uniform sampler2D uLight;uniform vec4 uArea;uniform vec3 uFog;uniform vec4 uFade;uniform float uT;uniform float uMist;
vec3 spill(vec3 p,vec3 n){vec2 q=(p.xz+n.xz*.3-uArea.xy)/uArea.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);vec3 c=texture2D(uLight,vec2(q.x,1.-q.y)).rgb;c*=c*3.;c=c/(1.+max(c.r,max(c.g,c.b))*.55);return c*exp(-abs(p.y)*1.15);}

float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float haze(vec3 p){float f=smoothstep(uFade.z,uFade.w,distance(p.xz,uFade.xy));float m=uMist*exp(-max(p.y,0.)*1.3)*(.35+.9*noise(p.xz*.16+vec2(uT*.03,uT*.02)));return max(f*f*.97,m*(.35+.65*smoothstep(2.,16.,distance(p.xz,uFade.xy))));}`;
function solid(u, ground) {
  const m = new T.MeshLambertMaterial({ vertexColors: !ground }); m.customProgramCacheKey = () => (ground || 'solid');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uT: clock }); s.vertexShader = 'varying vec3 vW;varying vec3 vN2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vN2=normalize(mat3(modelMatrix)*objectNormal);');
    let f = HEAD + 'varying vec3 vN2;uniform sampler2D uMirror;uniform vec2 uSize;uniform vec3 uGround;uniform vec3 uSky;uniform float uWet;uniform float uPick;\n' + (ground === 'city' ? CITY : ground === 'sea' ? SEA : '') + '\n' + s.fragmentShader;
    if (ground) f = f.replace('#include <color_fragment>', 'float wet;vec2 rip;diffuseColor.rgb=surface(vW,wet,rip);');
    f = f.replace('#include <opaque_fragment>', `vec3 sp=spill(vW,vN2);outgoingLight+=diffuseColor.rgb*sp*1.5;${ground ? 'vec3 rf=texture2D(uMirror,gl_FragCoord.xy/uSize+rip).rgb;outgoingLight+=(min(rf,vec3(6.))*.62+uSky*.05+sp*.05)*wet;' : 'outgoingLight+=uSky*.10*max(0.,vN2.x*-.2+vN2.y*.5+.3)*diffuseColor.rgb;'}outgoingLight=mix(outgoingLight,uFog,haze(vW));\n#include <opaque_fragment>`); s.fragmentShader = f;
  }; return m;
}
const CITY = `uniform sampler2D uPlan;uniform vec4 uMapA;uniform vec3 uRoad;uniform vec3 uDirt;uniform vec3 uRock;uniform vec3 uWater;
vec3 surface(vec3 p,out float wet,out vec2 rip){vec2 q=p.xz;float n=noise(q*1.3)*.55+noise(q*4.3)*.3+noise(q*13.)*.15;vec2 t=(q-uMapA.xy)/uMapA.zw;vec3 m=texture2D(uPlan,vec2(t.x,1.-t.y)).rgb;rip=vec2(noise(q*3.)-.5,noise(q*4.)-.5)*.012;
 float sea=smoothstep(.44,.56,m.g+(n-.5)*.16),shore=smoothstep(.02,.5,m.g);vec3 water=vec3(0.);float ww=0.,aa=clamp(fwidth(sea)*.9,.001,.5),wk=smoothstep(.5-aa,.5+aa,sea);vec2 wrip=vec2(0.);if(wk>0.){vec2 r=vec2(q.x+q.y,q.y-q.x)*.7071;float a=noise(r*vec2(.6,3.)+vec2(uT*.12,-uT*.22)),b=noise(r*vec2(2.,9.)+vec2(-uT*.2,uT*.35));wrip=vec2(a-.5,b-.5)*.022;ww=.75;water=uWater*(.55+a*.35+(1.-smoothstep(.5,.75,m.g))*.35)+uSky*smoothstep(.8,1.,a*.6+b*.55)*.05;if(wk>=1.){wet=ww;rip=wrip;return water;}}
 vec3 c=mix(uGround,uDirt,smoothstep(.42,.72,noise(q*.55+9.)*.7+n*.4)*.7)*(.72+n*.55);c=mix(c,uRock*(.6+n*.7),smoothstep(.84,.55,vN2.y));c=mix(c,uDirt*.75,shore*.8);
 float pave=smoothstep(.25,.6,m.b+(n-.5)*.5);c=mix(c,mix(uDirt,uRoad,.5)*(.75+n*.4),pave*.85);float road=smoothstep(.3,.55,m.r+(n-.5)*.42);float stone=noise(q*vec2(17.,17.));c=mix(c,uRoad*(.72+n*.35+stone*.2),road);
 wet=(road*.8+pave*.25)*uWet*smoothstep(.42,.68,noise(q*1.1+3.));c*=1.-wet*.35;wet=mix(wet,ww,wk);rip=mix(rip,wrip,wk);return mix(c,water,wk);}`;
const SEA = `vec3 surface(vec3 p,out float wet,out vec2 rip){vec2 q=p.xz;vec2 r=vec2(q.x+q.y,q.y-q.x)*.7071;float a=noise(r*vec2(.5,3.2)+vec2(uT*.2,-uT*.35)),b=noise(r*vec2(1.6,9.)+vec2(-uT*.3,uT*.6));rip=vec2(a-.5,b-.5)*.012;wet=.55;float k=smoothstep(.78,1.02,a*.6+b*.55),d=smoothstep(11.,2.,distance(p.xz,uFade.xy));return uGround*(.5+a*.35+d*.25)+uSky*k*.05;}`;
function lamp(u, map) {
  return new T.ShaderMaterial({ uniforms: { ...u, uT: clock, uMap: { value: map || null }, uFlat: { value: 1 } }, transparent: true, depthWrite: !map, blending: map ? T.AdditiveBlending : T.NormalBlending, side: map ? T.DoubleSide : 0,
    vertexShader: `attribute vec3 color;${map ? 'attribute vec2 uv2;varying vec2 vU;' : 'attribute float beat;varying float vB;'}varying vec3 vC;varying vec3 vW;void main(){vC=color;${map ? 'vU=uv2;' : 'vB=beat;'}vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vC;varying vec3 vW;uniform vec3 uFog;uniform vec4 uFade;uniform float uT;uniform float uPower;${map ? 'varying vec2 vU;uniform sampler2D uMap;' : 'varying float vB;'}void main(){float h=smoothstep(uFade.z,uFade.w,distance(vW.xz,uFade.xy));h*=h*.97;vec3 c=vC;${map ? 'float a=texture2D(uMap,vU).r;gl_FragColor=vec4(c*a*a*(1.-h),1.);' : 'if(vB>=20.)c=mix(vec3(.028,.036,.042)+uFog*.10,c,smoothstep(0.,.03,uPower-(vB-20.)));gl_FragColor=vec4(mix(c,uFog,h),1.);'}}` });
}
const geo = (o, names) => { const g = new T.BufferGeometry(); for (const [k, a, n] of names) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g; };
const parts = (b) => ({ S: b.S.p.length && geo(b, [['position', b.S.p, 3], ['normal', b.S.n, 3], ['color', b.S.c, 3]]), G: b.G.p.length && geo(b, [['position', b.G.p, 3], ['color', b.G.c, 3], ['beat', b.G.f, 1]]), T: b.T.p.length && geo(b, [['position', b.T.p, 3], ['uv2', b.T.u, 2], ['color', b.T.c, 3]]), lights: b.lights, puffs: b.puffs, top: b.top });
function group(p, w, shadow = true) { const g = new T.Group(); for (const k of ['S', 'G', 'T']) if (p[k]) { const m = new T.Mesh(p[k], w.mat[k]); if (k === 'S') { m.castShadow = shadow; m.receiveShadow = true; } if (k === 'T') m.renderOrder = 3; g.add(m); } return g; }
const drop = (o) => o.traverse((m) => m.geometry?.dispose());

/** A model has its own light, its own fog, a twin upside down for the wet ground, and a map of the coloured light. */
function world(land, area, fade, wet) {
  const L = LANDS[land], w = { land, scene: new T.Scene(), twin: new T.Scene(), area }; const e = document.createElement('canvas'); e.width = e.height = 512; w.lc = e.getContext('2d'); w.lt = new T.CanvasTexture(e); w.lt.colorSpace = T.NoColorSpace;
  w.u = { uLight: { value: w.lt }, uArea: { value: new T.Vector4(...area) }, uFog: { value: lin(L.fog) }, uFade: { value: new T.Vector4(...fade) }, uMirror: { value: null }, uSize: { value: new T.Vector2(1, 1) }, uGround: { value: lin(L.ground) }, uSky: { value: lin(L.moon) }, uWet: { value: wet }, uMist: { value: L.mist }, uPower: { value: 0 }, uPlan: { value: null }, uMapA: { value: new T.Vector4(...MAP) }, uRoad: { value: lin(L.road) }, uDirt: { value: lin(L.dirt) }, uRock: { value: lin(L.rock) }, uWater: { value: lin(L.water) }, uPick: { value: 0 } };
  w.mat = { S: solid(w.u), G: lamp(w.u), T: lamp(w.u, signs()) }; w.scene.background = w.twin.background = lin(L.fog);
  const lights = (s, y) => { const m = new T.DirectionalLight(L.moon, L.moonI), h = new T.HemisphereLight(L.hemi[0], L.hemi[1], L.hemiI); m.position.set(fade[0] - 11, L.sunY * y, fade[1] + 6); m.target.position.set(fade[0], 0, fade[1]); s.add(m, m.target, h); return m; };
  w.moon = lights(w.scene, 1); lights(w.twin, 1); const c = w.moon.shadow; w.moon.castShadow = true; c.mapSize.set(2048, 2048); Object.assign(c.camera, { left: -19, right: 19, top: 17, bottom: -17, near: -14, far: 50 }); c.bias = -.0006; c.normalBias = .03; c.radius = 3; return w;
}
function paint(w, list) { const c = w.lc, [ax, az, aw, ah] = w.area; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.globalCompositeOperation = 'lighter'; for (const [x, z, r, col, i] of list) { const X = (x - ax) / aw * 512, Z = (z - az) / ah * 512, R = r / aw * 512, g = c.createRadialGradient(X, Z, 0, X, Z, R), k = new T.Color(col), q = (a) => `rgba(${Math.round(Math.sqrt(k.r) * 255)},${Math.round(Math.sqrt(k.g) * 255)},${Math.round(Math.sqrt(k.b) * 255)},${Math.min(1, a * i * .5)})`; g.addColorStop(0, q(1)); g.addColorStop(.35, q(.55)); g.addColorStop(1, q(0)); c.fillStyle = g; c.fillRect(X - R, Z - R, R * 2, R * 2); } w.lt.needsUpdate = true; }

// ---- the city
let city = null; const cache = new Map();
const part = (k, l, land, v, tall, o) => { const id = [k, l, land, v, tall, o.name, o.tint].join(); if (!cache.has(id)) { if (cache.size > 160) { for (const [q, p] of cache) if (!p.used) { [p.S, p.G, p.T].forEach((g) => g && g.dispose()); cache.delete(q); } } cache.set(id, parts(make(k, l, land, v, tall, o))); } return cache.get(id); };
/** Everything in a city that is not yours: other people's houses, trees, bridges, boats. */
function outskirts(land, idx) {
  const o = layout(land, idx), b = new Builder(land, idx + 3), r = b.r, L = b.L; for (const q of o.houses) house(b, q, land); for (const [x, y, z, s] of o.trees) { b.put(x, z, y, r() * 1.500); b.tree(0, 0, s); } b.put(0, 0); for (const [x, z] of o.lamps) b.lamp(x, z);
  for (const [p, q] of o.bridges) { const a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.put(p[0], p[1], 0, a); for (const s of [-.5, .42]) { b.box(-.01, s, l + .02, .08, -.1, .24, L.pave, { ao: 0, bevel: 0 }); b.box(-.03, s - .01, .08, .1, -.1, .32, L.pave, { ao: 0, bevel: 0 }); } b.box(-.01, -.44, l + .02, .88, -.08, .1, L.road, { ao: 0, bevel: 0 }); }
  if (o.sea) { let n = 0; for (let i = 0; i < 400 && n < 9; i++) { const x = -4 + r() * 24, z = -4 + r() * 26, d = o.wet(x, z), e = Math.min(o.wet(x + 1.3, z), o.wet(x, z + 1.3), o.wet(x - 1.3, z), o.wet(x, z - 1.3)); if (d > -.5 || e > -.5) continue; n++; b.put(x, z, 0, r() * 3); const c = mix(b.pick(['#5a3a30', '#3f4d52', '#6b6250', '#4a4038']), L.fog, .1), k = .7 + r() * .7; b.box(-.6 * k, -.17 * k, 1.2 * k, .34 * k, -.02, .15 * k, c, { cut: .12 * k, ao: 0, taper: 1.05 }); b.box(-.35 * k, -.1 * k, .34 * k, .2 * k, .12 * k, .18 * k, '#b3a88f', { ao: 0 }); b.cyl(.12 * k, 0, .012, .1 * k, .6 * k, '#4a4036', { n: 4, bevel: 0 }); } } b.put(0, 0); return b;
}
/** The plan from above, painted: red is road, green is water, blue is trodden ground. */
function survey(o) {
  const n = 2048, e = document.createElement('canvas'); e.width = e.height = n; const c = e.getContext('2d'), k = n / MAP[2], X = (x) => (x - MAP[0]) * k, trace = (P) => { c.beginPath(); P.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(x), X(z))); }; c.fillStyle = '#000'; c.fillRect(0, 0, n, n); c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
  const stroke = (col, w) => { c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); }; for (const [w, a] of [[1.4, .16], [1, .18], [.6, .2]]) { if (o.sea) { trace(o.sea); c.closePath(); c.strokeStyle = `rgba(0,255,0,${a})`; c.lineWidth = w * k; c.stroke(); } if (o.river) { trace(o.river); stroke(`rgba(0,255,0,${a})`, o.wide * 2 + w); } }
  if (o.sea) { trace(o.sea); c.closePath(); c.fillStyle = '#0f0'; c.fill(); } if (o.river) { trace(o.river); stroke('#0f0', o.wide * 2); } for (const l of o.roads) { trace(l); stroke('#000060', 1.9); trace(l); stroke('#500000', 1.02); trace(l); stroke('#af0000', .8); }
  for (const q of [...o.sites.map((s) => [s.x, s.z, 1.300]), ...o.houses.map((h) => [h.x, h.z, h.R * 1.25])]) { const g = c.createRadialGradient(X(q[0]), X(q[1]), 0, X(q[0]), X(q[1]), q[2] * k); g.addColorStop(.5, '#0000a0'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.beginPath(); c.arc(X(q[0]), X(q[1]), q[2] * k, 0, 7); c.fill(); }
  const m = new T.CanvasTexture(e); m.colorSpace = T.NoColorSpace; m.anisotropy = 4; return m;
}
function terrain(o) { const g = new T.PlaneGeometry(96, 96, 150, 150).rotateX(-Math.PI / 2).translate(8, 0, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, o.height(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; }
const TALL = ['casino', 'hq', 'flats', 'tower'];
/** How many of the city's windows are lit. They come on as it learns who you are. */
export const power = (k) => { if (city) city.want = k; };
export function loadCity(land, idx) {
  if (city?.land === land && city.idx === idx) return; if (city) { city.rim.traverse((m) => m.geometry?.dispose()); city.u.uPlan.value.dispose(); city.moon.shadow.dispose(); } cache.forEach((p) => { p.used = 0; });
  const L = LANDS[land], w = city = world(land, [-6, -6, 28, 28], [7, 7, 9, 36], L.wet); w.idx = idx; w.plan = layout(land, idx); w.tall = CITIES[idx][1]; const rim = parts(outskirts(land, idx)); w.rim = group(rim, w); w.rimLights = rim.lights; w.rimPuffs = rim.puffs; w.scene.add(w.rim); const tr = group(rim, w, false); tr.scale.y = -1; w.twin.add(tr); w.u.uPlan.value = survey(w.plan); w.want = .05;
  const f = new T.Mesh(terrain(w.plan), solid(w.u, 'city')); f.receiveShadow = true; w.rim.add(f); w.plots = []; w.props = new T.Group(); w.scene.add(w.props); w.sky = weather(L.sky); if (w.sky) w.scene.add(w.sky); w.puff = null;
  const ring = new Builder(land); const circle = (b, r0, r1, n, gap, y) => { for (let i = 0; i < n; i++) { const a = -i / n * 6.2832, e = -(i + 1) / n * 6.2832; if (i % gap < gap - 1) b.glow([Math.cos(a) * r0, y, Math.sin(a) * r0], [Math.cos(a) * r1, y, Math.sin(a) * r1], [Math.cos(e) * r1, y, Math.sin(e) * r1], [Math.cos(e) * r0, y, Math.sin(e) * r0], '#efe2c4', 1.1); } }; circle(ring, 1.300, 1.34, 48, 99, .1); w.ring = group(parts(ring), w); w.ring.visible = false; w.scene.add(w.ring); const spot = new Builder(land); circle(spot, .2, .222, 30, 99, .05); w.spot = group(parts(spot), w); w.scene.add(w.spot);
}
/** Match the model to the plan. Only plots that changed are rebuilt. */
export function setPlots(list, o) {
  const w = city; let dirty = false; list.forEach((q, i) => {
    const p = w.plan.sites[i]; if (!p) return; const tall = TALL.includes(q.k) ? +(w.tall * .9).toFixed(2) : 1, opt = q.k === 'casino' ? { name: o.name } : q.k === 'hq' || q.k === 'palace' ? { tint: o.tint } : {}, id = [q.k, q.l, q.v, tall, opt.name, opt.tint].join(), old = w.plots[i]; if (old?.id === id) return; if (old) { w.scene.remove(old.g); w.twin.remove(old.m); old.p.used--; }
    const P = part(q.k, q.l || 1, w.land, q.v, tall, opt); P.used = (P.used || 0) + 1; const seat = (shadow) => { const o = new T.Group(), k = group(P, w, shadow); k.position.set(-1, 0, -1); o.add(k); o.position.set(p.x, 0, p.z); o.rotation.y = p.r; return o; }, g = seat(true), m = seat(false); m.scale.y = -1; w.scene.add(g); w.twin.add(m); w.plots[i] = { id, g, m, p: P, x: p.x, z: p.z, r: p.r, t: old ? performance.now() : 0 }; dirty = true;
  }); if (!dirty) return; relight();
}
const turn = (q, x, z) => { const c = Math.cos(q.r), s = Math.sin(q.r); x--; z--; return [q.x + x * c + z * s, q.z + z * c - x * s]; };
export function relight() {
  const w = city; paint(w, [...w.rimLights, ...w.plots.flatMap((q) => q.p.lights.map(([x, z, r, c, i]) => [...turn(q, x, z), r, c, i]))]); w.moon.shadow.needsUpdate = true; if (w.puff) { w.scene.remove(w.puff); w.puff.geometry.dispose(); } const puffs = [...w.rimPuffs, ...w.plots.flatMap((q) => q.p.puffs.map(([x, y, z, c]) => { const [a, e] = turn(q, x, z); return [a, y, e, c]; }))]; w.puff = puffs.length ? smoke(puffs) : null; if (w.puff) w.scene.add(w.puff);
}
export const bump = (i) => { if (city.plots[i]) city.plots[i].t = performance.now(); };
function smoke(list) { const p = [], s = [], c = []; list.forEach(([x, y, z, col]) => { const k = mul(col, .5); for (let i = 0; i < 9; i++) { p.push(x, y, z); s.push(i / 9); c.push(...k); } }); const m = new T.Points(geo(0, [['position', p, 3], ['s', s, 1], ['color', c, 3]]), SMOKE); m.frustumCulled = false; return m; }
const SMOKE = new T.ShaderMaterial({ uniforms: { uT: clock, uK: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'attribute float s;attribute vec3 color;varying vec3 vC;varying float vA;uniform float uT,uK;void main(){float a=fract(uT*.11+s);vC=color;vA=(1.-a)*smoothstep(0.,.12,a);vec4 p=modelViewMatrix*vec4(position+vec3(a*a*.9,a*1.7,-a*.35+sin(a*9.+s*20.)*.06),1.);gl_Position=projectionMatrix*p;gl_PointSize=uK*(.18+a*.75)/-p.z;}', fragmentShader: 'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,smoothstep(.5,.0,d)*vA*.2);}' });
function weather(kind) {
  if (!kind) return null; const rain = kind === 'rain', n = rain ? 620 : 340, p = [], s = [], r = rng(4); for (let i = 0; i < n; i++) { const a = [r() * 26, r() * 12, r() * 26]; for (let k = 0; k < (rain ? 2 : 1); k++) { p.push(...a); s.push(k); } }
  const m = new T.ShaderMaterial({ uniforms: { uT: clock, uK: SMOKE.uniforms.uK, uAt: { value: V(0, 0, 0) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float s;uniform float uT,uK;uniform vec3 uAt;void main(){vec3 q=position;q.y=mod(q.y-uT*${rain ? '13.' : kind === 'snow' ? '.8' : '.12'},12.);q.x+=${rain ? 'q.y*.08' : kind === 'snow' ? 'sin(uT*.7+position.z*3.)*.4' : 'uT*.9'};q.xz=mod(q.xz-uAt.xz+13.,26.)-13.+uAt.xz;q.y+=s*.42;q.x+=s*.034;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=uK*${kind === 'snow' ? '.055' : '.03'}/-v.z;}`, fragmentShader: `void main(){${rain ? 'gl_FragColor=vec4(vec3(.75,.82,.85)*.11,1.);' : `float d=length(gl_PointCoord-.5);gl_FragColor=vec4(${kind === 'snow' ? 'vec3(.85,.93,1.)*.8' : 'vec3(1.,.85,.65)*.18'}*smoothstep(.5,.1,d),1.);`}}` });
  const g = geo(0, [['position', p, 3], ['s', s, 1]]), o = rain ? new T.LineSegments(g, m) : new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
/** People and cars. Each gets a body, two legs if they walk, and a soft shadow. */
export function mover(o) {
  const w = city, g = new T.Group(), add = (f) => { const b = new Builder(w.land); f(b); const m = group(parts(b), w, false); g.add(m); return m; }; if (o.car) add((b) => car(b, 0, 0, o.car)); else { add((b) => person(b, { ...o.look, legs: false })); g.legs = [-1, 1].map((s) => { const m = add(leg); m.position.set(0, .17, s * .036); return m; }); } g.add(new T.Mesh(BLOB, BLOBM)); if (o.car) { const m = new T.Mesh(BLOB, HEAD2); m.renderOrder = 3; g.add(m); } g.scale.setScalar(o.size || 1); w.props.add(g); return g;
}
const BLOB = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, .012, 0), BLOBM = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*.62,position.y,position.z*.62,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(0.,0.,0.,.55*smoothstep(.5,.05,length(u-.5)));}' });
const HEAD2 = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(1.05+position.x*1.5,.03,position.z*1.1,1.);}', fragmentShader: 'varying vec2 u;void main(){float w=abs(u.y-.5)*2.,s=.22+u.x*.7;gl_FragColor=vec4(vec3(1.,.88,.68)*.16*pow(1.-u.x,1.6)*smoothstep(s,s*.3,w)*smoothstep(0.,.08,u.x),1.);}' });
export const clearMovers = () => { if (!city) return; city.props.traverse((m) => m.geometry && m.geometry !== BLOB && m.geometry.dispose()); city.props.clear(); };

// ---- the province
let isle = null;
export function loadIsle(s) {
  const id = JSON.stringify([s.land, s.own, s.now]); if (isle?.id === id) return; if (isle) { isle.scene.traverse((m) => m.geometry?.dispose()); isle.moon.shadow.dispose(); }
  const L = LANDS[s.land], w = isle = world(s.land, [-4, -4, 24, 24], [7.7, 5.3, 12, 34], 1); w.id = id; w.u.uMist.value = L.mist * .4; w.u.uGround.value = lin(L.water).multiplyScalar(1.1); w.u.uFog.value = lin(L.fog); const b = new Builder(s.land, 12), r = b.r;
  const rim = [0, 1, 2, 3, 7, 11, 10, 9, 8, 4].map((i) => JOINTS[i]).flatMap((p, i, l) => { const q = l[(i + 1) % l.length]; return [0, 1, 2, 3, 4, 5].map((k) => { const f = k / 6, w = 1 + (r() - .3) * .05; return [7.7 + (p[0] + (q[0] - p[0]) * f - 7.7) * w, 5.3 + (p[1] + (q[1] - p[1]) * f - 5.3) * w]; }); }).reverse(), grow = (k) => rim.map(([x, y]) => [7.7 + (x - 7.7) * k, 5.3 + (y - 5.3) * k]); b.prism(grow(1.13), -.35, .3, mix(L.rock, '#000000', .3), { ao: 0, bevel: 0 }); b.prism(grow(1.07), -.1, .34, L.rock, { ao: 0, bevel: .08 });
  REGION.forEach((q, i) => { const o = s.own[i], now = i === s.now, P = q.map((k) => JOINTS[k]).reverse(), c = P.reduce((t, p) => [t[0] + p[0] / 4, t[1] + p[1] / 4], [0, 0]), sh = (k) => P.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]), y0 = .24, h = .06; b.prism(sh(.992), y0, h, o ? mix(TRADE[o][1], L.ground, .5) : L.ground, { ao: 0, bevel: .02 });
    const [sx, sz] = SEATS[i], t = CITIES[i][1], live = o || now, rr = rng(i * 7 + 3); if (live) b.light(sx, sz, 2.4, '', 1.4); for (let a = 0; a < 46; a++) { const an = a * 2.4, ds = .2 + Math.sqrt(a) * .235, x = sx + Math.cos(an) * ds * 1.1 + rr() * .1, z = sz + Math.sin(an) * ds * .95 + rr() * .1, mid = !a, hh = mid ? .55 * t + .35 : (.1 + rr() * .3) * (.6 + t * .5) * (1.2 - ds * .4), e = .19 + rr() * .12, W = mix(b.pick(L.walls), L.fog, live ? 0 : .3); b.put(x, z, y0 + h, (rr() - .5) * 1.4); const k = b.box(-e / 2, -e / 2, e, e * 1.15, 0, hh, W, { ao: 0, bevel: 0, top: L.roof }); if (!mid && s.land !== 'khar') b.gable(-e / 2 - .01, -e / 2 - .01, e + .02, e * 1.15 + .02, hh, .11, L.roof, W); for (const side of [0, 1]) if (rr() < (live ? .8 : .12)) b.shine(k, side, .3, Math.max(.03, hh * .45), .3, .05, L.lit[0], 1.2); } b.put(0, 0); });
  for (const [a, c] of [[0, 1], [1, 5], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]]) { const [x, z] = SEATS[a], [X, Z] = SEATS[c], n = 26, l = Math.hypot(X - x, Z - z), at = (k) => { const f = k / n, w = Math.sin(f * Math.PI * 2 + a) * .3 * Math.sin(f * Math.PI); return [x + (X - x) * f - (Z - z) / l * w, z + (Z - z) * f + (X - x) / l * w]; }; for (let k = 5; k < n - 5; k++) { const p = at(k), q = at(k + 1), e = Math.hypot(q[0] - p[0], q[1] - p[1]); b.put(p[0], p[1], 0, Math.atan2(-(q[1] - p[1]), q[0] - p[0])); b.box(0, -.035, e + .02, .07, .28, .03, L.road, { ao: 0, bevel: 0 }); } } b.put(0, 0);
  for (let i = 0; i < 420; i++) { const x = -.4 + r() * 16.6, y = -.4 + r() * 11.8; if (SEATS.some(([a, c]) => Math.hypot(a - x, c - y) < 1.75)) continue; const k = REGION.findIndex((_, n) => { let hit = false; const q = REGION[n].map((v) => JOINTS[v]); q.forEach((a, m) => { const e = q[(m + 3) % 4]; if ((a[1] > y) !== (e[1] > y) && x < (e[0] - a[0]) * (y - a[1]) / (e[1] - a[1]) + a[0]) hit = !hit; }); return hit; }); if (k < 0) continue; b.put(x, y, .26); b.tree(0, 0, .3 + r() * .3); } b.put(0, 0);
  const P = parts(b); w.scene.add(group(P, w)); const t = group(P, w); t.scale.y = -1; w.twin.add(t); const sea = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), solid(w.u, 'sea')); sea.position.set(7.7, 0, 5.3); w.scene.add(sea); w.sky = weather(L.sky); if (w.sky) w.scene.add(w.sky); paint(w, P.lights); w.moon.shadow.needsUpdate = true;
}

// ---- the film: bloom, soft edges like a miniature, colour, grain
let rt, soft = [], quad, qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), mirror;
const pass = (f, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + f });
const BLUR = pass('uniform sampler2D a;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)*.12);vec3 s=min(texture2D(a,u+d*float(i)).rgb,vec3(9.));s=mix(s,s*smoothstep(.55,1.5,max(s.r,max(s.g,s.b))),cut);c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}', { a: { value: null }, d: { value: new T.Vector2() }, cut: { value: 0 } });
const FILM = pass(`uniform sampler2D a,s,b1,b2;uniform vec3 g,fog;uniform float t,tilt,bloom;uniform vec2 px;void main(){float e=abs(u.y-.5)*2.,m=smoothstep(.5,1.05,e)*tilt;vec3 c=mix(texture2D(a,u).rgb,texture2D(s,u).rgb,m);c+=(texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.62)*bloom;
 c*=1.18;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.9);c=mix(c*mix(fog*.8+.78,vec3(1.),smoothstep(0.,.5,l)),c*g,smoothstep(.2,.9,l));vec2 q=u-.5;c*=1.-dot(q,q)*.8;c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.03;gl_FragColor=vec4(c,1.);}`, { a: { value: null }, s: { value: null }, b1: { value: null }, b2: { value: null }, g: { value: null }, fog: { value: null }, t: { value: 0 }, tilt: { value: .45 }, bloom: { value: 1 }, px: { value: new T.Vector2() } });
const draw = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, qc); };
export function start(canvas) {
  gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = true; gl.toneMapping = T.NoToneMapping; gl.info.autoReset = false; cam = new T.PerspectiveCamera(24, 1, 1, 140); quad = new T.Mesh(new T.PlaneGeometry(2, 2), BLUR); quad.frustumCulled = false; qs.add(quad); return gl;
}
export function resize(w, h) {
  W = w; H = h; dpr = Math.min(devicePixelRatio || 1, [2, 1.6, 1.25, 1][tier]); gl.setPixelRatio(1); W2 = Math.round(w * dpr); H2 = Math.round(h * dpr); gl.setSize(W2, H2, false); rt?.dispose(); mirror?.dispose(); soft.forEach((t) => t.dispose()); const mk = (k, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.round(W2 / k)), Math.max(2, Math.round(H2 / k)), { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }); rt = mk(1, { depthBuffer: true, samples: tier < 2 ? 4 : 0 }); mirror = mk(2, { depthBuffer: true }); soft = [4, 4, 4, 4, 9, 9].map((k) => mk(k)); cam.aspect = w / h; cam.updateProjectionMatrix(); SMOKE.uniforms.uK.value = H2 / (2 * Math.tan(cam.fov * Math.PI / 360));
}
/** Look at a point on the ground from `d` away. Closer means lower, like leaning in over a model. */
export const eye = { x: 8, z: 8, d: 30, low: null, yaw: 0, y: 0 };
const lift = (d) => (27 + 19 * Math.min(1, Math.max(0, (d - 9) / 30))) * Math.PI / 180;
export function aim() { const a = eye.low === null ? lift(eye.d) : eye.low * Math.PI / 180, k = eye.d, w = Math.PI / 4 + eye.yaw; cam.position.set(eye.x + Math.cos(a) * k * Math.sin(w), eye.y + Math.sin(a) * k, eye.z + Math.cos(a) * k * Math.cos(w)); cam.lookAt(eye.x, eye.y, eye.z); cam.updateMatrixWorld(); }
export function toScreen(x, y, z, out = {}) { TMP.set(x, y, z).project(cam); out.x = (TMP.x + 1) / 2 * W; out.y = (1 - TMP.y) / 2 * H; return out; }
const TMP = V(0, 0, 0), RAY = new T.Raycaster(), FLAT = new T.Plane(V(0, 1, 0), 0), BOX = new T.Box3(), NDC = new T.Vector2();
export function toGround(px, py) { NDC.set(px / W * 2 - 1, 1 - py / H * 2); RAY.setFromCamera(NDC, cam); const p = RAY.ray.intersectPlane(FLAT, V(0, 0, 0)); return p ? [p.x, p.z] : [eye.x, eye.z]; }
/** The building under a finger: the nearest box the ray goes through. */
export function hit(px, py) { NDC.set(px / W * 2 - 1, 1 - py / H * 2); RAY.setFromCamera(NDC, cam); let best = null, far = 1e9; city.plots.forEach((q, i) => { BOX.min.set(q.x - .9, 0, q.z - .9); BOX.max.set(q.x + .9, Math.max(.15, q.p.top * .92), q.z + .9); const p = RAY.ray.intersectBox(BOX, TMP); if (p) { const d = p.distanceTo(RAY.ray.origin); if (d < far) { far = d; best = i; } } }); return best; }
export const topOf = (i) => city?.plots[i]?.p.top || 1;

let slow = 0, seen = 0, lastT = 0;
export function frame(t, mode, o) {
  const w = mode === 'land' ? isle : city; if (!w) return; clock.value = still ? 3 : t / 1000; aim(); const dt = t - lastT; lastT = t; if (dt < 200 && dt > 0) { seen++; slow += dt; if (seen === 90) { if (slow / 90 > 24 && tier < 3 && !navigator.webdriver) { tier++; resize(W, H); } seen = slow = 0; } }
  if (mode === 'city') {
    for (const [i, q] of w.plots.entries()) { const a = (t - q.t) / 520, k = q.t && a < 1 ? 1 + Math.sin(a * 6) * (1 - a) * .08 : 1, c = o.carry === i; q.g.scale.set(1, k, 1); q.g.position.set(q.x, 0, q.z); if (c && o.at) q.g.position.set(o.at[0], 1.1, o.at[1]); q.m.visible = !c; }
    const pick = o.over ?? o.pick; w.ring.visible = pick !== null && pick !== undefined; if (w.ring.visible) { const q = w.plots[pick]; if (q) w.ring.position.set(q.x, 0, q.z); } w.spot.visible = !!o.me; if (o.me) { w.spot.position.set(o.me.x, 0, o.me.y); w.spot.rotation.y = t / 1100; }
  }
  if (w.want !== undefined) w.u.uPower.value += (w.want - w.u.uPower.value) * .02; if (w.sky) w.sky.material.uniforms.uAt.value.set(eye.x, 0, eye.z);
  gl.info.reset(); w.u.uMirror.value = null; if (tier < 3) { gl.shadowMap.enabled = false; gl.setRenderTarget(mirror); gl.render(w.twin, cam); gl.shadowMap.enabled = true; w.u.uMirror.value = mirror.texture; } w.u.uSize.value.set(W2, H2); w.moon.shadow.autoUpdate = false; gl.setRenderTarget(rt); gl.render(w.scene, cam);
  const B = BLUR.uniforms, go = (from, to, x, y, cut) => { B.a.value = from.texture; B.d.value.set(x / to.width, y / to.height); B.cut.value = cut; draw(BLUR, to); }; go(rt, soft[0], .5, 0, 0); go(soft[0], soft[1], 0, .5, 0); go(rt, soft[2], .8, 0, 1); go(soft[2], soft[3], 0, .8, 0); go(soft[3], soft[4], 1.3, 0, 0); go(soft[4], soft[5], 0, 1.3, 0);
  const F = FILM.uniforms; F.a.value = rt.texture; F.s.value = soft[1].texture; F.b1.value = soft[3].texture; F.b2.value = soft[5].texture; F.g.value = lin(LANDS[w.land].grade); F.fog.value = w.u.uFog.value; F.t.value = still ? 0 : t % 1000; F.bloom.value = .32; draw(FILM, null); return gl.info.render;
}
/** A small portrait of one building, for menus. */
const shots = new Map(); let studio = null;
export function portrait(k, l, land) {
  const id = [k, l, land].join(); if (shots.has(id)) return shots.get(id); const S = 176; if (studio?.land !== land) { studio = world(land, [-6, -6, 14, 14], [1, 1, 30, 40], 0); studio.moon.castShadow = false; studio.scene.background = lin('#3b4246'); studio.scene.traverse((o) => { if (o.isLight) o.intensity *= 1.25; }); studio.rt = new T.WebGLRenderTarget(S, S, { type: T.HalfFloatType, samples: 4 }); studio.out = new T.WebGLRenderTarget(S, S, {}); studio.cam = new T.PerspectiveCamera(20, 1, 1, 60); }
  const P = parts(make(k, l, land, 3, 1, { name: 'LUCKY’S' })), g = group(P, studio, false); studio.scene.add(g); paint(studio, P.lights); const h = Math.max(1.3, P.top), d = 6.2 + h * 1.5; studio.cam.position.set(1 + d * .62, h * .45 + d * .5, 1 + d * .62); studio.cam.lookAt(1, h * .4, 1); studio.cam.updateMatrixWorld(); gl.setRenderTarget(studio.rt); gl.render(studio.scene, studio.cam); const F = FILM.uniforms, keep = [F.tilt.value, F.bloom.value]; F.a.value = F.s.value = studio.rt.texture; F.b1.value = F.b2.value = studio.rt.texture; F.g.value = lin('#ffffff'); F.fog.value = lin(LANDS[land].fog); F.tilt.value = 0; F.bloom.value = .12; draw(FILM, studio.out); [F.tilt.value, F.bloom.value] = keep;
  const px = new Uint8Array(S * S * 4); gl.readRenderTargetPixels(studio.out, 0, 0, S, S, px); gl.setRenderTarget(null); const e = document.createElement('canvas'); e.width = e.height = S; const c = e.getContext('2d'), im = c.createImageData(S, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); c.putImageData(im, 0, 0); studio.scene.remove(g); drop(g); const url = e.toDataURL('image/jpeg', .9); shots.set(id, url); return url;
}
