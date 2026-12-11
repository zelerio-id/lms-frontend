import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useConfirmPasswordReset } from '@/api/password-reset';
import { ErrorBox } from '@/components/error-box';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { applyApiErrors } from '@/lib/errors';
import { clearSession, loadSession } from '@/lib/session';

// Same bounds as the API (10-128).
const schema = z
  .object({
    password: z
      .string()
      .min(10, 'Kata sandi minimal 10 karakter.')
      .max(128, 'Kata sandi maksimal 128 karakter.'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Kata sandi tidak sama.',
  });
type Values = z.infer<typeof schema>;

/** New password twice. Success sends the user to sign in with it. */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const reset = useConfirmPasswordReset();

  function submit({ password }: Values) {
    reset.mutate(
      { token, password },
      {
        onSuccess: () => {
          // The server ended this account's sessions; drop ours if it is one.
          if (loadSession()?.user.email === email) clearSession();
          toast.success('Kata sandi diganti. Silakan masuk dengan kata sandi baru.');
          navigate({ to: '/sign-in' });
        },
        onError: (error) => applyApiErrors(form, error),
      },
    );
  }

  const boxError =
    reset.error instanceof ApiError && reset.error.details?.every((issue) => issue.path === 'password')
      ? null
      : reset.error;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
        <div className="grid gap-2">
          <FormLabel htmlFor="reset-email">Email</FormLabel>
          {/* Lets password managers pair the account with the new password. */}
          <Input id="reset-email" type="email" autoComplete="username" value={email} readOnly disabled />
        </div>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Kata sandi baru</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" autoFocus {...field} />
              </FormControl>
              <FormDescription>Minimal 10 karakter.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ulangi kata sandi baru</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <ErrorBox error={boxError} />
        <Button type="submit" className="mt-2" disabled={reset.isPending}>
          {reset.isPending ? 'Menyimpan…' : 'Simpan kata sandi'}
        </Button>
      </form>
    </Form>
  );
}
