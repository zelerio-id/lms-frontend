import { useTranslation } from 'react-i18next';
import { usePersonCompetencies } from '@/api/competencies';
import { ErrorBox } from '@/components/error-box';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';

/** On the Person page: what the worker has been trained in by finishing courses. */
export function PersonCompetencies({ tenantId, personId }: { tenantId: string; personId: string }) {
  const { t } = useTranslation();
  const list = usePersonCompetencies(tenantId, personId);
  const rows = list.data ?? [];
  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold">{t('competencies.trained.personHeading')}</h3>
      <ErrorBox error={list.error} />
      {list.data && rows.length === 0 && <p className="text-muted-foreground text-sm">{t('competencies.trained.personEmpty')}</p>}
      {rows.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('competencies.fields.code')}</TableHead>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('competencies.trained.course')}</TableHead>
              <TableHead>{t('competencies.trained.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-48 font-mono text-sm break-all whitespace-normal">{row.code}</TableCell>
                <TableCell className="max-w-64 break-words whitespace-normal">{row.name}</TableCell>
                <TableCell className="max-w-64 break-words whitespace-normal">{row.course.title}</TableCell>
                <TableCell className="whitespace-nowrap">{formatDay(row.completedOn)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
