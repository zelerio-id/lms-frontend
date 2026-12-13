import { z } from 'zod';
import type { UseFormReturn } from 'react-hook-form';
import type { RoleOffer } from '@/api/access';
import { ORGANISATION_TYPE_LABELS, type Organisation } from '@/api/organisations';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { roleLabel, type OfferRole } from '@/lib/access';

const WHOLE_TENANT = 'tenant';

/** The fields of an invitation or a grant: who, which role, where, and for an auditor how long. */
export const offerSchema = z
  .object({
    email: z.string().trim().email('Masukkan email yang valid.'),
    role: z.enum(['TENANT_ADMIN', 'APPROVER', 'VERIFIER', 'CONTRACTOR_ADMIN', 'AUDITOR', 'INSTRUCTOR', 'ASSESSOR'], {
      message: 'Pilih peran.',
    }),
    /** An Organisation id, or WHOLE_TENANT (auditor only). */
    organisationId: z.string().optional(),
    /** Dates as `<input type="date">` gives them: YYYY-MM-DD. */
    accessFrom: z.string().optional(),
    accessUntil: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.role === 'CONTRACTOR_ADMIN' && !values.organisationId) {
      ctx.addIssue({ code: 'custom', path: ['organisationId'], message: 'Pilih organisasi.' });
    }
    if (values.role !== 'AUDITOR') return;
    if (!values.accessUntil) {
      ctx.addIssue({ code: 'custom', path: ['accessUntil'], message: 'Isi tanggal akhir akses.' });
      return;
    }
    if (endOfDay(values.accessUntil) <= new Date()) {
      ctx.addIssue({ code: 'custom', path: ['accessUntil'], message: 'Tanggal akhir harus hari ini atau setelahnya.' });
    } else if (values.accessFrom && values.accessUntil < values.accessFrom) {
      ctx.addIssue({ code: 'custom', path: ['accessUntil'], message: 'Tanggal akhir tidak boleh sebelum tanggal mulai.' });
    }
  });
export type OfferValues = z.infer<typeof offerSchema>;

/** Errors the API raises that belong on one field rather than in the box. */
export const OFFER_FIELD_ERRORS = {
  USER_NOT_FOUND: 'email',
  INVITEE_HAS_ACCOUNT: 'email',
  ROLE_ALREADY_ASSIGNED: 'role',
  INVITATION_ALREADY_PENDING: 'role',
  INVITATION_ROLE_NOT_ALLOWED: 'role',
  ORGANISATION_NOT_FOUND: 'organisationId',
  ORGANISATION_INACTIVE: 'organisationId',
  ACCESS_PERIOD_ENDED: 'accessUntil',
} as const satisfies Record<string, keyof OfferValues>;

const startOfDay = (date: string) => new Date(`${date}T00:00:00`);
const endOfDay = (date: string) => new Date(`${date}T23:59:59`);

/** The request body for the form's values; a day is local time, from its start to its end. */
export function toOffer({ email, role, organisationId, accessFrom, accessUntil }: OfferValues): RoleOffer {
  if (role === 'CONTRACTOR_ADMIN') return { email, role, organisationId: organisationId! };
  if (role === 'AUDITOR') {
    return {
      email,
      role,
      ...(organisationId && organisationId !== WHOLE_TENANT && { organisationId }),
      ...(accessFrom && { accessFrom: startOfDay(accessFrom).toISOString() }),
      accessUntil: endOfDay(accessUntil!).toISOString(),
    };
  }
  return { email, role };
}

/** Active Contractors and Subcontractors, the Organisations a role can be scoped to. */
export function scopeChoices(organisations: Organisation[] | undefined, excludeIds: readonly string[] = []) {
  return (organisations ?? []).filter(
    (organisation) => organisation.type !== 'IUP_HOLDER' && organisation.active && !excludeIds.includes(organisation.id),
  );
}

const SCOPE_HINT: Record<OfferRole, string> = {
  TENANT_ADMIN: 'Berlaku untuk seluruh tenant.',
  APPROVER: 'Berlaku untuk seluruh tenant.',
  VERIFIER: 'Berlaku untuk seluruh tenant.',
  CONTRACTOR_ADMIN: 'Untuk organisasi yang dipilih beserta subkontraktor di bawahnya.',
  AUDITOR: 'Hanya bisa membaca, selama masa akses yang ditentukan.',
  INSTRUCTOR: 'Menjalankan kelas tatap muka: kehadiran dan hasil.',
  ASSESSOR: 'Menilai kemampuan praktik di lapangan, sesuai wewenang yang diberikan admin.',
};

/** Email, role, and the scope and period fields that role needs. Shared by invite and grant. */
export function RoleOfferFields({
  form,
  roles,
  organisations,
}: {
  form: UseFormReturn<OfferValues>;
  roles: readonly OfferRole[];
  /** Already narrowed to what the user may pick (see `scopeChoices`). */
  organisations: Organisation[];
}) {
  const role = form.watch('role');

  return (
    <>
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
            <Select
              value={field.value ?? ''}
              onValueChange={(value) => {
                field.onChange(value);
                form.setValue('organisationId', value === 'AUDITOR' ? WHOLE_TENANT : undefined);
                form.clearErrors(['organisationId', 'accessUntil']);
              }}
            >
              <FormControl>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {roles.map((option) => (
                  <SelectItem key={option} value={option}>
                    {roleLabel(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {role && <FormDescription>{SCOPE_HINT[role]}</FormDescription>}
            <FormMessage />
          </FormItem>
        )}
      />
      {(role === 'CONTRACTOR_ADMIN' || role === 'AUDITOR') && (
        <FormField
          control={form.control}
          name="organisationId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{role === 'AUDITOR' ? 'Cakupan' : 'Organisasi'}</FormLabel>
              <Select value={field.value ?? ''} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={organisations.length ? 'Pilih kontraktor atau subkontraktor' : 'Belum ada organisasi yang bisa dipilih'}
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {role === 'AUDITOR' && <SelectItem value={WHOLE_TENANT}>Seluruh tenant</SelectItem>}
                  {organisations.map((organisation) => (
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
      {role === 'AUDITOR' && (
        <div className="grid grid-cols-2 items-start gap-4">
          <FormField
            control={form.control}
            name="accessFrom"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Akses mulai</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormDescription>Kosong = langsung.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="accessUntil"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Akses sampai</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
    </>
  );
}
