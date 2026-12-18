// audio.js — synthesized WebAudio bleeps. No audio files, no network.

let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "triangle", gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const at = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export const sfx = {
  select() { tone(660, 0, 0.07, "sine", 0.06); },
  deal() { tone(320, 0, 0.09, "triangle", 0.08); tone(430, 0.06, 0.09, "triangle", 0.08); },
  playCreature() { tone(240, 0, 0.14, "square", 0.07); tone(480, 0.07, 0.16, "triangle", 0.1); },
  playSpell() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.16, "sine", 0.1)); },
  kindle() { [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.06, 0.2, "triangle", 0.11)); },
  clash() { tone(110, 0, 0.25, "sawtooth", 0.12); tone(82, 0.05, 0.3, "square", 0.08); },
  hurt() { tone(196, 0, 0.22, "sawtooth", 0.1); },
  heal() { [392, 523].forEach((f, i) => tone(f, i * 0.09, 0.2, "sine", 0.09)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.35, "triangle", 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.4, "triangle", 0.11)); },
};
