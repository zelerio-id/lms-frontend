import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `api()` reads the base URL when it loads, so pin it before the import below:
// a developer's `.env.local` (a tunnel, another port) must not change the paths.
vi.hoisted(() => {
  import.meta.env.VITE_API_URL = 'http://localhost:3200';
});
import { ApiError, acceptInvitation, api, login, logout } from './api';
import {
  clearSession,
  loadSession,
  saveSession,
  type SessionPayload,
} from './session';

const user = {
  id: 'u1',
  email: 'owner@example.com',
  name: null,
  active: true,
  createdAt: '2026-11-16T00:00:00.000Z',
  roles: [],
};

const payload = (
  accessToken: string,
  refreshToken: string,
  expiresIn = 900,
): SessionPayload => ({ accessToken, refreshToken, expiresIn, user });

const ok = (data: unknown, meta?: unknown) =>
  new Response(JSON.stringify({ success: true, data, meta }), { status: 200 });

const fail = (status: number, code: string) =>
  new Response(
    JSON.stringify({
      success: false,
      error: { code, message: code },
      requestId: 'r1',
    }),
    { status },
  );

type Call = { path: string; auth: string | null; body: unknown };

/** Routes fetch by path; records every call. */
function mockFetch(routes: Record<string, () => Response | Promise<Response>>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      // Match on the path only, whatever VITE_API_URL the env sets.
      const path = new URL(input, 'http://test.invalid').pathname;
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({
        path,
        auth: headers.Authorization ?? null,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      const route = routes[path];
      if (!route) throw new Error(`unrouted ${path}`);
      return route();
    }),
  );
  return calls;
}

beforeEach(() => clearSession());
afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('sends the bearer token and unwraps data and meta', async () => {
    saveSession(payload('access-1', 'refresh-1'));
    const calls = mockFetch({
      '/users': () =>
        ok([{ id: 'a' }], { page: 1, limit: 20, total: 1, totalPages: 1 }),
    });

    const result = await api<{ id: string }[]>('/users');

    expect(result.data).toEqual([{ id: 'a' }]);
    expect(result.meta?.total).toBe(1);
    expect(calls[0]?.auth).toBe('Bearer access-1');
  });

  it('throws the server error code and field details', async () => {
    saveSession(payload('access-1', 'refresh-1'));
    mockFetch({ '/users': () => fail(400, 'VALIDATION_FAILED') });

    await expect(api('/users')).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      status: 400,
      requestId: 'r1',
    });
  });

  it('on TOKEN_EXPIRED refreshes once, stores both new tokens, retries', async () => {
    saveSession(payload('old-access', 'old-refresh'));
    let first = true;
    const calls = mockFetch({
      '/users/me': () => {
        if (first) {
          first = false;
          return fail(401, 'TOKEN_EXPIRED');
        }
        return ok({ id: 'u1' });
      },
      '/auth/refresh': () => ok(payload('new-access', 'new-refresh')),
    });

    const result = await api('/users/me');

    expect(result.data).toEqual({ id: 'u1' });
    expect(calls.map((c) => c.path)).toEqual([
      '/users/me',
      '/auth/refresh',
      '/users/me',
    ]);
    expect(calls[1]?.body).toEqual({ refreshToken: 'old-refresh' });
    expect(calls[2]?.auth).toBe('Bearer new-access');
    expect(loadSession()?.refreshToken).toBe('new-refresh');
  });

  it('shares one refresh between concurrent requests', async () => {
    // Expires inside the skew window, so every request wants a refresh first.
    saveSession(payload('old-access', 'old-refresh', 5));
    const calls = mockFetch({
      '/users/me': () => ok({ id: 'u1' }),
      '/users': () => ok([]),
      '/courses': () => ok([]),
      '/auth/refresh': () => ok(payload('new-access', 'new-refresh')),
    });

    await Promise.all([api('/users/me'), api('/users'), api('/courses')]);

    expect(calls.filter((c) => c.path === '/auth/refresh')).toHaveLength(1);
    expect(
      calls.filter((c) => c.path !== '/auth/refresh').map((c) => c.auth),
    ).toEqual(['Bearer new-access', 'Bearer new-access', 'Bearer new-access']);
  });

  it.each(['REFRESH_TOKEN_REUSED', 'INVALID_REFRESH_TOKEN', 'REFRESH_TOKEN_EXPIRED'])(
    'ends the session when refresh answers %s',
    async (code) => {
      saveSession(payload('old-access', 'old-refresh', 5));
      mockFetch({ '/auth/refresh': () => fail(401, code) });

      await expect(api('/users/me')).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
      });
      expect(loadSession()).toBeNull();
    },
  );

  it('keeps the session when refresh fails on the network', async () => {
    saveSession(payload('old-access', 'old-refresh', 5));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline');
      }),
    );

    await expect(api('/users/me')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    expect(loadSession()?.refreshToken).toBe('old-refresh');
  });

  it('keeps the session when refresh is rate limited', async () => {
    saveSession(payload('old-access', 'old-refresh', 5));
    mockFetch({ '/auth/refresh': () => fail(429, 'TOO_MANY_REQUESTS') });

    await expect(api('/users/me')).rejects.toBeInstanceOf(ApiError);
    expect(loadSession()?.refreshToken).toBe('old-refresh');
  });

  it('forgets the session on a plain UNAUTHORIZED', async () => {
    saveSession(payload('access-1', 'refresh-1'));
    mockFetch({ '/users/me': () => fail(401, 'UNAUTHORIZED') });

    await expect(api('/users/me')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(loadSession()).toBeNull();
  });

  it('refuses to call a protected route when signed out', async () => {
    const calls = mockFetch({});

    await expect(api('/users/me')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(calls).toHaveLength(0);
  });
});

