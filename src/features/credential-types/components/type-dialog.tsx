import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCourses } from '@/api/courses';
import {
  CATEGORY_LABELS,
  useCreateCredentialType,
  useUpdateCredentialType,
  type CredentialCategory,
  type CredentialType,
} from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
  category: z.string().min(1, 'Pilih kategori.'),
  issuer: z.string().trim().max(120, 'Maksimal 120 karakter.'),
  needsVerification: z.boolean(),
  needsEndorsement: z.boolean(),
  employerBound: z.boolean(),
  earnedByCourseId: z.string(),
});
type Values = z.infer<typeof schema>;

const FLAGS = [
  ['needsVerification', 'Butuh verifikasi', 'Kredensial yang diinput admin kontraktor berstatus menunggu sampai admin tenant memeriksanya.'],
  ['needsEndorsement', 'Butuh pengesahan', 'Setelah diverifikasi, harus disahkan penyetuju sebelum berlaku.'],
  ['employerBound', 'Terikat pemberi kerja', 'Hanya berlaku selama pemegangnya bekerja untuk organisasi yang mengurusnya, dan dicabut saat penempatan berakhir.'],
] as const;

/** Adds a Credential type (`type` absent) or changes one. The validity rule is a separate step, with versions. */
export function TypeDialog({
  tenantId,
  type,
  open,
  onClose,
}: {
  tenantId: string;
  type?: CredentialType;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const create = useCreateCredentialType(tenantId);
  const update = useUpdateCredentialType(tenantId, type?.id ?? '');
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', category: '', issuer: '', needsVerification: true, needsEndorsement: false, employerBound: false, earnedByCourseId: '' },
  });
  const courses = useCourses(tenantId);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset({
      name: type?.name ?? '',
      category: type?.category ?? '',
      issuer: type?.issuer ?? '',
      needsVerification: type?.needsVerification ?? true,
      needsEndorsement: type?.needsEndorsement ?? false,
      employerBound: type?.employerBound ?? false,
      earnedByCourseId: type?.earnedByCourse?.id ?? '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type?.id]);

  function onError(error: unknown) {
    if (error instanceof ApiError && error.code === 'CREDENTIAL_TYPE_NAME_TAKEN') {
      form.setError('name', { message: ERROR_MESSAGES.CREDENTIAL_TYPE_NAME_TAKEN });
    } else if (!applyApiErrors(form, error)) {
      setServerError(error);
    }
  }

  function submit(values: Values) {
    setServerError(null);
    const category = values.category as CredentialCategory;
    if (!type) {
      create.mutate(
        {
          name: values.name,
          category,
          issuer: values.issuer || undefined,
          needsVerification: values.needsVerification,
          needsEndorsement: values.needsEndorsement,
          employerBound: values.employerBound,
          earnedByCourseId: values.earnedByCourseId || null,
        },
        {
          onSuccess: (created) => {
            toast.success(`${created.name} ditambahkan. Atur masa berlakunya agar bisa dipakai.`);
            onClose();
            void navigate({ to: '/tenants/$tenantId/credential-types/$typeId', params: { tenantId, typeId: created.id } });
          },
          onError,
        },
      );
      return;
    }
    update.mutate(
      {
        name: values.name,
        category,
        issuer: values.issuer || null,
        needsVerification: values.needsVerification,
        needsEndorsement: values.needsEndorsement,
        employerBound: values.employerBound,
        earnedByCourseId: values.earnedByCourseId || null,
      },
      {
        onSuccess: () => {
          toast.success('Jenis kredensial disimpan.');
          onClose();
        },
        onError,
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{type ? 'Ubah jenis kredensial' : 'Tambah jenis kredensial'}</DialogTitle>
          <DialogDescription>Masa berlaku diatur terpisah, dengan versi.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama</FormLabel>
                  <FormControl>
                    <Input autoFocus placeholder="SIO Forklift" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kategori</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih kategori" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="issuer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Penerbit (opsional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Mis. Kemnaker, BNSP" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {FLAGS.map(([name, label, help]) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <input type="checkbox" checked={field.value} onChange={(event) => field.onChange(event.target.checked)} />
                      {label}
                    </label>
                    <FormDescription>{help}</FormDescription>
                  </FormItem>
                )}
              />
            ))}
            <FormField
              control={form.control}
              name="earnedByCourseId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Diperoleh lewat kursus (opsional)</FormLabel>
                  <select
                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                  >
                    <option value="">Tidak ada, hanya diinput dari dokumen</option>
                    {(courses.data ?? []).map((course) => (
                      <option key={course.id} value={course.id} disabled={course.earns !== null && course.earns.id !== type?.id}>
                        {course.title}
                        {course.earns && course.earns.id !== type?.id ? ` (sudah dipakai ${course.earns.name})` : ''}
                      </option>
                    ))}
                  </select>
                  <FormDescription>
                    Menyelesaikan kursus ini otomatis mencatat kredensialnya, tanpa pemeriksaan dokumen. Input manual dari dokumen tetap bisa.
                  </FormDescription>
                </FormItem>
              )}
            />
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {create.isPending || update.isPending ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
