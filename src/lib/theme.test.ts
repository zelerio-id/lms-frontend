import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_KEY, readTheme, resolveTheme, writeTheme } from './theme';

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('resolveTheme', () => {
  it('keeps an explicit choice whatever the system says', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('follows the system for "system"', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
});

describe('readTheme and writeTheme', () => {
  it('round-trips a choice and forgets "system"', () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);

    writeTheme('dark');
    expect(storage.data.get(THEME_KEY)).toBe('dark');
    expect(readTheme()).toBe('dark');

    writeTheme('system');
    expect(storage.data.has(THEME_KEY)).toBe(false);
    expect(readTheme()).toBe('system');
  });

  it('treats junk in storage as "system"', () => {
    const storage = fakeStorage();
    storage.setItem(THEME_KEY, 'purple');
    vi.stubGlobal('localStorage', storage);
    expect(readTheme()).toBe('system');
  });

  it('survives storage that throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    expect(readTheme()).toBe('system');
    expect(() => writeTheme('dark')).not.toThrow();
  });
});
