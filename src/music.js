// Background music, synthesised live (no audio files). One theme per setting.
// It's mixed well under the game's own sounds: the music bus sits at a low level
// and the paddle pops and crowd stay on top.
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

// Each theme: tempo, one chord per bar (root midi + chord tones as semitone offsets),
// and which layers play. `lead` is a melody per bar: [step 0-15, midi, length in steps].
export const THEMES = {
  // Night Stadium: a driving synth anthem
  stadium: {
    bpm: 112, swing: 0, level: 1,
    bars: [[57, [0, 3, 7]], [53, [0, 4, 7]], [48, [0, 4, 7]], [55, [0, 4, 7]]],
    lead: [[[0, 69, 6], [8, 72, 4], [12, 71, 4]], [[0, 69, 6], [8, 65, 4], [12, 67, 4]], [[0, 72, 6], [8, 76, 4], [12, 74, 4]], [[0, 71, 8], [8, 67, 4], [12, 62, 4]]],
    layers: ['pad', 'bass8', 'arp', 'kick4', 'hat', 'clap', 'lead'],
  },
  // Coliseum: slow, heavy, brass and war drums
  coliseum: {
    bpm: 80, swing: 0, level: 1.05,
    bars: [[50, [0, 3, 7]], [46, [0, 4, 7]], [53, [0, 4, 7]], [48, [0, 4, 7]]],
    lead: [[[0, 74, 8], [8, 77, 4], [12, 76, 4]], [[0, 74, 8], [8, 70, 8]], [[0, 77, 8], [8, 81, 4], [12, 79, 4]], [[0, 76, 6], [6, 74, 2], [8, 72, 8]]],
    layers: ['strings', 'brass', 'taiko', 'drone', 'lead'],
  },
  // Pyramid Summit: desert modes, drone and hand drums
  pyramid: {
    bpm: 94, swing: 0.08, level: 1,
    bars: [[50, [0, 4, 7]], [51, [0, 4, 7]], [50, [0, 4, 7]], [55, [0, 3, 7]]],
    lead: [[[0, 74, 4], [4, 75, 2], [6, 78, 4], [10, 77, 2], [12, 75, 4]], [[0, 75, 4], [4, 74, 2], [6, 72, 4], [10, 74, 6]], [[0, 74, 4], [4, 75, 2], [6, 78, 4], [10, 81, 2], [12, 79, 4]], [[0, 77, 4], [4, 75, 4], [8, 74, 8]]],
    layers: ['pad', 'drone', 'doumbek', 'pluck', 'lead'],
  },
  // Boxing Ring: heavy riff and a rock beat
  ring: {
    bpm: 124, swing: 0, level: 1,
    bars: [[52, [0, 7, 12]], [52, [0, 7, 12]], [48, [0, 7, 12]], [50, [0, 7, 12]]],
    lead: [[[0, 71, 4], [6, 74, 2], [8, 76, 4]], [[0, 71, 4], [6, 74, 2], [8, 79, 4]], [[0, 72, 4], [6, 76, 2], [8, 79, 4]], [[0, 74, 4], [6, 78, 2], [8, 81, 4]]],
    layers: ['crash', 'riff', 'kick', 'snare', 'hat', 'pad', 'lead'],
  },
};

export class Music {
  constructor(ctx, dest, noise) {
    this.ctx = ctx; this.noise = noise;
    this.bus = ctx.createGain(); this.bus.gain.value = 0;
    // soften the top and keep the loudest layers from spiking
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 3;
    // a little echo for space
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.32;
    const fb = ctx.createGain(); fb.gain.value = 0.3;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    this.in = ctx.createGain();
    this.in.connect(lp);
    this.in.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(lp);
    lp.connect(comp).connect(this.bus).connect(dest);
    this.level = 0.16; // music bus level, relative to the effects
    this.theme = null; this.timer = null; this.on = true;
  }

