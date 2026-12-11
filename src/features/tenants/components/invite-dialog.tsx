import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { GRANTABLE_ROLES } from '@/api/access';
import { useCreateInvitation } from '@/api/invitations';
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
const FIELD_ERRORS = { INVITEE_HAS_ACCOUNT: 'email', INVITATION_ALREADY_PENDING: 'role' } as const;

/** Platform admin: emails a link that creates an account with the chosen role. */
export function InviteDialog({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const create = useCreateInvitation(tenantId);

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      create.reset();
    }
  }

  function submit(values: Values) {
    create.mutate(values, {
      onSuccess: (invitation) => {
        toast.success(`Undangan dikirim ke ${invitation.email}.`);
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
    create.error instanceof ApiError && (create.error.code in FIELD_ERRORS || !!create.error.details?.length)
      ? null
      : create.error;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Mail />
          Undang
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Undang ke {tenantName}</DialogTitle>
          <DialogDescription>
            Untuk orang yang belum punya akun. Tautan di email berlaku 7 hari dan hanya bisa dipakai sekali.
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
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Mengirim…' : 'Kirim undangan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
