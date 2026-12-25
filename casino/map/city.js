// The plan of a city and its province: what stands where, what it is called and what it costs. Nothing here draws.
export const N = 16; // tiles along one side
export const plotAt = (id) => { const px = id % 6, py = Math.floor(id / 6), at = (p) => 5 * Math.floor(p / 2) + 1 + 2 * (p % 2); return { px, py, x: at(px), y: at(py) }; };
/** Where you stand to use a plot: the road at its open side, or null when it has none. */
export const doorOf = (id) => { const p = plotAt(id); return p.py % 2 ? [p.x + 1, p.y + 2.5] : p.px % 2 ? [p.x + 2.5, p.y + 1] : null; };
export const rng = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export const LANDS = {
  bell: { name: 'Bellmere', line: 'Rain, docks and long memories.', good: 'Property costs 20% less', bad: 'Police on every corner', provinces: ['Low Harrow', 'Saltmarsh', 'Grey Quays'], sky: 'rain', tree: 'oak', wet: 1,
    fog: '#07161d', moon: '#9fd6e6', moonI: 1.9, hemi: ['#2f6677', '#24141c'], hemiI: 1.5, ground: '#2a4038', walls: ['#8c3f30', '#6f3a38', '#a8663f', '#4d5a5e'], roof: '#2c3a40', lit: ['#ffb14d', '#ffd08a', '#ff8d3a'], neon: ['#2ff0dc', '#ff3b52', '#ffb03a'], grade: '#dff4f2' },
  khar: { name: 'Kharos', line: 'Heat, dust and card games that never close.', good: 'Casinos take double the bet', bad: 'Everything costs more to run', provinces: ['Red Basin', 'Dun Vell', 'Sand Gate'], sky: 'dust', tree: 'cactus', wet: .5,
    fog: '#151a36', moon: '#ffa566', moonI: 2.5, hemi: ['#4a6fb0', '#3a2230'], hemiI: 1.8, ground: '#96704e', walls: ['#d99a5e', '#b9693f', '#e6bd84', '#8f4a3a'], roof: '#5a4048', lit: ['#ffc25a', '#ffe0a0', '#ff7a3c'], neon: ['#ff4f7a', '#37e6c8', '#ffc83a'], grade: '#fff0e0' },
  tama: { name: 'Tamarra', line: 'Palms, music and boats with no lights on.', good: 'Smuggling pays half again', bad: 'Rivals raid more often', provinces: ['Costa Verra', 'Palmera', 'The Lagoons'], sky: '', tree: 'palm', wet: .9,
    fog: '#0c1838', moon: '#ff9fc6', moonI: 2.2, hemi: ['#2f7f9f', '#3a1440'], hemiI: 1.7, ground: '#1f5a4c', walls: ['#e58a84', '#58b3aa', '#f0c98a', '#8a6fb0'], roof: '#3d2f5a', lit: ['#ffb765', '#ffd9a0', '#ff7fb0'], neon: ['#ff3fa4', '#28e8ff', '#ffd03a'], grade: '#fbeaff' },
  aste: { name: 'Astermark', line: 'Snow, steel and very old money.', good: 'Companies earn a quarter more', bad: 'Land costs double', provinces: ['Norrhold', 'Icefall', 'Upper Varn'], sky: 'snow', tree: 'fir', wet: .75, snow: true,
    fog: '#0e1a34', moon: '#cfe2ff', moonI: 2.2, hemi: ['#5579b8', '#1c1a30'], hemiI: 1.6, ground: '#a9bdd6', walls: ['#5d6b80', '#7a4f52', '#8b8072', '#43506a'], roof: '#c9d9ee', lit: ['#ffb95a', '#ffdca0', '#ff9a4a'], neon: ['#ffce54', '#ff4a4a', '#6fd0ff'], grade: '#eaf2ff' },
};
export const CITIES = [['The Flats', 1], ['Midtown', 1.7], ['Riverside', 1.3], ['The Heights', 1.2], ['Crown Point', 2.3], ['The Island', 1.5]];
export const TRADE = { drugs: ['The drug trade', '#9c5bd0', 'lab'], land: ['Real estate', '#36a59b', 'duplex'], rackets: ['The rackets', '#cf4335', 'chop'], firms: ['Business', '#e0a33d', 'shop'] };
export const KINDS = {
  home: ['Your apartment', 'home'], casino: ['The casino', 'casino'], work: ['Work', 'work'], bank: ['The exchange', 'bank'], gym: ['The gym', 'box'], property: ['Property office', 'property'], crime: ['Unit 9', 'crime'], hq: ['Headquarters'], palace: ['Government House'],
  truck: ['Food truck', '', 20000, 700], shop: ['Corner store', '', 35000, 900], duplex: ['Duplex', '', 60000, 1100], chop: ['Chop shop', '', 30000, 1500], lab: ['Grow house', '', 45000, 2400], lot: ['Empty lot'],
};
export const LOOKS = { flats: 'Apartments', tower: 'Tower', park: 'Park', fountain: 'Fountain', statue: 'Statue of you', villa: 'Villa' };

// ---- the province: six cities on one piece of land
export const JOINTS = [[0, 0], [5.200, -.5], [10.300, .4], [15.500, -.2], [-.6, 5.300], [4.800, 5.700], [10.600, 5], [16, 5.600], [.4, 11], [5.500, 10.500], [10, 11.200], [15.300, 10.600]];
export const SEATS = [[2.500, 7.900], [7.700, 8.100], [2.300, 2.600], [7.800, 2.500], [13, 2.700], [13, 8]];
export const REGION = [[4, 5, 9, 8], [5, 6, 10, 9], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [6, 7, 11, 10]];
export const inside = (i, x, y) => { let hit = false; const q = REGION[i].map((k) => JOINTS[k]); q.forEach((a, n) => { const b = q[(n + 3) % 4]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }); return hit; };
