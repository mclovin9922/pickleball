// Boxing: the drills, each a few seconds long, and the fight. games.js merges them with the others.
import * as P from '../engine/puzzles.js';

export const SPAR = { mitts: ['Work the mitts', 'Eight pads in three seconds. Hit the bright one, dead centre.'], bag: ['Heavy bag', 'Eight shots to the bag in three seconds. Hit the bright mark.'], slip: ['Slip line', 'Left, right, left. Meet eight gloves in three seconds.'] };
export const LAMPS = { board: ['Light board', 'Hit each lamp before it goes out. There is always another.'] };
export const COMBO = { call: ['Call the combination', 'Hit the numbers in order: one, two, three.'] };
export const ROPE = { skip: ['Skip rope', 'Tap as the rope comes under your feet.'] };
export const FIGHT = { ring: ['Fight night', 'Hit the gold. When a red glove comes, slip the other way. Pale gloves are bluffs.'] };

export const ring = ({ $, flash, peek, press }) => {
  const R = Math.random, int = (n) => Math.floor(R() * n);
  return {
    /** Eight pads, three seconds. The next one shows faintly; the middle counts for most, and a tap on thin air costs you. */
    async spar(g) {
      const N = 8, SECS = 3, st = g.stage; let n = 0, sum = 0, slips = 0, on = false, t = 0, cur = null, next = null, last = null;
      st.innerHTML = `<div class="count">Ready</div><div class="gymbox ${g.theme}">${g.theme === 'bag' ? '<i class="sack"></i>' : g.o.art || ''}</div>`;
      const box = $(st, '.gymbox'), say = (m) => { $(st, '.count').textContent = m; };
      const spot = (i) => { for (;;) { const x = g.theme === 'slip' ? (i % 2 ? 72 : 28) + R() * 8 - 4 : g.theme === 'bag' ? 41 + R() * 18 : 18 + R() * 64, y = 20 + R() * 60; if (!last || Math.hypot(x - last[0], y - last[1]) > 26) return last = [x, y]; } };
      const pad = (i) => { if (i >= N) return null; const el = document.createElement('button'), [x, y] = spot(i); el.className = 'pad next'; el.setAttribute('aria-label', 'Target'); el.style.left = x + '%'; el.style.top = y + '%'; box.append(el); return el; };
      const up = () => { cur = next; next = pad(n + 1); cur?.classList.remove('next'); };
      next = pad(0); up(); await g.wait(700); on = true; say('Go');
      await new Promise((ok) => {
        press(st, (e) => { if (!on) return; const b = e.target.closest?.('.pad');
          if (b && b === cur) { const r = b.getBoundingClientRect(), d = e.clientX || e.clientY ? Math.min(1, Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2)) : 0; sum += d < .5 ? 1 : 1 - (d - .5) * .8; b.classList.add('yes'); b.disabled = true; setTimeout(() => b.remove(), 120); n++; g.react(true); say(`${n} of ${N}`); up(); if (n >= N) ok(); }
          else if (e.target.closest?.('.gymbox')) { slips++; flash(box, false); g.react(false); say(`Missed. ${n} of ${N}`); } }); peek.step = () => (on ? cur : null);
        g.clock(SECS, (dt, now) => { t = now; }).then(ok);
      });
      on = false; peek.step = null; cur?.classList.add('next'); say(n >= N ? `All ${N} in ${t.toFixed(1)} seconds` : `Time. ${n} of ${N}`); await g.wait(600);
      return (sum - slips * .25) / N;
    },
    /** Twelve lamps. One is lit, and it does not wait. */
    async lamps(g) {
      const N = 10, st = g.stage; let i = 0, hit = 0, cur = -1, left = 0, over = false;
      st.innerHTML = `<div class="count">Ready</div><div class="gymbox lampbox">${Array.from({ length: 12 }, (_, k) => `<button data-i="${k}" aria-label="Lamp ${k + 1}"></button>`).join('')}</div>`; const el = [...st.querySelectorAll('[data-i]')]; await g.wait(600);
      return new Promise((done) => {
        const next = () => { el[cur]?.classList.remove('lit'); if (i >= N) { over = true; return setTimeout(() => done(hit / N), 250); } let k; do k = int(12); while (k === cur); cur = k; left = .72 - i * .018; i++; el[k].classList.add('lit'); $(st, '.count').textContent = `${hit} hit`; };
        press($(st, '.lampbox'), (e) => { const b = e.target.closest('[data-i]'); if (!b || over) return; const ok = +b.dataset.i === cur; flash(b, ok); g.react(ok); if (ok) { hit++; next(); } else { hit = Math.max(0, hit - .5); $(st, '.count').textContent = `${hit} hit`; } });
        peek.step = () => (over ? null : el[cur]); next(); g.clock(N * .72, (dt) => { if (over) return; left -= dt; if (left <= 0) { g.react(false); next(); } }).then(() => { if (!over) done(hit / N); });
      });
    },
    /** Four numbered marks at once, three times over. */
    async combo(g) {
      const N = 3, st = g.stage; let score = 0;
      st.innerHTML = `<div class="count">Ready</div><div class="gymbox">${g.o.art || ''}</div>`; const box = $(st, '.gymbox'); await g.wait(500);
      for (let r = 0; r < N; r++) {
        const len = 4 + (r > 1), spots = P.shuffle(R, [[25, 24], [50, 18], [75, 24], [30, 52], [70, 52], [38, 80], [64, 80]]).slice(0, len); let k = 0, slips = 0; $(st, '.count').textContent = `Combination ${r + 1} of ${N}`;
        const pads = spots.map(([x, y], i) => { const el = document.createElement('button'); el.className = 'pad num'; el.textContent = i + 1; el.style.left = x + '%'; el.style.top = y + '%'; box.append(el); return el; });
        score += await new Promise((ok) => { const end = () => { peek.step = null; pads.forEach((p) => p.remove()); ok(Math.max(0, k / len - slips * .2)); };
          press(box, (e) => { const b = e.target.closest('.pad'); if (!b || k >= len) return; const right = b === pads[k]; g.react(right); if (!right) { slips++; return flash(b, false); } b.classList.add('done'); b.disabled = true; if (++k >= len) setTimeout(end, 90); });
          peek.step = () => pads[k]; g.clock(len * .52).then(() => { if (k < len) end(); }); });
        await g.wait(140);
      }
      return score / N;
    },
    /** The rope comes round faster and faster. */
    async rope(g) {
      const N = 10, st = g.stage; let ph = -.35, n = 0, good = 0, tapped = false, per = .72;
      st.innerHTML = `<div class="count">Ready</div><div class="gymbox ropebox"><svg viewBox="-100 -100 200 200" aria-hidden="true"><path class="cord" fill="none" stroke="#e2a24f" stroke-width="5"/><path d="M-46 74h92" stroke="#fff6" stroke-width="3"/><g transform="translate(0 76) scale(.86)"><g class="hop">${g.o.me || ''}</g></g></svg></div><button class="big-btn">Jump</button>`;
      const cord = $(st, '.cord'), hop = $(st, '.hop'), btn = $(st, '.big-btn'), WIN = .17; // seconds either side of the beat
      return new Promise((done) => {
        const mark = (ok) => { good += ok; g.react(!!ok); flash(btn, !!ok); $(st, '.count').textContent = `${good} of ${N}`; };
        press(btn, () => { if (tapped || n >= N) return; const off = Math.abs(ph) * per; if (off > .5 * per) return; tapped = true; mark(off < WIN ? 1 : 0); hop.style.animation = 'none'; void hop.getBoundingClientRect(); hop.style.animation = 'hop .3s'; });
        peek.step = () => (!tapped && Math.abs(ph) * per < WIN * .5 ? btn : null);
        g.clock(9, (dt) => { if (n >= N) return; ph += dt / per; const y = Math.cos(ph * 6.283) * 92; cord.setAttribute('d', `M-52 0Q-50 ${y} 0 ${y}T52 0`); if (ph >= .5) { ph -= 1; if (!tapped) mark(0); tapped = false; n++; per = Math.max(.46, per - .028); if (n >= N) setTimeout(() => done(good / N), 200); } }).then(() => done(good / N));
      });
    },
    /** Three short rounds against somebody who thinks. Returns under .1 knocked out, .5 and up a win, .9 and up a knockout. */
    async fight(g) {
      const o = { hit: 4, hurt: 11, open: 1, warn: .8, punch: .34, feint: .12, art: '', name: 'Them', ...g.o }, st = g.stage, SPOT = [[50, 20], [36, 34], [64, 34], [50, 58], [34, 74], [66, 74]], SECS = 8.5; let me = 100, him = 100, stun = 0, combo = 0;
      st.innerHTML = `<div class="bars"><div><b>You</b><i class="mood"><u></u></i></div><div><b>${o.name}</b><i class="mood"><u></u></i><i class="mood daze"><u></u></i></div></div><div class="ringbox"><div class="ropes"></div><div class="rival-man">${o.art}</div><p class="shout"></p></div><div class="bins slips" style="--n:2"><button data-s="0">Slip left</button><button data-s="1">Slip right</button></div>`;
      const rival = $(st, '.rival-man'), box = $(st, '.ringbox'), call = $(st, '.shout'), [a, b, z] = st.querySelectorAll('.bars u'), slips = [...st.querySelectorAll('[data-s]')], show = () => { a.style.width = me + '%'; b.style.width = him + '%'; z.style.width = stun + '%'; }, say = (m) => { call.textContent = m; }; show();
      const move = (c) => { rival.className = 'rival-man'; void rival.offsetWidth; rival.classList.add(...c.split(' ')); };
      const dot = (cls, x, y, secs, html = '') => { const el = document.createElement('button'); el.className = cls; el.style.left = x + '%'; el.style.top = y + '%'; el.style.setProperty('--s', secs + 's'); el.innerHTML = html; rival.append(el); return el; };
      for (let r = 1; r <= 3 && me > 0 && him > 0; r++) {
        peek.step = null; say(`Round ${r}`); await g.wait(650); say('');
        await new Promise((ok) => {
          let cur = null, next = .15, t = 0, over = false; const clean = () => { cur?.els?.forEach((e) => e.remove()); cur = null; }, over1 = () => { if (over) return; over = true; clean(); rival.className = 'rival-man'; ok(); };
          const rest = (gap = .2) => { clean(); next = t + gap; }, sync = () => { me = Math.max(0, me); him = Math.max(0, him); stun = Math.min(100, stun); show(); if (me <= 0 || him <= 0) over1(); };
          const hurt = (x, m) => { me -= x; combo = 0; move('swing'); g.react(false); say(m); st.classList.remove('jolt'); void st.offsetWidth; st.classList.add('jolt'); };
          const land = (x, d) => { him -= x; stun += d; combo++; move('hit'); g.react(true); say(combo > 2 ? `${combo} in a row` : ''); };
          const begin = () => {
            if (stun >= 100) { stun = 0; cur = { kind: 'flurry', end: t + 1.7, n: 0, els: [] }; move('dazed'); say('He is hurt. Hit him, hit him!'); show(); return; }
            const x = R(); if (x < o.punch + o.feint) { const feint = x >= o.punch, side = int(2), secs = feint ? o.warn * .75 : o.warn; move(side ? 'windr' : 'windl'); cur = { kind: feint ? 'feint' : 'punch', side, end: t + secs, els: [dot('glove' + (feint ? ' pale' : ''), side ? 96 : 4, 44, secs)] }; return; }
            const n = 1 + (R() < .6) + (R() < .3), list = P.shuffle(R, SPOT).slice(0, n); cur = { kind: 'open', end: t + o.open + (n - 1) * .3, els: list.map(([a1, b1]) => dot('spot-hit', a1, b1, o.open + (n - 1) * .3)) };
          };
          const slip = (side) => { if (over || !cur) return; const f = slips[side];
            if (cur.kind === 'feint') { hurt(o.hurt * .5, 'He sold you that one'); flash(f, false); rest(.25); } else if (cur.kind === 'punch') { if (side !== cur.side) { flash(f, true); move('open'); say('Now!'); clean(); cur = { kind: 'counter', end: t + .75, els: [dot('spot-hit big', 50, 30, .75)] }; } else { flash(f, false); hurt(o.hurt, 'Walked into it'); rest(.3); } } sync(); };
          press(slips[0].parentElement, (e) => { const el = e.target.closest('[data-s]'); if (el) slip(+el.dataset.s); });
          press(box, (e) => { if (over || !cur) return;
            if (cur.kind === 'flurry') { if (cur.n++ < 14) { him -= o.hit * .4; move('hit dazed'); say(`${cur.n}`); sync(); } return; }
            const el = e.target.closest('.spot-hit'); if (!el || !cur.els.includes(el)) return; const q = el.getBoundingClientRect(), d = e.clientX || e.clientY ? Math.min(1, Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) / (q.width / 2)) : 0, k = 1 - .5 * Math.max(0, d - .35);
            cur.els = cur.els.filter((x) => x !== el); el.disabled = true; el.classList.add('yes'); setTimeout(() => el.remove(), 110); const counter = cur.kind === 'counter'; land(o.hit * k * (counter ? 2 : .8) * (1 + Math.min(8, combo) * .05), (counter ? 24 : 9) * k); if (!cur.els.length) rest(counter ? .25 : .16); sync(); });
          const keys = (e) => { if (!st.isConnected || over) return removeEventListener('keydown', keys); const k = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (k !== undefined) { e.preventDefault(); slip(k); } }; addEventListener('keydown', keys);
          peek.step = () => (!cur || cur.kind === 'feint' ? null : cur.kind === 'punch' ? slips[1 - cur.side] : cur.kind === 'flurry' ? rival : cur.els[0]);
          g.clock(SECS, (dt, now) => { t = now; if (over) return; if (!cur) { if (t >= next) begin(); return; } if (t < cur.end) return;
            if (cur.kind === 'punch') { hurt(o.hurt, 'Caught you'); rest(.3); } else if (cur.kind === 'open') { hurt(o.hurt * .15, 'Too slow'); rest(); } else if (cur.kind === 'feint') { say('You did not bite'); stun += 6; rest(.12); } else { rival.className = 'rival-man'; rest(); } sync();
          }).then(over1);
        });
      }
      peek.step = null; say(him <= 0 ? 'Down and out' : me <= 0 ? 'You are down' : 'To the judges'); if (him <= 0) move('out'); await g.wait(900);
      return him <= 0 ? .95 : me <= 0 ? .05 : me >= him ? .5 + Math.min(.35, (me - him) / 200) : .49 - Math.min(.35, (him - me) / 200);
    },
  };
};
