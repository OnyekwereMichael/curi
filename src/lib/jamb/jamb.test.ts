import { describe, expect, it } from 'vitest';
import { paper, practiceSet, TOPICS } from './content';
import { byTopic, certificateNeeds, emptyProgress, weakest } from './progress';

describe('JAMB prep', () => {
  it('builds sound 40-question papers without repeats', () => {
    for (let n = 0; n < 12; n++) {
      const items = paper(n);
      expect(items.length).toBe(40);
      expect(new Set(items.map((i) => i.row[0] + i.passage)).size).toBe(40);
      for (const { row } of items) expect(new Set(row.slice(1, 5)).size, row[0]).toBe(4);
    }
    expect(paper(1)[10].row[0]).not.toBe(paper(0)[10].row[0]);
  });
  it('gives every topic a lesson and a practice set', () => {
    for (const t of TOPICS) {
      expect(t.lesson.length).toBeGreaterThan(2);
      expect(practiceSet(t.key, 0).length).toBe(t.key === 'comprehension' ? 5 : 10);
    }
  });
  it('counts unanswered as wrong and finds the weakest topic', () => {
    const items = practiceSet('oral', 0).concat(practiceSet('idiom', 0));
    const topics = byTopic(items, items.map((i) => (i.topic === 'idiom' ? i.row[1] : undefined)));
    expect(topics.oral).toEqual({ right: 0, of: 10 });
    expect(weakest(topics)).toBe('oral');
  });
  it('asks for every topic and a passed paper before the certificate', () => {
    const p = emptyProgress();
    expect(certificateNeeds(p)).toHaveLength(2);
    for (const t of TOPICS) p.practice[t.key] = { sets: 1, right: 1, of: 10 };
    p.papers.push({ date: '2027-01-01', right: 20, of: 40, topics: {} });
    expect(certificateNeeds(p)).toEqual([]);
  });
});
