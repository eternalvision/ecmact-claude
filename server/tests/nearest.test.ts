import { nearest } from '#server/nearest';
import { describe, expect, it } from 'vitest';

describe('nearest', () => {
  const names = ['signal', 'computed', 'effect', 'show', 'match', 'each', 'mount', 'untracked'];

  it('returns the closest names first, five at most', () => {
    expect(nearest(names, 'signl')).toHaveLength(5);
    expect(nearest(names, 'signl')[0]).toBe('signal');
  });

  it('counts a name inside the word as close', () => {
    expect(nearest(names, 'useSignal', 1)).toEqual(['signal']);
  });

  it('breaks ties by name and takes fewer when there are fewer', () => {
    expect(nearest(['b', 'a'], 'c')).toEqual(['a', 'b']);
    expect(nearest([], 'x')).toEqual([]);
  });
});
