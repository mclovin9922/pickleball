import { nameProblem } from './names.js';
import { store } from './store.js';
import { COURT, DIFFICULTY, clamp } from './constants.js';
import { Renderer, QUALITY } from './render.js';
import { SETTINGS } from './settings.js';
import { AVATARS, AVATAR_IDS } from './avatars.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { Net, tier } from './net.js';
import { READY } from './athlete.js';
import { replayCamera } from './replay.js';
import { RIVALS, career } from './career.js';
import { DRILLS, drillStars } from './drills.js';
import { cloud } from './cloud.js';
import { haptic, hapticWin, setHaptics, initNative, isNative } from './native.js';

// ---------- never let the page zoom ----------
// iOS Safari ignores user-scalable=no: two thumbs moving apart (stick + swipe pad) read as a
// pinch. Block it, and if a zoom still gets through, snap back.
{
  const stop = (e) => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  const meta = document.querySelector('meta[name=viewport]'), base = meta.content;
  const unzoom = () => {
    if (!window.visualViewport || window.visualViewport.scale <= 1.01) return;
    meta.content = base.replace('maximum-scale=1', 'maximum-scale=1.01'); // changing the tag makes Safari re-fit the page
    requestAnimationFrame(() => { meta.content = base; window.scrollTo(0, 0); });
  };
  window.visualViewport?.addEventListener('resize', unzoom);
  addEventListener('orientationchange', () => setTimeout(unzoom, 300));
}

// Inside the Claude app the page can be taller than the part that's on screen
// (the app's header pushes it down). Measure what's really visible and fit the
// whole game, canvas and controls, into that.
// When the app clips the page in a way the page can't see, the frame is as
// tall as the whole screen even though a header sits above it: then "Auto"
// assumes the header's height is lost at the bottom. Settings has a manual override.
const vis = { l: 0, t: 0, w: innerWidth, h: innerHeight };
let seen = { t: 0, l: 0, b: 0, r: 0 };
const FIT_CUT = { s: 0.12, m: 0.2, l: 0.28 };
function fitMode() { try { return JSON.parse(localStorage.getItem('pb-settings') || '{}').fit || 'auto'; } catch { return 'auto'; } }
function fitVisible(r) {
  if (r !== undefined) {
    const ok = r && r.width > 120 && r.height > 120;
    seen = ok ? { t: r.top, l: r.left, b: innerHeight - r.bottom, r: innerWidth - r.right } : { t: 0, l: 0, b: 0, r: 0 };
  }
  const c = { ...seen }, mode = fitMode();
  const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
  const fullTall = innerHeight >= Math.min(screen.width, screen.height) - 4 && innerWidth > innerHeight;
  let guess = 0;
  if (mode === 'auto' && framed && fullTall && matchMedia('(pointer: coarse)').matches) guess = innerHeight * 0.2;
  else if (FIT_CUT[mode]) guess = innerHeight * FIT_CUT[mode];
  if (mode !== 'full' || c.b > 0) c.b = Math.max(c.b, guess);
  for (const k in c) c[k] = Math.max(0, Math.round(c[k]));
  const st = document.documentElement.style;
  st.setProperty('--ct', `${c.t}px`); st.setProperty('--cl', `${c.l}px`);
  st.setProperty('--cb', `${c.b}px`); st.setProperty('--cr', `${c.r}px`);
  Object.assign(vis, { l: c.l, t: c.t, w: innerWidth - c.l - c.r, h: innerHeight - c.t - c.b });
  dispatchEvent(new Event('viewfit'));
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => fitVisible(es[es.length - 1].intersectionRect),
    { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
  io.observe(document.documentElement);
  addEventListener('resize', () => { io.unobserve(document.documentElement); io.observe(document.documentElement); });
} else fitVisible(null);
addEventListener('resize', () => fitVisible());

const $ = (id) => document.getElementById(id);
const savedGfx = (() => { try { return JSON.parse(localStorage.getItem('pb-settings') || '{}').gfx; } catch { return null; } })();
const deviceQ = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
const view = new Renderer($('c'), QUALITY[savedGfx] ? savedGfx : deviceQ);
const sound = new Sound();

let touchMode = isNative || matchMedia('(pointer: coarse)').matches;
const setTouch = (on) => { touchMode = on; document.body.classList.toggle('touch', on); };
setTouch(touchMode);

// ---------- HUD ----------
let bannerTimer = 0, qTimer = 0, toastTimer = 0, shoutTimer = 0;
const hud = {
  update(g) {
    $('pH').textContent = g.ref.score[0]; $('pA').textContent = g.ref.score[1];
    $('gH').textContent = g.ref.games[0]; $('gA').textContent = g.ref.games[1];
    $('srvH').classList.toggle('on', g.ref.server === 0);
    $('srvA').classList.toggle('on', g.ref.server === 1);
    $('cpuName').textContent = g.names[1]; $('youName').textContent = g.names[0];
  },
  call(sc, who, alert) {
    $('callSc').textContent = sc; $('callWho').textContent = who; $('callAl').textContent = alert;
    $('callHint').textContent = who === 'Your serve'
      ? (touchMode ? 'Touch the pad: pull down for power then push toward the box, or slide forward for a soft high serve. Lift to serve' : 'Press, drag down for power, then toward the box to aim, release to serve')
      : '';
  },
  speed(mps) { $('spd').textContent = Math.round(mps * 2.237); },
  rally(n) { $('ral').textContent = n; },
  quality(off, sp) {
    const [txt, col] = off < 0.3 ? ['SWEET SPOT', 'var(--ball)'] : off < 0.62 ? ['CLEAN', '#7fe0d6'] : off < 0.88 ? ['OFF-CENTRE', '#cfd9e8'] : ['EDGE!', '#ff8a8a'];
    const el = $('q'); el.textContent = `${txt} · ${Math.round(sp * 2.237)} mph`; el.style.color = col;
    el.classList.add('on'); qTimer = 0.9;
  },
  banner(t, s, good) {
    $('bT').textContent = t; $('bS').textContent = s;
    $('banner').className = `banner on ${good ? 'good' : 'bad'}`; bannerTimer = 2;
  },
  shout(t, sub, color) {
    const e = $('shout'); e.innerHTML = `${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}`; e.style.color = color || '#fff';
    e.classList.add('on'); shoutTimer = 1.3;
  },
  drill(d) {
    const bar = $('drillbar');
    bar.classList.add('on');
    bar.innerHTML = `${esc(d.def.name)} <small>${d.done ? 'Done' : `Ball ${Math.min(d.fed + (d.phase === 'wait' ? 1 : 0), 10)} of 10`} · ${d.score} in · ${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)}</small>`;
    $('spd').textContent = '0';
  },
  drillOver(d) {
    cloud.sync();
    const st = d.stars;
    $('oT').textContent = st === 3 ? 'Perfect!' : st ? 'Nice work' : 'Keep practising';
    $('oS').textContent = `${d.def.name}: ${d.score} of 10. ${st < 3 ? `Next star at ${d.def.stars[st]}.` : 'Three stars.'}`;
    $('oStats').innerHTML = `<div><b style="color:#ffd23f">${'★'.repeat(st)}<span style="opacity:.25">${'★'.repeat(3 - st)}</span></b><span>stars</span></div><div><b>${d.score}</b><span>in out of 10</span></div><div><b>${Math.round(game.topSpeed * 2.237)}</b><span>fastest ball, mph</span></div>`;
    $('again').textContent = 'Try again'; $('menuBtn').textContent = 'All drills';
    $('over').hidden = false;
    drawDrills();
  },
  replay(on, rp, res) {
    document.body.classList.toggle('replaying', on);
    $('replayBar').classList.toggle('on', on);
    if (on) {
      const c = rp.clip;
      $('rpMph').innerHTML = c.mph ? `${c.mph} <small>mph</small>` : '';
      $('rpTxt').textContent = c.label === res.title ? res.title : `${c.label} · ${res.title}`;
    } else { view.replayCam = null; bodies.forEach((b) => { b.init = false; }); }
  },
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastTimer = 3.4; },
  over(won, g, extra = '') {
    if (g.mode === 'cpu' && mode.kind === 'career') {
      const r = RIVALS[mode.i], prize = won ? career.win(mode.i) : null;
      if (prize) extra += ` Unlocked: ${prize.avatar ? AVATARS[prize.avatar].name : SETTINGS[prize.court].name}!`;
      else if (won && mode.i < career.beaten) extra += ' (Already beaten.)';
      const last = mode.i + 1 >= RIVALS.length;
      $('again').textContent = won ? (last ? 'Rematch' : `Next: ${RIVALS[mode.i + 1].name}`) : 'Try again';
      $('menuBtn').textContent = 'Career ladder';
    } else { $('again').textContent = 'Rematch'; $('menuBtn').textContent = 'Main menu'; }
    $('oT').textContent = won ? 'Match won' : 'Match lost';
    $('oS').textContent = `${won ? 'You beat' : 'You fell to'} ${g.names[1]}, ${g.ref.games[0]}–${g.ref.games[1]} in games. ${extra}`;
    const st = [
      [g.ref.stats.longest, 'longest rally'],
      [g.ref.stats.winners[0], 'your winners & aces'],
      [g.ref.stats.errors[0], 'your errors'],
      [Math.round(g.topSpeed * 2.237), 'fastest ball, mph'],
    ];
    $('oStats').innerHTML = st.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
    const opp = g.mode === 'online' ? net?.oppId : null;
    $('oppActs').hidden = !opp; $('oppStatus').textContent = ''; $('oppActs').dataset.id = opp || '';
    $('over').hidden = false;
    if (won) hapticWin();
    if (g.mode === 'cpu') cloud.recordCpu(won);
  },
};

