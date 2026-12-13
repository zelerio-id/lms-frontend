import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useOverdue } from '@/api/courses';
import { useMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { progressText } from '@/lib/courses';

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';

/** Workers still lacking a Credential a course earns (induction), per Site; contractor admins see their own. */
export function OverduePanel({ tenantId }: { tenantId: string }) {
  const [siteId, setSiteId] = useState('');
  const sites = useMasterData(tenantId, 'sites');
  const list = useOverdue(tenantId, { siteId: siteId || undefined });
  const rows = list.data ?? [];
  return (
    <section className="mt-8">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Belum menyelesaikan kursus wajib</h2>
        <select aria-label="Site" className={selectClass} value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          <option value="">Semua Site</option>
          {(sites.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <ErrorBox error={list.error} />
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pekerja</TableHead>
              <TableHead>Kontraktor</TableHead>
              <TableHead>Site</TableHead>
              <TableHead>Kursus</TableHead>
              <TableHead>Kemajuan</TableHead>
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
                  Tidak ada yang tertunda.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={`${r.person.id}-${r.site.id}-${r.credentialType.id}`}>
                  <TableCell>
                    {r.person.name}
                    <span className="text-muted-foreground block text-xs">{r.person.workerId}</span>
                  </TableCell>
                  <TableCell>{r.organisation.name}</TableCell>
                  <TableCell>{r.site.name}</TableCell>
                  <TableCell>
                    <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: r.course.id }} className="underline">
                      {r.course.title}
                    </Link>
                    <span className="text-muted-foreground block text-xs">{r.reason === 'EXPIRED' ? 'Kedaluwarsa' : 'Belum punya'}</span>
                  </TableCell>
                  <TableCell>{r.enrolment ? progressText(r.enrolment.lessonsDone, r.enrolment.lessonsTotal) : 'Belum ditugaskan'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
