import { CheckCircle2, Circle, ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useWorkerLearningReport } from '@/api/learning-report';
import { ErrorBox } from '@/components/error-box';
import { byYear, scoreText } from '@/features/learning-report/report';
import { effectivenessText } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { ItemCard } from './cards';

/** "Rapor saya": their grade, what is left for it, and their trainings. */
export function WorkerLearningReport() {
  const { t } = useTranslation();
  const report = useWorkerLearningReport();
  const data = report.data;
  const trainings = data?.trainings ?? [];
  const target = data?.target?.trainings ?? [];
  return (
    <>
      <ErrorBox error={report.error} />
      {data?.grade && (
        <div className="bg-card grid gap-3 border px-3 py-3">
          <p className="text-lg">
            {t('competencies.report.grade')} <span className="font-semibold">{data.grade}</span>
          </p>
          {target.length > 0 && (
            <>
              <p className="text-muted-foreground text-lg">{t('competencies.report.mineTarget', { done: target.filter((c) => c.done).length, total: target.length })}</p>
              <ul className="grid gap-2">
                {[...target]
                  .sort((a, b) => Number(a.done) - Number(b.done))
                  .map((course) => (
                    <li key={course.courseId} className="flex items-start gap-2 text-lg">
                      {course.done ? <CheckCircle2 className="mt-1 size-5 shrink-0" aria-hidden /> : <Circle className="text-muted-foreground mt-1 size-5 shrink-0" aria-hidden />}
                      <span className="min-w-0 break-words">
                        {course.title}
                        <span className="text-muted-foreground"> · {t(course.done ? 'competencies.report.done' : 'competencies.report.notYet')}</span>
                      </span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </div>
      )}
      {data && trainings.length === 0 && <p className="text-muted-foreground text-lg">{t('competencies.report.mineEmpty')}</p>}
      {byYear(trainings).map(([year, rows]) => (
        <div key={year} className="grid gap-3">
          <h4 className="text-muted-foreground text-lg font-semibold">{year}</h4>
          <ul className="grid gap-3">
            {rows.map((row) => (
              <li key={row.id}>
                <ItemCard
                  icon={ClipboardList}
                  title={row.title}
                  meta={[
                    formatDay(row.date),
                    row.pre !== null && `${t('competencies.report.pre')} ${scoreText(row.pre)}`,
                    row.post !== null && `${t('competencies.report.post')} ${scoreText(row.post)}`,
                    row.effectiveness !== null && `${t('competencies.report.effectiveness')} ${effectivenessText(row.effectiveness)}`,
                    row.practical && `${t('competencies.report.practical')} ${row.practical}`,
                    !row.passed && t('competencies.report.notPassed'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
