// Every number from the V1 spec lives here. Do not rebalance: the spec makes these values mandatory.
export const APARTMENT_PER_DAY = 20;
export const UNEMPLOYED_CASH = 2000;
export const WAGE_MIN = 100, WAGE_MAX = 700;

// The gate (not in the V1 spec, added at the designer's request): Monday only comes once Sunday's cut is
// paid in clean cash. The cut is a share of the weekly take-home of the job you rolled, even after you quit.
// Week 1 is free, week 2 costs `first`, and it climbs by `step` a week to `cap`. Above 1 a wage alone loses money.
export const GATE = { first: 0.5, step: 0.1, cap: 1.2 };

export const OPS = {
  weed:    { name: 'Weed',    slot: 'drug', cost: 1200,  daily: 40,  bust: 0.03, delay: 0 },
  acid:    { name: 'Acid',    slot: 'drug', cost: 2500,  daily: 70,  bust: 0.04, delay: 1 },
  ecstasy: { name: 'Ecstasy', slot: 'drug', cost: 5000,  daily: 120, bust: 0.05, delay: 2 },
  cocaine: { name: 'Cocaine', slot: 'drug', cost: 10000, daily: 180, bust: 0.07, delay: 3 },
  meth:    { name: 'Meth',    slot: 'drug', cost: 20000, daily: 220, bust: 0.09, delay: 5 },
  guns:    { name: 'Guns',    slot: 'gun',  cost: 35000, daily: 350, bust: 0.12, delay: 7 },
};
export const FINE = { cut: 0.5, days: 7, buyout: 5000 };

export const PROPS = {
  studio:   { name: 'Studio',             price: 15000,  rent: 40,  badRenter: 0.15, repair: 800,   upkeep: 0 },
  house:    { name: 'House',              price: 50000,  rent: 120, badRenter: 0.10, repair: 2000,  upkeep: 0 },
  duplex:   { name: 'Duplex',             price: 120000, rent: 280, badRenter: 0.08, repair: 5000,  upkeep: 1200 },
  building: { name: 'Apartment Building', price: 300000, rent: 650, badRenter: 0.05, repair: 12000, upkeep: 3500 },
};
export const LOAN = { ltv: 0.6, weekly: 0.08 };

// The spec fixes each class's range and dividend and asks for fixed distributions, but leaves the
// distributions themselves open. These tables ([weekly change, probability]) are ours.
export const STOCK_CLASSES = {
  steady: { name: 'High dividend, low volatility', divDaily: 0.0055,
    table: [[-0.05, .10], [-0.02, .20], [0, .25], [0.01, .20], [0.03, .15], [0.08, .10]] },
  medium: { name: 'Medium volatility', divDaily: 0.001,
    table: [[-0.15, .10], [-0.07, .20], [-0.02, .15], [0.02, .20], [0.08, .20], [0.20, .15]] },
  wild:   { name: 'High volatility', divDaily: 0,
    table: [[-0.30, .16], [-0.15, .18], [-0.05, .16], [0.05, .14], [0.20, .17], [0.50, .19]] },
};
export const STOCKS = {
  GRID: { name: 'Gridline Power',     cls: 'steady', start: 50 },
  RENT: { name: 'Landlord Trust',     cls: 'steady', start: 80 },
  SHOP: { name: 'Corner Stores',      cls: 'medium', start: 40 },
  AUTO: { name: 'Overland Motors',    cls: 'medium', start: 65 },
  MOON: { name: 'Moonshot Labs',      cls: 'wild',   start: 12 },
  DRIL: { name: 'Wildcat Drilling',   cls: 'wild',   start: 20 },
};

// 3-reel slot: weights per 20-stop reel, `pay` is the total returned per $1 on three of a kind.
// Any two cherries return 2. Return to player works out at 92.2%.
export const SLOT = {
  symbols: [
    { id: 'seven', weight: 1, pay: 400 }, { id: 'bar', weight: 2, pay: 80 }, { id: 'bell', weight: 3, pay: 30 },
    { id: 'plum', weight: 4, pay: 16 }, { id: 'lemon', weight: 5, pay: 10 }, { id: 'cherry', weight: 5, pay: 8 },
  ],
  twoCherries: 2,
};

// Flavour only: job titles for roulette results 1 to 36, worst paid first.
export const JOBS = ['Sign spinner', 'Dish washer', 'Car wash hand', 'Fry cook', 'Night janitor', 'Dog walker',
  'Parking attendant', 'Cashier', 'Mover', 'Barback', 'Delivery driver', 'Line cook', 'Security guard', 'Receptionist',
  'Bus driver', 'Barber', 'Bartender', 'Mail carrier', 'Welder', 'Card dealer', 'Locksmith', 'Mechanic', 'Paralegal',
  'Electrician', 'Plumber', 'Teacher', 'Nurse', 'Accountant', 'Pit boss', 'Engineer', 'Architect', 'Pharmacist',
  'Lawyer', 'Airline pilot', 'Dentist', 'Surgeon'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
