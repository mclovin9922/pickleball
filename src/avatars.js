import * as THREE from 'three';
import { COND, grain } from './gfx.js';

// Playable characters. These change how a player LOOKS only: every avatar has the
// same skeleton, reach, mass and physics, so nothing here is a gameplay advantage.
//
// mats      colour, roughness, metalness for each part of the body
// torso     paints the shirt texture: the middle of the canvas is the BACK, the two
//           edges are the FRONT (draw with both(), which paints at each edge)
// glow      optional emissive map for the torso (things that light up)
// build     adds hats, armour, beards and so on to the head / body / shoulder groups
const P = (c, r = 0.7, m = 0) => [c, r, m];
const hex = (c) => `#${new THREE.Color(c).getHexString()}`;

/** Paint something centred on the front of the shirt (the canvas edges wrap around). */
const both = (w, fn) => { fn(0); fn(w); };
const speckle = (x, w, h, a = 18) => grain(x, w, h, a, 2);

const sph = new THREE.SphereGeometry(1, 16, 12);
const add = (g, geo, mat, x = 0, y = 0, z = 0, o = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.s) m.scale.set(...o.s);
  if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.shadow !== false;
  g.add(m);
  return m;
};

/**
 * Steel for the rigged knight: a great helm on the head bone and pauldrons on the
 * shoulders. at(bone, x, y, z) places a group at a spot given in the model's rest
 * pose (metres, from that bone; +z is the way the character faces).
 */
function knightGear({ at, M }) {
  const steel = M(0xaab3bf, 0.28, 0.9), dark = M(0x101216, 0.4, 0.3), red = M(0xa3171f, 0.8), gold = M(0xd9a93a, 0.35, 0.9);
  const h = at('Head', 0, 0.06, 0.01);
  add(h, new THREE.CylinderGeometry(0.118, 0.112, 0.25, 20), steel, 0, 0, 0);
  add(h, sph, steel, 0, 0.125, 0, { s: [0.118, 0.05, 0.118] });
  add(h, new THREE.BoxGeometry(0.2, 0.018, 0.04), dark, 0, 0.025, 0.105);
  add(h, new THREE.BoxGeometry(0.012, 0.13, 0.03), gold, 0, -0.03, 0.118);
  for (const y of [-0.05, -0.08]) for (const x of [-0.05, 0.05]) add(h, new THREE.BoxGeometry(0.02, 0.008, 0.02), dark, x, y, 0.112);
  add(h, new THREE.BoxGeometry(0.03, 0.1, 0.24), red, 0, 0.2, -0.04, { r: [-0.3, 0, 0] });
  for (const side of [-1, 1]) {
    const g = at(side < 0 ? 'RightArm' : 'LeftArm', 0, 0.04, 0);
    add(g, sph, steel, 0, 0, 0, { s: [0.1, 0.07, 0.105] });
    add(g, new THREE.TorusGeometry(0.088, 0.01, 8, 20), gold, 0, 0.012, 0, { r: [Math.PI / 2, 0, 0] });
  }
  const c = at('Spine2', 0, 0, 0.02);
  add(c, new THREE.CylinderGeometry(0.17, 0.15, 0.3, 18, 1, true, -1.2, 2.4), M(0xaab3bf, 0.28, 0.9), 0, 0, 0, { s: [1, 1, 0.75] });
}

/** A sand-felt cowboy hat with a badge. */
function sheriffGear({ at, M }) {
  const felt = M(0xc9b08a, 0.9), band = M(0x2a1a10, 0.7), gold = M(0xd9a93a, 0.3, 0.9);
  const h = at('Head', 0, 0.135, -0.005);
  add(h, new THREE.CylinderGeometry(0.085, 0.1, 0.11, 18), felt, 0, 0.04, 0, { s: [1, 1, 1.12] });
  add(h, new THREE.CylinderGeometry(0.102, 0.102, 0.022, 18), band, 0, -0.005, 0, { s: [1, 1, 1.12] });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 28), felt);
  brim.scale.set(1, 1, 1.15); brim.position.y = -0.015; brim.castShadow = true; h.add(brim);
  for (const sx of [-1, 1]) add(h, new THREE.BoxGeometry(0.06, 0.012, 0.22), felt, sx * 0.17, 0.012, 0, { r: [0, 0, sx * 0.45] });
  add(h, new THREE.CylinderGeometry(0.016, 0.016, 0.006, 5), gold, 0, 0.03, 0.105, { r: [Math.PI / 2, 0, 0] });
}

