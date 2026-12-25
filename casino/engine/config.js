// Every number in the game. V2: rebalanced around realistic pay and bills, replacing the V1 spec's economy.
export { JOBS } from './jobs.js';
export const START = { employed: 800, unemployed: 2000 };
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Pay for a shift or a run: `floor` of the day's rate for turning up, the rest for how well it went.
export const PAY = { floor: 0.6, perfect: 0.95, tip: 0.1 };
export const TAX = [[780, .12], [1350, .17], [2240, .22], [3920, .27], [Infinity, .33]]; // weekly gross up to, rate
// Bills are sized so a full week of solid work leaves `left` dollars, out of `net` pay. They stay the same until your life changes.
export const BILLS = { left: (roll, net) => 150 + 7 * roll + .107 * net, lateFee: 0.1, strikes: 3 };

// Clean cash needed to quit for good. From then on the market is open, there are no shift games, and a crew
// makes any crime runs, at the pay a run scored `crew` would earn.
export const FREEDOM = { cash: 100000, crew: 0.5 };

// Where you live. Each district has its own casino, and the casino's limit is the most you can put on one round.
// `down` comes back when you move or sell; `extra` is added to the weekly rent line.
export const HOMES = [
  { name: 'Rented walk-up', motion: 0, area: 'The Flats', casino: 'Lucky’s', value: 0, down: 0, extra: 0, max: 500, mood: 0, line: 'Thin walls, good locks.' },
  { name: 'City condo', motion: 4, area: 'Midtown', casino: 'The Monarch', value: 100000, down: 20000, extra: 60, max: 2500, mood: 1, line: 'A doorman who knows your name.' },
  { name: 'Brownstone', motion: 10, area: 'Riverside', casino: 'The Palisade', value: 400000, down: 80000, extra: 250, max: 12500, mood: 2, line: 'Four floors, one front door, all yours.' },
  { name: 'Hillside villa', motion: 18, area: 'The Heights', casino: 'Belvedere', value: 1500000, down: 300000, extra: 900, max: 50000, mood: 3, line: 'The whole city, lit up below the pool.' },
  { name: 'Penthouse', motion: 30, area: 'Crown Point', casino: 'The Aurelia', value: 6000000, down: 1200000, extra: 3500, max: 250000, mood: 4, line: 'The lift opens straight into your living room.' },
];

// Motion is status. Your home and your things add it up; `need` is the Motion each level takes.
// loan: weekly interest. limit: multiplies the casino's limit. discount: off status buys and companies. seen: price of a night in public.
const lv = (name, need, loan, limit, discount, seen) => ({ name, need, loan, limit, discount, seen });
export const MOTION = [
  lv('Nobody', 0, .02, 1, 0, 200), lv('Local face', 10, .019, 1.5, .03, 600), lv('Regular', 25, .0175, 2, .05, 2000),
  lv('Connected', 50, .016, 3, .08, 8000), lv('Big spender', 90, .014, 6, .1, 40000), lv('Heavyweight', 150, .012, 20, .12, 250000),
  lv('Household name', 240, .01, 100, .15, 1500000), lv('Mogul', 370, .008, 500, .18, 1e7), lv('Icon', 550, .0065, 3000, .22, 8e7), lv('Legend', 800, .005, 20000, .25, 5e8),
];
export const BUZZ = { night: .04, max: .2, fade: .05 }; // a share added on top of Motion
const th = (name, kind, cost, motion, line) => ({ name, kind, cost, motion, line });
export const THINGS = {
  suit: th('Tailored suit', 'Style', 2500, 3, 'Cut for you and nobody else.'), diver: th('Steel dive watch', 'Watch', 4000, 4, 'Quiet, heavy, noticed by the right people.'),
  coupe: th('Black coupe', 'Car', 12000, 5, 'Second-hand. First-rate.'), chrono: th('Gold chronograph', 'Watch', 35000, 8, 'It says you are not in a hurry.'),
  saloon: th('V8 saloon', 'Car', 90000, 10, 'Tinted, silent, and very quick.'), canvas: th('Gallery canvas', 'Art', 250000, 10, 'Six feet of grey. It was in a magazine.'),
  super: th('Italian supercar', 'Car', 400000, 14, 'The street hears you coming.'), skeleton: th('Skeleton tourbillon', 'Watch', 1200000, 14, 'One of nine.'),
  yacht: th('Harbour yacht', 'Travel', 5e6, 22, 'Berth 1. Naturally.'), stable: th('Racing stable', 'Sport', 1.2e7, 18, 'Eleven horses and one good trainer.'),
  heli: th('Private helicopter', 'Travel', 3e7, 24, 'Traffic is for other people.'), jet: th('Long-range jet', 'Travel', 8e7, 30, 'Dinner in another country.'),
  master: th('Old master', 'Art', 2.5e8, 35, 'Four museums asked to borrow it.'), club: th('Football club', 'Sport', 9e8, 50, 'Sixty thousand people sing about you.'),
  island: th('Private island', 'Travel', 3e9, 50, 'Not on most maps.'), tower: th('Tower with your name on it', 'Legacy', 1e10, 60, 'Visible from every district.'),
  news: th('Global news network', 'Legacy', 3e10, 85, 'Now you choose the headline.'), orbit: th('Orbital station', 'Legacy', 9e10, 110, 'The view settles most arguments.'),
  cure: th('Foundation that ends a disease', 'Legacy', 2.5e11, 250, 'The one they will remember.'),
};
export const UPKEEP = .0005; // weekly, on what your things cost
export const RESALE = { thing: .6, firm: .7 }; // below the best discount, so buying and selling never pays

