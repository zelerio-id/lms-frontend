import { Link } from '@tanstack/react-router';
import { useInvitationPreview } from '@/api/invitations';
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
import { roleLabel } from '@/lib/access';
import { accessPeriodText } from '@/lib/audit-actions';
import { AuthLayout } from '../auth-layout';
import { AcceptInvitationForm } from './components/accept-invitation-form';

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' });

/** Reached from the emailed link: `/accept-invitation?token=…`. */
export function AcceptInvitation({ token }: { token: string }) {
  const preview = useInvitationPreview(token);
  const invitation = preview.data;

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">Terima undangan</CardTitle>
          <CardDescription>
            {invitation ? (
              <>
                {invitation.invitedBy ? `${invitation.invitedBy.name ?? invitation.invitedBy.email} mengundangmu` : 'Kamu diundang'}{' '}
                sebagai <strong className="text-foreground">{roleLabel(invitation.role)}</strong>
                {invitation.organisation && (
                  <>
                    {' '}untuk <strong className="text-foreground">{invitation.organisation.name}</strong>
                  </>
                )}{' '}
                di <strong className="text-foreground">{invitation.tenant.name}</strong>
                {accessPeriodText(invitation) && <>, akses {accessPeriodText(invitation)}</>}. Atur nama dan kata
                sandi untuk akunmu.
              </>
            ) : (
              'Akun di platform ini hanya dibuat lewat undangan.'
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm"
            >
              Tautan undangan tidak lengkap. Buka lagi tautan dari email undanganmu.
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
          {invitation && (
            <>
              <AcceptInvitationForm token={token} email={invitation.email} />
              <p className="text-muted-foreground mt-3 text-xs">
                Undangan berlaku sampai {dateTimeFormat.format(new Date(invitation.expiresAt))}.
              </p>
            </>
          )}
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            Sudah punya akun?{' '}
            <Link to="/sign-in" className="text-foreground underline underline-offset-4 font-medium hover:underline">
              Masuk
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
