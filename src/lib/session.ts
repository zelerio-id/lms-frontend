export interface User {
  id: string;
  email: string;
  name: string | null;
  role: 'ADMIN' | 'USER';
  active: boolean;
  createdAt: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms at which the access token expires. */
  expiresAt: number;
  user: User;
}

/** The shape `POST /auth/login` and `/auth/refresh` answer with. */
export interface SessionPayload {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

const KEY = 'lms-frontend.session';

// localStorage can be missing (tests) or throw (private windows, blocked site
// data). Fall back to memory so the app still works for the open tab.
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
    // memory copy above is enough
  }
}

// React reads this as an external store, which needs the same object back for
// the same stored text, so parse once per distinct value.
let cached: { raw: string; session: Session | null } | null = null;

export function loadSession(): Session | null {
  const raw = read();
  if (!raw) return null;
  if (cached?.raw === raw) return cached.session;
  let session: Session | null = null;
  try {
    session = JSON.parse(raw) as Session;
  } catch {
    session = null;
  }
  cached = { raw, session };
  return session;
}

export function saveSession(payload: SessionPayload): Session {
  const session: Session = {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    expiresAt: Date.now() + payload.expiresIn * 1000,
    user: payload.user,
  };
  write(JSON.stringify(session));
  listeners.forEach((listener) => listener());
  return session;
}

export function clearSession(): void {
  write(null);
  listeners.forEach((listener) => listener());
}

/** Calls back on every change made in this tab. */
export function onSessionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
