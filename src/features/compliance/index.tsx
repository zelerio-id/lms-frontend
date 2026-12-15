import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useComplianceJobs, useExpiryRuns, useComplianceList, useComplianceSummary, useRecomputeCompliance } from '@/api/compliance';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { StateBar, StateHeadline, StateLegend } from '@/components/state-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, reasonText, type ComplianceState } from '@/lib/compliance';
import { useSession } from '@/lib/use-session';
import { StatusBadge } from './components/status-badge';

const JOB_LABELS = { QUEUED: 'Antre', RUNNING: 'Berjalan', DONE: 'Selesai', FAILED: 'Gagal' } as const;
const SOURCE_LABELS = { REQUIREMENT: 'Perubahan aturan matriks', FULL: 'Hitung ulang semua' } as const;
const TIME_ZONE_LABELS: Record<string, string> = { 'Asia/Jakarta': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
const timeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Compliance status of every current placement, worst first, with the jobs that keep it up to date. */
export function ComplianceList({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const [state, setState] = useState<ComplianceState | undefined>();
  const [page, setPage] = useState(1);
  const list = useComplianceList(tenantId, { state, page });
  const summary = useComplianceSummary(tenantId);
  const jobs = useComplianceJobs(tenantId, isAdmin);
  const recompute = useRecomputeCompliance(tenantId);
  const expiryRuns = useExpiryRuns(tenantId, isAdmin);
  const summaryTotal = summary.data ? COMPLIANCE_STATES.reduce((sum, value) => sum + (summary.data?.[value] ?? 0), 0) : 0;
  const rows = list.data?.data ?? [];
  const running = jobs.data?.some((job) => job.status === 'QUEUED' || job.status === 'RUNNING') ?? false;
  const queryClient = useQueryClient();
  // A job that finishes changes the statuses behind the list.
  useEffect(() => {
    if (!running) void queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId, 'compliance', 'list'] });
    if (!running) void queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId, 'compliance', 'summary'] });
  }, [running, tenantId, queryClient]);

  return (
    <>
      <Header fixed>
        <h1 className="text-lg font-semibold">Status kepatuhan</h1>
      </Header>
      <Main>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Status kepatuhan</h2>
            <p className="text-muted-foreground">Apakah tiap pekerja memenuhi matriks kompetensi di site tempatnya ditempatkan.</p>
          </div>
          {isAdmin && (
            <Button
              size="sm"
              variant="outline"
              disabled={recompute.isPending || running}
              onClick={() => recompute.mutate(undefined, { onSuccess: () => toast.success('Perhitungan ulang dimulai.') })}
            >
              Hitung ulang semua
            </Button>
          )}
        </div>
        <ErrorBox error={list.error ?? recompute.error} />
        {summary.data && (
          <div className="mb-8">
            <StateHeadline counts={summary.data} total={summaryTotal} />
            {COMPLIANCE_STATES.some((value) => summary.data[value] > 0) && (
              <>
                <StateBar counts={summary.data} total={summaryTotal} tall numbers />
                <StateLegend counts={summary.data} total={summaryTotal} />
              </>
            )}
          </div>
        )}
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Saring status">
          <Button size="sm" variant={state === undefined ? 'default' : 'outline'} aria-pressed={state === undefined} onClick={() => { setState(undefined); setPage(1); }}>
            Semua
          </Button>
          {COMPLIANCE_STATES.map((value) => (
            <Button key={value} size="sm" variant={state === value ? 'default' : 'outline'} aria-pressed={state === value} onClick={() => { setState(value); setPage(1); }}>
              {COMPLIANCE_STATE_LABELS[value]}
              {summary.data && <span className="ml-1 opacity-70">{summary.data[value]}</span>}
            </Button>
          ))}
        </div>
        {isAdmin && (jobs.data?.length ?? 0) > 0 && (
          <div className="mb-6 border-2 p-3">
            <h3 className="mb-2 text-sm font-semibold">Perhitungan ulang terbaru</h3>
            <ul className="grid gap-2 text-sm">
              {jobs.data?.slice(0, 3).map((job) => (
                <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{SOURCE_LABELS[job.source]}</span>
                  <span className="text-muted-foreground">{timeFormat.format(new Date(job.createdAt))}</span>
                  <span className={job.status === 'FAILED' ? 'text-destructive' : undefined}>{JOB_LABELS[job.status]}</span>
                  <progress className="h-2 w-32" max={job.total} value={job.processed} aria-label="Kemajuan" />
                  <span className="text-muted-foreground">
                    {job.processed} dari {job.total}
                  </span>
                  {job.error && <span className="text-destructive">{job.error}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {isAdmin && (expiryRuns.data?.length ?? 0) > 0 && (
          <div className="mb-6 border-2 p-3">
            <h3 className="mb-1 text-sm font-semibold">Pemeriksaan harian</h3>
            <p className="text-muted-foreground mb-2 text-sm">
              Dijalankan saat hari lokal tiap zona waktu site dimulai, supaya kredensial yang kedaluwarsa langsung memengaruhi status.
            </p>
            <ul className="grid gap-1 text-sm">
              {expiryRuns.data?.slice(0, 3).map((run) => (
                <li key={run.id} className="flex flex-wrap gap-x-3">
                  <span>{formatDay(run.runOn)}</span>
                  <span className="text-muted-foreground">{TIME_ZONE_LABELS[run.timeZone] ?? run.timeZone}</span>
                  <span>{run.finishedAt ? `${run.engagements} penempatan, ${run.changed} berubah` : 'Berjalan'}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pekerja</TableHead>
                <TableHead>Posisi dan site</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Alasan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isPending && (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!list.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground h-20 text-center">
                    Belum ada status. {isAdmin ? 'Gunakan "Hitung ulang semua" jika penempatan sudah ada.' : ''}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.engagementId}>
                  <TableCell className="whitespace-normal">
                    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="font-medium hover:underline">
                      {row.person.name}
                    </Link>
                    <div className="text-muted-foreground text-sm">
                      {row.person.workerId} · {row.organisation.name}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {row.position.name} · {row.site.name}
                  </TableCell>
                  <TableCell>
                    <StatusBadge state={row.state} />
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {row.reasons.length === 0 ? '—' : row.reasons.map((reason) => <div key={`${reason.requirementId}-${reason.kind}`}>{reasonText(reason)}</div>)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager page={page} totalPages={list.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
      </Main>
    </>
  );
}
