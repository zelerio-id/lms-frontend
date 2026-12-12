import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { DEFAULT_REMINDER_DAYS } from '@/api/credential-types';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { parseReminderDays } from '@/lib/credential-types';

/** The fields of one Validity policy version, as the form holds them (text, so an empty box is not a zero). */
export const policyFieldsSchema = z.object({
  noExpiry: z.boolean(),
  durationMonths: z.string().trim(),
  reminderDays: z.string().trim(),
  graceDays: z.string().trim(),
  regulationReference: z.string().trim().max(200, 'Maksimal 200 karakter.'),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Isi tanggal berlaku.'),
});
export type PolicyFieldValues = z.infer<typeof policyFieldsSchema>;

export const EMPTY_POLICY_FIELDS: PolicyFieldValues = {
  noExpiry: false,
  durationMonths: '',
  reminderDays: DEFAULT_REMINDER_DAYS.join(', '),
  graceDays: '0',
  regulationReference: '',
  effectiveDate: '',
};

/** Checks the text fields; returns messages per field, or the values the API takes. */
export function readPolicyFields(values: PolicyFieldValues) {
  const errors: Partial<Record<keyof PolicyFieldValues, string>> = {};
  let durationMonths: number | null = null;
  if (!values.noExpiry) {
    const months = Number(values.durationMonths);
    if (!/^\d+$/.test(values.durationMonths) || months < 1 || months > 600) {
      errors.durationMonths = 'Isi 1 sampai 600 bulan, atau pilih tanpa kedaluwarsa.';
    } else durationMonths = months;
  }
  const reminderDays = parseReminderDays(values.reminderDays);
  if (!reminderDays) errors.reminderDays = 'Hari bilangan bulat 1 sampai 365, paling banyak 10, dipisah koma.';
  const grace = Number(values.graceDays);
  if (!/^\d+$/.test(values.graceDays) || grace > 365) errors.graceDays = 'Isi 0 sampai 365 hari.';
  if (Object.keys(errors).length > 0 || !reminderDays) return { errors, input: null };
  return {
    errors,
    input: {
      durationMonths,
      reminderDays,
      graceDays: grace,
      regulationReference: values.regulationReference || null,
      effectiveDate: values.effectiveDate,
    },
  };
}

/** Form fields for one Validity policy version; `form` must hold `PolicyFieldValues` (possibly with more). */
export function PolicyFields({ form }: { form: UseFormReturn<PolicyFieldValues> }) {
  const noExpiry = form.watch('noExpiry');
  return (
    <>
      <FormField
        control={form.control}
        name="durationMonths"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Masa berlaku (bulan)</FormLabel>
            <FormControl>
              <Input inputMode="numeric" placeholder="12" disabled={noExpiry} {...field} />
            </FormControl>
            <FormMessage />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={noExpiry}
                onChange={(event) => form.setValue('noExpiry', event.target.checked, { shouldValidate: true })}
              />
              Tanpa kedaluwarsa
            </label>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="reminderDays"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Pengingat (hari sebelum kedaluwarsa)</FormLabel>
            <FormControl>
              <Input placeholder="30, 14, 7" {...field} />
            </FormControl>
            <FormDescription>Dipisah koma. Kosongkan jika tidak ada pengingat.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="graceDays"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Masa tenggang (hari)</FormLabel>
            <FormControl>
              <Input inputMode="numeric" {...field} />
            </FormControl>
            <FormDescription>
              Pengingat tetap dikirim selama masa ini. Kredensial yang lewat tanggal tetap berstatus tidak patuh.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="regulationReference"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Rujukan regulasi (opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Mis. Kepmen ESDM 1827 K/30/MEM/2018" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="effectiveDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Berlaku mulai</FormLabel>
            <FormControl>
              <Input type="date" {...field} />
            </FormControl>
            <FormDescription>Berlaku untuk kredensial yang diterbitkan sejak tanggal ini.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
