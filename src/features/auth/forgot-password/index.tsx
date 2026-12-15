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

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">Lupa kata sandi</CardTitle>
          <CardDescription>
            {sentTo
              ? 'Permintaanmu sudah diterima.'
              : 'Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sentTo ? (
            <div className="grid gap-3 text-sm">
              {/* Same words whether or not the account exists: the page must not reveal it. */}
              <p>
                Jika <strong>{sentTo}</strong> terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim ke
                email itu. Tautan berlaku 60 menit.
              </p>
              <p className="text-muted-foreground">
                Tidak ada email? Periksa folder spam, atau{' '}
                <button
                  type="button"
                  className="text-foreground underline underline-offset-4 font-medium hover:underline"
                  onClick={() => setSentTo(null)}
                >
                  minta lagi
                </button>{' '}
                setelah satu menit.
              </p>
            </div>
          ) : (
            <ForgotPasswordForm onSent={setSentTo} />
          )}
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            Ingat kata sandimu?{' '}
            <Link to="/sign-in" className="text-foreground underline underline-offset-4 font-medium hover:underline">
              Masuk
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
