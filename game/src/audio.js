// Gavel & Gold — synthesized WebAudio: bid ticks, the gavel thump, coin
// chimes. No audio files, no network; silent until the first interaction.

let context = null;

function ensureContext() {
  try {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) context = new AudioCtor();
    }
    if (context && context.state === "suspended") context.resume();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, delay, length, type = "triangle", gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

// The gavel: a short burst of filtered noise over a low wooden knock.
function gavel(delay = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.5, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
  noise.connect(filter).connect(amp).connect(ctx.destination);
  noise.start(start);
  tone(140, delay, 0.12, "sine", 0.3);
}

export const sfx = {
  bid() { tone(660, 0, 0.09); tone(880, 0.06, 0.09); },
  vexBid() { tone(440, 0, 0.09, "square", 0.05); tone(349, 0.07, 0.11, "square", 0.05); },
  bluff() { tone(523, 0, 0.08); tone(659, 0.07, 0.08); tone(1046, 0.14, 0.14); },
  snipe() { tone(1568, 0, 0.07, "square", 0.06); gavel(0.08); },
  fold() { tone(330, 0, 0.14, "sine", 0.1); tone(262, 0.1, 0.18, "sine", 0.1); },
  appraise() { tone(1175, 0, 0.1, "sine", 0.08); tone(1568, 0.09, 0.16, "sine", 0.08); },
  sold() { gavel(0); gavel(0.16); gavel(0.32); tone(784, 0.36, 0.12); tone(1046, 0.46, 0.2); },
  coins() { tone(1318, 0, 0.07, "square", 0.05); tone(1760, 0.06, 0.12, "square", 0.05); },
  denied() { tone(196, 0, 0.12, "square", 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.24)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.26, "sine", 0.12)); },
};

export function sfxForEvent(event) {
  if (!event) return;
  if (event.type === "bid") (event.who === "you" ? sfx.bid : sfx.vexBid)();
  else if (event.type === "bluff") sfx.bluff();
  else if (event.type === "snipe") sfx.snipe();
  else if (event.type === "fold" || event.type === "fold-card") sfx.fold();
  else if (event.type === "appraise") sfx.appraise();
  else if (event.type === "sold" || event.type === "unsold") sfx.sold();
  else if (event.type === "bluff-called") sfx.coins();
}
