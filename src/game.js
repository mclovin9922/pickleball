import { COURT, PADDLE, DIFFICULTY, TRACKING, clamp } from './constants.js';
import { makeBall, stepBall, predict, paddleContact } from './physics.js';
import { Athlete } from './athlete.js';

const SERVE_CONTACT_T = 0.12; // drop-to-contact time of a timed serve swing
import { Referee, SIDE } from './referee.js';
const NAMES = ['Kai', 'Mia', 'Rex', 'Zoe', 'Leo', 'Ana', 'Dev', 'Ivy', 'Sam', 'Noa'];
import { CpuPlayer } from './ai.js';
import { Replay } from './replay.js';
import { Drill } from './drills.js';

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * One match on this device. Player 0 is always the local human on the near
 * half. Player 1 is the CPU, or a remote opponent whose hits arrive from the
 * network (see net.js), in which case the server referees.
 */
export class Game {
  constructor(hud, sound, fx) {
    this.hud = hud; this.sound = sound; this.fx = fx;
    this.ball = makeBall();
    // 0 is you and 1 your opponent; 2 is your partner and 3 their partner in doubles (even index = your team)
    this.players = [new Athlete(1), new Athlete(-1), new Athlete(1), new Athlete(-1)];
    this.cpus = {};
    this.state = 'menu';
    this.t = 0;
    this.mode = 'cpu';
    this.names = ['You', 'CPU'];
    this.settings = { diff: 'club', points: 11, games: 3, assist: true, tracking: 'full' };
    this.ref = new Referee();
    this.ref.rally = { last: null, shots: 0, bounces: 0, done: true };
    this.D = DIFFICULTY.club;
    this.topSpeed = 0;
    this.n = 2;
    this.replay = new Replay();
    this.replayOn = true;
  }

  get activePlayers() { return this.players.slice(0, this.n); }
  get human() { return this.players[0]; }
  get opp() { return this.players[1]; }
  get ballLive() { return this.drill ? this.drill.ballOn : this.state === 'live' || this.state === 'serve'; }

  // ---------- setup ----------
  startCpu(settings) {
    Object.assign(this.settings, settings);
    this.drill = null;
    this.mode = 'cpu';
    this.net = null;
    this.rival = settings.rival || null;
    this.D = this.rival ? this.rival.d : DIFFICULTY[this.settings.diff];
    this.names = ['You', this.D.name];
    const dbl = !!settings.doubles && !this.rival;
    this.n = dbl ? 4 : 2;
    const [me, o1, mate, o2] = this.players;
    this.cpus = { 1: new CpuPlayer(o1, me, this.D) };
    if (dbl) {
      const pick = [...NAMES].sort(() => Math.random() - 0.5);
      this.mateName = pick[0];
      this.names = [`You & ${pick[0]}`, `${pick[1]} & ${pick[2]}`];
      this.cpus[2] = new CpuPlayer(mate, o1, { ...this.D, err: this.D.err * 1.1, name: pick[0] });
      this.cpus[3] = new CpuPlayer(o2, me, this.D);
      this.cpus[1].opps = [me, mate]; this.cpus[3].opps = [me, mate]; this.cpus[2].opps = [o1, o2];
    }
    this.cpu = this.cpus[1];
    this.players.forEach((a, i) => { a.assist = i === 0 ? (TRACKING[this.settings.tracking] ?? 1) : 0; });
    this.ref = new Referee({ points: this.settings.points, games: this.settings.games, doubles: dbl });
    const first = Math.random() < 0.5 ? 0 : 1;
    this.ref.start(first);
    this.topSpeed = 0;
    this.hud.toast(first === 0 ? (dbl ? 'Your team won the toss and serves.' : 'You won the toss. Your serve.') : `${this.names[1]} won the toss and serve${dbl ? '' : 's'}.`);
    this.setupServe(this.ref.serveSetup());
  }

  startOnline(net, info) {
    this.drill = null;
    this.mode = 'online';
    this.net = net;
    this.cpu = null; this.cpus = {}; this.n = 2;
    this.names = ['You', info.oppName];
    this.settings = { ...this.settings, ...info.settings, assist: false };
    this.human.assist = TRACKING.ranked; // the same for everyone in ranked play
    this.ref = new Referee(info.settings);
    this.ref.rally = { last: null, shots: 0, bounces: 0, done: true };
    this.topSpeed = 0;
    this.hud.toast(`${info.ranked ? "Ranked" : "Friendly"} match, best of 3 to 7, vs ${info.oppName} (${info.oppRating})`);
    this.state = 'wait';
    this.hud.update(this);
  }

