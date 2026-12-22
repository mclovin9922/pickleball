// Every number in the game. V2: rebalanced around realistic pay and bills, replacing the V1 spec's economy.
export { JOBS } from './jobs.js';
export const START = { employed: 800, unemployed: 2000 };
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Pay for a shift or a run: `floor` of the day's rate for turning up, the rest for how well it went.
export const PAY = { floor: 0.6, perfect: 0.95, tip: 0.1 };
export const TAX = [[700, .12], [1200, .17], [2000, .22], [3500, .27], [Infinity, .33]]; // weekly gross up to, rate
// Bills are sized so a full week of solid work leaves `left` dollars, then creep up every week.
export const BILLS = { left: (roll) => 150 + 7 * roll, creep: 0.015, creepCap: 0.6, lateFee: 0.1, strikes: 3 };

export const OPS = { // delay: days until the first run. fine: added to Sunday's bills on a bust.
  weed:    { name: 'Weed',    slot: 'drug', cost: 1200,  daily: 60,  bust: 0.03, delay: 0, fine: 150,  play: [['weigh', 'weed'], ['route', 'drop']] },
  acid:    { name: 'Acid',    slot: 'drug', cost: 2500,  daily: 110, bust: 0.04, delay: 1, fine: 250,  play: [['timing', 'drip'], ['route', 'drop']] },
  ecstasy: { name: 'Ecstasy', slot: 'drug', cost: 5000,  daily: 200, bust: 0.05, delay: 2, fine: 400,  play: [['sort', 'candy'], ['route', 'drop']] },
  cocaine: { name: 'Cocaine', slot: 'drug', cost: 10000, daily: 340, bust: 0.07, delay: 3, fine: 700,  play: [['route', 'drop']] },
  meth:    { name: 'Meth',    slot: 'drug', cost: 20000, daily: 520, bust: 0.09, delay: 5, fine: 1200, play: [['hold', 'heat'], ['route', 'drop']] },
  guns:    { name: 'Guns',    slot: 'gun',  cost: 35000, daily: 800, bust: 0.12, delay: 7, fine: 1750, play: [['order', 'crate'], ['route', 'drop']] },
};
export const SLOPPY = { below: 0.4, heat: 0.02 }; // each run scored under this raises Monday's bust chance

// `down` is what you put in and get back on sale; rent is what reaches you after the mortgage.
export const PROPS = {
  studio:   { name: 'Studio',      value: 75000,   down: 15000,  rent: 280,  upkeep: 0,   breaks: 0.06, repair: 800 },
  house:    { name: 'House',       value: 250000,  down: 50000,  rent: 900,  upkeep: 0,   breaks: 0.05, repair: 2000 },
  duplex:   { name: 'Duplex',      value: 600000,  down: 120000, rent: 2300, upkeep: 250, breaks: 0.04, repair: 5000 },
  building: { name: 'Apartments',  value: 1500000, down: 300000, rent: 6200, upkeep: 800, breaks: 0.03, repair: 12000 },
};
export const LOAN = { ltv: 0.6, weekly: 0.02 };

// Weekly [change, probability]. div is paid weekly on the position's value.
export const STOCK_CLASSES = {
  steady: { name: 'Steady', div: 0.005, table: [[-0.05, .10], [-0.02, .20], [0, .25], [0.01, .20], [0.03, .15], [0.08, .10]] },
  medium: { name: 'Swingy', div: 0.001, table: [[-0.15, .10], [-0.07, .20], [-0.02, .15], [0.02, .20], [0.08, .20], [0.20, .15]] },
  wild:   { name: 'Wild',   div: 0,     table: [[-0.30, .16], [-0.15, .20], [-0.05, .17], [0.05, .17], [0.20, .16], [0.50, .14]] },
};
export const STOCKS = {
  GRID: { name: 'Gridline Power', cls: 'steady', start: 50 }, RENT: { name: 'Landlord Trust', cls: 'steady', start: 80 },
  SHOP: { name: 'Corner Stores', cls: 'medium', start: 40 }, AUTO: { name: 'Overland Motors', cls: 'medium', start: 65 },
  MOON: { name: 'Moonshot Labs', cls: 'wild', start: 12 }, DRIL: { name: 'Wildcat Drilling', cls: 'wild', start: 20 },
};

// Mood runs 0 to 100 and drifts down daily. One evening activity a day.
export const MOOD = { start: 60, drift: 6, high: 70, bonus: 0.05, low: 25, penalty: 0.15 };
export const EVENINGS = {
  rest: { name: 'Night in', cost: 0, mood: 5, line: 'Couch, blanket, bad television.' },
  call: { name: 'Call home', cost: 0, mood: 12, weekly: true, line: 'Mum talked for an hour. It helped.' },
  gym:  { name: 'Gym', cost: 12, mood: 10, line: 'Sore, but proud.' },
  out:  { name: 'Night out', cost: 45, mood: 18, line: 'Good food, better friends.' },
  pet:  { name: 'Play with pet', cost: 0, mood: 9, pet: true, line: 'Twenty minutes of fetch and chaos.' },
};
// Things that happen. Each choice: label, cash, mood, and optionally pet or need (cash you must hold).
export const EVENTS = {
  cat:      { once: true, noPet: true, text: 'A scruffy cat has followed you home three nights running. It is on the step again.', a: ['Let it in', 0, 15, { pet: 'cat' }], b: ['Shut the door', 0, -6] },
  dog:      { once: true, noPet: true, text: 'The shelter is full. One old dog has been there a year, and it is looking at you.', a: ['Adopt it for $60', -60, 18, { pet: 'dog' }], b: ['Walk on', 0, -5] },
  friend:   { text: 'Your oldest friend is short on rent and hates asking.', a: ['Lend $100', -100, 12], b: ['Say you can’t', 0, -8] },
  wallet:   { text: 'There is a wallet on the bus seat with $140 in it, and an address.', a: ['Return it', 20, 10], b: ['Keep the cash', 140, -12] },
  tyre:     { text: 'Flat tyre, pouring rain, no spare.', a: ['Pay for a tow, $85', -85, 0], b: ['Fix it yourself', -15, -12] },
  birthday: { once: true, text: 'It is your birthday, and nobody at work has noticed.', a: ['Throw a small party, $70', -70, 20], b: ['Cake for one', -6, 3] },
  tooth:    { text: 'That tooth is not going to fix itself.', a: ['Dentist, $120', -120, 4], b: ['Chew on the other side', 0, -14] },
  busker:   { text: 'A busker is playing the song from your first summer in this town.', a: ['Drop in $5', -5, 9], b: ['Keep walking', 0, -1] },
  overtime: { text: 'Someone needs a sofa carried up four floors, cash in hand.', a: ['Do it for $60', 60, -6], b: ['Rest instead', 0, 5] },
  phone:    { text: 'You dropped your phone. The screen is a spider web.', a: ['Repair it, $90', -90, 2], b: ['Live with it', 0, -9] },
};
export const PET_COST = 12;

export const SLOT = { // weights per 20-stop reel; pay is the total returned per $1. Returns 92.2%.
  symbols: [
    { id: 'seven', weight: 1, pay: 400 }, { id: 'bar', weight: 2, pay: 80 }, { id: 'bell', weight: 3, pay: 30 },
    { id: 'plum', weight: 4, pay: 16 }, { id: 'lemon', weight: 5, pay: 10 }, { id: 'cherry', weight: 5, pay: 8 },
  ],
  twoCherries: 2,
};
