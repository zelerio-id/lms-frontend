import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from './api';
import { t } from '@/i18n';
import { errorText, hasErrorText } from './error-messages';

/** One human sentence for any failure. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'NETWORK_ERROR') return error.message;
    const first = error.details?.[0];
    // A detail without a field (a bad path parameter) reads better as the code's message.
    if (first?.path) return `${first.path}: ${first.message}`;
    return hasErrorText(error.code) ? errorText(error.code) : error.message;
  }
  return t('common.somethingWentWrong');
}

/**
 * Puts the server's per-field messages onto the matching form fields, so a
 * rule the client does not know (for example an email already taken) shows
 * next to the input. Returns false when nothing matched and the caller should
 * show the message elsewhere.
 */
export function applyApiErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
): boolean {
  if (!(error instanceof ApiError) || !error.details?.length) return false;
  const known = form.getValues();
  let applied = false;
  for (const issue of error.details) {
    if (issue.path in known) {
      form.setError(issue.path as Path<T>, { message: issue.message });
      applied = true;
    }
  }
  return applied;
}
