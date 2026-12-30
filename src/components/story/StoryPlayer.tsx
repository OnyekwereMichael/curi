import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { Check, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { cn } from '../../lib/utils';
import { StoryAudio } from '../../lib/storyAudio';
import { useAuth } from '../../contexts/AuthContext';
import { getOfflineStoryAudioUrl } from '../../lib/offlineCache';
import {
  CUES,
  DURATION,
  FACT,
  GUESS_OPTIONS,
  HEART_COUNT,
  NARRATION_URL,
  OCTOPUS_SCENES,
} from '../../lib/storyVideo';
import { SCENE_COMPONENTS } from './StoryScenes';
import { GazeContext, SayContext } from './storyContext';

const sceneAt = (t: number) => {
  const i = OCTOPUS_SCENES.findIndex((s) => t >= s.start && t < s.end);
  return i === -1 ? OCTOPUS_SCENES.length - 1 : i;
};
const fmt = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

const REVEAL = OCTOPUS_SCENES.findIndex((s) => s.id === 'reveal');
/** The guessing chips open with the question and close when the answer arrives. */
const GUESS_OPEN = CUES.find((c) => c.scene === 0 && c.line === 1)!.tStart - 0.2;
const GUESS_CLOSE = OCTOPUS_SCENES[REVEAL].start;

interface Bubble {
  id: number;
  text: string;
  x: number;
  y: number;
}

/**
 * Preview player for a Story Mode video.
 *
 * The narration is one continuous voice-over file and it is the clock: the
 * picture, captions and every animation are placed from the file's own timings,
 * so they cannot drift from the voice. Viewers can tap characters, guess the
 * answer before it is revealed, and take a one-question recall check at the end.
 */
export function StoryPlayer({ className }: { className?: string }) {
  const { user } = useAuth();
  const [audioSrc, setAudioSrc] = useState(NARRATION_URL);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [recall, setRecall] = useState<number | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [run, setRun] = useState(0); // bumps whenever a scene must replay from its start

  const box = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const tRef = useRef(0);
  const audioOk = useRef(true);
  const music = useRef<StoryAudio | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // eyes follow the pointer
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sx = useSpring(gx, { stiffness: 220, damping: 22 });
  const sy = useSpring(gy, { stiffness: 220, damping: 22 });
  const smoothGaze = useMemo(() => ({ x: sx, y: sy }), [sx, sy]);

  const ended = t >= DURATION - 0.02;
  const index = sceneAt(t);
  const scene = OCTOPUS_SCENES[index];
  const SceneArt = SCENE_COMPONENTS[scene.id];
  const cue = CUES.find((c) => c.scene === index && t >= c.tStart - 0.15 && t < c.tEnd + 0.4);
  const captionLine = cue?.line ?? -1;

  /* ─── Curi Plus offline mode: use the downloaded narration while there's no connection ─── */
  useEffect(() => {
    if (!user || navigator.onLine) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    getOfflineStoryAudioUrl(user.id).then((url) => {
      if (cancelled || !url) return;
      objectUrl = url;
      setAudioSrc(url);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user]);

  /* ─── clock: the voice-over file leads ─── */

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const el = audio.current;
      const next = audioOk.current && el ? el.currentTime : tRef.current + dt;
      if (next >= DURATION - 0.02 || (audioOk.current && el?.ended)) {
        tRef.current = DURATION;
        setT(DURATION);
        setPlaying(false);
        music.current?.stop();
        music.current = null;
        return;
      }
      music.current?.setSpeaking(CUES.some((c) => next >= c.tStart && next < c.tEnd));
      tRef.current = next;
      setT(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const el = audio.current;
    return () => {
      el?.pause();
      music.current?.stop();
    };
  }, []);

  /* ─── controls ─── */

  const playFrom = (time: number) => {
    const el = audio.current;
    tRef.current = time;
    setT(time);
    setRun((r) => r + 1);
    setStarted(true);
    setPlaying(true);
    if (!music.current) {
      music.current = new StoryAudio(); // created inside the tap, as browsers require
      music.current.setMuted(muted);
      music.current.start();
    } else {
      music.current.resume();
    }
    if (el && audioOk.current) {
      el.currentTime = time;
      el.muted = muted;
      el.play().catch(() => {
        audioOk.current = false; // blocked or missing: fall back to a silent clock
      });
    }
  };

  const toggle = () => {
    if (ended) {
      setGuess(null);
      setRecall(null);
      playFrom(0);
    } else if (!started) {
      playFrom(0);
    } else if (playing) {
      audio.current?.pause();
      music.current?.pause();
      setPlaying(false);
    } else {
      // animations cannot be paused mid-shot, so resuming replays the current shot from its first word
      playFrom(OCTOPUS_SCENES[sceneAt(tRef.current)].start);
    }
  };

  const seek = (i: number) => {
    if (ended) setRecall(null);
    playFrom(OCTOPUS_SCENES[i].start + 0.01);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audio.current) audio.current.muted = next;
    music.current?.setMuted(next);
  };

  /* ─── interaction ─── */

  const say = (text: string, from: Element) => {
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    const r = from.getBoundingClientRect();
    const x = Math.min(b.width - 70, Math.max(70, r.left + r.width / 2 - b.left));
    const y = Math.max(90, r.top - b.top - 6);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    setBubble({ id: Date.now(), text, x, y });
    bubbleTimer.current = setTimeout(() => setBubble(null), 1700);
  };

  const look = (e: React.PointerEvent) => {
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    gx.set(((e.clientX - b.left) / b.width - 0.5) * 7);
    gy.set(((e.clientY - b.top) / b.height - 0.5) * 7);
  };

  const guessOpen = started && t >= GUESS_OPEN && t < GUESS_CLOSE;
  const showResult = guess !== null && t >= GUESS_CLOSE && !ended;
  const correct = guess === HEART_COUNT;

  const segmentFill = useMemo(
    () => OCTOPUS_SCENES.map((s) => Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)))),
    [t]
  );

  return (
    <div className={cn('relative w-full max-w-[340px] mx-auto', className)}>
      <audio
        ref={audio}
        src={audioSrc}
        preload="auto"
        onError={() => {
          audioOk.current = false;
        }}
      />
      <div
        ref={box}
        onPointerMove={look}
        onPointerDown={look}
        className="relative aspect-[9/16] w-full overflow-hidden rounded-sheet bg-night shadow-raised ring-1 ring-ink-900/10 select-none touch-manipulation"
        role="group"
        aria-label={`Story preview: ${FACT.statement}`}
      >
        {/* art */}
        <GazeContext.Provider value={smoothGaze}>
          <SayContext.Provider value={say}>
            <AnimatePresence initial={false}>
              <motion.div
                key={`${scene.id}-${run}`}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: 'easeInOut' }}
              >
                <SceneArt />
              </motion.div>
            </AnimatePresence>
          </SayContext.Provider>
        </GazeContext.Provider>

        {/* legibility scrims (never block taps) */}
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

        {/* segmented progress */}
        <div className="absolute top-3 inset-x-3 flex gap-1 z-10">
          {OCTOPUS_SCENES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => seek(i)}
              aria-label={`Go to scene ${i + 1}: ${s.beat}`}
              className="flex-1 h-5 flex items-center group focus-visible:outline-none"
            >
              <span className="block w-full h-[3px] rounded-full bg-white/30 overflow-hidden group-focus-visible:ring-2 group-focus-visible:ring-white">
                <span className="block h-full bg-white origin-left" style={{ transform: `scaleX(${segmentFill[i]})` }} />
              </span>
            </button>
          ))}
        </div>

        {/* on-screen text */}
        {started && (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${scene.id}-${run}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              transition={{ delay: scene.onScreenAt, duration: 0.5 }}
              className="absolute inset-x-5 top-12 z-10 flex justify-center pointer-events-none"
            >
              {scene.isFactShot ? (
                <div className="rounded-card bg-cream text-ink-900 px-4 py-3 text-center shadow-raised border-2 border-gold-500 max-w-full">
                  <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-gold-700 font-ui">Fact</p>
                  <p className="font-display font-bold text-[22px] leading-tight text-night">{scene.onScreen}</p>
                </div>
              ) : (
                <p className="font-display font-bold text-[22px] leading-tight text-cream text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                  {scene.onScreen}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* the guessing game */}
        <AnimatePresence>
          {guessOpen && (
            <motion.div
              key="guess"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-x-4 top-[8.4rem] z-10 flex flex-col items-center gap-1.5"
              role="group"
              aria-label="Your guess: how many hearts?"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                {guess === null ? 'Tap your guess' : 'Locked in. Let’s see…'}
              </p>
              <div className="flex gap-2">
                {GUESS_OPTIONS.map((n) => {
                  const chosen = guess === n;
                  return (
                    <button
                      key={n}
                      onClick={() => setGuess(n)}
                      aria-pressed={chosen}
                      className={cn(
                        'w-12 h-12 rounded-full font-display text-xl font-bold transition-all duration-200 shadow-card',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                        chosen ? 'bg-gold-500 text-night scale-110' : 'bg-cream/95 text-night hover:scale-105 active:scale-95',
                        guess !== null && !chosen && 'opacity-45'
                      )}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
          {showResult && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: scene.id === 'reveal' ? 1.4 : 0.2, type: 'spring', stiffness: 220, damping: 16 }}
              className="absolute inset-x-6 top-[9.9rem] z-10 flex justify-center pointer-events-none"
            >
              <span className={cn('rounded-full px-3.5 py-1.5 text-xs font-bold font-ui shadow-card', correct ? 'bg-gold-500 text-night' : 'bg-cream text-night')}>
                {correct ? `You guessed ${guess}. Nailed it!` : `You guessed ${guess}. Now you know: ${HEART_COUNT}.`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* tap reactions */}
        <AnimatePresence>
          {bubble && (
            <motion.div
              key={bubble.id}
              initial={{ opacity: 0, scale: 0.5, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              style={{ left: bubble.x, top: bubble.y }}
              className="absolute z-20 -translate-x-1/2 -translate-y-full pointer-events-none"
            >
              <div className="relative rounded-2xl bg-white px-3 py-1.5 text-[13px] font-bold text-night font-ui shadow-raised whitespace-nowrap">
                {bubble.text}
                <span className="absolute left-1/2 -bottom-1 w-2.5 h-2.5 -translate-x-1/2 rotate-45 bg-white" aria-hidden="true" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* captions */}
        <div className="absolute inset-x-5 bottom-16 z-10 min-h-[56px] flex items-end justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            {started && captionLine >= 0 && (
              <motion.p
                key={`${scene.id}-${captionLine}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="text-center text-[15px] leading-snug font-semibold text-cream font-ui [text-wrap:balance] drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]"
              >
                {scene.narration[captionLine]}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* controls */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label={ended ? 'Replay' : playing ? 'Pause' : 'Play'}
            className="w-10 h-10 rounded-full bg-cream text-night flex items-center justify-center shadow-card hover:scale-105 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {ended ? <RotateCcw size={18} /> : playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
          </button>
          <span className="text-[11px] font-utility text-cream/80 tabular-nums">
            {fmt(t)} / {fmt(DURATION)}
          </span>
          <div className="flex-1" />
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Turn the sound on' : 'Mute the sound'}
            aria-pressed={muted}
            className={cn(
              'h-10 pl-3 pr-3.5 rounded-full flex items-center gap-1.5 text-xs font-semibold font-ui transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
              muted ? 'bg-white/15 text-cream hover:bg-white/25' : 'bg-cream text-night'
            )}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {muted ? 'Sound off' : 'Sound on'}
          </button>
        </div>

        {/* start screen */}
        {!started && (
          <button
            onClick={toggle}
            aria-label="Play the story with sound"
            className="absolute inset-0 z-[15] flex flex-col items-center justify-center gap-4 bg-night/55 backdrop-blur-[2px] focus-visible:outline-none"
          >
            <span className="w-20 h-20 rounded-full bg-cream text-night flex items-center justify-center shadow-raised hover:scale-105 transition-transform">
              <Play size={34} fill="currentColor" className="ml-1.5" />
            </span>
            <span className="text-cream text-center px-8">
              <span className="block font-display font-bold text-xl leading-tight">Pip’s Reef Check-up</span>
              <span className="block mt-1 text-xs text-cream/80 font-ui">Tap to play with sound. Tap the characters, and make a guess.</span>
            </span>
          </button>
        )}

        {/* paused */}
        {started && !playing && !ended && (
          <button
            onClick={toggle}
            aria-label="Resume"
            className="absolute inset-0 z-[5] flex items-center justify-center bg-black/25 backdrop-blur-[1px] focus-visible:outline-none"
          >
            <span className="w-16 h-16 rounded-full bg-cream/95 text-night flex items-center justify-center shadow-raised">
              <Play size={28} fill="currentColor" className="ml-1" />
            </span>
          </button>
        )}

        {/* end card: recall check */}
        <AnimatePresence>
          {ended && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 px-6 bg-night/90 backdrop-blur-sm text-center"
            >
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-gold-500">You learned</p>
                <p className="mt-1 font-display font-bold text-2xl leading-tight text-cream">{FACT.statement}</p>
                {guess !== null && (
                  <p className="mt-2 text-xs text-cream/75 font-ui">{correct ? `You guessed ${guess} at the start. Nice one.` : `You guessed ${guess} at the start. Now you know.`}</p>
                )}
              </div>

              <div className="w-full rounded-card bg-white/10 p-4">
                <p className="text-sm font-semibold text-cream font-ui">Quick check: how many hearts push blood through the gills?</p>
                <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Quick check answers">
                  {[1, 2, 3].map((n) => {
                    const picked = recall === n;
                    const right = n === 2;
                    return (
                      <button
                        key={n}
                        disabled={recall !== null}
                        onClick={() => setRecall(n)}
                        className={cn(
                          'w-12 h-12 rounded-full font-display text-xl font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                          recall === null && 'bg-cream text-night hover:scale-105 active:scale-95',
                          recall !== null && right && 'bg-gold-500 text-night',
                          recall !== null && !right && picked && 'bg-ember-500 text-white',
                          recall !== null && !right && !picked && 'bg-white/10 text-cream/50'
                        )}
                      >
                        {recall !== null && right ? <Check size={22} className="mx-auto" /> : n}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 min-h-[2.5rem] text-xs leading-5 text-cream/85 font-ui" aria-live="polite">
                  {recall === null ? 'Pick one.' : recall === 2 ? 'Yes! Two for the gills, one for the body.' : 'Not quite: two push blood through the gills, and the third serves the body.'}
                </p>
              </div>

              <button
                onClick={toggle}
                className="inline-flex items-center gap-2 rounded-full bg-cream text-night px-5 py-2.5 text-sm font-semibold font-ui shadow-card hover:scale-105 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <RotateCcw size={16} /> Watch again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
