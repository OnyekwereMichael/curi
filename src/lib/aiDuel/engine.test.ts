import { describe, expect, it } from 'vitest';
import { BOTS, ROUNDS, botTurn, makeQuestions } from './engine';

const words = Array.from({ length: 20 }, (_, i) => ({ word: `word${i}`, definition: `meaning ${i}` }));

describe('solo word duel', () => {
  it('makes five different questions, each with four choices including the answer', () => {
    const qs = makeQuestions(words);
    expect(qs).toHaveLength(ROUNDS);
    expect(new Set(qs.map((q) => q.answer)).size).toBe(ROUNDS);
    for (const q of qs) {
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });

  it('gives no game when there are too few words', () => {
    expect(makeQuestions(words.slice(0, 3))).toEqual([]);
  });

  it('answers inside its time range, right or wrong by its accuracy', () => {
    const q = makeQuestions(words)[0];
    const sure = botTurn(q, 'hard', () => 0);
    expect(sure).toEqual({ at: BOTS.hard.from, option: q.answer });
    expect(botTurn(q, 'easy', () => 0.99).option).not.toBe(q.answer);
  });
});
