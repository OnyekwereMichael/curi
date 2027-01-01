import { describe, expect, it } from 'vitest';
import { emptyProgress } from '../jamb/progress';
import { mergeExams, mergeJamb, mergeMysteries, mergePlan, mergeReading } from './merge';

describe('merging progress from two devices', () => {
  it('keeps the work of both for JAMB and never repeats a paper', () => {
    const paper = { date: '2027-01-01', right: 20, of: 40, topics: { gap: { right: 2, of: 4 } } };
    const remote = { practice: { gap: { right: 3, of: 5, sets: 2 }, idiom: { right: 1, of: 5, sets: 1 } }, papers: [paper] };
    const local = { practice: { gap: { right: 5, of: 5, sets: 1 } }, papers: [{ ...paper }, { ...paper, date: '2027-01-02' }] };
    const merged = mergeJamb(remote, local);
    expect(merged.practice.gap?.sets).toBe(2);
    expect(merged.practice.idiom?.sets).toBe(1);
    expect(merged.papers.map((p) => p.date)).toEqual(['2027-01-01', '2027-01-02']);
    expect(mergeJamb(remote, emptyProgress())).toEqual(remote);
  });

  it('keeps chapters read anywhere', () => {
    expect(mergeReading({ 'a:0': 3 }, { 'a:1': 2 })).toEqual({ 'a:0': 3, 'a:1': 2 });
  });

  it('never un-solves a case or loses clues', () => {
    const merged = mergeMysteries({ one: { solved: true, clues: 1 } }, { one: { solved: false, clues: 3 }, two: { solved: true, clues: 0 } });
    expect(merged).toEqual({ one: { solved: true, clues: 3 }, two: { solved: true, clues: 0 } });
  });

  it('keeps every exam paper once, newest first', () => {
    const paper = (at: number) => ({ at, subjects: {}, weak: [] });
    expect(mergeExams([paper(1), paper(2)], [paper(2), paper(3)]).map((r) => r.at)).toEqual([3, 2, 1]);
  });

  it('takes the newest goal and joins the days finished', () => {
    const old = { goal: 'jamb' as const, date: '2027-03-01', changed: 1, completed: ['2027-01-01'], today: { date: '2027-01-02', tasks: [], ticked: ['talk'] } };
    const fresh = { goal: 'interview' as const, date: '2027-02-01', changed: 2, completed: [] };
    expect(mergePlan(fresh, old)).toMatchObject({ goal: 'interview', completed: ['2027-01-01'], today: undefined });
    expect(mergePlan(null, old)).toBe(old);
    const sameDay = { ...old, today: { ...old.today, ticked: ['drill'] } };
    expect(mergePlan(old, sameDay)?.today?.ticked).toEqual(['talk', 'drill']);
  });
});
