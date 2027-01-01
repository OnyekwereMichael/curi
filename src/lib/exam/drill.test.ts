import { describe, expect, it } from 'vitest';
import { BANK } from './bank';
import { todaysDrill, weekStart } from './drill';

describe('Exam Drill', () => {
  it('has thirty sound questions of each kind', () => {
    for (const [kind, rows] of Object.entries(BANK)) {
      expect(rows.length, kind).toBe(30);
      expect(new Set(rows.map((r) => r[0])).size, kind).toBe(30);
      for (const r of rows) {
        expect(r.length).toBe(6);
        expect(new Set(r.slice(1, 5)).size, r[0]).toBe(4);
        if (kind === 'gap') expect(r[0]).toContain('___');
        if (kind === 'similar' || kind === 'opposite') expect(r[0]).toMatch(/\b[A-Z]{2,}\b/);
      }
    }
  });
  it('gives ten different questions, the same all day and new the next', () => {
    const today = todaysDrill(20000).map((q) => q.row[0]);
    expect(new Set(today).size).toBe(10);
    expect(todaysDrill(20000).map((q) => q.row[0])).toEqual(today);
    expect(todaysDrill(20001).some((q) => today.includes(q.row[0]))).toBe(false);
  });
  it('starts the week on Monday', () => {
    expect(weekStart('2027-01-03')).toBe('2026-12-28');
    expect(weekStart('2027-01-04')).toBe('2027-01-04');
  });
});
