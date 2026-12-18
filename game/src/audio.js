// ASHEN SIGILS — every sound is synthesised with WebAudio; no audio files ship with the game.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; if (m) stopMusic(); }
export function isMuted() { return muted; }

// One enveloped oscillator voice. type/freq slide/duration are all the vocabulary we need.
function tone({ f = 440, f2 = null, t = 0.18, type = 'sine', gain = 0.16, delay = 0 }) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + t);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + t + 0.05);
}

// Filtered noise burst — hits, shatters, whooshes.
function noise({ t = 0.2, gain = 0.2, freq = 1200, q = 0.8, delay = 0, slide = null }) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * t));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slide) filter.frequency.exponentialRampToValueAtTime(slide, t0 + t);
  filter.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ensure(); },
  hover() { tone({ f: 880, t: 0.05, type: 'sine', gain: 0.03 }); },
  select() { tone({ f: 620, f2: 940, t: 0.09, type: 'triangle', gain: 0.08 }); },
  play() { noise({ t: 0.16, freq: 700, slide: 2400, gain: 0.12 }); tone({ f: 220, f2: 330, t: 0.14, type: 'triangle', gain: 0.1 }); },
  spell() { tone({ f: 520, f2: 1180, t: 0.28, type: 'sine', gain: 0.12 }); tone({ f: 780, f2: 1560, t: 0.3, type: 'sine', gain: 0.06, delay: 0.05 }); },
  hit() { noise({ t: 0.14, freq: 500, gain: 0.24 }); tone({ f: 160, f2: 70, t: 0.16, type: 'square', gain: 0.1 }); },
  faceHit() { noise({ t: 0.25, freq: 320, gain: 0.3 }); tone({ f: 110, f2: 45, t: 0.32, type: 'sawtooth', gain: 0.14 }); },
  death() { noise({ t: 0.4, freq: 1800, slide: 200, gain: 0.16 }); tone({ f: 340, f2: 60, t: 0.42, type: 'triangle', gain: 0.12 }); },
  shield() { tone({ f: 1240, t: 0.16, type: 'sine', gain: 0.1 }); tone({ f: 1860, t: 0.22, type: 'sine', gain: 0.06, delay: 0.03 }); },
  freeze() { noise({ t: 0.35, freq: 4200, q: 2.5, gain: 0.1 }); tone({ f: 1560, f2: 2090, t: 0.3, type: 'sine', gain: 0.05 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone({ f, t: 0.24, type: 'sine', gain: 0.09, delay: i * 0.07 })); },
  draw() { noise({ t: 0.09, freq: 2600, slide: 3400, gain: 0.05 }); },
  turn() { tone({ f: 392, t: 0.16, type: 'triangle', gain: 0.1 }); tone({ f: 587, t: 0.22, type: 'triangle', gain: 0.1, delay: 0.1 }); },
  error() { tone({ f: 196, f2: 147, t: 0.16, type: 'square', gain: 0.07 }); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, t: 0.42, type: 'triangle', gain: 0.13, delay: i * 0.13 })); },
  lose() { [440, 415, 349, 262].forEach((f, i) => tone({ f, t: 0.5, type: 'triangle', gain: 0.12, delay: i * 0.2 })); },
};

// A slow minor-key plucked loop under the duel — quiet enough to think over.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
const MELODY = [0, 2, 4, 3, 2, 1, 2, 0, 0, 2, 4, 6, 4, 3, 2, 1];
export function startMusic() {
  if (muted || musicTimer) return;
  if (!ensure()) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[MELODY[musicStep % MELODY.length]];
    tone({ f: note, t: 0.9, type: 'triangle', gain: 0.035 });
    if (musicStep % 4 === 0) tone({ f: note / 2, t: 1.6, type: 'sine', gain: 0.045 });
    musicStep++;
  }, 460);
}
export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
