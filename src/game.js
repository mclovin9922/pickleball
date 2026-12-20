import { COURT, BALL, PLAYER, DIFFICULTY, SHOT, clamp, gauss } from './constants.js';
import { makeBall, stepBall, predict, planShot, inCourt, inServiceBox } from './physics.js';
import { Athlete } from './athlete.js';

const NAMES = { human: 'You', ai: 'CPU' };
const other = (w) => (w === 'human' ? 'ai' : 'human');
const rand = (a, b) => a + Math.random() * (b - a);

/**
 * Singles pickleball match: side-out scoring, two-bounce rule, non-volley zone,
 * diagonal serve, kitchen line is a fault on the serve, lines are in.
 */
export class Game {
  constructor(hud, sound, fx) {
    this.hud = hud; this.sound = sound; this.fx = fx;
    this.ball = makeBall();
    this.human = new Athlete(1);
    this.ai = new Athlete(-1);
    this.state = 'menu';
    this.t = 0;
    this.aim = { x: 0, z: -4, manual: false };
    this.buffer = null;
    this.settings = { diff: 'club', points: 11, games: 3, assist: true };
  }

  get ballLive() { return this.state === 'rally' || this.state === 'serve'; }

  start(settings) {
    Object.assign(this.settings, settings);
    this.D = DIFFICULTY[this.settings.diff];
    this.score = { human: 0, ai: 0 };
    this.games = { human: 0, ai: 0 };
    this.stats = { longest: 0, winners: 0, errors: 0, topSpeed: 0 };
    this.server = Math.random() < 0.5 ? 'human' : 'ai';
    this.gameFirstServer = this.server;
    this.hud.toast(this.server === 'human' ? 'You won the toss. Your serve.' : 'CPU won the toss and serves.');
    this.setupServe();
  }

  athlete(w) { return w === 'human' ? this.human : this.ai; }

  // ---------- serve ----------
  setupServe() {
    const srv = this.athlete(this.server), rcv = this.athlete(other(this.server));
    const even = this.score[this.server] % 2 === 0;
    // each player's right: +x for the near player, -x for the far player
    const sx = (even ? 1 : -1) * srv.side * 1.1;
    srv.place(sx, srv.side * (COURT.HL + 0.35));
    rcv.place(-sx * 1.05, rcv.side * (COURT.HL + 0.4));
    this.serveX = sx;
    this.rally = { last: null, shots: 0, bounces: 0, maxSpeed: 0 };
    this.buffer = null;
    this.human.swing = this.ai.swing = null;
    this.aiPlan = { target: { x: this.ai.pos.x, z: this.ai.pos.z }, reactAt: 0, leave: false };
    this.state = 'serve';
    this.serveClock = 0;
    this.aiServeAt = rand(1.1, 1.9);
    this.holdBall();
    const s = this.score[this.server], r = this.score[other(this.server)];
    const call = `${s} – ${r}`;
    const need = this.settings.points;
    const gp = s >= need - 1 && s - r >= 1;
    const matchPt = gp && this.games[this.server] === Math.ceil(this.settings.games / 2) - 1;
    this.hud.call(call, this.server === 'human' ? 'Your serve' : 'CPU serving',
      matchPt ? 'MATCH POINT' : gp ? 'GAME POINT' : '');
    this.hud.update(this);
    this.sound.setTension(matchPt ? 0.9 : gp ? 0.6 : 0.15);
  }

  holdBall() {
    const srv = this.athlete(this.server);
    const b = this.ball;
    b.p.x = srv.pos.x + (srv.side > 0 ? 0.3 : -0.3);
    b.p.y = 0.75; b.p.z = srv.pos.z - srv.side * 0.35;
    b.v.x = b.v.y = b.v.z = 0; b.spin = 0; b.inNet = false;
  }