// Companies open once you quit, each at a Motion level. weekly is an average week's profit.
const co = (name, level, cost, weekly, line) => ({ name, level, cost, weekly, line });
export const FIRMS = {
  truck: { ...co('Food truck', 0, 20000, 2800, 'Lunch crowds, cash and cold drinks.'), early: true }, barber: co('Barbershops', 1, 75000, 10500, 'Six chairs a shop, never empty.'),
  club: co('Nightclub', 2, 300000, 42000, 'Your name on the list, permanently.'), build: co('Builders', 3, 1.2e6, 168000, 'Half of Midtown has your boards up.'),
  hotel: co('Hotel group', 4, 6e6, 840000, 'Four hundred keys.'), studio: co('Film studio', 5, 3.5e7, 4900000, 'Two flops, one franchise.'),
  air: co('Airline', 5, 2e8, 28000000, 'Ninety aircraft.'), pharma: co('Drug maker', 6, 1.2e9, 168000000, 'The legal kind.'),
  chips: co('Chip foundry', 7, 7e9, 980000000, 'Every phone has a piece of you in it.'), energy: co('Energy giant', 8, 4e10, 5600000000, 'You keep three countries lit.'),
  space: co('Space line', 9, 2e11, 28000000000, 'There is nobody left to compete with.'),
};
export const FIRM_TAX = .2; // on profits; marriage halves it
export const FIRM_MAX = 5, CREDIT = .4;
export const FIRM_WEEKS = [{ p: .12, x: 1.8, say: 'a record week' }, { p: .7, x: 1 }, { p: .13, x: .4, say: 'a slow week' }, { p: .05, x: -.6, say: 'a strike, and a loss' }];
// Running a company. `sliders`: lowest, highest, name. `up`: what one step adds. `steps`: price of each step, as a share of the company's.
// `elastic`: how fast customers leave when the price rises. `buzz`: how much marketing moves them. `care`: how much staff pay shows in the reputation. `asks`: [label, cost in plain weekly profits, effects, what the feed says]; b is what happens if you never answer.
export const BIZ = {
  sliders: { price: [.6, 1.8, 'Price'], make: [.3, 1.5, 'Output'], ads: [0, 3, 'Marketing'], pay: [.7, 1.5, 'Staff pay'] },
  up: { cap: .15, reach: .15, grade: .05, kit: .07, crew: .07, boss: .18 }, steps: [.4, .8, 1.6, 3.2, 6], auto: 3, ask: .3,
  kinds: {
    truck: { unit: 'Meals', price: 14, each: 'a meal', goods: 'Food and gas', site: 'trucks', tint: '#c8553d', elastic: 1.9, buzz: 0.4, care: 30, up: { cap: 'Bigger grill', reach: 'Lunch app', grade: 'Better recipes', kit: 'Prep kitchen', crew: 'Fast hands', boss: 'Route manager' } },
    barber: { unit: 'Cuts', price: 35, each: 'a cut', goods: 'Products and towels', site: 'shops', tint: '#1f5660', elastic: 2.3, buzz: 0.22, care: 85, up: { cap: 'More chairs', reach: 'Online booking', grade: 'Master barbers', kit: 'Steam and steel', crew: 'Barber school', boss: 'Shop manager' } },
    club: { unit: 'Guests', price: 45, each: 'a head', goods: 'Bar stock', site: 'clubs', tint: '#c2459a', elastic: 2.2, buzz: 0.5, care: 45, up: { cap: 'Second floor', reach: 'Promoters', grade: 'Headline DJs', kit: 'Bar systems', crew: 'Door school', boss: 'Night manager' } },
    build: { unit: 'Jobs', price: 42000, each: 'a job', goods: 'Timber and steel', site: 'crews', tint: '#d98a3a', elastic: 1.9, buzz: 0.18, care: 70, up: { cap: 'More cranes', reach: 'City tenders', grade: 'Architects', kit: 'Prefab yard', crew: 'Trade school', boss: 'Site director' } },
    hotel: { unit: 'Rooms', price: 220, each: 'a night', goods: 'Linen and food', site: 'hotels', tint: '#8c6f56', elastic: 2.4, buzz: 0.3, care: 85, up: { cap: 'New wings', reach: 'Travel sites', grade: 'Five-star rooms', kit: 'Laundry plant', crew: 'Butler school', boss: 'General manager' } },
    studio: { unit: 'Tickets', price: 12, each: 'a seat', goods: 'Sets and effects', site: 'stages', tint: '#7a5aa0', elastic: 2.3, buzz: 0.5, care: 35, up: { cap: 'Sound stages', reach: 'World premieres', grade: 'Star directors', kit: 'Virtual sets', crew: 'Film school', boss: 'Studio head' } },
    air: { unit: 'Seats', price: 240, each: 'a seat', goods: 'Fuel', site: 'fleets', tint: '#2f6f96', elastic: 2, buzz: 0.35, care: 55, up: { cap: 'Wider jets', reach: 'New routes', grade: 'Lie-flat cabins', kit: 'Lean engines', crew: 'Flight academy', boss: 'Chief of operations' } },
    pharma: { unit: 'Packs', price: 90, each: 'a pack', goods: 'Compounds', site: 'plants', tint: '#3f8f86', elastic: 1.8, buzz: 0.28, care: 60, up: { cap: 'Clean rooms', reach: 'Hospital deals', grade: 'Research labs', kit: 'Bulk chemistry', crew: 'Science grants', boss: 'Chief scientist' } },
    chips: { unit: 'Wafers', price: 9000, each: 'a wafer', goods: 'Silicon and gas', site: 'foundries', tint: '#4f9a6a', elastic: 2.5, buzz: 0.15, care: 85, up: { cap: 'New fab lines', reach: 'Phone makers', grade: 'Smaller chips', kit: 'Robot handling', crew: 'Engineer pipeline', boss: 'Plant president' } },
    energy: { unit: 'Megawatts', price: 80, each: 'each', goods: 'Fuel and parts', site: 'grids', tint: '#d2a24c', elastic: 1.7, buzz: 0.12, care: 65, up: { cap: 'More turbines', reach: 'Cross-border lines', grade: 'Clean power', kit: 'Smart grid', crew: 'Safety school', boss: 'Grid chief' } },
    space: { unit: 'Tonnes', price: 1500000, each: 'a tonne', goods: 'Rockets and fuel', site: 'pads', tint: '#b5482f', elastic: 2.2, buzz: 0.3, care: 90, up: { cap: 'Launch towers', reach: 'Satellite clients', grade: 'Crewed flights', kit: 'Reusable boosters', crew: 'Astronaut corps', boss: 'Mission director' } },
  },
  asks: {
    strike: { title: 'The staff want more', text: 'They have stopped talking when you walk in. Somebody printed a list.', a: ['Give a raise', 0, { pay: .15, rep: 6 }, 'you raised the pay and the mood lifted.'], b: ['Hold out', 0, { trend: -.2, rep: -5 }, 'you held out. It was a slow, sour week.'] },
    supplier: { title: 'A supplier puts prices up', text: 'You can pay it, or switch to somebody cheaper and hope nobody notices.', a: ['Pay it', .3, {}, 'you paid the supplier and kept the quality.'], b: ['Go cheaper', 0, { rep: -9 }, 'you went cheaper. People noticed.'] },
    critic: { title: 'A critic is coming', text: 'Famous, unkind, and booked in for Thursday.', a: ['Lay it on', .2, { rep: 10, trend: .08 }, 'the critic wrote something close to kind.'], b: ['Treat them like anyone', 0, { rep: -3 }, 'the critic was not impressed.'] },
    rival: { title: 'A rival opens nearby', text: 'New paint, low prices, and a queue on the first day.', a: ['Out-advertise them', .5, { trend: .05 }, 'you were louder than the new place.'], b: ['Wait it out', 0, { trend: -.22 }, 'the new place took some of your customers.'] },
    inspect: { title: 'An inspector finds something', text: 'It is small. It will not stay small.', a: ['Fix it properly', .35, { rep: 4 }, 'you fixed it properly.'], b: ['Argue', 0, { rep: -12 }, 'you argued with the inspector, and it made the papers.'] },
    bulk: { title: 'A huge order', text: 'Good money today, and your regulars will have to wait.', a: ['Take it', -.8, { rep: -8 }, 'you took the big order. The regulars waited.'], b: ['Look after the regulars', 0, { rep: 4 }, 'you turned down the big order and kept the regulars happy.'] },
    press: { title: 'A magazine wants a feature', text: 'Four pages, if you pay for the photographs.', a: ['Do the shoot', .25, { trend: .22 }, 'the feature ran, and people came.'], b: ['Pass', 0, {}, 'you passed on the magazine.'] },
  },
};
export const DEAL = { chance: .4, share: .1, min: 5000, names: [
    ['a friend’s bar', 'a boxing card', 'a debut record'], ['a nightlife app', 'a fashion label', 'a crime film'], ['a port expansion', 'a fight-night broadcast', 'a hotel on the coast'], ['a satellite launch', 'a battery patent', 'a rival’s debt'], ['a fusion pilot plant', 'a city built from scratch', 'a sovereign bond rescue']],
  ends: [{ p: .3, x: 2.2, say: 'a hit.' }, { p: .35, x: 1.25, say: 'a solid return.' }, { p: .25, x: .5, say: 'it limped home.' }, { p: .1, x: 0, say: 'gone, all of it.' }] };
