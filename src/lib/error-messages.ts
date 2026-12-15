import { hasKey, t } from '@/i18n';
import type { id } from '@/i18n/locales/id';

/** A backend error code the app has a sentence for. */
export type ErrorCode = keyof typeof id.errors;

/** What an error code says in the chosen language; the code itself if unknown. */
export function errorText(code: string): string {
  return t(`errors.${code}`, { defaultValue: code });
}

/** True when the app has its own sentence for the code (else the server's is shown). */
export function hasErrorText(code: string): boolean {
  return hasKey(`errors.${code}`);
}
