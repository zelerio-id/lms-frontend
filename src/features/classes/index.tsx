import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useRoleAssignments } from '@/api/access';
import {
  useAttend,
  useCancelClass,
  useClass,
  useClasses,
  useCreateClass,
  useDecide,
  useDownloadSheet,
  useEnrolGaps,
  useEnrolInClass,
  type ClassOutcome,
} from '@/api/classes';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { usePersons } from '@/api/persons';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canViewTenant } from '@/lib/access';
import { useSession } from '@/lib/use-session';

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';
const OUTCOME_LABELS: Record<ClassOutcome, string> = { ENROLLED: 'Terdaftar', ATTENDED: 'Hadir', PASSED: 'Lulus', FAILED: 'Tidak lulus' };
const when = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Classroom sessions: admins schedule and enrol; the instructor takes attendance and records who passed. */
export function Classes({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const list = useClasses(tenantId);
  const cancel = useCancelClass(tenantId);
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = list.data ?? [];

  return (
    <>
      <Header>
        <h1 className="text-lg font-semibold">Kelas tatap muka</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          Kehadiran diambil dengan memindai kartu QR pekerja, atau dengan ID pekerja. Hanya yang dinyatakan lulus yang mendapat kredensial.
        </p>
        {isAdmin && <NewClass tenantId={tenantId} />}
        <ErrorBox error={list.error ?? cancel.error} />
        <div className="mt-4 overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kelas</TableHead>
                <TableHead>Waktu</TableHead>
                <TableHead>Instruktur</TableHead>
                <TableHead>Peserta</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isLoading ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    Belum ada kelas.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      {c.title}
                      {c.cancelledAt && <Badge variant="outline" className="ml-2">Dibatalkan</Badge>}
                      <span className="text-muted-foreground block text-xs">
                        {c.site.name}
                        {c.credentialType && ` · memberi ${c.credentialType.name}`}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{when(c.startsAt)}</TableCell>
                    <TableCell>{c.instructor.name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {c.enrolled}/{c.capacity} · hadir {c.attended} · lulus {c.passed}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => setOpenId(openId === c.id ? null : c.id)}>
                        Buka
                      </Button>
                      {isAdmin && !c.cancelledAt && (
                        <Button size="sm" variant="ghost" onClick={() => cancel.mutate(c.id)}>
                          Batalkan
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {openId && <Session key={openId} tenantId={tenantId} classId={openId} isAdmin={isAdmin} />}
      </Main>
    </>
  );
}

function NewClass({ tenantId }: { tenantId: string }) {
  const sites = useMasterData(tenantId, 'sites');
  const types = useCredentialTypes(tenantId);
  const access = useRoleAssignments(tenantId, 1);
  const create = useCreateClass(tenantId);
  const instructors = (access.data?.data ?? []).filter((r) => r.role === 'INSTRUCTOR');
  const [form, setForm] = useState({ title: '', siteId: '', instructorId: '', startsAt: '', capacity: '20', typeId: '' });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      {
        title: form.title,
        siteId: form.siteId || (sites.data ?? []).find((s) => s.active)?.id || '',
        instructorId: form.instructorId || instructors[0]?.user.id || '',
        startsAt: new Date(form.startsAt).toISOString(),
        capacity: Number(form.capacity),
        ...(form.typeId ? { credentialTypeId: form.typeId } : {}),
      },
      { onSuccess: () => { toast.success('Kelas dijadwalkan.'); setForm({ ...form, title: '' }); } },
    );
  };
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-3 rounded-md border p-4 sm:grid-cols-2">
      <div className="grid gap-1">
        <Label htmlFor="class-title">Judul kelas</Label>
        <Input id="class-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-start">Waktu mulai</Label>
        <Input id="class-start" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-site">Site</Label>
        <select id="class-site" className={selectClass} value={form.siteId || (sites.data ?? []).find((s) => s.active)?.id || ''} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
          {(sites.data ?? []).filter((s) => s.active).map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-instructor">Instruktur</Label>
        <select id="class-instructor" className={selectClass} value={form.instructorId || instructors[0]?.user.id || ''} onChange={(e) => setForm({ ...form, instructorId: e.target.value })}>
          {instructors.length === 0 && <option value="">Belum ada instruktur (undang dengan peran Instruktur)</option>}
          {instructors.map((r) => (
            <option key={r.id} value={r.user.id}>{r.user.name ?? r.user.email}</option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-cap">Kapasitas</Label>
        <Input id="class-cap" type="number" min={1} max={1000} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-type">Kredensial bagi yang lulus</Label>
        <select id="class-type" className={selectClass} value={form.typeId} onChange={(e) => setForm({ ...form, typeId: e.target.value })}>
          <option value="">Tidak ada</option>
          {(types.data ?? []).filter((t) => t.active).map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <ErrorBox error={create.error} />
        {instructors.length === 0 && !access.isLoading && (
          <p className="text-muted-foreground mb-2 text-sm">
            Belum ada instruktur. Undang pengguna dengan peran Instruktur dari halaman tenant (Undangan), lalu kembali ke sini.
          </p>
        )}
        <Button type="submit" disabled={create.isPending || instructors.length === 0}>
          Jadwalkan kelas
        </Button>
      </div>
    </form>
  );
}

function Session({ tenantId, classId, isAdmin }: { tenantId: string; classId: string; isAdmin: boolean }) {
  const detail = useClass(tenantId, classId);
  const attend = useAttend(tenantId, classId);
  const decide = useDecide(tenantId, classId);
  const enrol = useEnrolInClass(tenantId, classId);
  const gaps = useEnrolGaps(tenantId, classId);
  const sheet = useDownloadSheet(tenantId);
  const [scan, setScan] = useState('');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const people = usePersons(tenantId, { page: 1, q: debounced });
  const data = detail.data;
  if (detail.isLoading) return <Skeleton className="mt-6 h-32 w-full" />;
  if (!data) return <ErrorBox error={detail.error} />;
  const open = !data.cancelledAt;

  const submitScan = (event: FormEvent) => {
    event.preventDefault();
    const value = scan.trim();
    if (!value) return;
    // A QR token is long and URL-safe; a Worker ID is short.
    attend.mutate(value.length > 20 ? { qrToken: value.split('/').pop() } : { workerId: value }, { onSuccess: () => setScan('') });
  };

  return (
    <section className="mt-6 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {data.title}: {when(data.startsAt)}
        </h2>
        <Button size="sm" variant="outline" disabled={sheet.isPending} onClick={() => sheet.mutate(classId)}>
          Unduh daftar hadir (PDF)
        </Button>
      </div>
      <ErrorBox error={attend.error ?? decide.error ?? enrol.error ?? gaps.error ?? sheet.error} />
      {open && (
        <form onSubmit={submitScan} className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <Label htmlFor="scan">Hadir: pindai QR atau ketik ID pekerja</Label>
            <Input id="scan" autoFocus className="w-72" value={scan} onChange={(e) => setScan(e.target.value)} />
          </div>
          <Button type="submit" disabled={attend.isPending}>
            Catat hadir
          </Button>
        </form>
      )}
      {open && isAdmin && (
        <div className="grid gap-2 rounded-md border p-3">
          <p className="text-sm font-medium">Tambah peserta</p>
          <div className="flex flex-wrap items-center gap-2">
            <Input aria-label="Cari pekerja" placeholder="Cari nama atau ID" className="w-64" value={q} onChange={(e) => setQ(e.target.value)} />
            {data.credentialType && (
              <Button
                size="sm"
                variant="secondary"
                disabled={gaps.isPending}
                onClick={() => gaps.mutate(undefined, { onSuccess: (r) => toast.success(`${r.enrolled} didaftarkan, ${r.skipped} tidak muat.`) })}
              >
                Daftarkan yang belum punya {data.credentialType.name}
              </Button>
            )}
          </div>
          {debounced && (
            <ul className="grid gap-1 text-sm">
              {(people.data?.data ?? []).slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span>{p.name} <span className="text-muted-foreground text-xs">{p.workerId}</span></span>
                  <Button size="sm" variant="ghost" disabled={enrol.isPending} onClick={() => enrol.mutate([p.id])}>
                    Tambah
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pekerja</TableHead>
              <TableHead>Kontraktor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.roster.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground text-center">
                  Belum ada peserta.
                </TableCell>
              </TableRow>
            )}
            {data.roster.map((r) => (
              <TableRow key={r.person.id}>
                <TableCell>
                  {r.person.name} <span className="text-muted-foreground text-xs">{r.person.workerId}</span>
                </TableCell>
                <TableCell>{r.organisation.name}</TableCell>
                <TableCell>
                  {OUTCOME_LABELS[r.outcome]}
                  {r.attendedVia && <span className="text-muted-foreground block text-xs">via {r.attendedVia === 'QR' ? 'QR' : 'ID pekerja'}</span>}
                </TableCell>
                <TableCell className="text-right">
                  {open && r.outcome === 'ATTENDED' && (
                    <div className="flex justify-end gap-1">
                      <Button size="sm" onClick={() => decide.mutate({ personId: r.person.id, outcome: 'PASSED' })}>
                        Lulus
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => decide.mutate({ personId: r.person.id, outcome: 'FAILED' })}>
                        Tidak lulus
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
