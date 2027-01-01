import { describe, expect, it } from 'vitest';
import { BOOKS } from './books';

describe('Reading Room', () => {
  it('has complete chapters whose hard words are really in the text', () => {
    expect(new Set(BOOKS.map((b) => b.id)).size).toBe(BOOKS.length);
    for (const book of BOOKS) {
      for (const c of book.chapters) {
        const text = `${book.blurb} ${c.paragraphs.join(' ')}`.toLowerCase();
        for (const [word] of c.words) expect(text, `${book.id}: ${word}`).toContain(word.toLowerCase());
        expect(c.questions.length).toBe(3);
        for (const q of c.questions) expect(new Set(q.slice(1, 5)).size, q[0]).toBe(4);
        expect(c.summary.length).toBeGreaterThan(20);
      }
    }
  });
});
