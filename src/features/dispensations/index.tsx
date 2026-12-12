import { Link } from '@tanstack/react-router';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useApproveDispensation,
  useDispensationList,
  useDispensationSettings,
  useUpdateDispensationSettings,
  type Dispensation,
} from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canDecideDispensations, canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { DISPENSATION_STATUSES, DISPENSATION_STATUS_LABELS, dispensationStatusLabel, type DispensationStatus } from '@/lib/dispensations';
import { useSession } from '@/lib/use-session';
import { DispensationDecisionDialog, type DecisionKind } from './components/decision-dialog';

/** Dispensations: the approvers' queue, and the history for everyone who may read them. */
export function DispensationList({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const canDecide = canDecideDispensations(user, tenantId);
  const isAdmin = canViewTenant(user, tenantId);
  const [status, setStatus] = useState<DispensationStatus | undefined>(canDecide ? 'PENDING' : undefined);
  const [page, setPage] = useState(1);
  const list = useDispensationList(tenantId, { status, page });
  const approve = useApproveDispensation(tenantId);
  const [deciding, setDeciding] = useState<{ kind: DecisionKind; row: Dispensation } | null>(null);
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const pick = (value: DispensationStatus | undefined) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Dispensasi</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Dispensasi</h2>
          <p className="text-muted-foreground">
            Izin sementara untuk pekerja yang belum memenuhi satu aturan matriks. Diajukan admin, diputuskan penyetuju.
          </p>
        </div>
        <ErrorBox error={list.error ?? approve.error} />
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Saring status">
          <Button size="sm" variant={status === undefined ? 'default' : 'outline'} aria-pressed={status === undefined} onClick={() => pick(undefined)}>
            Semua
          </Button>
          {DISPENSATION_STATUSES.map((value) => (
            <Button key={value} size="sm" variant={status === value ? 'default' : 'outline'} aria-pressed={status === value} onClick={() => pick(value)}>
              {DISPENSATION_STATUS_LABELS[value]}
            </Button>
          ))}
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pekerja</TableHead>
                <TableHead>Aturan</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead>Alasan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isPending && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!list.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    Tidak ada dispensasi.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const live = row.status === 'PENDING' || row.status === 'APPROVED';
                // An approver or admin may end any live one; a contractor admin only takes back one still waiting.
                const mayWithdraw = row.status === 'PENDING' || (live && (canDecide || isAdmin));
                return (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-40 break-words whitespace-normal">
                      <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="font-medium hover:underline">
                        {row.person.name}
                      </Link>
                      <div className="text-muted-foreground font-mono text-xs break-all">{row.person.workerId}</div>
                    </TableCell>
                    <TableCell className="max-w-44 break-words whitespace-normal">
                      {row.requirement.credentialType.name}
                      <div className="text-muted-foreground text-xs">
                        {row.requirement.position.name} · {row.site.name}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDay(row.startDate)} – {formatDay(row.endDate)}
                    </TableCell>
                    <TableCell className="max-w-56 break-words whitespace-normal">
                      {row.reason}
                      <div className="text-muted-foreground text-xs">Diajukan {row.requestedBy.name}</div>
                      {row.decisionReason && <div className="text-muted-foreground text-xs">Ditolak: {row.decisionReason}</div>}
                      {row.withdrawnReason && <div className="text-muted-foreground text-xs">Dicabut: {row.withdrawnReason}</div>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.inForce ? 'default' : row.status === 'PENDING' ? 'secondary' : 'outline'}>
                        {dispensationStatusLabel(row.status, row.inForce)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-36 flex-wrap justify-end gap-1">
                        {canDecide && row.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              disabled={approve.isPending}
                              aria-label={`Setujui dispensasi ${row.person.name}`}
                              onClick={() => approve.mutate(row.id, { onSuccess: () => toast.success('Dispensasi disetujui.') })}
                            >
                              <Check />
                              Setujui
                            </Button>
                            <Button size="sm" variant="outline" aria-label={`Tolak dispensasi ${row.person.name}`} onClick={() => setDeciding({ kind: 'reject', row })}>
                              <X />
                              Tolak
                            </Button>
                          </>
                        )}
                        {mayWithdraw && (
                          <Button size="sm" variant="ghost" aria-label={`Cabut dispensasi ${row.person.name}`} onClick={() => setDeciding({ kind: 'withdraw', row })}>
                            {row.status === 'PENDING' && !canDecide ? 'Tarik' : 'Cabut'}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
        {isAdmin && <MaxDaysSetting tenantId={tenantId} />}
        <DispensationDecisionDialog tenantId={tenantId} kind={deciding?.kind ?? 'reject'} dispensation={deciding?.row ?? null} onClose={() => setDeciding(null)} />
      </Main>
    </>
  );
}

/** The longest a Dispensation may last in this Tenant. */
function MaxDaysSetting({ tenantId }: { tenantId: string }) {
  const settings = useDispensationSettings(tenantId);
  const update = useUpdateDispensationSettings(tenantId);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (settings.data) setValue(String(settings.data.maxDays));
  }, [settings.data]);
  const days = Number(value);
  const valid = Number.isInteger(days) && days >= 1 && days <= 365;
  return (
    <section className="mt-8 max-w-sm">
      <h3 className="mb-2 text-sm font-semibold">Batas lama dispensasi</h3>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) update.mutate(days, { onSuccess: () => toast.success('Batas disimpan.') });
        }}
      >
        <div className="grid gap-1">
          <label htmlFor="max-days" className="text-muted-foreground text-xs">
            Hari (1–365)
          </label>
          <Input id="max-days" type="number" min={1} max={365} value={value} onChange={(event) => setValue(event.target.value)} className="w-28" />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!valid || update.isPending || days === settings.data?.maxDays}>
          Simpan
        </Button>
      </form>
      <ErrorBox error={settings.error ?? update.error} />
    </section>
  );
}
