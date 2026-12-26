import {describe, expect, it} from 'vitest';
import {WHEN_MAX_CHARS, whenNote} from './storyTime';

describe('whenNote', () => {
  it('keeps the author\'s words and says nothing when empty', () => {
    expect(whenNote('  three days\nlater ')).toBe(' (when: three days later)');
    expect(whenNote('  ')).toBe('');
    expect(whenNote(undefined)).toBe('');
  });

  it('shortens very long text', () => {
    expect(whenNote('x'.repeat(WHEN_MAX_CHARS + 50))).toBe(` (when: ${'x'.repeat(WHEN_MAX_CHARS)}…)`);
  });
});