  /** Practice: a ball machine feeds you, no opponent. */
  startDrill(def, settings) {
    Object.assign(this.settings, settings);
    this.mode = 'drill'; this.net = null; this.cpu = null; this.cpus = {}; this.n = 2;
    this.drill = new Drill(def);
    this.names = ['You', 'Ball machine'];
    this.ref = new Referee({ points: 99, games: 1 });
    this.ref.rally = { last: 1, shots: 1, bounces: 0, done: false };
    this.human.assist = TRACKING[this.settings.tracking] ?? 1;
    this.opp.assist = 0;
    this.topSpeed = 0;
    this.state = 'live';
    this.hud.call('', '', '');
    this.drill.begin(this);
  }

  finishDrill() {
    this.state = 'over';
    this.hud.drillOver?.(this.drill);
  }

  /** setup comes from the referee (local) or the server (online, mirrored). */
  setupServe(setup) {
    this.setup = setup;
    this.ref.serveX = setup.serveX;
    this.ref.server = setup.team ?? setup.server;
    this.ref.rally = { last: null, shots: 0, bounces: 0, dropped: false, done: false };
    setup.pos.forEach((p, i) => this.players[i].place(p.x, p.z));
    Object.values(this.cpus).forEach((c) => c.reset());
    this.replay.clear();
    this.state = 'serve';
    this.dinks = 0; this.atp = false; this.flair = null;
    this.serveClock = 0;
    this.cpuServeAt = rand(1.2, 2);
    this.preview = null;
    this.holdBall();
    const sv = setup.server;
    const who = sv === 0 ? 'Your serve' : this.n === 4 && sv === 2 ? `${this.mateName} serving` : `${this.names[1]} serving`;
    this.hud.call(setup.call.text, who, setup.call.alert);
    this.hud.rally(0);
    this.hud.update(this);
    this.sound.setTension(setup.call.alert === 'MATCH POINT' ? 0.9 : setup.call.alert ? 0.6 : 0.15);
  }

  handPos(p) {
    // you drop the ball where you mean to meet it: out wide angles the serve
    // across, close in sends it straight
    const a = this.players[p], s = a.side;
    const lat = p === 0 ? clamp(a.input.px, -1, 1) * 0.95 : 0.32;
    return { x: a.pos.x + s * lat, y: 1.0, z: a.pos.z - s * 0.42 };
  }

  holdBall() {
    const b = this.ball, h = this.handPos(this.setup.server);
    b.p = { ...h }; b.v = { x: 0, y: 0, z: 0 }; b.spin = 0; b.inNet = false;
  }

  /** Where your serve would land if you let go now (before the drop). */
  servePreview() {
    if (this.state !== 'serve' || this.setup.server !== 0) return null;
    const a = this.players[0], h = this.handPos(0);
    const ball = { p: { ...h }, v: { x: a.vel.x * 0.5, y: -0.4, z: a.vel.z * 0.5 }, spin: 0 };
    const q = predict(ball, 0.3).path.find((q) => q.t >= SERVE_CONTACT_T);
    if (!q) return null;
    return a.previewLanding({ x: q.x, y: q.y, z: q.z, v: { x: q.vx, y: q.vy, z: q.vz } });
  }

  /** Let go of the swipe on your serve: the ball drops and the swing is timed to it. */
  releaseServe() {
    if (this.state !== 'serve' || this.setup.server !== 0) return;
    this.players[0].serveOnRelease = true;
    this.drop(0);
  }

  /** Release the ball for a drop serve. */
  drop(p) {
    if (this.state !== 'serve' || this.setup.server !== p) return;
    this.holdBall();
    this.ball.v = { x: this.players[p].vel.x * 0.5, y: -0.4, z: this.players[p].vel.z * 0.5 };
    this.state = 'live';
    this.ref.drop();
    this.hud.call('', '', '');
    if (p === 0 && this.mode === 'online') this.net.sendDrop(this.ball);
    this.trackFor(p, true);
    this.cpus[p]?.read(this.ball, this.ref, this.t, true);
  }

