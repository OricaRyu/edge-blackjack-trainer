import { getState } from './store';

/** All sounds are synthesized with WebAudio — no audio files to ship. */
let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  delay?: number;
  slide?: number;
}
function tone(freq: number, dur: number, o: ToneOpts = {}) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.08, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noise(dur: number, delay = 0, freq = 2600, gain = 0.06) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 0.9;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

const on = () => getState().settings.sound;

export const sfx = {
  tap() {
    if (on()) tone(540, 0.05, { type: 'triangle', gain: 0.03 });
  },
  deal(delay = 0) {
    if (on()) noise(0.08, delay);
  },
  flip() {
    if (on()) noise(0.05, 0, 4200, 0.04);
  },
  correct() {
    if (!on()) return;
    tone(660, 0.12, { type: 'triangle', gain: 0.07 });
    tone(990, 0.2, { type: 'triangle', gain: 0.07, delay: 0.08 });
  },
  wrong() {
    if (!on()) return;
    tone(240, 0.24, { type: 'sawtooth', gain: 0.03, slide: 150 });
    tone(180, 0.24, { type: 'sine', gain: 0.05, delay: 0.04 });
  },
  combo() {
    if (!on()) return;
    [880, 1100, 1320].forEach((f, i) => tone(f, 0.12, { type: 'triangle', gain: 0.05, delay: i * 0.06 }));
  },
  complete() {
    if (!on()) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { type: 'triangle', gain: 0.07, delay: i * 0.1 }));
  },
  tick() {
    if (on()) tone(880, 0.06, { type: 'square', gain: 0.02 });
  },
};

export function buzz(pattern: number | number[]) {
  if (getState().settings.haptics && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore */
    }
  }
}
