import { COURT, BALL, PADDLE } from './constants.js';
import { inCourt, inServiceBox } from './physics.js';

// Player 0 plays the near half (+z), player 1 the far half (-z).
export const SIDE = [1, -1];
const other = (p) => 1 - p;

/**
 * Singles pickleball referee, independent of rendering so the server can run
 * it too. Feed it events; it returns point results.
 */
export class Referee {
  constructor({ points = 11, games = 3 } = {}) {
    this.points = points;
    this.bestOf = games;
    this.score = [0, 0];
    this.games = [0, 0];
    this.server = 0;
    this.firstServer = 0;
    this.rally = null;
    this.over = false;
    this.stats = { longest: 0, winners: [0, 0], errors: [0, 0] };
  }

  start(firstServer) {
    this.server = this.firstServer = firstServer;
    this.score = [0, 0]; this.games = [0, 0]; this.over = false;
  }

  /** Positions for the next serve. serveX is the server's x (sign = side of court). */
  serveSetup() {
    const s = this.server, side = SIDE[s];
    const even = this.score[s] % 2 === 0;
    const serveX = (even ? 1 : -1) * side * 1.1;
    this.serveX = serveX;
    this.rally = { last: null, shots: 0, bounces: 0, dropped: false, done: false };
    const r = other(s);
    return {
      server: s,
      serveX,
      pos: [
        s === 0 ? { x: serveX, z: COURT.HL + 0.35 } : { x: -serveX * 1.05, z: COURT.HL + 0.4 },
        s === 1 ? { x: serveX, z: -(COURT.HL + 0.35) } : { x: -serveX * 1.05, z: -(COURT.HL + 0.4) },
      ],
      receiver: r,
      call: this.call(),
    };
  }

  call() {
    const s = this.server, a = this.score[s], b = this.score[other(s)];
    const gp = a >= this.points - 1 && a - b >= 1;
    const mp = gp && this.games[s] === Math.ceil(this.bestOf / 2) - 1;
    return { text: `${a} – ${b}`, alert: mp ? 'MATCH POINT' : gp ? 'GAME POINT' : '' };
  }

  mustBounce() { return this.rally.shots >= 1 && this.rally.shots <= 2 && this.rally.bounces === 0; }

  drop() { this.rally.dropped = true; this.rally.bounces = 0; }

  /** A paddle touched the ball. Returns a point result if it was a fault. */
  hit(p, pos, ballY) {
    const r = this.rally;
    if (!r || r.done) return null;
    if (r.shots === 0) {
      if (p !== this.server) return this.point(this.server, 'FAULT', 'Receiver touched the serve');
      if (ballY > PADDLE.SERVE_MAX_Y) return this.point(other(p), 'ILLEGAL SERVE', 'Serve contact must be below the waist');
      if (Math.abs(pos.z) < COURT.HL - 0.05) return this.point(other(p), 'FOOT FAULT', 'Serve from behind the baseline');
    } else {
      if (r.last === p) return this.point(other(p), 'DOUBLE HIT', 'Touched the ball twice');
      if (this.mustBounce()) return this.point(other(p), 'TWO-BOUNCE RULE', r.shots === 1 ? 'The return must bounce first' : 'The third shot must bounce first');
      if (r.bounces === 0 && Math.abs(pos.z) < COURT.NVZ) return this.point(other(p), 'KITCHEN FAULT', 'Volleyed inside the non-volley zone');
    }
    r.last = p; r.shots++; r.bounces = 0;
    return null;
  }

  /** The ball touched the ground. side is the sign of z where it landed. */
  bounce(x, z, inNet) {
    const r = this.rally;
    if (!r || r.done) return null;
    r.bounces++;
    if (r.shots === 0) {
      // drop serve: one bounce before contact is fine
      if (r.bounces >= 2) return this.point(other(this.server), 'FAULT', 'Missed the serve');
      return null;
    }
    const hitter = r.last, recv = other(hitter);
    const side = Math.sign(z) || 1;
    if (r.bounces === 1) {
      if (side !== SIDE[recv]) return this.point(recv, inNet ? 'INTO THE NET' : 'FAULT', "Didn't clear the net", hitter);
      const good = r.shots === 1 ? inServiceBox(x, z, this.serveX) : inCourt(x, z, side);
      if (!good) {
        let why = 'OUT';
        if (r.shots === 1 && Math.abs(z) <= COURT.NVZ + BALL.LINE_TOL && inCourt(x, z, side)) why = 'SHORT SERVE';
        else if (r.shots === 1 && inCourt(x, z, side)) why = 'WRONG SERVICE BOX';
        return this.point(recv, why, r.shots === 1 ? 'Serve fault' : 'Long or wide', hitter);
      }
      return null;
    }
    return this.point(hitter, r.shots === 1 ? 'ACE' : 'WINNER', r.shots === 1 ? 'Unreturnable serve' : 'Clean winner');
  }

  /** Ends the rally: side-out scoring, win by two, best-of games. */
  point(winner, title, sub, errorBy = null) {
    const r = this.rally;
    r.done = true;
    this.stats.longest = Math.max(this.stats.longest, r.shots);
    if (/WINNER|ACE/.test(title)) this.stats.winners[winner]++;
    if (errorBy !== null) this.stats.errors[errorBy]++;
    let sideOut = false;
    if (winner === this.server) this.score[winner]++;
    else { this.server = winner; sideOut = true; }
    const s = this.score, need = this.points;
    let gameWon = null, matchWon = null;
    for (const w of [0, 1]) if (s[w] >= need && s[w] - s[other(w)] >= 2) gameWon = w;
    const finalScore = [...s];
    if (gameWon !== null) {
      this.games[gameWon]++;
      if (this.games[gameWon] >= Math.ceil(this.bestOf / 2)) { matchWon = gameWon; this.over = true; }
      else {
        this.score = [0, 0];
        this.firstServer = other(this.firstServer);
        this.server = this.firstServer;
      }
    }
    return { winner, title, sub, sideOut, shots: r.shots, gameWon, matchWon, finalScore, score: [...this.score], games: [...this.games], server: this.server };
  }
}
