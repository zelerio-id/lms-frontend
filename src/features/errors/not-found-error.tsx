import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

export function NotFoundError() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-svh place-items-center p-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-7xl leading-tight font-semibold">404</h1>
        <p className="font-medium">{t('ui.notFound.title')}</p>
        <p className="text-muted-foreground">{t('ui.notFound.hint')}</p>
        <Button asChild className="mt-6">
          <Link to="/">{t('ui.notFound.home')}</Link>
        </Button>
      </div>
    </div>
  );
}