// 0 you, 1 your opponent, 2 your doubles partner, 3 their partner
const TEAMS = [
  { shirt: 0x2ec4b6, shorts: 0x1d2433, skin: 0xe0b48f, paddle: 0x2ec4b6, number: '7' },
  { shirt: 0xe5484d, shorts: 0x22252b, skin: 0xb98463, paddle: 0xe5484d, number: '3' },
  { shirt: 0x1f8f86, shorts: 0x1d2433, skin: 0x8d5a3b, paddle: 0x1f8f86, number: '9' },
  { shirt: 0xc2383d, shorts: 0x22252b, skin: 0xd9a07a, paddle: 0xc2383d, number: '5' },
];
const bodies = TEAMS.map((t) => view.makeBody({ ...t, avatar: 'pro' }));
bodies.forEach((b, i) => b.setFacing(i % 2 === 0 ? 1 : -1));
const showDoubles = (on) => { bodies[2].setVisible(on); bodies[3].setVisible(on); };
showDoubles(false);

const fx = {
  shake: (a) => { view.shake = Math.max(view.shake, a); },
  mark: (x, z, c) => view.mark(x, z, c),
  cheer: (l) => { view.excite = Math.max(view.excite, l); },
  recoil: (i, sp) => bodies[i].recoil(game.players[i], sp),
  cone: (t) => view.drillProps(true, t),
  haptic,
  won: () => haptic('LIGHT'),
};

const game = new Game(hud, sound, fx);

