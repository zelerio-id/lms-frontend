import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ErrorBox } from '@/components/error-box';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { login } from '@/lib/api';
import { returnTo } from '@/lib/return-to';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const schema = z.object({
  email: z.string().trim().min(1, t('auth.validation.emailRequired')).pipe(z.email(t('auth.validation.emailInvalid'))),
  password: z.string().min(1, t('auth.validation.passwordRequired')),
});
type Values = z.infer<typeof schema>;

export function UserAuthForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/(auth)/sign-in' });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const signIn = useMutation({
    mutationFn: (values: Values) => login(values.email, values.password),
    // Back to the page that sent the user here, if it is one of ours.
    onSuccess: () => navigate({ href: returnTo(search.redirect) }),
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => signIn.mutate(values))} className="grid gap-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.fields.email')}</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="username" autoFocus {...field} />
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
              <div className="flex items-center justify-between">
                <FormLabel>{t('auth.fields.password')}</FormLabel>
                <Link to="/forgot-password" className="text-muted-foreground text-sm hover:underline">
                  {t('auth.signIn.forgot')}
                </Link>
              </div>
              <FormControl>
                <PasswordInput autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* errorMessage() maps INVALID_CREDENTIALS and TOO_MANY_REQUESTS to Indonesian. */}
        <ErrorBox error={signIn.error} />
        <Button type="submit" className="mt-2" disabled={signIn.isPending}>
          {signIn.isPending ? t('auth.signIn.submitting') : t('auth.signIn.submit')}
        </Button>
      </form>
    </Form>
  );
}
