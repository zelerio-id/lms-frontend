import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import { acceptInvitation, ApiError } from '@/lib/api';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

// Same bounds as the API (name 1-100, password 10-128), so most mistakes are
// caught before a request.
const schema = z
  .object({
    name: z.string().trim().min(1, t('auth.validation.nameRequired')).max(100, t('auth.validation.nameMax')),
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

/**
 * The invitee picks a name and password; the email and role come from the
 * invitation. Success signs in and opens the dashboard.
 */
export function AcceptInvitationForm({ token, email }: { token: string; email: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', password: '', confirmPassword: '' },
  });

  const accept = useMutation({
    mutationFn: ({ name, password }: Values) => acceptInvitation({ token, name, password }),
    onSuccess: () => navigate({ to: '/' }),
    onError: (error) => applyApiErrors(form, error),
  });

  // Shown below the form only when no field already says it.
  const fields = Object.keys(form.getValues());
  const shownOnFields =
    accept.error instanceof ApiError &&
    !!accept.error.details?.length &&
    accept.error.details.every((issue) => fields.includes(issue.path));
  const boxError = shownOnFields ? null : accept.error;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => accept.mutate(values))} className="grid gap-4">
        <div className="grid gap-2">
          <FormLabel htmlFor="invited-email">{t('auth.fields.email')}</FormLabel>
          {/* Fixed by the invitation; also lets password managers pair it with the new password. */}
          <Input id="invited-email" type="email" autoComplete="username" value={email} readOnly disabled />
        </div>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.fields.name')}</FormLabel>
              <FormControl>
                <Input autoComplete="name" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.fields.password')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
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
              <FormLabel>{t('auth.fields.repeatPassword')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <ErrorBox error={boxError} />
        <Button type="submit" className="mt-2" disabled={accept.isPending}>
          {accept.isPending ? t('auth.accept.submitting') : t('auth.accept.submit')}
        </Button>
      </form>
    </Form>
  );
}