describe('login and logout', () => {
  it('stores the session from a successful login', async () => {
    const calls = mockFetch({
      '/auth/login': () => ok(payload('access-1', 'refresh-1')),
    });

    const session = await login('owner@example.com', 'secret-password');

    expect(calls[0]?.auth).toBeNull();
    expect(calls[0]?.body).toEqual({
      email: 'owner@example.com',
      password: 'secret-password',
    });
    expect(session.user.email).toBe('owner@example.com');
    expect(loadSession()?.accessToken).toBe('access-1');
  });

  it('surfaces INVALID_CREDENTIALS without storing anything', async () => {
    mockFetch({ '/auth/login': () => fail(401, 'INVALID_CREDENTIALS') });

    await expect(login('a@b.co', 'wrong-password')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(loadSession()).toBeNull();
  });

  it('logout clears locally and sends the refresh token', async () => {
    saveSession(payload('access-1', 'refresh-1'));
    const calls = mockFetch({ '/auth/logout': () => ok(null) });

    await logout();

    expect(loadSession()).toBeNull();
    expect(calls[0]?.body).toEqual({ refreshToken: 'refresh-1' });
  });

  it('logout still signs out locally when the server is unreachable', async () => {
    saveSession(payload('access-1', 'refresh-1'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline');
      }),
    );

    await logout();

    expect(loadSession()).toBeNull();
  });

  it('accepts an invitation and keeps the session it returns', async () => {
    const calls = mockFetch({
      '/invitations/accept': () => ok(payload('access', 'refresh')),
    });

    const session = await acceptInvitation({
      token: 'tok',
      name: 'Siti',
      password: 'correct-horse-1',
    });

    expect(calls.map((c) => [c.path, c.auth])).toEqual([['/invitations/accept', null]]);
    expect(calls[0]?.body).toEqual({ token: 'tok', name: 'Siti', password: 'correct-horse-1' });
    expect(session.accessToken).toBe('access');
    expect(loadSession()?.refreshToken).toBe('refresh');
  });

  it('keeps no session when the invitation is no longer valid', async () => {
    mockFetch({ '/invitations/accept': () => fail(410, 'INVITATION_EXPIRED') });

    await expect(
      acceptInvitation({ token: 'tok', name: 'Siti', password: 'correct-horse-1' }),
    ).rejects.toMatchObject({ code: 'INVITATION_EXPIRED', status: 410 });
    expect(loadSession()).toBeNull();
  });
});