  serve(who, type, target) {
    const srv = this.athlete(who);
    this.holdBall();
    const p0 = { ...this.ball.p };
    const soft = type !== 'drive';
    let q;
    if (who === 'human') q = soft ? 0.9 : 0.74;
    else q = clamp(1 - this.D.err * (soft ? 0.35 : 0.55), 0.3, 0.95);
    const d = Math.hypot(target.x - p0.x, target.z - p0.z);
    const T = soft ? 0.95 + d * 0.03 : d / 15 + 0.2;
    const sig = 0.1 + (1 - q) * 1.0;
    const tgt = { x: target.x + gauss() * sig * 0.8, z: target.z + gauss() * sig };
    const plan = planShot(p0, tgt, T, SHOT.serve.spin, SHOT.serve.maxSpeed, soft ? 0.35 : 0.18);
    plan.v.y += gauss() * (0.04 + (1 - q) * 0.35);
    this.rally = { last: who, shots: 1, bounces: 0, maxSpeed: 0 };
    this.launch(plan.v, SHOT.serve.spin);
    this.preview = who === 'ai' ? predict(this.ball, 3).firstBounce : null;
    srv.startSwing(p0.x, 0.5, soft ? 0.5 : 1);
    this.state = 'rally';
    this.sound.paddle(soft ? 0.3 : 0.65);
    if (who === 'human') this.fx.haptic('MEDIUM');
    this.hud.call('', '', '');
    if (who === 'human') this.planAI();
  }

  launch(v, spin) {
    const b = this.ball;
    b.v.x = v.x; b.v.y = v.y; b.v.z = v.z; b.spin = spin; b.inNet = false;
    const sp = Math.hypot(v.x, v.y, v.z);
    this.rally.maxSpeed = Math.max(this.rally?.maxSpeed || 0, sp);
    this.hud.speed(sp);
    if (sp > this.stats.topSpeed) this.stats.topSpeed = sp;
  }

  // ---------- rally ----------
  mustBounce() { return this.rally.shots <= 2 && this.rally.bounces === 0; }

  hittable(who) {
    if (this.state !== 'rally' || this.rally.last === who) return false;
    const a = this.athlete(who), b = this.ball;
    if (b.inNet || this.rally.bounces >= 2) return false;
    if (b.p.z * a.side < -0.05) return false;
    if (b.p.y < 0.04 || b.p.y > PLAYER.MAX_H) return false;
    const d = Math.hypot(b.p.x - a.pos.x, b.p.z - a.pos.z);
    return d <= PLAYER.REACH;
  }

  /** Should we strike now, or let the ball come closer to the sweet spot? */
  atContact(who) {
    const a = this.athlete(who), b = this.ball;
    const d = Math.hypot(b.p.x - a.pos.x, b.p.z - a.pos.z);
    const nd = Math.hypot(b.p.x + b.v.x / 60 - a.pos.x, b.p.z + b.v.z / 60 - a.pos.z);
    const ny = b.p.y + b.v.y / 60;
    return !(nd < d && d > PLAYER.IDEAL + 0.05 && ny > 0.06);
  }

  strike(who, type, target, q) {
    const a = this.athlete(who), b = this.ball;
    const volley = this.rally.bounces === 0;
    if (volley && Math.abs(a.pos.z) < COURT.NVZ) {
      a.startSwing(b.p.x, b.p.y);
      this.sound.paddle(0.4);
      this.endPoint(other(who), 'Kitchen fault', `${NAMES[who]} volleyed inside the non-volley zone`);
      return;
    }
    const p0 = { ...b.p };
    const power = who === 'ai' ? this.D.power : 1;
    let T, spin, max, clear, sigScale = 1;
    const d = Math.hypot(target.x - p0.x, target.z - p0.z);
    if (type === 'drive' && p0.y > 1.5) {
      type = 'smash';
      T = d / 24 + 0.06; spin = SHOT.smash.spin; max = SHOT.smash.maxSpeed * power; clear = 0.05;
      sigScale = 1.1;
      this.fx.shake(0.18);
    } else if (type === 'drive') {
      T = d / (12 + 7 * q * power) + 0.1; spin = SHOT.drive.spin; max = SHOT.drive.maxSpeed * power; clear = 0.07;
      sigScale = 1.2;
    } else if (type === 'return') {
      T = 1.05 + d * 0.02; spin = 0.2; max = 15; clear = 0.35; sigScale = 0.9; type = 'drive';
    } else if (type === 'soft') {
      T = 0.6 + d * 0.075; spin = SHOT.soft.spin; max = SHOT.soft.maxSpeed; clear = 0.1; sigScale = 0.55;
    } else {
      T = 1.3 + d * 0.06; spin = SHOT.lob.spin; max = SHOT.lob.maxSpeed; clear = 1.3; sigScale = 0.8;
    }
    // a low contact forces a lifted, slower ball
    if (p0.y < 0.35 && type !== 'lob') { T *= 1.15; sigScale *= 1.25; }
    const sig = (0.1 + (1 - q) * 1.35) * sigScale;
    const tgt = { x: target.x + gauss() * sig * 0.8, z: target.z + gauss() * sig };
    const plan = planShot(p0, tgt, T, spin, max, clear);
    const vs = (0.03 + (1 - q) * 0.5) * (type === 'soft' ? 0.6 : 1);
    plan.v.y += gauss() * vs;
    this.launch(plan.v, spin);
    a.startSwing(p0.x, p0.y, type === 'soft' ? 0.4 : 1);
    this.rally.last = who;
    this.rally.shots++;
    this.rally.bounces = 0;
    const sp = Math.hypot(plan.v.x, plan.v.y, plan.v.z);
    this.sound.paddle(clamp(sp / 22, 0.15, 1));
    if (this.rally.shots > 4) this.sound.setTension(this.rally.shots / 16);
    this.hud.rally(this.rally.shots);
    if (who === 'human') {
      this.fx.haptic(type === 'smash' ? 'HEAVY' : type === 'soft' ? 'LIGHT' : 'MEDIUM');
      this.hud.quality(q, type);
      this.planAI();
    } else {
      this.recoverAI(type, target);
      const pr = predict(this.ball, 3);
      this.preview = pr.netHit ? null : pr.firstBounce;
    }
  }

