import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './locales/en';
import { id } from './locales/id';

export type Language = 'id' | 'en';

/**
 * Where the choice is kept. The language is read once, before anything else
 * loads, and changing it reloads the page, so text built at module load (label
 * maps, schemas) is always in the chosen language.
 */
export const LANGUAGE_KEY = 'lms-frontend.language';

export const LANGUAGE_NAMES: Record<Language, string> = { id: 'Bahasa Indonesia', en: 'English' };
export const LANGUAGES = Object.keys(LANGUAGE_NAMES) as Language[];

/** The locale the browser formats dates and numbers with, per language. */
const INTL_LOCALES: Record<Language, string> = { id: 'id-ID', en: 'en-GB' };

export function isLanguage(value: unknown): value is Language {
  return value === 'id' || value === 'en';
}

/** The stored choice; Indonesian when none is stored or storage is blocked. */
export function readLanguage(): Language {
  try {
    const stored = globalThis.localStorage?.getItem(LANGUAGE_KEY);
    return isLanguage(stored) ? stored : 'id';
  } catch {
    return 'id';
  }
}

export function writeLanguage(language: Language): void {
  try {
    globalThis.localStorage?.setItem(LANGUAGE_KEY, language);
  } catch {
    // The choice then lasts until the tab closes.
  }
}

/** Remembers the language and reloads, so every label is rebuilt in it. */
export function changeLanguage(language: Language): void {
  writeLanguage(language);
  globalThis.location.reload();
}

const language = readLanguage();

void i18next.use(initReactI18next).init({
  lng: language,
  fallbackLng: 'id',
  resources: { id: { translation: id }, en: { translation: en } },
  interpolation: { escapeValue: false },
  initAsync: false,
  returnNull: false,
});

if (typeof document !== 'undefined') document.documentElement.lang = language;

export const currentLanguage: Language = language;

/** The locale string for `Intl` and `toLocaleString`. */
export const intlLocale = INTL_LOCALES[language];

/** Translate outside a component too: label maps, schemas, plain functions. */
export const t = i18next.t.bind(i18next);

/** Whether a translation key exists in the chosen language. */
export const hasKey = (key: string): boolean => i18next.exists(key);
