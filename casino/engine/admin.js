// The cheat terminal, for testing: money, people, time and chapters on request. No DOM.
import { ROCK } from './bunker.js';
import { WORKS, invest, left as worksLeft, did as worksDone } from './city.js';
import * as C from './config.js';
import { r2, note, week } from './life.js';
import { newMarket } from './market.js';
import { APPS } from './apps.js';
import { FOLK } from './folk.js';
import * as S from './saga.js';
import { PATHS, SPECS } from './paths.js';
import { join, resign, take } from './bureau.js';

export const CODE = '7714';
const on = (s, k) => !!s.admin?.[k], flip = (s, k, a, b) => { s.admin = { ...s.admin, [k]: !on(s, k) }; return on(s, k) ? a : b; }, cash = (s, x) => { s.clean = r2(s.clean + x); };
const skip = (s) => { s.jail = null; s.charge = null; };
/** id: [group, what the button says, what it does and what it prints]. A fourth entry names a switch that stays on. */
export const CHEATS = {
  c5: ['Money', '+$100K', (s) => { cash(s, 1e5); return 'CLEAN +100,000'; }],
  c7: ['Money', '+$10M', (s) => { cash(s, 1e7); return 'CLEAN +10,000,000'; }],
  c10: ['Money', '+$10B', (s) => { cash(s, 1e10); return 'CLEAN +10,000,000,000'; }],
  dirt: ['Money', '+$100K dirty', (s) => { s.dirty.loose = r2(s.dirty.loose + 1e5); return 'DIRTY +100,000'; }],
  shelf: ['Money', 'Fill the shelves', (s) => { for (const k of ['drug', 'gun']) if (s.ops[k]) s.stash[k] = Math.max(s.stash[k], 1e9); return s.ops.drug || s.ops.gun ? 'STOCK FULL' : 'NOTHING RUNNING TO STOCK'; }],
  debts: ['Money', 'Clear debts', (s) => { Object.assign(s, { owed: 0, strikes: 0, court: 0, credit: 0, fines: null, shark: null, sharkOffer: 0, paidWeek: week(s) }); if (s.saga) s.saga.owe = null; return 'ALL DEBTS FORGIVEN'; }],
  broke: ['Money', 'Go broke', (s) => { s.clean = 0; for (const k in s.dirty) s.dirty[k] = 0; return 'BALANCE 0'; }],
  well: ['You', 'Perfect health', (s) => { s.mood = 100; s.stress = 0; s.box.hurt = 0; return 'MOOD 100, STRESS 0'; }],
  low: ['You', 'Rock bottom', (s) => { s.mood = 5; s.stress = 80; return 'MOOD 5, STRESS 80'; }],
  skill: ['You', 'Max skills', (s) => { for (const k in s.skill) s.skill[k] = 10; return 'ALL SKILLS 10'; }],
  fans: ['You', '+10K followers', (s) => { s.page.followers += 10000; return 'FOLLOWERS +10,000'; }],
  motion: ['You', '+50 Motion', (s) => { s.admin = { ...s.admin, motion: (s.admin?.motion || 0) + 50 }; return 'MOTION +50'; }],
  god: ['Switches', 'Cannot die', (s) => flip(s, 'god', 'YOU CANNOT DIE', 'MORTAL AGAIN'), 'god'],
  safe: ['Switches', 'Never caught', (s) => flip(s, 'safe', 'POLICE OFF', 'POLICE ON'), 'safe'],
  ace: ['Switches', 'Win mini games', (s) => flip(s, 'ace', 'MINI GAMES SKIP TO A PERFECT SCORE', 'MINI GAMES NORMAL'), 'ace'],
  war: ['Switches', 'Rigged war', (s) => { s.cheat = !s.cheat; return s.cheat ? 'WAR WINS 75%, PAYS 100 TO 1' : 'WAR NORMAL'; }, 'war'],
  hours: ['Time', 'Fresh hours', (s) => { s.hours = 0; s.evening = false; if (s.clock != null && s.clock > 1080) s.clock = 1020; return 'EVENING HOURS BACK'; }],
  dawn: ['Time', '7 AM', (s) => { if (s.clock != null) s.clock = 420; return 'IT IS 7 AM'; }],
  dusk: ['Time', '9 PM', (s) => { if (s.clock != null) s.clock = 1260; return 'IT IS 9 PM'; }],
  done: ['Time', 'Finish work', (s) => { for (const k of ['job', 'drug', 'gun']) s.done[k] = true; return 'NOTHING LEFT TO DO TODAY'; }],
  law: ['Law', 'Clean record', (s) => { s.record = 0; s.heat2 = 0; s.heat = { drug: 0, gun: 0 }; s.charge = null; s.probation = 0; s.fugitive = false; return 'RECORD WIPED'; }],
  free: ['Law', 'Out of prison', (s) => { if (!s.jail) return 'YOU ARE NOT INSIDE'; skip(s); s.fugitive = false; s.paidWeek = week(s); return 'GATE OPEN'; }],
  runners: ['Law', 'Free runners', (s) => { s.jailed = []; return 'RUNNERS RELEASED'; }],
  apps: ['Unlock', 'All apps', (s) => { s.apps = Object.keys(APPS); return 'PHONE FULL'; }],
  folk: ['Unlock', 'All contacts', (s) => { for (const id in FOLK) { const q = (s.folk.met[id] ||= { bond: 0, day: 0, num: true, n: 1 }); q.num = true; q.bond = Math.max(q.bond, 60); } for (const k in s.people) if (!s.people[k].gone) s.people[k].trust = Math.max(s.people[k].trust, 80); return `${Object.keys(FOLK).length} NUMBERS SAVED`; }],
  high: ['Unlock', 'High limits', (s) => { s.high.card = true; return 'ROPE LIFTED'; }],
  quill: ['Unlock', 'Prison jobs', (s) => { s.fence.met = s.fence.called = true; s.fence.trust = 100; s.fence.ran = 0; return 'MARLOW TRUSTS YOU 100'; }],
  market: ['Unlock', 'Stock market', (s) => { if (!s.market) newMarket(s); return 'MARKET OPEN'; }],
  alley: ['Story', 'The alley, tonight', (s) => { if (!s.saga || s.clock == null) return 'NOT IN THIS VERSION'; if (s.jail) return 'YOU ARE INSIDE'; s.fork = null; s.bureau = null; s.flags.scoot = 0; s.saga.queue = s.saga.queue.filter((k) => !k.startsWith('fk:')); if (['kingpin', 'thief'].includes(s.saga.path)) return 'NOT ON THIS PATH'; s.where = null; s.day = Math.max(7, s.day); s.clock = 1262; return 'GO OUTSIDE'; }],
  badge: ['Story', 'Badge on or off', (s) => { if (!s.saga) return 'NOT IN THIS VERSION'; if (s.bureau) { resign(s); return 'BADGE HANDED IN'; } if (['kingpin', 'thief'].includes(s.saga.path)) return 'NOT ON THIS PATH'; join(s); return 'SWORN IN'; }],
  bent: ['Story', 'Nico calls', (s) => { if (!s.bureau) return 'NO BADGE'; if (s.bureau.bent) { s.bureau.ia = 100; return 'MOLE HUNT ON MONDAY'; } s.saga.queue.push('fk:bend'); return 'THE PHONE IS RINGING'; }],
  budget: ['Money', '+$1M task force', (s) => { if (!s.bureau) return 'NO BADGE'; s.bureau.budget += 1e6; s.bureau.xp += 10; return 'BUDGET +$1M, STANDING +10'; }],
  proof: ['Story', 'Finish the case', (s) => { if (!s.bureau) return 'NO BADGE'; if (!s.bureau.on) take(s, 0); s.bureau.on.ev = 100; s.bureau.on.mix = { seen: 40, said: 40, paper: 40 }; return 'EVIDENCE 100'; }],
  knock: ['Story', 'Finish the goals', (s) => { const q = s.saga; if (!q || q.ch > 5) return 'NO GOALS LEFT'; if (s.bunk) { q.done = S.goalIds(s); return 'EVERYBODY HAS HEARD OF YOU'; } if (q.knock) return 'SOMEBODY HAS ALREADY KNOCKED'; const h = q.head; q.head = 3; S.check(s); q.head = h; return 'SOMEBODY IS AT THE DOOR'; }],
};
/** Runs one and says what happened. */
export function run(s, id) { const x = CHEATS[id]; if (!x) return 'UNKNOWN COMMAND'; const out = x[2](s); note(s, `Terminal: ${x[1].toLowerCase()}.`, 0, ''); return out; }
export const isOn = (s, id) => (id === 'war' ? s.cheat : on(s, CHEATS[id][3]));
export function setCash(s, x) { if (!(x >= 0)) return 'THAT IS NOT A NUMBER'; s.clean = r2(Math.min(x, 1e15)); return `CLEAN ${s.clean.toLocaleString('en-US')}`; }
/** The specialties you could skip into from here: any path's in chapter one, your own path's after. */
export const canJump = (s) => !!s.saga && s.saga.ch < 6 && !s.saga.jump && !s.office && !s.over;
export const roads = (s) => (s.saga.ch === 1 ? Object.entries(PATHS).map(([k, x]) => [k, x.name]) : Object.entries(PATHS[s.saga.path].specs).map(([k, x]) => [k, x.name]));
/** Straight to the next chapter down the road you name, with your favorite, two friends, and the money you had. */
export function nextChapter(s, road) {
  if (s.bunk) { if (!roads(s).some(([k]) => k === road)) return 'NO SUCH ROAD'; const had = s.clean, p = SPECS[road] || road; skip(s); if (s.bureau && ['kingpin', 'thief'].includes(p)) resign(s); if (p === 'cop' && s.fork?.pick === 'steal' && s.saga.path !== 'cop') s.fork.pick = 'none'; Object.assign(s, { shark: null, sharkOffer: 0, where: null, clean: 1e13 }); S.digDown(s, road); s.clean = r2(had); return `DOWN TO ${ROCK[s.saga.ch - 1][0].toUpperCase()}`; }
  const q = s.saga, had = s.clean, where = s.where; if (!roads(s).some(([k]) => k === road)) return 'NO SUCH ROAD'; skip(s); const p = SPECS[road] || road; if (s.bureau && ['kingpin', 'thief'].includes(p)) resign(s); if (p === 'cop' && s.fork?.pick === 'steal' && q.path !== 'cop') s.fork.pick = 'none';
  Object.assign(s, { alert: null, tale: null, event: null, offer: null, matter: null, meet: null, raid: null, jailed: [], shark: null, sharkOffer: 0, where: null, evening: false, hours: 0 }); s.box.card = null; s.box.hunt = null; s.done = { job: true, drug: true, gun: true };
  q.queue = []; if (!q.knock) { const h = q.head; q.head = 3; S.check(s); q.head = h; } while (S.scene(s)) S.answerScene(s, 0); s.clean = 1e13; const k = q.knock; k.test = null; if (q.ch === 1) S.choosePath(s, road); else S.chooseSpec(s, road);
  S.testJob(s, 1); S.pickHq(s, 'modest'); if (s.city) for (const w of Object.keys(WORKS)) if (worksLeft(s) && !worksDone(s).includes(w)) invest(s, w); for (const x of S.canCome(s)) if (!q.with.includes(x) && q.with.length < S.seats(s)) S.bring(s, x);
  const no = S.notReady(s); if (no) { s.clean = had; s.where = where; return no.toUpperCase(); } S.leave(s); while (S.memory(s)) S.answerMemory(s, 0); S.land(s); s.clean = r2(had); return `CHAPTER ${s.saga.ch}`;
}
