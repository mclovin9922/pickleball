import { COURT } from './constants.js';
import { planShot, inCourt } from './physics.js';

const rr = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[(Math.random() * l.length) | 0];
const KITCHEN = (x, z) => z < 0 && Math.abs(z) < COURT.NVZ - 0.05 && Math.abs(x) < COURT.HW;
const FAR_COURT = (x, z) => z < 0 && inCourt(x, z, -1, 0);
const CONES = [[-1.6, -5.4], [1.6, -5.4], [-1.6, -3.1], [1.6, -3.1]];

/**
 * Practice drills. A ball machine at the far baseline feeds you balls; each
 * ball is judged by where your return first lands. Ten balls a drill, up to
 * three stars.
 */
export const DRILLS = [
  { id: 'dink', name: 'Dink it in', goal: 'Land 5 dinks in the kitchen',
    tip: 'Slide forward for a soft, high shot. Aim for the middle of their kitchen.', stars: [4, 6, 8],
    stand: { x: 0, z: 3.0 },
    feed: () => ({ land: { x: rr(-1.8, 1.8), z: rr(1.3, 2.0) }, T: 1.5, spin: -0.1, max: 16, clear: 0.35 }),
    judge: (x, z) => KITCHEN(x, z) },
  { id: 'cone', name: 'Hit the cone', goal: 'Land the ball inside the ring around the cone',
    tip: 'Pull for power, then push toward the cone. Your aim comes from the forward stroke.', stars: [2, 4, 6],
    stand: { x: 0, z: 6.5 }, cones: true,
    feed: () => ({ land: { x: rr(-1.5, 1.5), z: rr(4.4, 5.8) }, T: 1.1, spin: 0.1, max: 20, clear: 0.3 }),
    judge: (x, z, d) => d.cone && Math.hypot(x - d.cone[0], z - d.cone[1]) < 1.25 },
  { id: 'smash', name: 'Return smashes', goal: 'Return fast, hard balls and keep them in',
    tip: 'Get your body behind it. A medium swing keeps it in; a full one risks it.', stars: [4, 6, 8],
    stand: { x: 0, z: 5.2 },
    feed: () => ({ land: { x: rr(-1.3, 1.3), z: rr(4.6, 6.0) }, T: 0.5, spin: 0.2, max: 21, clear: 0.1 }),
    judge: (x, z) => FAR_COURT(x, z) },
  { id: 'drop', name: 'Third-shot drop', goal: 'Drop deep balls into their kitchen',
    tip: 'Slide forward gently and arc it over the net so it dies in the kitchen.', stars: [2, 4, 6],
    stand: { x: 0.5, z: 6.6 },
    feed: () => ({ land: { x: rr(-1.5, 1.5), z: rr(5.5, 6.2) }, T: 1.15, spin: 0.1, max: 22, clear: 0.3 }),
    judge: (x, z) => KITCHEN(x, z) },
  { id: 'lob', name: 'Lob over the top', goal: 'Lob it deep, past their kitchen and mid-court',
    tip: 'A medium slide forward with the face open. Over the head and into the back third.', stars: [3, 5, 7],
    stand: { x: 0, z: 3.1 },
    feed: () => ({ land: { x: rr(-1.2, 1.2), z: rr(1.6, 2.3) }, T: 1.5, spin: -0.05, max: 16, clear: 0.35 }),
    judge: (x, z) => FAR_COURT(x, z) && z < -(COURT.HL - 2.6) },
];

const KEY = 'pb-drills';
export const drillStars = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const saveStars = (id, n) => {
  const s = drillStars();
  if ((s[id] || 0) < n) { s[id] = n; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
};

const MACHINE = { x: 0, y: 1.3, z: -(COURT.HL + 0.7) };
export const MACHINE_POS = MACHINE;

/** One run through a drill. The game calls update/hit/bounce. */
export class Drill {
  constructor(def) {
    this.def = def; this.score = 0; this.fed = 0; this.done = false;
    this.phase = 'wait'; this.t = 0.8; this.ballOn = false; this.cone = null;
  }

  get stars() { return this.def.stars.filter((n) => this.score >= n).length; }

  begin(g) {
    const d = this.def;
    g.human.place(d.stand.x, d.stand.z);
    g.opp.place(40, -60);
    g.ball.p = { x: 0, y: -9, z: 0 }; g.ball.v = { x: 0, y: 0, z: 0 };
    this.refresh(g);
  }

  refresh(g) {
    g.hud.drill?.(this);
  }

  feed(g) {
    const d = this.def, f = d.feed();
    const s = planShot({ ...MACHINE }, f.land, f.T, f.spin, f.max, f.clear);
    const b = g.ball;
    b.p = { ...MACHINE }; b.v = { ...s.v }; b.spin = f.spin; b.inNet = false;
    this.fed++; this.hitIt = false; this.nearBounces = 0; this.life = 0; this.phase = 'fly'; this.ballOn = true;
    this.cone = d.cones ? pick(CONES) : null;
    g.fx.cone?.(this.cone);
    g.sound.paddle(0.25);
    g.trackFor(0);
    this.refresh(g);
  }

  verdict(g, ok, why = '') {
    if (this.phase !== 'fly') return;
    this.phase = 'result'; this.t = 1.1;
    if (ok) { this.score++; g.shout('IN', why, '#dfff2e'); g.sound.cheer(0.35); g.fx.haptic?.('LIGHT'); }
    else g.shout('MISS', why, '#ff8a8a');
    this.refresh(g);
  }

  hit(g) {
    this.hitIt = true; this.afterHit = true;
    g.players[0].track = null;
  }

  bounce(g, b) {
    if (this.phase !== 'fly') return;
    if (!this.hitIt) {
      if (b.p.z > 0 && ++this.nearBounces >= 2) this.verdict(g, false, 'Let it get past you');
      return;
    }
    if (b.p.z > 0 || b.inNet) { this.verdict(g, false, b.inNet ? 'Into the net' : 'Did not clear the net'); return; }
    const ok = this.def.judge(b.p.x, b.p.z, this);
    this.verdict(g, ok, ok ? '' : (FAR_COURT(b.p.x, b.p.z) ? 'Wrong spot' : 'Out'));
  }

  update(g, dt) {
    if (this.done) return;
    this.t -= dt;
    if (this.phase === 'fly') {
      this.life += dt;
      const b = g.ball;
      if (this.life > 8 || b.p.z > COURT.HL + 6 || (b.p.y < 0.06 && Math.hypot(b.v.x, b.v.z) < 0.4)) this.verdict(g, false, this.hitIt ? 'Out' : 'No contact');
    } else if (this.t <= 0) {
      if (this.phase === 'wait') this.feed(g);
      else if (this.phase === 'result') {
        this.ballOn = false;
        g.ball.p = { x: 0, y: -9, z: 0 }; g.ball.v = { x: 0, y: 0, z: 0 };
        if (this.fed >= 10) { this.done = true; saveStars(this.def.id, this.stars); g.finishDrill(); }
        else { this.phase = 'wait'; this.t = 0.9; g.human.track = null; g.fx.cone?.(null); }
      }
    }
  }
}
