import { COURT, PADDLE, BALL, SHOT, clamp, gauss } from './constants.js';
import { predict, planShot, solveContact, inCourt, inServiceBox } from './physics.js';
import { READY } from './athlete.js';

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * CPU opponent. It reads the ball like a player (with reaction delay and
 * imperfect line judgement), picks a shot, then works out the paddle face
 * angle and swing speed that produce it under the same contact physics the
 * human uses. Motor noise in angle, speed and timing makes it miss.
 */
export class CpuPlayer {
  constructor(me, opp, D) {
    this.me = me; this.opp = opp; this.opps = [opp]; this.D = D;
    this.plan = { target: { x: me.pos.x, z: me.pos.z }, reactAt: 0, leave: false };
  }

  reset() {
    this.plan = { target: { x: this.me.pos.x, z: this.me.pos.z }, reactAt: 0, leave: false };
    this.me.script = null;
  }

  /** Read the incoming ball and commit to a contact. */
  read(ball, ref, t, serving = false) {
    const D = this.D, me = this.me, s = me.side;
    // doubles: aim at whoever is closest to the net
    if (this.opps.length > 1) this.opp = this.opps.reduce((a, b) => (Math.abs(b.pos.z) < Math.abs(a.pos.z) ? b : a));
    const pr = predict(ball, 4);
    const plan = { target: { ...me.pos }, reactAt: t + (serving ? 0 : D.react * rand(0.8, 1.3)), leave: false };
    this.plan = plan;
    me.script = null;
    if (pr.netHit && !serving) { plan.target = { x: me.pos.x * 0.5, z: me.pos.z }; plan.leave = true; return; }
    const shots = ref.rally.shots;
    const mustBounce = shots === 1 || shots === 2;
    const fb = pr.firstBounce;
    let judgedOut = false;
    if (!serving && fb && fb.z * s > 0) {
      const jx = fb.x + gauss() * D.judge, jz = fb.z + gauss() * D.judge;
      judgedOut = shots === 1 ? !inServiceBox(jx, jz, ref.serveX) : !inCourt(jx, jz, s);
    }
    if (judgedOut) { plan.leave = true; plan.target = { x: me.pos.x, z: me.pos.z }; return; }
    let best = null, bestScore = -Infinity, fallback = null, fbGap = Infinity;
    const lead = Math.max(0, plan.reactAt - t);
    for (let i = 0; i < pr.path.length; i += 2) {
      const p = pr.path[i];
      if (p.z * s < 0.3 || p.bounces >= 2) continue;
      if (serving) { if (p.y > PADDLE.SERVE_MAX_Y - 0.15 || p.y < 0.3 || p.bounces > 0) continue; }
      else if (p.y < 0.22 || p.y > 1.95) continue;
      const volley = p.bounces === 0;
      if (!serving && volley && mustBounce) continue;
      for (const fore of serving ? [true] : [true, false]) {
        const lat = fore ? 0.55 : -0.5;
        const sx = p.x - s * lat;
        const sz = p.z + s * 0.45;
        if (!serving && volley && Math.abs(sz) < COURT.NVZ + 0.08) continue;
        const dist = Math.hypot(sx - me.pos.x, sz - me.pos.z);
        const need = lead + 0.2 + dist / (D.speed * 1.1);
        const gap = need - p.t;
        let score = -Math.abs(p.y - 0.9) * 1.2 - (fore ? 0 : 0.15) - dist * 0.12;
        if (volley && !serving) score += 0.3 + D.aggro * 0.5;
        if (gap <= 0) { if (score > bestScore) { bestScore = score; best = { p, sx, sz }; } }
        else if (gap < fbGap) { fbGap = gap; fallback = { p, sx, sz }; }
      }
    }
    const pick = best || fallback;
    if (!pick) { if (fb) plan.target = { x: fb.x, z: fb.z + s * 1.2 }; return; }
    plan.target = { x: pick.sx, z: pick.sz };
    this.commit(pick.p, t, ref, serving);
  }

