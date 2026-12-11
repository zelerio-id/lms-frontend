import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { GRANTABLE_ROLES, useGrantRole } from '@/api/access';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { roleLabel } from '@/lib/access';
import { ApiError } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  email: z.string().trim().email('Masukkan email yang valid.'),
  role: z.enum(GRANTABLE_ROLES, { message: 'Pilih peran.' }),
});
type Values = z.infer<typeof schema>;

/** Errors shown on a field rather than in the box. */
const FIELD_ERRORS = { USER_NOT_FOUND: 'email', ROLE_ALREADY_ASSIGNED: 'role' } as const;

/** Platform admin: gives an existing account a role in this tenant. */
export function GrantRoleDialog({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const grant = useGrantRole(tenantId);

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      grant.reset();
    }
  }

  function submit(values: Values) {
    grant.mutate(values, {
      onSuccess: (assignment) => {
        toast.success(`${assignment.user.email} sekarang ${roleLabel(assignment.role)}.`);
        reset(false);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code in FIELD_ERRORS) {
          const code = error.code as keyof typeof FIELD_ERRORS;
          form.setError(FIELD_ERRORS[code], { message: ERROR_MESSAGES[code] });
          return;
        }
        applyApiErrors(form, error);
      },
    });
  }

  const boxError =
    grant.error instanceof ApiError &&
    (grant.error.code in FIELD_ERRORS || !!grant.error.details?.length)
      ? null
      : grant.error;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus />
          Beri akses
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Beri akses ke {tenantName}</DialogTitle>
          <DialogDescription>
            Untuk akun yang sudah terdaftar. Perubahan berlaku saat pengguna masuk lagi, paling lambat 15 menit.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input autoFocus type="email" placeholder="nama@perusahaan.co.id" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Peran</FormLabel>
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih peran" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {GRANTABLE_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabel(role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Berlaku untuk seluruh tenant.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => reset(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={grant.isPending}>
                {grant.isPending ? 'Menyimpan…' : 'Beri akses'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
