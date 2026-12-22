// Pickleball as the first sport on the shared core. This wraps the existing
// modules; nothing has moved yet. Step 2 of docs/SPORTS_CORE.md moves the
// generic parts (athlete, ragdoll, input, net) into src/core/.
import { Referee } from '../../referee.js';
import { CpuPlayer } from '../../ai.js';

export const pickleball = {
  id: 'pickleball',
  name: 'Pickleball',
  players: { min: 2, max: 4 },
  netModel: 'events',
  contact: false,
  ranked: { format: 'bo3', rated: true },
  createReferee: (opts) => new Referee(opts),
  createCpu: (me, opp, difficulty) => new CpuPlayer(me, opp, difficulty),
  // Wired up in step 2: today the scene is built inside render.js and game.js.
  createArena: () => { throw new Error('pickleball arena is not extracted from render.js yet'); },
  controls: { stick: 'move', pad: 'swing' },
};
