// Prison: the yard you walk around in place of the street, and the screens behind each door.
import * as L from '../engine/life.js';
import * as P from '../engine/prison.js';
import * as Lw from '../engine/law.js';
import { avatar, portrait } from './avatar.js';
import { who } from './trade.js';
import { act, meter } from './you.js';
import { seasonOf, ageOf } from '../engine/saga.js';

const { usd } = L, pc = (x) => Math.round(x * 100) + '%', esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const UNIFORM = { title: 'Inmate', top: '#b5642f', hat: null };
export const JPLACE = { cell: 150, jwork: 430, canteen: 700, jyard: 990, visit: 1270, gate: 1520 }, JWIDTH = 1660;
export const JNAME = { cell: 'Your cell', jwork: 'Workshops', canteen: 'Canteen', jyard: 'The yard', visit: 'Visiting room', gate: 'The gate' };
const SEASON = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const when = (j) => `Year ${Math.floor((j.turn - 1) / 4) + 1}`, season = (j, s) => (s?.saga ? `${seasonOf(s).name}, age ${ageOf(s)}` : SEASON[(j.turn - 1) % 4]);
const left = (s) => (s.jail.life ? 'Life' : `${P.span(P.seasonsLeft(s))} left`);

// ---- the yard
const H = 420, FEET = 384, G = 354, rect = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`, path = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`, many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const text = (x, y, size, fill, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="${size}" fill="${fill}" letter-spacing="1.500">${t}</text>`;
const bars = (x, y, w, h, n) => rect(x, y, w, h, '#0b1012') + many(n, (i) => rect(x + (i + .5) * w / n - 1.5, y, 3, h, '#7d888a')) + rect(x, y + h * .48, w, 3, '#7d888a');
const coil = (x, w, y) => many(Math.floor(w / 15), (i) => `<circle cx="${x + 8 + i * 15}" cy="${y}" r="9" fill="none" stroke="#9aa5a6" stroke-width="1.500"/>`);
const tower = (x, lit) => rect(x - 14, G - 250, 28, 250, '#353d40') + rect(x + 4, G - 250, 10, 250, '#0003') + rect(x - 34, G - 306, 68, 58, '#2a3134') + rect(x - 28, G - 298, 56, 28, lit ? '#f0c27a' : '#54686f') + path(`M${x - 42} ${G - 304}L${x} ${G - 330} ${x + 42} ${G - 304}z`, '#1d2326') + (lit ? path(`M${x} ${G - 288}L${x - 190} ${G + 40}H${x - 50}Z`, '#ffe3ae', 'opacity=".13"') : '');
const sign = (x, t, w = 120) => rect(x - w / 2, G - 150, w, 25, '#20292b') + text(x, G - 132, 18, '#d8d2c0', t);
export function yard(s, W, light) {
  const j = s.jail, dark = light === 'night', [a, b] = { day: ['#66777c', '#b9b3a2'], dusk: ['#24343d', '#b0694a'], night: ['#060b0f', '#28313a'] }[light], glow = light === 'day' ? '#4a5b61' : '#d9a35c';
  const go = (id, art, off) => `<a data-act="go" data-v="${id}" role="button" tabindex="0" aria-label="${JNAME[id]}"><g class="hot" ${off ? 'opacity=".8"' : ''}>${art}</g></a>`;
  const cell = rect(24, G - 266, 262, 266, '#59625f') + many(3, (r) => rect(24, G - 266 + r * 88, 262, 6, '#3a4341') + many(4, (i) => (r === 2 && i > 0 && i < 3 ? '' : bars(38 + i * 62, G - 248 + r * 88, 46, 62, 5)))) + rect(100, G - 82, 100, 82, '#3a4341') + bars(112, G - 76, 76, 76, 8) + rect(24, G - 96, 262, 7, '#2b3230') + text(155, G - 272, 17, '#d8d2c0', 'BLOCK C');
  const work = rect(316, G - 188, 228, 188, '#6a5a4b') + many(4, (i) => path(`M${316 + i * 57} ${G - 188}v-30l57 30z`, '#4d4137')) + many(3, (i) => rect(332 + i * 70, G - 116, 54, 50, '#1a2124') + rect(335 + i * 70, G - 113, 48, 44, glow) + many(3, (k) => rect(345 + i * 70 + k * 13, G - 116, 3, 50, '#20292b'))) + rect(402, G - 60, 56, 60, '#20292b') + sign(430, 'WORKSHOPS');
  const eat = rect(574, G - 160, 252, 160, '#7a766a') + rect(566, G - 168, 268, 10, '#4b4a43') + rect(590, G - 112, 74, 60, glow) + rect(736, G - 112, 74, 60, glow) + many(2, (i) => many(4, (k) => rect(600 + i * 146 + k * 18, G - 112, 3, 60, '#2b3230'))) + rect(672, G - 98, 56, 98, '#2b3230') + rect(678, G - 92, 44, 92, glow) + sign(700, 'CANTEEN');
  const pen = rect(860, G - 118, 262, 118, '#0000') + many(23, (i) => path(`M${860 + i * 12} ${G - 118}l12 118M${872 + i * 12} ${G - 118}l-12 118`, 'none', 'stroke="#aab3b2" stroke-opacity=".38" stroke-width="1"')) + many(5, (i) => rect(858 + i * 65, G - 126, 5, 126, '#8b9596')) + coil(860, 264, G - 126) + rect(884, G - 30, 74, 6, '#20292b') + rect(890, G - 24, 5, 24, '#20292b') + rect(948, G - 24, 5, 24, '#20292b') + rect(872, G - 62, 98, 5, '#aab3b2') + `<circle cx="876" cy="${G - 60}" r="14" fill="#1a2124"/><circle cx="966" cy="${G - 60}" r="14" fill="#1a2124"/>` + many(3, (i) => `<g transform="translate(${1010 + i * 34} ${G + 2}) scale(.6)">${avatar(who(i * 3 + 5), { mood: 20, job: UNIFORM })}</g>`) + rect(1090, G - 170, 5, 170, '#8b9596') + rect(1064, G - 186, 52, 34, '#c9c3b4') + `<ellipse cx="1090" cy="${G - 148}" rx="14" ry="4" fill="none" stroke="#c4502e" stroke-width="3"/>`;
  const vis = rect(1160, G - 146, 220, 146, '#8a8474') + rect(1152, G - 154, 236, 10, '#5a564b') + many(2, (i) => rect(1176 + i * 132, G - 106, 56, 54, glow)) + rect(1244, G - 98, 52, 98, '#2b3230') + rect(1250, G - 92, 40, 52, glow) + sign(1270, 'VISITORS');
  const gate = rect(1400, G - 214, 280, 214, '#4b5553') + rect(1400, G - 220, 280, 8, '#2f3735') + coil(1400, 280, G - 226) + rect(1462, G - 158, 116, 158, '#1a2124') + bars(1468, G - 152, 104, 152, 9) + text(1520, G - 178, 20, '#d8d2c0', 'BLACKMERE STATE');
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".86" stop-color="${b}"/></linearGradient></defs>${rect(0, 0, W, H, 'url(#sky)')}
    ${rect(0, G - 172, W, 172, dark ? '#1b2224' : '#475250')}${many(Math.ceil(W / 88), (i) => rect(i * 88, G - 172, 2, 172, '#0003'))}${coil(0, W, G - 180)}${tower(566, light !== 'day')}${tower(1140, light !== 'day')}${rect(0, G, W, 70, '#3f423e')}${rect(0, G, W, 38, '#7c786b')}${many(Math.ceil(W / 96), (i) => path(`M${i * 96} ${G}l-14 38`, 'none', 'stroke="#000" stroke-opacity=".16"'))}
    ${go('cell', cell)}${go('jwork', work)}${go('canteen', eat)}${go('jyard', pen)}${go('visit', vis)}${go('gate', gate)}${light === 'day' ? '' : rect(0, 0, W, H, '#070d16', `opacity="${dark ? .34 : .14}" style="mix-blend-mode:multiply" pointer-events="none"`)}
    ${j.leader ? `<g pointer-events="none">${text(155, G - 294, 15, '#e2a24f', 'YOURS')}</g>` : ''}`;
}

