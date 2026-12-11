export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = Exclude<Theme, 'system'>;

/**
 * Where the choice is kept. index.html reads the same key before React loads,
 * so the page never flashes the wrong theme; keep the two in step.
 */
export const THEME_KEY = 'lms-frontend.theme';

/** Browser bar color per theme, the same as --background. */
export const THEME_COLOR: Record<ResolvedTheme, string> = {
  light: '#ffffff',
  dark: '#020618',
};

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function resolveTheme(theme: Theme, systemDark: boolean): ResolvedTheme {
  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}

/** The stored choice; 'system' when none is stored or storage is blocked. */
export function readTheme(): Theme {
  try {
    const stored = globalThis.localStorage?.getItem(THEME_KEY);
    return isTheme(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function writeTheme(theme: Theme): void {
  try {
    if (theme === 'system') globalThis.localStorage?.removeItem(THEME_KEY);
    else globalThis.localStorage?.setItem(THEME_KEY, theme);
  } catch {
    // The choice then lasts until the tab closes.
  }
}
