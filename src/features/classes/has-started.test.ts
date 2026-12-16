import { describe, expect, it } from 'vitest';
import { hasStarted } from './has-started';

describe('hasStarted', () => {
  const start = '2026-12-16T08:00:00Z';
  const at = Date.parse(start);
  it.each([[at - 1, false], [at, true], [at + 1, true]])('at %i is %s', (now, expected) => {
    expect(hasStarted(start, now)).toBe(expected);
  });
});
