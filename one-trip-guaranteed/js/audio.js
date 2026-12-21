/* One Trip, Guaranteed — tiny synthesised sound kit (no audio files). */
(function () {
  'use strict';
  const OT = (window.OT = window.OT || {});
  const A = (OT.audio = { ctx: null, muted: false, eng: null });
  let noise = null;

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      A.ctx = new C();
      A.master = A.ctx.createGain();
      A.master.gain.value = A.muted ? 0 : 0.8;
      A.master.connect(A.ctx.destination);
      const len = A.ctx.sampleRate;
      noise = A.ctx.createBuffer(1, len, len);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { A.ctx = null; }
  };

  A.setMuted = function (m) {
    A.muted = m;
    if (A.master) A.master.gain.value = m ? 0 : 0.8;
  };

  function burst(dur, freq, q, vol, type) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const src = A.ctx.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 0.6 + Math.random() * 0.8;
    const f = A.ctx.createBiquadFilter();
    f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(A.master);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }

  function tone(freq, dur, vol, type, slide) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(A.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  let lastThud = 0;
  A.thud = function (strength) {
    if (!A.ctx) return;
    const now = A.ctx.currentTime;
    if (now - lastThud < 0.06) return;
    lastThud = now;
    const s = Math.min(1, strength);
    burst(0.12 + s * 0.12, 160 + s * 240, 1, 0.12 + s * 0.4);
    tone(70 + s * 30, 0.12, 0.1 + s * 0.25, 'sine', 40);
  };
  A.click = function () { burst(0.03, 3200, 6, 0.25, 'bandpass'); tone(1400, 0.03, 0.06, 'square'); };
  A.pop = function () { tone(320, 0.09, 0.18, 'sine', 620); };
  A.snap = function () { burst(0.18, 2400, 1, 0.6, 'highpass'); tone(900, 0.2, 0.25, 'sawtooth', 120); };
  A.smash = function () {
    burst(0.35, 5200, 2, 0.5, 'highpass');
    for (let i = 0; i < 4; i++) setTimeout(() => tone(1800 + Math.random() * 2600, 0.12, 0.08, 'triangle'), i * 35);
  };
  A.cash = function () {
    tone(1318, 0.12, 0.2, 'triangle');
    setTimeout(() => tone(1760, 0.3, 0.22, 'triangle'), 90);
  };
  A.stamp = function () { burst(0.09, 500, 1, 0.5); tone(110, 0.1, 0.3, 'sine', 60); };
  A.honk = function () { tone(392, 0.25, 0.16, 'square'); tone(494, 0.25, 0.12, 'square'); };
  A.quack = function () { tone(700, 0.09, 0.14, 'sawtooth', 380); setTimeout(() => tone(640, 0.1, 0.12, 'sawtooth', 340), 130); };
  A.bad = function () { tone(220, 0.25, 0.2, 'sawtooth', 110); };

  A.engine = function (speed, throttle) {
    if (!A.ctx) return;
    if (!A.eng) {
      const o = A.ctx.createOscillator(); o.type = 'sawtooth';
      const o2 = A.ctx.createOscillator(); o2.type = 'square';
      const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
      const g = A.ctx.createGain(); g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(A.master);
      o.start(); o2.start();
      A.eng = { o, o2, f, g };
    }
    const t = A.ctx.currentTime;
    const hz = 38 + Math.abs(speed) * 5.5 + throttle * 14;
    A.eng.o.frequency.setTargetAtTime(hz, t, 0.08);
    A.eng.o2.frequency.setTargetAtTime(hz * 0.5 + 1.5, t, 0.08);
    A.eng.f.frequency.setTargetAtTime(220 + throttle * 420 + Math.abs(speed) * 20, t, 0.1);
    A.eng.g.gain.setTargetAtTime(0.035 + throttle * 0.05, t, 0.1);
  };
  A.engineOff = function () {
    if (A.eng && A.ctx) A.eng.g.gain.setTargetAtTime(0, A.ctx.currentTime, 0.15);
  };
})();
