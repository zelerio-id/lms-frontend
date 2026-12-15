import { useEffect } from 'react';

/** Puts the mine palette (see styles.css) on <html> while a worker page is shown. */
export function useWorkerTheme() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('worker-theme');
    return () => root.classList.remove('worker-theme');
  }, []);
}
