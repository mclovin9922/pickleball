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
const RANKED = { points: 7, games: 3 };   // matchmaking: games to 7, best of three
const FRIENDLY = { points: 7, games: 3 }; // private rooms: same format, no rating change

const now = () => performance.now();
const rooms = new Map();

// ---------- players and ratings ----------
// With SUPABASE_SERVICE_ROLE_KEY set, players prove who they are with their Supabase
// session token and ratings live in pb_players (only this server may write them).
// Without it (local testing) ratings are kept in memory by name.
const SUPA = process.env.SUPABASE_URL || 'https://yadkdkhfbwabkqapoapk.supabase.co';
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const season = () => new Date().toISOString().slice(0, 7); // monthly seasons: 2026-12
const memory = new Map();

async function supa(path, { method = 'GET', body, token } = {}) {
  const r = await fetch(SUPA + path, {
    method,
    headers: { apikey: SERVICE, authorization: `Bearer ${token || SERVICE}`, 'content-type': 'application/json', prefer: 'return=representation' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`supabase ${r.status}: ${t.slice(0, 120)}`);
  return t ? JSON.parse(t) : null;
}

/** Who is this? { id, name, rating, wins, losses, best, ranked } or an error message. */
async function identify(m) {
  if (SERVICE && m.token) {
    try {
      const u = await supa('/auth/v1/user', { token: m.token });
      const [row] = await supa(`/rest/v1/pb_players?id=eq.${u.id}&select=id,name,rating,ranked_wins,ranked_losses,season,best_rating`);
      if (!row) return { error: 'Pick a player name on the home screen first.' };
      const P = { id: row.id, name: row.name, rating: row.rating, wins: row.ranked_wins, losses: row.ranked_losses, best: row.best_rating, ranked: true };
      if (row.season !== season()) {
        // new season: halfway back to 1200, and a clean record
        P.rating = Math.round(1200 + (P.rating - 1200) / 2); P.wins = 0; P.losses = 0; P.best = P.rating;
        await store(P);
      }
      return P;
    } catch (e) { console.warn('identify', e.message); return { error: 'Could not check your account. Try again.' }; }
  }
  const name = String(m.name || 'Player').replace(/[^\w .-]/g, '').slice(0, 16) || 'Player';
  if (SERVICE) return { id: null, name, rating: 1200, wins: 0, losses: 0, best: 1200, ranked: false }; // guest: unranked
  if (!memory.has(name)) memory.set(name, { id: null, name, rating: 1200, wins: 0, losses: 0, best: 1200, ranked: true });
  return memory.get(name);
}

async function store(P) {
  if (!SERVICE || !P.id) return;
  try {
    await supa(`/rest/v1/pb_players?id=eq.${P.id}`, { method: 'PATCH', body: { rating: P.rating, ranked_wins: P.wins, ranked_losses: P.losses, best_rating: P.best, season: season() } });
  } catch (e) { console.warn('store', e.message); }
}

/** Elo, with bigger steps for a player's first ten games of the season. */
function rate(A, B, aWon) {
  const ea = 1 / (1 + 10 ** ((B.rating - A.rating) / 400));
  const k = (P) => (P.wins + P.losses < 10 ? 48 : 24);
  const sa = aWon ? 1 : 0;
  const da = Math.round(k(A) * (sa - ea)), db = Math.round(k(B) * ((1 - sa) - (1 - ea)));
  A.rating += da; B.rating += db;
  if (aWon) { A.wins++; B.losses++; } else { B.wins++; A.losses++; }
  A.best = Math.max(A.best, A.rating); B.best = Math.max(B.best, B.rating);
  return [da, db];
}

// ---------- matchmaking ----------
// A rating window that widens the longer you wait; after 30 s the client may offer a CPU game.
const queue = [];
const WINDOW0 = 100, WIDEN = 25, CPU_OFFER = 30;
setInterval(() => {
  const t = now();
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].p.ws.readyState !== 1 || queue[i].p.match) queue.splice(i, 1);
  const win = (q) => WINDOW0 + WIDEN * ((t - q.since) / 1000);
  for (let i = 0; i < queue.length; i++) {
    for (let j = i + 1; j < queue.length; j++) {
      const a = queue[i], b = queue[j];
      const blocked = (x, y) => y.p.who.id && x.blocks.has(y.p.who.id);
      if (blocked(a, b) || blocked(b, a)) continue; // either blocked the other: never pair them
      if (Math.abs(a.p.who.rating - b.p.who.rating) <= Math.max(win(a), win(b))) {
        queue.splice(j, 1); queue.splice(i, 1);
        new Match(a.p, b.p, null, RANKED);
        i = -1; break;
      }
    }
  }
  for (const q of queue) {
    const waited = (t - q.since) / 1000;
    send(q.p.ws, { t: 'queued', waited: Math.round(waited), range: Math.round(win(q)), players: queue.length, cpu: waited >= CPU_OFFER });
  }
}, 1000);

