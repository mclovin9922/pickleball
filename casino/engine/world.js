// The presidency and the map: orders, wars, clients, allies and revolts. No DOM.
import * as C from './config.js';
import { r2, rand, note, need, away, fail, feel, netWorth } from './life.js';
import { tell } from './fate.js';
import { shutDown } from './trade.js';

const W = C.WORLD, ALL = Object.keys(C.LANDS), TOTAL = ALL.reduce((t, id) => t + C.LANDS[id].str, 0);
const clamp = (x) => Math.max(0, Math.min(100, r2(x)));
const sum = (s, k) => ALL.reduce((t, id) => t + (s.world.lands[id].tie === k ? s.world.lands[id].str : 0), 0);
export const mine = (s, id) => id === 'home' || ['held', 'client'].includes(s.world.lands[id].tie);
/** Your army plus what clients, allies and held lands lend it. */
export const might = (s) => s.world.army + Object.entries(W.lend).reduce((t, [k, x]) => t + sum(s, k) * x, 0);
/** Share of the world that answers to you, 0 to 1. */
export const power = (s) => ALL.reduce((t, id) => t + C.LANDS[id].str * (W.count[s.world.lands[id].tie] || 0), 0) / TOTAL;
export const titleOf = (s) => W.titles.filter(([n]) => power(s) >= n - 1e-9).at(-1)[1];
export const nextTitle = (s) => W.titles.find(([n]) => n > power(s) + 1e-9);
/** Next door to you, or to a country that would let you through. */
export const reach = (s, id) => C.LANDS[id].by.some((n) => n === 'home' || s.world.lands[n].tie !== 'free') || ALL.some((n) => s.world.lands[n].tie !== 'free' && C.LANDS[n].by.includes(id));
export const ordersFor = (s) => W.orders + W.more.filter((x) => power(s) >= x).length;
export const cost = (s, share) => +(share * s.world.scale).toPrecision(2);
export const buyCost = (s, id) => cost(s, W.buy.cost * C.LANDS[id].str * (s.world.lands[id].tie === 'ally' ? W.buy.friend : 1));
const pay = (s, n, text) => { if (n) { need(s, n); s.clean = r2(s.clean - n); } note(s, text, -n, 'home'); };
const approve = (s, n) => { s.world.approval = clamp(s.world.approval + n); };
const alarm = (s, n) => { s.world.alarm = clamp(s.world.alarm + n); };
const everyone = (s, n, but) => { for (const id of ALL) if (id !== but && s.world.lands[id].tie === 'free') s.world.lands[id].rel = clamp(s.world.lands[id].rel + n); };
export const scandal = (s, n) => approve(s, -n);

export function takeOffice(s) {
  const old = s.world, lands = old?.lands || Object.fromEntries(ALL.map((id) => [id, { str: C.LANDS[id].str, rel: Math.round(30 + rand(s) * 25), tie: 'free' }]));
  s.world = { lands, army: Math.max(W.army, old?.army || 0), approval: W.approval, alarm: 0, orders: 0, did: {}, war: null, scale: Math.max(C.POLITICS.worth, netWorth(s)), title: 0, weeks: old?.weeks || 0, won: old?.won || false };
  const had = s.ops.drug || s.ops.gun; shutDown(s); if (had) note(s, 'Your side business was packed up overnight. There was never anything there.', 0, 'crime');
  s.box.card = null; s.box.camp = false; s.office = true; s.world.orders = ordersFor(s); s.world.title = W.titles.findLastIndex(([n]) => power(s) >= n); s.court = 0; s.fines = null; s.owed = 0; s.strikes = 0; feel(s, 40);
  note(s, `Sworn in as president of ${C.HOMELAND}.`, 0, 'good');
  tell(s, { kind: 'say', good: true, title: `President of ${C.HOMELAND}`, text: 'A hand on the book, a cold morning, a million people. The state pays your bills from now on.' + (had ? ' The drug business is gone: no compound, no crew, no trace.' : ''), more: 'Money stopped being the point some time ago. There are thirteen other countries on the map.' });
}
/** Out of power: half of what was held breaks away, and influence has to be rebuilt. */
function fall(s) {
  const w = s.world; s.office = false; w.war = null; let k = 0; for (const id of ALL) if (['held', 'client'].includes(w.lands[id].tie) && k++ % 2 === 0) Object.assign(w.lands[id], { tie: 'free', rel: 20 });
  s.pol.influence = 40; if (s.matter?.kind === 'world') s.matter = null; feel(s, -35); note(s, 'They removed you from office.', 0, 'bad');
  tell(s, { kind: 'say', title: 'Removed from office', text: 'Your approval hit zero. The cabinet voted before breakfast, and the generals did not pick up.', more: 'Half of what you held has broken away. You still have your money, your laws and 40 influence. You can run again.' });
}

