import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRequestPasswordReset } from '@/api/password-reset';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').pipe(z.email('Email tidak valid.')),
});
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm({ onSent }: { onSent: (email: string) => void }) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const request = useRequestPasswordReset();

  function submit({ email }: Values) {
    request.mutate(email, {
      onSuccess: () => onSent(email),
      onError: (error) => applyApiErrors(form, error),
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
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
        <ErrorBox error={request.error} />
        <Button type="submit" className="mt-2" disabled={request.isPending}>
          {request.isPending ? 'Mengirim…' : 'Kirim tautan'}
        </Button>
      </form>
    </Form>
  );
}
