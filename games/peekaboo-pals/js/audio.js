// A tiny synth, no sound files: card flips, chimes, a chattering monkey.

let actx = null;
let enabled = true;
const last = {};

export function setSound(on) { enabled = on; }

function audio() {
  if (!enabled) return null;
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { actx = new AC(); } catch (e) { return null; }
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}

// the same sound at most once every gap seconds
function limited(name, gap) {
  const a = audio(); if (!a) return false;
  if (last[name] && a.currentTime - last[name] < gap) return false;
  last[name] = a.currentTime;
  return true;
}

function tone(freq, dur, type, vol, delay, slideTo) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t); o.stop(t + dur + 0.03);
}

let noiseBuf = null;
function noise(dur, vol, delay, from, to, type, attack) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (delay || 0);
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf;
  f.type = type || 'bandpass';
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start(t, Math.random()); src.stop(t + dur + 0.02);
}

export const sfx = {
  flip: () => { if (!limited('flip', 0.03)) return; noise(0.09, 0.16, 0, 1800, 5200, 'bandpass', 0.01); tone(880, 0.05, 'triangle', 0.05, 0.04, 1200); },
  match: () => { tone(784, 0.14, 'triangle', 0.1); tone(1175, 0.22, 'triangle', 0.09, 0.09); tone(1568, 0.25, 'sine', 0.05, 0.18); },
  gold: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.06)),
  miss: () => { tone(330, 0.14, 'sine', 0.1, 0, 300); tone(262, 0.22, 'sine', 0.1, 0.13, 230); },
  monkey: () => {
    [[500, 900], [520, 950], [480, 1000], [900, 400]].forEach(([a, b], i) => tone(a, 0.16, 'sawtooth', 0.045, i * 0.17, b));
  },
  shuffle: () => { for (let i = 0; i < 8; i++) noise(0.07, 0.12, i * 0.07, 2500, 4500, 'bandpass', 0.005); },
  gift: () => [988, 1319, 1568, 1976].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.06)),
  full: () => { tone(330, 0.12, 'square', 0.04); tone(262, 0.16, 'square', 0.04, 0.1); },
  pick: () => tone(660, 0.07, 'sine', 0.07, 0, 990),
  torch: () => { tone(1500, 0.04, 'square', 0.03); tone(220, 0.9, 'sine', 0.03, 0.05, 260); noise(0.5, 0.05, 0.05, 3000, 6000, 'highpass', 0.1); },
  magnet: () => { tone(300, 0.5, 'sine', 0.08, 0, 700); tone(310, 0.5, 'triangle', 0.04, 0, 690); },
  clover: () => [1319, 1760, 2093, 2637].forEach((f, i) => tone(f, 0.25, 'sine', 0.05, i * 0.07)),
  lucky: () => { tone(784, 0.15, 'triangle', 0.08); tone(1047, 0.3, 'triangle', 0.08, 0.12); },
  double: () => { tone(200, 0.35, 'sawtooth', 0.05, 0, 1600); tone(1600, 0.2, 'square', 0.03, 0.33); },
  steal: () => [880, 740, 587, 440].forEach((f, i) => tone(f, 0.09, 'triangle', 0.08, i * 0.08)),
  sleepy: () => [784, 659, 523, 392].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.16)),
  snore: () => { noise(0.6, 0.12, 0, 200, 500, 'lowpass', 0.3); noise(0.5, 0.08, 0.75, 400, 150, 'lowpass', 0.2); },
  streak: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.04, i * 0.08)),
  turn: () => tone(560, 0.08, 'sine', 0.05, 0, 760),
  deal: () => { if (limited('deal', 0.025)) noise(0.05, 0.08, 0, 3000, 5000, 'bandpass', 0.003); },
  click: () => tone(620, 0.06, 'sine', 0.06, 0, 820),
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, i * 0.11));
    tone(1319, 0.5, 'sine', 0.07, 0.46);
    tone(1568, 0.7, 'sine', 0.06, 0.56);
    noise(2, 0.16, 0.2, 900, 1700, 'bandpass', 0.3);
  },
  star: n => tone(880 * Math.pow(1.26, n), 0.25, 'triangle', 0.08)
};
