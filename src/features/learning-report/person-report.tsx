import { CheckCircle2, Circle } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePersonLearningReport, type LearningReport } from '@/api/learning-report';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { effectivenessText } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { byYear, scoreText } from './report';

const SHOWN = 6;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card border-2 px-4 py-3">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-xl font-semibold break-words">{value}</dd>
    </div>
  );
}

function Checklist({ title, items }: { title: string; items: { id: string; label: string; done: boolean }[] }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  // What is left comes first: it is what the meeting is about.
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <div>
      <h4 className="mb-2 font-semibold">
        {title} <span className="text-muted-foreground font-normal">{t('competencies.report.doneOf', { done: items.filter((i) => i.done).length, total: items.length })}</span>
      </h4>
      <ul className="grid gap-1.5">
        {(all ? sorted : sorted.slice(0, SHOWN)).map((item) => (
          <li key={item.id} className="flex items-start gap-2">
            {item.done ? <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden /> : <Circle className="text-muted-foreground mt-0.5 size-5 shrink-0" aria-hidden />}
            <span className="min-w-0 break-words">
              {item.label}
              <span className="text-muted-foreground"> · {t(item.done ? 'competencies.report.done' : 'competencies.report.notYet')}</span>
            </span>
          </li>
        ))}
      </ul>
      {!all && items.length > SHOWN && (
        <Button variant="link" className="h-auto p-0 pt-2" onClick={() => setAll(true)}>
          {t('competencies.report.showAll', { count: items.length })}
        </Button>
      )}
    </div>
  );
}

function Trainings({ trainings }: { trainings: LearningReport['trainings'] }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  if (trainings.length === 0) return <p className="text-muted-foreground text-sm">{t('competencies.report.none')}</p>;
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('competencies.report.training')}</TableHead>
            <TableHead>{t('competencies.report.date')}</TableHead>
            <TableHead className="text-right">{t('competencies.report.pre')}</TableHead>
            <TableHead className="text-right">{t('competencies.report.post')}</TableHead>
            <TableHead className="text-right">{t('competencies.report.effectiveness')}</TableHead>
            <TableHead>{t('competencies.report.practical')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {byYear(all ? trainings : trainings.slice(0, SHOWN)).map(([year, rows]) => (
            <Fragment key={year}>
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground pt-4 text-sm font-semibold">
                  {year}
                </TableCell>
              </TableRow>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-72 break-words whitespace-normal">
                    {row.title}
                    <span className="text-muted-foreground block text-sm">
                      {t(`competencies.report.source.${row.source}`)}
                      {!row.passed && ` · ${t('competencies.report.notPassed')}`}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(row.date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{scoreText(row.pre)}</TableCell>
                  <TableCell className="text-right tabular-nums">{scoreText(row.post)}</TableCell>
                  <TableCell className="text-right tabular-nums">{effectivenessText(row.effectiveness)}</TableCell>
                  <TableCell>{row.practical ?? '–'}</TableCell>
                </TableRow>
              ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
      {!all && trainings.length > SHOWN && (
        <Button variant="link" className="h-auto p-0 pt-2" onClick={() => setAll(true)}>
          {t('competencies.report.showAll', { count: trainings.length })}
        </Button>
      )}
    </>
  );
}

/** "Rapor" on the Person page: a summary that fits a projector, then the trainings by year. */
export function PersonReport({ tenantId, personId }: { tenantId: string; personId: string }) {
  const { t } = useTranslation();
  const report = usePersonLearningReport(tenantId, personId);
  const data = report.data;
  return (
    <section className="mb-8">
      <h3 className="mb-3 text-lg font-semibold">{t('competencies.report.heading')}</h3>
      <ErrorBox error={report.error} />
      {data && (
        <div className="grid gap-6">
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Fact label={t('competencies.report.grade')} value={data.grade ?? '–'} />
            <Fact label={t('common.fields.position')} value={data.position ?? '–'} />
            <Fact label={t('common.fields.site')} value={data.site ?? '–'} />
            <Fact label={t('competencies.report.passedCount')} value={String(data.trainings.filter((row) => row.passed).length)} />
          </dl>
          {data.target ? (
            data.target.trainings.length > 0 ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <Checklist title={t('competencies.report.targetTrainings', { grade: data.grade })} items={data.target.trainings.map((c) => ({ id: c.courseId, label: c.title, done: c.done }))} />
                <Checklist title={t('competencies.report.targetCompetencies', { grade: data.grade })} items={data.target.competencies.map((c) => ({ id: c.id, label: c.name, done: c.done }))} />
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">{t('competencies.report.noTarget', { grade: data.grade })}</p>
            )
          ) : (
            <p className="text-muted-foreground text-sm">{t('competencies.report.noGrade')}</p>
          )}
          <Trainings trainings={data.trainings} />
        </div>
      )}
    </section>
  );
}
