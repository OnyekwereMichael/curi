// Story Mode narration: one continuous, natural voice track for the Stories page preview.
// Reads src/lib/storyNarration.json, speaks each line with a neural voice (msedge-tts), stitches the lines together
// with short, even pauses, and writes:
//   public/story/octopus-narration.mp3      the single audio file the player uses
//   src/lib/storyTimings.json               exact start/end of every line, which drives captions and the picture
// NOTE: sends the narration text to Microsoft's online service (same as voiceover.mjs). It is fiction, no user data.
// Needs ffmpeg with libmp3lame: set FFMPEG / FFPROBE, or it uses the copy bundled with Remotion.
//   VOICE=en-US-AvaMultilingualNeural   RATE=-6%
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..', '..');
const bin = path.resolve(here, '..', 'node_modules', '@remotion', 'compositor-win32-x64-msvc');
const FFMPEG = process.env.FFMPEG || path.join(bin, 'ffmpeg.exe');
const FFPROBE = process.env.FFPROBE || path.join(bin, 'ffprobe.exe');
const VOICE = process.env.VOICE || 'en-US-AvaMultilingualNeural';
const RATE = process.env.RATE || '-12%';

const LEAD = 0.35, GAP_LINE = 0.4, GAP_SCENE = 0.85, TAIL = 1.0; // seconds of silence

const narration = JSON.parse(fs.readFileSync(path.join(repo, 'src/lib/storyNarration.json'), 'utf8'));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'story-voice-'));
const run = (bin, args) => execFileSync(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
const duration = (f) => parseFloat(run(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

const tts = new MsEdgeTTS();
await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

function speak(text, file) {
  return new Promise((resolve, reject) => {
    const { audioStream } = tts.toStream(text, { rate: RATE });
    const chunks = [];
    audioStream.on('data', (d) => chunks.push(d));
    audioStream.on('error', reject);
    audioStream.on('close', () => { fs.writeFileSync(file, Buffer.concat(chunks)); resolve(); });
  });
}
function silence(sec, file) {
  run(FFMPEG, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(sec), '-c:a', 'pcm_s16le', file]);
}
const toWav = (mp3, wav) => run(FFMPEG, ['-y', '-i', mp3, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);

const parts = []; // wav files in order
let t = 0;
const timings = { voice: VOICE, rate: RATE, scenes: {} };
let n = 0;
const addSilence = (sec) => { const f = path.join(work, `s${n++}.wav`); silence(sec, f); parts.push(f); t += duration(f); };

addSilence(LEAD);
const ids = Object.keys(narration);
for (let si = 0; si < ids.length; si++) {
  const id = ids[si];
  timings.scenes[id] = [];
  for (let li = 0; li < narration[id].length; li++) {
    const mp3 = path.join(work, `l${n}.mp3`), wav = path.join(work, `l${n++}.wav`);
    await speak(narration[id][li], mp3);
    toWav(mp3, wav);
    const d = duration(wav);
    timings.scenes[id].push({ start: +t.toFixed(3), end: +(t + d).toFixed(3) });
    parts.push(wav);
    t += d;
    console.log(`${id}[${li}] ${d.toFixed(2)}s  ${narration[id][li]}`);
    const last = li === narration[id].length - 1;
    if (!last) addSilence(GAP_LINE);
  }
  addSilence(si === ids.length - 1 ? TAIL : GAP_SCENE);
}

const list = path.join(work, 'list.txt');
fs.writeFileSync(list, parts.map((p) => `file '${path.posix.join(...p.split(path.sep))}'`).join('\n'));
const full = path.join(work, 'full.wav');
run(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', full]);
const outDir = path.join(repo, 'public', 'story');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'octopus-narration.mp3');
run(FFMPEG, ['-y', '-i', full, '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '24000', '-ac', '1', out]);
timings.duration = +duration(out).toFixed(3);
fs.writeFileSync(path.join(repo, 'src/lib/storyTimings.json'), JSON.stringify(timings, null, 2) + '\n');
console.log(`\nwrote ${out} (${timings.duration}s, ${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
