// Keeping lives safe in this browser. One slot holds the current life; `back` is yesterday's copy, in case
// the slot cannot be read; `lives` lists everyone who came before. Each open copy of the game signs its saves,
// so a copy left open somewhere else can never write an old life over a newer one.
const paper = globalThis.document?.querySelector('[data-paper]');
export const KEY = paper ? 'clean-money-paper-life' : globalThis.document?.querySelector('[data-saga]') ? 'clean-money-chapters' : 'clean-money-v2'; // the chapters page keeps its own lives
const get = (k) => { try { return localStorage.getItem(KEY + k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(KEY + k, v); return true; } catch { return false; } };
const read = (k) => { try { return JSON.parse(get(k)); } catch { return null; } };
const good = (s) => s?.v === 2 && typeof s.day === 'number' && !!s.who;
const mine = Math.random().toString(36).slice(2) + Date.now().toString(36);
let seen = null, stale = false, day = 0;

/** True once another open copy has saved since this one last did. */
export const isStale = () => stale || (stale = !!seen && !!get('-by') && get('-by') !== seen);
export const works = () => set('-ok', '1');
/** What to play on: the page's own state after an update, unless the slot is newer. `lost` means there was a save that cannot be read. */
export function load(hot) {
  const by = get('-by'), kept = read(''), raw = get(''); seen = by; stale = false;
  if (good(hot?.s) && (hot.by ? hot.by === by || !by : !good(kept))) return { s: hot.s };
  if (good(kept)) return { s: kept };
  if (raw && raw !== 'null') { set('-broken', raw); const b = read('-back'); if (good(b)) return { s: b, old: true }; return { s: null, lost: true }; }
  return { s: null };
}
/** False when another copy has the newer life, and nothing was written. */
export function save(s) {
  if (!s) return true; if (isStale()) return false;
  if (s.day !== day) { const was = get(''); if (day && was && good(read(''))) set('-back', was); day = s.day; }
  const was = get(''), x = JSON.stringify(s); if (x !== was) set('-dirty', '1'); if (set('', x) && set('-by', mine)) seen = mine;
  return true;
}
export const snapshot = (s) => ({ s, by: seen });
export const lives = () => { const l = read('-lives'); return Array.isArray(l) ? l : []; };
/** Adds a finished life to the list, once, and returns the longest of the others in weeks. */
export function bury(x) {
  const all = lives().filter((l) => l.id !== x.id), best = Math.max(0, +get('-best') || 0, ...all.map((l) => l.weeks || 0));
  set('-lives', JSON.stringify([x, ...all].slice(0, 30))); set('-best', Math.max(best, x.weeks)); return best;
}
/** This browser's slot, as ui/account.js needs it. `-rev` is the last account save this browser saw, `-dirty` is 0 once ours is up there. */
export const local = {
  get, set, life: () => (good(read('')) ? get('') : null), halted: () => isStale(), lives, setLives: (l) => set('-lives', JSON.stringify(l)),
  adopt: (x) => { set('', x); set('-by', mine); seen = mine; stale = false; day = 0; },
};
/** Stops this copy saving, because another device has the newer life. */
export const halt = () => { stale = true; };