export const MARKS = [[1e5, 'Six figures'], [1e6, 'Millionaire'], [1e7, 'Eight figures'], [1e8, 'Nine figures'], [1e9, 'Billionaire'], [1e10, 'Ten billion'], [1e11, 'A hundred billion'], [1e12, 'Trillionaire']];

export const OPS = { // fine: added to Sunday's bills on a bust.
  weed:    { name: 'Weed',    slot: 'drug', cost: 1200,  daily: 120,  bust: 0.03, fine: 150,  play: [['weigh', 'weed'], ['route', 'drop'], ['belt', 'product'], ['drive', 'getaway']] },
  acid:    { name: 'Acid',    slot: 'drug', cost: 2500,  daily: 220, bust: 0.04, fine: 250,  play: [['timing', 'drip'], ['route', 'drop'], ['belt', 'product'], ['drive', 'getaway']] },
  ecstasy: { name: 'Ecstasy', slot: 'drug', cost: 5000,  daily: 400, bust: 0.05, fine: 400,  play: [['sort', 'candy'], ['route', 'drop'], ['pump', 'gas'], ['drive', 'getaway']] },
  cocaine: { name: 'Cocaine', slot: 'drug', cost: 10000, daily: 680, bust: 0.07, fine: 700,  play: [['belt', 'product'], ['route', 'drop'], ['drive', 'getaway']] },
  meth:    { name: 'Meth',    slot: 'drug', cost: 20000, daily: 1040, bust: 0.09, fine: 1200, play: [['hold', 'heat'], ['route', 'drop'], ['pump', 'gas'], ['drive', 'getaway']] },
  guns:    { name: 'Guns',    slot: 'gun',  cost: 35000, daily: 800, bust: 0.12, fine: 1750, play: [['order', 'crate'], ['route', 'drop'], ['code', 'locks'], ['drive', 'getaway']] },
};
/** Upgrades to the drug business. `x` multiplies the take, `does` is how well hired hands work, `cut` is the runners' share, `risk` multiplies the bust chance. */
export const TRADE = {
  heat: .01, // bust chance added per step of size
  size: { name: 'Quantity', steps: [{ name: 'Kitchen table', x: 1 }, { name: 'Back room', x: 1.75, cost: 700 }, { name: 'Lock-up', x: 3, cost: 3000 }, { name: 'Warehouse', x: 5, cost: 12000 }, { name: 'Two warehouses', x: 9, cost: 60000 }, { name: 'The whole dock', x: 18, cost: 250000 }] },
  grade: { name: 'Quality', steps: [{ name: 'Street', x: 1 }, { name: 'Clean', x: 1.3, cost: 1200 }, { name: 'Strong', x: 1.6, cost: 5000 }, { name: 'Pure', x: 2, cost: 25000 }, { name: 'Asked for by name', x: 2.5, cost: 150000 }] },
  auto: { name: 'Automation', steps: [{ name: 'By hand', does: 0 }, { name: 'Hired help', does: .5, cost: 1000 }, { name: 'Packing line', does: .75, cost: 6000 }, { name: 'Full plant', does: 1, cost: 50000 }] },
  run: { name: 'Runners', steps: [{ name: 'Just you', does: 0, cut: 0, risk: 1 }, { name: 'Two runners', does: .6, cut: .15, risk: 1, flip: .3, cost: 2500 }, { name: 'A network', does: .8, cut: .12, risk: .5, flip: .2, cost: 12000 }, { name: 'Cut-outs', does: 1, cut: .1, risk: .25, flip: .12, cost: 75000 }] },
};
export const LAWYER = 1500; // at least this much for an arrested runner, or a full day's take
/** What defends it. `x` is strength, `bust` and `raid` multiply the chance of each. */
export const COMPOUND = {
  wall: { name: 'Walls', steps: [{ name: 'A front door', x: 0 }, { name: 'Chain fence', x: 10, cost: 1500 }, { name: 'Brick and a gate', x: 25, cost: 8000 }, { name: 'Concrete and wire', x: 60, cost: 40000 }, { name: 'Fortress', x: 130, cost: 200000 }] },
  guard: { name: 'Guards', steps: [{ name: 'Nobody', x: 0 }, { name: 'Two on the door', x: 14, cost: 2000 }, { name: 'Night shift', x: 35, cost: 10000 }, { name: 'Trained crew', x: 80, cost: 50000 }, { name: 'Hired soldiers', x: 160, cost: 200000 }, { name: 'Private army', x: 280, cost: 800000 }] },
  eyes: { name: 'Lookouts', steps: [{ name: 'Nobody watching', bust: 1, raid: 1 }, { name: 'Kids on corners', bust: .85, raid: .85, cost: 1500 }, { name: 'Cameras', bust: .7, raid: .7, cost: 12000 }, { name: 'Scanners and drones', bust: .5, raid: .5, cost: 90000 }] },
};
/** Districts, the crews that hold them, and raids. A raid's strength follows the size of your operation. */
export const TURF = {
  from: 2, gain: .15, cost: 500, edge: 1.1, outsiders: 'A crew from out of town',
  districts: {
    flats: { name: 'The Flats', crew: 'The Tannery Boys', str: 15, about: 'Loud, young, and rarely all in one place.' }, mid: { name: 'Midtown', crew: 'The Clerks', str: 35, about: 'Clean shirts and very good books.' },
    river: { name: 'Riverside', crew: 'The Ferrymen', str: 70, about: 'Everything that comes in by water pays them.' }, heights: { name: 'The Heights', crew: 'The Valets', str: 130, about: 'They park the cars, and they know every house.' }, crown: { name: 'Crown Point', crew: 'The Quiet Men', str: 220, about: 'Nobody has ever seen them raise their voices.' },
  },
  raid: { base: .07, each: .015, grudge: .35, str: [0, 0, 14, 32, 75, 150], walkover: 3, hold: .6, loot: 60 },
};
export const SLOPPY = { below: 0.4, heat: 0.02 }; // each run scored under this raises Monday's bust chance

