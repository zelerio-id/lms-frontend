import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError, register } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/register')({
  beforeLoad: () => {
    if (loadSession()) throw redirect({ to: '/' });
  },
  component: RegisterPage,
});

// Same bounds as the API (name 1-100, password 10-128), so most mistakes are
// caught before a request.
const schema = z
  .object({
    name: z.string().trim().min(1, 'Nama wajib diisi.').max(100, 'Nama maksimal 100 karakter.'),
    email: z.string().trim().min(1, 'Email wajib diisi.').pipe(z.email('Email tidak valid.')),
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

function RegisterPage() {
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const signUp = useMutation({
    mutationFn: ({ name, email, password }: Values) => register({ name, email, password }),
    onSuccess: () => navigate({ to: '/' }),
    onError: (error) => {
      // A taken email belongs next to the email field, not in the box below.
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
        form.setError('email', { message: ERROR_MESSAGES.EMAIL_TAKEN });
        return;
      }
      applyApiErrors(form, error);
    },
  });

  // Shown below the form only when no field already says it.
  const fields = Object.keys(form.getValues());
  const shownOnFields =
    signUp.error instanceof ApiError &&
    (signUp.error.code === 'EMAIL_TAKEN' ||
      (!!signUp.error.details?.length &&
        signUp.error.details.every((issue) => fields.includes(issue.path))));
  const boxError = shownOnFields ? null : signUp.error;

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <img src="/icon.svg" alt="" className="mx-auto mb-2 h-12 w-auto" />
          <CardTitle className="text-xl">Daftar</CardTitle>
          <CardDescription>Buat akun untuk mulai belajar.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) => signUp.mutate(values))}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama</FormLabel>
                    <FormControl>
                      <Input autoComplete="name" autoFocus {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" autoComplete="email" {...field} />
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
                    <FormLabel>Kata sandi</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ulangi kata sandi</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <ErrorBox error={boxError} />
              <Button type="submit" className="w-full" disabled={signUp.isPending}>
                {signUp.isPending ? 'Mendaftar…' : 'Daftar'}
              </Button>
            </form>
          </Form>
          <p className="text-muted-foreground mt-4 text-center text-sm">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-primary font-medium hover:underline">
              Masuk
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
