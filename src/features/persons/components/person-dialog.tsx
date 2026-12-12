import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Attachment } from '@/api/attachments';
import { useOrganisations } from '@/api/organisations';
import { useCreatePerson, useUpdatePerson, type Person } from '@/api/persons';
import { AttachmentUpload } from '@/components/attachment-upload';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  workerId: z
    .string()
    .trim()
    .max(40, 'Maksimal 40 karakter.')
    .refine((value) => value === '' || /^[A-Za-z0-9][A-Za-z0-9._\-/]{1,}$/.test(value), 'Huruf, angka dan . _ - / saja, minimal 2 karakter.'),
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
  badgeNumber: z.string().trim().max(40, 'Maksimal 40 karakter.'),
  nik: z.string().trim().refine((value) => value === '' || /^\d{16}$/.test(value), 'NIK harus 16 angka.'),
  organisationId: z.string().min(1, 'Pilih organisasi.'),
});
type Values = z.infer<typeof schema>;

/**
 * Registers a Person (`person` absent) or changes one. The Worker ID is chosen
 * only at registration; left empty, the system numbers the Person. The NIK is
 * never shown back: an empty field on change keeps the stored one.
 */
export function PersonDialog({
  tenantId,
  person,
  open,
  onClose,
}: {
  tenantId: string;
  person?: Person;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const organisations = useOrganisations(tenantId);
  const create = useCreatePerson(tenantId);
  const update = useUpdatePerson(tenantId, person?.id ?? '');
  const [photo, setPhoto] = useState<Attachment | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [clearNik, setClearNik] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { workerId: '', name: '', badgeNumber: '', nik: '', organisationId: '' },
  });

  // The API narrows what the user may register under; the list is already their scope.
  const choices = (organisations.data ?? []).filter((organisation) => organisation.active);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setPhoto(null);
    setPhotoChanged(false);
    setClearNik(false);
    form.reset({
      workerId: person?.workerId ?? '',
      name: person?.name ?? '',
      badgeNumber: person?.badgeNumber ?? '',
      nik: '',
      organisationId: person?.organisation.id ?? (choices.length === 1 ? choices[0]!.id : ''),
    });
    // Reset when the dialog opens, or when the choices first arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, person?.id, choices.length]);

  const pending = create.isPending || update.isPending;

  function onError(error: unknown) {
    if (error instanceof ApiError && error.code === 'WORKER_ID_TAKEN') {
      form.setError('workerId', { message: ERROR_MESSAGES.WORKER_ID_TAKEN });
    } else if (!applyApiErrors(form, error)) {
      setServerError(error);
    }
  }

  function submit(values: Values) {
    setServerError(null);
    if (!person) {
      create.mutate(
        {
          workerId: values.workerId || undefined,
          name: values.name,
          badgeNumber: values.badgeNumber || undefined,
          nik: values.nik || undefined,
          organisationId: values.organisationId,
          photoId: photo?.id,
        },
        {
          onSuccess: (created) => {
            toast.success(`${created.name} didaftarkan dengan ID ${created.workerId}.`);
            onClose();
            void navigate({
              to: '/tenants/$tenantId/persons/$personId',
              params: { tenantId, personId: created.id },
            });
          },
          onError,
        },
      );
      return;
    }
    update.mutate(
      {
        name: values.name,
        badgeNumber: values.badgeNumber || null,
        ...(values.nik ? { nik: values.nik } : clearNik ? { nik: null } : {}),
        ...(photoChanged ? { photoId: photo?.id ?? null } : {}),
      },
      {
        onSuccess: () => {
          toast.success('Data pekerja disimpan.');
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
          <DialogTitle>{person ? 'Ubah data pekerja' : 'Daftarkan pekerja'}</DialogTitle>
          <DialogDescription>
            {person
              ? 'ID pekerja dan organisasi pendaftar tidak bisa diubah.'
              : 'Penempatan di site dan posisi ditambahkan setelah pekerja terdaftar.'}
          </DialogDescription>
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
                    <Input autoFocus placeholder="Budi Santoso" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!person && (
              <>
                <FormField
                  control={form.control}
                  name="organisationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Organisasi</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Pilih organisasi" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {choices.map((organisation) => (
                            <SelectItem key={organisation.id} value={organisation.id}>
                              {organisation.name}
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
                  name="workerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID pekerja (opsional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Kosongkan agar dibuat otomatis" {...field} />
                      </FormControl>
                      <FormDescription>
                        Nomor induk dari pemegang IUP. Kosong: dibuat otomatis, mis. BK-0001.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
            <FormField
              control={form.control}
              name="badgeNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nomor badge (opsional)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nik"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>NIK (opsional)</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder={person?.hasNik ? `Tersimpan, berakhir ${person.nikLast4 ?? '••••'}` : '16 angka'}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Disimpan terenkripsi. Tidak dipakai untuk pencarian.
                    {person?.hasNik && ' Kosongkan agar tidak berubah.'}
                  </FormDescription>
                  <FormMessage />
                  {person?.hasNik && (
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={clearNik} onChange={(event) => setClearNik(event.target.checked)} />
                      Hapus NIK tersimpan
                    </label>
                  )}
                </FormItem>
              )}
            />
            <div className="grid gap-1">
              <AttachmentUpload
                tenantId={tenantId}
                label={person?.photo ? 'Ganti foto wajah' : 'Foto wajah'}
                value={photo}
                onChange={(next) => {
                  setPhoto(next);
                  setPhotoChanged(true);
                }}
              />
              <p className="text-muted-foreground text-xs">JPEG, PNG atau WebP. Wajib sebelum kartu QR diterbitkan.</p>
            </div>
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? 'Menyimpan…' : person ? 'Simpan' : 'Daftarkan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
