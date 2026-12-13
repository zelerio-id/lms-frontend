import { useSyncExternalStore } from 'react';
import { loadWorkerSession, onWorkerSessionChange } from './worker-session';

/** The signed-in worker, or null; re-renders when it changes. */
export function useWorkerSession() {
  return useSyncExternalStore(onWorkerSessionChange, loadWorkerSession);
}
