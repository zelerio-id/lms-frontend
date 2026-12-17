import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, redirect } from '@tanstack/react-router';

/** The gap report is a tab of the compliance page now; old links and bookmarks land there. */
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/gap-report')({
  beforeLoad: ({ params }) => {
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    throw redirect({ to: '/tenants/$tenantId/compliance', params, search: { view: 'certificates' }, replace: true });
  },
});
