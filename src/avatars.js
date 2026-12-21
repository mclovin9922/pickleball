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

export const AVATARS = {
  pro: {
    name: 'Pro', blurb: 'Tour-ready athlete',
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
    name: 'Knight', blurb: 'Full plate, steady nerves',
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

  alien: {
    name: 'Alien', blurb: 'Visiting from Kepler',
    mats: { shirt: P(0x2a2150, 0.5, 0.3), thigh: P(0x2a2150, 0.5, 0.3), arm: P(0x2a2150, 0.5, 0.3), calf: P(0x7ddc6a, 0.5), hand: P(0x7ddc6a, 0.5), skin: P(0x7ddc6a, 0.45), shoe: P(0x2a2150, 0.4, 0.4), sole: P(0x44f0ff, 0.4), sock: P(0x7ddc6a, 0.5), hair: P(0x000000), cap: P(0x000000) },
    team: [], eyes: false, headS: 1.28, limbK: 0.88, shorts: false,
    torso(x, w, h) {
      x.fillStyle = '#2a2150'; x.fillRect(0, 0, w, h); speckle(x, w, h, 14);
      x.fillStyle = '#3d3175';
      for (let i = 0; i < 8; i++) x.fillRect(w * i / 8, 0, 3, h);
      both(w, (cx) => { x.fillStyle = '#7fe9ff'; x.beginPath(); x.moveTo(cx - 30, h * 0.2); x.lineTo(cx, h * 0.5); x.lineTo(cx + 30, h * 0.2); x.lineTo(cx + 30, h * 0.3); x.lineTo(cx, h * 0.6); x.lineTo(cx - 30, h * 0.3); x.fill(); });
      x.fillStyle = '#7fe9ff'; x.fillRect(w / 2 - 4, 0, 8, h);
    },
    glow(x, w, h) {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#44f0ff';
      both(w, (cx) => { x.beginPath(); x.moveTo(cx - 30, h * 0.2); x.lineTo(cx, h * 0.5); x.lineTo(cx + 30, h * 0.2); x.lineTo(cx + 30, h * 0.3); x.lineTo(cx, h * 0.6); x.lineTo(cx - 30, h * 0.3); x.fill(); });
      x.fillRect(w / 2 - 4, 0, 8, h);
    },
    build({ head, M }) {
      const eye = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.1, metalness: 0.6 });
      for (const s of [-1, 1]) {
        add(head, sph, eye, s * 0.052, 0.012, 0.088, { s: [0.052, 0.03, 0.025], r: [0, 0, -s * 0.55] });
        add(head, new THREE.CylinderGeometry(0.005, 0.006, 0.15, 6), M(0x5cb84c, 0.6), s * 0.045, 0.19, 0.01, { r: [0, 0, -s * 0.25] });
        add(head, sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.4, 2.6) }), s * 0.074, 0.262, 0.01, { s: [0.019, 0.019, 0.019], shadow: false });
      }
    },
  },

  dwarf: {
    name: 'Dwarf', blurb: 'Iron helm, iron will',
    mats: { shirt: P(0x6b4528, 0.9), thigh: P(0x4a3422, 0.9), arm: P(0xd9a07a, 0.6), calf: P(0x4a3422, 0.9), hand: P(0xd9a07a, 0.6), skin: P(0xd9a07a, 0.6), shoe: P(0x3a2819, 0.8), sole: P(0x1a120b, 0.9), sock: P(0x4a3422, 0.9), hair: P(0xb5561e, 0.9), cap: P(0x222222) },
    team: [], eyes: true, torsoW: 1.25, limbK: 1.22, headS: 1.08,
    torso(x, w, h) {
      x.fillStyle = '#6b4528'; x.fillRect(0, 0, w, h); speckle(x, w, h, 30);
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2;
      for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0, h * i / 12); x.lineTo(w, h * i / 12 + 8); x.stroke(); }
      both(w, (cx) => {
        x.fillStyle = '#c7b28a'; x.fillRect(cx - 18, 0, 36, h);
        x.strokeStyle = '#2f1d10'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 18, 0); x.lineTo(cx - 18, h); x.moveTo(cx + 18, 0); x.lineTo(cx + 18, h); x.stroke();
        x.fillStyle = '#d9a93a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(cx, h * (0.1 + i * 0.17), 3.5, 0, 7); x.fill(); }
      });
      x.fillStyle = '#d9a93a'; x.font = `800 60px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ᛞ', w / 2, h * 0.45);
    },
    build({ head, body, sh, M }) {
      const iron = M(0x80858f, 0.4, 0.8), beard = M(0xb5561e, 0.95), bone = M(0xe9e0c8, 0.6), brown = M(0x2f1d10, 0.7), gold = M(0xd9a93a, 0.35, 0.9);
      add(head, new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, 1.35), iron, 0, 0.025, 0);
      add(head, new THREE.CylinderGeometry(0.13, 0.13, 0.025, 16, 1, true), iron, 0, 0.045, 0);
      add(head, new THREE.BoxGeometry(0.02, 0.07, 0.03), iron, 0, 0.0, 0.125);
      for (const s of [-1, 1]) {
        add(head, new THREE.ConeGeometry(0.03, 0.17, 8), bone, s * 0.13, 0.1, 0, { r: [0, 0, -s * 0.9] });
        add(head, sph, beard, s * 0.045, 0.04, 0.1, { s: [0.035, 0.012, 0.012] }); // brows
      }
      add(head, sph, beard, 0, -0.1, 0.07, { s: [0.105, 0.12, 0.08] });
      add(head, new THREE.ConeGeometry(0.075, 0.24, 10), beard, 0, -0.26, 0.07, { r: [Math.PI, 0, 0] });
      add(head, sph, beard, 0, -0.04, 0.108, { s: [0.075, 0.022, 0.025] });
      add(head, sph, M(0xc77f5c, 0.6), 0, 0.0, 0.118, { s: [0.028, 0.028, 0.028] });
      add(body, new THREE.CylinderGeometry(0.17, 0.165, 0.05, 16), brown, 0, -0.22, 0);
      add(body, new THREE.BoxGeometry(0.06, 0.05, 0.02), gold, 0, -0.22, 0.158);
      for (const g of sh) add(g, sph, M(0x8a5a35, 0.95), 0, 0.02, 0, { s: [0.1, 0.07, 0.1] });
    },
  },

  boss: {
    name: 'The Boss', blurb: 'Closing the deal, one dink at a time',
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

  robot: {
    name: 'Robo-7', blurb: 'Zero errors. Probably.',
    mats: { shirt: P(0x8c97a8, 0.3, 0.85), thigh: P(0x5a6372, 0.35, 0.8), arm: P(0xaab4c4, 0.25, 0.9), calf: P(0xaab4c4, 0.25, 0.9), hand: P(0x3a4250, 0.35, 0.8), skin: P(0xaab4c4, 0.25, 0.9), shoe: P(0x3a4250, 0.35, 0.8), sole: P(0x44f0ff, 0.4), sock: P(0x5a6372, 0.35, 0.8), hair: P(0x000000), cap: P(0x222222) },
    team: [], eyes: false, torsoW: 1.08, sleeves: false, shorts: false,
    torso(x, w, h) {
      x.fillStyle = '#8c97a8'; x.fillRect(0, 0, w, h); speckle(x, w, h, 18);
      x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 3;
      for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(w * i / 6, 0); x.lineTo(w * i / 6, h); x.stroke(); }
      x.beginPath(); x.moveTo(0, h * 0.62); x.lineTo(w, h * 0.62); x.stroke();
      both(w, (cx) => {
        x.fillStyle = '#2b323e'; x.beginPath(); x.arc(cx, h * 0.34, 36, 0, 7); x.fill();
        x.fillStyle = '#9fe9ff'; x.beginPath(); x.arc(cx, h * 0.34, 20, 0, 7); x.fill();
      });
      x.fillStyle = '#2b323e'; for (let i = 0; i < 6; i++) x.fillRect(w / 2 - 36, h * (0.18 + i * 0.09), 72, 7);
    },
    glow(x, w, h) {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#44f0ff';
      both(w, (cx) => { x.beginPath(); x.arc(cx, h * 0.34, 20, 0, 7); x.fill(); });
      x.fillStyle = '#ff8a2a'; for (let i = 0; i < 6; i++) x.fillRect(w / 2 - 30, h * (0.18 + i * 0.09) + 2, 60, 3);
    },
    build({ head, body, sh, M }) {
      const dark = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.1, metalness: 0.7 });
      const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.4, 2.8) });
      const steel = M(0x5a6372, 0.35, 0.8);
      add(head, new THREE.BoxGeometry(0.19, 0.075, 0.06), dark, 0, 0.018, 0.092);
      add(head, new THREE.BoxGeometry(0.15, 0.014, 0.01), cyan, 0, 0.02, 0.125, { shadow: false });
      add(head, new THREE.CylinderGeometry(0.005, 0.005, 0.13, 6), steel, 0, 0.18, 0);
      add(head, sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.0, 0.2) }), 0, 0.25, 0, { s: [0.02, 0.02, 0.02], shadow: false });
      for (const s of [-1, 1]) add(head, new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12), steel, s * 0.108, 0, 0, { r: [0, 0, Math.PI / 2] });
      add(body, new THREE.BoxGeometry(0.2, 0.26, 0.08), steel, 0, 0.1, -0.14);
      for (const g of sh) add(g, sph, steel, 0, 0, 0, { s: [0.09, 0.09, 0.09] });
    },
  },
};

export const AVATAR_IDS = Object.keys(AVATARS);