  // ---------- contacts & bounces ----------
  contact(i, res) {
    const a = this.players[i];
    a.paddle.cool = PADDLE.COOL;
    const sp = res.speed;
    this.topSpeed = Math.max(this.topSpeed, sp);
    this.hud.speed(sp);
    this.sound.paddle(clamp(sp / 22, 0.15, 1) * (1 - res.off * 0.4));
    if (sp > 18) this.fx.shake(0.12);
    this.fx.recoil(i, sp);
    if (i === 0) {
      this.fx.haptic(sp > 17 ? 'HEAVY' : sp > 9 ? 'MEDIUM' : 'LIGHT');
      this.hud.quality(res.off, sp);
      if (this.mode === 'online') this.net.sendHit(this.ball, a);
    }
    if (this.drill) { this.drill.hit(this); return; }
    const volley = this.ref.rally.bounces === 0 && this.ref.rally.shots > 0;
    const r = this.ref.hit(i % 2, a.pos, this.ball.p.y);
    if (r) { if (this.mode === 'cpu') this.endPoint(r); return; }
    this.callHit(i, a, res, volley);
    this.state = 'live';
    this.hud.rally(this.ref.rally.shots);
    if (this.ref.rally.shots > 4) this.sound.setTension(this.ref.rally.shots / 16);
    if (Object.keys(this.cpus).length) {
      const c = this.cpus[i];
      if (c) c.recover(this.ref, this.t);
      // doubles: your partner shifts to cover the other lane
      const mate = this.cpus[(i + 2) % 4];
      if (mate && this.n === 4) mate.pairWith(c ? c.plan.target : a.pos, this.t);
      this.reactTo(1 - (i % 2));
    }
    this.players[i].track = null;
    if (i % 2 === 1) this.trackFor(0);
    if (i % 2 === 1) {
      const pr = predict(this.ball, 3);
      this.preview = pr.netHit ? null : pr.firstBounce;
    } else this.preview = null;
  }

  /**
   * A ball is heading for `team`. In singles their CPU just reads it. In doubles
   * the CPU who is closest takes it and the other holds a lane beside them.
   */
  reactTo(team) {
    const idx = [team, team + 2].filter((k) => k < this.n && this.cpus[k]);
    if (!idx.length) return;
    if (this.n === 2) { this.cpus[idx[0]].read(this.ball, this.ref, this.t); return; }
    const owner = this.claim(team);
    for (const k of idx) {
      if (k === owner) this.cpus[k].read(this.ball, this.ref, this.t);
      else this.cpus[k].support(this.players[owner], this.t);
    }
  }

