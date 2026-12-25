// The plan of a city and its province: what stands where, what it is called and what it costs. Nothing here draws.
export const rng = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Each country has its own weather, stone and hour of the day.
export const LANDS = {
  bell: { name: 'Bellmere', line: 'A harbour, a hill, and rain on both.', good: 'Property costs 20% less', bad: 'Police on every corner', provinces: ['Low Harrow', 'Saltmarsh', 'Grey Quays'], sky: 'rain', tree: 'oak', wet: .55, mist: .34,
    fog: '#7d8b90', moon: '#e4ebea', moonI: 2.3, sunY: 11, hemi: ['#9aa9af', '#504c45'], hemiI: 2.2, ground: '#575c46', dirt: '#635a48', rock: '#666864', road: '#6b6c6a', pave: '#676a68', water: '#34474d', walls: ['#74483b', '#6a5a4e', '#8d867a', '#565d61', '#5f4a42'], roof: '#363d44', leaf: ['#3d4c37', '#4a5a3d'], lit: ['#ffc98a', '#ffb870'], grade: '#eef3f2' },
  khar: { name: 'Kharos', line: 'Dust, stone walls and one good well.', good: 'Casinos take double the bet', bad: 'Everything costs more to run', provinces: ['Red Basin', 'Dun Vell', 'Sand Gate'], sky: 'dust', tree: 'scrub', wet: 0, mist: .16,
    fog: '#c8ae8e', moon: '#ffd7a8', moonI: 3, sunY: 7, hemi: ['#a3a2ad', '#6b5648'], hemiI: 1.6, ground: '#a38c6c', dirt: '#8c7354', rock: '#8a6d56', road: '#c0a982', pave: '#b09a78', water: '#4f665e', walls: ['#c4b08e', '#ad9474', '#d6c8ab', '#9b8066'], roof: '#ad9877', leaf: ['#6d6b42', '#7d774c'], lit: ['#ffc98a', '#ffb468'], grade: '#fff4e6' },
  tama: { name: 'Tamarra', line: 'Lagoons, tin roofs and a storm that never quite comes.', good: 'Smuggling pays half again', bad: 'Rivals raid more often', provinces: ['Costa Verra', 'Palmera', 'The Lagoons'], sky: '', tree: 'palm', wet: .35, mist: .4,
    fog: '#84978c', moon: '#f4e6b8', moonI: 1.9, sunY: 9, hemi: ['#98aaa0', '#474c3c'], hemiI: 1.9, ground: '#4b5a3e', dirt: '#675b42', rock: '#4b5244', road: '#776750', pave: '#7f7a68', water: '#41635e', walls: ['#cbbc9f', '#a3ae98', '#c09681', '#8a9c98', '#b9ab7e'], roof: '#7c5544', leaf: ['#2f5a36', '#41703f'], lit: ['#ffd08c', '#ffbd74'], grade: '#f3fbf0' },
  aste: { name: 'Astermark', line: 'Snow, old stone and older families.', good: 'Companies earn a quarter more', bad: 'Land costs double', provinces: ['Norrhold', 'Icefall', 'Upper Varn'], sky: 'snow', tree: 'fir', wet: .2, snow: true, mist: .3,
    fog: '#8495ae', moon: '#ffdcc4', moonI: 1.5, sunY: 7, hemi: ['#93a5c4', '#6a7080'], hemiI: 2, ground: '#bdc8d6', dirt: '#8f98a4', rock: '#5d6470', road: '#767d88', pave: '#8d949e', water: '#7c93a8', walls: ['#666b74', '#85837e', '#584b49', '#746c5c', '#4f5560'], roof: '#d3dce7', leaf: ['#2f4244', '#3b5152'], lit: ['#ffcb90', '#ffb676'], grade: '#eff4ff' },
};
export const CITIES = [['The Flats', 1], ['Midtown', 1.7], ['Riverside', 1.3], ['The Heights', 1.2], ['Crown Point', 2.3], ['The Island', 1.5]];
export const TRADE = { drugs: ['The drug trade', '#7a5a86', 'lab'], land: ['Real estate', '#4f7f78', 'duplex'], rackets: ['The rackets', '#96392f', 'chop'], firms: ['Business', '#b08a4a', 'shop'] };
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
