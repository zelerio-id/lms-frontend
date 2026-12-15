import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useOverdue } from '@/api/courses';
import { useMasterData } from '@/api/master-data';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { progressText } from '@/lib/courses';
import { useTranslation } from 'react-i18next';


/** Workers still lacking a Credential a course earns (induction), per Site; contractor admins see their own. */
export function OverduePanel({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const [siteId, setSiteId] = useState('');
  const sites = useMasterData(tenantId, 'sites');
  const list = useOverdue(tenantId, { siteId: siteId || undefined });
  const rows = list.data ?? [];
  return (
    <section className="mt-8">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t('courses.admin.overdue.title')}</h2>
        <ChoiceSelect aria-label={t('common.fields.site')} className="w-48" value={siteId} onChange={setSiteId} emptyLabel={t('courses.admin.rules.allSites')} options={(sites.data ?? []).map((s) => ({ value: s.id, label: s.name }))} />
      </div>
      <ErrorBox error={list.error} />
      <div className="overflow-x-auto border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.fields.worker')}</TableHead>
              <TableHead>{t('courses.admin.columns.contractor')}</TableHead>
              <TableHead>{t('common.fields.site')}</TableHead>
              <TableHead>{t('courses.admin.columns.course')}</TableHead>
              <TableHead>{t('courses.admin.enrolmentColumns.progress')}</TableHead>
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
                  {t('courses.admin.overdue.none')}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={`${r.person.id}-${r.site.id}-${r.credentialType.id}`}>
                  <TableCell>
                    {r.person.name}
                    <span className="text-muted-foreground block text-sm">{r.person.workerId}</span>
                  </TableCell>
                  <TableCell>{r.organisation.name}</TableCell>
                  <TableCell>{r.site.name}</TableCell>
                  <TableCell>
                    <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: r.course.id }} className="underline">
                      {r.course.title}
                    </Link>
                    <span className="text-muted-foreground block text-sm">{r.reason === 'EXPIRED' ? t('courses.admin.overdue.expired') : t('courses.admin.overdue.missing')}</span>
                  </TableCell>
                  <TableCell>{r.enrolment ? progressText(r.enrolment.lessonsDone, r.enrolment.lessonsTotal) : t('courses.admin.overdue.notAssigned')}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
