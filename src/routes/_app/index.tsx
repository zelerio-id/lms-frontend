import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { ErrorBox } from '@/components/error-box';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import type { User } from '@/lib/session';

export const Route = createFileRoute('/_app/')({
  component: HomePage,
});

const ROLE_LABEL: Record<User['role'], string> = {
  ADMIN: 'Admin',
  USER: 'Pengguna',
};

/** Reads the profile from the API, which also proves the stored token works. */
function HomePage() {
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await api<User>('/users/me')).data,
  });

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Selamat datang</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        <ErrorBox error={me.error} />
        {me.data && (
          <>
            <p>
              Masuk sebagai <strong>{me.data.email}</strong>
            </p>
            <p className="text-muted-foreground">Peran: {ROLE_LABEL[me.data.role]}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