  /** Solve the swing for a chosen contact sample. */
  commit(p, t, ref, serving) {
    const D = this.D, me = this.me;
    const bc = { x: p.x, y: p.y, z: p.z };
    const vin = { x: p.vx, y: p.vy, z: p.vz };
    const { type, target } = serving ? this.serveChoice(ref) : this.choose(bc, ref);
    const power = D.power;
    const d = Math.hypot(target.x - bc.x, target.z - bc.z);
    let T, spin, max, clear;
    if (type === 'serve') { T = d / 15 + 0.25; spin = 0.3; max = SHOT.serve.maxSpeed; clear = 0.25; }
    else if (type === 'smash') { T = d / 22 + 0.06; spin = 0.3; max = SHOT.smash.maxSpeed * power; clear = 0.05; }
    else if (type === 'drive') { T = d / (14 * power) + 0.12; spin = 0.4; max = SHOT.drive.maxSpeed * power; clear = 0.08; }
    else if (type === 'return') { T = 1.05 + d * 0.02; spin = 0.2; max = 15; clear = 0.35; }
    else if (type === 'soft') { T = 0.6 + d * 0.075; spin = -0.3; max = SHOT.soft.maxSpeed; clear = 0.12; }
    else { T = 1.3 + d * 0.06; spin = 0.2; max = SHOT.lob.maxSpeed; clear = 1.3; }
    const sig = D.err * (type === 'soft' ? 0.5 : 0.9);
    const tgt = { x: target.x + gauss() * sig * 0.6, z: target.z + gauss() * sig * 0.8 };
    const shot = planShot(bc, tgt, T, spin, max, clear);
    let { n, s } = solveContact(vin, shot.v);
    // motor noise: face angle, swing speed
    const a = D.err * 0.03;
    n = norm({ x: n.x + gauss() * a, y: n.y + gauss() * a, z: n.z + gauss() * a });
    s = clamp(s * (1 + gauss() * D.err * 0.05), -6, PADDLE.MAX_SPEED);
    const tc = t + p.t + gauss() * D.err * 0.006;
    const u = { x: n.x * s, y: n.y * s, z: n.z * s };
    const pc = { x: bc.x - n.x * BALL.R, y: bc.y - n.y * BALL.R, z: bc.z - n.z * BALL.R };
    const W = 0.16;
    me.script = {
      t0: tc - W, t1: tc + 0.1, tc, pc, u, n,
      wind: { x: pc.x - u.x * W, y: Math.max(0.08, pc.y - u.y * W), z: pc.z - u.z * W },
      type,
    };
    this.lastType = type; this.lastTarget = target;
  }

  serveChoice(ref) {
    const D = this.D, s = this.me.side;
    const box = -Math.sign(ref.serveX);
    return { type: 'serve', target: { x: box * rand(0.5, COURT.HW - D.margin), z: -s * (COURT.HL - D.margin - rand(0, 1.3)) } };
  }

