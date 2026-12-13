import { describe, expect, it } from 'vitest';
import { isActive } from './nav-group';
import { initials } from './nav-user';

describe('isActive', () => {
  it('matches home only on home', () => {
    expect(isActive('/', { url: '/' })).toBe(true);
    expect(isActive('/courses', { url: '/' })).toBe(false);
  });

  it("matches a Tenant's overview only on itself, so it is not lit on its other pages", () => {
    expect(isActive('/tenants/a', { url: '/tenants/a' })).toBe(true);
    expect(isActive('/tenants/a/persons', { url: '/tenants/a' })).toBe(false);
    expect(isActive('/tenants/a/persons', { url: '/tenants/a/persons' })).toBe(true);
  });

  it('matches a link and the pages beneath it, not a sibling with the same prefix', () => {
    expect(isActive('/courses', { url: '/courses' })).toBe(true);
    expect(isActive('/courses/42', { url: '/courses' })).toBe(true);
    expect(isActive('/courses-archive', { url: '/courses' })).toBe(false);
  });

  it('matches a collapsible when one of its links does', () => {
    const item = { title: 'Kelas', items: [{ title: 'Semua', url: '/' as const }] };
    expect(isActive('/', item)).toBe(true);
  });
});

describe('initials', () => {
  it('takes the first letters of the first two words', () => {
    expect(initials({ name: 'siti nur aisyah', email: 'x@y.z' })).toBe('SN');
    expect(initials({ name: 'Budi', email: 'x@y.z' })).toBe('B');
  });

  it('falls back to the email', () => {
    expect(initials({ name: null, email: 'admin@lms.test' })).toBe('A');
    expect(initials({ name: '  ', email: 'admin@lms.test' })).toBe('A');
  });
});
