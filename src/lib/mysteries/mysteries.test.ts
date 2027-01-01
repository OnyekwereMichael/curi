import { describe, expect, it } from 'vitest';
import { EPISODES } from './episodes';
import { lockOf } from './progress';

describe('Curi Mysteries', () => {
  it('has complete, solvable episodes', () => {
    expect(new Set(EPISODES.map((e) => e.id)).size).toBe(EPISODES.length);
    for (const e of EPISODES) {
      expect(e.beats.length, e.id).toBe(3);
      for (const b of e.beats) {
        expect(b.options.length).toBe(3);
        expect(b.options.filter((o) => o.secret).length, `${e.id} ${b.who}`).toBe(1);
      }
      expect(e.suspects).toContain(e.answer);
    }
  });
  it('never puts the colour of the envelope in the player\'s own mouth', () => {
    const asked = EPISODES[0].beats.flatMap((b) => b.options.map((o) => o.text));
    expect(asked.some((t) => /brown/i.test(t))).toBe(false);
  });
  it('gives the first case free and opens the rest in order for Plus', () => {
    const ids = EPISODES.map((e) => e.id);
    expect(lockOf(0, ids, {}, false)).toBe('open');
    expect(lockOf(1, ids, {}, false)).toBe('plus');
    expect(lockOf(1, ids, {}, true)).toBe('earlier');
    expect(lockOf(1, ids, { [ids[0]]: { solved: true, clues: 3 } }, true)).toBe('open');
  });
});