  onBounce() {
    const b = this.ball, r = this.rally;
    r.bounces++;
    this.sound.bounce(clamp(-b.v.y / 8 + 0.3, 0.1, 1));
    if (this.state !== 'rally') return;
    const hitter = r.last, recv = other(hitter);
    const side = Math.sign(b.p.z) || 1;
    const recvSide = this.athlete(recv).side;
    if (r.bounces === 1) {
      if (side !== recvSide) {
        this.fx.mark(b.p.x, b.p.z, 0xff4444);
        this.endPoint(recv, b.inNet ? 'Into the net' : 'Fault', `${NAMES[hitter]} didn't clear the net`);
        return;
      }
      const good = r.shots === 1 ? inServiceBox(b.p.x, b.p.z, this.serveX) : inCourt(b.p.x, b.p.z, side);
      this.fx.mark(b.p.x, b.p.z, good ? 0xffffff : 0xff4444);
      if (!good) {
        let why = 'Out';
        if (r.shots === 1 && Math.abs(b.p.z) <= COURT.NVZ + BALL.LINE_TOL && inCourt(b.p.x, b.p.z, side)) why = 'Short serve';
        else if (r.shots === 1 && inCourt(b.p.x, b.p.z, side)) why = 'Wrong service box';
        this.endPoint(recv, why.toUpperCase(), `${NAMES[hitter]} ${r.shots === 1 ? 'faulted the serve' : 'hit it long or wide'}`);
      }
    } else if (r.bounces === 2) {
      this.endPoint(hitter, r.shots === 1 ? 'ACE' : 'WINNER', `${NAMES[hitter]} ${r.shots === 1 ? 'served an ace' : 'hit a clean winner'}`);
    }
  }

  // ---------- AI ----------
  planAI() {
    const D = this.D, b = this.ball, ai = this.ai;
    const pr = predict(b, 4);
    const plan = { target: { ...ai.pos }, reactAt: this.t + D.react * rand(0.8, 1.3), leave: false, contactT: 0 };
    this.aiPlan = plan;
    if (pr.netHit) { plan.target = { x: ai.pos.x * 0.5, z: ai.pos.z }; plan.leave = true; return; }
    const fb = pr.firstBounce;
    const mustBounce = this.rally.shots <= 2;
    let judgedOut = false;
    if (fb && fb.z < 0) {
      const jx = fb.x + gauss() * D.judge, jz = fb.z + gauss() * D.judge;
      judgedOut = this.rally.shots === 1 ? !inServiceBox(jx, jz, this.serveX) : !inCourt(jx, jz, -1);
    }
    plan.leave = judgedOut;
    let best = null, bestScore = -Infinity, fallback = null, fbGap = Infinity;
    const lead = Math.max(0, plan.reactAt - this.t);
    for (let i = 0; i < pr.path.length; i += 2) {
      const s = pr.path[i];
      if (s.z > -0.25 || s.bounces >= 2) continue;
      if (s.y < 0.18 || s.y > 2.2) continue;
      const volley = s.bounces === 0;
      if (volley && (mustBounce || judgedOut)) continue;
      if (!volley && judgedOut) continue;
      for (const fore of [true, false]) {
        const sx = s.x + (fore ? 0.5 : -0.5);
        const sz = s.z - 0.15;
        if (volley && sz > -COURT.NVZ - 0.08) continue;
        const dist = Math.hypot(sx - ai.pos.x, sz - ai.pos.z);
        const need = lead + 0.12 + dist / (D.speed * 1.15);
        const gap = need - s.t;
        let score = -Math.abs(s.y - 0.95) * 1.2 - (fore ? 0 : 0.15) - dist * 0.12;
        if (volley) score += 0.3 + D.aggro * 0.5;
        if (!volley && Math.abs(sz) > COURT.HL + 1) score -= 0.5;
        if (gap <= 0) {
          if (score > bestScore) { bestScore = score; best = { x: sx, z: sz, t: s.t }; }
        } else if (gap < fbGap) { fbGap = gap; fallback = { x: sx, z: sz, t: s.t }; }
      }
    }
    const pick = best || fallback;
    if (pick) { plan.target = { x: pick.x, z: pick.z }; plan.contactT = pick.t; }
    else if (fb) plan.target = { x: fb.x, z: fb.z - 1.2 };
  }

