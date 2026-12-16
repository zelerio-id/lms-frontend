import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isPlatformAdmin } from '@/lib/access';
import { useSession } from '@/lib/use-session';

/** Back to the tenant page. Only platform admins have one; tenant users navigate from the sidebar. */
export function TenantBackLink({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  if (!isPlatformAdmin(user)) return null;
  return (
    <Link
      to="/tenants/$tenantId"
      params={{ tenantId }}
      className="text-muted-foreground hover:text-foreground mb-4 flex w-fit items-center gap-1 text-sm"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t('tenants.overview')}
    </Link>
  );
}
