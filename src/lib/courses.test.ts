import { describe, expect, it } from 'vitest';
import { moved, progressText } from './courses';

describe('moved', () => {
  it('moves an item up or down by one and leaves the ends alone', () => {
    expect(moved(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moved(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moved(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
  it('does not change the list it was given', () => {
    const list = ['a', 'b'];
    moved(list, 0, 1);
    expect(list).toEqual(['a', 'b']);
  });
});

describe('progressText', () => {
  it('says how far along a worker is', () => {
    expect(progressText(2, 5)).toBe('2 dari 5 pelajaran');
  });
});
