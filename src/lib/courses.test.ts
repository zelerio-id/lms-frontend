import { describe, expect, it } from 'vitest';
import { countdown, moved, progressText, quizRulesText, youtubeEmbedUrl, youtubeWatchUrl } from './courses';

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

describe('quiz helpers', () => {
  it('reads the rules out in Indonesian', () => {
    expect(quizRulesText({ passMark: 60, maxAttempts: 3, timeLimitMinutes: 10 })).toBe('Lulus minimal 60%, 3 kesempatan, 10 menit');
    expect(quizRulesText({ passMark: 80, maxAttempts: null, timeLimitMinutes: null })).toBe('Lulus minimal 80%, kesempatan tidak dibatasi');
  });

  it('counts down to the deadline and stops at zero', () => {
    const deadline = '2026-12-14T01:05:00.000Z';
    expect(countdown(deadline, new Date('2026-12-14T01:00:51.000Z').getTime())).toBe('04:09');
    expect(countdown(deadline, new Date('2026-12-14T02:00:00.000Z').getTime())).toBe('00:00');
  });
});

describe('YouTube lessons', () => {
  it('builds the watch and the privacy-enhanced embed address from the stored id', () => {
    expect(youtubeWatchUrl('dQw4w9WgXcQ')).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(youtubeEmbedUrl('dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });
});
