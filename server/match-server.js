// Authoritative match server for online play.
//   node server/match-server.js        (PORT defaults to 8787)
//
// Clients own their own paddle contacts ("favour the hitter"): a hit message
// carries the ball state just after contact and the server time it happened.
// The server checks it against its own record of where the ball was at that
// moment, rewinds, applies it and re-simulates. Bounces are only judged after
// a short grace window so a late-arriving legal hit can still overturn them.
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import { makeBall, stepBall, cloneBall } from '../src/physics.js';
import { Referee } from '../src/referee.js';
import { COURT } from '../src/constants.js';

const PORT = Number(process.env.PORT) || 8787;
const DT = 1 / 240;
const GRACE = 0.16;       // seconds a bounce waits before it is final
const MAX_DRIFT = 0.8;    // metres a reported hit may differ from the server's ball
const SERVE_CLOCK = 15;   // seconds to serve before a fault
const SETTINGS = { points: 11, games: 1 };

const now = () => performance.now();
const ratings = new Map(); // name -> { rating, wins, losses }
const rec = (name) => { if (!ratings.has(name)) ratings.set(name, { rating: 1200, wins: 0, losses: 0 }); return ratings.get(name); };
const rooms = new Map();
let queue = null;

function send(ws, m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }

class Match {
  constructor(a, b, code = null) {
    this.code = code;
    this.players = [a, b];
    a.match = this; b.match = this; a.idx = 0; b.idx = 1;
    this.ref = new Referee(SETTINGS);
    this.ball = makeBall();
    this.simT = 0; // ms, server clock of the ball simulation
    this.hist = [];
    this.pending = [];
    this.state = 'idle';
    this.ref.start(Math.random() < 0.5 ? 0 : 1);
    this.players.forEach((p, i) => {
      const o = this.players[1 - i];
      send(p.ws, { t: 'start', you: i, opp: { name: o.name, rating: rec(o.name).rating }, settings: SETTINGS });
    });
    this.timer = setInterval(() => this.tick(), 1000 / 120);
    setTimeout(() => this.serve(), 1200);
  }

  broadcast(m) { this.players.forEach((p) => send(p.ws, m)); }

  serve() {
    if (this.state === 'ended') return;
    const setup = this.ref.serveSetup();
    this.setup = setup;
    this.state = 'serve';
    this.serveAt = now();
    this.hist = []; this.pending = [];
    this.broadcast({ t: 'serve', setup: { ...setup, score: this.ref.score, games: this.ref.games } });
  }

  /** Simulate the ball up to server time `to`, recording bounces as pending. */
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
    // judge bounces once they are old enough that no in-flight hit can precede them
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
    send(this.players[1 - p.idx].ws, { t: 'drop', st: m.st, ball: m.ball });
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
    // where was the ball when they say they hit it?
    let near = null;
    for (const h of this.hist) if (!near || Math.abs(h.at - st) < Math.abs(near.at - st)) near = h;
    const drift = near ? Math.hypot(near.p.x - m.ball.p.x, near.p.y - m.ball.p.y, near.p.z - m.ball.p.z) : 0;
    const side = Math.sign(m.ball.p.z) || 1;
    const ownSide = side === (p.idx === 0 ? 1 : -1) || Math.abs(m.ball.p.z) < 0.3;
    if (drift > MAX_DRIFT || !ownSide || Math.abs(m.pos.z) > COURT.HL + 4) {
      // reject: put both clients back on the server's ball
      this.broadcast({ t: 'ball', st: this.simT, ball: { p: this.ball.p, v: this.ball.v, spin: this.ball.spin } });
      return;
    }
    // bounces after the hit never happened
    this.pending = this.pending.filter((b) => b.at < st);
    for (const b of this.pending.splice(0)) {
      const r = this.ref.bounce(b.x, b.z, b.inNet);
      if (r) return this.point(r);
    }
    const r = this.ref.hit(p.idx, m.pos, m.ball.p.y);
    if (r) return this.point(r);
    this.setBall(m.ball, st);
    send(this.players[1 - p.idx].ws, { t: 'hit', st, ball: m.ball });
  }

  pose(p, m) { send(this.players[1 - p.idx].ws, m); }

  point(res) {
    this.state = 'point';
    this.broadcast({ t: 'point', res });
    if (res.matchWon !== null) setTimeout(() => this.finish(res.matchWon, 'match'), 2400);
    else setTimeout(() => this.serve(), 2600);
  }

  finish(winner, reason) {
    if (this.state === 'ended') return;
    this.state = 'ended';
    clearInterval(this.timer);
    const [A, B] = this.players.map((p) => rec(p.name));
    const ea = 1 / (1 + 10 ** ((B.rating - A.rating) / 400));
    const K = 32, sa = winner === 0 ? 1 : 0;
    const da = Math.round(K * (sa - ea));
    A.rating += da; B.rating -= da;
    (winner === 0 ? A : B).wins++; (winner === 0 ? B : A).losses++;
    this.broadcast({ t: 'end', winner, reason, ratings: [A.rating, B.rating], deltas: [da, -da] });
    this.players.forEach((p) => { p.match = null; });
    if (this.code) rooms.delete(this.code);
  }

  leave(p) {
    if (this.state !== 'ended') this.finish(1 - p.idx, 'forfeit');
  }
}

function code() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c;
  do c = Array.from({ length: 4 }, () => A[(Math.random() * A.length) | 0]).join(''); while (rooms.has(c));
  return c;
}

const http = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' }).end('Pickleball Showdown match server\n');
});
const wss = new WebSocketServer({ server: http });

wss.on('connection', (ws) => {
  const p = { ws, name: null, match: null, idx: 0 };
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    switch (m.t) {
      case 'ping': send(ws, { t: 'pong', c: m.c, s: now() }); break;
      case 'hello': {
        p.name = String(m.name || 'Player').replace(/[^\w .-]/g, '').slice(0, 16) || 'Player';
        send(ws, { t: 'welcome', name: p.name, rating: rec(p.name).rating });
        break;
      }
      case 'quick':
        if (!p.name || p.match) break;
        if (queue && queue !== p && queue.ws.readyState === 1) { const q = queue; queue = null; new Match(q, p); }
        else { queue = p; send(ws, { t: 'queued' }); }
        break;
      case 'create': {
        if (!p.name || p.match) break;
        const c = code();
        rooms.set(c, { host: p });
        p.room = c;
        send(ws, { t: 'room', code: c });
        break;
      }
      case 'join': {
        const r = rooms.get(m.code);
        if (!r || r.host === p || !p.name) { send(ws, { t: 'error', msg: 'No room with that code' }); break; }
        rooms.delete(m.code);
        new Match(r.host, p, null);
        break;
      }
      case 'top': {
        const list = [...ratings.entries()].sort((a, b) => b[1].rating - a[1].rating).slice(0, 10)
          .map(([name, r]) => ({ name, ...r }));
        send(ws, { t: 'top', list });
        break;
      }
      case 'drop': p.match?.drop(p, m); break;
      case 'hit': p.match?.hit(p, m); break;
      case 'pose': p.match?.pose(p, m); break;
      default: break;
    }
  });
  ws.on('close', () => {
    if (queue === p) queue = null;
    if (p.room) rooms.delete(p.room);
    p.match?.leave(p);
  });
});

http.listen(PORT, () => console.log(`Match server on ws://localhost:${PORT}`));
export { Match };
