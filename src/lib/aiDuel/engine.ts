/** Solo Word Duel rules: the same "first right answer takes the round", against a computer opponent. */

export const ROUNDS = 5;
export const ROUND_SECONDS = 15;

export type Difficulty = 'easy' | 'medium' | 'hard';

/** How often the computer knows the answer, and how long it takes (seconds). */
export const BOTS: Record<Difficulty, { name: string; blurb: string; accuracy: number; from: number; to: number }> = {
  easy: { name: 'Easy', blurb: 'Takes its time and often slips.', accuracy: 0.55, from: 6, to: 12 },
  medium: { name: 'Medium', blurb: 'A fair fight.', accuracy: 0.75, from: 4, to: 8 },
  hard: { name: 'Hard', blurb: 'Quick, and rarely wrong.', accuracy: 0.92, from: 2, to: 4.5 },
};

export interface WordEntry { word: string; definition: string }
export interface Question { definition: string; answer: string; options: string[] }

const shuffle = <T,>(list: T[], random: () => number) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Up to ROUNDS questions, each with the right word among three others. */
export function makeQuestions(words: WordEntry[], random: () => number = Math.random): Question[] {
  const unique = [...new Map(words.map((w) => [w.word.toLowerCase(), w])).values()];
  if (unique.length < 4) return [];
  return shuffle(unique, random).slice(0, ROUNDS).map((w) => ({
    definition: w.definition,
    answer: w.word,
    options: shuffle([w.word, ...shuffle(unique.filter((o) => o !== w), random).slice(0, 3).map((o) => o.word)], random),
  }));
}

export interface BotTurn { at: number; option: string }

/** Decides when the computer will answer this question, and what it will pick. */
export function botTurn(q: Question, level: Difficulty, random: () => number = Math.random): BotTurn {
  const bot = BOTS[level];
  const at = bot.from + random() * (bot.to - bot.from);
  const wrong = q.options.filter((o) => o !== q.answer);
  const option = random() < bot.accuracy ? q.answer : wrong[Math.floor(random() * wrong.length)];
  return { at, option };
}
