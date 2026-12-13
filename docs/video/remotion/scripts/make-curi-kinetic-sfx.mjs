// Sound design for CuriKinetic (15.93s mono WAV). Pure synthesis. Timeline mirrors src/CuriKinetic.tsx TRANS.
import { writeFileSync, mkdirSync } from 'node:fs';
const SR = 44100, FPS = 30, DUR = 16, N = SR * DUR;
const out = new Float32Array(N);
let seed = 21; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const add = (t, v) => { const i = Math.floor(t * SR); if (i >= 0 && i < N) out[i] += v; };
const fr = (f) => f / FPS;

const whoosh = (t0, len, a, tone = 0.3) => { let w = 0; for (let i = 0; i < len * SR; i++) { const u = i / (len * SR); w += (rnd() - w) * (0.04 + tone * u); add(t0 + i / SR, w * Math.sin(Math.PI * u) ** 1.4 * a); } };
const thump = (t0, a, f0 = 90) => { for (let i = 0; i < 0.45 * SR; i++) { const t = i / SR; add(t0 + t, Math.sin(2 * Math.PI * (f0 - 45 * t) * t) * Math.exp(-t * 9) * a); } };
const pop = (t0, f = 900, a = 0.2) => { for (let i = 0; i < 0.12 * SR; i++) { const t = i / SR; add(t0 + t, Math.sin(2 * Math.PI * (f + 900 * t) * t) * Math.exp(-t * 30) * a); } };
const zip = (t0, len, a) => { for (let i = 0; i < len * SR; i++) { const u = i / (len * SR), t = i / SR; add(t0 + t, (Math.sin(2 * Math.PI * (500 + 3200 * u * u) * t) * 0.5 + rnd() * 0.5) * (1 - u) * Math.min(1, u * 12) * a); } };
const riser = (t0, len, a) => { let w = 0; for (let i = 0; i < len * SR; i++) { const u = i / (len * SR), t = i / SR; w += (rnd() - w) * (0.02 + 0.5 * u); add(t0 + t, (w * 0.8 + Math.sin(2 * Math.PI * (180 + 700 * u * u) * t) * 0.25) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.2 * a); } };
const bell = (t0, f, a, len = 1.6) => { for (let i = 0; i < len * SR; i++) { const t = i / SR; add(t0 + t, (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 3.2) * a); } };

// hook: faint airy bed under the push-in, then a hit on the cut to the first card
whoosh(fr(4), 4.4, 0.07, 0.05);
whoosh(fr(126), 0.3, 0.3); thump(fr(136), 0.55); pop(fr(136), 700, 0.2);
// side push (158)
zip(fr(157), 0.22, 0.35); pop(fr(163), 520, 0.18);
// drop-down (185)
whoosh(fr(183), 0.4, 0.4); thump(fr(194), 0.45, 80);
// text wipes (218, 245): sharp right->left zips, a tick when the new word lands
zip(fr(217), 0.3, 0.4); pop(fr(227), 1100, 0.2);
zip(fr(244), 0.34, 0.4); pop(fr(256), 1300, 0.2);
// curtain (266): riser + thump as the stripes land
riser(fr(262), 0.55, 0.5); thump(fr(272), 0.4); pop(fr(279), 800, 0.18);
// drop-down (292) onto black
whoosh(fr(290), 0.4, 0.4); thump(fr(303), 0.5, 70);
// curtain (319)
riser(fr(315), 0.55, 0.5); thump(fr(325), 0.4); pop(fr(333), 1000, 0.18);
// curtain to end card (378) + chime arpeggio when the logo lands
riser(fr(374), 0.55, 0.5); thump(fr(384), 0.4);
whoosh(fr(392), 0.3, 0.3);
bell(fr(396), 523.25, 0.2); bell(fr(400), 659.25, 0.18); bell(fr(404), 783.99, 0.18); bell(fr(409), 1046.5, 0.2);
bell(fr(430), 880, 0.07); bell(fr(446), 1174.66, 0.07);

let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
const g = 0.88 / peak;
const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * g)) * 32767), 44 + i * 2);
mkdirSync('public/audio', { recursive: true });
writeFileSync('public/audio/curi-kinetic-sfx.wav', buf);
console.log('wrote public/audio/curi-kinetic-sfx.wav');
