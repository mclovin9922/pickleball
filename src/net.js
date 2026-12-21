// The hosted match server. Empty until one is deployed (see docs/MULTIPLAYER.md);
// a ?server=wss://… link or the custom server field can still point at another one.
export const MATCH_SERVER = '';

/** Ranked tier for a rating. */
export function tier(r) {
  if (r >= 1500) return { name: 'Pro', icon: '💎', color: '#7fe3ff' };
  if (r >= 1350) return { name: 'Gold', icon: '🥇', color: '#f2c14e' };
  if (r >= 1200) return { name: 'Silver', icon: '🥈', color: '#cfd6e0' };
  return { name: 'Bronze', icon: '🥉', color: '#d08a52' };
}

// Online play client. Everyone sees themselves on the near side: the server
// works in a canonical frame where player 0 is near, so player 1 mirrors
// (x, z) -> (-x, -z) on everything it sends and receives.

const mirrorV = (v, m) => (m ? { x: -v.x, y: v.y, z: -v.z } : { ...v });
const arr = (a, m) => (m ? [-a[0], a[1], -a[2]] : a);

export class Net {
  constructor(handlers) {
    this.h = handlers;
    this.ws = null;
    this.id = 0;
    this.offset = 0;
    this.rtt = 0.1;
    this.poses = [];
    this.lastPose = 0;
  }

  get mirror() { return this.id === 1; }
  now() { return performance.now() + this.offset; }
  /** canonical player index <-> local index (local 0 is always me) */
  local(c) { return c === this.id ? 0 : 1; }

  connect(url, name, token) {
    return new Promise((resolve, reject) => {
      let ws;
      try { ws = new WebSocket(url); } catch (e) { reject(e); return; }
      this.ws = ws;
      ws.onopen = () => { this.send({ t: 'hello', name, token }); this.ping(); this.pinger = setInterval(() => this.ping(), 2000); resolve(); };
      ws.onerror = () => reject(new Error('Could not reach the match server'));
      ws.onclose = () => { clearInterval(this.pinger); this.h.closed?.(); };
      ws.onmessage = (e) => this.recv(JSON.parse(e.data));
    });
  }

  close() { this.ws?.close(); this.ws = null; }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  ping() { this.send({ t: 'ping', c: performance.now() }); }

  quick(blocks = []) { this.send({ t: 'quick', blocks }); }
  leaveQueue() { this.send({ t: 'leave' }); }
  create() { this.send({ t: 'create' }); }
  join(code) { this.send({ t: 'join', code: code.toUpperCase() }); }
  leaderboard() { this.send({ t: 'top' }); }

  ballOut(b) {
    const m = this.mirror;
    return { p: mirrorV(b.p, m), v: mirrorV(b.v, m), spin: b.spin };
  }
  ballIn(b) {
    const m = this.mirror;
    return { p: mirrorV(b.p, m), v: mirrorV(b.v, m), spin: b.spin };
  }

  sendHit(ball, a) {
    const m = this.mirror;
    this.send({ t: 'hit', st: this.now(), ball: this.ballOut(ball), pos: mirrorV({ x: a.pos.x, y: 0, z: a.pos.z }, m) });
  }
  sendDrop(ball) { this.send({ t: 'drop', st: this.now(), ball: this.ballOut(ball) }); }

  /** ~30 Hz body + paddle state for the opponent's screen. */
  sendPose(a, t) {
    if (t - this.lastPose < 1 / 30) return;
    this.lastPose = t;
    const s = a.snapshot(), m = this.mirror;
    if (m) { s.x = -s.x; s.z = -s.z; s.vx = -s.vx; s.vz = -s.vz; s.p = arr(s.p, m); s.v = arr(s.v, m); s.n = arr(s.n, m); }
    s.t = 'pose'; s.st = this.now();
    this.send(s);
  }