// `down` is what you put in and get back on sale; rent is what reaches you after the mortgage.
export const PROPS = {
  vending:  { name: 'Vending machine', value: 1200, down: 1200, rent: 26, upkeep: 0, breaks: 0.05, repair: 60, street: false },
  locker:   { name: 'Storage units', value: 12000, down: 5000, rent: 100, upkeep: 0, breaks: 0.03, repair: 250, street: false },
  studio:   { name: 'Studio',      value: 75000,   down: 15000,  rent: 280,  upkeep: 0,   breaks: 0.06, repair: 800 },
  house:    { name: 'House',       value: 250000,  down: 50000,  rent: 900,  upkeep: 0,   breaks: 0.05, repair: 2000 },
  duplex:   { name: 'Duplex',      value: 600000,  down: 120000, rent: 2300, upkeep: 250, breaks: 0.04, repair: 5000 },
  building: { name: 'Apartments',  value: 1500000, down: 300000, rent: 6200, upkeep: 800, breaks: 0.03, repair: 12000 },
  garage:   { name: 'Parking garage', value: 4e6, down: 1e6, rent: 24000, upkeep: 2000, breaks: 0.03, repair: 40000, street: false },
  parade:   { name: 'Row of shops', value: 1.2e7, down: 3e6, rent: 74000, upkeep: 6000, breaks: 0.03, repair: 110000, street: false },
  sheds:    { name: 'Warehouses', value: 5e7, down: 1.2e7, rent: 310000, upkeep: 25000, breaks: 0.025, repair: 400000, street: false },
  offices:  { name: 'Office tower', value: 2e8, down: 5e7, rent: 1.35e6, upkeep: 1e5, breaks: 0.025, repair: 1.8e6, street: false },
  mall:     { name: 'Shopping center', value: 1e9, down: 2.5e8, rent: 7e6, upkeep: 6e5, breaks: 0.02, repair: 9e6, street: false },
  resort:   { name: 'Resort island', value: 5e9, down: 1.2e9, rent: 3.5e7, upkeep: 3e6, breaks: 0.02, repair: 4.5e7, street: false },
  quarter:  { name: 'City quarter', value: 3e10, down: 8e9, rent: 2.4e8, upkeep: 2e7, breaks: 0.015, repair: 3e8, street: false },
};
export const LOAN = { ltv: 0.6 }; // the weekly rate comes from MOTION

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
  WATR: { name: 'Clearwater', cls: 'steady', start: 34 }, TOBA: { name: 'Old Harbour Tobacco', cls: 'steady', start: 61 },
  FILM: { name: 'Lantern Pictures', cls: 'medium', start: 28 }, WING: { name: 'Meridian Air', cls: 'medium', start: 47 },
  GENE: { name: 'Helix Bio', cls: 'wild', start: 9 }, COIN: { name: 'Bitledger', cls: 'wild', start: 31 },
};

// Mood runs 0 to 100 and drifts down daily. Each evening has EVENING_HOURS to spend.
export const MOOD = { start: 60, drift: 6, high: 70, bonus: 0.05, low: 25, penalty: 0.15 };
// Below `below` mood, stress climbs by base to base+more a night; at `calm` or better it heals. At 100 you die.
export const STRESS = { below: 30, base: 2, more: 6, calm: 50, heal: 4, warn: [45, 75], idle: 7, debtShare: .5, gamble: 18,
  caught: { mood: 25, stress: 30, cap: 90 } }; // a bust: straight onto stress, but never past `cap`, so it cannot kill in one night
