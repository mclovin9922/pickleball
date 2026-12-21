import { DIFFICULTY } from './constants.js';

/**
 * The tour: eight rivals, each with a playing style. The numbers are the same
 * ones the CPU already uses (see DIFFICULTY); `lobP` scales how often a rival
 * throws up a lob. Beating a rival unlocks their reward.
 */
const base = (k, o) => ({ ...DIFFICULTY[k], ...o });
export const RIVALS = [
  { name: 'Sunny Sanchez', style: 'Dinker', court: 'stadium', avatar: 'retiree', games: 1,
    blurb: 'Soft hands, no power. Patient, and happy to dink all day.',
    d: base('rookie', { dropSkill: 0.8, aggro: 0.12, power: 0.78 }), reward: { avatar: 'knight' } },
  { name: 'Big Bjorn', style: 'Banger', court: 'stadium', avatar: 'viking', games: 1,
    blurb: 'Swings for the fences on every ball. Wins fast or loses fast.',
    d: base('rookie', { speed: 3.9, react: 0.3, err: 0.8, margin: 0.8, dropSkill: 0.15, aggro: 0.9, power: 1.02 }), reward: { court: 'coliseum' } },
  { name: 'Lofty Lou', style: 'Lobber', court: 'coliseum', avatar: 'chef', games: 1,
    blurb: 'Sends it over your head and makes you run backwards.',
    d: base('club', { dropSkill: 0.45, aggro: 0.35, lobP: 5, power: 0.9 }), reward: { avatar: 'chef' } },
  { name: 'Coach Kim', style: 'The Wall', court: 'coliseum', avatar: 'pro', games: 1,
    blurb: 'Gets everything back. You have to beat her, she will not miss for you.',
    d: base('pro', { err: 0.3, margin: 0.42, dropSkill: 0.85, aggro: 0.3, speed: 5, react: 0.15, power: 0.95 }), reward: { court: 'pyramid' } },
  { name: 'Tank Tyler', style: 'Power banger', court: 'pyramid', avatar: 'sarge', games: 1,
    blurb: 'Rips the third shot and follows it in. Keep it low and soft.',
    d: base('pro', { err: 0.45, dropSkill: 0.25, aggro: 0.95, power: 1.1, speed: 5 }), reward: { avatar: 'boss' } },
  { name: 'Mirage', style: 'Dink master', court: 'pyramid', avatar: 'clown', games: 1,
    blurb: 'Impossible to speed up. Win the kitchen or lose the point.',
    d: base('elite', { err: 0.25, dropSkill: 0.97, aggro: 0.25, lobP: 2, power: 0.98 }), reward: { court: 'ring' } },
  { name: 'Iron Mike', style: 'All-court', court: 'ring', avatar: 'boss', games: 3,
    blurb: 'Does everything well. Best of three.',
    d: base('elite', { err: 0.24, aggro: 0.7, dropSkill: 0.85, lobP: 1.5 }), reward: { avatar: 'sheriff' } },
  { name: 'Sir Volley', style: 'The champion', court: 'stadium', avatar: 'knight', games: 3,
    blurb: 'Undefeated in plate armour. Fast, accurate, and never tires. Best of three.',
    d: base('elite', { speed: 5.7, react: 0.09, err: 0.17, margin: 0.3, dropSkill: 0.95, aggro: 0.8, power: 1.1, lobP: 1.5 }), reward: { avatar: 'viking' } },
];
RIVALS.forEach((r, i) => { r.d = { ...r.d, name: r.name }; r.i = i; });

const KEY = 'pb-career';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };

const owned = () => { try { return JSON.parse(globalThis.localStorage?.getItem('pb-owned') || '[]'); } catch { return []; } };

export const career = {
  /** How many rivals in a row you've beaten (0 to 8). */
  get beaten() { return Math.min(RIVALS.length, load().beaten || 0); },
  /** Cosmetics earned so far. */
  unlocked() {
    const a = new Set(['pro', 'retiree', 'hooper', 'sarge', 'clown']), c = new Set(['stadium']);
    RIVALS.slice(0, this.beaten).forEach((r) => { if (r.reward.avatar) a.add(r.reward.avatar); if (r.reward.court) c.add(r.reward.court); });
    // the All-Access Pass (an in-app purchase, see store.js) unlocks every cosmetic
    if (owned().includes('all_access')) RIVALS.forEach((r) => { if (r.reward.avatar) a.add(r.reward.avatar); if (r.reward.court) c.add(r.reward.court); });
    return { avatars: a, courts: c };
  },
  /** Record a win over rival i. Returns the reward if it was new. */
  win(i) {
    const st = load(), n = st.beaten || 0;
    if (i !== n || i >= RIVALS.length) return null;
    store({ ...st, beaten: n + 1 });
    return RIVALS[i].reward;
  },
  reset() { store({}); },
};
