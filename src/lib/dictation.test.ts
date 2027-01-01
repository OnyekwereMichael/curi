import { describe, expect, it } from 'vitest';
import { addSpoken, dictationProblem } from './dictation';

describe('dictation', () => {
  it('adds speech after typed text and respects the limit', () => {
    expect(addSpoken('', ' hello there ', 300)).toBe('hello there');
    expect(addSpoken('Good morning.', 'I am here', 300)).toBe('Good morning. I am here');
    expect(addSpoken('abc', 'defgh', 6)).toBe('abc de');
  });
  it('says nothing when the learner stops it themselves', () => {
    expect(dictationProblem('aborted')).toBeNull();
    expect(dictationProblem('not-allowed')).toContain('microphone');
  });
});
