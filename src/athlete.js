import { COURT, PLAYER, clamp } from './constants.js';

/** A player on court: position, movement, stamina and swing animation state. */
export class Athlete {
  constructor(side) {
    this.side = side; // +1 near (human), -1 far (AI)
    this.pos = { x: 0, z: side * (COURT.HL + 0.3) };
    this.vel = { x: 0, z: 0 };
    this.heading = side > 0 ? Math.PI : 0;
    this.stamina = 1;
    this.swing = null;
    this.runPhase = 0;
    this.ready = true;
  }

  place(x, z) {
    this.pos.x = x; this.pos.z = z;
    this.vel.x = this.vel.z = 0;
  }

  /** dir is a desired direction with magnitude <= 1. */
  move(dt, dir, sprint, baseSpeed, sprintSpeed, lockZ = null, xRange = null) {
    const fatigue = 0.72 + 0.28 * this.stamina;
    const canSprint = sprint && this.stamina > 0.05;
    const top = (canSprint ? sprintSpeed : baseSpeed) * fatigue;
    const mag = Math.hypot(dir.x, dir.z);
    const moving = mag > 0.05;
    if (canSprint && moving) this.stamina = Math.max(0, this.stamina - PLAYER.STAMINA_DRAIN * dt);
    else this.stamina = Math.min(1, this.stamina + PLAYER.STAMINA_REGEN * dt * (moving ? 0.5 : 1.4));
    const tx = dir.x * top, tz = dir.z * top;
    const a = PLAYER.ACCEL * dt;
    const dx = tx - this.vel.x, dz = tz - this.vel.z;
    const dl = Math.hypot(dx, dz);
    if (dl > a) { this.vel.x += (dx / dl) * a; this.vel.z += (dz / dl) * a; }
    else { this.vel.x = tx; this.vel.z = tz; }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // stay on our half, inside the fence
    const s = this.side;
    this.pos.x = clamp(this.pos.x, -COURT.HW - 2.6, COURT.HW + 2.6);
    if (s > 0) this.pos.z = clamp(this.pos.z, 0.3, COURT.HL + 3.4);
    else this.pos.z = clamp(this.pos.z, -COURT.HL - 3.4, -0.3);
    if (lockZ !== null) { this.pos.z = lockZ; this.vel.z = 0; }
    if (xRange) this.pos.x = clamp(this.pos.x, xRange[0], xRange[1]);
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t > this.swing.dur + 0.15) this.swing = null;
    }
  }

  speed() { return Math.hypot(this.vel.x, this.vel.z); }

  /** Is the ball on our forehand side? Our right is -x when facing +z. */
  forehand(bx) {
    const rel = (bx - this.pos.x) * (this.side > 0 ? 1 : -1);
    return rel > -0.12;
  }

  startSwing(ballX, ballY, power = 1) {
    const backhand = !this.forehand(ballX);
    const overhead = ballY > 1.6;
    // arm pitch from ball height: positive points the arm down
    const pitch = clamp(1.15 - ballY * 0.9, -0.6, 1.2);
    this.swing = { t: 0.07, dur: 0.16 + 0.1 * (1 - power), backhand, overhead, pitch };
  }
}
