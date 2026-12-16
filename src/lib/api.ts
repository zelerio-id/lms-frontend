import { errorText } from './error-messages';
import {
  clearSession,
  loadSession,
  saveSession,
  type Session,
  type SessionPayload,
} from './session';
import { t } from '@/i18n';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/** Refresh this long before the access token expires, to avoid a failed request. */
const REFRESH_SKEW_MS = 30_000;

/** Codes that mean the stored refresh token is no longer usable. */
const DEAD_REFRESH_CODES = new Set([
  'INVALID_REFRESH_TOKEN',
  'REFRESH_TOKEN_EXPIRED',
  'REFRESH_TOKEN_REUSED',
]);

export interface FieldIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: FieldIssue[],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface Page {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResult<T> {
  data: T;
  meta?: Page;
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  meta?: Page;
  error?: { code: string; message: string; details?: FieldIssue[] };
  requestId?: string;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** Send no Authorization header (login, refresh). */
  anonymous?: boolean;
}

function url(path: string, query?: RequestOptions['query']): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

async function send<T>(
  path: string,
  options: RequestOptions,
  accessToken: string | null,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url(path, options.query), {
      method: options.method ?? 'GET',
      headers: {
        // A FormData body gets its multipart Content-Type (with boundary) from the browser.
        ...(options.body === undefined || options.body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', errorText('NETWORK_ERROR'), 0);
  }

  let envelope: Envelope<T> | null = null;
  try {
    envelope = (await response.json()) as Envelope<T>;
  } catch {
    // not JSON (a proxy error page); fall through
  }

  if (response.ok && envelope?.success) {
    return { data: envelope.data as T, meta: envelope.meta };
  }
  throw new ApiError(
    envelope?.error?.code ?? 'UNKNOWN_ERROR',
    envelope?.error?.message ?? t('common.api.failed', { status: response.status }),
    response.status,
    envelope?.error?.details,
    envelope?.requestId,
  );
}

// ---- refresh ---------------------------------------------------------------
//
// A refresh token works once. Two refreshes with the same token make the server
// treat the second as a replay and end the whole session. So: one refresh at a
// time in this tab, and one at a time across tabs (Web Locks), re-reading the
// stored session inside the lock in case another tab already did the work.

let inflight: Promise<Session | null> | null = null;

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  if (!locks) return task();
  // The DOM typings infer Promise<Promise<T>> here; a promise returned from the
  // callback is flattened at runtime, so the result really is Promise<T>.
  return locks.request('lms-frontend.refresh', task) as unknown as Promise<T>;
}

async function refreshOnce(staleAccessToken: string): Promise<Session | null> {
  return withLock(async () => {
    const current = loadSession();
    if (!current) return null;
    // Another tab refreshed while we waited for the lock: use its result.
    if (current.accessToken !== staleAccessToken) return current;

    try {
      const { data } = await send<SessionPayload>(
        '/auth/refresh',
        { method: 'POST', body: { refreshToken: current.refreshToken } },
        null,
      );
      return saveSession(data);
    } catch (error) {
      // Only a dead token ends the session. A network blip or a 429 must not.
      if (error instanceof ApiError && DEAD_REFRESH_CODES.has(error.code)) {
        clearSession();
        return null;
      }
      throw error;
    }
  });
}

function refresh(staleAccessToken: string): Promise<Session | null> {
  inflight ??= refreshOnce(staleAccessToken).finally(() => {
    inflight = null;
  });
  return inflight;
}

// ---- public API ------------------------------------------------------------

export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  if (options.anonymous) return send<T>(path, options, null);

  let session = loadSession();
  if (!session) throw new ApiError('UNAUTHORIZED', t('common.api.signedOut'), 401);

  if (session.expiresAt - Date.now() < REFRESH_SKEW_MS) {
    session = await refresh(session.accessToken);
    if (!session) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir.', 401);
  }

  try {
    return await send<T>(path, options, session.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;

    if (error.code === 'TOKEN_EXPIRED') {
      const renewed = await refresh(session.accessToken);
      if (!renewed) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir.', 401);
      return send<T>(path, options, renewed.accessToken);
    }
    if (error.code === 'UNAUTHORIZED') clearSession();
    throw error;
  }
}

export async function login(
  email: string,
  password: string,
): Promise<Session> {
  const { data } = await api<SessionPayload>('/auth/login', {
    method: 'POST',
    body: { email, password },
    anonymous: true,
  });
  return saveSession(data);
}

export interface AcceptInvitationInput {
  token: string;
  name: string;
  password: string;
}

/**
 * Creates the invited account and signs in with it: the API answers with a
 * session, like login.
 */
export async function acceptInvitation(input: AcceptInvitationInput): Promise<Session> {
  const { data } = await api<SessionPayload>('/invitations/accept', {
    method: 'POST',
    body: input,
    anonymous: true,
  });
  return saveSession(data);
}

/** Ends this device's session on the server, then forgets it locally. */
export async function logout(): Promise<void> {
  const session = loadSession();
  clearSession();
  if (!session) return;
  try {
    await api('/auth/logout', {
      method: 'POST',
      body: { refreshToken: session.refreshToken },
      anonymous: true,
    });
  } catch {
    // Signed out locally either way; the server drops the token at expiry.
  }
}
