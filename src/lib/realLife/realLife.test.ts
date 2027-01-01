import { describe, expect, it } from 'vitest';
import { dailyIndex, lagosDay } from './daily';
import { MOMENTS } from './realTalk';
import { ROUNDS } from './blunders';

describe('daily pick', () => {
  it('changes at midnight in Lagos, not UTC', () => {
    expect(lagosDay(new Date('2027-01-01T23:30:00Z'))).toBe(lagosDay(new Date('2027-01-02T10:00:00Z')));
  });
  it('walks back through earlier days and wraps', () => {
    expect([0, 1, 2].map((ago) => dailyIndex(8, ago, 9))).toEqual([1, 0, 7]);
  });
});

describe('Real Talk content', () => {
  it('is complete and playable', () => {
    expect(new Set(MOMENTS.map((m) => m.id)).size).toBe(MOMENTS.length);
    for (const m of MOMENTS) {
      expect(m.practise.length).toBeGreaterThanOrEqual(10);
      expect(m.practise.length).toBeLessThanOrEqual(200);
      expect(m.turns).toHaveLength(3);
      for (const turn of m.turns) {
        expect(turn.options).toHaveLength(3);
        // Exactly one reply earns full marks.
        expect(turn.options.filter((x) => x.polite + x.clear + x.english === 6)).toHaveLength(1);
      }
    }
  });
});

describe('Spot the Blunder content', () => {
  it('has mistakes and correct lines in every round', () => {
    expect(new Set(ROUNDS.map((r) => r.id)).size).toBe(ROUNDS.length);
    for (const r of ROUNDS) {
      const wrong = r.lines.filter((l) => l.fix);
      expect(wrong.length).toBeGreaterThan(1);
      expect(wrong.length).toBeLessThan(r.lines.length);
      for (const l of wrong) expect(l.fix !== l.text && !!l.why).toBe(true);
    }
  });
});