  recoverAI(type, target) {
    const ai = this.ai, D = this.D;
    const deep = Math.abs(ai.pos.z) > 4.5;
    const shotsAfter = this.rally.shots;
    let z;
    const canAdvance = shotsAfter >= 2; // after our return, or after our 3rd shot
    if (canAdvance && (type === 'soft' || shotsAfter === 2 || !deep || Math.random() < D.aggro * 0.5)) z = -(COURT.NVZ + 0.3);
    else z = -(COURT.HL - 0.3);
    const x = clamp(target.x * 0.45, -1.6, 1.6);
    this.aiPlan = { target: { x, z }, reactAt: this.t + 0.05, leave: false, recovering: true };
  }

  chooseAIShot() {
    const D = this.D, ai = this.ai, h = this.human, b = this.ball;
    const m = D.margin;
    const aiZ = Math.abs(ai.pos.z), oppZ = h.pos.z, oppX = h.pos.x;
    const shots = this.rally.shots; // shots already played
    const y = b.p.y;
    const away = oppX > 0 ? -1 : 1;
    const xEdge = COURT.HW - m;
    const deepZ = COURT.HL - m - rand(0, 0.8);
    const oppNet = oppZ < COURT.NVZ + 1.6;
    const pickX = (bias) => clamp(bias * xEdge * rand(0.45, 1), -xEdge, xEdge);
    let type, target;
    if (shots === 1) {
      type = 'return';
      target = { x: clamp(-oppX * 0.5 + gauss() * 0.8, -xEdge, xEdge), z: deepZ };
    } else if (y > 1.55 && aiZ < 9) {
      type = 'drive';
      target = { x: pickX(away), z: oppNet ? COURT.HL - m - 0.5 : COURT.NVZ + 1 + rand(0, 1.5) };
    } else if (shots === 2) {
      if (Math.random() < D.dropSkill) { type = 'soft'; target = { x: pickX(away) * 0.6, z: rand(0.8, COURT.NVZ - 0.25) }; }
      else { type = 'drive'; target = { x: pickX(away), z: deepZ - 0.6 }; }
    } else if (aiZ < COURT.NVZ + 1.4) {
      // at the kitchen line: dink battle, speed-ups on attackable balls
      const attackable = y > 0.95 || (y > 0.82 && Math.random() < D.aggro * 0.5);
      if (attackable && Math.random() < 0.55 + D.aggro * 0.4) {
        type = 'drive';
        target = oppNet ? { x: clamp(oppX + gauss() * 0.4, -xEdge, xEdge), z: clamp(oppZ + 0.2, 1.5, COURT.HL - m) } : { x: pickX(away), z: deepZ };
      } else if (oppNet && Math.random() < 0.05 + D.aggro * 0.04) {
        type = 'lob'; target = { x: pickX(away), z: COURT.HL - m - 0.3 };
      } else if (oppNet) {
        type = 'soft';
        target = { x: Math.random() < 0.5 ? pickX(away) : clamp(-ai.pos.x * 0.8, -xEdge, xEdge), z: rand(0.7, COURT.NVZ - 0.25) };
      } else {
        type = 'soft'; target = { x: pickX(away), z: rand(0.6, COURT.NVZ - 0.2) };
      }
    } else if (aiZ > 4.5) {
      if (oppNet) {
        if (Math.random() < D.dropSkill * 0.8) { type = 'soft'; target = { x: pickX(away) * 0.7, z: rand(0.8, COURT.NVZ - 0.3) }; }
        else if (Math.random() < 0.15) { type = 'lob'; target = { x: pickX(away), z: COURT.HL - m - 0.3 }; }
        else { type = 'drive'; target = { x: clamp(oppX + gauss() * 0.6, -xEdge, xEdge), z: clamp(oppZ + 0.4, 2, COURT.HL - m) }; }
      } else {
        type = 'drive'; target = { x: pickX(away), z: deepZ };
      }
    } else {
      // mid-court transition zone
      if (y < 0.75) { type = 'soft'; target = { x: pickX(away) * 0.6, z: rand(0.8, COURT.NVZ - 0.3) }; }
      else { type = 'drive'; target = { x: pickX(away), z: oppNet ? clamp(oppZ + 0.3, 1.5, COURT.HL - m) : deepZ }; }
    }
    return { type, target };
  }

