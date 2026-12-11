import { createFileRoute } from '@tanstack/react-router';
import { AcceptInvitation } from '@/features/auth/accept-invitation';

// Open even when signed in: accepting signs in as the new account.
export const Route = createFileRoute('/(auth)/accept-invitation')({
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search.token === 'string' ? { token: search.token } : {},
  component: function AcceptInvitationRoute() {
    const { token } = Route.useSearch();
    return <AcceptInvitation token={token ?? ''} />;
  },
});
