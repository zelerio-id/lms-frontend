import { createFileRoute, redirect } from '@tanstack/react-router';
import { SignIn } from '@/features/auth/sign-in';
import { returnTo } from '@/lib/return-to';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/(auth)/sign-in')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search.redirect === 'string' ? { redirect: search.redirect } : {},
  beforeLoad: ({ search }) => {
    if (loadSession()) throw redirect({ href: returnTo(search.redirect) });
  },
  component: SignIn,
});
