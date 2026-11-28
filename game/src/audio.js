// Synthesized sound effects with the Web Audio API: no audio files, nothing
// to load over the network. Every sound is a short oscillator + gain envelope.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqFrom, freqTo, seconds, type, volume) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

function noise(seconds, volume, lowpass) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  jump() { blip(320, 640, 0.16, 'sine', 0.18); },
  flutter() { blip(420, 760, 0.14, 'triangle', 0.14); },
  corn() { blip(880, 1320, 0.1, 'sine', 0.16); blip(1320, 1760, 0.12, 'sine', 0.1); },
  letter() { blip(660, 660, 0.09, 'square', 0.1); blip(990, 990, 0.14, 'square', 0.1); },
  shield() { blip(520, 1040, 0.2, 'triangle', 0.14); },
  heart() { blip(523, 523, 0.12, 'sine', 0.14); blip(784, 784, 0.2, 'sine', 0.14); },
  dash() { noise(0.18, 0.12, 2400); },
  hit() { noise(0.22, 0.22, 900); blip(220, 60, 0.25, 'sawtooth', 0.16); },
  caught() { blip(392, 392, 0.18, 'square', 0.14); blip(311, 311, 0.18, 'square', 0.14); blip(233, 180, 0.5, 'square', 0.16); },
  escaped() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.22, 'triangle', 0.16), i * 120)); },
  pardoned() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, f, 0.3, 'triangle', 0.16), i * 130)); },
};
