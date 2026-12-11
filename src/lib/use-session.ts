import { useSyncExternalStore } from 'react';
import { loadSession, onSessionChange, type Session } from './session';

function subscribe(listener: () => void): () => void {
  const offLocal = onSessionChange(listener);
  // Another tab signing in or out shows up as a storage event here.
  window.addEventListener('storage', listener);
  return () => {
    offLocal();
    window.removeEventListener('storage', listener);
  };
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, loadSession, () => null);
}