  play(name) {
    if (!THEMES[name]) return;
    if (this.name === name && this.timer) return;
    this.stop(1.2);
    this.name = name; this.theme = THEMES[name];
    this.step = 0;
    this.next = this.ctx.currentTime + 0.4;
    this.gen = (this.gen || 0) + 1;
    if (this.on) this.fade(this.level * this.theme.level, 2.5);
    this.timer = setInterval(() => this.schedule(), 100);
  }

  stop(fade = 1) {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.fade(0, fade);
  }

  setOn(on) {
    this.on = on;
    this.fade(on && this.theme ? this.level * this.theme.level : 0, 0.8);
  }

  fade(v, s) {
    const g = this.bus.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s);
  }

  schedule() {
    const th = this.theme; if (!th) return;
    const spb = 60 / th.bpm / 4; // seconds per 16th
    while (this.next < this.ctx.currentTime + 0.35) {
      const s = this.step % 16, bar = Math.floor(this.step / 16) % th.bars.length;
      const sw = (s % 2 ? th.swing * spb : 0);
      this.bar(th, s, bar, this.next + sw, spb);
      this.next += spb; this.step++;
    }
  }

  // ---------- instruments ----------
  note(t, midi, dur, type, vol, o = {}) {
    const c = this.ctx;
    const g = c.createGain();
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut ?? 2400; f.Q.value = o.q ?? 0.7;
    if (o.sweep) { f.frequency.setValueAtTime(o.cut ?? 1200, t); f.frequency.linearRampToValueAtTime(o.sweep, t + dur * 0.8); }
    const atk = o.atk ?? 0.01, rel = o.rel ?? 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol, t + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    f.connect(g).connect(this.in);
    for (const d of o.detune ?? [0]) {
      const os = c.createOscillator(); os.type = type;
      os.frequency.value = mtof(midi); os.detune.value = d;
      os.connect(f); os.start(t); os.stop(t + dur + rel + 0.05);
    }
  }
  hit(t, freq, end, dur, vol) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.in); o.start(t); o.stop(t + dur + 0.02);
  }
  noiseHit(t, freq, q, dur, vol, type = 'bandpass') {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.in); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  kick(t, v = 0.9) { this.hit(t, 130, 42, 0.22, v); this.noiseHit(t, 120, 1, 0.03, v * 0.3, 'lowpass'); }
  snare(t, v = 0.5) { this.noiseHit(t, 1900, 0.8, 0.14, v); this.hit(t, 220, 140, 0.08, v * 0.5); }
  hat(t, v = 0.15, open = false) { this.noiseHit(t, 8000, 0.7, open ? 0.14 : 0.035, v, 'highpass'); }
  clap(t, v = 0.35) { for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.012, 1300, 1.2, 0.07, v); }
  taiko(t, v = 1) { this.hit(t, 95, 38, 0.6, 0.9 * v); this.noiseHit(t, 180, 0.8, 0.12, 0.35 * v, 'lowpass'); }

  // ---------- one 16th-note step of a theme ----------
  bar(th, s, bar, t, spb) {
    const L = th.layers, [root, chord] = th.bars[bar];
    const has = (n) => L.includes(n);
    const beat = spb * 4, barLen = beat * 4;
    // sustained layers start at the top of the bar
    if (s === 0) {
      if (has('pad')) for (const iv of chord) this.note(t, root + 12 + iv, barLen * 0.98, 'sawtooth', 0.05, { cut: 900, atk: 0.8, rel: 0.6, detune: [-9, 8] });
      if (has('strings')) for (const iv of chord) this.note(t, root + 12 + iv, barLen * 0.98, 'sawtooth', 0.055, { cut: 700, sweep: 1500, atk: 1.0, rel: 0.7, detune: [-12, 0, 11] });
      if (has('brass')) for (const iv of [0, 7, 12]) this.note(t, root + iv, barLen * 0.9, 'sawtooth', 0.06, { cut: 500, sweep: 1700, atk: 0.35, rel: 0.5, detune: [-6, 6] });
      if (has('drone')) { this.note(t, th.bars[0][0] - 12, barLen * 1.02, 'sine', 0.13, { atk: 0.5, rel: 0.5 }); this.note(t, th.bars[0][0] - 5, barLen * 1.02, 'triangle', 0.05, { atk: 0.5, rel: 0.5, cut: 700 }); }
      if (has('crash')) this.noiseHit(t, 6500, 0.6, 1.3, 0.12, 'highpass');
    }
    if (has('bass8') && s % 2 === 0) this.note(t, root - 12 + (s % 8 === 6 ? 7 : 0), spb * 1.7, 'sawtooth', 0.12, { cut: 520, rel: 0.05 });
    if (has('riff') && (s % 4 === 0 || s === 6 || s === 14)) this.note(t, root - 12 + (s === 6 || s === 14 ? 3 : 0), spb * (s % 4 ? 1.2 : 2.6), 'square', 0.1, { cut: 650, q: 2, rel: 0.04 });
    if (has('arp')) { const iv = [0, 7, 12, 7, 3, 7, 12, 15][s % 8] ; if (s % 2 === 0 || s % 4 === 3) this.note(t, root + 12 + (chord[(s >> 1) % 3] ?? iv), spb * 1.4, 'sawtooth', 0.035, { cut: 1500 + (bar % 2) * 600, rel: 0.05 }); }
    if (has('pluck') && [0, 3, 6, 8, 11, 14].includes(s)) this.note(t, root + 12 + chord[(s >> 1) % 3] + (s >= 8 ? 12 : 0), spb * 2, 'triangle', 0.09, { cut: 2600, atk: 0.003, rel: 0.25 });
    if (has('kick4') && s % 4 === 0) this.kick(t, 0.8);
    if (has('kick') && (s === 0 || s === 6 || s === 8 || s === 10)) this.kick(t, 0.85);
    if (has('snare') && (s === 4 || s === 12)) this.snare(t, 0.55);
    if (has('clap') && (s === 4 || s === 12)) this.clap(t, 0.3);
    if (has('hat') && s % 2 === 0) this.hat(t, s % 4 === 2 ? 0.16 : 0.08, s === 14);
    if (has('taiko')) {
      if (s === 0 || s === 10) this.taiko(t, 1);
      if (s === 8) this.taiko(t, 0.7);
      if (bar % 4 === 3 && s >= 12) this.taiko(t, 0.5 + (s - 12) * 0.12);
    }
    if (has('doumbek')) {
      if (s === 0 || s === 6 || s === 10) this.hit(t, 210, 120, 0.12, 0.5); // dum
      else if (s === 4 || s === 12 || s === 14) this.noiseHit(t, 2600, 1.4, 0.05, 0.28); // tek
      else if (s === 3 || s === 11) this.noiseHit(t, 2200, 1.2, 0.03, 0.14);
    }
    if (has('lead')) {
      for (const [st, m, len] of th.lead[bar]) {
        if (st !== s) continue;
        const dur = len * spb;
        if (this.name === 'coliseum') this.note(t, m, dur, 'sawtooth', 0.07, { cut: 800, sweep: 2300, atk: 0.12, rel: 0.4, detune: [-8, 8] });
        else if (this.name === 'pyramid') this.note(t, m, dur, 'triangle', 0.1, { cut: 2400, atk: 0.02, rel: 0.3, detune: [-4, 4] });
        else if (this.name === 'ring') this.note(t, m, dur, 'sawtooth', 0.06, { cut: 1800, q: 3, rel: 0.1, detune: [-7, 7] });
        else this.note(t, m, dur, 'square', 0.05, { cut: 2200, atk: 0.01, rel: 0.2, detune: [-6, 6] });
      }
    }
  }
}
