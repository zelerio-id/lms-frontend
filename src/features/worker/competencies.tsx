import { Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useWorkerCompetencies } from '@/api/competencies';
import { ErrorBox } from '@/components/error-box';
import { formatDay } from '@/lib/credentials';
import { ItemCard } from './cards';

/** "Kompetensi saya": what finishing courses has trained the worker in. */
export function WorkerCompetencies() {
  const { t } = useTranslation();
  const list = useWorkerCompetencies();
  const rows = list.data ?? [];
  return (
    <>
      <ErrorBox error={list.error} />
      {list.data && rows.length === 0 && <p className="text-muted-foreground text-lg">{t('competencies.trained.mineEmpty')}</p>}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.id}>
            <ItemCard icon={Wrench} title={row.name} meta={`${row.code} · ${row.course.title} · ${formatDay(row.completedOn)}`} />
          </li>
        ))}
      </ul>
    </>
  );
}
