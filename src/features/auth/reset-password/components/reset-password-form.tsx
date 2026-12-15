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
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

// Same bounds as the API (10-128).
const schema = z
  .object({
    password: z
      .string()
      .min(10, t('auth.validation.passwordMin'))
      .max(128, t('auth.validation.passwordMax')),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: t('auth.validation.passwordMismatch'),
  });
type Values = z.infer<typeof schema>;

/** New password twice. Success sends the user to sign in with it. */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const { t } = useTranslation();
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
          toast.success(t('auth.reset.done'));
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
          <FormLabel htmlFor="reset-email">{t('auth.fields.email')}</FormLabel>
          {/* Lets password managers pair the account with the new password. */}
          <Input id="reset-email" type="email" autoComplete="username" value={email} readOnly disabled />
        </div>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.fields.newPassword')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" autoFocus {...field} />
              </FormControl>
              <FormDescription>{t('auth.passwordHint')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.fields.repeatNewPassword')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <ErrorBox error={boxError} />
        <Button type="submit" className="mt-2" disabled={reset.isPending}>
          {reset.isPending ? t('auth.reset.submitting') : t('auth.reset.submit')}
        </Button>
      </form>
    </Form>
  );
}
