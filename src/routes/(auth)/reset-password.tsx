import { createFileRoute } from '@tanstack/react-router';
import { ResetPassword } from '@/features/auth/reset-password';

// Open even when signed in: the link may be for another account.
export const Route = createFileRoute('/(auth)/reset-password')({
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search.token === 'string' ? { token: search.token } : {},
  component: function ResetPasswordRoute() {
    const { token } = Route.useSearch();
    return <ResetPassword token={token ?? ''} />;
  },
});
