import { afterEach, describe, expect, it, vi } from 'vitest';
import { workerApi, workerLogout } from './worker-api';
import { clearWorkerSession, loadWorkerSession, saveWorkerSession } from './worker-session';

const payload = (token: string, expiresIn: number) => ({
  accessToken: `access-${token}`,
  refreshToken: `refresh-${token}`,
  expiresIn,
  mustChangePin: false,
  person: { id: 'p1', workerId: 'BK-0001', name: 'Hendra' },
  tenant: { id: 't1', name: 'Antang', slug: 'antang' },
});

afterEach(() => {
  clearWorkerSession();
  vi.unstubAllGlobals();
});

describe('workerLogout', () => {
  it('is not undone by a token refresh that was already in flight', async () => {
    // An access token about to expire makes the next call refresh first.
    saveWorkerSession(payload('old', 5));
    let finishRefresh: (value: Response) => void = () => {};
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/worker/refresh')) return new Promise<Response>((resolve) => (finishRefresh = resolve));
      return Promise.resolve(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const call = workerApi('/worker/me').catch(() => null);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await workerLogout();
    finishRefresh(new Response(JSON.stringify({ success: true, data: payload('new', 900) }), { status: 200 }));
    await call;

    expect(loadWorkerSession()).toBeNull();
  });

  it('ends a kiosk session (no refresh token) without calling the server', async () => {
    saveWorkerSession({ ...payload('kiosk', 600), refreshToken: '' });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await workerLogout();
    expect(loadWorkerSession()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lets a kiosk session end when its access token runs out', async () => {
    saveWorkerSession({ ...payload('kiosk', 5), refreshToken: '' });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(workerApi('/worker/home')).rejects.toMatchObject({ status: 401 });
    expect(loadWorkerSession()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
