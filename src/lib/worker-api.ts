import { errorText } from './error-messages';
import { ApiError, type ApiResult } from './api';
import {
  clearWorkerSession,
  loadWorkerSession,
  saveWorkerSession,
  type WorkerSession,
  type WorkerSessionPayload,
} from './worker-session';
import { t } from '@/i18n';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const REFRESH_SKEW_MS = 30_000;
const DEAD_REFRESH_CODES = new Set(['INVALID_REFRESH_TOKEN', 'REFRESH_TOKEN_EXPIRED', 'REFRESH_TOKEN_REUSED']);

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

export async function send<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT',
  body: unknown,
  accessToken: string | null,
  extraHeaders: Record<string, string> = {},
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...extraHeaders,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', errorText('NETWORK_ERROR'), 0);
  }
  let envelope: Envelope<T> | null = null;
  try {
    envelope = (await response.json()) as Envelope<T>;
  } catch {
    // not JSON
  }
  if (response.ok && envelope?.success) return { data: envelope.data as T };
  throw new ApiError(
    envelope?.error?.code ?? 'UNKNOWN_ERROR',
    envelope?.error?.message ?? t('common.api.failed', { status: response.status }),
    response.status,
  );
}

// One refresh at a time: a refresh token works once, and a second use ends the session.
let inflight: Promise<WorkerSession | null> | null = null;

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  if (!locks) return task();
  return locks.request('lms-frontend.worker-refresh', task) as unknown as Promise<T>;
}

function refresh(staleAccessToken: string): Promise<WorkerSession | null> {
  inflight ??= withLock(async () => {
    const current = loadWorkerSession();
    if (!current) return null;
    if (current.accessToken !== staleAccessToken) return current;
    // A kiosk session (ADR 0009) has no refresh token: when it runs out it ends.
    if (!current.refreshToken) {
      clearWorkerSession();
      return null;
    }
    try {
      const { data } = await send<WorkerSessionPayload>('/worker/refresh', 'POST', { refreshToken: current.refreshToken }, null);
      // The worker may have signed out (or in as someone else) while this was in flight; do not bring the old session back.
      if (loadWorkerSession()?.refreshToken !== current.refreshToken) return null;
      return saveWorkerSession(data);
    } catch (error) {
      if (error instanceof ApiError && DEAD_REFRESH_CODES.has(error.code)) {
        clearWorkerSession();
        return null;
      }
      throw error;
    }
  }).finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Calls the API with the worker's token; renews it when it is about to expire. */
export async function workerApi<T>(path: string, options: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {}): Promise<ApiResult<T>> {
  let session = loadWorkerSession();
  if (!session) throw new ApiError('UNAUTHORIZED', t('common.api.signedOut'), 401);
  if (session.expiresAt - Date.now() < REFRESH_SKEW_MS) {
    session = await refresh(session.accessToken);
    if (!session) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir.', 401);
  }
  try {
    return await send<T>(path, options.method ?? 'GET', options.body, session.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.code === 'TOKEN_EXPIRED') {
      const renewed = await refresh(session.accessToken);
      if (!renewed) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir.', 401);
      return send<T>(path, options.method ?? 'GET', options.body, renewed.accessToken);
    }
    if (error.code === 'UNAUTHORIZED') clearWorkerSession();
    throw error;
  }
}

export async function workerSignIn(input: { tenantSlug: string; workerId: string; pin: string }): Promise<WorkerSession> {
  const { data } = await send<WorkerSessionPayload>('/worker/sign-in', 'POST', input, null);
  return saveWorkerSession(data);
}

export async function workerChangePin(input: { currentPin: string; newPin: string }): Promise<WorkerSession> {
  const { data } = await workerApi<WorkerSessionPayload>('/worker/change-pin', { method: 'POST', body: input });
  return saveWorkerSession(data);
}

export async function workerLogout(): Promise<void> {
  const session = loadWorkerSession();
  clearWorkerSession();
  // A kiosk session has no refresh token to end on the server (ADR 0009).
  if (!session?.refreshToken) return;
  try {
    await send('/worker/logout', 'POST', { refreshToken: session.refreshToken }, null);
  } catch {
    // signed out here either way
  }
}