// ---- orders. Each uses one, and each country (and each order at home) takes one a week.
export const used = (s, id) => !!s.world.did[id];
function order(s, key) {
  away(s); if (!s.office) fail('You are not in office.'); if (s.world.orders < 1) fail('No orders left this week.'); if (used(s, key)) fail('You gave that order this week.');
}
const spent = (s, key) => { s.world.orders--; s.world.did[key] = true; };
const free = (s, id) => { const l = s.world.lands[id] || fail('No such country.'); if (mine(s, id)) fail('That one already answers to you.'); if (s.world.war?.id === id) fail('You are at war with them.'); return l; };
export function court(s, id) { order(s, id); const l = free(s, id), [a, b] = W.court.gain; pay(s, cost(s, W.court.cost), `Sent gifts and a good dinner to ${C.LANDS[id].name}.`); l.rel = clamp(l.rel + a + Math.floor(rand(s) * (b - a + 1))); spent(s, id); }
export function ally(s, id) { order(s, id); const l = free(s, id); if (l.tie === 'ally') fail('You are already allies.'); if (l.rel < W.ally.rel) fail(`They need to like you more: ${W.ally.rel}.`); l.tie = 'ally'; alarm(s, W.ally.alarm); spent(s, id); note(s, `${C.LANDS[id].name} signed an alliance.`, 0, 'good'); rise(s); }
export function agents(s, id) {
  order(s, id); const l = free(s, id); if (l.tie === 'ally') fail('Not to an ally.'); pay(s, cost(s, W.agents.cost), `Agents went to work in ${C.LANDS[id].name}.`); l.str = r2(l.str * (1 - W.agents.hit)); spent(s, id);
  if (rand(s) >= W.agents.seen) return false; l.rel = clamp(l.rel + W.agents.rel); alarm(s, W.agents.alarm); note(s, `${C.LANDS[id].name} caught one of them.`, 0, 'bad'); return true;
}
/** Why a country will not sell, or '' if it will. */
export function noSale(s, id) { const l = s.world.lands[id]; return l.tie !== 'ally' && l.rel < W.buy.rel ? `They need to like you: ${W.buy.rel}.` : might(s) < l.str ? 'They will not sell to anyone weaker than they are.' : ''; }
export function buy(s, id) {
  order(s, id); free(s, id); const no = noSale(s, id); if (no) fail(no); pay(s, buyCost(s, id), `Bought ${C.LANDS[id].name}’s debt, its ports and its president.`);
  s.world.lands[id].tie = 'client'; alarm(s, W.buy.alarm); spent(s, id); rise(s);
}
export function invade(s, id) {
  order(s, id); const l = free(s, id); if (s.world.war) fail('One war at a time.'); if (l.tie === 'ally') fail('They are your allies.'); if (!reach(s, id)) fail('You cannot reach them yet.');
  l.rel = 0; s.world.war = { id, front: 50, theirs: false, extra: 0, weeks: 0 }; approve(s, W.invade.approval); alarm(s, W.invade.alarm); everyone(s, W.invade.rel, id); spent(s, id); note(s, `Your army crossed into ${C.LANDS[id].name}.`, 0, 'bad');
}
export const enemy = (s) => { const w = s.world.war; return s.world.lands[w.id].str + w.extra; };
/** This week's battle, led by you: a score from 0 to 1 moves the front. Costs no order, once a week. */
export const canFight = (s) => !!s.office && !!s.world.war && !used(s, 'war');
export function battle(s, score) {
  away(s); if (!canFight(s)) fail(s.world?.war ? 'You fought this week’s battle.' : 'There is no war.'); const w = s.world.war, b = W.war.battle, by = Math.round(b.low + b.span * score);
  w.front = Math.max(2, Math.min(98, r2(w.front + by))); s.world.army = r2(s.world.army * (1 - b.army)); s.world.did.war = true; note(s, `Led the battle against ${C.LANDS[w.id].name}: the front moved ${by > 0 ? '+' : ''}${by}%.`, 0, by > 0 ? 'good' : 'bad'); return by;
}
export function peace(s) { away(s); const w = s.world?.war || fail('There is no war.'); s.world.war = null; approve(s, w.front >= 50 ? -3 : -8); note(s, `Signed a ceasefire with ${C.LANDS[w.id].name}.`); if (s.world.approval <= 0) fall(s); }
export function build(s) { order(s, 'build'); pay(s, cost(s, W.build.cost), 'New regiments, new hardware.'); s.world.army = r2(s.world.army + W.build.gain); spent(s, 'build'); }
export function speak(s) { order(s, 'speak'); approve(s, W.speak.gain); spent(s, 'speak'); note(s, 'Spoke to the nation, live, no notes.'); }
export function works(s) { order(s, 'works'); pay(s, cost(s, W.works.cost), 'Bridges, hospitals, your name on all of them.'); approve(s, W.works.gain); spent(s, 'works'); }

