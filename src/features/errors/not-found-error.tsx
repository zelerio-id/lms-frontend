import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export function NotFoundError() {
  return (
    <div className="grid min-h-svh place-items-center p-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-7xl leading-tight font-semibold">404</h1>
        <p className="font-medium">Halaman tidak ditemukan.</p>
        <p className="text-muted-foreground">Alamatnya mungkin salah atau halamannya sudah dipindah.</p>
        <Button asChild className="mt-6">
          <Link to="/">Ke beranda</Link>
        </Button>
      </div>
    </div>
  );
}
