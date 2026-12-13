import narration from './storyNarration.json';
import timings from './storyTimings.json';

/**
 * Story Mode — content for the "fact as a short story video" feature.
 *
 * The narration is one real voice-over file (public/story/octopus-narration.mp3).
 * storyTimings.json holds the exact start and end of every spoken line in that
 * file, and EVERYTHING here (scene lengths, captions, when each animation
 * fires) is derived from those numbers, so picture and voice cannot drift.
 * Regenerate both with docs/video/remotion/scripts/story-voice.mjs.
 *
 * Claim audit: the only real-world claims are in ALLOWED_CLAIMS. Everything
 * else (a starfish doctor, a crab in sunglasses) is plainly fictional, and the
 * plot never implies the hearts cause an outcome.
 */

export type SceneId = 'hook' | 'setup' | 'listen' | 'reveal' | 'payoff' | 'recap';

export interface Scene {
  id: SceneId;
  beat: 'Hook' | 'Story' | 'Fact reveal' | 'Recap';
  start: number; // seconds on the shared timeline
  end: number;
  /** Spoken lines, in order. */
  narration: string[];
  /** Text burned into the frame. */
  onScreen: string;
  /** Seconds into the shot when the on-screen text appears. */
  onScreenAt: number;
  /** The shots that state the fact outright. */
  isFactShot?: boolean;
}

export const FACT = {
  topic: 'Animals',
  statement: 'Octopuses have three hearts.',
  detail:
    'Two hearts pump blood through the gills. The third pumps it around the rest of the body.',
};

/** The only real-world statements the story may make (the "fact contract"). */
export const ALLOWED_CLAIMS = [
  'Octopuses have three hearts.',
  'Two of the hearts pump blood through the gills.',
  'The third heart pumps blood around the rest of the body.',
];

export const NARRATION_URL = '/story/octopus-narration.mp3';

/** How many hearts an octopus has, and the choices offered in the guessing game. */
export const HEART_COUNT = 3;
export const GUESS_OPTIONS = [1, 2, 3, 8];

type Def = Omit<Scene, 'start' | 'end' | 'narration' | 'onScreenAt'> & { onScreenAt: [line: number, frac: number] };

const DEFS: Def[] = [
  { id: 'hook', beat: 'Hook', onScreen: 'How many hearts does an octopus have?', onScreenAt: [1, 0] },
  { id: 'setup', beat: 'Story', onScreen: 'The Reef Check-up', onScreenAt: [0, 0] },
  { id: 'listen', beat: 'Story', onScreen: 'Beat… beat… a third?', onScreenAt: [1, 0] },
  { id: 'reveal', beat: 'Fact reveal', onScreen: 'Octopuses have three hearts', onScreenAt: [0, 0.5], isFactShot: true },
  { id: 'payoff', beat: 'Story', onScreen: 'All healthy!', onScreenAt: [0, 0.3] },
  { id: 'recap', beat: 'Recap', onScreen: '3 hearts · 2 gills · 1 body', onScreenAt: [0, 0.3], isFactShot: true },
];

export const DURATION: number = timings.duration;

export interface Cue {
  scene: number;
  /** Line number inside its scene. */
  line: number;
  tStart: number;
  tEnd: number;
}

const lineTimes = (id: SceneId) => timings.scenes[id] as { start: number; end: number }[];

/** Scenes are contiguous: a cut lands just before each scene's first spoken line. */
const LEAD_IN = 0.45;
const sceneStarts = DEFS.map((d, i) => (i === 0 ? 0 : lineTimes(d.id)[0].start - LEAD_IN));

export const OCTOPUS_SCENES: Scene[] = DEFS.map((d, i) => {
  const start = sceneStarts[i];
  return {
    ...d,
    start,
    end: i === DEFS.length - 1 ? DURATION : sceneStarts[i + 1],
    narration: narration[d.id],
    onScreenAt: Math.max(0.2, at(d.id, d.onScreenAt[0], d.onScreenAt[1], start)),
  };
});

export const CUES: Cue[] = DEFS.flatMap((d, scene) =>
  lineTimes(d.id).map((t, line) => ({ scene, line, tStart: t.start, tEnd: t.end }))
);

function at(id: SceneId, line: number, frac: number, sceneStart: number): number {
  const t = lineTimes(id)[line];
  return t.start + frac * (t.end - t.start) - sceneStart;
}

/**
 * Seconds from the start of a shot to a moment inside one of its spoken lines
 * (frac 0 = the line begins, 1 = it ends). Animations use this so they land on the words.
 */
export function cueAt(id: SceneId, line: number, frac = 0): number {
  const s = OCTOPUS_SCENES.find((x) => x.id === id)!;
  return Math.max(0, at(id, line, frac, s.start));
}

export interface StoryStyle {
  id: 'adventure' | 'comedy' | 'mystery';
  name: string;
  tagline: string;
  tone: string;
  hookExample: string;
  playable: boolean;
}

export const STORY_STYLES: StoryStyle[] = [
  {
    id: 'adventure',
    name: 'Adventure',
    tagline: 'A small hero, a big question.',
    tone: 'Warm, gentle, curious. The fact is the answer the hero finds.',
    hookExample: 'Meet Pip, a little octopus with a check-up today. But first, a question…',
    playable: true,
  },
  {
    id: 'comedy',
    name: 'Comedy',
    tagline: 'Something goes wrong, funnily.',
    tone: 'Deadpan narrator, visual gags. The fact is the punchline or the fix.',
    hookExample: 'Pip has been told she has a heart problem. She has three of them.',
    playable: false,
  },
  {
    id: 'mystery',
    name: 'Mystery',
    tagline: 'Clues first, answer last.',
    tone: 'Hushed, curious, a slow reveal. The fact is the answer to the case.',
    hookExample: 'Case file: the octopus nobody could find a pulse on.',
    playable: false,
  },
];