/** The landing, for the riot. */
export const landing = () => `<svg class="landing" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${rect(-300, 0, 920, 200, '#262d2e')}${many(2, (r) => many(9, (i) => bars(-120 + i * 64, 14 + r * 92, 44, 66, 5)) + rect(-300, 84 + r * 92, 920, 5, '#59625f') + many(40, (i) => rect(-300 + i * 23, 66 + r * 92, 2, 20, '#59625f')) + rect(-300, 64 + r * 92, 920, 3, '#7d888a'))}${path('M110 200L140 110H180L210 200Z', '#3a4341')}${many(6, (i) => rect(136 - i * 5, 112 + i * 15, 48 + i * 10, 3, '#7d888a'))}${rect(-300, 0, 920, 200, '#a8302a', 'opacity=".16"')}</svg>`;

// ---- around it
export function jailThought(s) {
  const j = s.jail;
  if (j.hole) return 'Dark. I counted the bricks again.'; if (P.riotReady(s)) return 'Everything is in place. Say when.'; if (j.leader) return 'They stand up when I walk in.'; if (P.canLead(s)) return `${P.BOSS[0]} keeps looking at me. Good.`;
  if (j.watch > 60) return 'That guard has walked past four times.'; if (j.turn === 1) return 'Do not look scared.'; if (j.rat) return 'They know I talked.';
  return j.life ? ['They are not going to let me out. So I will have to.', 'Everyone here is afraid of someone.', 'Build a name. Then use it.'][j.turn % 3] : ['Do the time. Do not let it do you.', 'Another season down.', 'Keep my head down, or make a name?'][j.turn % 3];
}
export const jailHud = (s) => ({ under: s.jail.leader ? 'Runs Blackmere' : s.jail.life ? 'Serving life' : 'Inmate', day: `<b>${when(s.jail)}</b><span>${season(s.jail, s)}${s.saga ? '' : ', Blackmere'}</span><button data-act="go" data-v="visit">${left(s)}</button>` });
export const jailGoal = (s) => { const j = s.jail, bar = j.life || j.infamy > 40; return `<div class="goal"><span>${bar ? 'Infamy' : 'Time served'} <b>${bar ? Math.floor(j.infamy) : pc(1 - j.left / j.total)}</b></span><i><u style="width:${bar ? j.infamy : (1 - j.left / j.total) * 100}%"></u></i><span><b>${bar ? (j.leader ? 'The riot' : 'Take over') : 'Released'}</b>${bar ? ', 100' : `, ${P.span(P.seasonsLeft(s))}`}</span></div>`; };
export const jailPrimary = (s) => { const j = s.jail; return j.hole ? act('lightsout', '', `Sit it out, ${j.hole} season${j.hole > 1 ? 's' : ''} in the hole`, false, 'main') : `${act('quietyear', '', 'A quiet year', false, 'pale')}${act('lightsout', '', j.acts ? `Lights out, ${j.acts} thing${j.acts > 1 ? 's' : ''} undone` : 'Lights out', false, 'main')}`; };
export const jailDock = (s) => { const j = s.jail, f = P.foeOf(s), free = j.acts > 0 && !j.hole; return [['jwork', 'Work', `${Math.round(j.good)} behaviour`, free && !j.life], ['canteen', 'Hustle', `${Math.floor(j.infamy)} infamy`, free && j.life], ['jyard', 'The yard', f ? f[0] : 'All beaten', free && P.canLead(s)], ['cell', 'Your cell', j.watch ? `${Math.round(j.watch)}% watched` : 'Nobody looking', j.watch > 55], ['visit', 'Visiting', s.partner ? s.partner.name : 'Lawyer', false], ['gate', 'The gate', j.leader ? 'Plan the riot' : 'Shut', P.riotReady(s)]]; };

