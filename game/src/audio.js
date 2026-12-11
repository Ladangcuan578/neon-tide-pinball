// Neon Tide Pinball — audio.js
// All sound is synthesised with WebAudio: oscillators and filtered noise,
// no audio files. The music is a slow, deep-sea bass loop; every table
// event has its own short blip. Audio only starts after the player's
// first key or click, because browsers block sound before a gesture.

const AudioEngine = {
  ctx: null,
  master: null,
  musicTimer: null,
  musicStep: 0,
  started: false,

  // Create the context on the first gesture. Safe to call repeatedly.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = G.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  },

  setMuted(muted) {
    G.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  },

  // One oscillator note with a quick decay envelope.
  tone(freq, duration, type, volume, slideTo) {
    if (!this.ctx || G.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      gain.gain.setValueAtTime(volume || 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {
      // Sound is garnish; a failure here must never break the game.
    }
  },

  // A short burst of filtered noise, for thuds and splashes.
  noise(duration, volume, filterFreq) {
    if (!this.ctx || G.muted) return;
    try {
      const now = this.ctx.currentTime;
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume || 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(now);
    } catch (e) {
      // Ignore audio failures.
    }
  },

  // ---- game sounds --------------------------------------------------------
  flipper() { this.tone(210, 0.07, 'square', 0.12, 90); },
  bumper() {
    this.tone(330, 0.12, 'sine', 0.25, 520);
    this.noise(0.08, 0.12, 2400);
  },
  slingshot() { this.tone(180, 0.09, 'square', 0.16, 120); },
  rollover() { this.tone(880, 0.09, 'sine', 0.18); },
  dropTarget() { this.tone(520, 0.1, 'triangle', 0.2, 260); },
  spinner() { this.tone(660, 0.06, 'triangle', 0.14, 990); },
  ramp() { this.tone(300, 0.45, 'sine', 0.18, 940); },
  saucer() {
    this.tone(523, 0.1, 'sine', 0.2);
    setTimeout(() => this.tone(659, 0.1, 'sine', 0.2), 90);
    setTimeout(() => this.tone(784, 0.14, 'sine', 0.2), 180);
  },
  launch() { this.noise(0.35, 0.2, 900); },
  drain() { this.tone(420, 0.5, 'sawtooth', 0.16, 70); },
  tilt() { this.tone(110, 0.4, 'sawtooth', 0.22, 55); },
  tideRush() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.16, 'triangle', 0.2), i * 110),
    );
  },
  multiball() {
    [392, 523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.22), i * 100),
    );
  },
  extraBall() {
    [659, 784, 988].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.14, 'sine', 0.2), i * 120),
    );
  },

  // ---- music --------------------------------------------------------------
  // A slow deep-sea bass line: A minor, one note every 320 ms, plus a
  // soft fifth above it every fourth step. Quiet, so it never fights the
  // sound effects.
  startMusic() {
    if (!this.ctx || this.started) return;
    this.started = true;
    const bassLine = [110, 110, 130.81, 164.81, 98, 110, 87.31, 82.41];
    this.musicTimer = setInterval(() => {
      if (G.muted || G.state !== 'playing') return;
      const note = bassLine[this.musicStep % bassLine.length];
      this.tone(note, 0.3, 'triangle', 0.05);
      if (this.musicStep % 4 === 0) this.tone(note * 1.5, 0.5, 'sine', 0.03);
      this.musicStep++;
    }, 320);
  },
};
