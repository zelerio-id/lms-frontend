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
import { useTranslation } from 'react-i18next';

/** Reached from the emailed link: `/reset-password?token=…`. */
export function ResetPassword({ token }: { token: string }) {
  const { t } = useTranslation();
  const preview = usePasswordResetPreview(token);
  const reset = preview.data;

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">{t('auth.reset.title')}</CardTitle>
          <CardDescription>
            {t('auth.reset.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive border-2 px-3 py-2 text-sm"
            >
              {t('auth.reset.incomplete')}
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
                {t('auth.reset.back')}
              </Link>
            ) : (
              <Link to="/forgot-password" className="text-foreground underline underline-offset-4 font-medium hover:underline">
                {t('auth.reset.requestNew')}
              </Link>
            )}
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
