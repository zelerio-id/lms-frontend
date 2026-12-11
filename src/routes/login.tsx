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
import { login } from '@/lib/api';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/login')({
  beforeLoad: () => {
    if (loadSession()) throw redirect({ to: '/' });
  },
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').pipe(z.email('Email tidak valid.')),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});
type Values = z.infer<typeof schema>;

function LoginPage() {
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const signIn = useMutation({
    mutationFn: (values: Values) => login(values.email, values.password),
    onSuccess: () => navigate({ to: '/' }),
  });

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <img src="/icon.svg" alt="" className="mx-auto mb-2 h-12 w-auto" />
          <CardTitle className="text-xl">LMS</CardTitle>
          <CardDescription>Masuk untuk melanjutkan.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) => signIn.mutate(values))}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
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
                    <FormLabel>Kata sandi</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* errorMessage() maps INVALID_CREDENTIALS and TOO_MANY_REQUESTS to Indonesian. */}
              <ErrorBox error={signIn.error} />
              <Button type="submit" className="w-full" disabled={signIn.isPending}>
                {signIn.isPending ? 'Masuk…' : 'Masuk'}
              </Button>
            </form>
          </Form>
          <p className="text-muted-foreground mt-4 text-center text-sm">
            Belum punya akun?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Daftar
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
