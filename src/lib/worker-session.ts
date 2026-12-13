/**
 * A worker's own sign-in (ADR 0007): kept apart from the staff session, so a
 * phone can hold one without the other and a worker token never reaches `api()`.
 */
export interface WorkerSession {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms at which the access token expires. */
  expiresAt: number;
  mustChangePin: boolean;
  person: { id: string; workerId: string; name: string };
  tenant: { id: string; name: string; slug: string };
}

/** What `POST /worker/sign-in`, `/worker/refresh` and `/worker/change-pin` answer with. */
export interface WorkerSessionPayload extends Omit<WorkerSession, 'expiresAt'> {
  expiresIn: number;
}

const KEY = 'lms-frontend.worker-session';

let memory: string | null = null;
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string | null): void {
  memory = value;
  try {
    if (value === null) globalThis.localStorage?.removeItem(KEY);
    else globalThis.localStorage?.setItem(KEY, value);
  } catch {
    // the memory copy is enough for the open tab
  }
}

let cached: { raw: string; session: WorkerSession | null } | null = null;

export function loadWorkerSession(): WorkerSession | null {
  const raw = read();
  if (!raw) return null;
  if (cached?.raw === raw) return cached.session;
  let session: WorkerSession | null = null;
  try {
    session = JSON.parse(raw) as WorkerSession;
  } catch {
    session = null;
  }
  cached = { raw, session };
  return session;
}

export function saveWorkerSession(payload: WorkerSessionPayload): WorkerSession {
  const { expiresIn, ...rest } = payload;
  const session: WorkerSession = { ...rest, expiresAt: Date.now() + expiresIn * 1000 };
  write(JSON.stringify(session));
  listeners.forEach((listener) => listener());
  return session;
}

export function clearWorkerSession(): void {
  write(null);
  listeners.forEach((listener) => listener());
}

export function onWorkerSessionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
