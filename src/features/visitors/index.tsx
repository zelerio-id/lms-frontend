import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useMasterData } from '@/api/master-data';
import { useCancelVisit, useCreateVisit, useVisitLink, useVisits } from '@/api/visitors';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';

/** Visitors: register a visit, send the link, see who read the briefing. Details are deleted after the retention period. */
export function Visitors({ tenantId }: { tenantId: string }) {
  const visits = useVisits(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const create = useCreateVisit(tenantId);
  const relink = useVisitLink(tenantId);
  const cancel = useCancelVisit(tenantId);
  const [form, setForm] = useState({ siteId: '', name: '', company: '', hostName: '', visitDate: '' });
  const [link, setLink] = useState<string | null>(null);
  const activeSites = (sites.data ?? []).filter((s) => s.active);

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success('Tautan disalin.');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      { ...form, siteId: form.siteId || activeSites[0]?.id || '', visitDate: form.visitDate || undefined },
      {
        onSuccess: (created) => {
          setLink(created.link);
          setForm({ ...form, name: '', company: '', hostName: '' });
        },
      },
    );
  };

  return (
    <>
      <Header>
        <h1 className="text-lg font-semibold">Tamu</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          Tamu membaca briefing keselamatan dari tautan, lalu mendapat QR harian untuk gerbang. Tidak ada data pekerja atau kredensial yang dibuat; data tamu dihapus otomatis setelah masa simpan.
        </p>
        <form onSubmit={submit} className="mb-4 grid max-w-2xl gap-3 rounded-md border p-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="visit-name">Nama tamu</Label>
            <Input id="visit-name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="visit-company">Perusahaan</Label>
            <Input id="visit-company" required minLength={2} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="visit-host">Penerima tamu</Label>
            <Input id="visit-host" required minLength={2} value={form.hostName} onChange={(e) => setForm({ ...form, hostName: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="visit-site">Site</Label>
            <select id="visit-site" className={selectClass} value={form.siteId || activeSites[0]?.id || ''} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
              {activeSites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="visit-date">Tanggal (kosong = hari ini)</Label>
            <Input id="visit-date" type="date" value={form.visitDate} onChange={(e) => setForm({ ...form, visitDate: e.target.value })} />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={create.isPending}>
              Daftarkan kunjungan
            </Button>
          </div>
        </form>
        <ErrorBox error={create.error ?? visits.error ?? relink.error ?? cancel.error} />
        {link && (
          <div className="bg-muted mb-4 flex flex-wrap items-center gap-2 rounded-md p-3 text-sm" role="status">
            <span>Kirim tautan ini ke tamu:</span>
            <code className="break-all">{link}</code>
            <Button size="sm" variant="secondary" onClick={() => void copy(link)}>
              Salin
            </Button>
          </div>
        )}
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tamu</TableHead>
                <TableHead>Penerima</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.isLoading ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : (visits.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground text-center">
                    Belum ada kunjungan.
                  </TableCell>
                </TableRow>
              ) : (
                (visits.data ?? []).map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      {v.name}
                      <span className="text-muted-foreground block text-xs">{v.company}</span>
                    </TableCell>
                    <TableCell>{v.hostName}</TableCell>
                    <TableCell>{v.site.name}</TableCell>
                    <TableCell>{formatDay(v.visitDate)}</TableCell>
                    <TableCell>{v.cancelledAt ? <Badge variant="outline">Dibatalkan</Badge> : v.briefedAt ? <Badge>Sudah briefing</Badge> : <Badge variant="secondary">Belum briefing</Badge>}</TableCell>
                    <TableCell className="text-right">
                      {!v.cancelledAt && (
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              relink.mutate(v.id, { onSuccess: (r) => setLink(r.link) })
                            }
                          >
                            Tautan baru
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancel.mutate(v.id)}>
                            Batalkan
                          </Button>
                        </div>
                      )}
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
