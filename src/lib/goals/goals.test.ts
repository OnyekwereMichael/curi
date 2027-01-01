import { describe, expect, it } from 'vitest';
import { DAYS, PACKS, WORDS_PER_DAY } from './packs';
import { blank, canDoDay, gapOptions, lagosDate, wordsForDay } from './progress';

describe('Goal Pack content', () => {
  it.each(PACKS)('$title has 30 full days that can be practised', (pack) => {
    expect(pack.words).toHaveLength(DAYS * WORDS_PER_DAY);
    expect(new Set(pack.words.map((w) => w.word)).size).toBe(pack.words.length);
    expect(pack.lines.length).toBeGreaterThanOrEqual(8);
    for (const w of pack.words) {
      expect(w.meaning, w.word).toBeTruthy();
      expect(blank(w), w.word).toContain('_____');
      expect(new Set(gapOptions(pack, w)).size, w.word).toBe(3);
      expect(gapOptions(pack, w)).toContain(w.word);
    }
    expect(wordsForDay(pack, DAYS)).toHaveLength(WORDS_PER_DAY);
  });
});

describe('daily pacing', () => {
  it('allows one new day per Lagos date', () => {
    expect(canDoDay(null, '2027-01-02')).toBe(true);
    expect(canDoDay('2027-01-01', '2027-01-02')).toBe(true);
    expect(canDoDay('2027-01-02', '2027-01-02')).toBe(false);
    expect(lagosDate(new Date('2027-01-01T23:30:00Z'))).toBe('2027-01-02');
  });
});
