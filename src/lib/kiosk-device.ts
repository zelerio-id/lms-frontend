import { saveWorkerSession, type WorkerSession } from './worker-session';
import { ApiError } from './api';
import { send } from './worker-api';

/** The registered device key of a kiosk (ADR 0009): typed in once, kept in this browser. */
const KEY = 'lms-frontend.kiosk-key';

export function loadKioskKey(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

export function saveKioskKey(key: string): void {
  globalThis.localStorage?.setItem(KEY, key);
}

export function clearKioskKey(): void {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}

export interface KioskInfo {
  id: string;
  name: string;
  site: { id: string; name: string };
  tenant: { id: string; name: string; slug: string };
}

export async function kioskMe(key: string): Promise<KioskInfo> {
  return (await send<KioskInfo>('/kiosk/me', 'GET', undefined, null, { 'X-Kiosk-Key': key })).data;
}

interface KioskSessionPayload {
  accessToken: string;
  expiresIn: number;
  person: WorkerSession['person'];
  tenant: WorkerSession['tenant'];
}

/** Card scan and PIN make a short worker session with no refresh token. */
export async function kioskSignIn(key: string, input: { card: string; pin: string }): Promise<WorkerSession> {
  const { data } = await send<KioskSessionPayload>('/kiosk/sign-in', 'POST', input, null, { 'X-Kiosk-Key': key }).catch((error: unknown) => {
    // On a kiosk the failed thing is the card, not a Worker ID.
    if (error instanceof ApiError && error.code === 'INVALID_WORKER_CREDENTIALS') throw new ApiError('KIOSK_INVALID_CREDENTIALS', error.message, error.status);
    if (error instanceof ApiError && error.code === 'PIN_CHANGE_REQUIRED') throw new ApiError('KIOSK_PIN_CHANGE_REQUIRED', error.message, error.status);
    throw error;
  });
  return saveWorkerSession({ ...data, refreshToken: '', mustChangePin: false });
}
