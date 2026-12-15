import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AuthLayout } from '../auth-layout';
import { ForgotPasswordForm } from './components/forgot-password-form';
import { Trans, useTranslation } from 'react-i18next';

export function ForgotPassword() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">{t('auth.forgot.title')}</CardTitle>
          <CardDescription>
            {sentTo ? t('auth.forgot.received') : t('auth.forgot.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sentTo ? (
            <div className="grid gap-3 text-sm">
              {/* Same words whether or not the account exists: the page must not reveal it. */}
              <p>
                <Trans i18nKey="auth.forgot.sent" values={{ email: sentTo }} components={{ b: <strong /> }} />
              </p>
              <p className="text-muted-foreground">
                <Trans
                  i18nKey="auth.forgot.noEmail"
                  components={{
                    again: (
                      <button
                        type="button"
                        className="text-foreground font-medium underline underline-offset-4 hover:underline"
                        onClick={() => setSentTo(null)}
                      />
                    ),
                  }}
                />
              </p>
            </div>
          ) : (
            <ForgotPasswordForm onSent={setSentTo} />
          )}
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            <Trans
              i18nKey="auth.forgot.remembered"
              components={{ link: <Link to="/sign-in" className="text-foreground font-medium underline underline-offset-4 hover:underline" /> }}
            />
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
