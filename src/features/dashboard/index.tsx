import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Trans, useTranslation } from 'react-i18next';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { canViewOrganisations, canViewTenant, roleLabel, tenantsWhere } from '@/lib/access';
import { ComplianceDashboard } from './compliance-dashboard';
import { LearningStart } from './learning-start';
import { COMPLIANCE_STAGE, stageOf } from '@/lib/feature-stage';
import { useSession } from '@/lib/use-session';
import { accessPeriodText } from '@/lib/audit-actions';
import { api } from '@/lib/api';
import type { User } from '@/lib/session';

/** Reads the profile from the API, which also proves the stored token works. */
export function Dashboard() {
  const { t } = useTranslation();
  // The session's copy, which a stage change updates at once.
  const sessionUser = useSession()?.user;
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await api<User>('/users/me')).data,
  });

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.dashboard')}</h1>
      </Header>
      <Main>
        <h2 className="sr-only">{t('nav.pages.dashboard')}</h2>
        <ErrorBox error={me.error} />
        {tenantsWhere(me.data, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER']).map((tenant) => (
          <section key={tenant.id} className="mb-12">
            {stageOf(sessionUser, tenant.id) >= COMPLIANCE_STAGE ? (
              <ComplianceDashboard tenantId={tenant.id} tenantName={tenant.name} />
            ) : (
              canViewOrganisations(me.data, tenant.id) && <LearningStart tenantId={tenant.id} tenantName={tenant.name} />
            )}
          </section>
        ))}
        {me.data && (
          <details className="max-w-xl" open={me.data.roles.length === 0}>
            <summary className="text-muted-foreground cursor-pointer py-2 text-base font-medium">{t('dashboard.account')}</summary>
            <div className="space-y-3 border-t-2 pt-3 text-base">
              <p>
                <Trans i18nKey="dashboard.signedInAs" values={{ email: me.data.email }} components={{ b: <strong /> }} />
              </p>
              {me.data.roles.length === 0 ? (
                <p className="text-muted-foreground">{t('dashboard.noAccess')}</p>
              ) : (
                <div>
                  <p className="text-muted-foreground mb-1">{t('dashboard.roles')}</p>
                  <ul className="space-y-1">
                    {me.data.roles.map((grant) => (
                      <li key={grant.id}>
                        <span className="font-medium">{roleLabel(grant.role)}</span>
                        {grant.organisation && grant.tenant && (
                          <>
                            {' · '}
                            {canViewOrganisations(me.data, grant.tenant.id) ? (
                              <Link
                                to="/tenants/$tenantId/organisations"
                                params={{ tenantId: grant.tenant.id }}
                                className="font-medium underline underline-offset-4 hover:no-underline"
                              >
                                {grant.organisation.name}
                              </Link>
                            ) : (
                              grant.organisation.name
                            )}
                          </>
                        )}
                        {grant.tenant && (
                          <>
                            {' · '}
                            {canViewTenant(me.data, grant.tenant.id) ? (
                              <Link
                                to="/tenants/$tenantId"
                                params={{ tenantId: grant.tenant.id }}
                                className="font-medium underline underline-offset-4 hover:no-underline"
                              >
                                {grant.tenant.name}
                              </Link>
                            ) : (
                              grant.tenant.name
                            )}
                          </>
                        )}
                        {accessPeriodText(grant) && (
                          <span className="text-muted-foreground"> · {t('dashboard.access', { period: accessPeriodText(grant) })}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </details>
        )}
      </Main>
    </>
  );
}
