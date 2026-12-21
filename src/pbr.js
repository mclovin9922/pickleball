import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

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
const envs = new Map();
export function loadEnv(renderer, name) {
  if (!envs.has(name)) {
    envs.set(name, new Promise((res, rej) => {
      new HDRLoader().load(BASE + 'env/' + name + '.hdr', (hdr) => {
        const pm = new THREE.PMREMGenerator(renderer);
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        const t = pm.fromEquirectangular(hdr).texture;
        hdr.dispose(); pm.dispose();
        res(t);
      }, undefined, rej);
    }));
  }
  return envs.get(name);
}
