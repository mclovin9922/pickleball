// The player's character. Feet at 0,0, about 150 units tall, light from the left.
export const LOOK = {
  skin: ['#f6d3b8', '#eab98f', '#cf9464', '#a86b42', '#7a4a2c', '#4f2f1e'],
  hair: ['short', 'curly', 'long', 'bob', 'bun', 'afro', 'buzz', 'bald'],
  hairColor: ['#1d1715', '#4a2c1c', '#8a5429', '#d9a441', '#b5432a', '#9a9a98', '#2f8f9a', '#d6588a'],
  extra: ['none', 'glasses', 'beard', 'freckles', 'earrings'],
  top: ['#d92f26', '#0b5563', '#e8b52c', '#6d2f7d', '#2f8a4e', '#26496b', '#e88aa0', '#f4efe4'],
};
export const NAMES = ['Remy', 'Jules', 'Sasha', 'Marlow', 'Indy', 'Kit', 'Ari', 'Noor', 'Teddy', 'Lux', 'Bo', 'Frankie', 'Wren', 'Ozzie'];
export const randomLook = () => Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, v[Math.floor(Math.random() * v.length)]]));

const HAIR = {
  short: ['', 'M-25-122Q-28-150 0-151 28-150 25-121 20-134 8-136-10-134-18-136-23-130-25-122Z'],
  curly: ['', 'M-26-116a9 9 0 0 1-3-15 10 10 0 0 1 9-15 12 12 0 0 1 20-6 12 12 0 0 1 20 6 10 10 0 0 1 9 15 9 9 0 0 1-3 15q-4-14-12-18-14 5-28 0-8 4-12 18z'],
  long: ['M-28-122Q-30-153 0-153 30-153 28-122L31-78Q22-70 14-76H-14Q-22-70-31-78Z', 'M-25-116Q-27-150 0-150 27-150 25-116 22-132 6-138-4-128-20-128-24-124-25-116Z'],
  bob: ['M-28-122Q-29-152 0-152 29-152 28-122L29-96Q20-90 12-96H-12Q-20-90-29-96Z', 'M-25-118Q-27-150 0-150 27-150 25-118L22-128Q0-132-22-128Z'],
  bun: ['M-12-152a12 12 0 1 1 24 0 12 12 0 1 1-24 0z', 'M-25-120Q-27-149 0-150 27-149 25-120 20-136 0-137-20-136-25-120Z'],
  afro: ['M0-164a34 33 0 0 1 34 34q0 20-14 27h-40q-14-7-14-27a34 33 0 0 1 34-34z', 'M-25-121Q-30-146 0-150 30-146 25-121 18-136 0-136-18-136-25-121Z'],
  buzz: ['', 'M-24-125Q-25-148 0-148 25-148 24-125 18-138 0-138-18-138-24-125Z'], bald: ['', ''],
};
const HATS = {
  cap: (c) => `<path d="M-26-130Q-25-155 0-155 25-155 26-130Z" fill="${c}"/><path d="M8-130h30q3 7-8 7H-4z" fill="${c}"/><path d="M8-130h30q3 7-8 7H-4z" opacity=".25"/>`,
  paper: () => '<path d="M-24-132l4-20h40l4 20z" fill="#fff"/><path d="M-24-138h48v6h-48z" fill="#d92f26"/>',
  chef: () => '<path d="M-22-132v-14a14 14 0 0 1 4-26 20 18 0 0 1 36 0 14 14 0 0 1 4 26v14z" fill="#fff"/><path d="M-22-138h44v6h-44z" fill="#d5dedd"/>',
  hard: () => '<path d="M-27-130Q-27-157 0-157 27-157 27-130Z" fill="#f2c230"/><path d="M-33-133h66v6h-66z" fill="#d9a413"/><path d="M-4-157h8v24h-8z" fill="#d9a413"/>',
  pilot: () => '<path d="M-30-142Q-26-158 0-158 26-158 30-142L25-132H-25z" fill="#10272d"/><path d="M-25-136h50v7Q0-120-25-129z" fill="#0a171b"/><circle cy="-142" r="5" fill="#f2c230"/>',
  scrub: () => '<path d="M-26-128Q-27-154 0-154 27-154 26-128 0-136-26-128Z" fill="#3aa6a0"/>',
};
/** o: { job, mood 0-100, hurt } — wears the work uniform when `job` is given. */
export function avatar(w, o = {}) {
  const m = o.mood ?? 60, top = o.job?.top || w.top, hat = o.job?.hat && HATS[o.job.hat], [back, front] = HAIR[w.hair] || HAIR.short, sk = w.skin, h = w.hairColor;
  const mouth = m >= 70 ? '<path d="M-9-108Q0-96 9-108Z" fill="#7d1a15"/><path d="M-7-107.500H7L5-104H-5z" fill="#fff"/>' : m >= 40 ? '<path d="M-7-106Q0-100 7-106" fill="none" stroke="#5a211a" stroke-width="2.500" stroke-linecap="round"/>' : m >= 20 ? '<path d="M-6-104H6" stroke="#5a211a" stroke-width="2.500" stroke-linecap="round"/>' : '<path d="M-7-101Q0-108 7-101" fill="none" stroke="#5a211a" stroke-width="2.500" stroke-linecap="round"/>';
  const brow = m < 25 ? 'M-15-125l9-3M15-125l-9-3' : 'M-15-127q5-3 9 0M15-127q-5-3-9 0';
  const x = { glasses: '<g fill="none" stroke="#10272d" stroke-width="2.200"><circle cx="-10" cy="-118" r="7.500"/><circle cx="10" cy="-118" r="7.500"/><path d="M-2.500-118h5M-17-119l-7-2M17-119l7-2"/></g>', beard: `<path d="M-24-116Q-24-90 0-88 24-90 24-116 18-108 10-110 0-113-10-110-18-108-24-116Z" fill="${h}"/>`, freckles: '<g fill="#8a4a2a" opacity=".55"><circle cx="-16" cy="-111" r="1.300"/><circle cx="-12" cy="-109" r="1.300"/><circle cx="-13" cy="-113" r="1.300"/><circle cx="16" cy="-111" r="1.300"/><circle cx="12" cy="-109" r="1.300"/><circle cx="13" cy="-113" r="1.300"/></g>', earrings: '<circle cx="-25" cy="-108" r="3" fill="#f2c230"/><circle cx="25" cy="-108" r="3" fill="#f2c230"/>' }[w.extra] || '';
  return `<g class="av">${back ? `<path d="${back}" fill="${h}"/>` : ''}
  <g class="leg l"><path d="M-15-44H-1V-5H-15z" fill="#2c3e50"/><path d="M-18-7H-1V0H-20q0-6 2-7z" fill="#fff"/></g><g class="leg r"><path d="M1-44H15V-5H1z" fill="#22303e"/><path d="M1-7H18q3 1 3 7H1z" fill="#dfe6e6"/></g>
  <g class="arm r"><path d="M17-84q11 1 12 12l2 22h-10l-6-22z" fill="${top}"/><path d="M17-84q11 1 12 12l2 22h-10l-6-22z" opacity=".22"/><circle cx="26" cy="-46" r="6" fill="${sk}"/></g>
  <path d="M-7-98H7v14H-7z" fill="${sk}"/><path d="M-7-94H7v5Q0-84-7-89z" opacity=".18"/>
  <path d="M-20-78Q-20-88-8-88 0-82 8-88 20-88 20-78L17-40H-17z" fill="${top}"/><path d="M6-87Q20-88 20-78L17-40H7z" opacity=".16"/>${o.job ? '<path d="M-13-76h9v5h-9z" fill="#fff" opacity=".9"/>' : ''}
  <g class="arm l"><path d="M-17-84q-11 1-12 12l-2 22h10l6-22z" fill="${top}"/><circle cx="-26" cy="-46" r="6" fill="${sk}"/></g>
  <circle cx="-25" cy="-116" r="5" fill="${sk}"/><circle cx="25" cy="-116" r="5" fill="${sk}"/><path d="M-25-122Q-25-147 0-147 25-147 25-122 25-90 0-90-25-90-25-122Z" fill="${sk}"/><path d="M14-143Q25-138 25-122 25-90 0-90 20-98 14-143Z" opacity=".1"/>
  <g class="eyes"><ellipse cx="-10" cy="-118" rx="2.800" ry="3.800" fill="#1d1715"/><ellipse cx="10" cy="-118" rx="2.800" ry="3.800" fill="#1d1715"/></g>${w.extra === 'beard' ? x : ''}<path d="${brow}" fill="none" stroke="${w.hair === 'bald' ? '#3b2a22' : h}" stroke-width="2.500" stroke-linecap="round"/><path d="M-1-116q4 5-1 6" fill="none" stroke="#5a211a" stroke-width="1.600" opacity=".55"/>${mouth}
  ${front ? `<path d="${front}" fill="${h}"/>` : ''}${w.extra !== 'beard' ? x : ''}${hat ? hat(top === '#ffffff' ? '#0b5563' : top) : ''}</g>`;
}
export const portrait = (w, o) => `<svg class="face" viewBox="-36 -166 72 84" aria-hidden="true">${avatar(w, o)}</svg>`;
export const figure = (w, o) => `<svg class="figure" viewBox="-44 -178 88 186" aria-hidden="true"><ellipse rx="30" ry="5" fill="#000" opacity=".18"/>${avatar(w, o)}</svg>`;
export const pet = (k) => (k === 'cat'
  ? '<g><path d="M-16 0q-4-20 8-24h14q10 4 8 24z" fill="#e08a3c"/><path d="M12-6q16 0 13-18" fill="none" stroke="#e08a3c" stroke-width="5" stroke-linecap="round"/><path d="M-17-24l1-15 8 6h7l8-6 1 15q-2 9-12 9t-13-9z" fill="#e99a50"/><circle cx="-9" cy="-26" r="1.800"/><circle cx="1" cy="-26" r="1.800"/><path d="M-6-22h4l-2 2z" fill="#7d1a15"/></g>'
  : '<g><path d="M-14 0v-22h26V0h-6v-10H-8V0z" fill="#8a5429"/><path d="M12-20q10-4 9-14" fill="none" stroke="#8a5429" stroke-width="5" stroke-linecap="round"/><path d="M-26-24q0-16 12-16t13 14l-3 8h-14q-8 0-8-6z" fill="#a86b36"/><path d="M-8-40q9 0 8 15l-5 2z" fill="#5a3518"/><circle cx="-16" cy="-31" r="2"/><circle cx="-26" cy="-26" r="3" fill="#1d1715"/><path d="M-9-19h10v4H-9z" fill="#d92f26"/></g>');
