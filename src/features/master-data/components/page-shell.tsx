import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { canViewTenant } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { useTranslation } from 'react-i18next';

/** Header, back link and title shared by the master data pages; `action` sits at the right of the title. */
export function PageShell({
  tenantId,
  title,
  description,
  action,
  children,
}: {
  tenantId: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{title}</h1>
      </Header>
      <Main>
        {canViewTenant(user, tenantId) && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('tenants.overview')}
          </Link>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <p className="text-muted-foreground">{description}</p>
          {action}
        </div>
        {children}
      </Main>
    </>
  );
}
