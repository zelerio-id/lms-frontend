import { describe, expect, it } from 'vitest';
import { categoryLabel, durationText, parseReminderDays, remindersText } from './credential-types';

describe('durationText', () => {
  it('says years when whole, months otherwise, and no expiry for null', () => {
    expect(durationText(12)).toBe('1 tahun');
    expect(durationText(24)).toBe('2 tahun');
    expect(durationText(18)).toBe('18 bulan');
    expect(durationText(1)).toBe('1 bulan');
    expect(durationText(null)).toBe('Tanpa kedaluwarsa');
  });
});

describe('remindersText', () => {
  it('lists the days or says there are none', () => {
    expect(remindersText([30, 14, 7])).toBe('30, 14, 7 hari sebelum');
    expect(remindersText([])).toBe('Tanpa pengingat');
  });
});

describe('parseReminderDays', () => {
  it('reads commas, spaces and semicolons, each day once, largest first', () => {
    expect(parseReminderDays('7, 30 14;7')).toEqual([30, 14, 7]);
    expect(parseReminderDays('')).toEqual([]);
  });
  it('refuses anything that is not a whole number of days from 1 to 365', () => {
    for (const bad of ['0', '366', '1.5', '-3', 'abc', '30, x', '1 2 3 4 5 6 7 8 9 10 11']) {
      expect(parseReminderDays(bad)).toBeNull();
    }
  });
});

describe('categoryLabel', () => {
  it('labels known categories and shows an unknown one as is', () => {
    expect(categoryLabel('REGULATOR_CARD')).toBe('Kartu regulator');
    expect(categoryLabel('NEW_ONE')).toBe('NEW_ONE');
  });
});
