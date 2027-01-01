import { describe, expect, it } from 'vitest';
import { emptyProgress } from '../jamb/progress';
import { daysBetween, taskId, tasksFor, weakTopics } from './plan';

describe('My Study Plan', () => {
  it('counts the days left', () => {
    expect(daysBetween('2026-12-31', '2027-02-01')).toBe(32);
  });
  it('puts unpractised topics first, then the lowest scores', () => {
    const jamb = emptyProgress();
    for (const k of ['comprehension', 'similar', 'opposite', 'gap', 'idiom'] as const) jamb.practice[k] = { sets: 1, right: 9, of: 10 };
    jamb.practice.idiom = { sets: 1, right: 2, of: 10 };
    expect(weakTopics(jamb, 0).slice(0, 2)).toEqual(['oral', 'idiom']);
  });
  it('schedules a paper weekly, and more often near the exam', () => {
    const has = (days: number) => tasksFor('jamb', days, emptyProgress(), '2027-01-01', true).some((t) => t.kind === 'paper');
    expect([has(28), has(27), has(5), has(4)]).toEqual([true, false, true, false]);
  });
  it('gives each goal three different tasks on an ordinary day', () => {
    for (const pro of [true, false]) {
      for (const goal of ['jamb', 'waec', 'school', 'english'] as const) {
        const ids = tasksFor(goal, 30, emptyProgress(), '2027-01-01', pro).map(taskId);
        expect(new Set(ids).size, goal).toBe(3);
      }
    }
  });
  it('never sets JAMB work for someone without Pro', () => {
    const kinds = [28, 5].flatMap((d) => tasksFor('jamb', d, emptyProgress(), '2027-01-01', false).map((t) => t.kind));
    expect(kinds.filter((k) => k === 'topic' || k === 'paper')).toEqual([]);
  });
});
