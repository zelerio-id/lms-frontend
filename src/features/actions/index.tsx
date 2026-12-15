import { Link } from '@tanstack/react-router';
import { useActions, type ActionCredential } from '@/api/actions';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Deadline, Figure, SectionTitle } from '@/components/data-parts';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { Trans, useTranslation } from 'react-i18next';

function PersonLink({ tenantId, person }: { tenantId: string; person: ActionCredential['person'] }) {
  return (
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="font-medium hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-sm font-normal">{person.workerId}</span>
    </Link>
  );
}

function Section({ title, hint, total, shown, children }: { title: string; hint?: string; total: number; shown: number; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <section className="mb-10">
      <SectionTitle title={title} count={total} />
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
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
  const waiting = data ? [data.pending.total > 0 && t('actions.headline.waitingCredentials', { count: data.pending.total }), data.dispensations.total > 0 && t('actions.headline.waitingDispensations', { count: data.dispensations.total }), data.sops.total > 0 && t('actions.headline.waitingSops', { count: data.sops.total })].filter(Boolean) : [];
  const empty = data && data.expiring.total + data.expired.total + data.pending.total + data.dispensations.total + data.sops.total === 0;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.actions')}</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('actions.description')}
          </p>
        </div>
        <ErrorBox error={actions.error} />
        {actions.isPending && <Skeleton className="h-32 w-full" />}
        {empty && <p className="text-muted-foreground border-2 p-6 text-center">{t('actions.empty')}</p>}
        {data && !empty && (
          <>
            <div className="mb-8">
              <p className="text-[1.75rem] leading-tight font-semibold">
                {data.expired.total > 0 ? (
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
            {data.byOrganisation && data.byOrganisation.length > 0 && (
              <Section title={t('actions.sections.byContractor')} total={data.byOrganisation.length} shown={data.byOrganisation.length}>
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
              </Section>
            )}
            <Section title={t('actions.sections.expired')} total={data.expired.total} shown={data.expired.items.length}>
              <CredentialTable tenantId={tenantId} items={data.expired.items} />
            </Section>
            <Section
              title={t('actions.sections.expiring')}
              hint={t('actions.sections.expiringHint')}
              total={data.expiring.total}
              shown={data.expiring.items.length}
            >
              <CredentialTable tenantId={tenantId} items={data.expiring.items} />
            </Section>
            <Section title={t('actions.sections.pending')} total={data.pending.total} shown={data.pending.items.length}>
              <CredentialTable tenantId={tenantId} items={data.pending.items} showAwaiting />
            </Section>
            <Section title={t('actions.sections.sops')} total={data.sops.total} shown={data.sops.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.worker')}</TableHead>
                    <TableHead>{t('actions.columns.sop')}</TableHead>
                    <TableHead>{t('actions.columns.due')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.sops.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground h-16 text-center">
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
            <Section title={t('actions.sections.dispensations')} total={data.dispensations.total} shown={data.dispensations.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fields.worker')}</TableHead>
                    <TableHead>{t('common.fields.credential')}</TableHead>
                    <TableHead>{t('common.fields.site')}</TableHead>
                    <TableHead>{t('common.fields.period')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.dispensations.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-muted-foreground p-2 text-sm">
                <Trans i18nKey="actions.decide" components={{ link: <Link to="/tenants/$tenantId/dispensations" params={{ tenantId }} className="underline" /> }} />
              </p>
            </Section>
          </>
        )}
      </Main>
    </>
  );
}
