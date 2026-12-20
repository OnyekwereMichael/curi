// Generates public/audio/curi-milestone-sfx.wav: counter ticks, a hit + chime on 100, sparkle, soft thank-you pad.
// Timings mirror CuriMilestone.tsx (30fps, 330 frames).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100, FPS = 30, FRAMES = 330;
const HIT = 84, COUNT_START = 14, THANKS = 178, END = 258;
const buf = new Float32Array(Math.ceil((FRAMES / FPS) * SR));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function tone(t0, dur, freq, vol, { type = 'sine', attack = 0.004, slide = 0 } = {}) {
  const n = Math.floor(dur * SR), s = Math.floor(t0 * SR);
  for (let i = 0; i < n && s + i < buf.length; i++) {
    const t = i / SR;
    const f = freq + slide * (t / dur);
    const ph = 2 * Math.PI * f * t;
    let v = type === 'square' ? Math.sign(Math.sin(ph)) * 0.5 : type === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : Math.sin(ph);
    const env = Math.min(1, t / attack) * Math.exp(-t * (5 / dur));
    buf[s + i] += v * env * vol;
  }
}
function noise(t0, dur, vol, hp = 0.6) {
  const n = Math.floor(dur * SR), s = Math.floor(t0 * SR);
  let prev = 0;
  for (let i = 0; i < n && s + i < buf.length; i++) {
    const r = Math.random() * 2 - 1;
    const hpv = r - prev * hp; prev = r;
    buf[s + i] += hpv * Math.exp(-(i / n) * 6) * vol;
  }
}

// counter ticks: one each time the eased value crosses a multiple of 4
let last = 0;
for (let f = COUNT_START; f <= HIT; f++) {
  const t = clamp((f - COUNT_START) / (HIT - COUNT_START), 0, 1);
  const v = Math.round(100 * (1 - Math.pow(1 - t, 3.2)));
  if (Math.floor(v / 4) > Math.floor(last / 4)) {
    const p = v / 100;
    tone(f / FPS, 0.06, 700 + p * 900, 0.16, { type: 'tri' });
  }
  last = v;
}
// the hit
const h = HIT / FPS;
tone(h, 0.6, 90, 0.7, { slide: -50 });          // sub thump
noise(h, 0.35, 0.28);                            // impact air
[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(h + 0.02 + i * 0.03, 1.4, f, 0.14, { type: 'tri' })); // major chord
// confetti sparkle
for (let i = 0; i < 14; i++) tone(h + 0.12 + i * 0.07 + Math.random() * 0.03, 0.18, 1800 + Math.random() * 2200, 0.05);
// whoosh into thanks
noise(THANKS / FPS - 0.12, 0.35, 0.18, 0.9);
// thanks: warm arpeggio
[392, 493.88, 587.33, 783.99].forEach((f, i) => tone(THANKS / FPS + 0.2 + i * 0.12, 1.1, f, 0.11, { type: 'tri' }));
// end card
noise(END / FPS - 0.1, 0.3, 0.16, 0.9);
tone(END / FPS + 0.2, 1.6, 659.25, 0.12, { type: 'tri' });
tone(END / FPS + 0.2, 1.6, 987.77, 0.08, { type: 'tri' });

// master fade out + normalise
const fadeS = Math.floor((FRAMES / FPS - 1.2) * SR);
let peak = 0;
for (let i = 0; i < buf.length; i++) {
  if (i > fadeS) buf[i] *= 1 - (i - fadeS) / (buf.length - fadeS);
  peak = Math.max(peak, Math.abs(buf[i]));
}
const gain = 0.85 / peak;
const pcm = Buffer.alloc(buf.length * 2 + 44);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + buf.length * 2, 4); pcm.write('WAVEfmt ', 8);
pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
pcm.write('data', 36); pcm.writeUInt32LE(buf.length * 2, 40);
for (let i = 0; i < buf.length; i++) pcm.writeInt16LE(Math.round(clamp(buf[i] * gain, -1, 1) * 32767), 44 + i * 2);

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio', 'curi-milestone-sfx.wav');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, pcm);
console.log('wrote', out);
