// The work of a path: take a piece of work, plan it over a few evenings, then do it yourself, pay, send somebody, or use what you know.
// Every specialty plays through this, adding a team at stage two and the powers at stage three. State lives in s.saga.op.
import { r2, rand, note, need, away, fail, feel, usd, tasks, hoursLeft, spend, week } from './life.js';
import { odds, learn, mod } from './self.js';
import { level } from './empire.js';
import { PATHS, FLAWS, HIDDEN, HANDS, RIVALS, EVENTS } from './paths.js';

export const SIZE = [0, 2000, 20000, 120000, 2000000, 30000000, 500000000]; // what a job is worth, by chapter
export const HOLD = .05, NAMED = 2; // weekly take for each thing you control, and how many a named job brings
export const newOp = () => ({ job: null, done: [], count: 0, hold: 0, stand: [0, 0, 0, 0, 0], low: 0, cool: 0, cands: [], candsAt: 0, away: [], stolen: null, event: 0 });
const q = (s) => s.saga, r = (s, n) => Math.floor(rand(s) * n);
export const size = (s) => SIZE[q(s).ch];
export const stageOf = (s) => (q(s).ch < 3 ? 0 : Math.max(1, Math.min(3, q(s).stage)));
export const specOf = (s) => PATHS[q(s).path]?.specs[q(s).spec] || null;
/** What this chapter's work is, or null when there is none (chapter one, a kingpin's contracts, the last chapter). */
export const stage = (s) => { const x = q(s); if (!x?.path || x.ch < 2 || x.ch > 5) return null; return x.ch === 2 ? PATHS[x.path].start || null : specOf(s)?.stages[stageOf(s) - 1] || null; };
export const unit = (s) => (q(s).ch === 2 ? 'footholds' : specOf(s).unit);
export const gameOf = (s) => specOf(s)?.game || PATHS[q(s).path].test;
export const meterOf = (s) => PATHS[q(s).path].meter;

// ---- the board
/** Work on offer: the three named pieces until each is done, and something steady that never runs out. */
export function board(s) {
  const d = stage(s); if (!d) return []; const o = q(s).op;
  return [...d.work.map(([name, line, secret], i) => ({ id: i, name, line, secret, pay: Math.round(size(s) * [1, 1.3, 1.6][i]), gone: o.stolen === i })).filter((w) => !o.done.includes(w.id) && !o.away.some((a) => a.w.id === w.id)), { id: 9, name: `More ${unit(s)}`, line: 'Nothing anyone will write a book about. It keeps the lights on.', secret: 'There is nothing to know. That is rather nice.', pay: Math.round(size(s) * .5) }];
}
export const current = (s) => (q(s).op.job ? board(s).find((w) => w.id === q(s).op.job.id) || null : null);
/** At stage three every job pleases one power and insults another. */
export const sides = (s, id) => { const n = id === 9 ? q(s).op.count : id * 2 + q(s).ch; return [n % 5, (n + 2) % 5]; };
export function take(s, id) { away(s); const o = q(s).op, w = board(s).find((x) => x.id === id) || fail('That one is gone.'); if (o.job) fail('One at a time.'); if (w.gone) fail('Somebody else has it this season.'); if (s.day < o.cool) fail('Let the last one settle first.'); o.job = { id, prep: [], day: 0 }; note(s, `Took it on: ${w.name}.`, 0, 'home'); }
export function drop(s) { away(s); if (!q(s).op.job) fail('Nothing to drop.'); q(s).op.job = null; q(s).op.cool = s.day + 2; }
export const PREPS = { watch: ['Look into it', 'You learn what is really going on. Finish the job and it is yours to keep.', 'brains'], way: ['Plan it', 'Easier on the night, for you or anyone you send.', 'hands'], cover: ['Cover yourself', 'Keeps attention off you.', 'charm'] };
const busy = (s, h) => (tasks(s).length ? 'After work.' : s.evening || hoursLeft(s) < h ? `Needs ${h === 1 ? 'an hour' : 'two hours'} of the evening.` : '');
export const noPrep = (s, k) => { const j = q(s).op.job; return !j ? 'Nothing taken on.' : j.prep.includes(k) ? 'Done.' : j.day === s.day ? 'One step a night.' : busy(s, 1); };
export function prepare(s, k) { away(s); if (!PREPS[k]) fail('No such step.'); const no = noPrep(s, k); if (no) fail(no); spend(s, 1); const j = q(s).op.job; j.prep.push(k); j.day = s.day; learn(s, PREPS[k][2], .3); note(s, `${PREPS[k][0]}: done.`, 0, 'home'); }

