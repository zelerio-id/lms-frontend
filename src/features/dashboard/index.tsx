import { useQuery } from '@tanstack/react-query';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import type { User } from '@/lib/session';

const ROLE_LABEL: Record<User['role'], string> = {
  ADMIN: 'Admin',
  USER: 'Pengguna',
};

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
          <p className="text-muted-foreground">Ringkasan akunmu.</p>
        </div>
        <ErrorBox error={me.error} />
        {me.data && (
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>
                Masuk sebagai <strong>{me.data.email}</strong>
              </p>
              <p className="text-muted-foreground">Peran: {ROLE_LABEL[me.data.role]}</p>
            </CardContent>
          </Card>
        )}
      </Main>
    </>
  );
}
