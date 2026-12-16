import { expect, test } from 'vitest';
import { matchesSearch } from './search';

test('matches words in any order, across fields, ignoring case', () => {
  const texts = ['Induksi Keselamatan', 'Site Antang', null];
  expect(matchesSearch('', texts)).toBe(true);
  expect(matchesSearch('  antang INDUK ', texts)).toBe(true);
  expect(matchesSearch('induksi pelabuhan', texts)).toBe(false);
});
