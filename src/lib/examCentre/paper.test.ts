import { describe, expect, it } from 'vitest';
import { mark, newAttempt, SUBJECTS } from './paper';

describe('exam centre', () => {
  it('has four different options and a reason for every question', () => {
    const asks = new Set<string>();
    for (const s of SUBJECTS) {
      for (const rows of Object.values(s.topics)) {
        for (const row of rows) {
          expect(new Set(row.slice(1, 5)).size, row[0]).toBe(4);
          expect(row[5].length, row[0]).toBeGreaterThan(5);
          expect(asks.has(row[0]), `repeated: ${row[0]}`).toBe(false);
          asks.add(row[0]);
        }
      }
    }
  });

  it('sets 40 questions a subject, 30 minutes each', () => {
    const attempt = newAttempt(['english', 'maths', 'biology', 'economics'], 0);
    expect(attempt.questions).toHaveLength(160);
    expect(new Set(attempt.questions.map((q) => q.row[0])).size).toBe(160);
    expect(attempt.endsAt).toBe(120 * 60_000);
  });

  it('marks each subject and names the topics under half', () => {
    const attempt = newAttempt(['maths', 'government']);
    attempt.answers = attempt.questions.map((q) => (q.topic === 'Algebra' ? null : q.row[1]));
    const result = mark(attempt);
    expect(result.subjects.maths).toEqual({ right: 32, of: 40 });
    expect(result.subjects.government).toEqual({ right: 40, of: 40 });
    expect(result.weak).toEqual([{ subject: 'maths', topic: 'Algebra', right: 0, of: 8 }]);
  });
});