export const SHARK = { lend: 1.25, float: 300, back: 1.5, weeks: 4 }; // lends 1.25x the debt plus a float, wants 1.5x that back
/** Someone you may meet from Local face up. bond runs 0 to 100 and fades nightly; at 0 they go. */
export const FAMILY = {
  level: 1, mood: 40, start: 50, ready: 50, warn: 25, fade: 2, low: 3, slipped: 6, breakup: 18, divorce: 35, tax: .5, income: .1, kidTax: .1, estate: .4,
  chance: { out: .3, gym: .15, seen: .35, stroll: .2 },
  names: { f: ['Elena', 'Simone', 'Nadia', 'Camille', 'Vera', 'Talia', 'Margot', 'Imani', 'Renata', 'Yuki'], m: ['Marcus', 'Theo', 'Rafael', 'Idris', 'Anton', 'Desmond', 'Luca', 'Kenji', 'Emil', 'Callum'] },
  kids: ['Micah', 'Rowan', 'Zoe', 'August', 'Nina', 'Felix', 'Iris', 'Jonah', 'Mara', 'Silas'],
  looks: { skin: ['#e8c3a6', '#d9a47c', '#bd8257', '#94603b', '#6b4229', '#452a1c'], hairColor: ['#15110f', '#33211a', '#5b3a24', '#94693a', '#7c2f1d'], top: ['#23282c', '#5a1c1a', '#2b3f38', '#26354a', '#6a4a2f', '#8a7a5f'],
    build: { f: ['lean', 'curvy'], m: ['lean', 'broad'] }, hair: { f: ['waves', 'long', 'bob', 'updo', 'afro', 'locs'], m: ['crop', 'slick', 'afro', 'locs', 'buzz', 'waves'] }, extra: { f: ['none', 'glasses', 'earrings'], m: ['none', 'stubble', 'beard', 'moustache', 'glasses'] } },
  lines: { out: ['took the stool next to yours and stole an olive.', 'is the only other person here not looking at a phone.', 'beat you to the last table, then offered you half of it.'], gym: ['asks if you are done with that bench. You are now.', 'has been counting your reps, badly.'], seen: ['was seated beside you, and is also bored of the speeches.', 'heard who you were an hour ago and came over anyway.'], stroll: ['is waiting for the same light to change.', 'just dropped a bag of oranges at your feet.', 'asks you for directions, then for your name.'] },
};
export const EVENING_HOURS = 3;
/** `hours` out of an evening (0 takes all that is left), each once a night. `stress` is how much comes off. `away` ones are listed under Go out. `weekly` ones work once a week and do far more. */
export const EVENINGS = {
  cook:   { name: 'Cook a proper meal', hours: 1, cost: 15, mood: 4, stress: 1, line: 'Garlic, butter, the good pan. It came out right.' },
  film:   { name: 'Watch a film', hours: 1, cost: 0, mood: 3, stress: 2, line: 'An old heist film. They always forget the driver.' },
  read:   { name: 'Read', hours: 1, cost: 0, mood: 2, stress: 3, line: 'Forty pages, and not one thought about work.' },
  record: { name: 'Put a record on', hours: 1, cost: 0, mood: 4, stress: 1, line: 'Side A, then side B, with the lights off.' },
  bath:   { name: 'Long hot bath', hours: 1, cost: 0, mood: 1, stress: 4, line: 'You stayed in until the water went cold.' },
  train:  { name: 'Train at home', hours: 1, cost: 0, mood: 2, stress: 3, line: 'Push-ups on the rug until your arms gave out.' },
  pet:    { name: 'Play with pet', hours: 1, cost: 0, mood: 5, stress: 2, pet: true, line: 'Good company, no questions asked.' },
  kid:    { name: 'Bedtime story', hours: 1, cost: 0, mood: 5, stress: 2, kid: true, line: 'One more page, then another. Out cold by the third.' },
  fire:   { name: 'Sit by the fire', hours: 1, cost: 0, mood: 4, stress: 4, home: 2, line: 'A log on, a glass poured, nobody talking.' },
  pool:   { name: 'Swim in the pool', hours: 1, cost: 0, mood: 5, stress: 5, home: 3, line: 'Twenty slow lengths with the city lit up below.' },
  gym:    { name: 'Gym', away: true, hours: 2, cost: 12, mood: 8, stress: 5, social: true, line: 'An hour with the heavy bag. Head clear.' },
  stay:   { name: 'Stay in together', hours: 2, cost: 0, mood: 7, stress: 4, bond: 5, partner: true, social: true, line: 'Takeaway, the sofa, and a film you both talked through.' },
  date:   { name: 'Date night', away: true, hours: 3, cost: 'date', mood: 14, stress: 5, bond: 14, partner: true, social: true, line: 'A long dinner. Neither of you checked the time.' },
  out:    { name: 'Night out', away: true, hours: 3, cost: 45, mood: 15, stress: 4, social: true, line: 'Two drinks became four. Worth it.' },
  rest:   { name: 'Early night', hours: 0, cost: 0, mood: 5, stress: 3, line: 'A whisky, an old film, asleep by ten.' },
  call:   { name: 'Call family', hours: 1, cost: 0, mood: 16, stress: 10, weekly: true, social: true, line: 'An hour on the phone with family. It helped.' },
  doctor: { name: 'See a doctor', hours: 1, cost: 150, mood: 5, stress: 35, weekly: true, line: 'Pills, a lecture, and a slower pulse.' },
  spa:    { name: 'Massage and steam', hours: 2, cost: 120, mood: 18, stress: 25, weekly: true, line: 'An hour under someone’s elbows, then steam until you forgot your name.' },
  cards:  { name: 'Poker with friends', hours: 3, cost: 60, mood: 28, stress: 14, weekly: true, social: true, line: 'Small stakes, loud table. Nobody left before two.' },
  fish:   { name: 'Fish off the pier', hours: 3, cost: 0, mood: 16, stress: 22, weekly: true, line: 'Caught nothing. Did not matter.' },
  dinner: { name: 'Throw a dinner', hours: 3, cost: 250, mood: 35, stress: 18, bond: 8, weekly: true, social: true, line: 'Eight people round your table, and every plate came back empty.' },
  away:   { name: 'Weekend away', hours: 3, cost: 600, mood: 45, stress: 45, bond: 12, weekly: true, weekend: true, social: true, line: 'A room by the sea, and your phone in a drawer.' },
  chef:   { name: 'Private chef', hours: 2, cost: 5000, mood: 35, stress: 35, bond: 8, weekly: true, home: 4, line: 'Seven courses at your own table, and somebody else washed up.' },
};
// Things that happen. Each choice: label, cash, mood, and optionally pet or need (cash you must hold).
export const EVENTS = {
  late:     { partner: true, text: '{p} booked a table for eight. It is ten past, and you are nowhere near it.', a: ['Drop everything and go', -60, 4, { bond: 8 }], b: ['Send an apology', 0, -3, { bond: -10 }] },
  parents:  { partner: true, text: '{p} wants you to meet the family this weekend.', a: ['Bring good wine, $80', -80, 5, { bond: 12 }], b: ['Say you are busy', 0, 2, { bond: -10 }] },
  receipt:  { partner: true, text: '{p} found a casino receipt in your coat and left it on the table, face up.', a: ['Talk it through', 0, -4, { bond: 5 }], b: ['Laugh it off', 0, 0, { bond: -9 }] },
  cat:      { once: true, noPet: true, text: 'A scruffy cat has followed you home three nights running. It is on the step again.', a: ['Let it in', 0, 15, { pet: 'cat' }], b: ['Shut the door', 0, -6] },
  dog:      { once: true, noPet: true, text: 'The shelter is full. One old dog has been there a year, and it is looking at you.', a: ['Adopt it for $60', -60, 18, { pet: 'dog' }], b: ['Walk on', 0, -5] },
  friend:   { max: 3, text: 'Your oldest friend is short on rent and hates asking.', a: ['Lend $100', -100, 12], b: ['Say you can’t', 0, -8] },
  wallet:   { max: 3, text: 'There is a wallet on the bus seat with $140 in it, and an address.', a: ['Return it', 20, 10], b: ['Keep the cash', 140, -12] },
  tyre:     { max: 3, text: 'Flat tyre, pouring rain, no spare.', a: ['Pay for a tow, $85', -85, 0], b: ['Fix it yourself', -15, -12] },
  birthday: { once: true, text: 'Another birthday. Nobody at work has noticed.', a: ['Dinner with friends, $70', -70, 20], b: ['One drink, alone', -6, 3] },
  tooth:    { max: 3, text: 'That tooth is not going to fix itself.', a: ['Dentist, $120', -120, 4], b: ['Chew on the other side', 0, -14] },
  busker:   { text: 'A busker is playing the song from your first summer in this town.', a: ['Drop in $5', -5, 9], b: ['Keep walking', 0, -1] },
  overtime: { max: 3, text: 'Someone needs a sofa carried up four floors, cash in hand.', a: ['Do it for $60', 60, -6], b: ['Rest instead', 0, 5] },
  phone:    { max: 3, text: 'You dropped your phone. The screen is a spider web.', a: ['Repair it, $90', -90, 2], b: ['Live with it', 0, -9] },
  cover:    { min: 3, text: 'A magazine wants you on its cover. The writer has a reputation.', a: ['Do the shoot', 0, 8, { buzz: .06 }], b: ['Stay private', 0, 3] },
  coworker: { min: 2, text: 'Someone from your first job is two tables over, pretending not to have seen you.', a: ['Pick up their bill, $400', -400, 12], b: ['Nod, and leave it', 0, -6] },
  roof:     { min: 3, text: 'The school on your old street needs a new roof before winter.', a: ['Pay for it, $50,000', -50000, 15, { buzz: .06 }], b: ['Send your regrets', 0, -6] },
  rumour:   { min: 4, text: 'A columnist is asking where your first hundred thousand came from.', a: ['Take them to lunch', -900, -2, { buzz: .04 }], b: ['Say nothing', 0, -10] },
};
export const PET_COST = 12;
/** Followers gained per post, and sponsors. Each deal pays its bonus once and replaces the last weekly fee. */
export const PAGE = {
  safe: [3, 8], risky: [15, 25], boom: [500, 1000], viral: .1, caught: .5, max: 1e9,
  share: { safe: [.003, .006], risky: [.005, .008], boom: [.03, .06] }, // on top of the flat gain, a share of the followers you already have
  fineWeeks: 2, // the operation's fine lands on this many Sundays
  deals: [
    { at: 100, bonus: 1000, weekly: 100, brand: 'Nightshift Energy' }, { at: 1000, bonus: 5000, weekly: 200, brand: 'Corvo Denim' }, { at: 2500, bonus: 10000, weekly: 300, brand: 'Halden Audio' },
    { at: 5000, bonus: 10000, weekly: 400, brand: 'Marlow Spirits' }, { at: 10000, bonus: 10000, weekly: 500, brand: 'Aurelia Watches' },
    { at: 100000, bonus: 1e6, weekly: 50000, brand: 'Vantage Motors' }, { at: 1000000, bonus: 5e7, weekly: 2e6, brand: 'Solenne' },
  ],
  lines: {
    safe: ['Coffee, black. Street, empty. Good morning.', 'Same walk home, better light.', 'Cooked something. It was nearly good.', 'New shoes, old pavement.', 'Rain on the window, record on low.', 'Leg day. Send help.', 'Found a diner that still does pie.', 'Sunday face on a weekday.'],
    risky: ['Counting all night. Do not ask.', 'Office views tonight.', 'They said get a real job.', 'Cash only.', 'Three phones and none of them for you.', 'Big delivery. Say nothing.'],
  },
};

