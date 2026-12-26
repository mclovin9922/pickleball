// The other streets: two districts and a prison road down the line from your own town, an airport, and thirteen countries.
/** The order things stand in, and what is across the road. Letters as in plan.js. */
const ROWS = {
  shore: ['terminal B hotel h B market tavern G hall B villas _ freight B', 1], climb: ['terminal h hotel B G hall B market h tavern B villas G B freight', 0], square: ['terminal B market hotel G* hall B tavern h B villas B _ freight', 0],
  oasis: ['terminal B market G tavern B hotel B hall h G villas B freight', 0], canal: ['terminal hotel B ~ hall B tavern market B ~ villas h B freight', 0],
};
/** plan, mirrored, open ground, sea, trees, how often it rains, whether it is always winter, and what the houses are made of. */
const c = (plan, turn, ground, sea, trees, rain, snow, walls, roofs, tall = 270) => ({ plan, turn, ground, sea, trees, rain, snow, walls, roofs, tall });
const B = 'brick', D = 'boards', S = 'slate', G = 'gable', F = 'flat';
export const CLIMES = {
  bell: c('shore', 0, '#6f7a5c', '#46606a', ['tree', 'tree', 'pine'], .8, 0, [['#7a3f34', B], ['#5f4a44', B], ['#8a5240', B], ['#4f5a64', B]], [S, S, F]),
  eska: c('climb', 0, '#7f7a5a', '#4c6a70', ['pine', 'tree', 'hedge'], .5, 0, [['#8c8a80', B], ['#a39c8a', B], ['#6f6a62', B], ['#b0a48c', D]], [S, G, S], 230),
  doru: c('canal', 0, '#77756a', '#4e5652', ['bare', 'tree', 'bare'], .35, 0, [['#5c5552', B], ['#6f5f52', B], ['#4a4a50', B], ['#7a5a48', B]], [F, F, S], 340),
  pent: c('square', 0, '#a39a62', '#4f7f86', ['tree', 'palm', 'tree'], .1, 0, [['#d8a878', D], ['#e2c9a0', D], ['#c9826a', D], ['#e6dcc0', D]], [G, G, F]),
  morv: c('climb', 1, '#56694c', '#4c6a70', ['pine', 'pine', 'pine'], .45, 0, [['#6a4a34', D], ['#80603f', D], ['#54463a', D], ['#8a8070', B]], [G, G, G], 230),
  tama: c('shore', 1, '#6d9458', '#4a8f92', ['palm', 'palm', 'tree'], .55, 0, [['#4f9088', D], ['#d98a5a', D], ['#e0c060', D], ['#b85a6a', D]], [G, F, G], 210),
  ilva: c('square', 1, '#8a9c78', '#5a8288', ['tree', 'tree', 'hedge'], .15, 0, [['#ece6d8', D], ['#dcdcd4', D], ['#cfd6d4', D], ['#e8ddc8', D]], [S, F, S], 320),
  orse: c('shore', 0, '#7a7f74', '#3f565e', ['pine', 'bare', 'pine'], .4, 0, [['#8f3a30', D], ['#c39a4e', D], ['#4f6a78', D], ['#e2dccb', D]], [G, G, S], 210),
  khar: c('oasis', 0, '#c4a56c', '#4f8a88', ['palm', 'palm', 'palm'], 0, 0, [['#d2ac74', D], ['#c0935c', D], ['#dcc08e', D], ['#b88658', D]], [F, F, F], 250),
  vesh: c('canal', 1, '#87876e', '#4c6068', ['tree', 'bare', 'tree'], .25, 0, [['#b7b0a0', D], ['#a09a8c', B], ['#8f4a40', B], ['#c4bba6', D]], [F, F, F], 400),
  soll: c('oasis', 1, '#8fa468', '#4a96a0', ['palm', 'palm', 'tree'], .05, 0, [['#efe6d2', D], ['#e8c4b0', D], ['#cfe0d8', D], ['#e6d49c', D]], [F, G, F], 270),
  quil: c('canal', 0, '#7c8a7a', '#48707c', ['tree', 'tree', 'tree'], .3, 0, [['#46606c', 'stripe'], ['#3a4654', 'stripe'], ['#5a7078', 'stripe'], ['#33404a', 'stripe']], [F, F, F], 460),
  aste: c('square', 0, '#d3d3c8', '#6a8490', ['pine', 'bare', 'pine'], 0, 1, [['#c9b48c', D], ['#b8c4c4', D], ['#a86a5a', D], ['#8fa0ac', D]], [S, S, F], 320),
};
const ids = Object.keys(CLIMES);
/** The two districts up and down the road have houses and weather of their own too. */
export const DISTRICTS = {
  capital: c('', 0, '#86946e', '#5a8288', ['tree', 'tree', 'hedge'], .2, 0, [['#e6dfcf', B], ['#d3ccba', B], ['#c2bfb4', B], ['#ded2ba', B]], [S, F, S], 340),
  harbour: c('', 0, '#6b6f62', '#2f4550', ['bare', 'hedge', 'bare'], .55, 0, [['#5f6a6c', D], ['#7a4a3a', B], ['#4a5558', D], ['#8a6a48', D]], [F, G, F], 230),
};
/** A street in the shape plan.js wants, or undefined. Numbers above ten keep the drawings apart from the towns'. */
export function zone(id) {
  if (id === 'airport') return { n: 11, name: 'The airport', sort: 'field', ground: '#7d8464', tint: '#7d8464', home: 'terminal', bare: true, big: 0, TOP: 300, runway: 366, row: '_ hangar _ _ terminal _ canteen _', exits: { left: 'capital', right: 'town' } };
  if (id === 'prison') return { n: 12, name: 'The prison road', sort: 'field', ground: '#7a7a62', tint: '#7a7a62', home: 'visitors', bare: true, big: 0, fence: 408, row: '_ visitors _ gaol _ bail _', exits: { left: 'harbour' } };
  if (id === 'capital') { const q = DISTRICTS[id]; return { n: 13, name: 'The Capital', sort: 'field', ground: q.ground, tint: q.ground, trees: q.trees, rain: q.rain, home: 'cityhall', few: true, clime: id, big: 7, row: 'club B G gala B courthouse G* cityhall G* precinct B _ B', exits: { right: 'airport' } }; }
  if (id === 'harbour') { const q = DISTRICTS[id]; return { n: 14, name: 'The Harbour', sort: 'field', ground: q.ground, tint: q.ground, sea: q.sea, trees: q.trees, rain: q.rain, home: 'docks', few: true, clime: id, big: 6, row: 'B fishmkt B _ _ docks _ B blackmkt h marina B _ lighthouse', exits: { left: 'town', right: 'prison' } }; }
  const q = CLIMES[id]; if (!q) return; const [row, sea] = ROWS[q.plan]; return { row: q.turn ? row.split(' ').reverse().join(' ') : row, big: 7, n: 20 + ids.indexOf(id), name: id, sort: 'field', ground: q.ground, tint: q.ground, sea: q.sea, shore: sea, trees: q.trees, rain: q.rain, winter: q.snow, home: 'terminal', few: true, clime: id, exits: {} };
}
