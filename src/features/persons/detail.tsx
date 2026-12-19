import { Link } from '@tanstack/react-router';
import { ArrowLeft, FileImage, Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import { useAttachmentUrl, useOpenAttachment } from '@/api/attachments';
import { ENGAGEMENT_STATUS_LABELS, usePerson, type Engagement } from '@/api/persons';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canHoldCredentials, canManagePersons } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { CardSection } from '@/features/cards/components/card-section';
import { WorkerLoginSection } from './components/worker-login-section';
import { PersonCompliance } from '@/features/compliance/components/person-compliance';
import { CredentialsSection } from '@/features/credentials/components/credentials-section';
import { PersonAvatar } from '@/components/person-avatar';
import { PersonCompetencies } from '@/features/competencies/person-competencies';
import { PersonReport } from '@/features/learning-report/person-report';
import { CREDENTIALS_ENABLED, COMPETENCIES_ENABLED } from '@/lib/features';
import { EndEngagementDialog } from './components/end-engagement-dialog';
import { EngagementDialog } from './components/engagement-dialog';
import { PersonDialog } from './components/person-dialog';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const dateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeZone: 'UTC' });
/** `YYYY-MM-DD` as a calendar date, without the viewer's time zone moving it. */
const day = (value: string) => dateFormat.format(new Date(`${value}T00:00:00Z`));

const STATUS_VARIANT = { UPCOMING: 'outline', CURRENT: 'secondary', ENDED: 'outline' } as const;

/** One worker: identity, photo and every Engagement the user may see. */
export function PersonDetail({ tenantId, personId }: { tenantId: string; personId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const canManage = canManagePersons(user, tenantId);
  const person = usePerson(tenantId, personId);
  const open = useOpenAttachment(tenantId);
  const photoUrl = useAttachmentUrl(tenantId, person.data?.photo?.id);
  const [editing, setEditing] = useState(false);
  const [engagement, setEngagement] = useState<Engagement | 'new' | null>(null);
  const [ending, setEnding] = useState<Engagement | null>(null);
  const data = person.data;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{data?.name ?? t('persons.detail.title')}</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId/persons"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t('persons.detail.all')}
        </Link>
        <ErrorBox error={person.error} />
        {person.isPending && <Skeleton className="h-32 w-full" />}
        {data && (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-4">
                <PersonAvatar name={data.name} photoUrl={photoUrl.data} className="size-16 text-xl" />
                <div className="min-w-0">
                  <h2 className="text-2xl font-semibold tracking-tight break-words">{data.name}</h2>
                  <p className="text-muted-foreground font-mono text-sm break-all">{data.workerId}</p>
                </div>
              </div>
              {canManage && (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil />
                  {t('common.actions.edit')}
                </Button>
              )}
            </div>
            <dl className="mb-8 grid max-w-2xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">{t('common.fields.organisation')}</dt>
              <dd className="break-words">{data.organisation.name}</dd>
              <dt className="text-muted-foreground">{t('persons.detail.badgeNumber')}</dt>
              <dd className="break-all">{data.badgeNumber ?? '–'}</dd>
              <dt className="text-muted-foreground">{t('persons.detail.nik')}</dt>
              <dd>{data.hasNik ? `•••• •••• •••• ${data.nikLast4 ?? '••••'}` : '–'}</dd>
              <dt className="text-muted-foreground">{t('persons.detail.photo')}</dt>
              <dd>
                {data.photo ? (
                  <Button
                    variant="link"
                    className="h-auto p-0"
                    disabled={open.isPending}
                    onClick={() => open.mutate(data.photo!.id)}
                  >
                    <FileImage />
                    {t('persons.detail.openPhoto')}
                  </Button>
                ) : (
                  <span className="text-muted-foreground">{t('persons.detail.noPhoto')}</span>
                )}
                <ErrorBox error={open.error} />
              </dd>
            </dl>

            {COMPETENCIES_ENABLED && canManage && (
              <>
                <PersonReport tenantId={tenantId} personId={personId} />
                <PersonCompetencies tenantId={tenantId} personId={personId} />
              </>
            )}

            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">{t('persons.detail.placements')}</h3>
              {canManage && (
                <Button size="sm" onClick={() => setEngagement('new')}>
                  <Plus />
                  {t('persons.detail.addPlacement')}
                </Button>
              )}
            </div>
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.organisation')}</TableHead>
                    <TableHead>{t('common.fields.site')}</TableHead>
                    <TableHead>{t('common.fields.position')}</TableHead>
                    <TableHead>{t('common.fields.period')}</TableHead>
                    <TableHead>{t('common.fields.status')}</TableHead>
                    {canManage && (
                      <TableHead className="w-12">
                        <span className="sr-only">{t('persons.detail.actions')}</span>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.engagements.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={canManage ? 6 : 5} className="text-muted-foreground h-20 text-center">
                        {t('persons.detail.noPlacements')}
                      </TableCell>
                    </TableRow>
                  )}
                  {data.engagements.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="max-w-40 break-words whitespace-normal">{row.organisation.name}</TableCell>
                      <TableCell className="max-w-32 break-words whitespace-normal">{row.site.name}</TableCell>
                      <TableCell className="max-w-40 break-words whitespace-normal">{row.position.name}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {day(row.startDate)} – {row.endDate ? day(row.endDate) : t('persons.detail.openEnded')}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[row.status]}>{ENGAGEMENT_STATUS_LABELS[row.status]}</Badge>
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t('persons.detail.editPlacementAt', { site: row.site.name })}
                            onClick={() => setEngagement(row)}
                          >
                            <Pencil />
                          </Button>
                          {row.status !== 'ENDED' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t('persons.detail.endPlacementAt', { site: row.site.name })}
                              onClick={() => setEnding(row)}
                            >
                              <Power />
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {CREDENTIALS_ENABLED && <PersonCompliance tenantId={tenantId} personId={personId} />}
            {CREDENTIALS_ENABLED && <CardSection tenantId={tenantId} personId={personId} canManage={canManage} />}
            {canManage && (
              <WorkerLoginSection
                tenantId={tenantId}
                personId={personId}
                workerId={data.workerId}
                placed={data.engagements.some((row) => row.status !== 'ENDED')}
              />
            )}
            {CREDENTIALS_ENABLED && <CredentialsSection tenantId={tenantId} personId={personId} canManage={canManage} canHold={canHoldCredentials(user, tenantId)} />}
            {canManage && (
              <PersonDialog tenantId={tenantId} person={data} open={editing} onClose={() => setEditing(false)} />
            )}
          </>
        )}
        {canManage && (
          <EndEngagementDialog tenantId={tenantId} personId={personId} engagement={ending} onClose={() => setEnding(null)} />
        )}
        {canManage && (
          <EngagementDialog
            tenantId={tenantId}
            personId={personId}
            engagement={engagement && engagement !== 'new' ? engagement : undefined}
            open={engagement !== null}
            onClose={() => setEngagement(null)}
          />
        )}
      </Main>
    </>
  );
}