  /** Which of the team's two players should take this ball. */
  claim(team) {
    const R = this.ref.rally, s = SIDE[team];
    if (R.shots === 1) return this.setup.receiver;                        // the return of serve belongs to the receiver
    if (R.shots === 2 && this.setup.server % 2 === team) return this.setup.server; // the server takes the third shot
    const pr = predict(this.ball, 4);
    const P = pr.path.find((q) => q.z * s > 0.3 && q.y < 1.9 && q.y > 0.15) || pr.firstBounce || { x: 0, z: s * 3 };
    let best = team, bd = Infinity;
    for (const k of [team, team + 2]) {
      const a = this.players[k];
      const d = Math.abs(a.pos.x - P.x) + 0.25 * Math.abs(a.pos.z - P.z) - (k === 0 ? 0.4 : 0); // you get the benefit of the doubt
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  /** Name the shot you just saw. Only the notable ones get a call. */
  callHit(i, a, res, volley) {
    const b = this.ball, mph = Math.round(res.speed * 2.237), R = this.ref.rally;
    const mine = i % 2 === 0;
    const col = mine ? '#dfff2e' : '#ff8a8a';
    this.flair = null;
    this.lastShotMph = mph;
    this.replay.hit(i, mph);
    if (volley && R.shots >= 2 && Math.abs(a.pos.x) > COURT.HW + 0.1 && Math.abs(a.pos.z) < COURT.NVZ + 0.5) {
      this.shout('ERNE!', 'Volleyed from outside the sideline', col, mph); this.sound.cheer(0.5);
    } else if (b.p.y > 1.55 && b.v.y < -1.5 && res.speed > 11) {
      this.shout('SMASH!', `${mph} mph`, col, mph);
    } else if (res.speed > 20.5) {
      this.shout('ROCKET!', `${mph} mph`, col, mph);
    } else if (b.v.y > 5.2 && res.speed < 15 && R.shots >= 3) {
      this.shout('LOB!', 'Over their head', col, mph);
    } else if (R.shots > 0 && R.shots % 10 === 0) {
      this.shout(`RALLY ${R.shots}!`, 'Keep it going', '#9fe8ff', mph);
    }
    // soft shots are judged where they land (see onBounce)
    this.flair = { soft: res.speed < 5.2, shots: R.shots, by: i, mph };
  }

  shout(text, sub, color, mph = 0) {
    this.hud.shout?.(text, sub, color);
    this.replay?.mark(text, mph);
  }

  /** A hit by the remote player, already mirrored into our frame. */
  remoteHit(state, elapsed) {
    const b = this.ball;
    b.p = { ...state.p }; b.v = { ...state.v }; b.spin = state.spin; b.inNet = false;
    if (this.state === 'serve') { this.state = 'live'; this.ref.drop(); this.hud.call('', '', ''); }
    this.contact(1, { speed: Math.hypot(b.v.x, b.v.y, b.v.z), off: 0.2 });
    // catch up for network delay
    for (let k = 0, n = Math.round(clamp(elapsed, 0, 0.4) * 240); k < n; k++) {
      if (stepBall(b, 1 / 240) === 'bounce') this.onBounce();
    }
    this.trackFor(0);
    if (this.cpu) this.cpu.read(b, this.ref, this.t);
  }

  /**
   * Give player i the ball's predicted flight so their paddle can track it.
   * When the rules say the ball must bounce, only the bounce is tracked, so
   * tracking never drags a paddle into a fault.
   */
  trackFor(i, serve = false) {
    const a = this.players[i];
    if (!a.assist || (this.mode === 'online' && i === 1)) { a.track = null; return; }
    const pr = predict(this.ball, 2.6);
    a.track = { path: pr.path, t0: this.t, serve, bounceFirst: this.ref.mustBounce(), kitchen: COURT.NVZ };
  }

  remoteDrop(state) {
    if (this.state !== 'serve') return;
    this.state = 'live';
    this.ref.drop();
    this.ball.p = { ...state.p }; this.ball.v = { ...state.v };
    this.hud.call('', '', '');
  }

  onBounce() {
    const b = this.ball;
    // after the point the ball keeps settling: only real bounces make a sound
    if (this.state !== 'point' || -b.v.y > 2) this.sound.bounce(clamp(-b.v.y / 8 + 0.3, 0.1, 1));
    if (this.drill) { this.drill.bounce(this, b); return; }
    const rally = this.ref.rally;
    if (!rally || rally.done) return;
    const first = rally.bounces === 0 && rally.shots > 0;
    const r = this.ref.bounce(b.p.x, b.p.z, b.inNet);
    if (first) this.fx.mark(b.p.x, b.p.z, r ? 0xff4444 : 0xffffff);
    if (first && !r && this.flair) this.callBounce(b);
    if (r && this.mode === 'cpu') this.endPoint(r);
  }

  /** Calls that depend on where the ball landed. */
  callBounce(b) {
    const f = this.flair, mine = f.by % 2 === 0, col = mine ? '#dfff2e' : '#ff8a8a';
    this.flair = null;
    if (this.atp) { this.atp = false; this.shout('AROUND THE POST!', `${f.mph} mph`, col, f.mph); return; }
    const inKitchen = Math.abs(b.p.z) < COURT.NVZ - 0.05;
    if (f.soft && inKitchen && f.shots >= 3) {
      this.dinks = (this.dinks || 0) + 1;
      if (f.shots === 3) this.shout('THIRD SHOT DROP!', 'Soft and in the kitchen', col, f.mph);
      else if (this.dinks >= 4) this.shout(`DINK BATTLE x${this.dinks}`, 'Soft hands', '#9fe8ff', f.mph);
      else this.shout('DINK', '', col, f.mph);
      return;
    }
    this.dinks = 0;
    const lineX = Math.abs(Math.abs(b.p.x) - COURT.HW) < 0.05, lineZ = Math.abs(Math.abs(b.p.z) - COURT.HL) < 0.05;
    if (lineX || lineZ) this.shout('ON THE LINE!', 'Inches', '#fff', f.mph);
  }

  // ---------- points ----------
  endPoint(res) {
    if (this.state === 'point' || this.state === 'over') return;
    this.state = 'point';
    this.pointClock = 0;
    this.lastResult = res;
    const mine = res.winner === 0;
    const excite = clamp(res.shots / 12, 0.25, 1.4);
    if (mine) { this.sound.cheer(excite); this.fx.cheer(excite); this.fx.won(); }
    else { if (res.shots > 6) this.sound.cheer(excite * 0.6); else this.sound.groan(); this.fx.cheer(excite * 0.4); }
    this.sound.setTension(0.1);
    const tail = res.secondServer ? 'Second server' : res.sideOut ? 'Side out' : `Point to ${mine ? (this.n === 4 ? 'your team' : 'you') : this.names[1]}`;
    this.hud.banner(res.title, `${res.sub} · ${tail}`, mine);
    this.ref.score = [...res.finalScore];
    this.ref.games = [...res.games];
    this.hud.update(this);
    if (res.gameWon !== null && res.matchWon === null) {
      this.hud.toast(`${res.gameWon === 0 ? 'You take' : `${this.names[1]} takes`} the game ${res.finalScore[0]}–${res.finalScore[1]}`);
    }
    this.ref.score = [...res.score]; this.ref.server = res.server;
  }

  afterPoint() {
    const res = this.lastResult;
    if (this.replayOn && this.mode === 'cpu' && this.replay.worthy(res, this)) {
      this.state = 'replay';
      this.replay.start(res, this, () => { this.hud.replay?.(false); this.replay.clear(); this.advance(); });
      this.hud.replay?.(true, this.replay, res);
      return;
    }
    this.replay.clear();
    this.advance();
  }

  advance() {
    const res = this.lastResult;
    if (res.matchWon !== null) {
      this.state = 'over';
      this.hud.over(res.matchWon === 0, this);
      this.sound.cheer(res.matchWon === 0 ? 1.5 : 0.5);
      this.fx.cheer(1.5);
      return;
    }
    if (this.mode === 'cpu') this.setupServe(this.ref.serveSetup());
    else this.state = 'wait';
  }

  // ---------- loop ----------
  step(dt) {
    if (!['serve', 'live', 'point', 'wait'].includes(this.state)) return;
    this.t += dt;
    for (const c of Object.values(this.cpus)) c.update(this.t);
    if (this.drill) this.drill.update(this, dt);
    const serving = this.state === 'serve';
    for (const [i, a] of this.activePlayers.entries()) {
      if (this.mode === 'online' && i === 1) continue; // pose comes from the network
      if (serving && this.setup.server === i) {
        const sx = this.setup.serveX;
        const lo = sx > 0 ? 0.05 : -COURT.HW + 0.1, hi = sx > 0 ? COURT.HW - 0.1 : -0.05;
        a.step(dt, this.t, SIDE[i % 2] * (COURT.HL + 0.35), [lo, hi]);
      } else a.step(dt, this.t);
    }
    if (serving) {
      this.holdBall();
      if (this.cpus[this.setup.server] && (this.serveClock += dt) > this.cpuServeAt) this.drop(this.setup.server);
      return;
    }
    if (this.state === 'wait') return;
    if (this.drill && !this.drill.ballOn) return;
    const prev = { ...this.ball.p };
    const ev = stepBall(this.ball, dt);
    if (this.state === 'live' && prev.z * this.ball.p.z < 0 && Math.abs(this.ball.p.x) > COURT.POST_X - 0.05 && this.ball.p.y < 1.4) this.atp = true;
    if (this.replayOn && this.mode === 'cpu' && (this.state === 'live' || this.state === 'point')) this.replay.record(dt, this);
    if (this.state === 'live') {
      const local = this.mode === 'online' ? [0] : this.activePlayers.map((_, k) => k);
      for (const i of local) {
        const a = this.players[i];
        if (a.paddle.cool > 0) continue;
        const res = paddleContact(this.ball, prev, a.paddle, a.padPrev);
        if (res) { this.contact(i, res); break; }
      }
    }
    if (ev === 'net' || ev === 'cord') { this.sound.net(); if (this.state === 'live' && !this.drill) this.trackFor(this.ref.rally.last === 0 ? 1 : 0); }
    if (ev === 'cord' && this.ref.rally.last === 0) this.reactTo(1);
    if (ev === 'bounce') this.onBounce();
    if (this.state === 'point') {
      this.pointClock += dt;
      if (this.pointClock > 2.2) this.afterPoint();
    }
  }
}