  aiQuality() {
    const D = this.D, b = this.ball, ai = this.ai;
    const inSpeed = Math.hypot(b.v.x, b.v.y, b.v.z);
    const d = Math.hypot(b.p.x - ai.pos.x, b.p.z - ai.pos.z);
    const stretch = clamp(Math.abs(d - PLAYER.IDEAL) / 0.6, 0, 1);
    const low = b.p.y < 0.35 ? 0.25 : 0;
    return clamp(1 - D.err * (0.38 + inSpeed / 45 + stretch * 0.4 + low + ai.speed() / 15), 0.05, 0.98);
  }

  updateAI(dt) {
    const ai = this.ai, D = this.D, plan = this.aiPlan;
    if (this.state === 'serve') {
      ai.move(dt, { x: 0, z: 0 }, false, D.speed, D.speed);
      if (this.server === 'ai') {
        this.serveClock += dt;
        if (this.serveClock > this.aiServeAt) {
          const rightBox = -Math.sign(this.serveX);
          const soft = Math.random() < 0.35 - D.aggro * 0.2;
          const tx = rightBox * rand(0.4, COURT.HW - D.margin);
          const tz = COURT.HL - D.margin - rand(0, 1.4);
          this.serve('ai', soft ? 'soft' : 'drive', { x: tx, z: tz });
        }
      }
      return;
    }
    let dir = { x: 0, z: 0 }, sprint = false;
    if (this.t >= plan.reactAt) {
      const dx = plan.target.x - ai.pos.x, dz = plan.target.z - ai.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.06) {
        const k = clamp(dist / 0.6, 0, 1);
        dir = { x: (dx / dist) * k, z: (dz / dist) * k };
        sprint = dist > 1.6 && !plan.recovering;
      }
    }
    ai.move(dt, dir, sprint, D.speed * 0.85, D.speed * 1.15);
    if (this.state === 'rally' && !plan.leave && this.hittable('ai')) {
      if (this.mustBounce()) return;
      if (this.rally.bounces === 0 && Math.abs(ai.pos.z) < COURT.NVZ) return; // stay legal
      if (!this.atContact('ai')) return;
      const { type, target } = this.chooseAIShot();
      this.strike('ai', type, target, this.aiQuality());
    }
  }

  // ---------- human ----------
  input(type) {
    if (this.state === 'serve' && this.server === 'human') {
      const t = this.serveTarget();
      this.serve('human', type, t);
      return;
    }
    if (this.state === 'rally') this.buffer = { type, until: this.t + 0.42 };
  }

  serveTarget() {
    const box = -Math.sign(this.serveX);
    if (!this.aim.manual) return { x: box * 1.4, z: -(COURT.HL - 1.0) };
    return { ...this.aim };
  }

  autoTarget(type) {
    const ai = this.ai, m = 0.6;
    const away = ai.pos.x > 0 ? -1 : 1;
    const x = away * (COURT.HW - m) * 0.8;
    if (type === 'soft') return { x: x * 0.5, z: -1.3 };
    if (type === 'lob') return { x, z: -(COURT.HL - 0.9) };
    return { x, z: Math.abs(ai.pos.z) < 3.5 ? -(COURT.HL - 1) : -(COURT.HL - 1.3) };
  }

  humanQuality() {
    const h = this.human, b = this.ball;
    const d = Math.hypot(b.p.x - h.pos.x, b.p.z - h.pos.z);
    const qd = 1 - clamp(Math.abs(d - PLAYER.IDEAL) / 0.75, 0, 1);
    const qh = b.p.y < 0.3 ? 0.55 : b.p.y > 1.9 ? 0.75 : 1;
    const inSpeed = Math.hypot(b.v.x, b.v.y, b.v.z);
    const move = h.speed() / PLAYER.SPRINT;
    let q = 0.2 + 0.8 * qd;
    q *= qh;
    q -= move * 0.25 + clamp((inSpeed - 10) / 40, 0, 0.25) + (1 - h.stamina) * 0.15;
    return clamp(q, 0.03, 1);
  }

  updateHuman(dt, dir, sprint) {
    const h = this.human;
    if (this.state === 'serve' && this.server === 'human') {
      // server stays behind the baseline, on the correct half
      const lo = this.serveX > 0 ? 0.05 : -COURT.HW + 0.1, hi = this.serveX > 0 ? COURT.HW - 0.1 : -0.05;
      h.move(dt, { x: dir.x, z: 0 }, false, PLAYER.SPEED, PLAYER.SPEED, COURT.HL + 0.35, [lo, hi]);
      return;
    }
    h.move(dt, dir, sprint, PLAYER.SPEED, PLAYER.SPRINT);
    const buf = this.buffer;
    if (!buf || this.state !== 'rally') return;
    if (this.hittable('human')) {
      // a sensible player lets it bounce rather than volley illegally
      const illegalVolley = this.rally.bounces === 0 && Math.abs(h.pos.z) < COURT.NVZ;
      if (this.mustBounce() || illegalVolley) { buf.until = Math.max(buf.until, this.t + 0.15); return; }
      if (!this.atContact('human') && this.t < buf.until) return;
      const target = this.aim.manual ? { ...this.aim } : this.autoTarget(buf.type);
      this.buffer = null;
      this.strike('human', buf.type, target, this.humanQuality());
    } else if (this.t > buf.until) {
      this.buffer = null;
      h.startSwing(this.ball.p.x, clamp(this.ball.p.y, 0.4, 1.4), 0.7);
      this.sound.whiff();
    }
  }

  // ---------- points ----------
  endPoint(winner, title, detail) {
    if (this.state !== 'rally') return;
    this.state = 'point';
    this.pointClock = 0;
    this.buffer = null;
    const long = this.rally.shots;
    this.stats.longest = Math.max(this.stats.longest, long);
    if (winner === 'human' && /WINNER|ACE/.test(title)) this.stats.winners++;
    if (winner === 'ai' && this.rally.last === 'human') this.stats.errors++;
    const excite = clamp(long / 12, 0.25, 1.4);
    if (winner === 'human') { this.sound.cheer(excite); this.fx.cheer(excite); }
    else { if (long > 6) this.sound.cheer(excite * 0.6); else this.sound.groan(); this.fx.cheer(excite * 0.4); }
    this.sound.setTension(0.1);
    let sub = detail;
    if (winner === this.server) {
      this.score[winner]++;
    } else {
      this.server = winner;
      sub += ' · Side out';
    }
    this.hud.banner(title, sub, winner === 'human');
    if (winner === 'human') this.fx.won();
    // game / match
    const s = this.score, need = this.settings.points;
    const gw = ['human', 'ai'].find((w) => s[w] >= need && s[w] - s[other(w)] >= 2);
    this.pendingGameWin = gw || null;
    this.hud.update(this);
  }

  afterPoint() {
    const gw = this.pendingGameWin;
    if (gw) {
      this.games[gw]++;
      const toWin = Math.ceil(this.settings.games / 2);
      if (this.games[gw] >= toWin) {
        this.state = 'over';
        this.hud.over(gw === 'human', this);
        this.sound.cheer(gw === 'human' ? 1.5 : 0.5);
        this.fx.cheer(1.5);
        return;
      }
      this.hud.toast(`${gw === 'human' ? 'You take' : 'CPU takes'} game ${this.games.human + this.games.ai}: ${this.score.human}–${this.score.ai}`);
      this.score = { human: 0, ai: 0 };
      this.gameFirstServer = other(this.gameFirstServer);
      this.server = this.gameFirstServer;
    }
    this.setupServe();
  }

  // ---------- loop ----------
  step(dt, dir, sprint) {
    if (this.state === 'menu' || this.state === 'paused' || this.state === 'over') return;
    this.t += dt;
    this.updateHuman(dt, dir, sprint);
    this.updateAI(dt);
    if (this.state === 'serve') { this.holdBall(); return; }
    const ev = stepBall(this.ball, dt);
    if (ev === 'net') this.sound.net();
    if (ev === 'cord') { this.sound.net(); if (this.rally.last === 'human') this.planAI(); }
    if (ev === 'bounce') this.onBounce();
    if (this.state === 'point') {
      this.pointClock += dt;
      if (this.pointClock > 2.1) this.afterPoint();
    }
  }
}
