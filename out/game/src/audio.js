// Sound in code: short WebAudio beeps for mining, placing, the gravity flip, a sunshard, a landing,
// the win and the fall. No files and no requests; the audio context is created on the first key or
// click, as browsers require.
let ctx = null;
let master = null;

function ensure() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** A live context, or null before the first key or click: nothing makes a sound on its own. */
function live() {
  return ctx === null ? null : ensure();
}

/** One shaped tone: `freq` hertz, `length` seconds, `type` waveform, optional pitch slide. */
function tone(freq, length, type = 'square', slide = 0, volume = 0.6, delay = 0) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** A short burst of filtered noise, for blocks breaking. */
function noise(length, volume = 0.35) {
  const ac = live();
  if (!ac) return;
  const frames = Math.max(1, Math.floor(ac.sampleRate * length));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}

export const audio = {
  unlock: ensure,
  dig() {
    noise(0.05, 0.2);
    tone(320 + Math.random() * 90, 0.05, 'square', -80, 0.22);
  },
  place() {
    tone(190, 0.06, 'triangle', 60, 0.35);
    tone(285, 0.05, 'square', 0, 0.12, 0.02);
  },
  flip(direction) {
    tone(direction < 0 ? 220 : 520, 0.32, 'sine', direction < 0 ? 420 : -320, 0.45);
    tone(direction < 0 ? 330 : 780, 0.22, 'triangle', direction < 0 ? 300 : -260, 0.22, 0.04);
  },
  shard() {
    tone(880, 0.12, 'sine', 220, 0.4);
    tone(1320, 0.16, 'sine', 180, 0.22, 0.08);
  },
  land(force) {
    noise(0.08, 0.16 + force * 0.18);
    tone(90, 0.08, 'sine', -20, 0.25 + force * 0.2);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0, 0.34, i * 0.11));
  },
  lose() {
    tone(360, 0.5, 'sawtooth', -240, 0.3);
    tone(180, 0.6, 'sine', -90, 0.24, 0.1);
  },
  click() {
    tone(640, 0.04, 'square', 0, 0.16);
  },
};
