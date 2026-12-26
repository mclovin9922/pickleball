// The quick shift games: ten seconds or so each. games.js merges them with the others and hands over its helpers.
import * as P from '../engine/puzzles.js';
import { ITEM, svg } from './worksite.js';

const N9 = [...Array(9).keys()];
/** title, how, what to grab, what to leave */
export const GRAB = {
  proof: ['Bag the evidence', 'Grab the pages before they burn. Leave the sparks.', 'paper', 'spark'],
  plates: ['Clear the pass', 'Grab the plates. Leave the knives.', 'plate', 'knife'], glasses: ['Clear the bar', 'Grab the glasses. Leave the knives.', 'glass', 'knife'],
  boxes: ['Unload the truck', 'Grab the boxes. Leave the bricks.', 'box', 'brick'], papers: ['Paper everywhere', 'Grab the pages. Leave the coffee.', 'paper', 'coffee'],
  letters: ['Windy round', 'Grab the letters. Leave the bricks.', 'letter', 'brick'], treats: ['Drop it, boy', 'Grab the chocolate before the dogs do. Leave the biscuits.', 'choc', 'treat'],
  parts: ['Save the parts', 'Grab the bolts. Leave the sparks.', 'bolt', 'spark'], keys: ['Find the keys', 'Grab the keys. Leave the sparks.', 'key', 'spark'],
  pills: ['Restock the shelf', 'Grab the bottles. Leave the needles.', 'bottle', 'needle'], chips: ['Spilled chips', 'Grab the chips. Leave the cigarettes.', 'chip', 'butt'],
};
const NAME = { plate: 'plates', glass: 'glasses', box: 'boxes', paper: 'pages', letter: 'letters', treat: 'biscuits', bolt: 'bolts', key: 'keys', bottle: 'bottles', chip: 'chips' };
/** title, how, what to count, what gets in the way */
export const TALLY = {
  plates: ['Count the plates', 'One quick look. How many plates?', 'plate', 'glass'], glasses: ['Count the glasses', 'One quick look. How many glasses?', 'glass', 'bottle'], boxes: ['Count the stock', 'One quick look. How many boxes?', 'box', 'brick'],
  papers: ['Count the pages', 'One quick look. How many pages?', 'paper', 'letter'], letters: ['Count the post', 'One quick look. How many letters?', 'letter', 'paper'], dogs: ['Count the biscuits', 'One quick look. How many biscuits?', 'treat', 'choc'],
  parts: ['Count the bolts', 'One quick look. How many bolts?', 'bolt', 'spark'], keys: ['Count the keys', 'One quick look. How many keys?', 'key', 'bolt'], pills: ['Count the bottles', 'One quick look. How many bottles?', 'bottle', 'glass'], chips: ['Count the chips', 'One quick look. How many chips?', 'chip', 'plate'],
};
const upTo = (list) => () => list, from = (lo, step, f = (x) => x) => () => { let v = lo; return N9.map(() => f(v += 1 + Math.floor(Math.random() * step))); };
/** title, how, nine labels in the right order */
export const QUEUE = {
  tickets: ['Now serving', 'Tap the tickets from lowest to highest.', from(10, 7)], doors: ['House numbers', 'Tap the doors from lowest to highest.', from(1, 9)], beds: ['Ward round', 'Tap the beds from lowest to highest.', from(0, 4, (x) => 'Bed ' + x)],
  times: ['Book them in', 'Tap the times from first to last.', upTo(['8:15', '8:40', '9:05', '9:50', '10:20', '11:10', '11:45', '12:30', '1:15'])], files: ['File them away', 'Tap the files from A to Z.', upTo(['Abel', 'Cruz', 'Diaz', 'Fox', 'Ilves', 'Marsh', 'Olin', 'Reed', 'Yates'])],
  bills: ['Count it up', 'Tap the amounts from smallest to largest.', from(3, 40, (x) => '$' + x)], stops: ['Call the stops', 'Tap the stops from first to last.', from(0, 5, (x) => 'Stop ' + x)], sizes: ['Lay out the sizes', 'Tap from smallest to largest.', from(3, 3, (x) => x + ' mm')],
  steps: ['By the book', 'Tap the steps in order.', upTo(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'])],
};
/** title, how */
export const FLICK = {
  sign: ['Freestyle', 'Go where the arrow points. Red means the opposite.'], traffic: ['Wave them in', 'Point the way the arrow goes. Red means the opposite.'], floor: ['Mind the wet patch', 'Step where the arrow points. Red means the opposite.'],
  leash: ['Tangled leads', 'Pull the way the arrow points. Red means the opposite.'], sticks: ['Rough air', 'Push the stick where the arrow points. Red means the opposite.'], lines: ['Pass it along', 'Send it the way the arrow points. Red means the opposite.'],
  shake: ['Shake it up', 'Shake the way the arrow points. Red means the opposite.'], weave: ['Bob and weave', 'Move where the arrow points, fast. Red means the opposite.'],
};
/** title, how, what rides the belt */
export const BELT = {
  plates: ['Check the plates', 'Pull the cracked ones off the belt.', 'plate'], boxes: ['Check the boxes', 'Pull the torn ones off the belt.', 'box'], letters: ['Check the post', 'Pull the torn ones off the belt.', 'letter'], parts: ['Check the parts', 'Pull the cracked ones off the belt.', 'bolt'],
  pills: ['Check the bottles', 'Pull the cracked ones off the belt.', 'bottle'], glasses: ['Check the glasses', 'Pull the cracked ones off the belt.', 'glass'], papers: ['Check the pages', 'Pull the torn ones off the belt.', 'paper'], chips: ['Check the chips', 'Pull the cracked ones off the belt.', 'chip'],
  product: ['Check the packets', 'Pull the split ones off the belt.', 'box'],
};
/** title, how, the button's word, the colour inside */
export const PUMP = {
  tyre: ['Pump the tyres', 'Tap fast to fill it to the gold, then stop.', 'Pump', '#5f7f8c'], keg: ['Prime the kegs', 'Tap fast to fill it to the gold, then stop.', 'Pump', '#c98a35'], jack: ['Jack it up', 'Tap fast to lift it to the gold, then stop.', 'Lift', '#a8302a'], chair: ['Raise the chair', 'Tap fast to lift it to the gold, then stop.', 'Lift', '#7a4a8a'],
  cuff: ['Blood pressure', 'Tap fast to squeeze it to the gold, then stop.', 'Squeeze', '#a8302a'], mop: ['Wring it out', 'Tap fast to wring it to the gold, then stop.', 'Wring', '#3a7f92'], gas: ['Raise the pressure', 'Tap fast to bring it to the gold, then stop.', 'Pump', '#5c7f42'], blitz: ['Bag blitz', 'Punch fast until it hits the gold, then stop.', 'Punch', '#a8302a'],
};
/** title, how, your colour, what is in the way */
export const DRIVE = {
  van: ['Beat the traffic', 'Change lanes and touch nothing.', '#8a4a2a', 'car'], bus: ['Keep to time', 'Change lanes and touch nothing.', '#0b5563', 'car'], tow: ['Road test', 'Change lanes and touch nothing.', '#c4962f', 'car'], cart: ['Trolley run', 'Change aisles and touch nothing.', '#7f9a9c', 'box'],
  gurney: ['Clear the corridor', 'Change sides and touch nothing.', '#e9e0cd', 'box'], boat: ['No lights', 'Change course and touch nothing.', '#4a3a2c', 'rock'], taxi: ['Taxi to the runway', 'Change lanes and touch nothing.', '#dfe5e6', 'cone'], tail: ['Two cars back', 'Change lanes and touch nothing.', '#33424c', 'car'], chase: ['After them', 'Change lanes and touch nothing.', '#1f3a5a', 'car'], getaway: ['Lose them', 'Change lanes and touch nothing.', '#16191d', 'cop'],
};
/** title, how, how heavy it is, how wide the gaps are */
export const DRONE = { phone: ['Over the wall', 'Hold to climb, let go to drop. Miss the towers and the lights.', 1, .2], parcel: ['The heavy parcel', 'Hold to climb, let go to drop. It is heavier than it looks.', 1.3, .17] };
/** title, how, how many lights, how fast they swing */
export const SNEAK = { under: ['Behind the club', 'Hold to walk, let go to stop. Do not be seen going in.', 3, 2.0], yard: ['Across the yard', 'Hold to run, let go to stop. Do not be in a light.', 3, 1.95], quay: ['Along the quay', 'Hold to run, let go to stop. Stay out of the light.', 3, 2.1], out: ['Under the lights', 'Hold to run, let go to stop. There are two of you now.', 4, 2.4] };
/** title, how, what the number is */
export const CODE = {
  door: ['Door codes', 'Copy each code, fast.', 'Door'], pin: ['Ring it up', 'Copy each number, fast.', 'Item'], dose: ['Enter the doses', 'Copy each number, fast.', 'Chart'], docket: ['Log the dockets', 'Copy each number, fast.', 'Docket'], part: ['Order the parts', 'Copy each number, fast.', 'Part'],
  phone: ['Dial out', 'Copy each number, fast.', 'Extension'], claim: ['Key it in', 'Copy each number, fast.', 'Entry'], radio: ['Change frequency', 'Copy each number, fast.', 'Tower'], locks: ['Combination locks', 'Copy each code, fast.', 'Crate'],
};
/** title, how, what you are holding */
export const BALANCE = {
  tray: ['Steady tray', 'Tap left and right to keep it level.', 'glass'], plates: ['Too many plates', 'Tap left and right to keep it level.', 'plate'], boxes: ['One trip', 'Tap left and right to keep it level.', 'box'], sample: ['Do not spill', 'Tap left and right to keep it level.', 'bottle'], beam: ['Guide the beam', 'Tap left and right to keep it level.', 'bolt'], papers: ['The whole archive', 'Tap left and right to keep it level.', 'paper'], chips: ['Carry the rack', 'Tap left and right to keep it level.', 'chip'],
};

const ARROW = ['M31 8L15 24l16 16', 'M8 31L24 15l16 16', 'M8 17l16 16 16-16', 'M17 8l16 16-16 16'], arrow = (d, c = 'currentColor') => svg(`<path d="${ARROW[d]}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`), DIR = ['Left', 'Up', 'Down', 'Right'];
const CRACK = '<path d="M22 4l5 13-9 8 9 7-5 13" fill="none" stroke="#14191c" stroke-width="4.500" stroke-linejoin="round"/>';
const BOAT = '<path d="M24 2q13 16 11 42H13Q11 18 24 2z" fill="#7a5236"/><path d="M24 9q8 12 7 30H17q-1-18 7-30z" fill="#4a3220"/><path d="M17 21h14v5H17zM16 31h16v5H16z" fill="#a9804e"/>', ROCK = '<path d="M6 38l5-18 11-9 13 6 8 19-9 6H13z" fill="#5a605e"/><path d="M11 20l11-9 4 12-9 6z" fill="#7d8582"/><path d="M3 41q10-5 20 0t22 0" fill="none" stroke="#c9dadc" stroke-width="3"/>', BUOY = '<path d="M14 36l6-24h8l6 24z" fill="#b5392f"/><path d="M17 26h14l1.500 5h-17z" fill="#efe6d2"/><circle cx="24" cy="9" r="4" fill="#ffcf5a"/><path d="M4 39q10-5 20 0t20 0" fill="none" stroke="#c9dadc" stroke-width="3"/>';
const car = (c, cop) => `<svg viewBox="0 0 40 64" aria-hidden="true"><rect x="3" y="3" width="34" height="58" rx="9" fill="${c}"/><path d="M8 18h24l-3 9H11zM11 47h18l3 7H8z" fill="#0f1a1e"/>${cop ? '<path d="M8 31h12v7H8z" fill="#d8463a"/><path d="M20 31h12v7H20z" fill="#4f86d0"/>' : '<path d="M7 4h6v4H7zM27 4h6v4h-6z" fill="#ffe2a0"/>'}</svg>`;

/** Press and hold anywhere on the picture, the button, or the space bar. */
const holder = (st, box, btn, set) => { for (const el of [box, btn]) { el.onpointerdown = (e) => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); set(true); }; el.onpointerup = el.onpointercancel = () => set(false); el.oncontextmenu = (e) => e.preventDefault(); } btn.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; btn.onkeyup = btn.onblur = () => set(false); btn.focus?.({ preventScroll: true }); };
export const quick = ({ $, flash, race, clamp, peek, press }) => {
  const R = Math.random, int = (n) => Math.floor(R() * n);
  return {
    /** Things pop up for a moment. Take the right ones. */
    grab(g) {
      const [, , good, bad] = GRAB[g.theme], N = 16, kinds = P.shuffle(R, Array.from({ length: N }, (_, i) => i >= 5)), want = N - 5, st = g.stage, up = new Map(); let sent = 0, got = 0, slips = 0, next = .25, lost = 0;
      st.innerHTML = `<div class="count"></div><div class="holes">${N9.map((i) => `<button data-i="${i}" aria-label="Spot ${i + 1}"></button>`).join('')}</div>`;
      const cells = [...st.querySelectorAll('[data-i]')], say = () => { $(st, '.count').textContent = `${got} of ${want}`; }; say();
      return new Promise((done) => {
        const end = () => done((got - slips * .5) / want), clear = (i) => { up.delete(i); cells[i].innerHTML = ''; };
        press($(st, '.holes'), (e) => { const i = +(e.target.closest('[data-i]')?.dataset.i ?? -1), x = up.get(i); if (!x) return; x.ok ? got++ : slips++; clear(i); flash(cells[i], x.ok); g.react(x.ok); say(); });
        peek.step = () => cells[[...up].find(([, x]) => x.ok)?.[0]];
        g.clock(9, (dt, t) => {
          if (sent < N && t >= next) { const free = N9.filter((i) => !up.has(i)), i = free[int(free.length)], ok = kinds[sent]; cells[i].innerHTML = svg(ITEM[ok ? good : bad]); up.set(i, { ok, end: t + 1.2 - sent * .03 }); sent++; next += .46 - sent * .008; }
          for (const [i, x] of [...up]) if (t >= x.end) { if (x.ok) lost++; clear(i); }
          if (sent >= N && !up.size) end();
        }).then(end);
      });
    },
    /** A glance, then a number. */
    async tally(g) {
      const [, , good, bad] = TALLY[g.theme], N = 4, st = g.stage; let score = 0;
      for (let r = 0; r < N; r++) {
        const n = 3 + r + int(3), other = 2 + int(3), spots = P.shuffle(R, [...Array(20).keys()]), show = new Map(spots.slice(0, n + other).map((c, i) => [c, i < n]));
        st.innerHTML = `<div class="count">${r + 1} of ${N}. How many ${NAME[good]}?</div><div class="glance">${Array.from({ length: 20 }, (_, i) => `<i>${show.has(i) ? svg(ITEM[show.get(i) ? good : bad]) : ''}</i>`).join('')}</div><div class="bins answers" style="--n:4"></div>`; peek.step = null;
        await g.wait(850 + n * 70); $(st, '.glance').classList.add('hide');
        const lo = Math.max(1, n - int(4)), box = $(st, '.answers'); box.innerHTML = [0, 1, 2, 3].map((k) => `<button data-n="${lo + k}">${lo + k}</button>`).join('');
        score += await new Promise((ok) => { let over = false; const end = (v) => { if (!over) { over = true; peek.step = null; ok(v); } };
          press(box, (e) => { const b = e.target.closest('[data-n]'); if (!b || over) return; const off = Math.abs(+b.dataset.n - n); flash(b, !off); g.react(!off); $(st, '.glance').classList.remove('hide'); setTimeout(() => end(off ? off === 1 ? .35 : 0 : 1), 260); });
          peek.step = () => box.querySelector(`[data-n="${n}"]`); g.clock(3.5).then(() => end(0)); });
      }
      return score / N;
    },
    /** Nine labels, scattered. Tap them in order. */
    queue(g) {
      const labels = QUEUE[g.theme][2](), at = P.shuffle(R, N9), st = g.stage; let n = 0, slips = 0;
      return race(g, 10, (done) => {
        st.innerHTML = `<div class="count">${labels[0]} first</div><div class="holes text">${at.map((k) => `<button data-k="${k}">${labels[k]}</button>`).join('')}</div>`; const box = $(st, '.holes');
        press(box, (e) => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; const ok = +b.dataset.k === n; g.react(ok); if (!ok) { slips++; return flash(b, false); } b.disabled = true; n++; $(st, '.count').textContent = `${n} of 9`; if (n === 9) setTimeout(() => done(clamp(1 - slips * .1)), 200); });
        peek.step = () => box.querySelector(`[data-k="${n}"]`);
      }, () => clamp(n / 9 - slips * .1));
    },
    /** Arrows, one after another, each on its own short clock. */
    flick(g) {
      const fast = g.theme === 'weave', N = 10, st = g.stage; let i = 0, good = 0, d, flip, left, lock = true;
      st.innerHTML = `<div class="count"></div><div class="arrow"></div><i class="fuse"><u></u></i><div class="cross">${DIR.map((x, k) => `<button data-d="${k}" class="a${k}" aria-label="${x}">${arrow(k)}</button>`).join('')}</div>`;
      const face = $(st, '.arrow'), bar = $(st, '.fuse u'), btns = [...st.querySelectorAll('[data-d]')], each = () => (fast ? .95 : 1.25) - i * .03;
      return new Promise((done) => {
        const next = () => { if (i >= N) return done(good / N); d = int(4); flip = R() < .3; left = each(); lock = false; face.className = 'arrow' + (flip ? ' flip' : ''); face.innerHTML = arrow(d); $(st, '.count').textContent = `${good} right, ${N - i} to go`; };
        const answer = (k) => { if (lock) return; const ok = k === (flip ? 3 - d : d); lock = true; good += ok; i++; flash(face, ok); g.react(ok); setTimeout(next, 110); };
        press($(st, '.cross'), (e) => { const b = e.target.closest('[data-d]'); if (b) answer(+b.dataset.d); });
        const keys = (e) => { const k = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].indexOf(e.key); if (!st.isConnected) return removeEventListener('keydown', keys); if (k >= 0) { e.preventDefault(); answer(k); } }; addEventListener('keydown', keys);
        peek.step = () => (lock ? null : btns[flip ? 3 - d : d]); next();
        g.clock(N * 1.5, (dt) => { if (lock) return; left -= dt; bar.style.transform = `scaleX(${Math.max(0, left / each())})`; if (left <= 0) answer(-1); }).then(() => done(good / N));
      });
    },
    /** A belt that will not stop. Tap the broken ones. */
    belt(g) {
      const item = BELT[g.theme][2], N = 15, BAD = 6, kinds = P.shuffle(R, Array.from({ length: N }, (_, i) => i < BAD)), st = g.stage, on = []; let sent = 0, got = 0, slips = 0, gone = 0, next = .1;
      st.innerHTML = `<div class="count"></div><div class="belts"><div></div><div></div></div>`; const rows = st.querySelectorAll('.belts>div'), say = () => { $(st, '.count').textContent = `${got} of ${BAD} pulled`; }; say();
      return new Promise((done) => {
        const end = () => done((got - slips * .5) / BAD), drop = (x) => { on.splice(on.indexOf(x), 1); gone++; };
        press($(st, '.belts'), (e) => { const el = e.target.closest('button'), x = on.find((y) => y.el === el); if (!x) return; if (x.bad) got++; else slips++; flash(el, x.bad); g.react(x.bad); el.classList.add('gone'); setTimeout(() => el.remove(), 200); drop(x); say(); if (gone >= N) end(); });
        peek.step = () => on.find((x) => x.bad && x.x > .05)?.el;
        g.clock(12, (dt, t) => {
          if (sent < N && t >= next) { const bad = kinds[sent], el = document.createElement('button'), r = sent % 2; el.setAttribute('aria-label', bad ? 'Broken' : 'Fine'); el.innerHTML = svg(ITEM[item] + (bad ? CRACK : '')); rows[r].append(el); on.push({ el, bad, r, x: 0, v: 1 / (2.5 - sent * .06) }); sent++; next += .44; }
          for (const x of [...on]) { x.x += dt * x.v; const p = x.x * 116 - 8; x.el.style.left = (x.r ? 100 - p : p) + '%'; if (x.x >= 1) { x.el.remove(); drop(x); if (x.bad) g.react(false); } }
          if (gone >= N) end();
        }).then(end);
      });
    },
    /** Tap it up to the gold and stop. It leaks. */
    pump(g) {
      const [, , word, ink] = PUMP[g.theme], N = 3, W = .17, st = g.stage; let n = 0, score = 0, y = 0, zone, last = -9, t = 0, lock = false;
      st.innerHTML = `<div class="count"></div><div class="gauge wide"><div class="lvl2" style="background:${ink}"></div><div class="zone"></div></div><button class="big-btn">${word}</button>`; const lvl = $(st, '.lvl2'), z = $(st, '.zone'), btn = $(st, '.big-btn');
      return new Promise((done) => {
        const next = () => { if (n >= N) return done(score / N); y = 0; last = -9; lock = false; zone = .5 + R() * .3; z.style.cssText = `bottom:${zone * 100}%;height:${W * 100}%`; $(st, '.count').textContent = `${n + 1} of ${N}`; };
        const settle = () => { lock = true; const off = Math.max(zone - y, y - zone - W), p = off <= 0 ? 1 : off < .07 ? .5 : 0; score += p; n++; flash($(st, '.gauge'), p === 1); g.react(p === 1); setTimeout(next, 320); };
        press(btn, () => { if (lock) return; y = Math.min(1, y + .085); last = t; if (y >= 1) settle(); });
        peek.step = () => (!lock && y < zone + W * .5 ? btn : null); next();
        g.clock(11, (dt, now) => { t = now; if (lock) return; y = Math.max(0, y - dt * .06); lvl.style.height = y * 100 + '%'; if (last > 0 && t - last > .5) settle(); }).then(() => done(score / N));
      });
    },
    /** Three lanes, and everything in them is in a hurry. */
    /** One button: hold to climb. Eight gaps, and the last one is his window. */
    drone(g) {
      const [, , heavy, half] = DRONE[g.theme], N = 8, st = g.stage, gates = []; let y = .5, v = 0, down = false, hits = 0, last = .5;
      for (let i = 0; i < N; i++) { last = Math.max(.27, Math.min(.73, last + (R() - .5) * .62)); gates.push({ x: 1.25 + i * .62, c: i === N - 1 ? .55 : last, h: half }); }
      st.innerHTML = `<div class="count"></div><div class="night3"><b class="moon3"></b>${gates.map((q, i) => `<i class="tower ${i === N - 1 ? 'last' : ''}" style="top:${(q.c + q.h) * 100}%"></i><i class="beam3" style="height:${(q.c - q.h) * 100}%"></i>`).join('')}<i class="window3"></i><i class="fly">${svg('<path d="M4 12h16M28 12h16M12 12v7M36 12v7" stroke="#d9dedb" stroke-width="3"/><path d="M10 18h28l-5 9H15z" fill="#8b9296"/><circle cx="24" cy="22" r="3" fill="#d6392e"/><path d="M24 27v7" stroke="#cdbd9d" stroke-width="2"/><path d="M18 34h12v11H18z" fill="#c98d52"/>')}</i></div><button class="big-btn">Hold to climb</button>`;
      const box = $(st, '.night3'), fly = $(st, '.fly'), els = [...st.querySelectorAll('.tower')], beams = [...st.querySelectorAll('.beam3')], win = $(st, '.window3'), btn = $(st, '.big-btn'), say = () => { $(st, '.count').textContent = hits ? `${hits} knock${hits > 1 ? 's' : ''}` : 'Clean so far'; }, set = (d) => { down = d; btn.classList.toggle('held', d); }; say(); win.style.top = gates[N - 1].c * 100 + '%'; holder(st, box, btn, set);
      peek.step = () => { const q = gates.find((e) => e.x > .16); set(y + v * .16 > (q ? q.c : .5)); return null; };
      return new Promise((done) => { const end = () => done(clamp(1 - hits * .2)); g.clock(14, (dt, t) => {
        v += (down ? -1.9 : 1.75 * heavy) * dt; v *= 1 - 1.5 * dt; y = Math.max(.04, Math.min(.96, y + v * dt)); if (y <= .04 || y >= .96) v = 0; fly.style.top = y * 100 + '%'; fly.style.setProperty('--tip', (v * 26).toFixed(1) + 'deg');
        gates.forEach((q, i) => { q.x -= dt * (.42 + t * .008); els[i].style.left = beams[i].style.left = q.x * 100 + '%'; if (!q.hit && Math.abs(q.x - .2) < .055 && Math.abs(y - q.c) > q.h - .035) { q.hit = true; hits++; flash(box, false); g.react(false); say(); } else if (!q.hit && !q.ok && q.x < .12) { q.ok = true; g.react(true); } }); win.style.left = (gates[N - 1].x + .02) * 100 + '%';
        if (gates[N - 1].x < .1) end(); }).then(end); });
    },
    /** One button: hold to run. Stop in the dark, and cross when the light swings away. */
    sneak(g) {
      const [, , n0, w0] = SNEAK[g.theme], hard = g.o.hard || 0, n = n0 + (hard > 2), w = w0 * (1 + .07 * hard), st = g.stage, L = Array.from({ length: n }, (_, i) => ({ x: (i + .75) / (n + .5), t: R() * 6.283, w: w * (.88 + R() * .24) })), HW = .26 / (n + .5), V = .245, two = g.theme === 'out'; let x = 0, down = false, hits = 0, froze = 0, back = 0;
      const man = '<g fill="#e9e0cd"><circle cx="24" cy="10" r="6"/><path d="M17 18h14l2 14h-5l-1 13h-6l-1-13h-5z"/></g>';
      st.innerHTML = `<div class="count"></div><div class="yard3">${L.map((q) => `<i class="lit3" style="left:${q.x * 100}%;width:${HW * 200}%"></i>`).join('')}${Array.from({ length: n + 1 }, (_, i) => `<i class="crate3" style="left:${(i ? (L[i - 1].x + (L[i]?.x ?? 1)) / 2 : .02) * 100}%"></i>`).join('')}<i class="gate3"></i><i class="run3">${svg(man)}${two ? svg(man) : ''}</i></div><button class="big-btn">Hold to run</button>`;
      const box = $(st, '.yard3'), me = $(st, '.run3'), els = [...st.querySelectorAll('.lit3')], btn = $(st, '.big-btn'), set = (d) => { down = d; btn.classList.toggle('held', d); }, say = () => { $(st, '.count').textContent = hits ? `Seen ${hits === 1 ? 'once' : hits === 2 ? 'twice' : hits + ' times'}` : 'Nobody has seen you'; }, at = (q, t) => Math.sin(q.t + t * q.w), hot = (q, t) => Math.abs(at(q, t)) < .4; let now = 0; say(); holder(st, box, btn, set);
      peek.step = () => { const q = L.find((e) => e.x + HW > x); if (!q || x > q.x - HW) { set(true); return null; } const a = (q.x - HW - x) / V, b = (q.x + HW - x) / V; let ok = true; for (let u = Math.max(0, a - .1); u < b + .1; u += .04) if (hot(q, now + u)) ok = false; set(ok || a > .12); return null; };
      return new Promise((done) => { g.clock(16, (dt, t) => {
        now = t; if (froze > 0) { froze -= dt; x += (back - x) * Math.min(1, dt * 9); } else if (down) x += V * dt; me.style.left = x * 100 + '%'; me.classList.toggle('go', down && froze <= 0);
        L.forEach((q, i) => { const p = at(q, t), h = hot(q, t); els[i].style.setProperty('--y', (p * 62).toFixed(1) + '%'); els[i].classList.toggle('hot', h); if (h && froze <= 0 && Math.abs(x - q.x) < HW) { hits++; froze = .55; back = Math.max(0, i ? (L[i - 1].x + q.x) / 2 : 0); flash(box, false); g.react(false); say(); } });
        if (x >= .985) { g.react(true); done(clamp(1 - hits * .2)); } }).then(() => done(clamp(x * .55 - hits * .1))); });
    },
    drive(g) {
      const [, , mine, what] = DRIVE[g.theme], hard = g.o.hard, N = [7, 10, 14, 18][hard] ?? 11, quick = hard > 1 ? .06 * hard : 0, st = g.stage, rows = []; let lane = 1, sent = 0, hits = 0, past = 0, next = .2, free = 1;
      st.innerHTML = `<div class="count"></div><div class="road3${what === 'rock' ? ' sea3' : ''}"><i class="me">${what === 'rock' ? svg(BOAT) : car(mine)}</i></div><div class="bins" style="--n:2"><button data-d="-1" aria-label="Left">${arrow(0)}</button><button data-d="1" aria-label="Right">${arrow(3)}</button></div>`;
      const box = $(st, '.road3'), me = $(st, '.me'), say = () => { $(st, '.count').textContent = hits ? `${hits} hit` : 'Clean so far'; }, go = (d) => { lane = Math.max(0, Math.min(2, lane + d)); me.style.left = (lane * 2 + 1) / 6 * 100 + '%'; }; go(0); say();
      const thing = () => (what === 'cop' ? car('#e9e0cd', true) : what === 'car' ? car(['#a8302a', '#33608f', '#5c7f42', '#8a6db0'][int(4)]) : what === 'rock' ? svg(int(3) ? ROCK : BUOY) : what === 'cone' ? svg('<path d="M20 5h8l9 34H11z" fill="#e8772c"/><path d="M17 18h14l2 8H15z" fill="#fff"/><path d="M5 38h38v6H5z" fill="#a3541f"/>') : svg(ITEM.box));
      press($(st, '.bins'), (e) => { const b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); }); box.onpointerdown = (e) => { const r = box.getBoundingClientRect(), to = Math.floor((e.clientX - r.left) / r.width * 3); go(Math.sign(to - lane)); };
      const keys = (e) => { if (!st.isConnected) return removeEventListener('keydown', keys); const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(d); } }; addEventListener('keydown', keys);
      peek.step = () => { const r = rows.find((x) => !x.met); if (!r || !r.in.includes(lane)) return null; const to = [0, 1, 2].filter((l) => !r.in.includes(l)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0]; return st.querySelector(`[data-d="${Math.sign(to - lane)}"]`); };
      return new Promise((done) => { const end = () => done(clamp(1 - hits * (hard == null ? .16 : Math.max(.14, 1.8 / N))));
        g.clock(N + 1, (dt, t) => {
          if (sent < N && t >= next) { const open = Math.max(0, Math.min(2, free + int(3) - 1)), taken = [0, 1, 2].filter((l) => l !== open), use = sent > 2 && R() < .6 ? taken : [taken.includes(free) ? free : taken[int(2)]]; free = open; const els = use.map((l) => { const el = document.createElement('i'); el.className = 'jam'; el.innerHTML = thing(); el.style.left = (l * 2 + 1) / 6 * 100 + '%'; box.append(el); return el; }); rows.push({ in: use, els, y: 0, v: 1 / Math.max(1.02, 1.7 - quick - sent * .04) }); sent++; next += Math.max(.56, .74 - quick / 2 - sent * .01); }
          for (const r of [...rows]) { r.y += dt * r.v; for (const el of r.els) el.style.top = r.y * 120 - 22 + '%';
            if (!r.met && r.y > .78) { if (r.y < .93 && r.in.includes(lane)) { r.met = true; hits++; flash(box, false); g.react(false); say(); } else if (r.y >= .93) { r.met = true; past++; } }
            if (r.y >= 1) { r.els.forEach((e) => e.remove()); rows.splice(rows.indexOf(r), 1); } }
          if (sent >= N && !rows.length) end();
        }).then(end); });
    },
    /** A keypad and three numbers. */
    code(g) {
      const N = 3 + ((g.o.hard || 0) > 2), st = g.stage, label = CODE[g.theme][2]; let n = 0, k = 0, slips = 0, want;
      return race(g, 11 + (N - 3) * 3, (done) => {
        st.innerHTML = `<div class="count"></div><div class="readout"><small></small><b></b></div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button data-d="${d}">${d}</button>`).join('')}</div>`;
        const draw = () => { $(st, '.count').textContent = `${n + 1} of ${N}`; $(st, 'small').textContent = `${label} ${10 + n * 7}`; $(st, '.readout b').innerHTML = [...want].map((c, i) => `<i class="${i < k ? 'got' : i === k ? 'now' : ''}">${c}</i>`).join(''); };
        const next = () => { if (n >= N) return done(clamp(1 - slips * .08)); want = Array.from({ length: 4 + (n > 0) }, () => int(10)).join(''); k = 0; draw(); };
        const hit = (d) => { if (n >= N) return; const ok = +want[k] === d; g.react(ok); if (!ok) { slips++; return flash($(st, '.readout'), false); } if (++k >= want.length) { flash($(st, '.readout'), true); n++; next(); } else draw(); };
        press($(st, '.keypad'), (e) => { const b = e.target.closest('[data-d]'); if (b) hit(+b.dataset.d); });
        const keys = (e) => { if (!st.isConnected) return removeEventListener('keydown', keys); if (/^\d$/.test(e.key)) hit(+e.key); }; addEventListener('keydown', keys);
        peek.step = () => (n < N ? st.querySelector(`[data-d="${want[k]}"]`) : null); next();
      }, () => clamp((n + k / 5) / N - slips * .08));
    },
    /** It wants to fall over. Do not let it. */
    balance(g) {
      const item = BALANCE[g.theme][2], st = g.stage; let a = .05, v = 0, good = 0, all = 0, push = 0, drops = 0, t0 = 0;
      st.innerHTML = `<div class="count">Keep it level</div><div class="tilt"><div class="plank"><span>${svg(ITEM[item]).repeat(5)}</span></div><i></i></div><div class="bins" style="--n:2"><button data-d="-1">Left</button><button data-d="1">Right</button></div>`; const plank = $(st, '.plank');
      const tap = (d) => { v += d * .62; }; press($(st, '.bins'), (e) => { const b = e.target.closest('[data-d]'); if (b) tap(+b.dataset.d); });
      const keys = (e) => { if (!st.isConnected) return removeEventListener('keydown', keys); const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); tap(d); } }; addEventListener('keydown', keys);
      peek.step = () => { const w = a + v * .35; return Math.abs(w) < .12 ? null : st.querySelector(`[data-d="${w > 0 ? -1 : 1}"]`); };
      return g.clock(8, (dt, t) => { push = Math.sin(t * 2.3) * .35 + Math.sin(t * 5.1 + 1) * .25; v += (a * 2.6 + push) * dt; v *= 1 - .5 * dt; a += v * dt; const ok = Math.abs(a) < .42; all += dt; if (ok) good += dt; plank.style.transform = `rotate(${a * 32}deg)`; plank.classList.toggle('bad', !ok); if (Math.abs(a) > 1) { drops++; a = 0; v = 0; g.react(false); flash($(st, '.tilt'), false); } if (t - t0 > .6) { t0 = t; g.react(ok); } })
        .then(() => good / all / .92 - drops * .12);
    },
  };
};
