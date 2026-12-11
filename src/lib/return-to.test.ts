import { describe, expect, it } from 'vitest';
import { returnTo } from './return-to';

describe('returnTo', () => {
  it('keeps a path inside the app, with its query', () => {
    expect(returnTo('/tenants/abc?page=2')).toBe('/tenants/abc?page=2');
  });

  it('falls back to the dashboard for anything else', () => {
    for (const value of [undefined, 42, '', 'tenants', 'https://evil.test', '//evil.test', '/\\evil.test']) {
      expect(returnTo(value)).toBe('/');
    }
  });

  it('never returns to the auth pages', () => {
    expect(returnTo('/sign-in?redirect=/x')).toBe('/');
    expect(returnTo('/accept-invitation?token=x')).toBe('/');
    expect(returnTo('/forgot-password')).toBe('/');
    expect(returnTo('/reset-password?token=x')).toBe('/');
  });
});
