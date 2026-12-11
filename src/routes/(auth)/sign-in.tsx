import { createFileRoute, redirect } from '@tanstack/react-router';
import { SignIn } from '@/features/auth/sign-in';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/(auth)/sign-in')({
  beforeLoad: () => {
    if (loadSession()) throw redirect({ to: '/' });
  },
  component: SignIn,
});
