import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ErrorBox } from '@/components/error-box';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useWorkerSession } from '@/lib/use-worker-session';
import { workerChangePin, workerLogout, workerSignIn } from '@/lib/worker-api';
import { AuthLayout } from '../auth/auth-layout';
import { WorkerHome } from './home';
import './font';
import { useWorkerTheme } from './theme';
import { useWorkerHome } from '@/api/worker-home';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

/**
 * A worker's own page at `/w/<tenant>` (ADR 0007): sign in with Worker ID and
 * PIN, choose a PIN of their own the first time, then their page.
 */
export function WorkerEntry({ tenantSlug }: { tenantSlug: string }) {
  const session = useWorkerSession();
  const mine = session && session.tenant.slug === tenantSlug ? session : null;
  useWorkerTheme();
  const home = useWorkerHome(Boolean(mine && !mine.mustChangePin));
  const employer = home.data?.person.organisation.name;
  const client = useQueryClient();

  // Worker data is cached under ['worker', …] without the worker's id, so it
  // must go when the worker signs out; else the next worker sees it for a moment.
  useEffect(() => {
    if (!mine) client.removeQueries({ queryKey: ['worker'] });
  }, [mine, client]);

  // The signed-in page sits at the top like an app; the sign-in forms stay centred.
  if (mine && !mine.mustChangePin) {
    return (
      <div className="font-worker font-medium mx-auto min-h-svh w-full max-w-sm px-2 py-4 [--radius:0px] [&_button:not([role=checkbox])]:min-h-14 [&_button]:text-lg [&_button]:font-semibold [&_input:not([type=checkbox]):not([type=radio])]:min-h-14 [&_input]:text-lg">
        <div className="mb-6 flex items-center justify-center gap-2">
          <img src="/icon.svg?v=2" alt="" className="size-10" />
          <h1 className="text-xl font-semibold break-words">{employer ?? mine.tenant.name}</h1>
        </div>
        <WorkerHome />
      </div>
    );
  }

  return (
    <AuthLayout title="">
      <div className="font-worker font-medium w-full [--radius:0px] [&_button]:min-h-14 [&_button]:text-lg [&_input]:min-h-14 [&_input]:text-lg">
        {!mine && <WorkerSignIn tenantSlug={tenantSlug} />}
        {mine?.mustChangePin && <ChoosePin name={mine.person.name} />}
      </div>
    </AuthLayout>
  );
}

const signInSchema = z.object({
  workerId: z.string().trim().min(1, t('worker.signIn.workerIdRequired')),
  pin: z.string().min(1, t('worker.signIn.pinRequired')),
});

function WorkerSignIn({ tenantSlug }: { tenantSlug: string }) {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: { workerId: '', pin: '' },
  });
  const signIn = useMutation({ mutationFn: (values: z.infer<typeof signInSchema>) => workerSignIn({ tenantSlug, ...values }) });

  return (
    <Card className="gap-4 shadow-none">
      <CardHeader>
        <CardTitle className="text-xl tracking-tight">{t('worker.signIn.title')}</CardTitle>
        <CardDescription>{t('worker.signIn.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => signIn.mutate(values))} className="grid gap-4">
            <FormField
              control={form.control}
              name="workerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('worker.signIn.workerId')}</FormLabel>
                  <FormControl>
                    <Input autoComplete="off" autoCapitalize="characters" autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="pin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('worker.signIn.pin')}</FormLabel>
                  <FormControl>
                    <PasswordInput inputMode="numeric" autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <ErrorBox error={signIn.error} />
            <Button type="submit" className="mt-2" disabled={signIn.isPending}>
              {signIn.isPending ? t('worker.signIn.submitting') : t('worker.signIn.submit')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

const pinSchema = z
  .object({
    currentPin: z.string().min(1, t('worker.choosePin.currentRequired')),
    newPin: z.string().regex(/^\d{6}$/, t('worker.choosePin.newFormat')),
    confirm: z.string(),
  })
  .refine((values) => values.newPin === values.confirm, { path: ['confirm'], message: t('worker.choosePin.mismatch') });

function ChoosePin({ name }: { name: string }) {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof pinSchema>>({
    resolver: zodResolver(pinSchema),
    defaultValues: { currentPin: '', newPin: '', confirm: '' },
  });
  const change = useMutation({ mutationFn: (values: z.infer<typeof pinSchema>) => workerChangePin(values) });

  return (
    <Card className="gap-4 shadow-none">
      <CardHeader>
        <CardTitle className="text-xl tracking-tight">{t('worker.choosePin.title')}</CardTitle>
        <CardDescription>
          {t('worker.choosePin.description', { name })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => change.mutate(values))} className="grid gap-4">
            {(['currentPin', 'newPin', 'confirm'] as const).map((name) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t(`worker.choosePin.${name}`)}</FormLabel>
                    <FormControl>
                      <PasswordInput inputMode="numeric" autoComplete={name === 'currentPin' ? 'current-password' : 'new-password'} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <ErrorBox error={change.error} />
            <Button type="submit" className="mt-2" disabled={change.isPending}>
              {change.isPending ? t('worker.choosePin.submitting') : t('worker.choosePin.submit')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => void workerLogout()}>
              {t('worker.logout')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
