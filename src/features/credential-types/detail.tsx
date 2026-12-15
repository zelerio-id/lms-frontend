import { Link } from '@tanstack/react-router';
import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { POLICY_STATUS_LABELS, useCredentialType, useUpdateCredentialType } from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { categoryLabel, durationText, remindersText } from '@/lib/credential-types';
import { FlagBadges } from './components/flag-badges';
import { PolicyDialog } from './components/policy-dialog';
import { TypeDialog } from './components/type-dialog';
import { useTranslation } from 'react-i18next';

/** One Credential type and the full history of its Validity policy versions. */
export function CredentialTypeDetail({ tenantId, typeId }: { tenantId: string; typeId: string }) {
  const { t } = useTranslation();
  const query = useCredentialType(tenantId, typeId);
  const update = useUpdateCredentialType(tenantId, typeId);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const type = query.data;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.credentialTypes')}</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId/credential-types"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t('nav.pages.credentialTypes')}
        </Link>
        <ErrorBox error={query.error ?? update.error} />
        {query.isPending && <Skeleton className="h-24 w-full" />}
        {type && (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-2xl font-semibold tracking-tight break-words">{type.name}</h2>
                <p className="text-muted-foreground break-words">
                  {categoryLabel(type.category)}
                  {type.issuer && ` · ${type.issuer}`}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <FlagBadges {...type} />
                  {!type.active && <Badge variant="outline">{t('credentialTypes.list.inactive')}</Badge>}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil />
                  {t('credentialTypes.detail.edit')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() =>
                    update.mutate(
                      { active: !type.active },
                      { onSuccess: () => toast.success(type.active ? t('credentialTypes.detail.deactivated') : t('credentialTypes.detail.activated')) },
                    )
                  }
                >
                  {type.active ? t('credentialTypes.detail.deactivate') : t('credentialTypes.detail.activate')}
                </Button>
              </div>
            </div>

            {!type.currentPolicy && (
              <div className="border-destructive/50 bg-destructive/10 mb-4 border-2 p-3 text-sm">
                {t('credentialTypes.detail.noPolicyWarning')}
              </div>
            )}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">{t('credentialTypes.detail.history')}</h3>
              {type.active && (
                <Button size="sm" onClick={() => setAdding(true)}>
                  <Plus />
                  {type.policies.length ? t('credentialTypes.detail.newVersion') : t('credentialTypes.detail.setPolicy')}
                </Button>
              )}
            </div>
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('credentialTypes.detail.columns.version')}</TableHead>
                    <TableHead>{t('credentialTypes.detail.columns.effective')}</TableHead>
                    <TableHead>{t('credentialTypes.detail.columns.validity')}</TableHead>
                    <TableHead>{t('credentialTypes.detail.columns.reminders')}</TableHead>
                    <TableHead>{t('credentialTypes.detail.columns.grace')}</TableHead>
                    <TableHead>{t('credentialTypes.detail.columns.regulation')}</TableHead>
                    <TableHead>{t('common.fields.status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {type.policies.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground h-20 text-center">
                        {t('credentialTypes.detail.noVersions')}
                      </TableCell>
                    </TableRow>
                  )}
                  {[...type.policies].reverse().map((policy) => (
                    <TableRow key={policy.id}>
                      <TableCell className="font-medium">{policy.version}</TableCell>
                      <TableCell>{policy.effectiveDate}</TableCell>
                      <TableCell>{durationText(policy.durationMonths)}</TableCell>
                      <TableCell className="whitespace-normal">{remindersText(policy.reminderDays)}</TableCell>
                      <TableCell>{t('credentialTypes.detail.graceDays', { count: policy.graceDays })}</TableCell>
                      <TableCell className="max-w-48 break-words whitespace-normal">{policy.regulationReference ?? '–'}</TableCell>
                      <TableCell>
                        <Badge variant={policy.status === 'CURRENT' ? 'secondary' : 'outline'}>
                          {POLICY_STATUS_LABELS[policy.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-muted-foreground mt-2 text-sm">
              {t('credentialTypes.detail.immutable')}
            </p>
            <TypeDialog tenantId={tenantId} type={type} open={editing} onClose={() => setEditing(false)} />
            <PolicyDialog tenantId={tenantId} type={type} open={adding} onClose={() => setAdding(false)} />
          </>
        )}
      </Main>
    </>
  );
}
