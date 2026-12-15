import { Link } from '@tanstack/react-router';
import { usePasswordResetPreview } from '@/api/password-reset';
import { ErrorBox } from '@/components/error-box';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthLayout } from '../auth-layout';
import { ResetPasswordForm } from './components/reset-password-form';

/** Reached from the emailed link: `/reset-password?token=…`. */
export function ResetPassword({ token }: { token: string }) {
  const preview = usePasswordResetPreview(token);
  const reset = preview.data;

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">Buat kata sandi baru</CardTitle>
          <CardDescription>
            Setelah disimpan, kamu keluar dari semua perangkat dan masuk lagi dengan kata sandi baru.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm"
            >
              Tautan tidak lengkap. Buka lagi tautan dari email, atau minta tautan baru.
            </p>
          )}
          {token && preview.isPending && (
            <div className="grid gap-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          )}
          <ErrorBox error={preview.error} />
          {reset && <ResetPasswordForm token={token} email={reset.email} />}
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            {reset ? (
              <Link to="/sign-in" className="text-foreground underline underline-offset-4 font-medium hover:underline">
                Kembali ke halaman masuk
              </Link>
            ) : (
              <Link to="/forgot-password" className="text-foreground underline underline-offset-4 font-medium hover:underline">
                Minta tautan baru
              </Link>
            )}
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