// ---- time
/** Announces a new title, once per climb. Holding every country is the end of the map. */
function rise(s) {
  const w = s.world, at = W.titles.findLastIndex(([n]) => power(s) >= n - 1e-9); if (at <= w.title) return; w.title = at; const last = at === W.titles.length - 1; if (last) w.won = s.crown = true;
  note(s, `They call you something new: ${W.titles[at][1].toLowerCase()}.`, 0, 'good');
  tell(s, { kind: 'say', good: true, title: W.titles[at][1], text: last ? `Every country on the map answers to you. It took ${w.weeks} weeks in office, and a first job nobody remembers.` : `${Math.round(power(s) * 100)}% of the world answers to you.`, more: last ? 'There is nothing left to take. Only what to do with it.' : ordersFor(s) > w.orders && W.more.some((x) => Math.abs(power(s) - x) < .15) ? 'The bigger you are, the more orders you can give in a week.' : '' });
}
function warWeek(s) {
  const w = s.world.war; if (!w) return; const l = s.world.lands[w.id], name = C.LANDS[w.id].name, us = might(s), them = enemy(s), k = W.war;
  w.weeks++; w.front = r2(w.front + (us / (us + them) - .5) * k.swing + (rand(s) - .5) * k.luck); s.world.army = r2(s.world.army * (1 - k.wear)); l.str = r2(l.str * (1 - k.theirs)); approve(s, k.approval);
  if (w.front >= 100) {
    s.world.war = null; Object.assign(l, { tie: 'held', rel: 20, str: r2(l.str * k.left) }); approve(s, k.win); feel(s, 12); note(s, `${name} surrendered.`, 0, 'good');
    tell(s, { kind: 'say', good: true, title: `${name} has fallen`, text: 'Your flag went up over the capital this morning.', more: 'Held countries can revolt, most of all when your approval at home is under 50.' }); rise(s);
  } else if (w.front <= 0) {
    s.world.war = null; s.world.army = r2(s.world.army * (1 - k.rout)); approve(s, k.lose); feel(s, -15);
    const lost = w.theirs && ALL.filter((id) => ['held', 'client'].includes(s.world.lands[id].tie)).sort((a, b) => C.LANDS[a].str - C.LANDS[b].str)[0]; if (lost) Object.assign(s.world.lands[lost], { tie: 'free', rel: 20 });
    note(s, `Beaten by ${name}.`, 0, 'bad'); tell(s, { kind: 'say', title: `Beaten by ${name}`, text: 'The columns are coming home, shorter than they left.', more: lost ? `${C.LANDS[lost].name} broke free in the confusion.` : 'Your army lost nearly a third of its strength.' });
  } else if (w.weeks >= k.weeks) { s.world.war = null; note(s, `The war with ${name} ended in a stalemate.`, 0, 'bad'); tell(s, { kind: 'say', title: 'Stalemate', text: `Ten weeks, and the line has barely moved. Both sides signed.`, more: '' }); }
  else note(s, `The war with ${name}: the front is at ${Math.round(w.front)}%.`, 0, w.front >= 50 ? 'good' : 'bad');
}
export function worldMonday(s) {
  if (!s.office || s.era) return; const w = s.world; w.weeks++; warWeek(s);
  alarm(s, -W.calm); approve(s, -W.tired);
  for (const id of ALL) {
    const l = w.lands[id], base = C.LANDS[id].str; if (l.tie === 'free' && w.war?.id !== id) l.str = r2(Math.min(base * 1.3, l.str + base * W.grow));
    if (l.tie === 'held' && rand(s) < (w.approval < W.revolt.line ? W.revolt.low : W.revolt.high)) { Object.assign(l, { tie: 'free', rel: 10 }); note(s, `${C.LANDS[id].name} rose up and threw you out.`, 0, 'bad'); tell(s, { kind: 'say', title: `Revolt in ${C.LANDS[id].name}`, text: 'They took the radio station first, then the palace. It is a free country again.', more: 'Revolts are rare while your approval is 50 or more.' }); }
  }
  const hostile = ALL.filter((id) => w.lands[id].tie === 'free' && w.lands[id].rel < 60 && reach(s, id)).sort((a, b) => w.lands[b].str - w.lands[a].str);
  if (!w.war && hostile.length && w.alarm >= W.coalition.alarm && rand(s) < W.coalition.p) {
    const [a, b] = hostile; w.war = { id: a, front: 50, theirs: true, extra: b ? r2(w.lands[b].str * W.coalition.second) : 0, weeks: 0 }; alarm(s, -W.coalition.vent);
    note(s, `${C.LANDS[a].name} declared war on you.`, 0, 'bad'); tell(s, { kind: 'say', title: `${C.LANDS[a].name} declares war`, text: `The world has had enough of watching you grow.${b ? ` ${C.LANDS[b].name} is sending help.` : ''}`, more: 'High alarm brings attacks. Hold the front, or they take something back.' });
  }
  const due = ALL.reduce((t, id) => t + (mine(s, id) ? C.LANDS[id].str : 0), 0); if (due) { const got = cost(s, due * W.tribute); s.clean = r2(s.clean + got); note(s, 'Tribute from abroad.', got, 'good'); }
  if (w.approval <= 0) return fall(s);
  w.did = {}; w.orders = ordersFor(s); w.title = Math.min(w.title, W.titles.findLastIndex(([n]) => power(s) >= n - 1e-9));
  if (!s.matter && rand(s) < .4) s.matter = { kind: 'world', i: Math.floor(rand(s) * C.AFFAIRS.length) };
}
export function answerAffair(s, i, yes, paid) {
  const [label, fx] = C.AFFAIRS[i][yes ? 'a' : 'b'], out = []; if (yes && paid) s.clean = r2(s.clean - paid);
  const say = (n, what) => { if (n) out.push(`${n > 0 ? '+' : ''}${n} ${what}`); };
  approve(s, fx.approval || 0); alarm(s, fx.alarm || 0); s.world.army = Math.max(5, r2(s.world.army + (fx.army || 0))); everyone(s, fx.rel || 0);
  say(fx.approval, 'approval'); say(fx.alarm, 'alarm'); say(fx.army, 'army'); say(fx.rel, 'relations with everyone'); note(s, `${label}. ${out.join(', ')}.`, yes && paid ? -paid : 0, 'home'); if (s.world.approval <= 0) fall(s); return `${out.join(', ')}.`;
}
