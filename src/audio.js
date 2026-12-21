// Synthesised sound: the paddle "pop", bounces, net, a crowd that reacts, and the music.
import { Music } from './music.js';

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
    // two seconds of pink-ish noise (smooth, not the harsh buzz of mixed white and brown)
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    // loop it without a click: fade the ends into each other
    const fadeN = 2048;
    for (let i = 0; i < fadeN; i++) { const k = i / fadeN; d[i] = d[i] * k + d[len - fadeN + i] * (1 - k); }
    // crowd bed
    const src = c.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
    this.crowd = c.createGain(); this.crowd.gain.value = 0.02;
    src.connect(f).connect(this.crowd).connect(this.master);
    src.start();
    this.music = new Music(c, this.master, this.noise);
    this.music.setOn(this.musicOn !== false);
    if (this.theme) this.music.play(this.theme);
  }

  /** Which setting's soundtrack plays. Starts once the audio is unlocked by the first tap. */
  setTheme(name) { this.theme = name; this.music?.play(name); }
  setMusic(on) { this.musicOn = on; this.music?.setOn(on); }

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
    const now = this.ctx?.currentTime ?? 0;
    if (now - (this.lastBounce || 0) < 0.07) return; // a ball settling doesn't machine-gun
    this.lastBounce = now;
    this.burst(420, 2, 0.06, 0.15 + power * 0.35);
    this.tone(260, 0.05, 0.12 + power * 0.1, 'sine', 0.7);
  }
  net() {
    const now = this.ctx?.currentTime ?? 0;
    if (now - (this.lastNet || 0) < 0.15) return;
    this.lastNet = now;
    this.burst(180, 1, 0.18, 0.4);
  }
  whiff() { this.burst(900, 0.7, 0.15, 0.12, 'highpass'); }

  cheer(level = 1) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    // a new cheer replaces the last one instead of stacking on top of it
    if (this.cheerGain) { this.cheerGain.gain.cancelScheduledValues(t); this.cheerGain.gain.setTargetAtTime(0.0001, t, 0.12); }
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.45;
    const g = c.createGain();
    const peak = 0.12 + 0.2 * Math.min(level, 1.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.3);
    g.gain.setTargetAtTime(0.0001, t + 0.5 + level * 0.4, 0.5);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + 3.5 + level);
    this.cheerGain = g;
  }
  groan() {
    const t = this.ctx?.currentTime ?? 0;
    if (this.cheerGain) this.cheerGain.gain.setTargetAtTime(0.0001, t, 0.1);
    this.tone(196, 0.7, 0.05, 'triangle', 0.7);
    this.burst(420, 0.5, 0.8, 0.1);
  }

  setTension(x) {
    if (this.crowd) this.crowd.gain.setTargetAtTime(0.015 + Math.min(x, 1) * 0.06, this.ctx.currentTime, 0.4);
  }
}
