// Five more shift games: catch, juggle, trace, match and stack. games.js merges them with the others and hands over its helpers.
import * as P from '../engine/puzzles.js';
import { portrait } from './avatar.js';
import { who } from './trade.js';

const svg = (x) => `<svg viewBox="0 0 48 48" aria-hidden="true">${x}</svg>`;
const ITEM = {
  plate: '<circle cx="24" cy="24" r="20" fill="#f3ecdc"/><circle cx="24" cy="24" r="12" fill="none" stroke="#b9ab8c" stroke-width="2.500"/>',
  knife: '<path d="M21 3q9 9 7 24h-7z" fill="#c3cdcf"/><path d="M20 27h9v18h-9z" fill="#a8302a"/>',
  glass: '<path d="M11 6h26l-4 36H15z" fill="#bcd6d8"/><path d="M13 20h22l-2.500 22h-17z" fill="#c98a35"/>',
  box: '<path d="M5 10h38v32H5z" fill="#c08a52"/><path d="M20 10h8v32h-8z" fill="#ead3a2"/>',
  brick: '<path d="M4 14h40v22H4z" fill="#a8302a"/><path d="M4 25h40M18 14v11M30 25v11" stroke="#5c1713" stroke-width="2.500"/>',
  paper: '<path d="M9 4h22l8 8v32H9z" fill="#f3ecdc"/><path d="M15 18h18M15 25h18M15 32h11" stroke="#7a705c" stroke-width="2.500"/>',
  coffee: '<path d="M9 14h25v24q0 5-5 5H14q-5 0-5-5z" fill="#a8302a"/><path d="M34 19h8v13h-8" fill="none" stroke="#a8302a" stroke-width="4"/><path d="M12 14h19v5H12z" fill="#2a1712"/>',
  letter: '<path d="M3 11h42v28H3z" fill="#f3ecdc"/><path d="M3 11l21 16 21-16" fill="none" stroke="#a8302a" stroke-width="2.500"/>',
  treat: '<path d="M12 18a6 6 0 1 1 6-6l18 18a6 6 0 1 1-6 6z" fill="#d6a45c"/>',
  choc: '<path d="M8 8h32v32H8z" fill="#4a2417"/><path d="M8 24h32M24 8v32" stroke="#a8302a" stroke-width="3"/>',
  bolt: '<path d="M14 4h20l8 10-8 10H14L6 14z" fill="#aebbbd"/><path d="M19 24h10v20H19z" fill="#7f8f92"/>',
  spark: '<path d="M24 2l5 14 15-4-10 12 10 12-15-4-5 14-5-14-15 4 10-12L4 12l15 4z" fill="#d8463a"/>',
  bottle: '<path d="M15 4h18v8H15z" fill="#f3ecdc"/><path d="M11 12h26v32H11z" fill="#c4762f"/><path d="M11 21h26v13H11z" fill="#f3ecdc"/>',
  needle: '<path d="M22 2h4v14h-4z" fill="#c3cdcf"/><path d="M16 16h16v20H16z" fill="#a8302a"/><path d="M12 36h24v5H12z" fill="#c3cdcf"/>',
  chip: '<circle cx="24" cy="24" r="20" fill="#1f6e70"/><circle cx="24" cy="24" r="20" fill="none" stroke="#f3ecdc" stroke-width="5" stroke-dasharray="9 12"/><circle cx="24" cy="24" r="10" fill="#f3ecdc"/>',
  butt: '<path d="M19 4h10v24H19z" fill="#f3ecdc"/><path d="M19 28h10v15H19z" fill="#c4762f"/><path d="M19 2h10v5H19z" fill="#d8463a"/>',
  key: '<circle cx="24" cy="13" r="10" fill="none" stroke="#d9a94f" stroke-width="6"/><path d="M21 22h6v22h-6zM27 32h8v5h-8zM27 39h8v5h-8z" fill="#d9a94f"/>',
};
/** title, how, what to catch, what to let fall */
export const CATCH = {
  plates: ['Save the plates', 'Slide the trolley under the plates. Let the knives fall.', 'plate', 'knife'], glasses: ['Save the glasses', 'Slide the tray under the glasses. Let the knives fall.', 'glass', 'knife'],
  boxes: ['Catch the boxes', 'Slide the cart under the boxes. Dodge the bricks.', 'box', 'brick'], papers: ['Paper everywhere', 'Slide the tray under the pages. Dodge the coffee.', 'paper', 'coffee'],
  letters: ['Windy round', 'Slide the bag under the letters. Dodge the bricks.', 'letter', 'brick'], treats: ['Treat time', 'Catch the biscuits. Chocolate is bad for dogs.', 'treat', 'choc'],
  parts: ['Save the parts', 'Slide the tray under the bolts. Dodge the sparks.', 'bolt', 'spark'], keys: ['Save the keys', 'Slide the tray under the keys. Dodge the sparks.', 'key', 'spark'],
  pills: ['Restock the shelf', 'Slide the tray under the bottles. Dodge the needles.', 'bottle', 'needle'], chips: ['Spilled chips', 'Slide the tray under the chips. Let the cigarettes fall.', 'chip', 'butt'],
};
/** title, how, the four stations, the button's word */
export const JUGGLE = {
  grill: ['Run the grill', 'Four pans at once. Tap each one in the gold.', ['Steak', 'Eggs', 'Onions', 'Fish'], '#a8542a'], taps: ['Run the taps', 'Stop each pour in the gold, not in the red.', ['Lager', 'Stout', 'Cider', 'Ale'], '#c98a35'],
  wash: ['Run the machines', 'Empty each machine in the gold.', ['Bay 1', 'Bay 2', 'Bay 3', 'Bay 4'], '#3a7f92'], lines: ['Four lines ringing', 'Pick up each call in the gold, before they hang up.', ['Line 1', 'Line 2', 'Line 3', 'Line 4'], '#6d4f8a'],
  drips: ['Watch the drips', 'Change each bag in the gold.', ['Bed 1', 'Bed 2', 'Bed 3', 'Bed 4'], '#3a8f8a'], meters: ['Watch the meters', 'Check each car in the gold, before it overstays.', ['Row A', 'Row B', 'Row C', 'Row D'], '#c4762f'],
  bowls: ['Fill the bowls', 'Stop each bowl in the gold.', ['Rex', 'Biscuit', 'Duke', 'Olive'], '#8a6a3f'], dye: ['Four in the chairs', 'Rinse each colour in the gold.', ['Chair 1', 'Chair 2', 'Chair 3', 'Chair 4'], '#8a3a5c'],
  cool: ['Quench the steel', 'Pull each piece in the gold.', ['Beam', 'Plate', 'Rod', 'Hinge'], '#c4502a'], engines: ['Watch the gauges', 'Vent each gauge in the gold.', ['Oil', 'Coolant', 'Boost', 'Fuel'], '#5f7f3f'],
  tanks: ['Fill the tanks', 'Shut each valve in the gold.', ['Tank 1', 'Tank 2', 'Tank 3', 'Tank 4'], '#33708f'], alarms: ['Reset the alarms', 'Reset each door in the gold.', ['Lobby', 'Dock', 'Roof', 'Vault'], '#a8302a'],
  copies: ['Run the copiers', 'Clear each tray in the gold.', ['Briefs', 'Letters', 'Forms', 'Maps'], '#4f6f7f'], hands: ['Hands up', 'Call on each pupil in the gold.', ['Ada', 'Ben', 'Cleo', 'Dev'], '#7f6a2f'],
  tables: ['Work the floor', 'Get to each table in the gold.', ['Table 1', 'Table 2', 'Table 3', 'Table 4'], '#1f6e5a'],
};
/** title, how, ground colour, line colour, ink colour */
export const TRACE = {
  sign: ['Paint the sign', 'Drag the brush along the line.', '#e9dcbc', '#c2ad7f', '#a8302a'], buff: ['Buff it out', 'Drag the pad along the scratch.', '#8c2a25', '#d98d80', '#ffe2a0'],
  trail: ['Off the lead', 'Drag along the trail and stay on it.', '#3b5233', '#c2a874', '#7a4c28'], road: ['Tight streets', 'Drag along the road without touching the kerb.', '#34423c', '#8b8f90', '#ffd98a'],
  fade: ['Line it up', 'Drag the clippers along the hairline.', '#c79a78', '#7d5339', '#2a1712'], weld: ['Run the bead', 'Drag the torch along the seam.', '#4d585c', '#22292c', '#ff9d45'],
  key: ['Cut the key', 'Drag the cutter along the pattern.', '#8a6a2f', '#e2c27c', '#3a2a10'], solder: ['Solder the board', 'Drag the iron along the track.', '#1d4b38', '#c98a35', '#e8eef0'],
  draft: ['Draw it up', 'Drag the pencil along the guide.', '#1f4f86', '#7fa6cf', '#ffffff'], ink: ['Sign everything', 'Drag the pen along the signature.', '#f0e8d6', '#c3b797', '#1b2c55'],
  flight: ['Thread the storm', 'Drag along the flight path and stay on it.', '#22344a', '#7d93ab', '#ffd98a'], stitch: ['Close up', 'Drag the needle along the line.', '#cf9d84', '#9c5a48', '#1d3a4a'],
};
const TINT = ['#a8302a', '#33608f', '#c98a35', '#2f7f5a', '#7a4a8a', '#c4602f', '#47626a', '#8a6a3f'];
const SHAPE = ['<circle cx="24" cy="24" r="17"/>', '<path d="M8 8h32v32H8z"/>', '<path d="M24 5l20 36H4z"/>', '<path d="M24 3l20 21-20 21L4 24z"/>', '<path d="M14 5h20l11 19-11 19H14L3 24z"/>', '<path d="M18 5h12v13h13v12H30v13H18V30H5V18h13z"/>', '<path d="M4 17h40v14H4z"/>', '<path d="M24 5a19 19 0 1 0 .1 0zM24 15a9 9 0 1 1-.1 0z" fill-rule="evenodd"/>'];
const shapes = (names) => (i) => `${svg(`<g fill="${TINT[i]}">${SHAPE[i]}</g>`)}<b>${names[i]}</b>`;
const NAMES = ['Ines', 'Marlon', 'Priya', 'Otto', 'Leila', 'Grant', 'Yuki', 'Rosa'], numbered = (list) => (i) => `${svg(ITEM.key)}<b>${list[i]}</b>`;
const face = (i) => `<span class="mug">${portrait(who(i * 3 + 2), { mood: 60 })}</span><b>${NAMES[i]}</b>`;
/** title, how, draws card i of 8 */
export const MATCH = {
  faces: ['Know the faces', 'Find the pairs. You get a quick look first.', face], keys: ['Match the keys', 'Find the pairs. You get a quick look first.', numbered([101, 118, 204, 207, 312, 340, 415, 451])],
  doors: ['Match the mailboxes', 'Find the pairs. You get a quick look first.', numbered(['4A', '4B', '7C', '9A', '11D', '12B', '15C', '16A'])],
  parts: ['Match the parts', 'Find the pairs. You get a quick look first.', shapes(['Washer', 'Plate', 'Wedge', 'Shim', 'Nut', 'Joint', 'Bar', 'Ring'])],
  samples: ['Match the samples', 'Find the pairs. You get a quick look first.', shapes(['Type O', 'Type A', 'Type B', 'Type AB', 'Tissue', 'Plasma', 'Serum', 'Cells'])],
  stuff: ['Match the materials', 'Find the pairs. You get a quick look first.', shapes(['Brick', 'Slate', 'Oak', 'Copper', 'Tile', 'Steel', 'Stone', 'Cork'])],
  shop: ['Match the prices', 'Find the pairs. You get a quick look first.', shapes(['$1.20', '$2.50', '$3.15', '$4.40', '$5.75', '$6.99', '$8.10', '$9.35'])],
  cases: ['Match the paperwork', 'Find the pairs. You get a quick look first.', shapes(['Lease', 'Will', 'Deed', 'Claim', 'Permit', 'Appeal', 'Bond', 'Invoice'])],
  cards: ['Count the deck', 'Find the pairs. You get a quick look first.', (i) => `<b class="pip" style="color:${i % 2 ? '#a8302a' : '#14171b'}">${['A♠', 'K♥', 'Q♣', 'J♦', '10♠', '9♥', '7♣', '4♦'][i]}</b>`],
};
/** title, how, the button's word, two colours */
export const STACK = {
  beds: ['Stack the mattresses', 'Drop each one square on the last.', 'Drop', '#e9e0ca', '#7f9db0'], plates: ['Stack the plates', 'Drop each one square on the last.', 'Drop', '#f3ecdc', '#c9bd9f'], boxes: ['Stack the boxes', 'Drop each one square on the last.', 'Drop', '#c08a52', '#a87340'],
  cans: ['Build the display', 'Drop each row square on the last.', 'Drop', '#a8302a', '#c4c9ca'], files: ['Stack the files', 'Drop each one square on the last.', 'Drop', '#d3b26a', '#b08f49'], glasses: ['Rack the glasses', 'Drop each rack square on the last.', 'Drop', '#8fb3b8', '#5f868c'],
  steel: ['Set the beams', 'Drop each beam square on the last.', 'Drop', '#8d9a9e', '#6a777b'], chips: ['Stack the chips', 'Drop each one square on the last.', 'Drop', '#1f6e70', '#a8302a'], books: ['Stack the books', 'Drop each one square on the last.', 'Drop', '#33608f', '#8a3a2a'],
  floors: ['Build the model', 'Drop each floor square on the last.', 'Drop', '#f0e8d6', '#b7c4c7'],
};

