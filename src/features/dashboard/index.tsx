import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { canViewOrganisations, canViewTenant, roleLabel, tenantsWhere } from '@/lib/access';
import { ComplianceDashboard } from './compliance-dashboard';
import { accessPeriodText } from '@/lib/audit-actions';
import { api } from '@/lib/api';
import type { User } from '@/lib/session';

/** Reads the profile from the API, which also proves the stored token works. */
export function Dashboard() {
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await api<User>('/users/me')).data,
  });

  return (
    <>
      <Header fixed>
        <h1 className="text-lg font-semibold">Dashboard</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <h2 className="text-3xl font-semibold tracking-tight">Ringkasan kepatuhan</h2>
          <p className="text-muted-foreground mt-1 text-lg">
            Selamat datang{me.data?.name ? `, ${me.data.name}` : ''}.
          </p>
        </div>
        <ErrorBox error={me.error} />
        {tenantsWhere(me.data, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER']).map((tenant) => (
          <section key={tenant.id} className="mb-12">
            <h3 className="text-muted-foreground mb-4 text-lg font-medium">{tenant.name}</h3>
            <ComplianceDashboard tenantId={tenant.id} />
          </section>
        ))}
        {me.data && (
          <details className="max-w-xl" open={me.data.roles.length === 0}>
            <summary className="text-muted-foreground cursor-pointer py-2 text-base font-medium">Akun dan peran</summary>
            <div className="space-y-3 border-t-2 pt-3 text-base">
              <p>
                Masuk sebagai <strong>{me.data.email}</strong>
              </p>
              {me.data.roles.length === 0 ? (
                <p className="text-muted-foreground">
                  Akun ini belum punya akses ke tenant mana pun. Minta admin platform atau admin tenant memberimu
                  peran.
                </p>
              ) : (
                <div>
                  <p className="text-muted-foreground mb-1">Peran</p>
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
                          <span className="text-muted-foreground"> · akses {accessPeriodText(grant)}</span>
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
