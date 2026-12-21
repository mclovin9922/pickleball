// Real-world dimensions in metres. Court is 20ft x 44ft, kitchen 7ft each side.
export const COURT = {
  W: 6.096,          // width (20 ft)
  L: 13.411,         // length (44 ft)
  NVZ: 2.134,        // non-volley zone depth (7 ft)
  NET_CENTER: 0.864, // 34 in
  NET_POST: 0.914,   // 36 in
  POST_X: 3.35,      // posts sit just outside the sidelines
};
COURT.HW = COURT.W / 2;
COURT.HL = COURT.L / 2;

export const BALL = {
  R: 0.037,          // 74 mm diameter
  G: 9.81,
  DRAG: 0.038,       // k in a = -k|v|v (holes make a pickleball very draggy)
  MAGNUS: 0.17,      // vertical accel per (m/s) of speed at full spin
  REST: 0.64,        // coefficient of restitution on hard court
  FRICTION: 0.8,     // fraction of horizontal speed kept on bounce
  LINE_TOL: 0.025,   // ball touching a line is in
};

// Paddle tracking: how strongly the hands follow the incoming ball's line.
// Timing, power and aim stay with the player at every level.
export const TRACKING = { full: 1, light: 0.75, off: 0, ranked: 1 };

// The paddle is a physical object driven toward the player's control target.
export const PADDLE = {
  FACE_R: 0.17,      // forgiving face radius for contact (real face ~0.1 x 0.13)
  REST: 0.82,        // restitution at the sweet spot
  MU: 0.28,          // tangential grip on the ball (makes spin)
  MAX_SPEED: 12,     // fastest paddle head speed relative to the body
  K: 520,            // spring pulling the paddle to its target (arm strength)
  ZETA: 0.62,        // <1 gives a slightly wobbly, weighty arm
  LAT: 0.95,         // lateral reach from body centre
  MIN_Y: 0.12,
  MAX_Y: 2.3,
  COOL: 0.18,        // can't touch the ball twice in this window
  SERVE_MAX_Y: 0.95, // serve contact must be below the waist
};

export const PLAYER = {
  SPEED: 4.6,
  SPRINT: 6.4,
  ACCEL: 26,
  REACH: 1.2,        // horizontal reach to contact point
  IDEAL: 0.55,       // ideal horizontal distance at contact
  MAX_H: 2.45,
  STAMINA_DRAIN: 0.32,
  STAMINA_REGEN: 0.14,
};

// AI personalities from weekend player to touring pro.
export const DIFFICULTY = {
  rookie: { name: 'Rookie', speed: 3.6, react: 0.34, err: 0.95, margin: 0.95, dropSkill: 0.25, judge: 0.55, aggro: 0.25, power: 0.82 },
  club:   { name: 'Club 3.5', speed: 4.2, react: 0.24, err: 0.62, margin: 0.7, dropSkill: 0.5, judge: 0.3, aggro: 0.45, power: 0.92 },
  pro:    { name: 'Pro 4.5', speed: 4.8, react: 0.17, err: 0.4, margin: 0.5, dropSkill: 0.75, judge: 0.14, aggro: 0.6, power: 1.0 },
  elite:  { name: 'Elite 5.5', speed: 5.3, react: 0.12, err: 0.27, margin: 0.38, dropSkill: 0.9, judge: 0.06, aggro: 0.72, power: 1.06 },
};

export const SHOT = {
  drive: { maxSpeed: 21, spin: 0.55 },
  soft:  { maxSpeed: 11, spin: -0.45 },
  lob:   { maxSpeed: 16, spin: 0.2 },
  smash: { maxSpeed: 25, spin: 0.3 },
  serve: { maxSpeed: 17, spin: 0.3 },
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
