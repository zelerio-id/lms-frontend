import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
        <h1 className="text-base font-medium">Dashboard</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">
            Selamat datang{me.data?.name ? `, ${me.data.name}` : ''}
          </h2>
          <p className="text-muted-foreground">Ringkasan kepatuhan dan akunmu.</p>
        </div>
        <ErrorBox error={me.error} />
        {tenantsWhere(me.data, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER']).map((tenant) => (
          <section key={tenant.id} className="mb-10">
            <h3 className="mb-3 text-xl font-semibold">{tenant.name}</h3>
            <ComplianceDashboard tenantId={tenant.id} />
          </section>
        ))}
        {me.data && (
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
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
                                className="underline-offset-4 hover:underline"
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
                                className="underline-offset-4 hover:underline"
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
            </CardContent>
          </Card>
        )}
      </Main>
    </>
  );
}
