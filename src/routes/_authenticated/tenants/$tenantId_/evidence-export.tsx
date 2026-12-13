import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { EvidenceExport } from '@/features/exports/evidence-export';
import { canExportEvidence } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/evidence-export')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canExportEvidence(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function EvidenceExportRoute() {
    const { tenantId } = Route.useParams();
    return <EvidenceExport key={tenantId} tenantId={tenantId} />;
  },
});