// Boxing. `str` is an opponent's rating, against the average of your three (0 to 100). `fans` and `purse` are for a points win.
const rung = (name, wins, str, purse, fans, motion) => ({ name, wins, str, purse, fans, motion });
export const BOX = {
  start: 8, gain: 1.15, hours: 1, auto: .5, // auto: what a session counts for when you skip its game
  styles: [{ name: 'Brawler', line: 'Swings all night. Slip and make them pay.', punch: .46, feint: .05 }, { name: 'Boxer', line: 'By the book: a bit of everything.', punch: .32, feint: .1 }, { name: 'Trickster', line: 'Half of it is bluff. Watch the colour of the glove.', punch: .26, feint: .26 }, { name: 'Speedster', line: 'Openings close fast.', punch: .3, feint: .08, open: .8 }],
  drills: { speed: { name: 'Mitts', stat: 'Speed', play: [['spar', 'mitts'], ['lamps', 'board'], ['rope', 'skip']] }, power: { name: 'Heavy bag', stat: 'Power', play: [['spar', 'bag'], ['combo', 'call'], ['pump', 'blitz']] }, guard: { name: 'Slip line', stat: 'Guard', play: [['spar', 'slip'], ['flick', 'weave'], ['lamps', 'board']] } },
  tiers: [rung('Back rooms', 3, [6, 13], 300, 15, 1), rung('Amateur card', 3, [13, 23], 600, 50, 3), rung('Club pro', 3, [24, 34], 1800, 150, 6), rung('Regional', 3, [35, 45], 6000, 500, 12), rung('National', 3, [46, 56], 25000, 1500, 24), rung('World top ten', 3, [57, 67], 100000, 5000, 42), rung('Title shot', 1, [74, 74], 1e6, 25000, 60)],
  champ: { str: 74, rise: .5, purse: 5e5, grow: 1.07, fans: 10000, motion: 85, per: 3, max: 75 }, // each defence: a better opponent, a bigger purse
  fix: { tier: 2, chance: .2, pay: 3, caught: .12, fine: .5, ban: 4 }, // a fixer's offer to lose: `pay` times the purse in dirty cash; caught costs a share of it, a mark on the record and weeks out
  trainer: { cost: 15000, score: .75 }, // one payment, for good: trains your weakest side every night you do not
  cross: { days: [2, 4], str: [24, 8], base: 14, hold: .6, take: 1.5, hurt: 22, mood: 20, stress: 20, quiet: 12 }, // take the bribe and win: they come within days, and no fixer calls for `quiet` weeks
  names: ['Dutch Varga', 'Silas Orne', 'Bishop Kade', 'Manny Roque', 'Tull Brannigan', 'Ezra Pike', 'Iron Lou Castell', 'Teo Marchetti', 'Gus Halloran', 'Niko Brandt', 'Quill Osei', 'Rafe Dumont', 'Sonny Achterberg', 'Cass Obuya', 'Milo Trask', 'Big Wen Sorrel'],
};