  /** Render the opponent ~100 ms in the past, interpolating between poses. */
  applyRemote(a) {
    const target = this.now() - 100;
    const P = this.poses;
    while (P.length > 2 && P[1].st <= target) P.shift();
    if (!P.length) return;
    let s = P[0];
    if (P.length > 1 && target > P[0].st) {
      const b = P[1], k = Math.min(1, (target - s.st) / Math.max(1, b.st - s.st));
      const L = (x, y) => x + (y - x) * k;
      const LA = (x, y) => [L(x[0], y[0]), L(x[1], y[1]), L(x[2], y[2])];
      s = { x: L(s.x, b.x), z: L(s.z, b.z), vx: b.vx, vz: b.vz, p: LA(s.p, b.p), v: b.v, n: LA(s.n, b.n) };
    }
    const prevVel = { ...a.vel };
    a.pos.x = s.x; a.pos.z = s.z; a.vel.x = s.vx; a.vel.z = s.vz;
    a.acc.x = (a.vel.x - prevVel.x) * 30; a.acc.z = (a.vel.z - prevVel.z) * 30;
    a.paddle.p = { x: s.p[0], y: s.p[1], z: s.p[2] };
    a.paddle.v = { x: s.v[0], y: s.v[1], z: s.v[2] };
    const nl = Math.hypot(...s.n) || 1;
    a.paddle.n = { x: s.n[0] / nl, y: s.n[1] / nl, z: s.n[2] / nl };
  }

  recv(m) {
    const h = this.h, mir = this.mirror;
    switch (m.t) {
      case 'pong': {
        const now = performance.now();
        const rtt = now - m.c;
        this.rtt = rtt / 1000;
        const off = m.s + rtt / 2 - now;
        this.offset = this.offset ? this.offset * 0.8 + off * 0.2 : off;
        break;
      }
      case 'welcome': this.me = m; h.welcome?.(m); break;
      case 'queued': h.queued?.(m); break;
      case 'room': h.status?.(`Room code ${m.code}. Share it with your opponent.`, m); break;
      case 'error': h.status?.(m.msg, m); break;
      case 'top': h.top?.(m.list); break;
      case 'start':
        this.id = m.you;
        this.poses = [];
        this.oppId = m.opp.id || null;
        h.start?.({ oppId: this.oppId, oppName: m.opp.name, oppRating: m.opp.rating, settings: m.settings, ranked: m.ranked });
        break;
      case 'serve': {
        const s = m.setup;
        const pos = [s.pos[this.id], s.pos[1 - this.id]].map((p) => (mir ? { x: -p.x, z: -p.z } : p));
        h.serve?.({ server: this.local(s.server), serveX: mir ? -s.serveX : s.serveX, pos, call: s.call, score: [s.score[this.id], s.score[1 - this.id]], games: [s.games[this.id], s.games[1 - this.id]] });
        break;
      }
      case 'drop': h.drop?.(this.ballIn(m.ball)); break;
      case 'hit': h.hit?.(this.ballIn(m.ball), (this.now() - m.st) / 1000); break;
      case 'ball': h.ball?.(this.ballIn(m.ball), (this.now() - m.st) / 1000); break;
      case 'pose': {
        if (mir) { m.x = -m.x; m.z = -m.z; m.vx = -m.vx; m.vz = -m.vz; m.p = arr(m.p, 1); m.v = arr(m.v, 1); m.n = arr(m.n, 1); }
        this.poses.push(m);
        if (this.poses.length > 30) this.poses.shift();
        break;
      }
      case 'point': {
        const r = m.res, L = (c) => (c === null ? null : this.local(c));
        const sw = (a) => [a[this.id], a[1 - this.id]];
        h.point?.({ ...r, winner: L(r.winner), gameWon: L(r.gameWon), matchWon: L(r.matchWon), server: L(r.server), finalScore: sw(r.finalScore), score: sw(r.score), games: sw(r.games) });
        break;
      }
      case 'end': h.end?.({ won: m.winner === this.id, reason: m.reason, ranked: m.ranked, rating: m.ratings[this.id], delta: m.deltas[this.id] }); break;
      default: break;
    }
  }
}
