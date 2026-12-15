import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useKiosks, useCreateKiosk, useResetKioskKey, useUpdateKiosk, type IssuedKioskKey } from '@/api/kiosks';
import { useMasterData } from '@/api/master-data';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { intlLocale } from '@/i18n';

const dateTime = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** Kiosks (ticket 10, ADR 0009): register a shared device, hand over its key once, reset it or switch it off. */
export function Kiosks({ tenantId }: { tenantId: string }) {
  const kiosks = useKiosks(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const create = useCreateKiosk(tenantId);
  const update = useUpdateKiosk(tenantId);
  const reset = useResetKioskKey(tenantId);
  const [form, setForm] = useState({ siteId: '', name: '' });
  const [issued, setIssued] = useState<IssuedKioskKey | null>(null);
  const activeSites = (sites.data ?? []).filter((s) => s.active);
  const kioskUrl = `${window.location.origin}/kiosk`;

  const copy = async (value: string, message: string) => {
    await navigator.clipboard.writeText(value);
    toast.success(message);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      { siteId: form.siteId || activeSites[0]?.id || '', name: form.name },
      {
        onSuccess: (result) => {
          setIssued(result);
          setForm({ ...form, name: '' });
        },
      },
    );
  };

  return (
    <>
      <Header>
        <h1 className="text-lg font-semibold">Kiosk</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          Kiosk adalah perangkat bersama di gerbang atau ruang pelatihan. Pekerja memindai kartu QR dan mengetik PIN, melakukan satu hal (status, kuis, SOP), lalu layar kembali ke awal. Kunci perangkat hanya tampil sekali: ketik di perangkat saat pertama dipasang.
        </p>
        <form onSubmit={submit} className="mb-4 grid max-w-2xl gap-3 rounded-md border p-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="kiosk-name">Nama perangkat</Label>
            <Input id="kiosk-name" required maxLength={100} placeholder="Kiosk gerbang utama" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="kiosk-site">Site</Label>
            <ChoiceSelect id="kiosk-site" value={form.siteId || activeSites[0]?.id || ''} onChange={(siteId) => setForm({ ...form, siteId })} options={activeSites.map((s) => ({ value: s.id, label: s.name }))} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={create.isPending || activeSites.length === 0}>
              Daftarkan perangkat
            </Button>
          </div>
        </form>
        <ErrorBox error={create.error ?? kiosks.error ?? update.error ?? reset.error} />
        {issued && (
          <div className="bg-muted mb-4 grid max-w-2xl gap-2 rounded-md p-3 text-sm" role="status">
            <p>
              Kunci untuk <strong>{issued.kiosk.name}</strong> ({issued.kiosk.site.name}). Salin sekarang, tidak akan ditampilkan lagi.
            </p>
            <code className="break-all">{issued.key}</code>
            <p className="text-muted-foreground">
              Buka <code>{kioskUrl}</code> di perangkat, lalu tempel kunci ini sekali.
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => void copy(issued.key, 'Kunci disalin.')}>
                Salin kunci
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setIssued(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Perangkat</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Terakhir dipakai</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {kiosks.isLoading ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : (kiosks.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    Belum ada perangkat kiosk.
                  </TableCell>
                </TableRow>
              ) : (
                (kiosks.data ?? []).map((k) => (
                  <TableRow key={k.id}>
                    <TableCell>{k.name}</TableCell>
                    <TableCell>{k.site.name}</TableCell>
                    <TableCell>{k.lastSeenAt ? dateTime.format(new Date(k.lastSeenAt)) : 'Belum pernah'}</TableCell>
                    <TableCell>{k.active ? <Badge>Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => reset.mutate(k.id, { onSuccess: setIssued })}>
                          Kunci baru
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: k.id, active: !k.active })}>
                          {k.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Main>
    </>
  );
}
