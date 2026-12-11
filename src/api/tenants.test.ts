import { describe, expect, it } from 'vitest';
import { slugify } from './tenants';

describe('slugify', () => {
  it('turns a company name into a slug', () => {
    expect(slugify('  PT Tambang Contoh, Tbk. ')).toBe('pt-tambang-contoh-tbk');
    expect(slugify('Énergie Minérale')).toBe('energie-minerale');
  });

  it('stays within 40 characters without a trailing hyphen', () => {
    const slug = slugify('a'.repeat(39) + ' b');
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith('-')).toBe(false);
  });
});
