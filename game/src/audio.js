// Tumbleworks — synthesized sound effects, no audio files.
// audio.js: WebAudio oscillators + filtered noise, created on first gesture.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone(freq0, freq1, dur, type, vol, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq0, t0);
  if (freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, vol, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 520, 0.06, 'triangle', 0.18); },
  place() { tone(190, 90, 0.12, 'sine', 0.5); noise(0.08, 900, 0.25); },
  snap() { noise(0.16, 2400, 0.5); tone(320, 140, 0.1, 'square', 0.12); },
  pop() { tone(420, 900, 0.09, 'sine', 0.35); noise(0.06, 3000, 0.2); },
  splash() { noise(0.25, 1200, 0.3); tone(300, 140, 0.2, 'sine', 0.15); },
  thud(power = 0.5) { tone(120, 55, 0.14, 'sine', 0.35 * power); noise(0.1, 500, 0.2 * power); },
  rocket() { noise(0.5, 1400, 0.4); tone(90, 220, 0.45, 'sawtooth', 0.12); },
  quake() { noise(0.7, 300, 0.55); tone(55, 38, 0.65, 'sine', 0.4); },
  fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.3, i * 0.11));
  },
};
