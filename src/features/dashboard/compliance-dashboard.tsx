import { Link } from '@tanstack/react-router';
import { CircleCheck, CircleX, FileCheck2, Hourglass, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useDashboard, type Dashboard, type DashboardFilters, type DashboardGroup, type StateCounts } from '@/api/dashboard';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, type ComplianceState } from '@/lib/compliance';
import { formatDay, todayInJakarta } from '@/lib/credentials';

/**
 * Colour directs the eye: red is the only loud colour and means "may not work";
 * the two ambers are warnings; compliant is a calm pale green. The text colour
 * is the one that reads on its own segment.
 */
const BAR_COLOURS: Record<ComplianceState, string> = {
  COMPLIANT: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50',
  EXPIRING: 'bg-amber-300 text-amber-950 dark:bg-amber-400',
  DISPENSED: 'bg-orange-400 text-black',
  NON_COMPLIANT: 'bg-destructive text-white dark:text-black',
};
/** Icon and word go with every colour, so colour is never the only signal. */
const STATE_ICONS: Record<ComplianceState, LucideIcon> = {
  COMPLIANT: CircleCheck,
  EXPIRING: Hourglass,
  DISPENSED: FileCheck2,
  NON_COMPLIANT: CircleX,
};
const KIND_LABELS = { MISSING: 'belum punya', PENDING: 'menunggu proses', SUSPENDED: 'ditangguhkan', EXPIRED: 'kedaluwarsa', EXPIRING: 'segera kedaluwarsa', DISPENSED: 'dispensasi' } as const;
const ALL = 'all';

const percent = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** The picture as a sentence: what the reader should take away before any chart. */
function Headline({ data }: { data: Dashboard }) {
  const bad = data.counts.NON_COMPLIANT;
  const notes = [
    data.counts.DISPENSED > 0 && `${data.counts.DISPENSED} bekerja dengan dispensasi`,
    data.counts.EXPIRING > 0 && `${data.counts.EXPIRING} segera kedaluwarsa`,
  ].filter(Boolean);
  return (
    <div className="mb-6">
      <p className="text-3xl leading-tight font-semibold">
        {data.total === 0 ? (
          'Belum ada pekerja yang ditempatkan.'
        ) : bad === 0 ? (
          `Tidak ada pekerja yang tidak patuh, dari ${data.total} pekerja.`
        ) : (
          <>
            <span className="text-destructive">{bad}</span> dari {data.total} pekerja belum boleh bekerja.
          </>
        )}
      </p>
      {notes.length > 0 && <p className="text-muted-foreground mt-1 text-lg">Perhatian: {notes.join(', ')}.</p>}
    </div>
  );
}

/**
 * A stacked bar of the four states. `scale` (0 to 1) shortens it so a table's
 * bars show the size of each group; `numbers` prints each segment's count.
 */
function StateBar({ counts, total, tall, scale = 1, numbers }: { counts: StateCounts; total: number; tall?: boolean; scale?: number; numbers?: boolean }) {
  return (
    <div
      className={`flex overflow-hidden ${tall ? 'h-10' : 'h-5'}`}
      style={{ width: `${Math.max(scale, 0.04) * 100}%` }}
      role="img"
      aria-label={COMPLIANCE_STATES.map((s) => `${COMPLIANCE_STATE_LABELS[s]} ${counts[s]}`).join(', ')}
    >
      {COMPLIANCE_STATES.map((state) =>
        counts[state] > 0 ? (
          <div
            key={state}
            className={`${BAR_COLOURS[state]} border-background flex items-center justify-center border-r-2 text-base font-medium tabular-nums last:border-r-0`}
            style={{ width: `${(counts[state] / total) * 100}%` }}
            title={`${COMPLIANCE_STATE_LABELS[state]}: ${counts[state]}`}
          >
            {numbers && counts[state] / total >= 0.05 ? counts[state] : null}
          </div>
        ) : null,
      )}
    </div>
  );
}

