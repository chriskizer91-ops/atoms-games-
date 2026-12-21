// Small synthesised sound set (Web Audio). Nothing is loaded from disk.
export class Audio {
  constructor() { this.ctx = null; this.muted = false; this.eng = null; }

  // Must be called from a click or key press.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, len);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.7; }

  tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  burst(dur, freq, q, vol, type = 'lowpass', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random() * 0.5, dur + 0.05);
  }

  play(name, k = 1) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.last && this.last[name] && now - this.last[name] < 0.05) return;
    (this.last ||= {})[name] = now;
    switch (name) {
      case 'thud': this.burst(0.16, 160 + 120 * k, 1, 0.5 * k); this.tone(70, 0.14, 'sine', 0.4 * k, 0.5); break;
      case 'pick': this.tone(520, 0.07, 'triangle', 0.12, 1.5); break;
      case 'tick': this.tone(900, 0.03, 'square', 0.05); break;
      case 'pop': this.tone(330, 0.12, 'sine', 0.2, 2); this.tone(660, 0.14, 'sine', 0.14, 1, 0.08); break;
      case 'ratchet': for (let i = 0; i < 5; i++) this.burst(0.03, 2600, 6, 0.22, 'bandpass', i * 0.045); break;
      case 'snap': this.burst(0.2, 3000, 1, 0.6, 'highpass'); this.tone(900, 0.2, 'sawtooth', 0.2, 0.2); break;
      case 'glass': this.burst(0.25, 5200, 3, 0.4 * k, 'bandpass'); this.tone(2400, 0.12, 'triangle', 0.1 * k, 1.4); this.tone(3300, 0.18, 'triangle', 0.08 * k, 0.8, 0.04); break;
      case 'crash': this.burst(0.45, 700, 0.7, 0.8 * k); this.burst(0.3, 3200, 2, 0.3 * k, 'bandpass', 0.03); this.tone(60, 0.3, 'sine', 0.5 * k, 0.5); break;
      case 'buzz': this.tone(140, 0.28, 'sawtooth', 0.14); this.tone(105, 0.3, 'sawtooth', 0.14, 1, 0.02); break;
      case 'bell': for (let i = 0; i < 8; i++) this.tone(i % 2 ? 1250 : 1560, 0.22, 'triangle', 0.1, 1, i * 0.3); break;
      case 'rattle': for (let i = 0; i < 10; i++) this.burst(0.04, 3000, 5, 0.1, 'bandpass', i * 0.09); break;
      case 'cash': this.tone(1320, 0.1, 'square', 0.08); this.tone(1760, 0.3, 'triangle', 0.16, 1, 0.09); this.tone(2640, 0.4, 'sine', 0.1, 1, 0.09); break;
      case 'sad': this.tone(392, 0.25, 'triangle', 0.16); this.tone(330, 0.25, 'triangle', 0.16, 1, 0.22); this.tone(262, 0.5, 'triangle', 0.16, 0.9, 0.44); break;
      case 'start': this.burst(0.5, 400, 1, 0.3); this.tone(60, 0.6, 'sawtooth', 0.2, 1.8); break;
    }
  }

  engine(v, thr) {
    if (!this.ctx) return;
    if (!this.eng) {
      const c = this.ctx;
      const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      f.type = 'lowpass'; f.frequency.value = 320;
      g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
      o.start(); o2.start();
      this.eng = { o, o2, f, g };
    }
    const t = this.ctx.currentTime, e = this.eng;
    const base = 42 + v * 4.2 + thr * 10;
    e.o.frequency.setTargetAtTime(base, t, 0.08);
    e.o2.frequency.setTargetAtTime(base * 0.502, t, 0.08);
    e.f.frequency.setTargetAtTime(240 + v * 22 + thr * 260, t, 0.1);
    e.g.gain.setTargetAtTime(0.045 + thr * 0.05, t, 0.1);
  }
  engineOff() { if (this.eng && this.ctx) this.eng.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); }
}
