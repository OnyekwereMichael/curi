/** Word Pot rules, with no React or browser code so they can be tested. All times are in seconds. */
import raw from './levels.generated.json';

export interface Plate { id: string; length: number; golden: boolean; meaning: string }
/** One pot of letters. The last level cooks three in a row. */
export interface Round { letters: string; pepper: string | null; decoy: string | null; plates: Plate[]; bonus: string[] }
export interface Level {
  level: number;
  time: number;
  /** Seconds a correct word cools the pot. */
  cool: number;
  /** Seconds a wrong word costs. */
  penalty: number;
  /** Zero switches a twist off. */
  pepperEvery: number;
  smokeEvery: number;
  oilEvery: number;
  lightsEvery: number;
  lightsFor: number;
  rounds: Round[];
}

export const LEVELS = raw as Level[];

export const PEPPER_PENALTY = 6;
export const COMBO_WINDOW = 8;
export const RESCUE_COST = 30;
export const RESCUE_SECONDS = 5;
export const RESCUE_LIMIT = 3;
/**
 * Coin prices for a single use. Deliberately steep (a level earns roughly 40 to 120 coins), so gem packs stay far
 * the better deal.
 */
export const COIN_PRICE: Record<string, number> = { cool_water: 250, low_fire: 250, big_fan: 200, lantern: 150, second_fire: 400 };
export const COOL_WATER_SECONDS = 20;
export const LOW_FIRE_SECONDS = 15;
export const SECOND_FIRE_SECONDS = 30;
/** Only the first few bonus words add time, so a level cannot be stretched for ever. */
export const BONUS_TIME_LIMIT = 3;
export const BONUS_SECONDS = 2;

export type Helper = 'cool_water' | 'big_fan' | 'lantern' | 'low_fire' | 'second_fire';

export const titleFor = (level: number) =>
  level <= 3 ? 'Small Chop' : level <= 7 ? 'Home Cook' : level <= 11 ? 'Chef' : level <= 19 ? 'Party Chef' : level <= 29 ? 'Chief Cook' : 'Owambe Master';

export const twistsFor = (l: Level): string[] => [
  l.pepperEvery ? 'Pepper' : '',
  l.smokeEvery ? 'Smoke' : '',
  l.oilEvery ? 'Oil' : '',
  l.rounds.some((r) => r.decoy) ? 'Decoy' : '',
  l.lightsEvery ? 'Blackout' : '',
].filter(Boolean);

