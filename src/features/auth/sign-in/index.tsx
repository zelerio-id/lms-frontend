import { Link } from '@tanstack/react-router';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AuthLayout } from '../auth-layout';
import { UserAuthForm } from './components/user-auth-form';

export function SignIn() {
  return (
    <AuthLayout>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight">Masuk</CardTitle>
          <CardDescription>Masukkan email dan kata sandi akunmu.</CardDescription>
        </CardHeader>
        <CardContent>
          <UserAuthForm />
        </CardContent>
        <CardFooter>
          <p className="text-muted-foreground w-full text-center text-sm">
            Belum punya akun?{' '}
            <Link to="/sign-up" className="text-primary font-medium hover:underline">
              Daftar
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
