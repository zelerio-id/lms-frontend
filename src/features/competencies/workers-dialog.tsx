import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useCompetencyWorkers, type Competency } from '@/api/competencies';
import { ErrorBox } from '@/components/error-box';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay } from '@/lib/credentials';

/** The workers trained in one Competency, with the course and the day. */
export function CompetencyWorkersDialog({ tenantId, competency, onClose }: { tenantId: string; competency: Competency | null; onClose: () => void }) {
  const { t } = useTranslation();
  const list = useCompetencyWorkers(tenantId, competency?.id);
  return (
    <Dialog open={competency !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('competencies.trained.workersTitle')}</DialogTitle>
          <DialogDescription>{competency ? `${competency.code} · ${competency.name}` : ''}</DialogDescription>
        </DialogHeader>
        <ErrorBox error={list.error} />
        {list.isPending && <Skeleton className="h-16 w-full" />}
        {list.data?.length === 0 && <p className="text-muted-foreground">{t('competencies.trained.workersEmpty')}</p>}
        <ul className="divide-y">
          {(list.data ?? []).map((row) => (
            <li key={row.id} className="grid gap-0.5 py-3">
              <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="font-medium underline">
                {row.person.name}
              </Link>
              <span className="text-muted-foreground text-sm">
                {row.person.workerId} · {row.course.title} · {formatDay(row.completedOn)}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