// ---------- menus ----------
const choice = { diff: 'club', points: 11, games: 3, tracking: 'full', assist: true, haptics: true, name: '', server: '' };
try { Object.assign(choice, JSON.parse(localStorage.getItem('pb-settings') || '{}')); } catch {}
const save = () => { try { localStorage.setItem('pb-settings', JSON.stringify(choice)); } catch {} };
const opts = (row, key, list, onChange) => {
  const el = $(row);
  list.forEach(([val, label]) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = label; b.id = `${key}-${val}`;
    b.setAttribute('aria-pressed', String(choice[key] === val));
    b.onclick = () => {
      choice[key] = val;
      el.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      if (onChange) { save(); onChange(val); }
    };
    el.appendChild(b);
  });
};
if (!choice.format) choice.format = 'singles';
opts('modeRow', 'format', [['singles', 'Singles'], ['doubles', 'Doubles with a CPU partner']]);
opts('diffRow', 'diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name]));
opts('ptsRow', 'points', [[11, '11'], [15, '15'], [21, '21']]);
opts('gmsRow', 'games', [[1, 'Single game'], [3, 'Best of 3']]);
opts('trkRow', 'tracking', [['full', 'Full'], ['light', 'Light'], ['off', 'Off']]);
if (!choice.gfx) choice.gfx = 'auto';
const applyGfx = (v) => (v === 'auto' ? view.setQuality(deviceQ, true) : view.setQuality(v, false));
opts('gfxRow', 'gfx', [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], applyGfx);
applyGfx(choice.gfx);
view.onAdapt = (q) => { hud.toast(`Graphics set to ${q} for smoother play`); };

// who you play as, and where
if (!AVATARS[choice.avatar] || !career.unlocked().avatars.has(choice.avatar)) choice.avatar = 'pro';
if (!SETTINGS[choice.court] || !career.unlocked().courts.has(choice.court)) choice.court = 'stadium';
const dressYou = (id) => { choice.avatar = id; bodies[0].dress(id, TEAMS[0]); };
const dressOpp = (id) => bodies[1].dress(id, TEAMS[1]);
const dressDoubles = () => {
  const ids = [...AVATAR_IDS].sort(() => Math.random() - 0.5);
  bodies[2].dress(ids[0], TEAMS[2]); bodies[1].dress(ids[1], TEAMS[1]); bodies[3].dress(ids[2], TEAMS[3]);
};
/** The CPU gets a random look that isn't yours. */
const randomOpp = () => { const o = AVATAR_IDS.filter((i) => i !== choice.avatar); return o[(Math.random() * o.length) | 0]; };
dressYou(choice.avatar); dressOpp('pro');
view.setSetting(choice.court);
const lockedRefresh = [];
const chipRow = (row, list, key, onPick, locked = () => false) => {
  const el = $(row);
  list.forEach(([val, label]) => {
    const b = document.createElement('button');
    b.className = 'opt look'; b.id = `${row}-${val}`;
    b.setAttribute('aria-pressed', String(choice[key] === val));
    b.onclick = () => {
      choice[key] = val; save(); onPick(val);
      el.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    };
    const refresh = () => { const l = locked(val); b.disabled = l; b.textContent = l ? `🔒 ${label.replace(/^\S+\s/, '')}` : label; b.title = l ? 'Win the career tour to unlock' : ''; };
    refresh(); lockedRefresh.push(refresh);
    el.appendChild(b);
  });
};
const ICON = { pro: '🏓', knight: '🛡️', boss: '💼', retiree: '👴', viking: '🪓', hooper: '🏀', sarge: '🪖', sheriff: '🤠', chef: '👨‍🍳', clown: '🤡' };
chipRow('avRow', AVATAR_IDS.map((id) => [id, `${ICON[id]} ${AVATARS[id].name}`]), 'avatar', dressYou, (id) => !career.unlocked().avatars.has(id));
chipRow('courtRow', Object.entries(SETTINGS).map(([id, st]) => [id, `${st.icon} ${st.name}`]), 'court', (v) => { view.setSetting(v); sound.setTheme(v); }, (id) => !career.unlocked().courts.has(id));
sound.setTheme(choice.court);
sound.setMusic(choice.music !== false);
const lookBlurb = () => { $('avBlurb').textContent = AVATARS[choice.avatar].blurb; $('courtBlurb').textContent = SETTINGS[choice.court].blurb; };
$('lookPanelRows').addEventListener('click', lookBlurb); lookBlurb();
if (!choice.fit) choice.fit = 'auto';
const FITS = [['auto', 'Auto'], ['full', 'Full'], ['s', 'Raise'], ['m', 'More'], ['l', 'Most']];
const fitLabel = () => { $('fitCycle').textContent = `Screen fit: ${(FITS.find((f) => f[0] === choice.fit) || FITS[0])[1]}`; };
const setFit = (v) => {
  choice.fit = v; save(); fitVisible(); fitLabel();
  $('fitRow').querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o.id === `fit-${v}`)));
};
opts('fitRow', 'fit', FITS, setFit);
fitLabel();
$('fitCycle').onclick = () => setFit(FITS[(FITS.findIndex((f) => f[0] === choice.fit) + 1) % FITS.length][0]);
$('assist').checked = choice.assist !== false;
$('replays').checked = choice.replays !== false;
$('replays').onchange = () => { choice.replays = $('replays').checked; save(); game.replayOn = choice.replays; };
$('rpSkip').onclick = () => game.replay.skip();
game.replayOn = choice.replays !== false;
$('haptics').checked = choice.haptics !== false;
$('music').checked = choice.music !== false;
$('music').onchange = () => { choice.music = $('music').checked; save(); sound.setMusic(choice.music); };
$('nameIn').value = choice.name || '';
$('srvRow').hidden = true; // online play runs over Supabase Realtime: no server address to enter

