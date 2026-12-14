import { describe, expect, it } from 'vitest';
import { initialsOf } from './initials';

describe('initialsOf', () => {
  it('takes the first and the last word', () => {
    expect(initialsOf('Hendra Saputra')).toBe('HS');
    expect(initialsOf('  budi  agus   santoso ')).toBe('BS');
  });

  it('takes two letters of a single word and copes with an empty name', () => {
    expect(initialsOf('Hendra')).toBe('HE');
    expect(initialsOf('X')).toBe('X');
    expect(initialsOf('   ')).toBe('?');
  });
});