// ---- four ways through the door
export const ROUTES = { self: 'Do it yourself', buy: 'Pay for it', send: 'Send someone', dirt: 'Use a secret', ally: 'Ask a friend' };
export const price = (s, w) => Math.round(w.pay * .45);
export const ally = (s) => Object.keys(RIVALS).find((k) => q(s).others[k]?.feel >= 60);
/** How much a route adds to the path's meter. */
export function rise(s, route, play = .8, m = null) {
  const j = q(s).op.job, cover = j?.prep.includes('cover') ? 14 : 0, hq = [0, 3, 6][['modest', 'good', 'grand'].indexOf(q(s).hq)] || 0;
  const x = route === 'self' ? 24 + (1 - play) * 22 + Math.min(8, level(s)) : route === 'buy' ? 9 : route === 'send' ? 14 + (m?.flaw === 'talks' ? 9 : 0) : route === 'ally' ? 6 : 0; return Math.max(0, Math.round((x - cover - hq) * mod(s, 'bust')));
}
export const noDo = (s, route = 'self') => { const j = q(s).op.job, w = current(s); if (!j) return 'Nothing taken on.'; if (s.day < (q(s).op.laid || 0)) return `You are in no state for it for ${q(s).op.laid - s.day} days.`; if (!j.prep.length && route !== 'dirt') return 'Plan at least one step first.'; if (j.day === s.day && route !== 'dirt') return 'Tomorrow, at the earliest.'; if (route === 'buy' && s.clean < price(s, w)) return `Costs ${usd(price(s, w))}.`; if (route === 'dirt' && !q(s).dirt.length) return 'You know nothing worth using.'; if (route === 'send' && !free(s).length) return 'Nobody to send.'; if (route === 'ally' && !ally(s)) return 'No friend in high places.'; return busy(s, route === 'self' ? 2 : 1); };
function gain(s, x) { if (PATHS[q(s).path].dirty) s.dirty.loose = r2(s.dirty.loose + x); else s.clean = r2(s.clean + x); }
export function raise(s, n) { const x = q(s); x.link = Math.max(0, Math.min(100, x.link + n)); if (x.link >= 100 && !x.queue.includes('exposed')) x.queue.push('exposed'); }
/** The work is done, however it was done. */
function close(s, w, share, how, up) {
  const x = q(s), o = x.op, got = Math.round(w.pay * share), low = x.link < 30; gain(s, got); o.count++; o.hold += w.id === 9 ? 1 : NAMED; if (w.id !== 9) o.done.push(w.id); if (low) o.low++;
  if (o.job?.id === w.id) { if (o.job.prep.includes('watch') && w.id !== 9) learnSecret(s, w.name, w.secret); o.job = null; } o.cool = s.day + 3; feel(s, w.id === 9 ? 2 : 6);
  if (stageOf(s) === 3) { const [a, b] = sides(s, w.id); shift(s, a, 30); shift(s, b, -18); }
  note(s, `${w.name}: ${how}`, got, PATHS[x.path].dirty ? 'dirty' : 'good'); raise(s, up); return { ok: true, got };
}
export const learnSecret = (s, on, t) => { q(s).dirt.push({ on, t, ch: q(s).ch }); if (q(s).dirt.length > 8) q(s).dirt.shift(); };
/** Yourself. `play` is how the game went, 0 to 1; planning helps. */
export function doSelf(s, play) {
  away(s); const no = noDo(s, 'self'); if (no) fail(no); const w = current(s), j = q(s).op.job, x = Math.min(1, play + (j.prep.includes('way') ? .12 : 0)), up = rise(s, 'self', x); spend(s, 2); learn(s, 'nerve', .5);
  if (x < .45) { j.day = s.day; feel(s, -6); note(s, `${w.name}: it did not come off.`, 0, 'bad'); raise(s, Math.round(up / 2)); return { ok: false, got: 0 }; }
  return close(s, w, .85 + x * .3, x > .85 ? 'done, and beautifully.' : 'done.', up);
}
export function doBuy(s) { away(s); const no = noDo(s, 'buy'); if (no) fail(no); const w = current(s), c = price(s, w); need(s, c); spend(s, 1); s.clean = r2(s.clean - c); note(s, 'Paid the right people.', -c, 'bill'); return close(s, w, 1, 'somebody else’s hands, your money.', rise(s, 'buy')); }
export function doDirt(s, i) { away(s); const no = noDo(s, 'dirt'); if (no) fail(no); const d = q(s).dirt[i] || fail('You do not know that.'); spend(s, 1); q(s).dirt.splice(i, 1); feel(s, -2); return close(s, current(s), 1, `one quiet word about ${d.on.replace(/^The /, 'the ')}.`, 0); }
export function doAlly(s) { away(s); const no = noDo(s, 'ally'); if (no) fail(no); const k = ally(s); q(s).others[k].feel -= 45; spend(s, 1); return close(s, current(s), .8, `${RIVALS[k].name} saw to it.`, rise(s, 'ally')); }

