// BARA PADAM — procedural WebAudio: engine, scoop spray, drop, alarm, stings.
// Everything is synthesised; nothing loads. Audio starts after a user gesture.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.noiseGain = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;

    // twin-prop engine: two detuned saws through a lowpass
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 82;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 164;
    const gain2 = ctx.createGain();
    gain2.gain.value = 0.35;
    this.engineOsc.connect(filter);
    osc2.connect(gain2).connect(filter);
    filter.connect(this.engineGain).connect(ctx.destination);
    this.engineOsc.start();
    osc2.start();
    this.engineOsc2 = osc2;

    // looping filtered noise for wind / spray
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 900;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0.0;
    noise.connect(noiseFilter).connect(this.noiseGain).connect(ctx.destination);
    noise.start();
  }

  update(state) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const flying = state.mode === 'flying' && !state.paused;
    const throttle = state.plane.throttle;
    this.engineGain.gain.setTargetAtTime(flying ? 0.035 + throttle * 0.05 : 0.012, t, 0.12);
    this.engineOsc.frequency.setTargetAtTime(64 + throttle * 58, t, 0.12);
    if (this.engineOsc2) this.engineOsc2.frequency.setTargetAtTime(128 + throttle * 116, t, 0.12);
    const spray = state.scooping ? 0.16 : flying ? 0.018 + state.plane.speed / 4000 : 0;
    this.noiseGain.gain.setTargetAtTime(spray, t, 0.1);
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  noiseBurst(dur, gain = 0.14, freq = 1400) {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + dur + 0.02);
  }

  play(event) {
    if (!this.ctx) return;
    switch (event) {
      case 'drop':
        this.tone(720, 0.7, 'sine', 0.10, 180);
        this.noiseBurst(0.9, 0.12, 1100);
        break;
      case 'scoop':
        this.noiseBurst(0.32, 0.10, 2100);
        break;
      case 'extinguish':
        this.noiseBurst(1.1, 0.16, 700);
        this.tone(523, 0.35, 'triangle', 0.10);
        this.tone(784, 0.45, 'triangle', 0.10, null, 0.14);
        break;
      case 'alarm':
        this.tone(1180, 0.16, 'square', 0.055);
        break;
      case 'land':
        this.tone(196, 0.4, 'triangle', 0.12, 131);
        this.noiseBurst(0.4, 0.07, 500);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.12, null, i * 0.16));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.11, null, i * 0.18));
        break;
    }
  }
}