const head = (s) => { const j = s.jail; return `<div class="bars3">${[['Infamy', j.infamy, 0], ['Behaviour', j.good, 0], ['Watched', j.watch, j.watch > 55]].map(([n, v, low]) => `<div><b>${n}<em>${Math.floor(v)}</em></b>${meter(v, low)}</div>`).join('')}</div>`; };
const spare = (s) => (s.jail.hole ? 'You are in the hole.' : s.jail.acts ? `${s.jail.acts} of ${P.ACTS} things left this season.` : 'Nothing more this season. Lights out.');
const busy = (s) => s.jail.hole || s.jail.acts < 1;
const pickTiles = (all, k, key, sub, ok) => `<div class="tiles">${Object.entries(all).map(([id, x]) => `<button data-act="pick" data-v="${key}:${id}" aria-pressed="${id === k}" class="${ok(x) ? '' : 'shut'}"><b>${x.name}</b><span>${sub(x, id)}</span></button>`).join('')}</div>`;
export const JP = {
  jwork(s, sel) {
    const k = P.WORK[sel.jwork] ? sel.jwork : 'laundry', x = P.WORK[k], ok = s.jail.good >= x.good;
    return ['Workshops', `${head(s)}${pickTiles(P.WORK, k, 'jwork', (q) => (s.jail.good >= q.good ? usd(q.pay) : `Behaviour ${q.good}`), (q) => s.jail.good >= q.good)}
      <div class="detail"><h3>${x.name}</h3><p>${x.line}</p><p>Up to <b>${usd(x.pay)}</b> clean a season. It improves your behaviour, which opens better work${s.jail.life ? '.' : ' and takes time off your sentence.'}</p>${ok ? '' : `<p class="lock"><b>Needs ${x.good} behaviour.</b></p>`}<p class="soft">${spare(s)}</p></div>`, act('jwork', k, 'Work the season', !ok || busy(s), 'main')];
  },
  canteen(s, sel) {
    const j = s.jail, k = P.HUSTLE[sel.hustle] ? sel.hustle : 'cigs', x = P.HUSTLE[k], ok = j.infamy >= x.fame, on = P.running(s);
    return ['Canteen', `${head(s)}${pickTiles(P.HUSTLE, k, 'hustle', (q, id) => (j.infamy >= q.fame ? usd(P.hustlePay(s, id)) : `Infamy ${q.fame}`), (q) => j.infamy >= q.fame)}
      <div class="detail"><h3>${x.name}</h3><p>${x.line}</p><p>Up to <b>${usd(P.hustlePay(s, k))}</b> dirty and ${x.gain} infamy. Sloppy work gets you watched.${k === 'shiv' ? ` You have ${j.shivs}.` : ''}</p>${ok ? '' : `<p class="lock"><b>Needs ${x.fame} infamy.</b></p>`}<p class="soft">${on.length ? `Your people run ${on.map((q) => P.HUSTLE[q].name.toLowerCase()).join(', ')} without you, for half.` : 'Each ally runs one hustle for you, for half the money.'} ${spare(s)}</p></div>`, act('jhustle', k, 'Do business', !ok || busy(s), 'main')];
  },
  jyard(s) {
    const j = s.jail, f = P.foeOf(s), boss = P.canLead(s), t = boss ? P.BOSS : f, i = boss ? 9 : j.foe;
    return ['The yard', `${head(s)}<div class="ladder2">${[...P.FOES, P.BOSS].map(([n, str], q) => `<span class="${q < j.foe || j.leader ? 'got' : q === (boss ? 5 : j.foe) ? 'now' : ''}">${n}<small>${str}</small></span>`).join('')}</div>
      <div class="split gym"><div class="pic">${t && !j.leader ? portrait(who(i * 5 + 3), { mood: 8, job: UNIFORM }) : portrait(s.who, { mood: 80, job: UNIFORM })}</div><div class="say"><h3>${j.leader ? 'Nobody left to fight' : t ? t[0] : 'They all know you now'}</h3><p>${j.leader ? 'The block is yours. Hustles pay double.' : boss ? `The leader. Beat them and Blackmere is yours. They rate <b>${t[1]}</b>, you rate <b>${P.strength(s)}</b>.` : t ? `They rate <b>${t[1]}</b>, you rate <b>${P.strength(s)}</b>. A win brings 9 infamy. A loss puts you in the infirmary for a season.` : `Reach 100 infamy and ${P.BOSS[0]} has to answer you.`}</p><p>${j.allies} ${j.allies === 1 ? 'ally' : 'allies'}. Each adds 4 to your rating.</p><p class="soft">${spare(s)}</p></div></div>`,
    `${j.leader ? '' : act(boss ? 'jboss' : 'jbrawl', '', boss ? 'Take the block' : 'Call them out', busy(s) || !t, 'red')}${act('jlift', '', 'Lift', busy(s))}${act('jally', '', `Win someone over, ${pc(P.allyOdds(s))}`, busy(s) || j.allies >= 8, 'pale')}`];
  },
  cell(s) {
    const j = s.jail, c = P.bribeCost(s);
    return ['Your cell', `${head(s)}<div class="detail"><h3>${j.life ? 'Life' : 'Sentence'} for ${esc(j.crime.toLowerCase())}</h3><p>${j.life ? 'No date, no parole. The only way out is through the gate, and the gate opens for a riot.' : `<b>${P.span(P.seasonsLeft(s))}</b> to go at this rate. Good behaviour takes time off every season.`}</p><p>The guards search your cell about <b>${pc(j.watch / (j.leader ? 500 : 250))}</b> of the time. A search means the hole${j.life ? '' : ' and six more months'}.</p><p class="soft">You have made ${usd(Math.round(j.earned))} in here. ${spare(s)}</p></div>${j.life ? `<p class="soft">${s.kid ? `Or grow old in here, and let ${esc(s.kid.name)} carry on.` : 'Or grow old in here. That ends this life.'}</p>` : ''}`,
    `${act('jbehave', '', 'Keep your head down', busy(s), 'main')}${act('jbribe', '', `Pay a guard, ${usd(c)}`, !j.watch, 'pale')}${j.life ? act('growold', '', 'Grow old', false, 'pale') : ''}`];
  },
  visit(s) {
    const j = s.jail, p = s.partner, wait = 6 - (j.turn - j.appealed), n = Object.keys(s.rackets).length;
    return ['Visiting room', `<div class="split men"><div class="pic">${p ? portrait(p.look, { mood: 30 + p.bond / 2 }) : portrait(who(8), { mood: 50, suit: true })}</div><div class="say"><h3>${p ? esc(p.name) : 'Your lawyer'}</h3>${p ? `<p>${p.bond < 35 ? 'Barely comes any more.' : 'Still comes.'} Bond ${Math.round(p.bond)} of 100, and it fades every season.</p>` : '<p>“How are they treating you?” It is billed by the quarter hour.</p>'}<p class="soft">${spare(s)}</p></div></div>
      <div class="detail"><h3>Outside</h3><p>Whoever minds your companies, rentals and stocks keeps half of what they make.${n ? ` Your lieutenants hold ${n} racket${n > 1 ? 's' : ''} and send half.` : ''} A season in here is a week out there.</p>${j.life ? '' : `<p>An appeal takes almost a third off about ${pc(.25 + j.good / 400)} of the time.</p>`}</div>`,
    `${p ? act('jvisit', '', `See ${esc(p.name)}`, busy(s), 'main') : ''}${j.life ? '' : act('jappeal', '', wait > 0 ? `Appeal in ${wait}` : `Appeal, ${usd(P.LINES.appeal)}`, wait > 0 || s.clean < P.LINES.appeal, 'pale')}`];
  },
  gate(s) {
    const j = s.jail, R = P.PLAN, row = (ok, n, t) => `<div class="${ok ? 'ok' : ''}"><b>${ok ? '✓' : '○'} ${n}</b><span>${t}</span></div>`;
    return ['The gate', `${head(s)}<div class="detail"><h3>${j.leader ? 'The riot' : 'Shut'}</h3><p>${j.leader ? 'One night, every cell at once. Take the landing, crack the control room, and drive.' : `Four locks, one road. Nobody walks out alone. Fill your infamy, take the block from ${P.BOSS[0]}, and the whole place moves when you say so.`}</p></div>
      <div class="rows checks">${row(j.infamy >= 100 || j.leader, 'Infamy', `${Math.floor(j.infamy)} of 100`)}${row(j.leader, 'Leader', j.leader ? 'The block is yours' : `Beat ${P.BOSS[0]}`)}${row(j.shivs >= R.shivs, 'Shivs', `${j.shivs} of ${R.shivs}`)}${row(j.allies >= R.allies, 'Allies', `${j.allies} of ${R.allies}`)}${row(j.keys, 'Keys', j.keys ? 'Pressed into soap' : usd(R.keys))}</div><p class="soft">If it fails, you lose the shivs and the keys and go to the hole${j.life ? '' : ', with five more years'}.</p>`,
    `${j.leader && !j.keys ? act('jkeys', '', `Buy the keys, ${usd(R.keys)}`, false, 'pale') : ''}${act('jriot', '', 'Start the riot', !P.riotReady(s) || busy(s), 'red')}`];
  },
};
/** The choices a judge puts to you: [answer, label, class, disabled]. */
export function pleas(s) {
  const c = s.charge, y = (n) => (n < 1 ? `${Math.round(n * 12)} months` : `${+n.toFixed(1)} year${n === 1 ? '' : 's'}`);
  const law = Object.entries(Lw.COUNSEL).map(([k, [n]]) => { const cost = Lw.lawyerCost(s, k); return [`fight:${k}`, `Fight it: ${n.toLowerCase()}${cost ? `, ${usd(cost)}` : ''}<small>${pc(Lw.walkOdds(s, k))} to walk free, or ${c.life ? 'life' : y(Lw.term(s, 'fight', k))}</small>`, k === 'best' ? 'gold' : '', cost > s.clean]; });
  return c.life ? law : [...law, ['plead', `Plead guilty<small>${y(Lw.term(s, 'plead'))}, for certain</small>`, 'pale'], ['talk', `Give them names<small>${y(Lw.term(s, 'talk'))}, but inside they will know. Your lieutenants leave.</small>`, 'pale']];
}