// ---- the team, from stage two
export const hasTeam = (s) => stageOf(s) >= 2;
export const room = (s) => 3 + (['modest', 'good', 'grand'].indexOf(q(s).hq) || 0);
export const free = (s) => q(s).crew.filter((m) => !q(s).op.away.some((a) => a.id === m.id));
export const fee = (s, m) => Math.round(size(s) * .1 * m.skill / 3);
/** Three people looking for work, new each season. */
export function hopefuls(s) {
  const o = q(s).op, n = Math.floor((s.day - 1) / 14); if (o.candsAt === n + 1) return o.cands; o.candsAt = n + 1; const taken = q(s).crew.map((m) => m.name), names = HANDS.filter((x) => !taken.includes(x)), F = Object.keys(FLAWS), H = Object.keys(HIDDEN);
  o.cands = Array.from({ length: 3 }, () => { const name = names.splice(r(s, names.length), 1)[0], hidden = H[r(s, H.length)]; return { id: `${name}${s.day}`, name, face: r(s, 40), skill: 2 + r(s, 3) + (stageOf(s) > 2 ? 1 : 0), flaw: F[r(s, F.length)], hidden, loyal: 48 + r(s, 20) + (hidden === 'fan' || hidden === 'kin' ? 18 : 0), met: false, known: false }; }); return o.cands;
}
const who = (s, id) => q(s).op.cands.find((m) => m.id === id) || q(s).crew.find((m) => m.id === id) || fail('Nobody by that name.');
export function interview(s, id) { away(s); const m = who(s, id), no = busy(s, 1); if (no) fail(no); if (m.met) fail('You have met.'); spend(s, 1); m.met = true; learn(s, 'charm', .2); return FLAWS[m.flaw]; }
export const digOdds = (s) => odds(s, 'brains', 3 + stageOf(s));
export function dig(s, id) { away(s); const m = who(s, id), no = busy(s, 1); if (no) fail(no); if (m.known) fail('You already know.'); spend(s, 1); learn(s, 'brains', .3); if (rand(s) < digOdds(s)) { m.known = true; return HIDDEN[m.hidden]; } m.loyal -= 6; note(s, `${m.name} noticed somebody asking questions.`, 0, 'home'); return null; }
export function hire(s, id) { away(s); const m = q(s).op.cands.find((x) => x.id === id) || fail('They have gone.'); if (!hasTeam(s)) fail('You work alone.'); if (q(s).crew.length >= room(s)) fail(`Your headquarters has room for ${room(s)}.`); const c = fee(s, m); need(s, c); s.clean = r2(s.clean - c); q(s).op.cands = q(s).op.cands.filter((x) => x !== m); q(s).crew.push(m); note(s, `${m.name} works for you now.`, -c, 'home'); }
export const bonus = (s) => Math.round(size(s) * .04);
export function treat(s, id) { away(s); const m = who(s, id), c = bonus(s); need(s, c); if (m.treated === week(s)) fail('Once a week.'); m.treated = week(s); s.clean = r2(s.clean - c); m.loyal = Math.min(100, m.loyal + 15); note(s, `${m.name}: a little extra.`, -c, 'home'); }
export function letGo(s, id) { away(s); const m = q(s).crew.find((x) => x.id === id) || fail('Nobody by that name.'); q(s).crew = q(s).crew.filter((x) => x !== m); q(s).op.away = q(s).op.away.filter((a) => a.id !== id); if (m.loyal < 40) raise(s, 8); note(s, `${m.name} cleared their desk.`, 0, 'home'); }
export const sendOdds = (s, m) => Math.max(.1, Math.min(.96, .36 + (m.skill + (m.hidden === 'best' ? 1 : 0)) * .09 + (q(s).op.job?.prep.length || 0) * .06 + (m.flaw === 'drinks' ? -.15 : 0) + (m.loyal - 50) * .003));
export function send(s, id) { away(s); const no = noDo(s, 'send'); if (no) fail(no); const m = free(s).find((x) => x.id === id) || fail('They are busy.'), o = q(s).op, w = current(s), p = sendOdds(s, m), d = m.flaw === 'slow' ? 5 : 3; if (o.job.prep.includes('watch') && w.id !== 9) learnSecret(s, w.name, w.secret); const up = rise(s, 'send', .8, m); o.away.push({ id, w: { id: w.id, name: w.name, pay: w.pay, secret: w.secret }, p, due: s.day + d, up }); o.job = null; o.cool = s.day + 1; note(s, `${m.name} went to see about it: ${w.name}.`, 0, 'home'); return d; }

