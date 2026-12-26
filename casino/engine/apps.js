// The phone's apps. Most belong to a building, and go on the phone the first time you walk in. No DOM.
import { job } from './life.js';
import { venueKey } from './venues.js';

const SHOPS = ['florist', 'liquor', 'tvs', 'hardware', 'fish', 'shoes'];
const app = (name, where, at, used) => ({ name, where, at, used });
/** `at` lists the buildings that give you the app. `used` says whether an older life already had a reason to own it. */
export const APPS = {
  social: app('Loudr', 'the media agency', ['media'], (s) => s.page.followers > 0 || s.page.posts?.length),
  rentals: app('Rentals', 'the rental office', ['property'], (s) => s.props.length),
  stocks: app('Stocks', 'the exchange', ['bank'], (s) => s.market),
  firms: app('Business', 'your headquarters', ['hq'], (s) => Object.keys(s.firms).length),
  crime: app('Side jobs', 'wherever you keep the crooked half of your life', ['crime', 'hq'], (s) => s.ops.drug || s.ops.gun || Object.keys(s.rackets).length || s.heist),
  bunker: app('Bunker', 'your headquarters', ['hq'], (s) => s.bunk),
  work: app('Work', 'the place you work, or the job fair', ['work'], (s) => s.stats.shifts || s.quit),
  dating: app('Kindling', 'Rosa’s bar', ['diner'], (s) => s.partner || s.dates?.list?.length),
  shop: app('Delivery', 'any shop that sells things for the home', SHOPS, (s) => s.stuff.length),
};
/** The building that gives an app in this town: in the Flats the garage is both headquarters and the crooked half. */
const gives = (s, k, id) => APPS[k].at.includes(venueKey(id)) && !(k === 'crime' && id === 'hq' && s.saga?.ch > 1);
export const whereIs = (s, k) => (k === 'crime' ? (s.saga?.ch > 1 ? 'Unit 9' : 'your garage') : (k === 'firms' || k === 'bunker') && !(s.saga?.ch > 1) ? 'your garage' : k === 'work' ? (job(s)?.place ? `your workplace, the ${job(s).place.replace(/^The /, "")},` : s.quit ? 'your office' : 'the job fair') : APPS[k].where);
/** Only a life with a town to walk has to fetch its apps. */
export const has = (s, k) => !APPS[k] || s.clock == null || s.office || !!s.era || s.apps.includes(k);
/** Walking into a building. Returns the names of the apps it put on your phone. */
export function visit(s, id) { const got = Object.keys(APPS).filter((k) => !s.apps.includes(k) && gives(s, k, id) && (k !== 'bunker' || s.bunk)); s.apps.push(...got); return got.map((k) => APPS[k].name); }
/** Which of these places ({ id }) would give you the app. */
export const source = (s, k, places) => places.find((p) => gives(s, k, p.id));
/** A life from before this keeps the apps for whatever it already does. */
export const already = (s) => Object.keys(APPS).filter((k) => APPS[k].used(s));
