import { CREDENTIALS_ENABLED } from '@/lib/features';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { TabBar } from '@/components/tab-bar';
import { useActions, type ActionCredential } from '@/api/actions';
import { DetailCell } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Deadline, Figure, SectionTitle } from '@/components/data-parts';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { Trans, useTranslation } from 'react-i18next';

/** Most urgent first. */
const ALL_TABS = ['expired', 'expiring', 'pending', 'courses', 'sops', 'dispensations'] as const;
type ActionTab = (typeof ALL_TABS)[number];
const ACTION_TABS: readonly ActionTab[] = CREDENTIALS_ENABLED ? ALL_TABS : ['courses', 'sops'];

function PersonLink({ tenantId, person }: { tenantId: string; person: ActionCredential['person'] }) {
  return (
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="font-medium hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-sm font-normal">{person.workerId}</span>
    </Link>
  );
}

function Section({ hint, total, shown, children }: { hint?: string; total: number; shown: number; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <section className="bg-card mb-6 border-2 p-4">
      {hint && <p className="text-muted-foreground mb-1 text-base">{hint}</p>}
      <div>{children}</div>
      {total > shown && <p className="text-muted-foreground mt-1 text-sm">{t('actions.showing', { shown, total })}</p>}
    </section>
  );
}

function CredentialTable({ tenantId, items, showAwaiting }: { tenantId: string; items: ActionCredential[]; showAwaiting?: boolean }) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('common.fields.worker')}</TableHead>
          <TableHead>{t('common.fields.organisation')}</TableHead>
          <TableHead>{t('common.fields.credential')}</TableHead>
          <TableHead className="text-right">{showAwaiting ? t('actions.columns.awaiting') : t('actions.columns.validity')}</TableHead>
<TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 && (
          <TableRow>
            <TableCell colSpan={5} className="text-muted-foreground h-16 text-center">
              {t('actions.none')}
            </TableCell>
          </TableRow>
        )}
        {items.map((item) => (
          <TableRow key={item.credentialId}>
            <TableCell>
              <PersonLink tenantId={tenantId} person={item.person} />
            </TableCell>
            <TableCell className="whitespace-normal">{item.organisation.name}</TableCell>
            <TableCell className="whitespace-normal">
              {item.credentialType.name}
              {item.course && (
                <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: item.course.id }} className="text-muted-foreground block text-sm underline">
                  {t('actions.course', { title: item.course.title })}
                </Link>
              )}
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              {showAwaiting && item.awaiting ? (
                <Badge variant="outline">{t(`actions.awaiting.${item.awaiting}`)}</Badge>
              ) : item.expiryDate ? (
                <Deadline date={item.expiryDate} />
              ) : (
                '–'
              )}
            </TableCell>
          <DetailCell tenantId={tenantId} personId={item.person.id} name={item.person.name} />
</TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** "Perlu tindakan": the same lists the daily digest email carries, for the user's own scope. */
export function ActionsPage({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const actions = useActions(tenantId);
  const data = actions.data;
  const [picked, setPicked] = useState<ActionTab>();
  // Until the user picks one, open on the most urgent list that has anything in it.
  const tab = picked ?? (data && ACTION_TABS.find((id) => data[id].total > 0)) ?? ACTION_TABS[0]!;
  const waiting = data ? [CREDENTIALS_ENABLED && data.pending.total > 0 && t('actions.headline.waitingCredentials', { count: data.pending.total }), CREDENTIALS_ENABLED && data.dispensations.total > 0 && t('actions.headline.waitingDispensations', { count: data.dispensations.total }), data.courses.total > 0 && t('actions.headline.waitingCourses', { count: data.courses.total }), data.sops.total > 0 && t('actions.headline.waitingSops', { count: data.sops.total })].filter(Boolean) : [];
  const empty = data && ACTION_TABS.every((id) => data[id].total === 0);

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.actions')}</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t(CREDENTIALS_ENABLED ? 'actions.description' : 'actions.descriptionTraining')}
          </p>
        </div>
        <ErrorBox error={actions.error} />
        {actions.isPending && <Skeleton className="h-32 w-full" />}
        {empty && <p className="text-muted-foreground border-2 p-6 text-center">{t('actions.empty')}</p>}
        {data && !empty && (
          <>
            <div className="mb-8">
              <p className="text-[1.75rem] leading-tight font-semibold">
                {!CREDENTIALS_ENABLED ? (
                  t('actions.headline.training', { count: data.courses.total + data.sops.total })
                ) : data.expired.total > 0 ? (
                  <>
                    <Trans i18nKey="actions.headline.expired" values={{ count: data.expired.total }} components={{ red: <span className="text-destructive" /> }} />
                    {data.expiring.total > 0 ? t('actions.headline.withExpiring', { count: data.expiring.total }) : t('actions.headline.end')}
                  </>
                ) : data.expiring.total > 0 ? (
                  t('actions.headline.onlyExpiring', { count: data.expiring.total })
                ) : (
                  t('actions.headline.clear')
                )}
              </p>
              {waiting.length > 0 && <p className="text-muted-foreground mt-1 text-lg">{t('actions.headline.waiting', { items: waiting.join(', ') })}</p>}
            </div>
            <TabBar
              label={t('nav.pages.actions')}
              value={tab}
              onChange={setPicked}
              tabs={ACTION_TABS.map((id) => ({ id, label: t(`actions.sections.${id}`), count: data[id].total, alert: id === 'expired' }))}
            />
            {tab === 'expired' && (
            <Section total={data.expired.total} shown={data.expired.items.length}>
              <CredentialTable tenantId={tenantId} items={data.expired.items} />
            </Section>
            )}
            {tab === 'expiring' && (
            <Section
              hint={t('actions.sections.expiringHint')}
              total={data.expiring.total}
              shown={data.expiring.items.length}
            >
              <CredentialTable tenantId={tenantId} items={data.expiring.items} />
            </Section>
            )}
            {tab === 'pending' && (
            <Section total={data.pending.total} shown={data.pending.items.length}>
              <CredentialTable tenantId={tenantId} items={data.pending.items} showAwaiting />
            </Section>
            )}
            {tab === 'courses' && (
            <Section total={data.courses.total} shown={data.courses.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.worker')}</TableHead>
                    <TableHead>{t('actions.columns.course')}</TableHead>
                    <TableHead>{t('actions.columns.due')}</TableHead>
<TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.courses.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
                        {t('actions.none')}
                      </TableCell>
                    </TableRow>
                  )}
                  {data.courses.items.map((item) => (
                    <TableRow key={item.enrolmentId}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: item.course.id }} className="underline">
                          {item.course.title}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Deadline date={item.dueOn} />
                      </TableCell>
                    <DetailCell tenantId={tenantId} personId={item.person.id} name={item.person.name} />
</TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
            )}
            {tab === 'sops' && (
            <Section total={data.sops.total} shown={data.sops.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.worker')}</TableHead>
                    <TableHead>{t('actions.columns.sop')}</TableHead>
                    <TableHead>{t('actions.columns.due')}</TableHead>
<TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.sops.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
                        {t('actions.none')}
                      </TableCell>
                    </TableRow>
                  )}
                  {data.sops.items.map((item) => (
                    <TableRow key={`${item.sopId}-${item.person.id}`}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {item.title} v{item.version}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Deadline date={item.dueDate} />
                      </TableCell>
                    <DetailCell tenantId={tenantId} personId={item.person.id} name={item.person.name} />
</TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
            )}
            {tab === 'dispensations' && (
            <Section total={data.dispensations.total} shown={data.dispensations.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.worker')}</TableHead>
                    <TableHead>{t('common.fields.credential')}</TableHead>
                    <TableHead>{t('common.fields.site')}</TableHead>
                    <TableHead>{t('common.fields.period')}</TableHead>
<TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.dispensations.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground h-16 text-center">
                        {t('actions.none')}
                      </TableCell>
                    </TableRow>
                  )}
                  {data.dispensations.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell>{item.site.name}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDay(item.startDate)} – {formatDay(item.endDate)}
                      </TableCell>
                    <DetailCell tenantId={tenantId} personId={item.person.id} name={item.person.name} />
</TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-muted-foreground p-2 text-sm">
                <Trans i18nKey="actions.decide" components={{ link: <Link to="/tenants/$tenantId/dispensations" params={{ tenantId }} className="underline" /> }} />
              </p>
            </Section>
            )}
            {CREDENTIALS_ENABLED && data.byOrganisation && data.byOrganisation.length > 0 && (
              <section className="bg-card mb-6 border-2 p-4">
                <SectionTitle title={t('actions.sections.byContractor')} />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('common.fields.organisation')}</TableHead>
                      <TableHead className="text-right">{t('actions.columns.expired')}</TableHead>
                      <TableHead className="text-right">{t('actions.columns.expiring')}</TableHead>
                      <TableHead className="text-right">{t('actions.columns.awaiting')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.byOrganisation.map((row) => (
                      <TableRow key={row.organisation.id}>
                        <TableCell>{row.organisation.name}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.expired} alert />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.expiring} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.pending} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            )}
          </>
        )}
      </Main>
    </>
  );
}