// ---- the powers, at stage three
export const powers = (s) => PATHS[q(s).path].powers;
export const shift = (s, i, d) => { const o = q(s).op; o.stand[i] = Math.max(-100, Math.min(100, Math.round(o.stand[i] + d))); };
export const YOURS = 60, court = (s) => Math.round(size(s) * .4), withYou = (s) => q(s).op.stand.filter((x) => x >= YOURS).length;
export function woo(s, i, how) { away(s); if (stageOf(s) < 3) fail('They do not take your calls yet.'); const o = q(s).op; if (o.wooed === s.day) fail('One a day.'); if (how === 'dirt') { if (!q(s).dirt.length) fail('You know nothing worth using.'); q(s).dirt.shift(); shift(s, i, 40); } else { need(s, court(s)); s.clean = r2(s.clean - court(s)); shift(s, i, 22); note(s, `${powers(s)[i]}: a very good lunch.`, -court(s), 'bill'); } o.wooed = s.day; }

// ---- secrets
export const worthOf = (s, d) => Math.round(size(s) * .2 * (1 + (q(s).ch - d.ch) * .5));
export function sellSecret(s, i) { away(s); const d = q(s).dirt[i] || fail('You do not know that.'), c = worthOf(s, d); q(s).dirt.splice(i, 1); gain(s, c); raise(s, 6); feel(s, -2); note(s, `Told somebody about ${d.on.replace(/^The /, 'the ')}.`, c, PATHS[q(s).path].dirty ? 'dirty' : 'good'); return c; }

// ---- the others on their way up
export const newOthers = () => Object.fromEntries(Object.keys(RIVALS).map((k) => [k, { rung: 1, feel: 0, seen: 0 }]));
export const RUNG = ['Nobody', 'Nobody', 'Up and coming', 'A name', 'A boss', 'Untouchable', 'At the Table'];
export const meetOdds = (s, k) => Math.max(.1, odds(s, 'charm', 3 + q(s).others[k].rung));
export function meet(s, k) { away(s); const o = q(s).others[k] || fail('Nobody by that name.'), no = busy(s, 1); if (no) fail(no); if (o.seen === week(s)) fail('You saw them this week.'); o.seen = week(s); spend(s, 1); const ok = rand(s) < meetOdds(s, k); o.feel = Math.max(-100, Math.min(100, o.feel + (ok ? 26 : -8))); learn(s, 'charm', .3); note(s, ok ? `Dinner with ${RIVALS[k].name}. It went well.` : `Dinner with ${RIVALS[k].name}. Somebody paid early.`, 0, ok ? 'good' : 'home'); return ok; }
export function expose(s, k) { away(s); const o = q(s).others[k] || fail('Nobody by that name.'), no = busy(s, 1); if (no) fail(no); if (!q(s).dirt.length) fail('You know nothing worth using.'); q(s).dirt.shift(); spend(s, 1); q(s).op.ruined = true; o.rung = Math.max(1, o.rung - 2); o.feel = Math.max(-100, o.feel - 50); feel(s, 3); note(s, `${RIVALS[k].name} woke up to a very bad newspaper.`, 0, 'crime'); }

