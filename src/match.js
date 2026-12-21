// The referee for an online match, run on the host player's phone (online play goes
// over Supabase Realtime, with no match server). Same rules as server/match-server.js:
// clients own their paddle contacts ("favour the hitter"), a reported hit is checked
// against the host's record of where the ball was, and bounces are judged only after
// a short grace window so a late-arriving legal hit can still overturn them.
import { makeBall, stepBall } from './physics.js';
import { Referee } from './referee.js';
import { COURT } from './constants.js';

const DT = 1 / 240;
const GRACE = 0.16;       // seconds a bounce waits before it is final
const MAX_DRIFT = 0.8;    // metres a reported hit may differ from the host's ball
const SERVE_CLOCK = 15;   // seconds to serve before a fault
export const RANKED = { points: 7, games: 3 };   // matchmaking: games to 7, best of three
export const FRIENDLY = { points: 7, games: 3 }; // private rooms: same format, no rating change

const now = () => performance.now();

/**
 * players: two { send(msg), who: { id, name, rating, ranked } }. Player 0 is near in the
 * canonical frame. The host's clock (performance.now) is the match clock.
 */
export class HostMatch {
  constructor(players, { settings = FRIENDLY, matchId } = {}) {
    this.settings = settings;
    this.matchId = matchId;
    this.ranked = settings === RANKED && players.every((p) => p.who.ranked && p.who.id);
    this.players = players;
    players.forEach((p, i) => { p.idx = i; });
    this.ref = new Referee(settings);
    this.ball = makeBall();
    this.simT = 0;
    this.hist = [];
    this.pending = [];
    this.state = 'idle';
    this.ref.start(Math.random() < 0.5 ? 0 : 1);
    players.forEach((p, i) => {
      const o = players[1 - i];
      p.send({ t: 'start', you: i, opp: { id: o.who.id, name: o.who.name, rating: o.who.rating }, settings, ranked: this.ranked, matchId });
    });
    this.timer = setInterval(() => this.tick(), 1000 / 120);
    this.serveTimer = setTimeout(() => this.serve(), 1200);
  }

  broadcast(m) { this.players.forEach((p) => p.send(m)); }

  /** A message from player i. */
  from(i, m) {
    const p = this.players[i];
    if (!p) return;
    if (m.t === 'drop') this.drop(p, m);
    else if (m.t === 'hit') this.hit(p, m);
    else if (m.t === 'pose') this.players[1 - i].send(m);
    else if (m.t === 'leave') this.leave(p);
  }

  serve() {
    if (this.state === 'ended') return;
    const setup = this.ref.serveSetup();
    this.state = 'serve';
    this.serveAt = now();
    this.hist = []; this.pending = [];
    this.broadcast({ t: 'serve', setup: { ...setup, score: this.ref.score, games: this.ref.games } });
  }

  simTo(to) {
    while (this.simT + DT * 1000 <= to) {
      const ev = stepBall(this.ball, DT);
      this.simT += DT * 1000;
      if (ev === 'bounce') this.pending.push({ at: this.simT, x: this.ball.p.x, z: this.ball.p.z, inNet: this.ball.inNet });
      this.hist.push({ at: this.simT, p: { ...this.ball.p } });
    }
    const cutoff = this.simT - 1500;
    while (this.hist.length && this.hist[0].at < cutoff) this.hist.shift();
  }

  tick() {
    const t = now();
    if (this.state === 'serve' && t - this.serveAt > SERVE_CLOCK * 1000) {
      this.ref.drop();
      return this.point(this.ref.point(1 - this.ref.server, 'FAULT', 'Serve clock expired'));
    }
    if (this.state !== 'live') return;
    this.simTo(t);
    while (this.pending.length && t - this.pending[0].at > GRACE * 1000) {
      const b = this.pending.shift();
      const r = this.ref.bounce(b.x, b.z, b.inNet);
      if (r) return this.point(r);
    }
  }

  drop(p, m) {
    if (this.state !== 'serve' || p.idx !== this.ref.server) return;
    this.ref.drop();
    this.state = 'live';
    this.setBall(m.ball, Math.min(m.st, now()));
    this.players[1 - p.idx].send({ t: 'drop', st: m.st, ball: m.ball });
  }

  setBall(b, at) {
    this.ball = makeBall();
    this.ball.p = { ...b.p }; this.ball.v = { ...b.v }; this.ball.spin = b.spin || 0;
    this.simT = at;
    this.hist = [{ at, p: { ...b.p } }];
    this.simTo(now());
  }

  hit(p, m) {
    if (this.state !== 'live') return;
    const st = Math.min(m.st, now());
    let near = null;
    for (const h of this.hist) if (!near || Math.abs(h.at - st) < Math.abs(near.at - st)) near = h;
    const drift = near ? Math.hypot(near.p.x - m.ball.p.x, near.p.y - m.ball.p.y, near.p.z - m.ball.p.z) : 0;
    const side = Math.sign(m.ball.p.z) || 1;
    const ownSide = side === (p.idx === 0 ? 1 : -1) || Math.abs(m.ball.p.z) < 0.3;
    if (drift > MAX_DRIFT || !ownSide || Math.abs(m.pos.z) > COURT.HL + 4) {
      this.broadcast({ t: 'ball', st: this.simT, ball: { p: this.ball.p, v: this.ball.v, spin: this.ball.spin } });
      return;
    }
    this.pending = this.pending.filter((b) => b.at < st);
    for (const b of this.pending.splice(0)) {
      const r = this.ref.bounce(b.x, b.z, b.inNet);
      if (r) return this.point(r);
    }
    const r = this.ref.hit(p.idx, m.pos, m.ball.p.y);
    if (r) return this.point(r);
    this.setBall(m.ball, st);
    this.players[1 - p.idx].send({ t: 'hit', st, ball: m.ball });
  }

  point(res) {
    this.state = 'point';
    this.broadcast({ t: 'point', res });
    if (res.matchWon !== null) this.serveTimer = setTimeout(() => this.finish(res.matchWon, 'match'), 2400);
    else this.serveTimer = setTimeout(() => this.serve(), 2600);
  }

  finish(winner, reason) {
    if (this.state === 'ended') return;
    this.state = 'ended';
    clearInterval(this.timer); clearTimeout(this.serveTimer);
    this.broadcast({ t: 'end', winner, reason, ranked: this.ranked, matchId: this.matchId });
  }

  leave(p) { if (this.state !== 'ended') this.finish(1 - p.idx, 'forfeit'); }
  stop() { this.state = 'ended'; clearInterval(this.timer); clearTimeout(this.serveTimer); }
}
