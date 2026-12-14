// Synthesized sound: no audio files. Cast whoosh, splash, bite plip, reel clicks,
// catch jingle, coin chime, plus a soft looping wash of waves under everything.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.ambientStarted) { this.ambientStarted = true; this.waves(); }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, filterFreq, vol = 0.2, type = 'lowpass', delay = 0, sweepTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  waves() {
    // Slow LFO-swollen filtered noise: the lake breathing.
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }

  cast() { this.noise(0.45, 900, 0.12, 'bandpass', 0, 2600); }
  splash(big = false) { this.noise(big ? 0.5 : 0.3, big ? 700 : 1100, big ? 0.3 : 0.16, 'lowpass'); this.tone(320, 0.18, 'sine', 0.06, 140); }
  nibble() { this.tone(880, 0.07, 'sine', 0.08, 660); }
  bite() { this.tone(1320, 0.12, 'triangle', 0.22, 1760); this.tone(1760, 0.16, 'triangle', 0.18, null, 0.09); }
  hook() { this.noise(0.2, 1600, 0.2, 'bandpass', 0, 500); this.splash(true); }
  reelClick() { this.tone(2100 + Math.random() * 600, 0.03, 'square', 0.035); }
  strain() { this.tone(90, 0.25, 'sawtooth', 0.05, 70); }
  snap() { this.noise(0.12, 3200, 0.3, 'highpass'); this.tone(1400, 0.3, 'sine', 0.12, 300); }
  escape() { this.splash(true); this.tone(520, 0.4, 'sine', 0.1, 240); }
  caught(rarity) {
    const base = [523, 587, 659, 784, 1047][rarity - 1] || 523;
    [0, 4, 7, 12].forEach((semi, i) => this.tone(base * Math.pow(2, semi / 12), 0.35, 'triangle', 0.16, null, i * 0.09));
    if (rarity >= 4) [16, 19, 24].forEach((semi, i) => this.tone(base * Math.pow(2, semi / 12), 0.5, 'sine', 0.14, null, 0.36 + i * 0.1));
  }
  coin() { this.tone(1568, 0.09, 'square', 0.06); this.tone(2093, 0.22, 'square', 0.06, null, 0.07); }
  buy() { this.coin(); this.tone(2637, 0.3, 'triangle', 0.1, null, 0.14); }
  denied() { this.tone(196, 0.2, 'square', 0.08, 147); }
  ui() { this.tone(990, 0.05, 'sine', 0.05); }
  bird() { const f = 2400 + Math.random() * 1200; this.tone(f, 0.09, 'sine', 0.03, f * 1.3); this.tone(f * 1.1, 0.08, 'sine', 0.025, f * 0.9, 0.12); }
  frog() { this.tone(180, 0.14, 'square', 0.04, 120); this.tone(160, 0.12, 'square', 0.035, 110, 0.18); }
}
