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

const schema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').pipe(z.email('Email tidak valid.')),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});
type Values = z.infer<typeof schema>;

export function UserAuthForm() {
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
              <div className="flex items-center justify-between">
                <FormLabel>Kata sandi</FormLabel>
                <Link to="/forgot-password" className="text-muted-foreground text-sm hover:underline">
                  Lupa kata sandi?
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
          {signIn.isPending ? 'Masuk…' : 'Masuk'}
        </Button>
      </form>
    </Form>
  );
}