export function hashWord(level: number, word: string): string {
  let h = 0x811c9dc5;
  for (const c of `pot${level}:${word}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}

export interface Game {
  level: Level;
  round: number;
  timeLeft: number;
  elapsed: number;
  /** Plate id to the word spelled for it, for the pot now on the fire. */
  served: Record<string, string>;
  /** Plate words from pots already finished. */
  finished: string[];
  bonus: string[];
  bonusCount: number;
  coins: number;
  rescues: number;
  combo: number;
  lastHitAt: number;
  pepperLeft: number;
  /** Seconds until the next blackout, and seconds of blackout left. */
  nextDark: number;
  darkLeft: number;
  lowFireLeft: number;
  helpers: Helper[];
  status: 'cooking' | 'served' | 'burnt';
}

export type Outcome =
  | { kind: 'plate'; plate: Plate; combo: number; newPot: boolean }
  | { kind: 'bonus'; seconds: number }
  | { kind: 'repeat' }
  | { kind: 'wrong' }
  | { kind: 'short' };

export function newGame(level: Level, coins: number): Game {
  return {
    level, round: 0, timeLeft: level.time, elapsed: 0, served: {}, finished: [], bonus: [], bonusCount: 0, coins,
    rescues: 0, combo: 0, lastHitAt: -Infinity, pepperLeft: level.pepperEvery, nextDark: level.lightsEvery, darkLeft: 0,
    lowFireLeft: 0, helpers: [], status: 'cooking',
  };
}

export const potOf = (g: Game) => g.level.rounds[g.round];
export const fanned = (g: Game) => g.helpers.includes('big_fan');
export const platesLeft = (g: Game) =>
  g.level.rounds.slice(g.round).reduce((n, r) => n + r.plates.length, 0) - Object.keys(g.served).length;

const burnIfEmpty = (g: Game): Game => (g.timeLeft <= 0 && g.status === 'cooking' ? { ...g, timeLeft: 0, status: 'burnt' } : g);

/** Advances the fire. `pepperFlared` is true on the tick where an unused pepper letter makes it jump. */
export function tick(g: Game, dt: number): { game: Game; pepperFlared: boolean } {
  if (g.status !== 'cooking') return { game: g, pepperFlared: false };
  const { pepperEvery, lightsEvery, lightsFor } = g.level;
  const burn = g.lowFireLeft > 0 ? dt / 2 : dt;
  let timeLeft = g.timeLeft - burn;
  let pepperLeft = g.pepperLeft;
  let pepperFlared = false;
  if (pepperEvery) {
    pepperLeft -= dt;
    if (pepperLeft <= 0) {
      pepperFlared = true;
      pepperLeft = pepperEvery;
      timeLeft -= PEPPER_PENALTY;
    }
  }
  let { nextDark, darkLeft } = g;
  if (lightsEvery && !g.helpers.includes('lantern')) {
    if (darkLeft > 0) darkLeft = Math.max(0, darkLeft - dt);
    else {
      nextDark -= dt;
      if (nextDark <= 0) {
        darkLeft = lightsFor;
        nextDark = lightsEvery;
      }
    }
  }
  return {
    game: burnIfEmpty({ ...g, timeLeft, pepperLeft, nextDark, darkLeft, elapsed: g.elapsed + dt, lowFireLeft: Math.max(0, g.lowFireLeft - dt) }),
    pepperFlared,
  };
}

export function submit(g: Game, word: string): { game: Game; outcome: Outcome } {
  if (g.status !== 'cooking' || word.length < 2) return { game: g, outcome: { kind: 'short' } };
  if (Object.values(g.served).includes(word) || g.bonus.includes(word)) return { game: g, outcome: { kind: 'repeat' } };

  const pot = potOf(g);
  const id = hashWord(g.level.level, word);
  const plate = pot.plates.find((p) => p.id === id);
  if (!plate && !pot.bonus.includes(id)) {
    return { game: burnIfEmpty({ ...g, combo: 0, timeLeft: g.timeLeft - g.level.penalty }), outcome: { kind: 'wrong' } };
  }

  const pepperLeft = pot.pepper && word.includes(pot.pepper) ? g.level.pepperEvery : g.pepperLeft;
  const addTime = (seconds: number) => Math.max(g.timeLeft, Math.min(g.level.time, g.timeLeft + seconds));

  if (!plate) {
    const seconds = g.bonusCount < BONUS_TIME_LIMIT ? BONUS_SECONDS : 0;
    return {
      game: { ...g, pepperLeft, bonus: [...g.bonus, word], bonusCount: g.bonusCount + 1, coins: g.coins + (seconds ? 8 : 2), timeLeft: addTime(seconds) },
      outcome: { kind: 'bonus', seconds },
    };
  }

  const combo = g.elapsed - g.lastHitAt <= COMBO_WINDOW ? g.combo + 1 : 1;
  const served = { ...g.served, [plate.id]: word };
  const next: Game = {
    ...g,
    served,
    combo,
    pepperLeft,
    lastHitAt: g.elapsed,
    coins: g.coins + word.length * Math.min(combo, 3) * 2 + (plate.golden ? 30 : 0),
    timeLeft: addTime(g.level.cool + Math.min(combo - 1, 2)),
  };
  const full = Object.keys(served).length === pot.plates.length;
  const more = g.round + 1 < g.level.rounds.length;
  if (full && more) {
    return {
      game: { ...next, round: g.round + 1, served: {}, bonus: [], finished: [...g.finished, ...Object.values(served)], pepperLeft: g.level.pepperEvery },
      outcome: { kind: 'plate', plate, combo, newPot: true },
    };
  }
  return { game: { ...next, status: full ? 'served' : 'cooking' }, outcome: { kind: 'plate', plate, combo, newPot: false } };
}

/** Spend coins for a few more seconds. Never reveals a letter or a word. */
export function rescue(g: Game): Game {
  if (g.status !== 'cooking' || g.coins < RESCUE_COST || g.rescues >= RESCUE_LIMIT) return g;
  return { ...g, coins: g.coins - RESCUE_COST, rescues: g.rescues + 1, timeLeft: g.timeLeft + RESCUE_SECONDS };
}

export function canUse(g: Game, helper: Helper): boolean {
  // As many as you own. The only refusals are uses that would do nothing and so waste one.
  if (helper === 'second_fire') return g.status === 'burnt';
  if (g.status !== 'cooking') return false;
  if (helper === 'big_fan') return !fanned(g) && !!(g.level.smokeEvery || g.level.oilEvery || potOf(g).decoy);
  if (helper === 'lantern') return !!g.level.lightsEvery && !g.helpers.includes(helper);
  if (helper === 'low_fire') return g.lowFireLeft <= 0;
  return true;
}

export function applyHelper(g: Game, helper: Helper): Game {
  if (!canUse(g, helper)) return g;
  const next: Game = { ...g, helpers: [...g.helpers, helper] };
  if (helper === 'cool_water') next.timeLeft += COOL_WATER_SECONDS;
  if (helper === 'low_fire') next.lowFireLeft = LOW_FIRE_SECONDS;
  if (helper === 'lantern') next.darkLeft = 0;
  if (helper === 'second_fire') {
    next.status = 'cooking';
    next.timeLeft = SECOND_FIRE_SECONDS;
    next.pepperLeft = g.level.pepperEvery;
  }
  return next;
}

/** 1 for serving, 2 with a third of the time left, 3 with half left and no helper. */
export function stars(g: Game): 0 | 1 | 2 | 3 {
  if (g.status !== 'served') return 0;
  const share = g.timeLeft / g.level.time;
  return share >= 0.5 && !g.helpers.length ? 3 : share >= 1 / 3 ? 2 : 1;
}

/** Every plate word of a served level: what the server checks. */
export const servedWords = (g: Game) => [...g.finished, ...Object.values(g.served)];

export const decodeMeaning = (m: string) => new TextDecoder().decode(Uint8Array.from(atob(m), (c) => c.charCodeAt(0)));
