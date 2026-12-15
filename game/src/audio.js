// audio.js — tiny WebAudio synth: no files, every sound is a few oscillators.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sound = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  click() { tone(660, 0, 0.07, 'triangle', 0.08); },
  // A find chimes higher the longer the combo chain runs.
  found(combo) {
    const base = 523 * Math.pow(2, Math.min(combo - 1, 7) / 12);
    tone(base, 0, 0.32, 'sine', 0.18);
    tone(base * 1.5, 0.07, 0.36, 'sine', 0.15);
    tone(base * 2, 0.14, 0.42, 'triangle', 0.1);
  },
  wrong() {
    tone(160, 0, 0.22, 'sawtooth', 0.07, 90);
    tone(110, 0.02, 0.26, 'square', 0.045, 70);
  },
  hint() {
    tone(880, 0, 0.18, 'sine', 0.1);
    tone(1174, 0.12, 0.24, 'sine', 0.1);
  },
  tick() { tone(1046, 0, 0.05, 'square', 0.035); },
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.5, 'triangle', 0.16));
    tone(1568, 0.58, 0.8, 'sine', 0.12);
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.42, 'triangle', 0.13));
  },
};
