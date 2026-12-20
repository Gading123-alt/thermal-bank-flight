// Synthesised sound: engine hum pitched by speed, thermal shimmer, ring
// chimes that climb with the combo, and a small landing fanfare. No files.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, wind = null, windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass'; low.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(low).connect(engineGain).connect(ctx.destination);
    engine.start();
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(band).connect(windGain).connect(ctx.destination);
    wind.start();
    return true;
  }

  function tone(freq, t0, dur, type = 'sine', vol = 0.16) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    update(plane, playing) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const on = playing && !muted && !plane.crashed;
      engine.frequency.setTargetAtTime(52 + plane.speed * 1.35 + (plane.boosting ? 26 : 0), t, 0.08);
      engineGain.gain.setTargetAtTime(on ? 0.045 : 0, t, 0.12);
      windGain.gain.setTargetAtTime(on ? 0.012 + plane.speed / 4200 + (plane.lift > 1.2 ? 0.03 : 0) : 0, t, 0.15);
    },
    event(ev, plane) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      if (ev.type === 'ring') {
        const base = 523 * Math.pow(1.059, Math.min(12, plane.combo));
        tone(base, t, 0.5, 'sine', 0.18);
        tone(base * 1.5, t + 0.07, 0.55, 'sine', 0.14);
        tone(base * 2, t + 0.14, 0.7, 'triangle', 0.1);
      } else if (ev.type === 'thermal') {
        tone(880, t, 0.9, 'sine', 0.05); tone(1318, t + 0.12, 0.9, 'sine', 0.04);
      } else if (ev.type === 'boost') {
        tone(196, t, 0.35, 'sawtooth', 0.07); tone(392, t + 0.05, 0.4, 'sawtooth', 0.05);
      } else if (ev.type === 'flap') {
        tone(330, t, 0.18, 'triangle', 0.09);
      } else if (ev.type === 'birds') {
        tone(1400, t, 0.12, 'square', 0.06); tone(1100, t + 0.1, 0.16, 'square', 0.06);
        tone(90, t, 0.3, 'sine', 0.22);
      } else if (ev.type === 'crashed') {
        tone(64, t, 1.1, 'sine', 0.3); tone(48, t + 0.1, 1.3, 'triangle', 0.24);
      } else if (ev.type === 'landed') {
        [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.13, 0.8, 'triangle', 0.15));
      }
    },
  };
}
