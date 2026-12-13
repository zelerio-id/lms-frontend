import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useDashboard, type DashboardFilters, type DashboardGroup, type StateCounts } from '@/api/dashboard';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, type ComplianceState } from '@/lib/compliance';
import { formatDay } from '@/lib/credentials';

const BAR_COLOURS: Record<ComplianceState, string> = {
  COMPLIANT: 'bg-emerald-600',
  EXPIRING: 'bg-emerald-300',
  DISPENSED: 'bg-amber-500',
  NON_COMPLIANT: 'bg-destructive',
};
const KIND_LABELS = { MISSING: 'belum punya', PENDING: 'menunggu proses', SUSPENDED: 'ditangguhkan', EXPIRED: 'kedaluwarsa', EXPIRING: 'segera kedaluwarsa', DISPENSED: 'dispensasi' } as const;
const ALL = 'all';

const percent = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

/** A stacked bar of the four states; the text beside it carries the same numbers. */
function StateBar({ counts, total }: { counts: StateCounts; total: number }) {
  return (
    <div className="flex h-2.5 w-full min-w-24 overflow-hidden rounded-full bg-muted" role="img" aria-label={COMPLIANCE_STATES.map((s) => `${COMPLIANCE_STATE_LABELS[s]} ${counts[s]}`).join(', ')}>
      {COMPLIANCE_STATES.map((state) => (counts[state] > 0 ? <div key={state} className={BAR_COLOURS[state]} style={{ width: `${(counts[state] / total) * 100}%` }} /> : null))}
    </div>
  );
}

function GroupTable({ title, rows, label }: { title: string; rows: DashboardGroup[]; label: string }) {
  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{label}</TableHead>
              <TableHead className="w-48">Sebaran</TableHead>
              <TableHead className="text-right">Pekerja</TableHead>
              {COMPLIANCE_STATES.map((state) => (
                <TableHead key={state} className="text-right">
                  {COMPLIANCE_STATE_LABELS[state]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground h-16 text-center">
                  Belum ada status.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="whitespace-normal">{row.name}</TableCell>
                <TableCell>
                  <StateBar counts={row.counts} total={row.total} />
                </TableCell>
                <TableCell className="text-right">{row.total}</TableCell>
                {COMPLIANCE_STATES.map((state) => (
                  <TableCell key={state} className="text-right whitespace-nowrap">
                    {row.counts[state]} <span className="text-muted-foreground">({percent(row.counts[state], row.total)}%)</span>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string | undefined; onChange: (value: string | undefined) => void; options: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
        <SelectTrigger className="w-52" aria-label={label}>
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
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="font-medium hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-xs font-normal">{person.workerId}</span>
    </Link>
  );
}

/** The compliance dashboard of a Tenant (PRD R11): counts and shares per status, by Site, Contractor and Position, plus what needs attention. */
export function ComplianceDashboard({ tenantId }: { tenantId: string }) {
  const [filters, setFilters] = useState<DashboardFilters>({});
  const dashboard = useDashboard(tenantId, filters);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const organisations = useOrganisations(tenantId);
  const data = dashboard.data;
  const set = (key: keyof DashboardFilters) => (value: string | undefined) => setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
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
      {dashboard.isPending && <Skeleton className="h-40 w-full" />}
      {data && (
        <>
          <div className="mb-2 grid grid-cols-2 gap-3 md:grid-cols-5">
            <div className="rounded-md border p-3">
              <p className="text-muted-foreground text-xs">Pekerja ditempatkan</p>
              <p className="text-2xl font-bold">{data.total}</p>
            </div>
            {COMPLIANCE_STATES.map((state) => (
              <div key={state} className="rounded-md border p-3">
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <span className={`size-2 rounded-full ${BAR_COLOURS[state]}`} aria-hidden />
                  {COMPLIANCE_STATE_LABELS[state]}
                </p>
                <p className="text-2xl font-bold">
                  {data.counts[state]} <span className="text-muted-foreground text-sm font-normal">{percent(data.counts[state], data.total)}%</span>
                </p>
              </div>
            ))}
          </div>
          <div className="mb-8">
            <StateBar counts={data.counts} total={data.total} />
          </div>
          <GroupTable title="Per site" label="Site" rows={data.bySite} />
          <GroupTable title="Per kontraktor" label="Kontraktor" rows={data.byOrganisation} />
          <GroupTable title="Per posisi" label="Posisi" rows={data.byPosition} />

          <section className="mb-8">
            <h3 className="mb-2 text-lg font-semibold">Gap terbesar</h3>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kredensial</TableHead>
                    <TableHead>Masalah</TableHead>
                    <TableHead className="text-right">Pekerja</TableHead>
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
                      <TableCell>{gap.credentialType.name}</TableCell>
                      <TableCell>{KIND_LABELS[gap.kind]}</TableCell>
                      <TableCell className="text-right">{gap.workers}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="mb-2 text-lg font-semibold">
              Segera kedaluwarsa <span className="text-muted-foreground text-base font-normal">({data.expiring.total})</span>
            </h3>
            <div className="rounded-md border">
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
                      <TableCell className="whitespace-nowrap">{item.expiryDate ? formatDay(item.expiryDate) : '–'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {data.expiring.total > data.expiring.items.length && (
              <p className="text-muted-foreground mt-1 text-xs">
                Daftar lengkap di{' '}
                <Link to="/tenants/$tenantId/actions" params={{ tenantId }} className="underline">
                  Perlu tindakan
                </Link>
                .
              </p>
            )}
          </section>

          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <h3 className="mb-2 text-lg font-semibold">
                Dispensasi aktif <span className="text-muted-foreground text-base font-normal">({data.dispensations.total})</span>
              </h3>
              <div className="rounded-md border">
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
                        <TableCell className="whitespace-nowrap">sampai {formatDay(item.endDate)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
            <section>
              <h3 className="mb-2 text-lg font-semibold">
                Antrean verifikasi <span className="text-muted-foreground text-base font-normal">({data.verificationQueue.total})</span>
              </h3>
              <p className="text-muted-foreground mb-2 text-sm">
                {data.verificationQueue.awaitingVerification} menunggu verifikasi, {data.verificationQueue.awaitingEndorsement} menunggu pengesahan.
              </p>
              <div className="rounded-md border">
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
                        <TableCell className="whitespace-nowrap">{item.awaiting === 'ENDORSEMENT' ? 'pengesahan' : 'verifikasi'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
