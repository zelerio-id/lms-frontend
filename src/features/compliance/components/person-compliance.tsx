import { useState } from 'react';
import { useComplianceList } from '@/api/compliance';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { DispensationRequestDialog, type DispensationTarget } from '@/features/dispensations/components/request-dialog';
import { canRequestDispensations } from '@/lib/access';
import { reasonText } from '@/lib/compliance';
import { useSession } from '@/lib/use-session';
import { StatusBadge } from './status-badge';

/** The Person's Compliance status at each Site they are currently placed, with the reasons. */
export function PersonCompliance({ tenantId, personId }: { tenantId: string; personId: string }) {
  const user = useSession()?.user;
  const mayRequest = canRequestDispensations(user, tenantId);
  const [target, setTarget] = useState<DispensationTarget | null>(null);
  const list = useComplianceList(tenantId, { personId, page: 1 });
  const rows = list.data?.data ?? [];
  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold">Status kepatuhan</h3>
      <ErrorBox error={list.error} />
      {!list.isPending && rows.length === 0 && (
        <p className="text-muted-foreground text-sm">Belum ada status: pekerja ini tidak sedang ditempatkan, atau belum dihitung.</p>
      )}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.engagementId} className="rounded-md border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge state={row.state} />
              <span className="text-sm font-medium">
                {row.position.name} · {row.site.name}
              </span>
              <span className="text-muted-foreground text-xs">{row.organisation.name}</span>
            </div>
            {row.reasons.length > 0 ? (
              <ul className="text-muted-foreground mt-2 list-disc pl-5 text-sm">
                {row.reasons.map((reason) => (
                  <li key={`${reason.requirementId}-${reason.kind}`}>
                    {reasonText(reason)}
                    {mayRequest && row.state === 'NON_COMPLIANT' && ['MISSING', 'PENDING', 'SUSPENDED', 'EXPIRED'].includes(reason.kind) && (
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto px-2 py-0"
                        onClick={() =>
                          setTarget({
                            personId,
                            personName: row.person.name,
                            requirementId: reason.requirementId,
                            credentialTypeName: reason.credentialType.name,
                          })
                        }
                      >
                        Ajukan dispensasi
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mt-2 text-sm">Semua kredensial wajib terpenuhi.</p>
            )}
          </li>
        ))}
      </ul>
    <DispensationRequestDialog tenantId={tenantId} target={target} onClose={() => setTarget(null)} />
    </section>
  );
}
