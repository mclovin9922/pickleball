// Synthesised sound: the paddle "pop", bounces, net, and a crowd that reacts.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brown-ish
      d[i] = i % 2 ? w : last * 3.5;
    }
    // crowd bed
    const src = c.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
    this.crowd = c.createGain(); this.crowd.gain.value = 0.02;
    src.connect(f).connect(this.crowd).connect(this.master);
    src.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.8;
  }

  burst(freq, q, dur, gain, type = 'bandpass') {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  tone(freq, dur, gain, type = 'sine', slide = 0.6) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  paddle(power = 0.5) {
    this.burst(1900 + power * 600, 3, 0.05 + power * 0.03, 0.5 + power * 0.6);
    this.tone(1100 + power * 300, 0.06, 0.25 + power * 0.25, 'triangle', 0.5);
  }
  bounce(power = 0.5) {
    this.burst(420, 2, 0.06, 0.15 + power * 0.35);
    this.tone(260, 0.05, 0.12 + power * 0.1, 'sine', 0.7);
  }
  net() { this.burst(180, 1, 0.18, 0.5); }
  whiff() { this.burst(900, 0.7, 0.15, 0.12, 'highpass'); }

  cheer(level = 1) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.5;
    const g = c.createGain();
    const peak = 0.15 + 0.35 * Math.min(level, 1.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 + level);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + 1.6 + level);
  }
  groan() {
    this.tone(220, 0.8, 0.08, 'sawtooth', 0.6);
    this.burst(500, 0.6, 0.9, 0.18);
  }

  setTension(x) {
    if (this.crowd) this.crowd.gain.setTargetAtTime(0.015 + Math.min(x, 1) * 0.06, this.ctx.currentTime, 0.4);
  }
}
