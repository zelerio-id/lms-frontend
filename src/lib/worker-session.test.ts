import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearWorkerSession, loadWorkerSession, onWorkerSessionChange, saveWorkerSession, type WorkerSessionPayload } from './worker-session';

const payload: WorkerSessionPayload = {
  accessToken: 'a',
  refreshToken: 'r',
  expiresIn: 900,
  mustChangePin: true,
  person: { id: 'p', workerId: 'BK-0001', name: 'Ani' },
  tenant: { id: 't', name: 'PT Antang', slug: 'antang' },
};

describe('worker session', () => {
  beforeEach(() => clearWorkerSession());

  it('keeps what sign-in returned, with an expiry time', () => {
    const before = Date.now();
    saveWorkerSession(payload);
    const session = loadWorkerSession()!;
    expect(session).toMatchObject({ accessToken: 'a', refreshToken: 'r', mustChangePin: true, person: { workerId: 'BK-0001' } });
    expect(session.expiresAt).toBeGreaterThanOrEqual(before + 900_000);
    expect(session).not.toHaveProperty('expiresIn');
  });

  it('returns the same object until it changes, and tells listeners', () => {
    const listener = vi.fn();
    const stop = onWorkerSessionChange(listener);
    saveWorkerSession(payload);
    expect(loadWorkerSession()).toBe(loadWorkerSession());
    clearWorkerSession();
    expect(loadWorkerSession()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
  });

  it('is separate from the staff session', () => {
    saveWorkerSession(payload);
    expect(globalThis.localStorage?.getItem('lms-frontend.session') ?? null).toBeNull();
  });
});