// The tables lean 2.5 to 3% to the player (war far more, see WAR). `zero`: when roulette lands on 0, every other bet comes back times this.
// `natural`, `player`, `banker`, `tie`: total returned per $1. `rakeback`: share of a losing week paid back on Monday.
/** Total returned per $1 when a number you bet comes up: 48 to 1 on a 1 in 37 chance, a 32% edge. */
export const NUMBER = 49;
export const ODDS = { zero: 2, natural: 3.25, player: 2.09, banker: 2.03, tie: 10.8, rakeback: .2 };
/** War is an honest flip, about 1% to the player. With the tester's code on, it is won `win` of the time and pays `pays` to 1. */
/** Casino war: how often the player wins, and what it pays. */
export const WAR = { win: .6, pays: 1 };
/** Win more than this many table limits in one night and the casino stops dealing to you until tomorrow. */
export const WATCH = 40;
/** The high-limit room. A card takes this many bets and this many table limits' worth of betting. Inside, limits are `bet` times higher, and card holders may win `watch` times more in a night. */
export const HIGH = { rounds: 100, limits: 40, bet: 5, watch: 2.5 };
/** Fight cards and other main events come round every this many days. */
export const EVERY = 5;
export const CHEAT = { code: 'HIGHCARD', win: .75, pays: 100 };
export const SLOT = { // weights per 20-stop reel; `pay` (three alike) and `pair` (exactly two, anywhere) are the total returned per $1. Returns 102.6%, and 51% of spins win.
  symbols: [
    { id: 'seven', weight: 1, pay: 450, pair: 5 }, { id: 'bar', weight: 2, pay: 75, pair: 2 }, { id: 'bell', weight: 3, pay: 26, pair: 1.5 },
    { id: 'plum', weight: 4, pay: 10, pair: 1.25 }, { id: 'lemon', weight: 5, pay: 3, pair: 1.2 }, { id: 'cherry', weight: 5, pay: 3, pair: 1.2 },
  ],
};

