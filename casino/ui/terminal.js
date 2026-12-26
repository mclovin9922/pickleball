// The cheat terminal: green on black, a button for everything, and a line that says what it did.
import * as A from '../engine/admin.js';
import { usd } from '../engine/life.js';

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function terminal(s, modal, root, save) {
  const out = ['ACCESS GRANTED', 'NOTHING HERE COUNTS. ENJOY IT.'], groups = [...new Set(Object.values(A.CHEATS).map((x) => x[0]))]; let tab = groups[0], ask = false, typed = '';
  return new Promise((done) => {
    const show = () => {
      const keys = ask ? A.roads(s).map(([k, n]) => `<button data-t="road" data-v="${k}">${n}</button>`).join('') + '<button data-t="nope" data-v="">Never mind</button>'
        : Object.entries(A.CHEATS).filter(([, x]) => x[0] === tab).map(([id, x]) => `<button data-t="run" data-v="${id}" ${x[3] ? `aria-pressed="${!!A.isOn(s, id)}"` : ''}>${x[1]}${x[3] ? `<small>${A.isOn(s, id) ? 'ON' : 'OFF'}</small>` : ''}</button>`).join('') + (tab === 'Story' && A.canJump(s) ? `<button data-t="ask" data-v="">${s.bunk ? 'Dig one layer, free' : `Skip to chapter ${s.saga.ch + 1}`}</button>` : '');
      modal.innerHTML = `<div class="sheet term" role="dialog" aria-modal="true" aria-label="Cheat terminal"><header><b>TERMINAL</b><span>DAY ${s.day}${s.saga ? `, ${s.bunk ? 'LAYER' : 'CH'} ${s.saga.ch}` : ''} / ${usd(Math.floor(s.clean))}</span><button data-t="end" data-v="">Exit</button></header><pre aria-live="polite">${out.slice(-5).map((x) => `&gt; ${esc(x)}`).join('\n')}<i>_</i></pre><nav>${groups.map((g) => `<button data-t="tab" data-v="${g}" aria-pressed="${g === tab}">${g}</button>`).join('')}</nav><div class="keys">${keys}</div>${tab === 'Money' && !ask ? `<form><label>Set clean cash to <input inputmode="numeric" maxlength="16" value="${esc(typed)}"></label><button>Set</button></form>` : ''}</div>`;
    };
    root.inert = true; show(); modal.querySelector('nav button')?.focus({ preventScroll: true });
    modal.oninput = (e) => { typed = e.target.value; };
    modal.onsubmit = (e) => { e.preventDefault(); out.push(A.setCash(s, typed.trim() ? Number(typed.replace(/[$,\s]/g, '')) : NaN)); typed = ''; save(); show(); };
    modal.onclick = (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return; const { t, v } = b.dataset;
      if (t === 'end') { modal.innerHTML = ''; modal.onclick = modal.oninput = modal.onsubmit = null; root.inert = false; return done(); }
      try { if (t === 'tab') { tab = v; ask = false; } else if (t === 'ask') { ask = true; out.push(s.saga.ch === 1 ? 'WHICH PATH?' : 'WHICH SPECIALTY?'); } else if (t === 'nope') ask = false; else if (t === 'road') { ask = false; out.push(A.nextChapter(s, v)); } else out.push(A.run(s, v)); save(); } catch (er) { console.error(er); out.push(`ERROR: ${er.message}`); } show();
    };
  });
}
