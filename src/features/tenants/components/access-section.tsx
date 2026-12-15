import { useState } from 'react';
import { useRoleAssignments } from '@/api/access';
import { ErrorBox } from '@/components/error-box';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { roleLabel } from '@/lib/access';
import { accessPeriodText } from '@/lib/audit-actions';
import { GrantRoleDialog } from './grant-role-dialog';
import { RevokeRoleButton } from './revoke-role-button';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const dateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' });

/**
 * Who holds which role in the tenant. Everyone who may open the page reads
 * it; only the platform admin grants and revokes, matching the API.
 */
export function AccessSection({
  tenantId,
  tenantName,
  canManage,
}: {
  tenantId: string;
  tenantName: string;
  canManage: boolean;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const assignments = useRoleAssignments(tenantId, page);
  const meta = assignments.data?.meta;
  const rows = assignments.data?.data ?? [];
  const columns = canManage ? 5 : 4;

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{t('tenants.access.title')}</h3>
          <p className="text-muted-foreground text-sm">{t('tenants.access.description')}</p>
        </div>
        {canManage && <GrantRoleDialog tenantId={tenantId} tenantName={tenantName} />}
      </div>
      <ErrorBox error={assignments.error} />
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('tenants.access.columns.user')}</TableHead>
              <TableHead>{t('tenants.access.columns.role')}</TableHead>
              <TableHead>{t('tenants.access.columns.grantedBy')}</TableHead>
              <TableHead>{t('tenants.access.columns.since')}</TableHead>
              {canManage && <TableHead className="w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.isPending &&
              Array.from({ length: 2 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={columns}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!assignments.isPending && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns} className="text-muted-foreground h-20 text-center">
                  {t('tenants.access.none')}
                </TableCell>
              </TableRow>
            )}
            {rows.map((assignment) => (
              <TableRow key={assignment.id}>
                <TableCell>
                  <div>{assignment.user.name ?? assignment.user.email}</div>
                  {assignment.user.name && (
                    <div className="text-muted-foreground text-sm">{assignment.user.email}</div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{roleLabel(assignment.role)}</Badge>
                  {assignment.organisation && (
                    <div className="text-muted-foreground mt-1 text-sm">{assignment.organisation.name}</div>
                  )}
                  {accessPeriodText(assignment) && (
                    <div className="text-muted-foreground mt-1 text-sm">{accessPeriodText(assignment)}</div>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {assignment.grantedBy ? (assignment.grantedBy.name ?? assignment.grantedBy.email) : t('tenants.detail.system')}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {dateFormat.format(new Date(assignment.createdAt))}
                </TableCell>
                {canManage && (
                  <TableCell>
                    <RevokeRoleButton tenantId={tenantId} assignment={assignment} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </section>
  );
}