// ---- power. Politics opens at `worth` and Motion `level`, and stays open. Costs are a share of what you are worth, never under `floor`.
export const POLITICS = {
  worth: 1e9, level: 6, floor: 1e7, max: 100, fame: 100000, // followers that add a point a week
  donate: { cost: .004, gain: 2 }, gala: { cost: .006, gain: 2, mood: 8 },
  vote: { base: .45, per: .004, push: .15, pushCost: .01, cost: .03, weeks: 1, gain: 5, best: .95 },
  ranks: [[0, 'Outsider'], [15, 'Donor'], [35, 'Insider'], [65, 'Power broker'], [100, 'Kingmaker']],
  gift: { chance: .22, gap: 3, thing: .03, firm: .02, cash: .004, from: ['A grateful contractor', 'A shipping family', 'A minister’s brother', 'A bank you have never used', 'An old rival, now a friend'] },
  expunge: { base: .05, per: .01, max: .12 },
  accuse: { chance: .16, cost: .006, sticks: .5, lose: 10, lines: ['A former driver says he remembers what was in the boxes.', 'A retired detective is shopping a book with your name in it.', 'Someone has a photograph from the old days, and a price.', 'A cousin of a cousin wants to talk to the papers about your first hundred thousand.', 'A blogger has found the lock-up. The rent was in your name.'] },
};
/** `need` is the influence it takes to bring one. Three passed laws open the presidency. */
export const LAWS = {
  contracts: { name: 'State contracts', need: 0, does: 'Your companies never have a slow week or a strike again.' },
  credit: { name: 'Cheap credit act', need: 0, does: 'Your loans and credit line cost half the interest.' },
  gaming: { name: 'Gaming licence act', need: 0, does: 'Every casino takes five times the bet from you.' },
  tax: { name: 'Company tax cut', need: 25, does: 'Tax on company profits drops from 20% to 10%.' },
  estate: { name: 'Estate tax repeal', need: 25, does: 'An heir keeps all of your cash.' },
  press: { name: 'Privacy act', need: 25, does: 'Accusers come half as often and settle for half as much.' },
  boom: { name: 'Deregulation act', need: 45, does: 'Every company you own earns 40% more.' },
  trust: { name: 'Antitrust repeal', need: 45, does: 'You can own ten of each company instead of five.' },
};
/** The race. `start` polls and `cost` depend on the record: clean, expunged, or still open. */
export const RACE = {
  laws: 3, weeks: 4, records: { clean: { cost: .03, polls: 72 }, expunged: { cost: .08, polls: 40 }, open: { cost: .18, polls: 28 } },
  rally: { max: 3, gain: 1.5, hours: 2 }, ads: { cost: .008, gain: 3 }, drift: 3, // a rival gains 0 to `drift` points a week
  lose: 25,
  asks: [
    { text: 'The moderator asks what you would cut first.', a: 'Name it, to their face', b: 'Promise a review' }, { text: 'A miner’s widow asks if you have ever been cold.', a: 'Tell her about the walk-up', b: 'Thank her for coming' },
    { text: 'Your rival calls you a gambler, on air.', a: 'Offer them odds', b: 'Smile and move on' }, { text: 'A union wants a promise in writing by tonight.', a: 'Sign it', b: 'Send your deputy' }, { text: 'A paper asks to see where the money came from.', a: 'Invite them in', b: 'Point to the laws you passed' },
  ],
  bold: { p: .6, up: 6, down: -4 }, safe: 1,
};
// ---- the world. `str` is a country's strength and also its weight on the map. `by` lists who can reach whom.
const land = (name, str, by) => ({ name, str, by });
export const HOMELAND = 'Corvane';
export const LANDS = {
  bell: land('Bellmere', 16, ['home', 'eska']), eska: land('Eskarra', 24, ['home', 'bell', 'morv']), doru: land('Doruna', 32, ['home', 'morv', 'ilva', 'pent']), morv: land('Morvain', 44, ['eska', 'doru', 'home', 'khar']),
  pent: land('Pentara', 36, ['doru', 'tama']), tama: land('Tamarra', 54, ['pent', 'orse', 'ilva']), orse: land('Orsend', 70, ['tama', 'vesh']),
  ilva: land('Ilvany', 62, ['doru', 'khar', 'soll', 'vesh', 'tama']), khar: land('Kharos', 84, ['morv', 'aste', 'ilva', 'soll']), soll: land('Sollande', 100, ['aste', 'quil', 'vesh', 'ilva', 'khar']),
  vesh: land('Veshti', 92, ['soll', 'quil', 'ilva', 'orse']), quil: land('Quillon', 135, ['aste', 'soll', 'vesh']), aste: land('Astermark', 170, ['khar', 'soll', 'quil']),
};
// A villa in each country: dearer than anything near its price at home, and it rents better.
const VILLA = { bell: 'Harbor townhouse', eska: 'Moor lodge', doru: 'Works director’s flat', pent: 'Lemon house', morv: 'Forest rectory', tama: 'Plantation house', ilva: 'White apartment', orse: 'Boathouse', khar: 'Walled garden', vesh: 'Party dacha', soll: 'Bay villa', quil: 'Glass penthouse', aste: 'Winter palace, a wing' };
for (const [id, name] of Object.entries(VILLA)) { const k = LANDS[id].str / 16, down = Math.round(90000 * k ** 2.7 / 5000) * 5000; PROPS['v_' + id] = { name, land: id, value: down * 4, down, rent: Math.round(down * .029 / 50) * 50, upkeep: Math.round(down * .003 / 10) * 10, breaks: .03, repair: Math.round(down * .04 / 100) * 100 }; }
export const WORLD = {
  army: 30, approval: 60, orders: 3, more: [.3, .6], // an extra order at each of these shares of world power
  lend: { held: .22, client: .16, ally: .14 }, count: { held: 1, client: 1, ally: .4 },
  court: { cost: .001, gain: [6, 12] }, ally: { rel: 70, alarm: -4 }, agents: { cost: .002, hit: .15, seen: .25, rel: -20, alarm: 6 },
  buy: { cost: .0012, rel: 65, friend: .7, alarm: 13 }, invade: { approval: -6, alarm: 17, rel: -5 },
  build: { cost: .004, gain: 4 }, speak: { gain: 8 }, works: { cost: .004, gain: 6 }, // approval
  war: { swing: 65, luck: 42, wear: .04, theirs: .06, approval: -2, battle: { low: -10, span: 26, army: .04 }, weeks: 10, win: 10, lose: -15, rout: .3, left: .6 },
  calm: 1.5, tired: 1, grow: .005, coalition: { alarm: 55, p: .3, second: .4, vent: 30 }, revolt: { low: .02, high: .003, line: 50 },
  tribute: .00002, titles: [[0, 'President'], [.15, 'Regional power'], [.4, 'Superpower'], [.7, 'Hegemon'], [1, 'Ruler of the world']],
};
// What comes after ruling everything. `earns` is dollars a week for each point of a country's strength.
export const ERA = {
  share: .005, keep: 1e8, earns: 2e9, home: 100, grow: .002, swing: .03,
  fund: { weeks: 3, gain: .05, what: ['a children’s hospital', 'a railway', 'clean water for a province', 'four hundred schools', 'a sea wall', 'a university', 'a power grid that works'] },
  age: { warn: 104, from: 110, p: .02 }, // weeks since the order began, or since an heir took over
  chains: { weeks: [3, 5], pay: 10, signs: [['The first week', 'Nobody cheered. The factories run all night now, and the streets are very quiet.'], ['Songs after curfew', 'The same song in thirteen countries, always from somewhere the soldiers cannot find.'], ['The soldiers look away', 'A garrison was ordered to fire on Tuesday. It did not.'], ['Fires in the south', 'Three palaces are burning. The generals have stopped sending reports.']] },
};
// Choices that reach the desk. Effects: money (share of what you were worth on election day), approval, alarm, army, rel (with everyone).
export const AFFAIRS = [
  { text: 'A tanker has split open off the south coast. The fishing towns are watching you.', a: ['Pay for all of it', { money: -.002, approval: 8 }], b: ['Blame the owner', { approval: -6 }] },
  { text: 'A general wants to hold exercises within sight of the border.', a: ['Let the tanks roll', { army: 6, alarm: 9 }], b: ['Keep them in barracks', { army: -2, rel: 3 }] },
  { text: 'Three neighbours ask you to host a peace summit.', a: ['Host it, and pay', { money: -.002, rel: 8, alarm: -8 }], b: ['Send a deputy', { rel: -3 }] },
  { text: 'A quarter of a million people are in the square, and they are not cheering.', a: ['Walk out and talk to them', { approval: 7, alarm: -2 }], b: ['Clear the square', { approval: -10, army: 3 }] },
  { text: 'An arms maker offers you the first of something new.', a: ['Buy the lot', { money: -.003, army: 10, alarm: 6 }], b: ['Not on my watch', { approval: 3 }] },
  { text: 'Your spies have recorded a rival leader saying what they think of you.', a: ['Play it on the news', { approval: 6, rel: -5, alarm: 4 }], b: ['Send them the tape', { rel: 5 }] },
  { text: 'The harvest failed in two provinces.', a: ['Open the reserves', { money: -.003, approval: 7 }], b: ['Prices will settle', { approval: -9 }] },
  { text: 'A border village has voted to join you. Nobody asked it to.', a: ['Welcome them', { approval: 5, alarm: 8 }], b: ['Hand it back', { approval: -4, rel: 6 }] },
];

// The pawn shop lends less than a sale would pay, so it is only ever for things you want back. The agency's push counts as so many safe posts.
export const PAWN = { lend: .45, owe: .55, days: 14, bargain: .75, top: 5e6 }, AGENCY = { cost: 300, per: .15, posts: 12 };
