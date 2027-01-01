import { describe, expect, it } from 'vitest';
import { feature, featuresIn, includes } from './features';

describe('paid features', () => {
  it('gives each plan everything below it', () => {
    expect(featuresIn('plus').map((f) => f.id)).toEqual(['snap', 'plan']);
    expect(featuresIn('pro').map((f) => f.id)).toEqual(['snap', 'plan', 'jamb', 'exams']);
    expect(featuresIn('max')).toHaveLength(7);
  });
  it('locks what a plan does not reach', () => {
    expect(includes(null, 'plus')).toBe(false);
    expect(includes('plus', feature('jamb').tier)).toBe(false);
    expect(includes('pro', feature('tutor').tier)).toBe(false);
    expect(includes('max', feature('snap').tier)).toBe(true);
  });
});
