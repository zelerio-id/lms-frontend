import { createFileRoute, redirect } from '@tanstack/react-router';
import { SignUp } from '@/features/auth/sign-up';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/(auth)/sign-up')({
  beforeLoad: () => {
    if (loadSession()) throw redirect({ to: '/' });
  },
  component: SignUp,
});
