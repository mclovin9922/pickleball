// The shift games. play(host, [kind, theme], look) runs one and resolves with a score from 0 to 1.
// Every game runs against a clock, so every game ends.
import * as P from '../engine/puzzles.js';
import { pet, figure } from './avatar.js';
import { who } from './trade.js';
import { worksite, CATCH, JUGGLE, TRACE, MATCH, STACK } from './worksite.js';

const R = Math.random, pick = (a) => P.pick(R, a), $ = (h, q) => h.querySelector(q), clamp = (x) => Math.max(0, Math.min(1, x));
/** For automated tests: peek.step() returns the next correct element to press, or null to wait. */
export const peek = { step: null };

const streets = ['Elm', 'Oak', 'Pine', 'Birch'];
const SORT = {
  mail: { title: 'Sort the mail', how: 'Read the street and send each letter to its slot.', bins: streets, make: () => { const b = Math.floor(R() * 4); return { b, cls: 'letter', text: `${pick(['R. Vance', 'The Okafors', 'M. Duarte', 'Suki Lane', 'P. Birch', 'Oak & Sons', 'Dr. Pine', 'Elma Ruiz'])}<br>${1 + Math.floor(R() * 98)} ${streets[b]} Street` }; } },
  trash: { title: 'Sort the bins', how: 'Trash, recycling or compost?', bins: ['Trash', 'Recycle', 'Compost'], list: [['Chip packet', 0], ['Used tissue', 0], ['Broken mug', 0], ['Chewing gum', 0], ['Newspaper', 1], ['Glass bottle', 1], ['Soup can', 1], ['Cardboard box', 1], ['Banana peel', 2], ['Coffee grounds', 2], ['Apple core', 2], ['Wilted roses', 2]] },
  calls: { title: 'Connect the calls', how: 'Who does this caller need?', bins: ['Sales', 'Billing', 'Repairs'], list: [['“I want to buy forty of them.”', 0], ['“Do you offer a discount?”', 0], ['“What does the big one cost?”', 0], ['“Can I see a demo?”', 0], ['“I was charged twice.”', 1], ['“Where is my refund?”', 1], ['“This invoice is wrong.”', 1], ['“My card expired.”', 1], ['“It is making a noise.”', 2], ['“It won’t turn on.”', 2], ['“The handle fell off.”', 2], ['“It is leaking again.”', 2]] },
  files: { title: 'File the cases', how: 'File each case by surname.', bins: ['A to F', 'G to M', 'N to S', 'T to Z'], make: () => { const n = pick(['Adler', 'Boone', 'Castro', 'Dietz', 'Fenn', 'Grady', 'Hale', 'Ito', 'Kaur', 'Lopez', 'Moss', 'Novak', 'Ortiz', 'Pratt', 'Quill', 'Reyes', 'Sato', 'Tran', 'Usman', 'Vega', 'Wolfe', 'Young', 'Zane']), c = n[0]; return { b: c <= 'F' ? 0 : c <= 'M' ? 1 : c <= 'S' ? 2 : 3, cls: 'folder', text: `${n} v. ${pick(['City', 'State', 'Acme', 'Harbor Co'])}` }; } },
  sums: { title: 'Mark the homework', how: 'Is the answer right?', bins: ['Right', 'Wrong'], make: () => { const a = 3 + Math.floor(R() * 9), b = 3 + Math.floor(R() * 9), ok = R() < .5, mul = R() < .6, v = mul ? a * b : a + b; return { b: ok ? 0 : 1, cls: 'sheet', text: `${a} ${mul ? '×' : '+'} ${b} = ${ok ? v : v + pick([-10, -2, -1, 1, 2, 10])}` }; } },
  ledger: { title: 'Check the sums', how: 'Is the total right?', bins: ['Right', 'Wrong'], make: () => SORT.sums.make() },
  triage: { title: 'Triage', how: 'Who goes first?', bins: ['Now', 'Soon', 'Wait'], list: [['Chest pain', 0], ['Not breathing well', 0], ['Heavy bleeding', 0], ['Passed out', 0], ['Broken wrist', 1], ['High fever', 1], ['Deep cut, stitched later', 1], ['Bad burn on the hand', 1], ['Paper cut', 2], ['Stubbed toe', 2], ['Needs a sick note', 2], ['Mild sniffles', 2]] },
  court: { title: 'Build the case', how: 'Does it help your client or hurt them?', bins: ['Helps', 'Hurts'], list: [['A solid alibi', 0], ['The witness lied before', 0], ['No fingerprints', 0], ['The video shows someone else', 0], ['Receipts from out of town', 0], ['Glowing character letters', 0], ['A signed confession', 1], ['Muddy boots that match', 1], ['A threatening voicemail', 1], ['Bought the same rope', 1], ['Seen leaving at midnight', 1], ['Deleted the messages', 1]] },
  candy: { title: 'Sort the pills', how: 'Each press goes in its own bag.', bins: ['Red', 'Blue', 'Yellow'], make: () => { const b = Math.floor(R() * 3); return { b, cls: 'pill', style: `background:${['#a8302a', '#33608f', '#c99a35'][b]}`, text: pick(['X', '88', 'V', 'II']) }; } },
};
const LAYERS = {
  burger: { title: 'Build the order', how: 'Memorise the ticket, then stack it bottom to top.', items: [['Bun', '#d99a4e'], ['Patty', '#6b3a22'], ['Cheese', '#cf9c3a'], ['Lettuce', '#5c7f42'], ['Tomato', '#a8302a'], ['Onion', '#b99db0']] },
  drink: { title: 'Mix the drink', how: 'Memorise the recipe, then pour it in order.', items: [['Rum', '#a65f38'], ['Lime', '#86a050'], ['Cola', '#3b1713'], ['Gin', '#d8eef0'], ['Orange', '#c47a30'], ['Grenadine', '#d92f4a']] },
  tray: { title: 'Set the tray', how: 'Memorise the list, then lay it out in order.', items: [['Gauze', '#ffffff'], ['Scalpel', '#b9cbcb'], ['Clamp', '#7f9a9c'], ['Gloves', '#3b7f7b'], ['Thread', '#10272d'], ['Swab', '#c4962f']] },
  crate: { title: 'Pack the crate', how: 'Memorise the shipping list, then pack it in order.', items: [['Straw', '#e0c068'], ['Case', '#47626a'], ['Ammo tin', '#5f6b3a'], ['Tools', '#a8302a'], ['Oilcloth', '#2c3e50'], ['Tea tins', '#b08a3a']] },
};
const TIMING = {
  fries: ['Pull the fries', 'Lift the basket while the marker is in the gold.', 'Lift'], hair: ['A steady trim', 'Snip while the marker is in the gold.', 'Snip'], gate: ['Work the barrier', 'Drop the barrier while the marker is in the gold.', 'Drop'], brake: ['Pull in to the stop', 'Brake while the marker is in the gold.', 'Brake'], lock: ['Pick the lock', 'Set each pin while the marker is in the gold.', 'Set pin'], drip: ['Steady drops', 'Release a drop while the marker is in the gold.', 'Drop'],
};
const HOLD = {
  weld: ['Hold the arc', 'Press and hold to raise the torch. Stay in the gold.'], bolt: ['Torque the bolts', 'Press and hold to tighten. Stay in the gold.'], fly: ['Hold altitude', 'Press and hold to climb. Stay in the gold.'], cut: ['Steady hands', 'Press and hold to guide the blade. Stay in the gold.'], drill: ['Easy does it', 'Press and hold to guide the drill. Stay in the gold.'], heat: ['Watch the burner', 'Press and hold for heat. Stay in the gold.'],
};
const ROUTE = {
  dogs: ['Walk the pack', 'Collect every dog with as few steps as you can.', 'dog'], parcels: ['Deliver the parcels', 'Visit every address with as few moves as you can.', 'box'], bus: ['Drive the route', 'Pick up at every stop with as few moves as you can.', 'stop'], mail: ['Walk the mail round', 'Visit every mailbox with as few steps as you can.', 'mail'], drop: ['Make the drops', 'Visit every drop. The patrol sees the red squares next. Tap yourself to wait.', 'bag'],
};
const WEIGH = {
  shop: ['Pack the bags', 'Pick items that add up to exactly the bag limit.', 'kg'], recipe: ['Weigh it out', 'Pick scoops that add up to exactly the recipe.', 'g'], fuel: ['Fuel the plane', 'Pick loads that add up to exactly the fuel order.', 't'],
  truck: ['Load the van', 'Pick boxes that add up to exactly the limit.', 'kg'], books: ['Balance the books', 'Find the receipts that add up to the total.', '$'], pills: ['Fill the prescription', 'Pick packs that add up to exactly the dose count.', 'pills'], weed: ['Bag it up', 'Pick buds that add up to exactly the bag weight.', 'g'],
};
const SCRUB = { plate: 'Scrub the plates', car: 'Wash the car', floor: 'Mop the floor', teeth: 'Polish the teeth' };
const SPOT = { cars: ['Spot the problem', 'One car is missing a wheel. Tap it.'], cams: ['Watch the cameras', 'One screen has an intruder. Tap it.'], cards: ['Catch the cheat', 'One card is marked. Tap it.'], plans: ['Check the plans', 'One room has no door. Tap it.'] };
const SIMON = { spin: ['Learn the routine', 'Watch the moves, then repeat them.', ['Left', 'Up', 'Down', 'Right']], cockpit: ['Pre-flight checks', 'Watch the switches, then repeat them.', ['Fuel', 'Flaps', 'Gear', 'Radio']], alarm: ['Learn the code', 'Watch the panel, then repeat it.', ['North', 'South', 'East', 'West']], breaker: ['Throw the breakers', 'Watch the order, then repeat it.', ['Main', 'Pump', 'Lights', 'Lift']], safe: ['Crack the safe', 'Watch the dials, then repeat them.', ['One', 'Two', 'Three', 'Four']] };
const CHANGE = { till: ['Work the till', 'Give exact change.'], chips: ['Pay the table', 'Blackjack pays 3 to 2. Pay the exact winnings.'] };
const BATTLE = { field: ['Lead the battle', 'Pick the unit that beats theirs, then tap the lane.'] }, DEFEND = { raid: ['Hold the gate', 'Tap them before they reach the wall.'], door: ['Hold the door', 'Tap them before they reach your door.'] };
const SPAR = { mitts: ['Work the mitts', 'Eight pads in three seconds. Hit the bright one, dead centre.'], bag: ['Heavy bag', 'Eight shots to the bag in three seconds. Hit the bright mark.'], slip: ['Slip line', 'Left, right, left. Meet eight gloves in three seconds.'] }, FIGHT = { ring: ['Fight night', 'Hit the gold marks. Tap the red glove to slip the punch.'] };
const TITLES = { catch: CATCH, juggle: JUGGLE, trace: TRACE, match: MATCH, stack: STACK, spar: SPAR, fight: FIGHT, battle: BATTLE, defend: DEFEND, sort: SORT, order: LAYERS, timing: TIMING, hold: HOLD, route: ROUTE, weigh: WEIGH, spot: SPOT, simon: SIMON, change: CHANGE };
export function about([kind, theme]) {
  if (kind === 'scrub') return { title: SCRUB[theme], how: 'Rub every bit of grime away before time runs out.' };
  if (kind === 'pipes') return theme === 'wire' ? { title: 'Wire it up', how: 'Tap tiles to turn them. Carry the power from left to right.' } : { title: 'Fix the leak', how: 'Tap pipes to turn them. Carry the water from left to right.' };
  const x = TITLES[kind][theme]; return Array.isArray(x) ? { title: x[0], how: x[1] } : x;
}

