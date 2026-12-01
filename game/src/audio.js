// Emberwild — every sound is synthesized with WebAudio: no audio files, no
// network. A tiny helper builds each effect from oscillators and filtered noise.
export function createAudio() {
  return {
    context: null,
    master: null,
    muted: false,
    fireNodes: null,
  };
}

function ensureAudioContext(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return audio.context;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  audio.context = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(ctx.destination);
  return ctx;
}

// Unlock audio on the first key press or click (browsers require a gesture).
export function unlockAudio(audio) {
  ensureAudioContext(audio);
}

function playTone(audio, { type = 'sine', from = 440, to = null, duration = 0.15, volume = 0.2, delay = 0 }) {
  const ctx = ensureAudioContext(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function playNoiseBurst(audio, { duration = 0.12, volume = 0.25, filterFreq = 1200, delay = 0 }) {
  const ctx = ensureAudioContext(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(t0);
}

export function playChopSound(audio) {
  playNoiseBurst(audio, { duration: 0.09, volume: 0.3, filterFreq: 900 });
  playTone(audio, { type: 'triangle', from: 180, to: 70, duration: 0.08, volume: 0.18 });
}

export function playMineSound(audio) {
  playTone(audio, { type: 'square', from: 320, to: 140, duration: 0.07, volume: 0.1 });
  playNoiseBurst(audio, { duration: 0.06, volume: 0.22, filterFreq: 2400 });
}

export function playPickupSound(audio) {
  playTone(audio, { type: 'sine', from: 660, to: 990, duration: 0.12, volume: 0.16 });
}

export function playEatSound(audio) {
  playTone(audio, { type: 'sine', from: 300, to: 420, duration: 0.1, volume: 0.14 });
  playTone(audio, { type: 'sine', from: 380, to: 520, duration: 0.1, volume: 0.12, delay: 0.09 });
}

export function playBuildSound(audio) {
  playNoiseBurst(audio, { duration: 0.14, volume: 0.25, filterFreq: 700 });
  playTone(audio, { type: 'triangle', from: 220, to: 330, duration: 0.16, volume: 0.16, delay: 0.05 });
}

export function playHurtSound(audio) {
  playTone(audio, { type: 'sawtooth', from: 160, to: 60, duration: 0.25, volume: 0.22 });
  playNoiseBurst(audio, { duration: 0.18, volume: 0.2, filterFreq: 500 });
}

export function playWolfHowl(audio) {
  playTone(audio, { type: 'sawtooth', from: 520, to: 760, duration: 0.9, volume: 0.07 });
  playTone(audio, { type: 'sawtooth', from: 540, to: 700, duration: 0.8, volume: 0.05, delay: 0.15 });
}

export function playWolfBiteSound(audio) {
  playNoiseBurst(audio, { duration: 0.1, volume: 0.3, filterFreq: 800 });
  playTone(audio, { type: 'square', from: 120, to: 70, duration: 0.12, volume: 0.14 });
}

export function playDawnChime(audio) {
  playTone(audio, { type: 'sine', from: 523, duration: 0.3, volume: 0.12 });
  playTone(audio, { type: 'sine', from: 659, duration: 0.3, volume: 0.12, delay: 0.18 });
  playTone(audio, { type: 'sine', from: 784, duration: 0.45, volume: 0.12, delay: 0.36 });
}

export function playDuskDrone(audio) {
  playTone(audio, { type: 'triangle', from: 110, to: 82, duration: 1.2, volume: 0.12 });
  playTone(audio, { type: 'sine', from: 165, to: 123, duration: 1.2, volume: 0.08, delay: 0.1 });
}

export function playFireCrackle(audio) {
  playNoiseBurst(audio, { duration: 0.05, volume: 0.12, filterFreq: 1800 });
}

export function playGameOverSound(audio) {
  playTone(audio, { type: 'triangle', from: 392, to: 196, duration: 0.6, volume: 0.16 });
  playTone(audio, { type: 'triangle', from: 311, to: 155, duration: 0.9, volume: 0.16, delay: 0.5 });
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
