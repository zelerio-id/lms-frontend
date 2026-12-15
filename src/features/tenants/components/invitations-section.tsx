import { useState } from 'react';
import { useInvitations, type InvitationStatus } from '@/api/invitations';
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
import { CancelInvitationButton } from './cancel-invitation-button';
import { InviteDialog } from './invite-dialog';
import { ResendInvitationButton } from './resend-invitation-button';
import { intlLocale } from '@/i18n';

const dateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' });

const STATUS: Record<InvitationStatus, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  PENDING: { label: 'Menunggu', variant: 'default' },
  ACCEPTED: { label: 'Diterima', variant: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', variant: 'outline' },
  EXPIRED: { label: 'Kedaluwarsa', variant: 'outline' },
};

/**
 * Invitations for the tenant that the user may see: all of them for the
 * platform and tenant admins, those inside their subtree for a contractor
 * admin (the API narrows the list). `canManage` shows invite, resend and cancel.
 */
export function InvitationsSection({
  tenantId,
  tenantName,
  canManage,
}: {
  tenantId: string;
  tenantName: string;
  canManage: boolean;
}) {
  const [page, setPage] = useState(1);
  const invitations = useInvitations(tenantId, page);
  const meta = invitations.data?.meta;
  const rows = invitations.data?.data ?? [];
  const columns = canManage ? 5 : 4;

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Undangan</h3>
          <p className="text-muted-foreground text-sm">Akun baru dibuat lewat undangan email.</p>
        </div>
        {canManage && <InviteDialog tenantId={tenantId} tenantName={tenantName} />}
      </div>
      <ErrorBox error={invitations.error} />
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Berlaku sampai</TableHead>
              {canManage && <TableHead className="w-24" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.isPending &&
              Array.from({ length: 2 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={columns}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!invitations.isPending && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns} className="text-muted-foreground h-20 text-center">
                  Belum ada undangan.
                </TableCell>
              </TableRow>
            )}
            {rows.map((invitation) => (
              <TableRow key={invitation.id}>
                <TableCell>
                  <div>{invitation.email}</div>
                  {invitation.invitedBy && (
                    <div className="text-muted-foreground text-sm">
                      oleh {invitation.invitedBy.name ?? invitation.invitedBy.email}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{roleLabel(invitation.role)}</Badge>
                  {invitation.organisation && (
                    <div className="text-muted-foreground mt-1 text-sm">{invitation.organisation.name}</div>
                  )}
                  {accessPeriodText(invitation) && (
                    <div className="text-muted-foreground mt-1 text-sm">{accessPeriodText(invitation)}</div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS[invitation.status].variant}>{STATUS[invitation.status].label}</Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {dateFormat.format(new Date(invitation.expiresAt))}
                </TableCell>
                {canManage && (
                  <TableCell className="whitespace-nowrap">
                    {(invitation.status === 'PENDING' || invitation.status === 'EXPIRED') && (
                      <ResendInvitationButton tenantId={tenantId} invitation={invitation} />
                    )}
                    {invitation.status === 'PENDING' && (
                      <CancelInvitationButton tenantId={tenantId} invitation={invitation} />
                    )}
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