// ---- time
/** What everything you control brings in each week, with what earlier chapters built. */
export const weekly = (s) => { const x = q(s); if (!x?.op) return 0; return Math.round((stage(s) ? x.op.hold * size(s) * HOLD : 0) * (ally(s) ? 1.05 : 1) + x.built.reduce((t, b) => t + b.weekly, 0)); };
/** What the headquarters of a criminal can wash in a week, for 12%. */
export const laundry = (s) => (PATHS[q(s).path]?.dirty && q(s).ch > 1 ? Math.round(size(s) * { modest: 1, good: 1.5, grand: 2.5 }[q(s).hq]) : 0);
export function opMonday(s) {
  const x = q(s); if (!x.op) return; const w = weekly(s); if (w > 0) { gain(s, w); note(s, 'What you control paid in.', w, PATHS[x.path]?.dirty ? 'dirty' : 'good'); }
  const c = Math.min(s.dirty.loose, laundry(s)); if (c >= 1) { s.dirty.loose = r2(s.dirty.loose - c); s.clean = r2(s.clean + c * .88); note(s, 'Washed through your headquarters, less 12%.', c * .88, 'good'); }
  if (!stage(s)) return; raise(s, -8);
  for (const m of [...x.crew]) {
    m.loyal = Math.max(0, m.loyal - (m.flaw === 'proud' ? 4 : 1.5)); const p = m.hidden === 'wire' ? .1 : m.hidden === 'crane' ? .1 : m.hidden === 'debt' ? .06 : 0; if (m.loyal > 85 || rand(s) >= p + (m.loyal < 20 ? .2 : 0)) continue;
    x.crew = x.crew.filter((y) => y !== m); x.op.away = x.op.away.filter((a) => a.id !== m.id);
    if (m.hidden === 'wire') { raise(s, 35); note(s, `${m.name} was wearing a wire the whole time.`, 0, 'bad'); } else if (m.hidden === 'crane') { x.rival++; x.op.hold = Math.max(0, x.op.hold - 1); note(s, `${m.name} went back to Julian Crane, with your address book.`, 0, 'bad'); } else { x.op.hold = Math.max(0, x.op.hold - 1); note(s, `${m.name} is gone, and so is the cash box.`, 0, 'bad'); }
  }
  if (stageOf(s) === 3) x.op.stand.forEach((v, i) => { if (v <= -YOURS) { raise(s, 10); x.op.hold = Math.max(0, x.op.hold - 1); note(s, `${powers(s)[i]} moved against you.`, 0, 'bad'); } });
  for (const k of Object.keys(RIVALS)) { const o = x.others[k]; if (o.feel < -20 && rand(s) < .16) { if (x.op.stolen === null && stage(s).work[r(s, 3)]) { const left = [0, 1, 2].filter((i) => !x.op.done.includes(i) && x.op.job?.id !== i); if (left.length) { x.op.stolen = left[r(s, left.length)]; x.op.stolenAt = Math.floor((s.day - 1) / 14); note(s, `${RIVALS[k].name} got to it first: ${stage(s).work[x.op.stolen][0]}. It may come back next season.`, 0, 'bad'); continue; } } raise(s, 8); note(s, `${RIVALS[k].name} said something about you, quite loudly.`, 0, 'bad'); } else if (o.feel >= 60 && rand(s) < .03) { o.feel = -40; note(s, `${RIVALS[k].name} has decided there is only room for one of you.`, 0, 'bad'); } else o.feel = r2(o.feel * .97); }
}
export function opMorning(s) {
  const x = q(s), o = x.op; if (!o) return; if (o.stolen !== null && Math.floor((s.day - 1) / 14) !== o.stolenAt) o.stolen = null;
  for (const a of o.away.filter((y) => s.day >= y.due)) { const m = x.crew.find((y) => y.id === a.id); o.away = o.away.filter((y) => y !== a); if (!m || o.done.includes(a.w.id)) continue; if (rand(s) < a.p) { m.loyal = Math.min(100, m.loyal + 4); const cut = m.flaw === 'greedy' ? .5 : .7, job = o.job; close(s, a.w, cut, `${m.name} saw to it.`, a.up); o.job = job; } else { m.loyal -= 5; note(s, `${m.name} came back without it: ${a.w.name}.`, 0, 'bad'); raise(s, Math.round(a.up / 2)); } }
  if (stage(s) && !x.knock && s.day - o.event >= 6 && rand(s) < .22) { o.event = s.day; const list = EVENTS[x.path].map((_, i) => i).filter((i) => i !== o.lastEv); o.lastEv = list[r(s, list.length)]; x.queue.push(`ev:${x.path}:${o.lastEv}`); }
}
/** Applies what an answer to an event does. */
export function effect(s, e) {
  const x = q(s), o = x.op; if (e.cash) { const c = r2(Math.min(Math.max(0, s.clean) * Math.abs(e.cash), size(s) * 2)); s.clean = r2(s.clean + Math.sign(e.cash) * c); if (c >= 1) note(s, e.cash > 0 ? 'Something on the side.' : 'It cost you.', Math.sign(e.cash) * c, e.cash > 0 ? 'good' : 'bill'); }
  if (e.hold) o.hold = Math.max(0, o.hold + e.hold); if (e.link) raise(s, e.link); if (e.mood) feel(s, e.mood); if (e.rival) x.rival += e.rival; if (e.stand) shift(s, r(s, 5), e.stand * 2); if (e.dirt) { const w = board(s).find((y) => y.id !== 9); learnSecret(s, w ? w.name : 'an old friend', w ? w.secret : 'They told you themselves, late, and never mentioned it again.'); } if (e.crew) for (const m of x.crew) m.loyal = Math.min(100, m.loyal + e.crew);
}
