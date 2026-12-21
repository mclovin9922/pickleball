// Online play runs over Supabase Realtime: no match server. Players meet in a lobby
// channel; once paired, one player's phone hosts the referee (src/match.js) and the two
// talk over a private match channel. Ranked results count only when both players report
// the same winner (pb_report_result in the database).
import { Realtime } from './realtime.js';
import { HostMatch, RANKED, FRIENDLY } from './match.js';
import { SUPA, KEY, cloud } from './cloud.js';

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

const WINDOW0 = 100, WIDEN = 25, CPU_OFFER = 30; // rating window that widens as you wait
const rid = () => Math.random().toString(36).slice(2, 10);
const ROOM_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export class Net {
  constructor(handlers) {
    this.h = handlers;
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

  /** who: { id, name, rating, wins, losses, ranked } */
  async connect(who) {
    this.who = who;
    this.key = who.id || `guest-${rid()}`;
    this.rt = new Realtime(SUPA, KEY);
    this.rt.onclose = () => { this.stopAll(); this.h.closed?.(); };
    await this.rt.connect();
    this.recv({ t: 'welcome', ...who });
  }

  close() {
    // quitting a ranked match mid-way counts as a loss (your opponent reports the win)
    if (this.started && this.ended !== this.matchId) {
      if (this.ranked && this.oppId) cloud.reportResult(this.matchId, this.oppId, false);
      this.ended = this.matchId;
    }
    this.h = {};
    if (this.match) this.match.leave(this.match.players[0]);
    else if (this.room && this.started) this.room.send('g', { from: this.key, m: { t: 'leave' } });
    this.stopAll();
    const rt = this.rt; this.rt = null;
    setTimeout(() => rt?.close(), 150); // let the goodbye go out
  }

  stopAll() {
    this.leaveQueue();
    clearInterval(this.pinger); clearInterval(this.helloT); clearTimeout(this.waitT);
    this.match?.stop(); this.match = null;
    this.room?.leave(); this.room = null; this.started = false; this.host = false;
  }

  /** Send to the match: straight into the referee when hosting, else over the channel. */
  send(m) {
    if (this.host && this.match) this.match.from(0, m);
    else if (this.room && !this.host) this.room.send('g', { from: this.key, m });
  }

  // ---------- matchmaking: a lobby channel with everyone who is searching ----------
  quick(blocks = []) {
    if (!this.rt || this.lobby || this.room) return;
    this.blocks = new Set(blocks);
    this.since = Date.now();
    this.pending = null;
    const L = this.lobby = this.rt.channel('pb-lobby', this.key);
    L.on('presence', () => {});
    L.on('invite', (x) => this.onInvite(x));
    L.on('answer', (x) => this.onAnswer(x));
    L.track({ name: this.who.name, rating: this.who.rating, since: this.since, ranked: !!this.who.ranked, blocks: [...this.blocks].slice(0, 50) });
    this.queueT = setInterval(() => this.queueTick(), 1000);
    this.queueTick();
  }

  leaveQueue() {
    clearInterval(this.queueT); this.queueT = null;
    if (this.lobby) { this.lobby.untrack(); this.lobby.leave(); this.lobby = null; }
    this.pending = null;
  }

  window(since) { return WINDOW0 + WIDEN * Math.max(0, (Date.now() - since) / 1000); }

  queueTick() {
    if (!this.lobby) return;
    const waited = (Date.now() - this.since) / 1000;
    const others = this.lobby.people().filter((p) => p.key !== this.key);
    this.recv({ t: 'queued', waited: Math.round(waited), range: Math.round(this.window(this.since)), players: others.length + 1, cpu: waited >= CPU_OFFER });
    if (this.pending && Date.now() - this.pending.at > 3000) this.pending = null; // no answer: try again
    if (this.pending) return;
    // the closest rating within both players' windows; the player with the smaller key invites
    const ok = (o) => !this.blocks.has(o.key) && !(o.blocks || []).includes(this.key)
      && Math.abs(o.rating - this.who.rating) <= Math.max(this.window(this.since), this.window(o.since || Date.now()));
    const pick = others.filter(ok).sort((a, b) => Math.abs(a.rating - this.who.rating) - Math.abs(b.rating - this.who.rating) || a.since - b.since)[0];
    if (!pick || pick.key < this.key) return; // they'll invite us
    this.pending = { to: pick.key, room: `pb-m-${this.key.slice(0, 18)}-${Date.now().toString(36)}`, at: Date.now() };
    this.lobby.send('invite', { from: this.key, to: pick.key, room: this.pending.room });
  }

  onInvite(x) {
    if (x.to !== this.key || !this.lobby) return;
    const yes = !this.pending && !this.room && !this.blocks.has(x.from);
    this.lobby.send('answer', { from: this.key, to: x.from, room: x.room, yes });
    if (yes) { this.leaveQueue(); this.joinAsGuest(x.room, RANKED); }
  }

  onAnswer(x) {
    if (x.to !== this.key || !this.pending || x.room !== this.pending.room) return;
    if (!x.yes) { this.pending = null; return; }
    const room = this.pending.room;
    this.leaveQueue();
    this.hostRoom(room, RANKED, true);
  }

  // ---------- private rooms with a code ----------
  create() {
    if (!this.rt || this.room) return;
    const code = Array.from({ length: 4 }, () => ROOM_CODE[(Math.random() * ROOM_CODE.length) | 0]).join('');
    this.hostRoom(`pb-room-${code}`, FRIENDLY, false);
    this.recv({ t: 'room', code });
  }
  join(code) {
    if (!this.rt || this.room) return;
    this.joinAsGuest(`pb-room-${code.toUpperCase()}`, FRIENDLY, true);
  }

  /** Host: wait for the guest's hello, then run the referee here. */
  hostRoom(name, settings, fromQueue) {
    this.host = true;
    const R = this.room = this.rt.channel(name, this.key);
    R.track({ host: true });
    const remote = { who: null, send: (m) => R.send('h', { to: remote.key, m }) };
    const local = { who: this.who, send: (m) => { const c = JSON.parse(JSON.stringify(m)); queueMicrotask(() => this.recv(c)); } };
    R.on('g', (x) => {
      if (remote.key && x.from !== remote.key) return; // someone else in the room: ignore
      const m = x.m;
      if (m.t === 'ping') { R.send('h', { to: x.from, m: { t: 'pong', c: m.c, s: performance.now() } }); return; }
      if (m.t === 'hello') {
        if (this.match) return;
        clearTimeout(this.waitT);
        remote.key = x.from; remote.who = m.who;
        this.started = true;
        this.match = new HostMatch([local, remote], { settings, matchId: `${name}-${Date.now().toString(36)}`.slice(0, 64) });
        return;
      }
      this.match?.from(1, m);
    });
    R.on('left', (k) => { if (k === remote.key && this.match) this.match.leave(remote); });
    if (fromQueue) this.waitT = setTimeout(() => { // the guest never arrived: back to searching
      if (this.match) return;
      this.room.leave(); this.room = null; this.host = false;
      this.recv({ t: 'error', msg: 'Opponent didn\'t connect. Searching again…' });
      this.quick([...this.blocks]);
    }, 10000);
  }

  /** Guest: say hello until the host starts the match; then ping for the clock. */
  joinAsGuest(name, settings, byCode) {
    this.host = false;
    const R = this.room = this.rt.channel(name, this.key);
    R.track({ host: false });
    R.on('h', (x) => {
      if (x.to !== this.key) return;
      if (x.m.t === 'start') { this.started = true; clearInterval(this.helloT); clearTimeout(this.waitT); }
      this.recv(x.m);
    });
    R.on('left', (k) => {
      if (!this.started || k === this.key) return;
      if (R.people().some((p) => p.host)) return;
      this.recv({ t: 'end', winner: this.id, reason: 'forfeit', ranked: this.ranked, matchId: this.matchId });
    });
    const hello = () => R.send('g', { from: this.key, m: { t: 'hello', who: this.who } });
    hello(); this.helloT = setInterval(hello, 400);
    this.pinger = setInterval(() => this.ping(), 2000); this.ping();
    this.waitT = setTimeout(() => {
      if (this.started) return;
      clearInterval(this.helloT); clearInterval(this.pinger);
      this.room.leave(); this.room = null;
      if (byCode) this.recv({ t: 'error', msg: 'No room with that code.' });
      else { this.recv({ t: 'error', msg: 'Opponent didn\'t connect. Searching again…' }); this.quick([...this.blocks]); }
    }, 8000);
  }

  ping() { if (this.room && !this.host) this.room.send('g', { from: this.key, m: { t: 'ping', c: performance.now() } }); }

  leaderboard() {
    cloud.leaderboard('ranked').then((r) => this.recv({ t: 'top', list: (r.rows || []).slice(0, 10).map((x) => ({ name: x.name, rating: x.rating, wins: x.ranked_wins, losses: x.ranked_losses })) }));
  }

  /** Ranked: report this result; ratings change once both players' reports agree. */
  async report(matchId, won) {
    for (const wait of [0, 2500, 5000, 10000]) {
      await new Promise((r) => setTimeout(r, wait));
      const r = await cloud.reportResult(matchId, this.oppId, won);
      if (!r.ok) return r;
      if (r.applied) return r;
    }
    return { ok: true, applied: false };
  }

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

  /** ~20 Hz body + paddle state for the opponent's screen. */
  sendPose(a, t) {
    if (t - this.lastPose < 1 / 20) return;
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
        this.ranked = m.ranked; this.matchId = m.matchId;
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
      case 'end': {
        if (this.ended === m.matchId) break; // once
        this.ended = m.matchId;
        const won = m.winner === this.id;
        const result = m.ranked && this.oppId ? this.report(m.matchId, won) : null;
        h.end?.({ won, reason: m.reason, ranked: m.ranked, result });
        clearInterval(this.pinger);
        setTimeout(() => { if (this.ended === m.matchId) { this.match?.stop(); this.match = null; this.room?.leave(); this.room = null; this.started = false; this.host = false; } }, 500);
        break;
      }
      default: break;
    }
  }
}
