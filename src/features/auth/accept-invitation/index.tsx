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
import { intlLocale } from '@/i18n';
import { Trans, useTranslation } from 'react-i18next';

const dateTimeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'long', timeStyle: 'short' });

/** Reached from the emailed link: `/accept-invitation?token=…`. */
export function AcceptInvitation({ token }: { token: string }) {
  const { t } = useTranslation();
  const preview = useInvitationPreview(token);
  const invitation = preview.data;

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">{t('auth.accept.title')}</CardTitle>
          <CardDescription>
            {invitation ? (
              <>
                <Trans
                  i18nKey={invitation.organisation ? 'auth.accept.lineOrg' : 'auth.accept.line'}
                  values={{
                    who: invitation.invitedBy ? t('auth.accept.invitedBy', { name: invitation.invitedBy.name ?? invitation.invitedBy.email }) : t('auth.accept.invited'),
                    role: roleLabel(invitation.role),
                    org: invitation.organisation?.name,
                    tenant: invitation.tenant.name,
                  }}
                  components={{ b: <strong className="text-foreground" /> }}
                />
                {accessPeriodText(invitation) && t('auth.accept.access', { period: accessPeriodText(invitation) })}. {t('auth.accept.setUp')}
              </>
            ) : (
              t('auth.accept.byInvitationOnly')
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive border-2 px-3 py-2 text-sm"
            >
              {t('auth.accept.incomplete')}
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
              <p className="text-muted-foreground mt-3 text-sm">
                {t('auth.accept.expires', { when: dateTimeFormat.format(new Date(invitation.expiresAt)) })}
              </p>
            </>
          )}
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            <Trans
              i18nKey="auth.accept.haveAccount"
              components={{ link: <Link to="/sign-in" className="text-foreground font-medium underline underline-offset-4 hover:underline" /> }}
            />
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