export const worksite = ({ $, flash, race, clamp, peek }) => {
  const R = Math.random;
  /** Presses count on the way down; keyboards and tests click without a pointer. */
  const press = (el, f) => { el.onpointerdown = f; el.onclick = (e) => { if (!e.detail) f(e); }; };
  return {
    /** Drag the tray under the good things and out from under the bad ones. */
    catch(g) {
      const [, , good, bad] = CATCH[g.theme], N = 18, W = .21, kinds = P.shuffle(R, Array.from({ length: N }, (_, i) => i >= 5)), want = N - 5, st = g.stage; let sent = 0, got = 0, slips = 0, done1 = 0, next = .5, x = .5, dir = 0, last = .5; const fall = [];
      st.innerHTML = '<div class="count"></div><div class="rain" tabindex="0" role="application" aria-label="Move the tray with your finger or the arrow keys"><i class="tray2"></i></div>';
      const box = $(st, '.rain'), tray = $(st, '.tray2'), say = () => { $(st, '.count').textContent = `${got} of ${want} caught`; }, move = (v) => { x = Math.max(W / 2, Math.min(1 - W / 2, v)); tray.style.left = x * 100 + '%'; };
      const drag = (e) => { const r = box.getBoundingClientRect(); move((e.clientX - r.left) / r.width); }; box.onpointerdown = (e) => { box.setPointerCapture?.(e.pointerId); drag(e); }; box.onpointermove = drag;
      const apart = () => { for (;;) { const v = .08 + R() * .84; if (Math.abs(v - last) > .25) return last = v; } }; // never two in one place
      box.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { dir = d; e.preventDefault(); } }; box.onkeyup = box.onblur = () => { dir = 0; }; tray.style.width = W * 100 + '%'; move(.5); say(); box.focus({ preventScroll: true });
      return new Promise((done) => {
        const end = () => done((got - slips * .5) / want);
        peek.step = () => { const f = fall[0]; if (f) move(f.ok ? f.x : f.x > .5 ? 0 : 1); return null; };
        g.clock(N * .95 + 4, (dt, t) => {
          if (dir) move(x + dir * dt * 1.3);
          if (sent < N && t >= next) { const el = document.createElement('i'), px = apart(); el.className = 'thing'; el.innerHTML = svg(ITEM[kinds[sent] ? good : bad]); el.style.left = px * 100 + '%'; box.append(el); fall.push({ el, x: px, y: 0, ok: kinds[sent], v: 1 / (2.3 - sent * .05) }); sent++; next += .95 - sent * .012; }
          for (const f of [...fall]) { f.y += dt * f.v; f.el.style.top = f.y * 88 + '%'; if (f.y < 1) continue;
            fall.splice(fall.indexOf(f), 1); const hit = Math.abs(f.x - x) < W / 2 + .03; done1++; if (hit) { f.el.remove(); f.ok ? got++ : slips++; flash(tray, f.ok); g.react(f.ok); } else { f.el.classList.add('gone'); setTimeout(() => f.el.remove(), 350); if (f.ok) g.react(false); } say(); }
          if (done1 >= N) end();
        }).then(end);
      });
    },
    /** Four stations fill at their own pace. Tap each in its gold band. */
    juggle(g) {
      const [, , names, ink] = JUGGLE[g.theme], N = 14, LO = .66, HI = .9, st = g.stage; let sent = 0, good = 0, over = 0;
      st.innerHTML = `<div class="count"></div><div class="pots">${names.map((n, i) => `<button data-i="${i}" aria-label="${n}"><span class="tube"><i class="band" style="bottom:${LO * 100}%;height:${(HI - LO) * 100}%"></i><i class="lvl" style="background:${ink}"></i></span><b>${n}</b></button>`).join('')}</div>`;
      const pots = [...st.querySelectorAll('[data-i]')].map((el, i) => ({ el, lvl: $(el, '.lvl'), y: 0, on: false, at: .3 + i * .8, v: 0 })), say = () => { $(st, '.count').textContent = `${good} good, ${N - over} to go`; };
      return new Promise((done) => {
        let t = 0; const end = () => done(good / N);
        const stop = (p, ok) => { if (ok) good++; over++; p.on = false; p.at = t + .3 + R() * .8; p.y = 0; p.lvl.style.height = 0; p.el.classList.remove('ready'); flash(p.el, ok); g.react(ok); say(); if (over >= N) setTimeout(end, 350); };
        press($(st, '.pots'), (e) => { const p = pots[+(e.target.closest('[data-i]')?.dataset.i ?? -1)]; if (p?.on) stop(p, p.y >= LO && p.y <= HI + .02); });
        peek.step = () => pots.find((p) => p.on && p.y > LO + .06 && p.y < HI)?.el; say();
        g.clock(34, (dt, now) => { t = now; for (const p of pots) { if (!p.on) { if (sent < N && t >= p.at) { sent++; p.on = true; p.y = 0; p.v = 1 / (2.8 + R() * 2.2); } continue; } p.y += dt * p.v; p.lvl.style.height = Math.min(1, p.y) * 100 + '%'; p.el.classList.toggle('ready', p.y >= LO && p.y <= HI); if (p.y >= 1) stop(p, false); } }).then(end);
      });
    },
    /** Drag along a line. Leaving it costs a little, and you pick it up again where you left. */
    trace(g) {
      const [, , ground, line, ink] = TRACE[g.theme], N = 3, TOL = 21, st = g.stage; let n = 0, score = 0, k = 0, slips = 0, pts, down = false, off = false, lock = false;
      const part = () => k / (pts.length - 1) * Math.max(.4, 1 - slips * .12), d = (a) => 'M' + a.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L');
      return race(g, 28, (done) => {
        const show = () => { $(st, '.inked').setAttribute('d', d(pts.slice(0, k + 1))); const [x, y] = pts[k], b = $(st, '.nib'); b.style.left = x / 3 + '%'; b.style.top = y / 2 + '%'; };
        const next = () => { pts = P.squiggle(R, n); k = 0; slips = 0; off = false; lock = false; const [ex, ey] = pts.at(-1); st.innerHTML = `<div class="count">${n + 1} of ${N}</div><div class="sheet2" style="background:${ground}"><svg viewBox="0 0 300 200" aria-hidden="true"><path d="${d(pts)}" fill="none" stroke="${line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="${d(pts)}" fill="none" stroke="${line}" stroke-width="3" stroke-dasharray="7 7"/><path class="inked" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${ex}" cy="${ey}" r="9" fill="none" stroke="${ink}" stroke-width="4"/></svg><button class="nib" aria-label="Follow the line" style="background:${ink}"></button></div>`; show(); };
        const go = (to) => { k = to; show(); if (k >= pts.length - 1) { lock = true; down = false; score += part(); n++; g.react(true); setTimeout(() => (n >= N ? done(score / N) : next()), 380); } };
        const drag = (e) => { if (!down || lock) return; const r = $(st, 'svg').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300, y = (e.clientY - r.top) / r.height * 200, far = (i) => Math.hypot(pts[i][0] - x, pts[i][1] - y);
          if (off) { if (far(k) < TOL) off = false; else return; }
          let to = k; for (let i = k; i < Math.min(pts.length, k + 9); i++) if (far(i) < TOL * .7) to = i; if (to > k) return go(to);
          let close = 1e9; for (let i = Math.max(0, k - 5); i < Math.min(pts.length, k + 9); i++) close = Math.min(close, far(i)); if (close > TOL) { off = true; slips++; g.react(false); flash($(st, '.sheet2'), false); } };
        st.onpointerdown = (e) => { if (!e.target.closest('.sheet2')) return; try { st.setPointerCapture?.(e.pointerId); } catch { /* a pointer that already left */ } down = true; off = true; drag(e); }; st.onpointermove = drag; st.onpointerup = st.onpointercancel = () => { down = false; };
        st.onclick = (e) => { if (!e.detail && !lock && e.target.closest('.nib')) go(Math.min(pts.length - 1, k + 4)); };
        peek.step = () => (lock ? null : $(st, '.nib')); next();
      }, () => (score + (lock ? 0 : part() * .8)) / N);
    },
    /** Six pairs, shown for a moment, then turned over. */
    async match(g) {
      const draw = MATCH[g.theme][2], picks = P.shuffle(R, [...Array(8).keys()]).slice(0, 6), deck = P.shuffle(R, [...picks, ...picks]), st = g.stage; let open = [], got = 0, slips = 0, lock = false;
      st.innerHTML = `<div class="count">Take a good look</div><div class="deck">${deck.map((k, i) => `<button data-i="${i}" class="up" aria-label="Card ${i + 1}"><span>${draw(k)}</span></button>`).join('')}</div>`;
      const cards = [...st.querySelectorAll('[data-i]')], say = (m) => { $(st, '.count').textContent = m || `${got} of 6 pairs${slips ? `, ${slips} missed` : ''}`; }, seen = (i, on) => cards[i].classList.toggle('up', on);
      await g.clock(3); cards.forEach((_, i) => seen(i, false)); say();
      const score = () => (got === 6 ? Math.max(.5, 1 - Math.max(0, slips - 3) * .07) : got / 6 * .7);
      return race(g, 40, (done) => {
        press($(st, '.deck'), (e) => { const i = +(e.target.closest('[data-i]')?.dataset.i ?? -1); if (i < 0 || lock || open.includes(i) || cards[i].classList.contains('up')) return; seen(i, true); open.push(i); if (open.length < 2) return;
          const [a, b] = open; open = []; if (deck[a] === deck[b]) { got++; [a, b].forEach((x) => cards[x].classList.add('done')); g.react(true); say(); if (got === 6) setTimeout(() => done(score()), 450); } else { slips++; lock = true; g.react(false); say(); setTimeout(() => { seen(a, false); seen(b, false); lock = false; }, 650); } });
        peek.step = () => { if (lock) return null; const i = open.length ? deck.findIndex((k, j) => k === deck[open[0]] && j !== open[0]) : cards.findIndex((c) => !c.classList.contains('up')); return cards[i]; };
      }, score);
    },
    /** A block slides across. Drop it square: what hangs over is cut off. */
    stack(g) {
      const [, , word, c1, c2] = STACK[g.theme], N = 9, st = g.stage, H = 100 / (N + 2.5); let n = 0, score = 0, x = .5, w = .5, ph = 0, rest = 0, bx = .5, bw = .5;
      st.innerHTML = `<div class="count"></div><div class="tower"></div><button class="big-btn">${word}</button>`;
      const box = $(st, '.tower'), btn = $(st, '.big-btn'), say = () => { $(st, '.count').textContent = `${n} of ${N}`; }, put = (el, cx, cw, row) => { el.style.cssText = `left:${(cx - cw / 2) * 100}%;width:${cw * 100}%;bottom:${row * H}%;height:${H}%;background:${row % 2 ? c1 : c2}`; }, block = (cx, cw, row, cls = '') => { const el = document.createElement('i'); el.className = 'slab ' + cls; put(el, cx, cw, row); box.append(el); return el; };
      block(.5, .5, 0); const live = block(.5, w, 1, 'live'); say();
      return new Promise((done) => {
        press(btn, () => { if (rest > 0 || n >= N) return; const gap = x - bx, over = Math.max(0, Math.min(x + w / 2, bx + bw / 2) - Math.max(x - w / 2, bx - bw / 2)), q = Math.abs(gap) < .03 ? 1 : over / w, row = n + 1;
          if (q === 1) x = bx; else if (q > 0) { const l = Math.max(x - w / 2, bx - bw / 2), cut = w - over; const s = block(gap > 0 ? l + over + cut / 2 : l - cut / 2, cut, row, 'cut'); setTimeout(() => s.remove(), 500); w = Math.max(.16, over); x = l + over / 2; }
          if (!q) { const s = block(x, w, row, 'cut'); setTimeout(() => s.remove(), 500); x = bx; w = Math.max(.16, w * .7); } // it slides off, and a smaller one is set in its place
          score += q; n++; bx = x; bw = w; const el = block(x, w, row, q === 1 ? 'square' : ''); flash(el, q > .8); g.react(q > .8); say(); if (n >= N) { live.remove(); return setTimeout(() => done(score / N), 500); } rest = .25; ph = R() < .5 ? 0 : 1; });
        peek.step = () => (rest <= 0 && n < N && Math.abs(x - bx) < .026 ? btn : null);
        g.clock(32, (dt) => { if (n >= N) return; if (rest > 0) rest -= dt; ph += dt * (.62 + n * .05); const tri = 1 - Math.abs((ph % 2) - 1); x = .12 + tri * .76; put(live, x, w, n + 1); }).then(() => done(score / N));
      });
    },
  };
};