  choose(bc, ref) {
    const D = this.D, me = this.me, o = this.opp, s = me.side;
    const m = D.margin;
    const myZ = Math.abs(bc.z) + 0.45, oppZ = Math.abs(o.pos.z), oppX = o.pos.x;
    const shots = ref.rally.shots;
    const y = bc.y;
    const away = oppX > 0 ? -1 : 1;
    const xEdge = COURT.HW - m;
    const deep = () => COURT.HL - m - rand(0, 0.8);
    const oppNet = oppZ < COURT.NVZ + 1.6;
    const pickX = (bias) => clamp(bias * xEdge * rand(0.45, 1), -xEdge, xEdge);
    const at = (x, depth) => ({ x, z: -s * clamp(depth, 0.5, COURT.HL - 0.3) });
    if (shots === 1) return { type: 'return', target: at(clamp(-oppX * 0.5 + gauss() * 0.8, -xEdge, xEdge), deep()) };
    if (y > 1.5 && myZ < 9) return { type: 'smash', target: at(pickX(away), oppNet ? COURT.HL - m - 0.5 : COURT.NVZ + 1 + rand(0, 1.5)) };
    if ((D.lobP ?? 1) > 2 && shots > 2 && y < 1.4 && Math.random() < 0.05 * D.lobP) return { type: 'lob', target: at(pickX(away), COURT.HL - m - 0.3) };
    if (shots === 2) {
      if (Math.random() < D.dropSkill) return { type: 'soft', target: at(pickX(away) * 0.6, rand(0.8, COURT.NVZ - 0.25)) };
      return { type: 'drive', target: at(pickX(away), deep() - 0.6) };
    }
    if (myZ < COURT.NVZ + 1.4) {
      const attackable = y > 0.95 || (y > 0.82 && Math.random() < D.aggro * 0.5);
      if (attackable && Math.random() < 0.55 + D.aggro * 0.4) {
        return { type: 'drive', target: oppNet ? at(clamp(oppX + gauss() * 0.4, -xEdge, xEdge), oppZ + 0.2) : at(pickX(away), deep()) };
      }
      if (oppNet && Math.random() < (0.05 + D.aggro * 0.04) * (D.lobP ?? 1)) return { type: 'lob', target: at(pickX(away), COURT.HL - m - 0.3) };
      return { type: 'soft', target: at(Math.random() < 0.5 ? pickX(away) : clamp(-me.pos.x * 0.8, -xEdge, xEdge), rand(0.7, COURT.NVZ - 0.25)) };
    }
    if (myZ > 4.5) {
      if (oppNet) {
        if (Math.random() < D.dropSkill * 0.8) return { type: 'soft', target: at(pickX(away) * 0.7, rand(0.8, COURT.NVZ - 0.3)) };
        if (Math.random() < 0.15 * (D.lobP ?? 1)) return { type: 'lob', target: at(pickX(away), COURT.HL - m - 0.3) };
        return { type: 'drive', target: at(clamp(oppX + gauss() * 0.6, -xEdge, xEdge), oppZ + 0.4) };
      }
      return { type: 'drive', target: at(pickX(away), deep()) };
    }
    if (y < 0.75) return { type: 'soft', target: at(pickX(away) * 0.6, rand(0.8, COURT.NVZ - 0.3)) };
    return { type: 'drive', target: at(pickX(away), oppNet ? oppZ + 0.3 : deep()) };
  }

  /** After our contact: get back into position. */
  recover(ref, t) {
    const D = this.D, me = this.me, s = me.side;
    const deep = Math.abs(me.pos.z) > 4.5;
    const shots = ref.rally.shots;
    let depth;
    if (shots >= 2 && (this.lastType === 'soft' || shots === 2 || !deep || Math.random() < D.aggro * 0.5)) depth = COURT.NVZ + 0.3;
    else depth = COURT.HL - 0.3;
    const x = clamp((this.lastTarget?.x || 0) * 0.45, -1.6, 1.6);
    this.plan = { target: { x, z: s * depth }, reactAt: t + 0.05, leave: false, recovering: true };
  }

  /**
   * Doubles: the other player has this ball, so get out of their way and hold
   * a lane beside them at the same depth.
   */
  support(mate, t) {
    this.me.script = null;
    this.pairWith(mate.pos, t);
  }

  /** Move to the lane opposite a partner standing at `at`, level with them. */
  pairWith(at, t) {
    const me = this.me, s = me.side;
    const lane = Math.abs(at.x) > 0.6 ? -Math.sign(at.x) : (me.pos.x >= 0 ? 1 : -1);
    const z = s * Math.max(Math.abs(at.z), COURT.NVZ + 0.3);
    this.plan = { target: { x: lane * 1.5, z }, reactAt: t + 0.08, leave: true, recovering: true };
  }

  /** Per-step control: move the body toward the plan, keep the paddle ready. */
  update(t) {
    const me = this.me, plan = this.plan;
    const inp = me.input;
    inp.px = READY.px; inp.py = READY.py; inp.open = 0;
    inp.mx = 0; inp.mz = 0; inp.sprint = false;
    if (t < plan.reactAt) return;
    const dx = plan.target.x - me.pos.x, dz = plan.target.z - me.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) {
      const k = clamp(dist / 0.5, 0, 1);
      inp.mx = (dx / dist) * k; inp.mz = (dz / dist) * k;
      inp.sprint = dist > 1.5 && !plan.recovering;
    }
    me.speedScale = this.D.speed / 4.6;
    // can't swing at a ball out of reach: abandon the swing
    const sc = me.script;
    if (sc && t >= sc.t0 - 0.02 && t < sc.tc) {
      const reach = Math.hypot(sc.pc.x - me.pos.x, sc.pc.z - me.pos.z);
      if (reach > 1.35) me.script = null;
    }
  }
}

function norm(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