/** The key of the bar and the figures it stands for, each with its swatch, icon and word. */
function Legend({ data }: { data: Dashboard }) {
  return (
    <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
      {COMPLIANCE_STATES.map((state) => {
        const Icon = STATE_ICONS[state];
        const value = data.counts[state];
        const loud = state === 'NON_COMPLIANT' && value > 0;
        return (
          <div key={state} className="flex items-center gap-3">
            <span className={`${BAR_COLOURS[state]} size-5 shrink-0`} aria-hidden />
            <dt className="flex items-center gap-1.5 text-base">
              <Icon className="size-4 shrink-0" aria-hidden />
              {COMPLIANCE_STATE_LABELS[state]}
            </dt>
            <dd className={`ml-auto tabular-nums ${loud ? 'text-destructive text-3xl font-semibold' : 'text-2xl'}`}>
              {value}
              <span className="text-muted-foreground ml-1.5 text-base">{percent(value, data.total)}%</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** A section heading: heavy rule, the title, and the count in a solid block. */
function SectionTitle({ title, count }: { title: string; count?: number }) {
  return (
    <h3 className="border-foreground mb-2 flex items-center gap-3 border-b-2 pb-2 text-xl font-semibold">
      {title}
      {count !== undefined && <span className="bg-foreground text-background px-2.5 py-0.5 text-base font-medium tabular-nums">{count}</span>}
    </h3>
  );
}

/** A zero is noise: leave a quiet dash so only the figures that matter stand out. */
function Figure({ value, alert }: { value: number; alert?: boolean }) {
  if (value === 0) return <span className="text-muted-foreground">–</span>;
  return <span className={alert ? 'text-destructive font-semibold' : 'font-medium'}>{value}</span>;
}

/** Days left, then the date: "13 hari lagi" reads faster than "28 Des 2026". */
function Deadline({ date }: { date: string }) {
  const days = daysBetween(todayInJakarta(), date);
  const text = days < 0 ? `lewat ${-days} hari` : days === 0 ? 'hari ini' : `${days} hari lagi`;
  return (
    <span className="whitespace-nowrap">
      <span className="font-medium">{text}</span>
      <span className="text-muted-foreground"> · {formatDay(date)}</span>
    </span>
  );
}

/** Groups sorted by who may not work, so the worst place is the first row. */
function GroupTable({ title, rows, label }: { title: string; rows: DashboardGroup[]; label: string }) {
  const sorted = [...rows].sort((a, b) => b.counts.NON_COMPLIANT - a.counts.NON_COMPLIANT || b.total - a.total || a.name.localeCompare(b.name));
  const largest = Math.max(1, ...rows.map((row) => row.total));
  return (
    <section className="mb-10">
      <SectionTitle title={title} />
      <Table>
        <TableHeader className="[&_tr]:border-foreground/40">
          <TableRow>
            <TableHead>{label}</TableHead>
            <TableHead className="w-[38%]">Sebaran</TableHead>
            <TableHead className="text-right">Pekerja</TableHead>
            <TableHead className="text-right">Tidak patuh</TableHead>
            <TableHead className="text-right" title="Dispensasi dan segera kedaluwarsa">
              Perlu perhatian
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground h-16 text-center">
                Belum ada status.
              </TableCell>
            </TableRow>
          )}
          {sorted.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="whitespace-normal">{row.name}</TableCell>
              <TableCell>
                <StateBar counts={row.counts} total={row.total} scale={row.total / largest} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.total} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.counts.NON_COMPLIANT} alert />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.counts.DISPENSED + row.counts.EXPIRING} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string | undefined; onChange: (value: string | undefined) => void; options: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
        <SelectTrigger className="w-56" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Semua</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function PersonLink({ tenantId, person }: { tenantId: string; person: { id: string; workerId: string; name: string } }) {
  return (
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="underline-offset-4 hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-sm">{person.workerId}</span>
    </Link>
  );
}

/** The compliance dashboard of a Tenant (PRD R11): the headline, the split by status, by Site, Contractor and Position, plus what needs attention. */
export function ComplianceDashboard({ tenantId }: { tenantId: string }) {
  const [filters, setFilters] = useState<DashboardFilters>({});
  const dashboard = useDashboard(tenantId, filters);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const organisations = useOrganisations(tenantId);
  const data = dashboard.data;
  const set = (key: keyof DashboardFilters) => (value: string | undefined) => setFilters((current) => ({ ...current, [key]: value }));
  const largestGap = Math.max(1, ...(data?.gaps.map((gap) => gap.workers) ?? []));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <FilterSelect label="Site" value={filters.siteId} onChange={set('siteId')} options={(sites.data ?? []).map((s) => ({ id: s.id, name: s.name }))} />
        <FilterSelect
          label="Kontraktor"
          value={filters.organisationId}
          onChange={set('organisationId')}
          options={(organisations.data ?? []).map((o) => ({ id: o.id, name: o.name }))}
        />
        <FilterSelect label="Posisi" value={filters.positionId} onChange={set('positionId')} options={(positions.data ?? []).map((p) => ({ id: p.id, name: p.name }))} />
      </div>
      <ErrorBox error={dashboard.error} />
      {dashboard.isPending && <Skeleton className="h-48 w-full" />}
      {data && (
        <>
          <Headline data={data} />
          {data.total > 0 && (
            <div className="mb-12">
              <StateBar counts={data.counts} total={data.total} tall numbers />
              <Legend data={data} />
            </div>
          )}
          <GroupTable title="Per site" label="Site" rows={data.bySite} />
          <GroupTable title="Per kontraktor" label="Kontraktor" rows={data.byOrganisation} />
          <GroupTable title="Per posisi" label="Posisi" rows={data.byPosition} />

          <section className="mb-10">
            <SectionTitle title="Gap terbesar" />
            <Table>
              <TableHeader className="[&_tr]:border-foreground/40">
                <TableRow>
                  <TableHead>Kredensial</TableHead>
                  <TableHead>Masalah</TableHead>
                  <TableHead className="w-[38%]">Pekerja terdampak</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.gaps.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground h-16 text-center">
                      Tidak ada gap.
                    </TableCell>
                  </TableRow>
                )}
                {data.gaps.map((gap) => (
                  <TableRow key={`${gap.credentialType.id}-${gap.kind}`}>
                    <TableCell className="whitespace-normal">{gap.credentialType.name}</TableCell>
                    <TableCell>{KIND_LABELS[gap.kind]}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="bg-foreground/70 h-4" style={{ width: `${(gap.workers / largestGap) * 100}%` }} />
                        </div>
                        <span className="w-6 text-right font-medium tabular-nums">{gap.workers}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section className="mb-10">
            <SectionTitle title="Segera kedaluwarsa" count={data.expiring.total} />
            <Table>
              <TableBody>
                {data.expiring.items.length === 0 && (
                  <TableRow>
                    <TableCell className="text-muted-foreground h-16 text-center">Tidak ada.</TableCell>
                  </TableRow>
                )}
                {data.expiring.items.map((item) => (
                  <TableRow key={item.credentialId}>
                    <TableCell>
                      <PersonLink tenantId={tenantId} person={item.person} />
                    </TableCell>
                    <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                    <TableCell className="text-right">{item.expiryDate ? <Deadline date={item.expiryDate} /> : '–'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {data.expiring.total > data.expiring.items.length && (
              <p className="text-muted-foreground mt-2 text-base">
                Daftar lengkap di{' '}
                <Link to="/tenants/$tenantId/actions" params={{ tenantId }} className="text-foreground underline underline-offset-4">
                  Perlu tindakan
                </Link>
                .
              </p>
            )}
          </section>

          <div className="grid gap-10 lg:grid-cols-2">
            <section>
              <SectionTitle title="Dispensasi aktif" count={data.dispensations.total} />
              <Table>
                <TableBody>
                  {data.dispensations.items.length === 0 && (
                    <TableRow>
                      <TableCell className="text-muted-foreground h-16 text-center">Tidak ada.</TableCell>
                    </TableRow>
                  )}
                  {data.dispensations.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell className="text-right">
                        <Deadline date={item.endDate} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            <section>
              <SectionTitle title="Antrean verifikasi" count={data.verificationQueue.total} />
              <p className="text-muted-foreground mb-1 text-base">
                {data.verificationQueue.awaitingVerification} menunggu verifikasi, {data.verificationQueue.awaitingEndorsement} menunggu pengesahan.
              </p>
              <Table>
                <TableBody>
                  {data.verificationQueue.items.length === 0 && (
                    <TableRow>
                      <TableCell className="text-muted-foreground h-16 text-center">Antrean kosong.</TableCell>
                    </TableRow>
                  )}
                  {data.verificationQueue.items.map((item) => (
                    <TableRow key={item.credentialId}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{item.awaiting === 'ENDORSEMENT' ? 'pengesahan' : 'verifikasi'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
