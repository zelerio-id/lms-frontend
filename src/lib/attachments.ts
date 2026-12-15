import { intlLocale, t } from '@/i18n';
/** What the backend accepts (mirrors `ATTACHMENT_TYPES` and `ATTACHMENT_MAX_MB`; it checks again). */
export const ATTACHMENT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

const ALLOWED_TYPES = new Set(ATTACHMENT_ACCEPT.split(','));

/** A reason in Indonesian when the file will certainly be refused, else null. */
export function attachmentProblem(file: { type: string; size: number }): string | null {
  if (file.size === 0) return t('ui.attachment.empty');
  if (!ALLOWED_TYPES.has(file.type)) return t('ui.attachment.type');
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return t('ui.attachment.tooLarge', { mb: ATTACHMENT_MAX_BYTES / 1024 / 1024 });
  }
  return null;
}

/** `559 B`, `12,4 KB`, `3,1 MB`. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString(intlLocale, { maximumFractionDigits: 1 })} ${units[unit]}`;
}
