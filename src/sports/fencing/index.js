// Fencing on the shared sports core. It is a contact sport, so online play steps the bout on the
// server (netModel 'authoritative') and clients send only inputs: move, lunge, parry, height.
import { Bout } from './bout.js';
import { FenceBot } from './bot.js';

export const fencing = {
  id: 'fencing', name: 'Fencing', players: { min: 2, max: 2 }, netModel: 'authoritative', contact: true,
  ranked: { format: 'first-to-5', rated: true },
  createReferee: (seed) => new Bout(seed),
  createCpu: (bout, who, skill, seed) => new FenceBot(bout, who, skill, seed),
  createArena: () => { throw new Error('arena lives in src/fencing/fencing.js for now'); },
  controls: { stick: 'footwork (toward, back, circle)', buttons: ['strike', 'parry'], pad: 'blade height' },
};
