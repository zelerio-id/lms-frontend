import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Backend `PasswordResetPreview`: which account a reset link is for. */
export interface PasswordResetPreview {
  email: string;
  expiresAt: string;
}

/** Asks for a reset link. Succeeds whether or not the email has an account. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: async (email: string) => {
      await api<null>('/auth/password-reset', { method: 'POST', body: { email }, anonymous: true });
    },
  });
}

export function usePasswordResetPreview(token: string) {
  return useQuery({
    queryKey: ['password-reset', 'preview', token],
    queryFn: async () =>
      (
        await api<PasswordResetPreview>('/auth/password-reset/preview', {
          method: 'POST',
          body: { token },
          anonymous: true,
        })
      ).data,
    enabled: token.length > 0,
    // A used or expired link stays that way; retrying only spends the rate limit.
    retry: false,
    staleTime: Infinity,
  });
}

/** Sets the new password; the server ends every session of the account. */
export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: async (input: { token: string; password: string }) => {
      await api<null>('/auth/password-reset/confirm', { method: 'POST', body: input, anonymous: true });
    },
  });
}