export async function play(host, game, face, o = {}) {
  const [kind, theme] = game, a = about(game);
  host.innerHTML = `<div class="game"><header><span class="gface">${face(60)}</span><div><h2>${a.title}</h2><p>${a.how}</p></div></header><div class="clock"><i></i></div><div class="stage k-${kind}"></div></div>`;
  const stage = $(host, '.stage'), bar = $(host, '.clock i'); let live = true, turnId = 0;
  const g = {
    stage, theme, o, react: (ok) => { $(host, '.gface').innerHTML = face(ok ? 90 : 10); },
    /** Runs the clock; resolves when time is up. */
    clock(sec, tick) { const me = ++turnId; return new Promise((ok) => { let t = 0, last = null; const f = (now) => { if (!live || me !== turnId) return; // a newer clock replaces this one
      if (last !== null) { const dt = Math.min(.1, (now - last) / 1000); t += dt; tick?.(dt, t); } last = now; bar.style.transform = `scaleX(${Math.max(0, 1 - t / sec)})`; t >= sec ? ok(t) : requestAnimationFrame(f); }; requestAnimationFrame(f); }); },
    wait: (ms) => new Promise((ok) => setTimeout(ok, ms)),
  };
  try { return clamp(await GAMES[kind](g)); } finally { live = false; peek.step = null; }
}
const flash = (el, ok) => { el.classList.remove('yes', 'no'); void el.offsetWidth; el.classList.add(ok ? 'yes' : 'no'); };
const race = (g, sec, body, late) => new Promise((ok) => { g.clock(sec).then(() => ok(late())); body(ok); });

