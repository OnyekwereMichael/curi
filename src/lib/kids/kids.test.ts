import { describe, expect, it } from 'vitest';
import { addSeconds, addStar, change, mergeKids, newChild, noKids, remove, secondsLeft, shown, type Kids } from './progress';
import { scoreTrace } from './trace';
import { ALL_WORDS, scramble, THEMES } from './words';

const ada = { ...newChild(' Ada ', 7, 1000), id: 'a' };
const family: Kids = { pin: '1234', pinAt: 5, children: [ada] };

describe('kids words', () => {
  it('has unique words and pictures within each theme', () => {
    expect(new Set(ALL_WORDS.map((w) => w.word)).size).toBe(ALL_WORDS.length);
    for (const t of THEMES) expect(new Set(t.words.map((w) => w.picture)).size).toBe(t.words.length);
  });
  it('never hands out letters already in order', () => {
    for (const r of [0, 0.3, 0.999]) expect(scramble('cat', () => r).join('')).not.toBe('cat');
    expect(scramble('book').sort().join('')).toBe('bkoo');
  });
});

describe('kids progress', () => {
  it('counts time against the daily limit', () => {
    const played = addSeconds(ada, 90, '2027-01-01');
    expect(secondsLeft(played, '2027-01-01')).toBe(20 * 60 - 90);
    expect(secondsLeft(played, '2027-01-02')).toBe(20 * 60);
    expect(secondsLeft(addSeconds(played, 9999, '2027-01-01'), '2027-01-01')).toBe(0);
  });
  it('stops at three stars', () => {
    expect([1, 2, 3, 4].reduce((c) => addStar(c, 'dog'), ada).stars.dog).toBe(3);
  });
  it('merges two phones without losing progress', () => {
    const phone = change(family, 'a', (c) => addSeconds(addStar(c, 'dog'), 60, 'd'));
    const tablet = change(family, 'a', (c) => ({ ...addSeconds(addStar(c, 'cat'), 30, 'd'), limit: 45, changed: 2000 }));
    const [child] = mergeKids(tablet, phone).children;
    expect(child.stars).toEqual({ dog: 1, cat: 1 });
    expect(child.days.d).toBe(60);
    expect(child.limit).toBe(45);
  });
  it('keeps a removed child removed, with nothing left about them', () => {
    const merged = mergeKids(family, remove(family, 'a'));
    expect(shown(merged)).toHaveLength(0);
    expect(merged.children[0].name).toBe('');
    expect(shown(mergeKids(remove(family, 'a'), family))).toHaveLength(0);
  });
  it('keeps the newest PIN, and a fresh device takes the saved one', () => {
    expect(mergeKids(family, noKids()).pin).toBe('1234');
    expect(mergeKids(family, { ...family, pin: '', pinAt: 9 }).pin).toBe('');
  });
});

describe('tracing', () => {
  const letter = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  it('passes a careful trace and fails a scribble or a dot', () => {
    expect(scoreTrace(letter, [1, 1, 1, 0, 0, 0, 0, 0, 0, 0]).passed).toBe(true);
    expect(scoreTrace(letter, letter.map(() => 1)).passed).toBe(false);
    expect(scoreTrace(letter, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]).passed).toBe(false);
  });
});
