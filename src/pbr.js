import * as THREE from 'three';

// Photo-scanned surface textures (CC0, from Poly Haven) and real-world light maps.
// Everything loads in the background: a material shows its painted colour until
// its maps arrive, so a slow connection never holds up the game.
//
// Maps per texture: _c colour, _n normal (OpenGL), _arm packed AO / roughness / metalness.

const BASE = new URL('../assets/', import.meta.url).href;
const loader = new THREE.TextureLoader();
const cache = new Map();
let maxAniso = 8;
export const setMaxAniso = (n) => { maxAniso = n; };

/** A copy of a texture (own repeat, shared image), resolved once the image has arrived. */
function tex(file, color) {
  if (!cache.has(file)) cache.set(file, new Promise((res, rej) => loader.load(BASE + 'tex/' + file, res, undefined, rej)));
  return cache.get(file).then((t) => {
    const c = t.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.anisotropy = maxAniso;
    c.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    c.needsUpdate = true;
    return c;
  });
}

const HAS = {
  asphalt_02: 'n arm', sand_01: 'c n arm', coast_sand_01: 'c n', sandstone_blocks_05: 'c n arm',
  medieval_blocks_03: 'c n arm', concrete_layers_02: 'c n arm', denim_fabric: 'n',
};

/**
 * Put a scanned surface on a material.
 *   repeat    tiles across the mesh's UVs
 *   color     use the photo colour (false keeps the material's own map, eg painted court lines)
 *   normal    normal map strength
 *   rough     use the scanned roughness (true) or keep the material's value
 *   ao        use the scanned ambient occlusion
 */
export function surface(mat, name, { repeat = [1, 1], color = true, normal = 1, rough = true, ao = true, tint } = {}) {
  const has = HAS[name] || '';
  const get = (k, c) => (has.includes(k) ? tex(`${name}_${k}.webp`, c).then((t) => { t.repeat.set(repeat[0], repeat[1]); return t; }) : Promise.resolve(null));
  Promise.all([color ? get('c', true) : null, normal ? get('n') : null, get('arm')]).then(([c, n, arm]) => {
    if (c) { mat.map = c; mat.color.set(tint ?? 0xffffff); }
    if (n) { mat.normalMap = n; mat.normalScale.set(normal, normal); mat.bumpMap = null; }
    if (arm && rough) { mat.roughnessMap = arm; mat.roughness = 1; }
    if (arm && ao) { mat.aoMap = arm; mat.aoMapIntensity = 0.85; }
    mat.needsUpdate = true;
  }).catch(() => {}); // offline or missing: the painted look stays
  return mat;
}

// Light maps: a real place's light, used for reflections and soft fill.
// Stored as two PNGs (colour + shared exponent, the Radiance RGBE format split in two)
// so any web host serves them; decoded here into a half-float image.
async function pixels(url) {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(bmp, 0, 0);
  return x.getImageData(0, 0, bmp.width, bmp.height);
}
const envs = new Map();
export function loadEnv(renderer, name) {
  if (!envs.has(name)) {
    envs.set(name, (async () => {
      const [rgb, ex] = await Promise.all([pixels(`${BASE}env/${name}_rgb.png`), pixels(`${BASE}env/${name}_e.png`)]);
      const { width: w, height: h } = rgb, n = w * h;
      const half = new Uint16Array(n * 4), one = THREE.DataUtils.toHalfFloat(1);
      for (let i = 0; i < n; i++) {
        const e = ex.data[i * 4];
        const f = e ? Math.pow(2, e - 136) : 0;
        // equirect images run top to bottom; DataTextures bottom to top
        const o = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4;
        half[o] = THREE.DataUtils.toHalfFloat((rgb.data[i * 4] + 0.5) * f);
        half[o + 1] = THREE.DataUtils.toHalfFloat((rgb.data[i * 4 + 1] + 0.5) * f);
        half[o + 2] = THREE.DataUtils.toHalfFloat((rgb.data[i * 4 + 2] + 0.5) * f);
        half[o + 3] = one;
      }
      const t = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.colorSpace = THREE.LinearSRGBColorSpace;
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      const pm = new THREE.PMREMGenerator(renderer);
      const env = pm.fromEquirectangular(t).texture;
      t.dispose(); pm.dispose();
      return env;
    })());
  }
  return envs.get(name);
}
