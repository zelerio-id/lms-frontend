import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { GRANTABLE_ROLES, useGrantRole } from '@/api/access';
import { ORGANISATION_TYPE_LABELS, useOrganisations } from '@/api/organisations';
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

const ROLES = [...GRANTABLE_ROLES, 'CONTRACTOR_ADMIN'] as const;

const schema = z
  .object({
    email: z.string().trim().email('Masukkan email yang valid.'),
    role: z.enum(ROLES, { message: 'Pilih peran.' }),
    organisationId: z.string().optional(),
  })
  .refine((values) => values.role !== 'CONTRACTOR_ADMIN' || !!values.organisationId, {
    path: ['organisationId'],
    message: 'Pilih organisasi.',
  });
type Values = z.infer<typeof schema>;

/** Errors shown on a field rather than in the box. */
const FIELD_ERRORS = {
  USER_NOT_FOUND: 'email',
  ROLE_ALREADY_ASSIGNED: 'role',
  ORGANISATION_NOT_FOUND: 'organisationId',
  ORGANISATION_INACTIVE: 'organisationId',
} as const;

/** Platform admin: gives an existing account a role in this tenant. */
export function GrantRoleDialog({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const grant = useGrantRole(tenantId);
  const role = form.watch('role');
  const organisations = useOrganisations(tenantId);
  // A contractor admin runs a Contractor or Subcontractor and everything beneath it.
  const scopeChoices = (organisations.data ?? []).filter(
    (organisation) => organisation.type !== 'IUP_HOLDER' && organisation.active,
  );

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      grant.reset();
    }
  }

  function submit({ email, role, organisationId }: Values) {
    const input =
      role === 'CONTRACTOR_ADMIN' ? { email, role, organisationId: organisationId! } : { email, role };
    grant.mutate(input, {
      onSuccess: (assignment) => {
        const where = assignment.organisation ? ` ${assignment.organisation.name}` : '';
        toast.success(`${assignment.user.email} sekarang ${roleLabel(assignment.role)}${where}.`);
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
                      {ROLES.map((option) => (
                        <SelectItem key={option} value={option}>
                          {roleLabel(option)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {role === 'CONTRACTOR_ADMIN'
                      ? 'Untuk organisasi yang dipilih beserta subkontraktor di bawahnya.'
                      : 'Berlaku untuk seluruh tenant.'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {role === 'CONTRACTOR_ADMIN' && (
              <FormField
                control={form.control}
                name="organisationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organisasi</FormLabel>
                    <Select value={field.value ?? ''} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={scopeChoices.length ? 'Pilih kontraktor atau subkontraktor' : 'Belum ada kontraktor'}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {scopeChoices.map((organisation) => (
                          <SelectItem key={organisation.id} value={organisation.id}>
                            {organisation.name} · {ORGANISATION_TYPE_LABELS[organisation.type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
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
