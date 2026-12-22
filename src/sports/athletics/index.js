// Hammer throw and javelin on the shared sports core. Both are non-contact, so
// online play only needs to exchange each athlete's finished attempt (netModel 'events').
import { HammerThrow } from './hammer.js';
import { JavelinThrow } from './javelin.js';
import { Bot } from './bot.js';

const attempts = (Event) => ({
  /** Best legal distance wins; three attempts each. Pure, so a server can run it too. */
  createReferee: () => {
    const sheet = { a: [], b: [] };
    return {
      record: (who, res) => sheet[who].push(res),
      best: (who) => Math.max(0, ...sheet[who].filter((r) => !r.foul).map((r) => r.distance)),
      sheet,
    };
  },
  createCpu: (ev, skill, seed) => new Bot(ev, skill, seed),
  newAttempt: (seed) => new Event(seed),
});

const common = { players: { min: 1, max: 8 }, netModel: 'events', contact: false, ranked: { format: 'best-of-3-throws', rated: true }, createArena: () => { throw new Error('arena lives in src/field/field.js for now'); } };

export const hammer = { id: 'hammer', name: 'Hammer throw', ...common, ...attempts(HammerThrow), controls: { hold: 'spin', stick: 'lean', pad: 'loft' } };
export const javelin = { id: 'javelin', name: 'Javelin', ...common, ...attempts(JavelinThrow), controls: { hold: 'run', stick: 'lean', pad: 'loft' } };