function send(ws, m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }

class Match {
  constructor(a, b, code = null, settings = FRIENDLY) {
    this.code = code;
    this.settings = settings;
    this.ranked = settings === RANKED && a.who.ranked && b.who.ranked;
    this.players = [a, b];
    a.match = this; b.match = this; a.idx = 0; b.idx = 1;
    this.ref = new Referee(settings);
    this.ball = makeBall();
    this.simT = 0; // ms, server clock of the ball simulation
    this.hist = [];
    this.pending = [];
    this.state = 'idle';
    this.ref.start(Math.random() < 0.5 ? 0 : 1);
    this.players.forEach((p, i) => {
      const o = this.players[1 - i];
      send(p.ws, { t: 'start', you: i, opp: { id: o.who.id, name: o.who.name, rating: o.who.rating }, settings: this.settings, ranked: this.ranked });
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
    const [A, B] = this.players.map((p) => p.who);
    let deltas = [0, 0];
    if (this.ranked) { deltas = rate(A, B, winner === 0); store(A); store(B); }
    this.broadcast({ t: 'end', winner, reason, ranked: this.ranked, ratings: [A.rating, B.rating], deltas });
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
  // health check for the host, plus a little public status
  res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
    .end(JSON.stringify({ ok: true, queue: queue.length, online: [...wss.clients].length, season: season(), accounts: !!SERVICE }));
});
const wss = new WebSocketServer({ server: http });

wss.on('connection', (ws) => {
  const p = { ws, who: null, match: null, idx: 0 };
  const inQueue = () => queue.some((q) => q.p === p);
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    switch (m.t) {
      case 'ping': send(ws, { t: 'pong', c: m.c, s: now() }); break;
      case 'hello':
        identify(m).then((who) => {
          if (who.error) { send(ws, { t: 'error', msg: who.error }); return; }
          p.who = who;
          send(ws, { t: 'welcome', name: who.name, rating: who.rating, wins: who.wins, losses: who.losses, best: who.best, ranked: who.ranked, season: season() });
        });
        break;
      case 'quick':
        if (!p.who || p.match || inQueue()) break;
        queue.push({ p, since: now(), blocks: new Set((Array.isArray(m.blocks) ? m.blocks : []).slice(0, 200).map(String)) });
        send(ws, { t: 'queued', waited: 0, range: WINDOW0, players: queue.length, cpu: false });
        break;
      case 'leave': {
        const i = queue.findIndex((q) => q.p === p);
        if (i >= 0) queue.splice(i, 1);
        break;
      }
      case 'create': {
        if (!p.who || p.match) break;
        const c = code();
        rooms.set(c, { host: p });
        p.room = c;
        send(ws, { t: 'room', code: c });
        break;
      }
      case 'join': {
        const r = rooms.get(m.code);
        if (!r || r.host === p || !p.who) { send(ws, { t: 'error', msg: 'No room with that code' }); break; }
        rooms.delete(m.code);
        new Match(r.host, p, null, FRIENDLY);
        break;
      }
      case 'top':
        if (SERVICE) {
          supa(`/rest/v1/pb_players?flagged=eq.false&season=eq.${season()}&or=(ranked_wins.gt.0,ranked_losses.gt.0)&select=name,rating,ranked_wins,ranked_losses&order=rating.desc&limit=10`)
            .then((rows) => send(ws, { t: 'top', list: rows.map((r) => ({ name: r.name, rating: r.rating, wins: r.ranked_wins, losses: r.ranked_losses })) }))
            .catch(() => send(ws, { t: 'top', list: [] }));
        } else {
          send(ws, { t: 'top', list: [...memory.values()].filter((r) => r.wins + r.losses).sort((a, b) => b.rating - a.rating).slice(0, 10) });
        }
        break;
      case 'drop': p.match?.drop(p, m); break;
      case 'hit': p.match?.hit(p, m); break;
      case 'pose': p.match?.pose(p, m); break;
      default: break;
    }
  });
  ws.on('close', () => {
    const i = queue.findIndex((q) => q.p === p);
    if (i >= 0) queue.splice(i, 1);
    if (p.room) rooms.delete(p.room);
    p.match?.leave(p);
  });
});

http.listen(PORT, () => console.log(`Match server on ws://localhost:${PORT}`));
export { Match };
