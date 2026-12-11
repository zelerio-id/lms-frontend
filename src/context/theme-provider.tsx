import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  THEME_COLOR,
  readTheme,
  resolveTheme,
  writeTheme,
  type ResolvedTheme,
  type Theme,
} from '@/lib/theme';

interface ThemeState {
  /** What the user picked. */
  theme: Theme;
  /** What is on screen: 'system' turned into light or dark. */
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readTheme);
  const [systemDark, setSystemDark] = useState(() => darkQuery().matches);
  const resolvedTheme = resolveTheme(theme, systemDark);

  // Follow the OS switching light/dark while the app is open.
  useEffect(() => {
    const query = darkQuery();
    const onChange = () => setSystemDark(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);
    root.style.colorScheme = resolvedTheme;
    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute('content', THEME_COLOR[resolvedTheme]);
  }, [resolvedTheme]);

  function setTheme(next: Theme) {
    writeTheme(next);
    setThemeState(next);
  }

  return (
    <ThemeContext value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeState {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
