import { FileText, MoreHorizontal, Plus } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import {
  useCredentialValidity,
  usePersonCredentials,
  useReinstateCredential,
  type Credential,
} from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { credentialBadge, credentialChains, formatDay } from '@/lib/credentials';
import { CredentialDialog } from './credential-dialog';
import { ReasonDialog, type ReasonKind } from './reason-dialog';
import { Trans, useTranslation } from 'react-i18next';

/** Names the Credential a renewal replaces: by number, else by its issue date. */
function previousLabel(previous: Credential | undefined, t: TFunction): string {
  if (!previous) return t('credentials.section.previous');
  return previous.number ?? t('credentials.section.previousIssued', { date: formatDay(previous.issueDate) });
}

/** A worker's Credentials with status badges; a rejection shows its reason to whoever entered it. */
export function CredentialsSection({
  tenantId,
  personId,
  canManage,
  canHold = false,
}: {
  tenantId: string;
  personId: string;
  canManage: boolean;
  /** Approvers and tenant admins can suspend, reinstate and revoke. */
  canHold?: boolean;
}) {
  const { t } = useTranslation();
  const credentials = usePersonCredentials(tenantId, personId);
  const open = useOpenAttachment(tenantId);
  const reinstate = useReinstateCredential(tenantId);
  const [adding, setAdding] = useState(false);
  const [renewing, setRenewing] = useState<Credential | null>(null);
  const [onDate, setOnDate] = useState('');
  const validity = useCredentialValidity(tenantId, personId, onDate);
  const [holding, setHolding] = useState<{ kind: ReasonKind; credential: Credential } | null>(null);
  const rows = credentialChains(credentials.data ?? []).flat();
  const byId = new Map(rows.map((row) => [row.id, row]));

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{t('credentials.section.title')}</h3>
        {canManage && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus />
            {t('credentials.section.add')}
          </Button>
        )}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="valid-on" className="text-muted-foreground">
          {t('credentials.section.validOn')}
        </label>
        <Input id="valid-on" type="date" className="w-40" value={onDate} onChange={(event) => setOnDate(event.target.value)} />
        {onDate && validity.data && (
          <span>
            {validity.data.credentials.length === 0
              ? t('credentials.section.noneValid')
              : validity.data.credentials
                  .map((row) => `${row.credentialType.name}${row.number ? ` (${row.number})` : ''}`)
                  .join(', ')}
          </span>
        )}
      </div>
      <ErrorBox error={credentials.error ?? open.error ?? reinstate.error ?? validity.error} />
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('credentials.section.columns.type')}</TableHead>
              <TableHead>{t('credentials.section.columns.number')}</TableHead>
              <TableHead>{t('credentials.section.columns.issued')}</TableHead>
              <TableHead>{t('credentials.section.columns.expires')}</TableHead>
              <TableHead>{t('common.fields.status')}</TableHead>
              <TableHead>
                <span className="sr-only">{t('credentials.section.columns.scan')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {credentials.isPending && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            )}
            {!credentials.isPending && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                  {t('credentials.section.none')}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => {
              const badge = credentialBadge(row.status, row.expiryDate, row.awaiting);
              return (
                <TableRow key={row.id}>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    <span className="font-medium">{row.credentialType.name}</span>
                    <div className="text-muted-foreground text-sm">{t('credentials.section.policyVersion', { version: row.policyVersion })}</div>
                    {row.supersedesId && (
                      <div className="text-muted-foreground text-sm">
                        {t('credentials.section.renews', { what: previousLabel(byId.get(row.supersedesId), t) })}
                      </div>
                    )}
                    {row.origin && (
                      <div className="text-muted-foreground text-sm">
                        <Trans
                          i18nKey="credentials.section.fromCourse"
                          values={{ title: row.origin.courseTitle, version: row.origin.version }}
                          components={{ link: <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: row.origin.courseId }} className="underline" /> }}
                        />
                      </div>
                    )}
                    {row.sopOrigin && (
                      <div className="text-muted-foreground text-sm">
                        {t('credentials.section.fromSop', { title: row.sopOrigin.title, version: row.sopOrigin.version })}
                      </div>
                    )}
                    {row.renewedById && row.status !== 'SUPERSEDED' && (
                      <div className="text-muted-foreground text-sm">{t('credentials.section.renewalWaiting')}</div>
                    )}
                  </TableCell>
                  <TableCell className="max-w-32 break-all whitespace-normal">{row.number ?? '–'}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(row.issueDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : t('credentials.duration.never')}
                    {row.expiryOverridden && <div className="text-muted-foreground text-sm">{t('credentials.section.perDocument')}</div>}
                  </TableCell>
                  <TableCell className="max-w-48 whitespace-normal">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {row.status === 'REJECTED' && row.rejectionReason && (
                      <div className="text-destructive mt-1 text-sm break-words">{t('credentials.section.reason', { reason: row.rejectionReason })}</div>
                    )}
                    {(row.status === 'SUSPENDED' || row.status === 'REVOKED') && row.statusReason && (
                      <div className="text-muted-foreground mt-1 text-sm break-words">
                        {row.statusChangedBy
                          ? t('credentials.section.reasonBy', { reason: row.statusReason, name: row.statusChangedBy.name })
                          : t('credentials.section.reason', { reason: row.statusReason })}
                      </div>
                    )}
                    {row.endorsedBy && (
                      <div className="text-muted-foreground mt-1 text-sm">{t('credentials.section.endorsedBy', { name: row.endorsedBy.name })}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                    {((canHold && ['ACTIVE', 'SUSPENDED'].includes(row.status)) ||
                      (canManage && row.status === 'ACTIVE' && !row.renewedById)) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={t('credentials.section.actionsFor', { name: row.credentialType.name })}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canManage && row.status === 'ACTIVE' && !row.renewedById && (
                            <DropdownMenuItem onSelect={() => setRenewing(row)}>{t('credentials.section.renew')}</DropdownMenuItem>
                          )}
                          {!canHold ? null : row.status === 'ACTIVE' ? (
                            <DropdownMenuItem onSelect={() => setHolding({ kind: 'suspend', credential: row })}>
                              {t('credentials.section.suspend')}
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() =>
                                reinstate.mutate(row.id, { onSuccess: () => toast.success(t('credentials.section.reinstated')) })
                              }
                            >
                              {t('credentials.section.reinstate')}
                            </DropdownMenuItem>
                          )}
                          {canHold && (
                            <DropdownMenuItem variant="destructive" onSelect={() => setHolding({ kind: 'revoke', credential: row })}>
                              {t('credentials.section.revoke')}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    {row.attachment && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('credentials.section.openScan', { name: row.credentialType.name })}
                        disabled={open.isPending}
                        onClick={() => open.mutate(row.attachment!.id)}
                      >
                        <FileText />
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
      {holding && (
        <ReasonDialog
          tenantId={tenantId}
          kind={holding.kind}
          credential={holding.credential}
          onClose={() => setHolding(null)}
        />
      )}
      {canManage && (
        <>
          <CredentialDialog tenantId={tenantId} personId={personId} open={adding} onClose={() => setAdding(false)} />
          <CredentialDialog
            tenantId={tenantId}
            personId={personId}
            open={renewing !== null}
            renewing={renewing}
            onClose={() => setRenewing(null)}
          />
        </>
      )}
    </section>
  );
}
