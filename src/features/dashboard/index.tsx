import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { tenantsWhere } from '@/lib/access';
import { ComplianceDashboard } from './compliance-dashboard';
import { TrainingDashboard } from './training-dashboard';
import { CREDENTIALS_ENABLED } from '@/lib/features';
import { api } from '@/lib/api';
import type { User } from '@/lib/session';

/** Reads the profile from the API, which also proves the stored token works. */
export function Dashboard() {
  const { t } = useTranslation();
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
        <h2 className="sr-only">{t('dashboard.summary')}</h2>
        <ErrorBox error={me.error} />
        {tenantsWhere(me.data, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER']).map((tenant) => (
          <section key={tenant.id} className="mb-12">
            {CREDENTIALS_ENABLED ? <ComplianceDashboard tenantId={tenant.id} tenantName={tenant.name} /> : <TrainingDashboard tenantId={tenant.id} tenantName={tenant.name} />}
          </section>
        ))}
        {me.data?.roles.length === 0 && <p className="text-muted-foreground max-w-xl">{t('dashboard.noAccess')}</p>}
      </Main>
    </>
  );
}