/** A sun visor in the Pro's colours. */
function visorGear({ at, M }) {
  const c = M(0xffffff, 0.6), o = M(0xff6a2a, 0.6);
  const h = at('Head', 0, 0.1, 0.01);
  add(h, new THREE.CylinderGeometry(0.1, 0.1, 0.035, 22, 1, true), c, 0, 0, 0, { s: [1, 1, 1.15] });
  const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 22, 1, false, -1.3, 2.6), o);
  bill.scale.set(1.05, 1, 1.5); bill.position.set(0, -0.012, 0.02); bill.rotation.x = 0.12; bill.castShadow = true; h.add(bill);
}

export const AVATARS = {
  pro: {
    name: 'Pro', blurb: 'Tour-ready athlete', model: 'pro', gear: visorGear,
    mats: { shirt: P(0x2ec4b6, 0.8), thigh: P(0x1d2433, 0.75), arm: P(0xe0b48f, 0.55), calf: P(0xe0b48f, 0.55), hand: P(0xe0b48f, 0.55), skin: P(0xe0b48f, 0.55), shoe: P(0xf4f4f4, 0.5), sole: P(0x2ec4b6, 0.6), sock: P(0xf8f8f8, 0.9), hair: P(0x2a1c14, 0.9), cap: P(0x1d2433, 0.7) },
    team: ['shirt', 'thigh', 'skin', 'arm', 'calf', 'hand', 'sole', 'cap'],
    hair: true, cap: true, eyes: true, bareThigh: true,
    torso(x, w, h, T) {
      x.fillStyle = hex(T.shirt); x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(w * 0.22, 0, w * 0.06, h); x.fillRect(w * 0.72, 0, w * 0.06, h);
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(0, 0, w, h * 0.05);
      x.font = `800 110px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillText(T.number ?? '7', w * 0.5, h * 0.52);
      x.font = `800 46px ${COND}`;
      both(w, (cx) => { x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText('PS', cx, h * 0.3); });
      speckle(x, w, h, 12);
    },
    build() {},
  },

  knight: {
    name: 'Knight', blurb: 'Full plate, steady nerves', model: 'knight', gear: knightGear,
    mats: { shirt: P(0x9aa4b2, 0.35, 0.8), thigh: P(0x3b2f2a, 0.9), arm: P(0x9aa4b2, 0.35, 0.8), calf: P(0x8a94a2, 0.35, 0.8), hand: P(0x7e8896, 0.3, 0.85), skin: P(0x9aa4b2, 0.3, 0.85), shoe: P(0x5a6270, 0.35, 0.8), sole: P(0x2a2e36, 0.6), sock: P(0x3b2f2a, 0.9), hair: P(0x2a1c14), cap: P(0x222222) },
    team: [], eyes: false, torsoW: 1.12, limbK: 1.12,
    torso(x, w, h) {
      x.fillStyle = '#9aa4b2'; x.fillRect(0, 0, w, h); speckle(x, w, h, 26);
      x.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 6; i++) x.fillRect(0, h * (0.12 + i * 0.16), w, 3);
      const tab = (cx) => {
        x.fillStyle = '#a3171f'; x.fillRect(cx - 38, 0, 76, h);
        x.fillStyle = '#d9a93a'; x.fillRect(cx - 5, h * 0.12, 10, h * 0.55); x.fillRect(cx - 24, h * 0.26, 48, 10);
        x.fillRect(cx - 38, 0, 5, h); x.fillRect(cx + 33, 0, 5, h);
      };
      both(w, tab); tab(w / 2);
      x.fillStyle = '#e8edf4'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * (i + 0.5) / 9, h * 0.04, 3, 0, 7); x.fill(); }
    },
    build({ head, body, sh, M }) {
      const steel = M(0x9aa4b2, 0.3, 0.85), dark = M(0x15171b, 0.4, 0.3), red = M(0xa3171f, 0.8), gold = M(0xd9a93a, 0.35, 0.9);
      add(head, sph, steel, 0, 0.012, -0.004, { s: [0.132, 0.14, 0.135] });
      add(head, new THREE.BoxGeometry(0.17, 0.022, 0.05), dark, 0, 0.02, 0.112);
      add(head, new THREE.BoxGeometry(0.02, 0.11, 0.05), dark, 0, -0.03, 0.118);
      add(head, new THREE.BoxGeometry(0.022, 0.07, 0.2), steel, 0, 0.145, 0);
      add(head, new THREE.BoxGeometry(0.04, 0.1, 0.26), red, 0, 0.2, -0.04, { r: [-0.25, 0, 0] });
      add(head, new THREE.CylinderGeometry(0.075, 0.085, 0.07, 12), steel, 0, -0.125, 0);
      add(body, new THREE.CylinderGeometry(0.15, 0.2, 0.16, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xa3171f, roughness: 0.85, side: THREE.DoubleSide }), 0, -0.36, 0);
      add(body, new THREE.CylinderGeometry(0.162, 0.162, 0.03, 14), M(0x3b2f2a, 0.6), 0, -0.28, 0);
      for (const g of sh) {
        add(g, sph, steel, 0, 0.02, 0, { s: [0.1, 0.075, 0.11] });
        add(g, new THREE.TorusGeometry(0.085, 0.011, 8, 18), gold, 0, 0.03, 0, { r: [Math.PI / 2, 0, 0] });
      }
    },
  },

  boss: {
    name: 'The Boss', blurb: 'Closing the deal, one dink at a time', model: 'corporate-high-flier',
    mats: { shirt: P(0x16233f, 0.75), thigh: P(0x16233f, 0.75), arm: P(0x16233f, 0.75), calf: P(0x16233f, 0.75), hand: P(0xe0b48f, 0.55), skin: P(0xe0b48f, 0.55), shoe: P(0x14100e, 0.3, 0.1), sole: P(0x050505, 0.6), sock: P(0x111111, 0.9), hair: P(0x9a9ea6, 0.8), cap: P(0x222222), band: P(0xd9a93a, 0.3, 0.9) },
    team: [], eyes: true, hair: true, shorts: false, sleeves: false,
    torso(x, w, h) {
      x.fillStyle = '#16233f'; x.fillRect(0, 0, w, h); speckle(x, w, h, 10);
      x.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 1, h);
      x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(w / 2 - 1, h * 0.35, 3, h);
      both(w, (cx) => {
        x.fillStyle = '#f2f2f2'; x.beginPath(); x.moveTo(cx - 36, 0); x.lineTo(cx + 36, 0); x.lineTo(cx, h * 0.72); x.fill();
        x.fillStyle = '#c0242e'; x.beginPath(); x.moveTo(cx - 7, 0); x.lineTo(cx + 7, 0); x.lineTo(cx + 11, h * 0.58); x.lineTo(cx, h * 0.68); x.lineTo(cx - 11, h * 0.58); x.fill();
        x.strokeStyle = '#0b1426'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 36, 0); x.lineTo(cx, h * 0.72); x.lineTo(cx + 36, 0); x.stroke();
      });
    },
    build({ head, M }) {
      const frame = M(0x111111, 0.3, 0.6);
      for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.03, 0.004, 6, 16), frame, s * 0.042, 0.016, 0.106);
      add(head, new THREE.CylinderGeometry(0.003, 0.003, 0.025, 6), frame, 0, 0.02, 0.108, { r: [0, 0, Math.PI / 2] });
    },
  },

};

// More realistic people: rigged models over the same skeleton (see skinned.js).
// The built-up look underneath is only seen for a moment while a model loads.
for (const [id, name, blurb, model] of [
  ['retiree', 'Grandpa Gus', 'Seventy-eight and still owns the kitchen', 'retiree'],
  ['viking', 'The Viking', 'Raids the net, takes no prisoners', 'viking'],
  ['hooper', 'Hooper', 'Seven feet of reach. Same as everyone else.', 'basketball-player'],
  ['sarge', 'Sarge', 'Drop shot, drop and give me twenty', 'soldier'],
  ['sheriff', 'The Sheriff', 'This kitchen ain\'t big enough for the two of us', 'sheriff'],
  ['chef', 'The Chef', 'Serves it hot', 'chef'],
  ['clown', 'Bonkers', 'Nobody laughs at his serve twice', 'clown'],
]) AVATARS[id] = { ...AVATARS.pro, name, blurb, model, team: [], gear: null };
AVATARS.sheriff.gear = sheriffGear;
AVATARS.retiree.tint = { 'Cargo shorts': 0x5a6b7d }; // khaki read as bare skin from the baseline

export const AVATAR_IDS = Object.keys(AVATARS);
