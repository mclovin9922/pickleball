// The contract every sport plugs into. The shared core (bodies, controls,
// networking, ratings, lobby) only talks to a sport through this shape, so
// adding a sport means adding one folder under src/sports/ and registering it.
//
// Nothing in a sport's `rules` or `cpu` may touch the DOM or three.js: the
// match server imports them too.

/**
 * How a sport is kept in sync online.
 *  'events'        Players never touch each other. Clients simulate their own
 *                  body and send contact events (a hit, a throw). The server
 *                  validates and referees. This is how pickleball works today.
 *  'authoritative' Bodies can collide. The server steps the physics and clients
 *                  predict their own body. Needed for sumo, dodgeball, tug of war.
 *
 * @typedef {'events'|'authoritative'} NetModel
 *
 * @typedef {Object} Sport
 * @property {string} id                 Stable key used in ratings and the lobby ('pickleball').
 * @property {string} name               Shown to players.
 * @property {{min:number,max:number}} players
 * @property {NetModel} netModel
 * @property {boolean} contact           True if bodies can collide.
 * @property {Object} ranked             { format: 'bo3', rated: true }; casual-only sports set rated:false.
 * @property {(opts:Object)=>Referee} createReferee   Pure rules; also run by the server.
 * @property {(me:Object,opp:Object,difficulty:Object)=>Cpu} createCpu
 * @property {(ctx:Object)=>Arena} createArena        Builds the scene and implements. Client only.
 * @property {Object} controls           Maps the shared stick + pad to this sport's actions.
 *
 * @typedef {Object} Referee   start(first), serveSetup()/setup(), call(), point(), plus score/games/over.
 * @typedef {Object} Cpu       read(), update(): drives an Athlete like a player would.
 * @typedef {Object} Arena     dispose(), step(dt), draw().
 */

const REQUIRED = ['id', 'name', 'players', 'netModel', 'contact', 'ranked', 'createReferee', 'createCpu', 'createArena', 'controls'];
const registry = new Map();

export function registerSport(sport) {
  for (const k of REQUIRED) {
    if (!(k in sport)) throw new Error(`sport "${sport.id ?? '?'}" is missing "${k}"`);
  }
  if (sport.contact && sport.netModel !== 'authoritative') {
    throw new Error(`sport "${sport.id}": contact sports must use the authoritative net model`);
  }
  if (registry.has(sport.id)) throw new Error(`sport "${sport.id}" is already registered`);
  registry.set(sport.id, sport);
  return sport;
}

export const getSport = (id) => registry.get(id);
export const allSports = () => [...registry.values()];

/** Sports a lobby may pick for a casual match. Add a flag per sport to hold one back. */
export const casualPool = () => allSports().filter((s) => s.casual !== false);

/** Sports with a ranked ladder. A sport gets one only once enough people play it. */
export const rankedSports = () => allSports().filter((s) => s.ranked?.rated);