const UNITS = [['Infantry', '<path d="M3 5h26v18H3zM3 5l26 18M29 5L3 23"/>'], ['Armour', '<path d="M3 5h26v18H3z"/><rect x="8" y="9" width="16" height="10" rx="5"/>'], ['Air', '<path d="M3 5h26v18H3zM16 14q-9-8-9 0t9 0q9-8 9 0t-9 0"/>']];
const icon = (k) => `<svg viewBox="0 0 32 28" aria-hidden="true">${UNITS[k][1]}</svg>`;
const BEATS = [2, 0, 1]; // infantry beats air, armour beats infantry, air beats armour
const GAMES = {
  /** Three lanes. Answer each unit with the one that beats it before it reaches your line. */
  battle(g) {
    const N = 14, secs = g.o.secs || 5, gap = g.o.gap || 1.8, st = g.stage; let pick1 = 0, sent = 0, won = 0, slips = 0, gone = 0, next = .3; const foes = [];
    st.innerHTML = `<div class="count"></div><div class="lanes3">${[0, 1, 2].map((l) => `<button class="lane" data-l="${l}" aria-label="Lane ${l + 1}"></button>`).join('')}</div><div class="units">${UNITS.map(([n], k) => `<button data-u="${k}" aria-pressed="${k === 0}">${icon(k)}<b>${n}</b><small>beats ${UNITS[BEATS[k]][0].toLowerCase()}</small></button>`).join('')}</div>`;
    const lanes = [...st.querySelectorAll('.lane')], units = [...st.querySelectorAll('[data-u]')], say = () => { $(st, '.count').textContent = `${won} beaten, ${gone} through, ${N - won - gone} to come`; };
    const first = (l) => foes.filter((f) => f.l === l).sort((a, b) => b.y - a.y)[0], need = (f) => BEATS.indexOf(f.k), drop = (f) => { foes.splice(foes.indexOf(f), 1); };
    const puff = (l, y, k, ok) => { const e = document.createElement('i'); e.className = 'unit ours ' + (ok ? 'hit' : 'miss'); e.innerHTML = icon(k); e.style.top = y * 86 + '%'; lanes[l].append(e); setTimeout(() => e.remove(), 450); };
    return new Promise((done) => {
      const end = () => done(Math.max(0, won - slips * .3) / N), check = () => { say(); if (won + gone >= N) end(); };
      st.onpointerdown = (e) => {
        const u = e.target.closest('[data-u]'), l = e.target.closest('[data-l]'); if (u) { pick1 = +u.dataset.u; units.forEach((b, i) => b.setAttribute('aria-pressed', i === pick1)); return; } if (!l) return;
        const f = first(+l.dataset.l); if (!f) return; const ok = need(f) === pick1; puff(f.l, f.y, pick1, ok); g.react(ok); if (ok) { won++; f.el.classList.add('down'); setTimeout(() => f.el.remove(), 300); drop(f); check(); } else { slips++; flash(f.el, false); }
      };
      st.onclick = (e) => { if (!e.detail) st.onpointerdown(e); }; // keyboards and tests click without a pointer
      peek.step = () => { const f = [...foes].sort((a, b) => b.y - a.y)[0]; return !f ? null : need(f) === pick1 ? lanes[f.l] : units[need(f)]; };
      say(); g.clock(N * gap + secs + 2, (dt, t) => {
        if (sent < N && t >= next) { next += gap; sent++; const l = Math.floor(R() * 3), k = Math.floor(R() * 3), el = document.createElement('i'); el.className = 'unit'; el.innerHTML = `${icon(k)}<b>${UNITS[k][0]}</b>`; lanes[l].append(el); foes.push({ l, k, y: 0, el }); }
        for (const f of [...foes]) { f.y += dt / secs; f.el.style.top = f.y * 86 + '%'; if (f.y >= 1) { gone++; f.el.remove(); drop(f); g.react(false); flash(lanes[f.l], false); check(); } }
      }).then(end);
    });
  },
  /** A raid: people come from both sides, and a tap turns them back. Guards turn some back on their own. */
  defend(g) {
    const N = 18, secs = g.o.secs || 4, auto = g.o.auto || 0, st = g.stage, gap = .95; let sent = 0, back = 0, inn = 0, next = .4, help = auto; const foes = [];
    st.innerHTML = `<div class="count"></div><div class="yard"><div class="keep">${g.o.art || ''}</div></div>`;
    const yard = $(st, '.yard'), say = () => { $(st, '.count').textContent = `${back} turned back, ${inn} inside`; };
    return new Promise((done) => {
      const end = () => done(back / N), check = () => { say(); if (back + inn >= N) end(); };
      const flee = (f) => { if (!foes.includes(f)) return; foes.splice(foes.indexOf(f), 1); back++; f.el.classList.add('flee'); f.el.style.left = (f.side ? 108 : -8) + '%'; f.el.disabled = true; setTimeout(() => f.el.remove(), 700); check(); };
      st.onpointerdown = (e) => { const f = foes.find((x) => x.el === e.target.closest('.foe')); if (f) { flee(f); g.react(true); } };
      st.onclick = (e) => { if (!e.detail) st.onpointerdown(e); };
      peek.step = () => [...foes].sort((a, b) => b.x - a.x)[0]?.el;
      say(); g.clock(N * gap + secs + 2, (dt, t) => {
        if (sent < N && t >= next) { next += gap * (.7 + R() * .6); sent++; const side = R() < .5, el = document.createElement('button'); el.className = 'foe' + (side ? ' right' : ''); el.setAttribute('aria-label', 'Intruder'); el.innerHTML = figure({ ...who(sent + 4), top: '#23282c' }, { mood: 5 }); el.style.bottom = 3 + R() * 16 + '%'; yard.append(el); foes.push({ side, el, x: 0, v: .85 + R() * .3 }); }
        if (auto && t >= help) { help += auto; const f = [...foes].sort((a, b) => b.x - a.x)[0]; if (f && f.x > .25) flee(f); }
        for (const f of [...foes]) { f.x += dt / secs * f.v; const x = f.x * 37; f.el.style.left = (f.side ? 100 - x : x) + '%'; if (f.x >= 1) { inn++; foes.splice(foes.indexOf(f), 1); f.el.remove(); g.react(false); flash($(st, '.keep'), false); check(); } }
      }).then(end);
    });
  },
  /** Eight pads, three seconds. The next one shows faintly; the middle counts for most, and a tap on thin air costs you. */
  async spar(g) {
    const N = 8, SECS = 3, st = g.stage; let n = 0, sum = 0, slips = 0, on = false, t = 0, cur = null, next = null, last = null;
    st.innerHTML = `<div class="count">Ready</div><div class="gymbox ${g.theme}">${g.theme === 'bag' ? '<i class="sack"></i>' : g.o.art || ''}</div>`;
    const box = $(st, '.gymbox'), say = (m) => { $(st, '.count').textContent = m; };
    const spot = (i) => { for (;;) { const x = g.theme === 'slip' ? (i % 2 ? 72 : 28) + R() * 8 - 4 : g.theme === 'bag' ? 41 + R() * 18 : 18 + R() * 64, y = 20 + R() * 60; if (!last || Math.hypot(x - last[0], y - last[1]) > 26) return last = [x, y]; } };
    const pad = (i) => { if (i >= N) return null; const el = document.createElement('button'), [x, y] = spot(i); el.className = 'pad next'; el.setAttribute('aria-label', 'Target'); el.style.left = x + '%'; el.style.top = y + '%'; box.append(el); return el; };
    const up = () => { cur = next; next = pad(n + 1); cur?.classList.remove('next'); };
    next = pad(0); up(); await g.wait(1000); on = true; say('Go');
    await new Promise((ok) => {
      const hit = (e) => { if (!on) return; const b = e.target.closest?.('.pad');
        if (b && b === cur) { const r = b.getBoundingClientRect(), d = e.clientX || e.clientY ? Math.min(1, Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2)) : 0; sum += d < .5 ? 1 : 1 - (d - .5) * .8; b.classList.add('yes'); b.disabled = true; setTimeout(() => b.remove(), 120); n++; g.react(true); say(`${n} of ${N}`); up(); if (n >= N) ok(); }
        else if (e.target.closest?.('.gymbox')) { slips++; flash(box, false); g.react(false); say(`Missed. ${n} of ${N}`); } };
      st.onpointerdown = hit; st.onclick = (e) => { if (!e.detail) hit(e); }; peek.step = () => (on ? cur : null);
      g.clock(SECS, (dt, now) => { t = now; }).then(ok);
    });
    on = false; peek.step = null; cur?.classList.add('next'); say(n >= N ? `All ${N} in ${t.toFixed(1)} seconds` : `Time. ${n} of ${N}`); await g.wait(800);
    return (sum - slips * .25) / N;
  },
  /** Three rounds. Gold marks are openings, red gloves are punches to slip. Returns under .1 knocked out, .5 and up a win, .9 and up a knockout. */
  async fight(g) {
    const o = { hit: 5, hurt: 11, open: 1.15, warn: 1.1, art: '', name: 'Them', ...g.o }, st = g.stage, OPEN = [[50, 22], [50, 60], [36, 76], [64, 76]]; let me = 100, him = 100;
    st.innerHTML = `<div class="bars"><div><b>You</b><i class="mood"><u></u></i></div><div><b>${o.name}</b><i class="mood"><u></u></i></div></div><div class="ringbox"><div class="ropes"></div><div class="rival-man">${o.art}</div><p class="shout"></p></div>`;
    const rival = $(st, '.rival-man'), call = $(st, '.shout'), [a, b] = st.querySelectorAll('.bars u'), show = () => { a.style.width = me + '%'; b.style.width = him + '%'; }, say = (m) => { call.textContent = m; }; show();
    const move = (c) => { rival.classList.remove('hit', 'swing'); void rival.offsetWidth; rival.classList.add(c); };
    for (let r = 1; r <= 3 && me > 0 && him > 0; r++) {
      peek.step = null; say(`Round ${r}`); await g.wait(1000); say('');
      const beats = P.shuffle(R, [...Array(8).fill(0), ...Array(4).fill(1)]);
      await new Promise((ok) => {
        let cur = null, next = .3, t = 0, i = 0; const over = () => { cur?.el.remove(); cur = null; ok(); };
        const close = (good, q = 1) => { const { el, bad } = cur; cur = null; el.disabled = true; el.classList.add(good ? 'yes' : 'no'); setTimeout(() => el.remove(), 180);
          if (good && !bad) { him -= o.hit * q; move('hit'); say(q > .85 ? 'Clean' : 'Glancing'); } else if (good) say('Slipped it'); else if (bad) { me -= o.hurt; move('swing'); st.classList.remove('jolt'); void st.offsetWidth; st.classList.add('jolt'); say('Caught you'); } else { me -= o.hurt * .2; say('Too slow'); }
          me = Math.max(0, me); him = Math.max(0, him); g.react(good); show(); next = t + .22; if (me <= 0 || him <= 0 || i >= beats.length) over(); };
        st.onpointerdown = (e) => { const el = e.target.closest('.spot-hit'); if (!el || el !== cur?.el) return; const q = el.getBoundingClientRect(), d = e.clientX || e.clientY ? Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) / (q.width / 2) : 0; close(true, 1 - .5 * Math.max(0, Math.min(1, d) - .3)); };
        st.onclick = (e) => { if (!e.detail) st.onpointerdown(e); };
        peek.step = () => cur?.el;
        g.clock(beats.length * (Math.max(o.open, o.warn) + .3) + 1, (dt, now) => { t = now;
          if (!cur && i < beats.length && t >= next) { const bad = beats[i++], el = document.createElement('button'), [x, y] = bad ? [R() < .5 ? 10 : 90, 46] : pick(OPEN); el.className = 'spot-hit' + (bad ? ' bad' : ''); el.setAttribute('aria-label', bad ? 'Slip this punch' : 'Opening'); el.innerHTML = bad ? 'Slip' : ''; el.style.left = x + '%'; el.style.top = y + '%'; rival.append(el); cur = { el, bad, end: t + (bad ? o.warn : o.open) }; }
          if (cur && t >= cur.end) close(false);
        }).then(over);
      });
    }
    peek.step = null; say(him <= 0 ? 'Down and out' : me <= 0 ? 'You are down' : 'To the judges'); rival.classList.toggle('out', him <= 0); await g.wait(1100);
    return him <= 0 ? .95 : me <= 0 ? .05 : me >= him ? .5 + Math.min(.35, (me - him) / 200) : .49 - Math.min(.35, (him - me) / 200);
  },
  sort(g) {
    const d = SORT[g.theme], N = 10; let i = 0, right = 0, cur, deck = d.list ? P.shuffle(R, d.list) : null;
    return race(g, 26, (done) => {
      g.stage.innerHTML = `<div class="count"></div><div class="item"></div><div class="bins" style="--n:${d.bins.length === 4 ? 2 : d.bins.length}">${d.bins.map((b, k) => `<button data-b="${k}">${b}</button>`).join('')}</div>`;
      const next = () => { if (i >= N) return done(right / N); cur = deck ? { b: deck[i % deck.length][1], cls: '', text: deck[i % deck.length][0] } : d.make(); const el = $(g.stage, '.item'); el.className = 'item ' + (cur.cls || 'note'); el.style.cssText = cur.style || ''; el.innerHTML = cur.text; $(g.stage, '.count').textContent = `${i + 1} of ${N}`; };
      g.stage.onclick = (e) => { const b = e.target.closest('[data-b]'); if (!b || i >= N) return; const ok = +b.dataset.b === cur.b; right += ok; flash(b, ok); g.react(ok); i++; next(); };
      peek.step = () => g.stage.querySelector(`[data-b="${cur.b}"]`); next();
    }, () => right / N);
  },
  async order(g) {
    const d = LAYERS[g.theme], n = [3, 4, 5]; let got = 0;
    const layer = (k) => `<i style="background:${d.items[k][1]}"><span>${d.items[k][0]}</span></i>`;
    for (const len of n) {
      const want = Array.from({ length: len }, () => Math.floor(R() * 6)); if (g.theme === 'burger') { want[0] = 0; want[len - 1] = 0; }
      g.stage.innerHTML = `<div class="stack show">${want.map(layer).reverse().join('')}</div><p class="count">Memorise it, bottom first</p>`; peek.step = null;
      await g.clock(1.4 + len * .55);
      got += await new Promise((ok) => {
        const have = []; let over = false;
        g.stage.innerHTML = `<div class="stack">${'<i class="gap"></i>'.repeat(len)}</div><div class="palette">${d.items.map(([name, c], k) => `<button data-k="${k}"><i style="background:${c}"></i>${name}</button>`).join('')}</div>`;
        const end = () => { if (over) return; over = true; ok(have.filter((x, i) => x === want[i]).length / len); };
        g.stage.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b || over || have.length >= len) return; const k = +b.dataset.k, right = want[have.length] === k; have.push(k); flash(b, right); g.react(right); $(g.stage, '.stack').innerHTML = '<i class="gap"></i>'.repeat(len - have.length) + have.map(layer).reverse().join(''); if (have.length === len) setTimeout(end, 350); };
        peek.step = () => (have.length < len ? g.stage.querySelector(`[data-k="${want[have.length]}"]`) : null);
        g.clock(9).then(end);
      });
    }
    return got / n.length;
  },
  timing(g) {
    const ROUNDS = 6; let n = 0, score = 0, x = 0, zone, w, speed, rest = 0;
    const next = () => { w = .26 - n * .026; zone = .08 + R() * (.84 - w); speed = .55 + n * .12; const z = $(g.stage, '.zone'); z.style.left = zone * 100 + '%'; z.style.width = w * 100 + '%'; };
    g.stage.innerHTML = `<div class="dots">${'<i></i>'.repeat(ROUNDS)}</div><div class="track"><div class="zone"></div><div class="mark"></div></div><button class="big-btn">${TIMING[g.theme][2]}</button>`; next();
    return new Promise((done) => {
      const mark = $(g.stage, '.mark'); let ph = 0;
      g.clock(30, (dt) => { if (rest > 0) { rest -= dt; return; } ph += dt * speed; x = 1 - Math.abs((ph % 2) - 1); mark.style.left = x * 100 + '%'; }).then(() => done(score / ROUNDS));
      const inZone = () => x >= zone && x <= zone + w;
      const btn = $(g.stage, '.big-btn');
      btn.onclick = () => { if (rest > 0 || n >= ROUNDS) return; const off = Math.max(zone - x, x - zone - w), pts = off <= 0 ? 1 : off < .05 ? .4 : 0; score += pts; $(g.stage, '.dots').children[n].className = pts === 1 ? 'yes' : pts ? 'half' : 'no'; g.react(pts === 1); n++; if (n >= ROUNDS) return setTimeout(() => done(score / ROUNDS), 300); rest = .25; next(); };
      peek.step = () => (rest <= 0 && inZone() ? btn : null);
    });
  },
  hold(g) {
    let y = .5, v = 0, down = false, good = 0, all = 0, z = .5, t0 = 0; const W = .3;
    g.stage.innerHTML = '<div class="gauge"><div class="zone"></div><div class="needle"></div></div><button class="big-btn">Hold</button>';
    const btn = $(g.stage, '.big-btn'), needle = $(g.stage, '.needle'), zone = $(g.stage, '.zone'), set = (d) => { down = d; btn.classList.toggle('held', d); };
    btn.onpointerdown = (e) => { btn.setPointerCapture?.(e.pointerId); set(true); }; btn.onpointerup = btn.onpointercancel = btn.onblur = () => set(false); btn.oncontextmenu = (e) => e.preventDefault();
    btn.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; btn.onkeyup = () => set(false);
    peek.step = () => { set(y + v * .18 < z); return null; };
    return g.clock(15, (dt, t) => {
      z = .5 + .27 * Math.sin(t * .8) + .07 * Math.sin(t * 2.1); v += (down ? 1.5 : -1.3) * dt; v *= 1 - 1.6 * dt; y += v * dt; if (y < 0) { y = 0; v = 0; } if (y > 1) { y = 1; v = 0; }
      const ok = Math.abs(y - z) < W / 2; if (t > 1.2) { all += dt; if (ok) good += dt; }
      needle.style.bottom = y * 100 + '%'; zone.style.bottom = (z - W / 2) * 100 + '%'; zone.style.height = W * 100 + '%'; needle.classList.toggle('ok', ok); if (t - t0 > .5) { t0 = t; g.react(ok); }
    }).then(() => good / all / .85);
  },
  route(g) {
    const hot = g.theme === 'drop', t = hot ? P.heist(R) : P.town(R, 5, 4, 5), left = new Set(t.stops), ART = { dog: `<g transform="translate(28 44)">${pet('dog')}</g>`, box: '<path d="M9 14h30v24H9z" fill="#c98d52"/><path d="M21 14h6v24h-6z" fill="#f4e0b8"/>', stop: '<path d="M22 10h4v30h-4z" fill="#10272d"/><circle cx="24" cy="15" r="10" fill="#c4962f"/><path d="M19 11h10v7H19z" fill="#10272d"/>', mail: '<path d="M22 24h4v16h-4z" fill="#8a4a2a"/><path d="M10 26V16q0-7 7-7h14q7 0 7 7v10z" fill="#35597f"/><path d="M34 8h3v9h-3zM34 8h8v5h-8z" fill="#a8302a"/>', bag: '<path d="M12 18h24l3 20H9z" fill="#8a5429"/><path d="M18 18q0-9 6-9t6 9" fill="none" stroke="#5a3518" stroke-width="3"/>' }[ROUTE[g.theme][2]];
    let at = t.start, moves = 0, caught = 0, cop = t.cop || null, inView = false, over = false; const max = t.par * 2 + 6;
    const score = () => { const s = clamp(1 - Math.max(0, moves - t.par - 1) / t.par * .8) - caught * .25; return left.size ? Math.max(0, (4 - left.size) / 4 * .6 - caught * .2) : Math.max(.2, s); };
    return race(g, 45, (done) => {
      const draw = () => { const look = cop && P.patrolNext(t, cop); g.stage.innerHTML = `<div class="count">${4 - left.size} of 4 done, ${moves} moves (${t.par} is perfect)${caught ? `, seen ${caught}×` : ''}</div><div class="town">${Array.from({ length: 25 }, (_, c) => `<button data-c="${c}" class="${t.walls.includes(c) ? 'wall' : ''} ${P.adjacent(5, at, c) && !t.walls.includes(c) ? 'next' : ''} ${look && P.watched(t, look, c) ? 'seen' : ''}" ${P.adjacent(5, at, c) && !t.walls.includes(c) ? '' : 'tabindex="-1"'} aria-label="${c === at ? 'You' : t.walls.includes(c) ? 'Building' : left.has(c) ? 'Stop' : 'Road'}">${c === at ? `<span class="token">${g.face}</span>` : c === cop?.at ? '<svg viewBox="0 0 48 48"><path d="M6 22h36v14H6z" fill="#fff"/><path d="M12 22l5-9h14l5 9z" fill="#10272d"/><path d="M19 8h5v5h-5z" fill="#a8302a"/><path d="M24 8h5v5h-5z" fill="#33608f"/><circle cx="14" cy="37" r="5"/><circle cx="34" cy="37" r="5"/></svg>' : left.has(c) ? `<svg viewBox="0 0 48 48">${ART}</svg>` : t.walls.includes(c) ? `<svg viewBox="0 0 48 48"><path d="M7 8h34v36H7z" fill="${['#8a4a51', '#a86b5c', '#5f6f86'][c % 3]}"/><path d="M13 15h7v7h-7zM28 15h7v7h-7zM13 28h7v7h-7zM28 28h7v7h-7z" fill="#ffe2a8"/></svg>` : ''}</button>`).join('')}</div>`; };
      g.stage.onclick = (e) => { const c = +(e.target.closest('[data-c]')?.dataset.c ?? -1); if (over || !(P.adjacent(5, at, c) || (hot && c === at)) || t.walls.includes(c)) return; at = c; moves++; if (left.delete(c)) g.react(true); if (cop) { cop = P.patrolNext(t, cop); const was = inView; inView = P.watched(t, cop, at); if (inView && !was) { caught++; g.react(false); } } draw(); if (!left.size || moves >= max) { over = true; setTimeout(() => done(score()), 450); } };
      peek.step = () => { if (hot) return over ? null : g.stage.querySelector(`[data-c="${t.path[moves]}"]`); const to = t.best.find((x) => left.has(x)); return over || to === undefined ? null : g.stage.querySelector(`[data-c="${P.stepTowards(t, at, to)}"]`); }; draw();
    }, score);
  },
  pipes(g) {
    const p = P.pipes(R, 4), wire = g.theme === 'wire'; let t = 0, over = false;
    const tile = (m, wet) => `<svg viewBox="0 0 48 48"><g stroke="#10272d" stroke-width="${wire ? 9 : 18}">${[[1, 'M24 24V0'], [2, 'M24 24H48'], [4, 'M24 24V48'], [8, 'M24 24H0']].map(([b, d]) => (m & b ? `<path d="${d}"/>` : '')).join('')}</g><g stroke="${wet ? (wire ? '#ffd33d' : '#4fc3e8') : '#a3b5b6'}" stroke-width="${wire ? 5 : 12}" stroke-linecap="round">${[[1, 'M24 24V0'], [2, 'M24 24H48'], [4, 'M24 24V48'], [8, 'M24 24H0']].map(([b, d]) => (m & b ? `<path d="${d}"/>` : '')).join('')}</g></svg>`;
    return new Promise((done) => {
      const draw = () => { const f = P.flow(p); g.stage.innerHTML = `<div class="pipes"><b class="in" style="grid-row:${p.inRow + 1}">${wire ? 'Power' : 'Water'}</b>${p.tiles.map((m, c) => `<button data-c="${c}" style="grid-row:${Math.floor(c / 4) + 1};grid-column:${c % 4 + 2}" aria-label="Turn tile ${c + 1}">${tile(m, f.wet.has(c))}</button>`).join('')}<b class="out" style="grid-row:${p.outRow + 1}">${wire ? 'Lamp' : 'Tap'}</b></div>`; if (f.done && !over) { over = true; g.react(true); setTimeout(() => done(t < 25 ? 1 : 1 - (t - 25) / 50), 600); } };
      g.stage.onclick = (e) => { const c = e.target.closest('[data-c]'); if (!c || over) return; p.tiles[+c.dataset.c] = P.turn(p.tiles[+c.dataset.c]); draw(); };
      peek.step = () => { const c = p.path.find((x) => p.tiles[x] !== p.solved[x]); return over || c === undefined ? null : g.stage.querySelector(`[data-c="${c}"]`); };
      g.clock(50, (dt) => { t += dt; }).then(() => { if (!over) { over = true; done(.25); } }); draw();
    });
  },
  weigh(g) {
    const N = 3, unit = WEIGH[g.theme][2], f = (x) => (unit === '$' ? '$' + x : `${x} ${unit}`); let n = 0, score = 0, tries = 0, w, on;
    return race(g, 60, (done) => {
      const next = () => { if (n >= N) return done(score / N); w = P.weights(R); on = new Set(); tries = 0; draw(); };
      const sum = () => [...on].reduce((t, i) => t + w.w[i], 0);
      const draw = () => { const s = sum(); g.stage.innerHTML = `<div class="count">${n + 1} of ${N}</div><div class="scale"><b>${f(s)}</b><span>of ${f(w.target)}</span><div class="fill"><i style="width:${Math.min(100, s / w.target * 100)}%" class="${s > w.target ? 'no' : ''}"></i></div></div><div class="bits">${w.w.map((x, i) => `<button data-i="${i}" aria-pressed="${on.has(i)}">${f(x)}</button>`).join('')}</div>`; };
      g.stage.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || n >= N) return; const i = +b.dataset.i; on.has(i) ? on.delete(i) : on.add(i); const s = sum(); if (s > w.target) { tries++; g.react(false); } draw(); if (s === w.target) { g.react(true); score += Math.max(.5, 1 - Math.max(0, tries - 2) * .1); n++; peek.step = null; setTimeout(() => { arm(); next(); }, 450); w.done = true; } };
      const arm = () => { peek.step = () => { if (w.done) return null; const i = w.use.find((x) => !on.has(x)); return i === undefined ? null : g.stage.querySelector(`[data-i="${i}"]`); }; };
      next(); arm();
    }, () => score / N);
  },
  change(g) {
    const chips = g.theme === 'chips', N = 5, tiles = chips ? [100, 25, 10, 5, 1] : [10, 5, 1, .25, .1, .05]; let n = 0, score = 0, need, given, slips, say, wait = false; const c2 = (x) => Math.round(x * 100) / 100, f = (x) => (x < 1 ? Math.round(x * 100) + '¢' : '$' + x);
    return race(g, 55, (done) => {
      const next = () => { if (n >= N) return done(score / N); given = 0; slips = 0; wait = false; if (chips) { const b = pick([10, 20, 30, 40, 50, 60, 80, 90, 120, 150]); need = b * 1.5; say = `Blackjack on a $${b} bet`; } else { const cost = c2(1 + Math.floor(R() * 360) * .05), paid = cost < 5 ? 5 : cost < 10 ? 10 : 20; need = c2(paid - cost); if (!need) return next(); say = `$${cost.toFixed(2)} paid with $${paid}`; } draw(); };
      const draw = () => { g.stage.innerHTML = `<div class="count">${n + 1} of ${N}</div><div class="till"><b>${say}</b><span>You have given ${chips ? '$' + given : '$' + given.toFixed(2)}</span></div><div class="bits money">${tiles.map((t) => `<button data-t="${t}">${f(t)}</button>`).join('')}<button data-t="0" class="undo">Start again</button></div>`; };
      g.stage.onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b || wait || n >= N) return; const t = +b.dataset.t; if (!t) { given = 0; slips++; return draw(); } given = c2(given + t); if (given > need) { slips++; g.react(false); given = 0; draw(); flash($(g.stage, '.till'), false); return; } draw(); if (given === need) { wait = true; g.react(true); flash($(g.stage, '.till'), true); score += Math.max(.4, 1 - slips * .25); n++; setTimeout(next, 380); } };
      peek.step = () => { if (wait) return null; const t = tiles.find((x) => x <= c2(need - given)); return t ? g.stage.querySelector(`[data-t="${t}"]`) : null; }; next();
    }, () => score / N);
  },
  spot(g) {
    const N = 7; let n = 0, slips = 0, odd, lock = false;
    const DRAW = {
      cars: (o, i) => `<path d="M4 27h40v9H4z" fill="${['#a8302a', '#33608f', '#c4962f', '#2f8a4e'][i % 4]}"/><path d="M11 27l5-10h15l7 10z" fill="#cfe5e2"/><circle cx="13" cy="37" r="5"/>${o ? '' : '<circle cx="35" cy="37" r="5"/>'}`,
      cams: (o, i) => `<path d="M2 8h44v32H2z" fill="#0c1c1f"/><path d="M4 32h40v6H4z" fill="#26443f"/><path d="M${8 + i % 3 * 6} 16h12v16h-12z" fill="#35615a"/>${o ? '<circle cx="35" cy="19" r="3.500" fill="#9ff0d0"/><path d="M31 23h8l1 11h-10z" fill="#9ff0d0"/>' : ''}`,
      cards: (o, i) => `<path d="M11 3h26v42H11z" fill="#fff"/><path d="M14 6h20v36H14z" fill="#c62821"/><path d="M24 12l7 12-7 12-7-12z" fill="#fff"/>${o ? '<circle cx="31" cy="9" r="2.500" fill="#fff"/>' : ''}`,
      plans: (o, i) => `<path d="M3 5h42v38H3z" fill="#1f5fa8"/><path d="M9 11h30v26H9z" fill="none" stroke="#fff" stroke-width="2.500"/><path d="M${20 + i % 3 * 4} 11v14" stroke="#fff" stroke-width="2"/>${o ? '' : '<path d="M14 37h10" stroke="#1f5fa8" stroke-width="4"/><path d="M14 37v-9q9 0 10 9" fill="none" stroke="#fff" stroke-width="1.500"/>'}`,
    }[g.theme];
    const score = () => clamp((n - slips * .5) / N);
    return race(g, 24, (done) => {
      const next = () => { lock = false; if (n >= N) return done(score()); odd = Math.floor(R() * 20); g.stage.innerHTML = `<div class="count">${n + 1} of ${N}</div><div class="grid">${Array.from({ length: 20 }, (_, i) => `<button data-i="${i}" aria-label="Item ${i + 1}"><svg viewBox="0 0 48 48">${DRAW(i === odd, i + n)}</svg></button>`).join('')}</div>`; };
      g.stage.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || lock) return; const ok = +b.dataset.i === odd; flash(b, ok); g.react(ok); if (ok) { n++; lock = true; setTimeout(next, 180); } else slips++; };
      peek.step = () => (lock || n >= N ? null : g.stage.querySelector(`[data-i="${odd}"]`)); next();
    }, score);
  },
  async simon(g) {
    const names = SIMON[g.theme][2], ARROW = ['M34 10L14 24l20 14z', 'M10 34L24 14l14 20z', 'M10 14L24 34l14-20z', 'M14 10l20 14-20 14z']; let got = 0; const lens = [3, 4, 5];
    g.stage.innerHTML = `<div class="count">Watch</div><div class="pads">${names.map((x, i) => `<button data-i="${i}" class="p${i}">${g.theme === 'spin' ? `<svg viewBox="0 0 48 48"><path d="${ARROW[i]}" fill="#fff"/></svg>` : ''}${x}</button>`).join('')}</div>`;
    const pads = [...g.stage.querySelectorAll('[data-i]')], say = $(g.stage, '.count');
    for (const len of lens) {
      const seq = Array.from({ length: len }, () => Math.floor(R() * 4)); peek.step = null; say.textContent = 'Watch'; await g.wait(500);
      for (const x of seq) { pads[x].classList.add('lit'); await g.wait(360); pads[x].classList.remove('lit'); await g.wait(150); }
      say.textContent = 'Your turn';
      got += await new Promise((ok) => { let k = 0, over = false; const end = (v) => { if (!over) { over = true; g.stage.onclick = null; ok(v); } };
        g.stage.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || over) return; const right = +b.dataset.i === seq[k]; flash(b, right); g.react(right); if (!right) return end(k / len * .7); if (++k === len) end(1); };
        peek.step = () => (over ? null : pads[seq[k]]); g.clock(10).then(() => end(k / len * .7)); });
    }
    return got / lens.length;
  },
  scrub(g) {
    const C = 7, W = 5, BACK = { plate: '<circle cx="70" cy="50" r="46" fill="#fff"/><circle cx="70" cy="50" r="32" fill="#e3f1ef"/><circle cx="70" cy="50" r="30" fill="#fff"/>', car: '<path d="M6 48q2-14 16-15l16-18h52l18 18q22 1 26 15v22H6z" fill="#a8302a"/><path d="M42 19h20v14H30zM67 19h20l12 14H67z" fill="#cfe5e2"/><circle cx="34" cy="72" r="14" fill="#10272d"/><circle cx="34" cy="72" r="6" fill="#cfe0dd"/><circle cx="106" cy="72" r="14" fill="#10272d"/><circle cx="106" cy="72" r="6" fill="#cfe0dd"/>', floor: Array.from({ length: 35 }, (_, i) => `<path d="M${i % 7 * 20} ${Math.floor(i / 7) * 20}h20v20h-20z" fill="${(i % 7 + Math.floor(i / 7)) % 2 ? '#f4efe4' : '#0b5563'}"/>`).join(''), teeth: '<path d="M4 14q66-28 132 0v72q-66 28-132 0z" fill="#d6687a"/>' + Array.from({ length: 12 }, (_, i) => `<rect x="${12 + i % 6 * 20}" y="${i < 6 ? 18 : 52}" width="17" height="30" rx="6" fill="#fff"/>`).join('') }[g.theme];
    const hp = Array.from({ length: C * W }, () => 3), cleaned = () => hp.reduce((t, x) => t + (3 - x), 0) / (C * W * 3);
    return race(g, 18, (done) => {
      g.stage.innerHTML = `<div class="count">Rub it clean</div><div class="scrub"><svg viewBox="0 0 140 100" preserveAspectRatio="none">${BACK}</svg><div class="grime">${hp.map((_, i) => `<button data-i="${i}" tabindex="-1" aria-label="Grime" style="--a:${(i * 47) % 60}deg"></button>`).join('')}</div></div>`;
      const cells = [...g.stage.querySelectorAll('[data-i]')], say = $(g.stage, '.count'); let last = null, over = false;
      const rub = (el, force) => { const i = +(el?.dataset?.i ?? -1); if (i < 0 || over || (i === last && !force)) return; last = i; if (hp[i] > 0) { hp[i]--; cells[i].style.opacity = hp[i] / 3; } const c = cleaned(); say.textContent = Math.round(c * 100) + '% clean'; if (c >= 1) { over = true; g.react(true); setTimeout(() => done(1), 350); } };
      const box = $(g.stage, '.scrub'); box.onpointermove = (e) => { if (e.pointerType === 'mouse' && !e.buttons) return; rub(document.elementFromPoint(e.clientX, e.clientY)); }; box.onpointerdown = (e) => { e.target.releasePointerCapture?.(e.pointerId); last = null; };
      box.onclick = (e) => rub(e.target, true); peek.step = () => (over ? null : cells[hp.findIndex((x) => x > 0)]);
    }, cleaned);
  },
};
Object.assign(GAMES, worksite({ $, flash, race, clamp, peek }));
const base = GAMES.route; GAMES.route = (g) => { g.face = g.stage.closest('.game').querySelector('.gface').innerHTML; return base(g); };
