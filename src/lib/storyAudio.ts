/**
 * Very quiet background music for Story Mode: a slow pad whose chords melt into
 * one another (long attacks and releases, so it never stops or restarts), with a
 * few soft plucks on top. It sits far below the narration and ducks a little more
 * whenever the voice is speaking. Built from Web Audio oscillators, so no audio
 * file ships. In production this is swapped for a licensed track mixed under the
 * voice-over in Remotion.
 */

// Cmaj7 → Am7 → Fmaj7 → G6, voiced low and close.
const CHORDS = [
  [130.81, 164.81, 196.0, 246.94],
  [110.0, 164.81, 196.0, 261.63],
  [87.31, 130.81, 164.81, 220.0],
  [98.0, 146.83, 164.81, 246.94],
];
// C major pentatonic, an octave up; -1 is a rest.
const PLUCKS = [523.25, 659.25, 783.99, 659.25, -1, 587.33, 659.25, -1, 880.0, 783.99, -1, 659.25];

const CHORD_LEN = 8; // seconds per chord
const PLUCK_GAP = 1.6;

/** Overall level of the music. Small on purpose: it should be felt more than heard. */
const LEVEL = 0.12;
/** How far the music dips while someone is speaking (1 = no dip). */
const SPEECH_DUCK = 0.55;

export class StoryAudio {
  private ctx: AudioContext;
  private master: GainNode; // mute + fades
  private duck: GainNode; // dips under speech
  private music: GainNode;
  private echo: DelayNode;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextChord = 0;
  private nextPluck = 0;
  private chordIdx = 0;
  private pluckIdx = 0;
  private closed = false;
  private muted = false;

  constructor() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.duck = this.ctx.createGain();
    this.duck.gain.value = 1;
    this.music = this.ctx.createGain();
    this.music.gain.value = LEVEL;
    this.music.connect(this.duck);
    this.duck.connect(this.master);
    this.master.connect(this.ctx.destination);

    // a soft, dark echo gives the pad some room
    this.echo = this.ctx.createDelay(1);
    this.echo.delayTime.value = 0.36;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.35;
    const tone = this.ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1400;
    this.echo.connect(tone);
    tone.connect(feedback);
    feedback.connect(this.echo);
    tone.connect(this.music);
  }

  /** Must be called from a user gesture. Fades in slowly. */
  start() {
    void this.ctx.resume();
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 1, now + 3);
    this.nextChord = now + 0.1;
    this.nextPluck = now + 3.5;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), 250);
  }

  pause() {
    void this.ctx.suspend();
  }

  resume() {
    if (!this.closed) void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.closed) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.15);
  }

  /** Dip a little while the narrator speaks. */
  setSpeaking(speaking: boolean) {
    if (this.closed) return;
    this.duck.gain.setTargetAtTime(speaking ? SPEECH_DUCK : 1, this.ctx.currentTime, 0.3);
  }

  /** Fade out, then release the audio device. */
  stop() {
    if (this.closed) return;
    this.closed = true;
    if (this.timer) clearInterval(this.timer);
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 1.2);
    void this.ctx.resume();
    setTimeout(() => void this.ctx.close(), 1400);
  }

  /* ─── internals ─── */

  private schedule() {
    const horizon = this.ctx.currentTime + 1.5;
    while (this.nextChord < horizon) {
      this.pad(CHORDS[this.chordIdx++ % CHORDS.length], this.nextChord);
      this.nextChord += CHORD_LEN;
    }
    while (this.nextPluck < horizon) {
      const f = PLUCKS[this.pluckIdx++ % PLUCKS.length];
      if (f > 0) this.pluck(f, this.nextPluck);
      this.nextPluck += PLUCK_GAP;
    }
  }

  private pad(freqs: number[], at: number) {
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 8;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.1, at + 3);
      g.gain.setValueAtTime(0.1, at + CHORD_LEN - 0.5);
      g.gain.linearRampToValueAtTime(0, at + CHORD_LEN + 3.5);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.music);
      g.connect(this.echo);
      osc.start(at);
      osc.stop(at + CHORD_LEN + 3.7);
    }
  }

  private pluck(freq: number, at: number) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.09, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 2);
    osc.connect(g);
    g.connect(this.music);
    g.connect(this.echo);
    osc.start(at);
    osc.stop(at + 2.1);
  }
}