function drawCareer() {
  const n = career.beaten, list = $('carList');
  $('carSub').textContent = n >= RIVALS.length ? 'You are the champion. Replay any rival.' : `Beat ${RIVALS.length - n} more ${RIVALS.length - n === 1 ? 'rival' : 'rivals'} to take the tour. Each win unlocks something.`;
  list.innerHTML = '';
  RIVALS.forEach((r, i) => {
    const b = document.createElement('button');
    const done = i < n, open = i <= n;
    b.className = `item${i === n ? ' cur' : ''}`;
    b.disabled = !open;
    const prize = r.reward.avatar ? `Unlocks character: ${AVATARS[r.reward.avatar].name}` : `Unlocks setting: ${SETTINGS[r.reward.court].name}`;
    b.innerHTML = `<span class="n">${i + 1}</span><span><b>${esc(r.name)} · ${esc(r.style)}</b><small>${esc(r.blurb)} ${r.games > 1 ? '' : ''}</small><small>${done ? 'Beaten' : open ? prize : 'Locked'}${open && !done ? '' : ''}</small></span><span class="st">${done ? '✓' : open ? '▶' : '🔒'}</span>`;
    b.onclick = () => beginCpu({ kind: 'career', i });
    list.appendChild(b);
  });
  list.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
}
function drawDrills() {
  const stars = drillStars(), list = $('drillList');
  list.innerHTML = '';
  DRILLS.forEach((d, i) => {
    const b = document.createElement('button'); b.className = 'item';
    const n = stars[d.id] || 0;
    b.innerHTML = `<span class="n">${i + 1}</span><span><b>${esc(d.name)}</b><small>${esc(d.goal)}</small><small>${esc(d.tip)}</small></span><span class="st">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
    b.onclick = () => beginDrill(d);
    list.appendChild(b);
  });
}
function beginDrill(d) {
  sound.init();
  choice.haptics = $('haptics').checked; setHaptics(choice.haptics);
  leaveOnline();
  mode = { kind: 'drill', d };
  document.body.classList.add('drilling');
  view.setSetting(choice.court); sound.setTheme(choice.court);
  dressOpp('pro'); showDoubles(false);
  show(null);
  view.drillProps(true, null);
  game.startDrill(d, { ...choice });
  hud.toast(`${d.goal}. ${d.tip}`);
}
const panels = ['home', 'menu', 'settings', 'career', 'drills', 'over', 'pause', 'how', 'online', 'look', 'ranks'];
const show = (id) => {
  panels.forEach((p) => { $(p).hidden = p !== id; });
  document.body.classList.toggle('looking', id === 'look');
  // behind the menus the camera slowly circles the empty court
  view.attract = !!id && id !== 'look' && id !== 'over' && id !== 'pause';
  document.body.classList.toggle('inmenu', view.attract);
  view.showcase = id === 'look' ? { x: game.human.pos.x, y: 1.0, z: game.human.pos.z, r: 3.3, angle: Math.PI } : null;
};
$('tLook').onclick = () => { lockedRefresh.forEach((f) => f()); show('look'); };
$('lookDone').onclick = () => show('home');
$('tQuick').onclick = () => show('menu');
$('tDrills').onclick = () => { drawDrills(); show('drills'); };
$('tHub').onclick = () => { location.href = './hub.html'; };
$('tFence').onclick = () => { location.href = './fencing.html'; };
$('tField').onclick = () => { location.href = './field.html'; };
$('tCareer').onclick = () => { drawCareer(); show('career'); };
$('tSettings').onclick = () => { show('settings'); drawShop(); drawAccount(); };
$('tHow').onclick = () => { $('how').hidden = false; };

// ---------- profile and leaderboard (Supabase) ----------
let rkKind = 'tour';
const drawMe = () => {
  const m = cloud.me;
  $('meName').textContent = m ? m.name : 'Guest';
  $('meSub').textContent = m ? `Tour ${m.career_beaten}/8 · ${m.drill_stars}★ · ${m.cpu_wins} wins` : 'Set your name to join the leaderboard';
  if (m && !$('pName').matches(':focus')) $('pName').value = m.name;
  if (m && !$('nameIn').value) $('nameIn').value = m.name;
};
cloud.onChange = drawMe;
const drawRanks = async () => {
  ['tour', 'ranked'].forEach((k) => $(`rk-${k}`).setAttribute('aria-pressed', String(k === rkKind)));
  const list = $('rkList');
  list.innerHTML = '<div class="empty">Loading…</div>';
  const res = await cloud.leaderboard(rkKind);
  if (!res.ok) { list.innerHTML = `<div class="empty">${esc(res.error)}</div>`; return; }
  if (!res.rows.length) { list.innerHTML = `<div class="empty">${rkKind === 'ranked' ? 'No ranked online matches yet.' : 'No players yet. Be the first: pick a name above.'}</div>`; return; }
  const myId = cloud.me?.id, blocked = cloud.blocked();
  rkRows = res.rows.filter((r) => !blocked.has(r.id));
  list.innerHTML = rkRows.map((r, i) => {
    const av = AVATARS[r.avatar] ? AVATARS[r.avatar].name : 'Pro';
    const sub = rkKind === 'ranked' ? `${r.ranked_wins}–${r.ranked_losses} · ${av}` : `${r.drill_stars}★ drills · ${r.cpu_wins} wins · ${av}`;
    const score = rkKind === 'ranked' ? r.rating : `${r.career_beaten}/8`;
    const acts = r.id === myId ? '' : `<button class="acts" data-i="${i}" aria-label="Report or block ${esc(r.name)}">⋯</button>`;
    return `<div class="r${r.id === myId ? ' you' : ''}"><i>${i + 1}</i><div><b>${esc(r.name)}</b><small>${esc(sub)}</small></div><em>${score}</em>${acts}</div>`;
  }).join('');
};
let rkRows = [];
// Report or block a player from their leaderboard row (App Store guideline 1.2).
$('rkList').addEventListener('click', (e) => {
  const b = e.target.closest('.acts'); if (!b) return;
  const row = b.closest('.r'), r = rkRows[+b.dataset.i];
  if (row.nextElementSibling?.classList.contains('menu')) { row.nextElementSibling.remove(); return; }
  document.querySelectorAll('#rkList .menu').forEach((m) => m.remove());
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = '<button class="opt" data-a="name">Report offensive name</button><button class="opt" data-a="cheating">Report cheating</button><button class="opt" data-a="block">Block</button>';
  m.onclick = async (ev) => {
    const a = ev.target.dataset.a; if (!a) return;
    if (a === 'block') { cloud.block(r.id); drawRanks(); return; }
    const res = await cloud.report(r.id, a);
    m.textContent = res.ok ? 'Thanks. We review every report.' : res.error;
  };
  row.after(m);
});
$('rk-tour').onclick = () => { rkKind = 'tour'; drawRanks(); };
$('rk-ranked').onclick = () => { rkKind = 'ranked'; drawRanks(); };
const openRanks = () => { drawMe(); show('ranks'); drawRanks(); };
$('tRanks').onclick = openRanks;
$('meChip').onclick = () => { openRanks(); if (!cloud.me) setTimeout(() => $('pName').focus(), 50); };
$('pSave').onclick = async () => {
  const n = $('pName').value.trim();
  const bad = nameProblem(n);
  if (bad) { $('pStatus').textContent = bad; return; }
  $('pSave').disabled = true; $('pStatus').textContent = 'Saving…';
  const r = await cloud.setName(n, choice.avatar);
  $('pSave').disabled = false;
  $('pStatus').textContent = r.ok ? `Saved. You're on the board as ${r.me.name}; progress now syncs across devices.` : r.error;
  drawMe(); if (r.ok) { lockedRefresh.forEach((f) => f()); drawRanks(); }
};
$('pName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('pSave').click(); });
drawMe();
cloud.start().then(() => { drawMe(); lockedRefresh.forEach((f) => f()); store.init(cloud.me?.id); });

// ---------- report or block an online opponent ----------
$('oppReport').onclick = async () => {
  const r = await cloud.report($('oppActs').dataset.id, 'other', 'after an online match');
  $('oppStatus').textContent = r.ok ? 'Thanks. We review every report.' : r.error;
};
$('oppBlock').onclick = () => { cloud.block($('oppActs').dataset.id); $('oppStatus').textContent = 'Blocked. You won\'t be matched with them again.'; };

// ---------- shop (cosmetics only) and account ----------
const drawShop = async () => {
  const items = await store.catalogue();
  $('shopList').innerHTML = items.map((p, i) => {
    const own = store.owns(p.id);
    const btn = own ? '<em>Owned</em>' : store.available ? `<button class="go" data-buy="${i}" ${p.price ? '' : 'disabled'}>${esc(p.price || '…')}</button>` : '<em>In the iPhone app</em>';
    return `<div class="item"><div><b>${esc(p.name)}</b><small>${esc(p.blurb)}</small></div>${btn}</div>`;
  }).join('');
  $('shopList').onclick = async (e) => {
    const b = e.target.closest('[data-buy]'); if (!b) return;
    b.disabled = true; $('shopStatus').textContent = 'Opening the App Store…';
    const r = await store.buy(items[+b.dataset.buy]);
    $('shopStatus').textContent = r.ok ? 'Thanks! Everything is unlocked.' : r.cancelled ? '' : r.error;
    drawShop();
  };
  $('restoreBtn').hidden = !store.available;
};
store.onChange = () => { lockedRefresh.forEach((f) => f()); };
$('restoreBtn').onclick = async () => {
  $('shopStatus').textContent = 'Restoring…';
  const r = await store.restore();
  $('shopStatus').textContent = r.ok ? (r.count ? 'Purchases restored.' : 'No purchases found for this Apple ID.') : r.error;
  drawShop();
};
const drawAccount = () => {
  const m = cloud.me;
  $('acctInfo').textContent = m ? `Signed in as ${m.name}. Deleting your account removes your name, ratings and cloud save for good. Purchases stay with your Apple ID.` : 'No account yet: one is made only when you pick a player name.';
  $('deleteBtn').hidden = !m && !cloud.hasSession?.();
  $('acctStatus').textContent = '';
};
$('unblockBtn').onclick = () => { cloud.unblockAll(); $('acctStatus').textContent = 'Unblocked everyone.'; };
$('deleteBtn').onclick = async () => {
  if (!confirm('Delete your Pickleball Showdown account? Your player name, ratings and cloud save are removed for good. This can\'t be undone.')) return;
  $('deleteBtn').disabled = true; $('acctStatus').textContent = 'Deleting…';
  const r = await cloud.deleteAccount();
  $('deleteBtn').disabled = false;
  if (r.ok) { $('pName').value = ''; $('nameIn').value = ''; drawMe(); drawAccount(); $('acctStatus').textContent = 'Your account was deleted.'; }
  else $('acctStatus').textContent = r.error;
};
document.querySelectorAll('[data-back]').forEach((b) => { b.onclick = () => show(b.dataset.back); });

let mode = { kind: 'quick' }; // what the next rematch should be: a quick match or a career rival
function beginCpu(m = { kind: 'quick' }) {
  sound.init();
  choice.assist = $('assist').checked;
  choice.haptics = $('haptics').checked;
  setHaptics(choice.haptics);
  save();
  leaveOnline();
  mode = m;
  document.body.classList.remove('drilling'); $('drillbar').classList.remove('on'); view.drillProps(false);
  if (m.kind === 'career') {
    const r = RIVALS[m.i];
    dressOpp(r.avatar); showDoubles(false);
    view.setSetting(r.court); sound.setTheme(r.court);
    show(null);
    game.startCpu({ ...choice, points: 11, games: r.games, rival: r, assist: false });
  } else {
    view.setSetting(choice.court); sound.setTheme(choice.court);
    const dbl = choice.format === 'doubles';
    if (dbl) dressDoubles(); else dressOpp(randomOpp());
    showDoubles(dbl);
    show(null);
    game.startCpu({ ...choice, rival: null, doubles: dbl });
  }
}
const toMenu = () => {
  leaveOnline();
  // back to your own court and look after a career match
  view.setSetting(choice.court); sound.setTheme(choice.court); dressOpp('pro');
  const wasCareer = mode.kind === 'career', wasDrill = mode.kind === 'drill';
  game.state = 'menu';
  document.body.classList.remove('drilling'); $('drillbar').classList.remove('on'); view.drillProps(false);
  if (wasDrill) { drawDrills(); show('drills'); }
  else { show(wasCareer ? 'career' : 'home'); if (wasCareer) drawCareer(); }
};
$('go').onclick = () => beginCpu();
$('again').onclick = () => {
  if (game.mode === 'online') { show('online'); return; }
  if (mode.kind === 'drill') { beginDrill(mode.d); return; }
  if (mode.kind === 'career') {
    // after a win, move on to the next rival; after a loss, run it back
    const next = game.ref.games[0] > game.ref.games[1] ? mode.i + 1 : mode.i;
    beginCpu(next < RIVALS.length ? { kind: 'career', i: next } : mode);
  } else beginCpu(mode);
};
$('menuBtn').onclick = toMenu;
$('quit').onclick = toMenu;
$('howClose').onclick = () => { $('how').hidden = true; };
const setPaused = (p) => {
  if (game.mode === 'online') { if (!p) $('pause').hidden = true; else if (['serve', 'live', 'point', 'wait'].includes(game.state)) $('pause').hidden = false; return; }
  if (p && !['serve', 'live', 'point'].includes(game.state)) return;
  if (p) { game.prevState = game.state; game.state = 'paused'; stick.active = null; }
  else if (game.state === 'paused') game.state = game.prevState;
  $('pause').hidden = !p;
};
$('resume').onclick = () => setPaused(false);
$('pauseBtn').onclick = () => setPaused($('pause').hidden);
const syncMute = () => $('muteBtn').classList.toggle('off', sound.muted);
$('muteBtn').onclick = () => { sound.init(); sound.setMuted(!sound.muted); syncMute(); };
initNative({
  onPause: () => setPaused(true),
  onBack: () => { if (!$('pause').hidden) setPaused(false); else if (['serve', 'live', 'point'].includes(game.state)) setPaused(true); },
});

// ---------- online ----------
let net = null;
const status = (t) => { $('netStatus').textContent = t; };
function leaveOnline() { if (net) { const n = net; net = null; n.close(); } }
async function ensureNet() {
  // your Tour name and account: ranked results are tied to it, so no one can play as you
  const name = (cloud.me?.name || $('nameIn').value.trim()).slice(0, 16);
  if (!name) { status('Pick a player name first.'); $('nameIn').focus(); return null; }
  const bad = nameProblem(name);
  if (bad) { status(bad); $('nameIn').focus(); return null; }
  choice.name = name; save();
  if (net) return net;
  status('Connecting…');
  const n = new Net({
    status,
    welcome: (m) => {
      const T = tier(m.rating);
      $('myRank').innerHTML = `<b style="color:${T.color}">${T.icon} ${T.name}</b> ${esc(m.name)} · ${m.rating}` +
        (m.ranked ? ` · ${m.wins}–${m.losses} this season` : ' · <i>guest: pick a name on the home screen to play ranked</i>');
      status('');
    },
    queued: (q) => {
      searching(true);
      status(`Searching for an opponent… ${q.waited}s · within ${q.range} rating · ${q.players} in queue`);
      $('cpuInstead').hidden = !q.cpu;
    },
    top: (list) => {
      $('board').innerHTML = list.length
        ? '<ol>' + list.map((r) => { const T = tier(r.rating); return `<li>${T.icon} ${esc(r.name)}: ${r.rating} (${r.wins}–${r.losses})</li>`; }).join('') + '</ol>'
        : '<p>No ranked matches this season yet.</p>';
    },
    start: (info) => { searching(false); sound.init(); dressOpp(randomOpp()); showDoubles(false); show(null); game.startOnline(n, info); },
    serve: (s) => { game.ref.score = s.score; game.ref.games = s.games; game.setupServe(s); },
    drop: (b) => game.remoteDrop(b),
    hit: (b, el) => game.remoteHit(b, el),
    ball: (b, el) => game.remoteHit(b, el),
    point: (r) => game.endPoint(r),
    end: (e) => {
      game.state = 'over';
      const why = e.reason === 'forfeit' ? (e.won ? 'Your opponent left.' : 'You left the match.') : '';
      if (!e.ranked) { hud.over(e.won, game, `${why} Unranked: no rating change.${cloud.me ? '' : ' Save a player name on the Leaderboard to play ranked.'}`); return; }
      const WAIT = 'Ranked result: waiting for both players to confirm…';
      hud.over(e.won, game, `${why} ${WAIT}`);
      e.result?.then((r) => {
        const msg = !r.ok ? `Ranked result not saved: ${r.error}`
          : r.disputed ? 'The two players reported different winners, so this match doesn\'t count.'
          : !r.applied ? 'Your opponent hasn\'t confirmed the result yet; your rating updates when they do.'
          : (() => { const T = tier(r.rating), was = tier(r.rating - r.delta);
            const up = T.name !== was.name ? ` ${r.delta > 0 ? 'Promoted' : 'Down'} to ${T.icon} ${T.name}!` : '';
            return `Rating ${r.rating} (${r.delta >= 0 ? '+' : ''}${r.delta}).${up}`; })();
        $('oS').textContent = $('oS').textContent.replace(WAIT, msg);
      });
    },
    closed: () => {
      if (net !== n) return;
      net = null; searching(false);
      if (game.mode === 'online' && game.state !== 'over') { game.state = 'menu'; show('online'); }
      status('Disconnected from online play.');
    },
  });
  // ranked needs a player name saved to your account; otherwise you play unranked as a guest
  const m = cloud.me;
  const who = m && m.name === name
    ? { id: m.id, name, rating: m.rating ?? 1200, wins: m.ranked_wins ?? 0, losses: m.ranked_losses ?? 0, ranked: true }
    : { id: null, name, rating: 1200, wins: 0, losses: 0, ranked: false };
  if (m && m.season !== new Date().toISOString().slice(0, 7)) { who.rating = Math.round(1200 + (who.rating - 1200) / 2); who.wins = 0; who.losses = 0; }
  try { await n.connect(who); } catch (e) { status(e.message); return null; }
  net = n;
  return n;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
$('tOnline').onclick = () => {
  sound.init(); show('online'); status('');
  if (cloud.me) { $('nameRow').hidden = true; $('myRank').textContent = `Playing as ${cloud.me.name}`; }
  ensureNet(); // connect straight away to show your rating and tier
};
$('onlineBack').onclick = () => { net?.leaveQueue(); searching(false); leaveOnline(); show('home'); };
function searching(on) { $('quickBtn').hidden = on; $('cancelQ').hidden = !on; if (!on) $('cpuInstead').hidden = true; }
$('quickBtn').onclick = async () => { const n = await ensureNet(); n?.quick([...cloud.blocked()]); };
$('cancelQ').onclick = () => { net?.leaveQueue(); searching(false); status('Stopped searching.'); };
$('cpuInstead').onclick = () => { net?.leaveQueue(); searching(false); leaveOnline(); beginCpu(); };
$('createBtn').onclick = async () => { const n = await ensureNet(); n?.create(); };
$('joinBtn').onclick = async () => {
  const c = $('codeIn').value.trim();
  if (c.length !== 4) { status('Room codes are 4 characters.'); return; }
  const n = await ensureNet(); n?.join(c);
};
$('boardBtn').onclick = async () => { const n = await ensureNet(); n?.leaderboard(); };

// ---------- input: keyboard & mouse ----------
const keys = new Set();
const ctl = { px: READY.px, py: READY.py, open: 0, loft: 0, hold: false, power: 0, aimX: 0, cancel: false };
// A swing gesture in two parts. Pull down from where you touched to set the
// power (further = harder). The moment the finger turns and moves forward,
// the power is locked in and the rest of the swipe only aims: its direction
// from the turning point points across the other court.
const swipe = { x0: 0, y0: 0, px: 0, py: 0, x: 0, y: 0, pull: 0, aiming: false, dx: 0, dy: 0 };
function startSwipe(x, y) {
  Object.assign(swipe, { x0: x, y0: y, px: x, py: y, x, y, pull: 0, aiming: false, dx: 0, dy: 0, ox: x, oy: y, mode: null });
  // a full pull is the same distance wherever you touch: the room between the pad and the cancel strip
  swipe.full = clamp(Math.min(swipeFull(), cancelTop() - y - 8), 40, 220);
  swipe.cancel = false;
  ctl.power = 0; ctl.aimX = 0; ctl.loft = 0; ctl.hold = true;
}
function moveSwipe(x, y, full) {
  swipe.x = x; swipe.y = y;
  swipe.cancel = y >= cancelTop();
  const F = swipe.full || full;
  // the first move decides the kind of shot: pull down to charge a drive, or slide
  // forward for a lighter, taller shot (dinks, drops, lobs)
  if (!swipe.mode && !swipe.aiming) {
    if (y - swipe.y0 > SWIPE_DEAD + 4) swipe.mode = 'pull';
    else if (swipe.y0 - y > SWIPE_TURN) swipe.mode = 'lift';
  }
  if (swipe.mode === 'lift') {
    const up = Math.max(0, swipe.y0 - y), t = clamp(up / (F * 0.85), 0, 1);
    ctl.power = LIFT_MIN + (LIFT_MAX - LIFT_MIN) * t;
    ctl.loft = LIFT_LOFT - 0.2 * t; // the face stays open: a high, soft arc
    const dx = x - swipe.x0;
    if (Math.hypot(dx, up) > 10) ctl.aimX = clamp(Math.atan2(dx, Math.max(up, 8)) / 0.62, -1, 1);
    // back down to where you started: no shot chosen yet, and pulling is possible again
    if (up < 4) { swipe.mode = null; ctl.power = 0; ctl.loft = 0; }
    swipe.ox = swipe.x0; swipe.oy = swipe.y0; swipe.dx = x - swipe.x0; swipe.dy = y - swipe.y0;
    return;
  }
  // moved back down past the lock point: power is open again (re-pull, or run to the cancel strip)
  if (swipe.aiming && y - swipe.py > SWIPE_TURN) { swipe.aiming = false; swipe.py = y; swipe.px = x; ctl.aimX = 0; }
  if (!swipe.aiming) {
    // pulling back: the lowest point reached is the power
    if (y >= swipe.py) { swipe.py = y; swipe.px = x; }
    swipe.pull = Math.max(0, swipe.py - swipe.y0);
    ctl.power = clamp((swipe.pull - SWIPE_DEAD) / (F - SWIPE_DEAD), 0, 1) ** SWIPE_CURVE;
    if (swipe.mode === 'pull' && swipe.py - y > SWIPE_TURN) swipe.aiming = true; // turned forward: power locked
  }
  if (swipe.aiming) {
    const dx = x - swipe.px, dy = y - swipe.py;
    // aim from the forward stroke's angle off straight up: about 35 degrees reaches a sideline
    if (Math.hypot(dx, dy) > 10) ctl.aimX = clamp(Math.atan2(dx, Math.max(-dy, 8)) / 0.62, -1, 1);
  }
  ctl.loft = 0;
  // the line drawn on the pad: the pull, then the forward stroke
  const ox = swipe.aiming ? swipe.px : swipe.x0, oy = swipe.aiming ? swipe.py : swipe.y0;
  swipe.ox = ox; swipe.oy = oy; swipe.dx = x - ox; swipe.dy = y - oy;
}
// forward slide: power runs from LIFT_MIN to LIFT_MAX of a full swing, with the face held open
const LIFT_MIN = 0.2, LIFT_MAX = 0.5, LIFT_LOFT = 0.62;
const SWIPE_DEAD = 6, SWIPE_CURVE = 1.3, SWIPE_TURN = 12;
// the cancel strip runs along the bottom of the screen: let go there and nothing happens
const CANCEL_H = 0.07;
const cancelTop = () => vis.t + vis.h * (1 - CANCEL_H);
function swipeFull() {
  const r = padBox.getBoundingClientRect();
  return r.width ? clamp(cancelTop() - r.bottom - 6, 56, 190) : clamp(vis.h * 0.24, 90, 200);
}
const typing = () => document.activeElement?.tagName === 'INPUT';
addEventListener('keydown', (e) => {
  if (typing() || e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (touchMode && !isNative && /^[wasd]$|^arrow/.test(k)) setTouch(false);
  if (k === 'escape') { setPaused($('pause').hidden); return; }
  if (k === 'm') { sound.setMuted(!sound.muted); syncMute(); }
  if (k === ' ') { game.drop(0); e.preventDefault(); }
  if (k === 'shift') e.preventDefault();
  if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('contextmenu', (e) => e.preventDefault());
const canvas = $('c');
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (touchMode && !isNative) setTouch(false);
  if (e.button === 2) ctl.open = 1;
  else if (e.button === 0) startSwipe(e.clientX, e.clientY);
});
addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (e.button === 2) ctl.open = 0;
  if (e.button === 0 && ctl.hold) { ctl.hold = false; if (e.clientY >= cancelTop()) ctl.cancel = true; else game.releaseServe(); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  // while the button is down the mouse swipes; otherwise it picks the stroke
  if (ctl.hold) { moveSwipe(e.clientX, e.clientY, swipeFull()); return; }
  ctl.px = clamp(((e.clientX - vis.l) / vis.w - 0.5) * 2.6, -1, 1);
  ctl.py = clamp((0.58 - (e.clientY - vis.t) / vis.h) * 2.8, -1, 1);
});
document.addEventListener('touchstart', () => { if (!touchMode) setTouch(true); sound.init(); }, { passive: true });

// ---------- touch: thumbstick (left) and paddle pad (right) ----------
const stick = { active: null, ox: 0, oy: 0, x: 0, y: 0, sprint: false };
const stickEl = $('stick'), knob = stickEl.querySelector('i');
const STICK_R = 52;
const placeStick = (x, y) => { stickEl.style.left = `${x - vis.l}px`; stickEl.style.top = `${y - vis.t}px`; };
const homeStick = () => placeStick(vis.l + Math.max(110, vis.w * 0.13), vis.t + vis.h - Math.max(110, vis.h * 0.26));
homeStick(); addEventListener('resize', homeStick); addEventListener('viewfit', () => { if (stick.active === null) homeStick(); });
const zone = $('stickZone');
zone.addEventListener('pointerdown', (e) => {
  if (stick.active !== null) stickRelease(); // a stale touch (its release never arrived): the newest finger wins
  stick.active = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
  try { zone.setPointerCapture(e.pointerId); } catch {}
  placeStick(e.clientX, e.clientY); stickEl.classList.add('on');
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.active) return;
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
  const d = Math.hypot(dx, dy);
  stick.sprint = d > STICK_R * 1.15;
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
  stick.x = dx / STICK_R; stick.y = dy / STICK_R;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  stickEl.classList.toggle('sprint', stick.sprint);
});
function stickRelease() {
  stick.active = null; stick.x = stick.y = 0; stick.sprint = false;
  knob.style.transform = ''; stickEl.classList.remove('on', 'sprint'); homeStick();
}
const stickUp = (e) => { if (e.pointerId === stick.active) stickRelease(); };
zone.addEventListener('pointerup', stickUp);
zone.addEventListener('pointercancel', stickUp);
zone.addEventListener('lostpointercapture', stickUp);

// The pad is four quadrants: left half backhand, right half forehand, top high, bottom low.
// With tracking off it's an absolute map of the paddle: where your thumb is, the paddle is.
const padZone = $('padZone'), padBox = $('padBox'), padDot = $('padDot'), padQ = $('padQ'), padLine = $('padLine');
let padId = null;
const padPick = (e) => {
  const r = padBox.getBoundingClientRect();
  ctl.px = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * 1.05;
  ctl.py = clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1) * 1.05;
};
// Drop whatever swing is in progress with no shot (a lost release, a second finger, the app losing focus).
function padRelease(cancel = true) {
  if (padId === null) return;
  try { padZone.releasePointerCapture(padId); } catch {}
  padId = null; ctl.hold = false;
  if (cancel) ctl.cancel = true;
}
padZone.addEventListener('pointerdown', (e) => {
  if (padId !== null) padRelease(); // a stale touch (its release never arrived): the newest finger wins
  padId = e.pointerId; try { padZone.setPointerCapture(e.pointerId); } catch {}
  sound.init();
  padPick(e); // where you touch down picks the stroke
  startSwipe(e.clientX, e.clientY);
});
padZone.addEventListener('pointermove', (e) => { if (e.pointerId === padId) moveSwipe(e.clientX, e.clientY, swipeFull()); });
const padUp = (e) => {
  if (e.pointerId !== padId) return;
  padId = null; ctl.hold = false;
  // lifted in the cancel strip, or the system took the touch: no swing
  if (e.type !== 'pointerup' || e.clientY >= cancelTop()) ctl.cancel = true; else game.releaseServe();
};
padZone.addEventListener('pointerup', padUp);
padZone.addEventListener('pointercancel', padUp);
padZone.addEventListener('lostpointercapture', padUp); // the browser took the touch away: no swing

// Some browsers (iOS system gestures, overlays at the screen edge) never deliver the release.
// Touch events still tell us what is really on the screen, so reconcile against them.
function reconcileTouches(e) {
  const live = [...(e.touches || [])];
  if (padId !== null && !live.some((t) => padZone.contains(t.target))) padRelease();
  if (stick.active !== null && !live.some((t) => zone.contains(t.target))) stickRelease();
}
document.addEventListener('touchend', reconcileTouches, { passive: true });
document.addEventListener('touchcancel', reconcileTouches, { passive: true });
function dropTouches() { padRelease(); if (stick.active !== null) stickRelease(); }
addEventListener('blur', dropTouches);
addEventListener('pagehide', dropTouches);
document.addEventListener('visibilitychange', () => { if (document.hidden) dropTouches(); });
// failsafe: a swing line left on screen for several seconds with no finger movement is stale
let lastPadMove = 0;
padZone.addEventListener('pointermove', () => { lastPadMove = performance.now(); });
padZone.addEventListener('pointerdown', () => { lastPadMove = performance.now(); });
setInterval(() => { if (padId !== null && performance.now() - lastPadMove > 10000) padRelease(); }, 1000);

function readInput(a) {
  const inp = a.input;
  if (touchMode && stick.active !== null) { inp.mx = stick.x; inp.mz = stick.y; inp.sprint = stick.sprint; }
  else {
    let x = 0, z = 0;
    if (keys.has('w') || keys.has('arrowup')) z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) z += 1;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    const l = Math.hypot(x, z) || 1;
    inp.mx = x / l; inp.mz = z / l; inp.sprint = keys.has('shift');
  }
  inp.px = ctl.px; inp.py = ctl.py; inp.open = Math.max(ctl.open, ctl.loft); inp.hold = ctl.hold; inp.power = ctl.power; inp.aimX = ctl.aimX; inp.cancel = ctl.cancel;
}

// ---------- loop ----------
const DT = 1 / 240;
let acc = 0, last = performance.now(), clock = 0, previewTick = 0, preview = null;
function frame(now) {
  // online play must track real time; offline we clamp long frames instead
  const dt = Math.min(game.mode === 'online' ? 0.25 : 0.05, (now - last) / 1000);
  last = now; clock += dt;
  readInput(game.human);
  if (game.mode === 'online' && net) net.applyRemote(game.opp);
  acc += dt;
  while (acc >= DT) { game.step(DT); acc -= DT; }
  ctl.cancel = false;
  // the open face of a forward-slide shot stays until that swing is done
  if (ctl.loft && !ctl.hold && !game.human.swing && !game.human.pending) ctl.loft = 0;
  if (game.mode === 'online' && net && ['serve', 'live', 'point'].includes(game.state)) net.sendPose(game.human, game.t);

  if (game.replay.active) {
    const rp = game.replay, rt = rp.rate(Math.floor(rp.clip.t)), f = rp.step(dt);
    if (f) {
      Object.assign(game.ball.p, f.ball.p); Object.assign(game.ball.v, f.ball.v); game.ball.spin = f.ball.spin;
      f.pl.forEach((a, i) => bodies[i].update(dt * rt, a));
      view.replayCam = replayCamera(game.ball, view.portrait, rp.clip.hitter);
    }
  } else {
    for (let i = 0; i < game.n; i++) bodies[i].update(dt, game.players[i]);
  }

  // aim line while it's your ball to hit: your serve, or a ball coming to you
  const me = game.human, R = game.ref.rally;
  const myBall = (game.state === 'serve' && game.setup?.server === 0) || (game.state === 'live' && R?.last === 1);
  // while you swipe: where a clean, on-time hit would land
  const serving = game.state === 'serve' && game.setup?.server === 0;
  if (myBall && ctl.hold && (me.aim || serving)) {
    if ((previewTick = (previewTick + 1) % 4) === 0) preview = serving ? game.servePreview() : me.previewLanding();
    const from = serving ? game.ball.p : { x: me.aim.x, z: me.paddle.p.z };
    if (preview) view.showShot(from.x, from.z, preview.x, preview.z, preview.net);
    else view.hideShot();
  } else { view.hideShot(); preview = null; }
  const pv = game.preview;
  view.preview.visible = !!(game.mode === 'cpu' && game.settings.assist && pv && game.state === 'live' && game.ref.rally.last === 1 && game.ref.rally.bounces === 0);
  if (pv) view.preview.position.set(pv.x, 0.011, pv.z);

  padDot.style.left = `${(clamp(ctl.px, -1, 1) + 1) * 50}%`;
  padDot.style.top = `${(1 - clamp(ctl.py, -1, 1)) * 50}%`;
  padDot.style.background = ctl.hold ? 'var(--ball)' : '';
  padBox.classList.toggle('hold', !!ctl.hold);
  if (ctl.hold && touchMode) {
    const len = Math.hypot(swipe.dx, swipe.dy), r = padBox.getBoundingClientRect();
    padLine.style.display = 'block';
    padLine.style.left = `${(swipe.ox ?? swipe.x0) - r.left}px`; padLine.style.top = `${(swipe.oy ?? swipe.y0) - r.top}px`;
    padLine.style.width = `${len}px`;
    padLine.style.transform = `rotate(${Math.atan2(swipe.dy, swipe.dx)}rad)`;
    // pulling: yellow, red at full power; aiming: teal
    padLine.style.background = swipe.cancel ? '#777' : swipe.mode === 'lift' ? 'var(--orange)' : swipe.aiming ? 'var(--you)' : ctl.power >= 1 ? 'var(--cpu)' : 'var(--ball)';
    padDot.style.left = `${swipe.x0 - r.left}px`; padDot.style.top = `${swipe.y0 - r.top}px`;
  } else padLine.style.display = 'none';
  const cz = $('cancelZone');
  cz.classList.toggle('on', ctl.hold);
  cz.classList.toggle('hot', ctl.hold && swipe.cancel);
  if (view.showcase) view.showcase.angle = Math.PI + Math.sin(clock * 0.7) * 0.9;
  padQ.style.left = ctl.px >= 0 ? '50%' : '0';
  padQ.style.top = ctl.py > 0 ? '0' : '50%';
  const w = ctl.hold && !swipe.cancel ? ctl.power : 0;
  $('wind').style.width = `${w * 100}%`;
  $('wind').style.background = w >= 1 ? 'var(--cpu)' : 'var(--ball)';
  $('stam').style.width = `${game.human.stamina * 100}%`;
  $('stam').style.background = game.human.stamina < 0.3 ? 'var(--cpu)' : 'var(--you)';
  const r = game.ref.rally;
  $('kit').classList.toggle('on', game.state === 'live' && Math.abs(game.human.pos.z) < COURT.NVZ);
  $('lib').classList.toggle('on', !game.drill && game.state === 'live' && r?.last === 1 && r.shots <= 2 && r.bounces === 0);

  if ((bannerTimer -= dt) <= 0) $('banner').classList.remove('on');
  if ((qTimer -= dt) <= 0) $('q').classList.remove('on');
  if ((shoutTimer -= dt) <= 0) $('shout').classList.remove('on');
  if ((toastTimer -= dt) <= 0) $('toast').classList.remove('on');
  if (game.state !== 'serve' && $('callSc').textContent) hud.call('', '', '');

  view.update(dt, clock, game);
  requestAnimationFrame(frame);
}
show('home');
requestAnimationFrame(frame);
window.__game = game; window.__view = view; window.__ctl = ctl;
