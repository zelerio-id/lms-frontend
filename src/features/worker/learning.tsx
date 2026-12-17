import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { WorkerCompetencies } from './competencies';
import { WorkerLearningReport } from './learning-report';

type LearningTab = 'competencies' | 'report';

/** Opened from the profile: the worker's competencies on the left, their learning report on the right. */
export function WorkerLearning({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<LearningTab>('competencies');
  const tabs: { id: LearningTab; label: string }[] = [
    { id: 'competencies', label: t('competencies.trained.mine') },
    { id: 'report', label: t('competencies.report.mine') },
  ];
  return (
    <>
      <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {t('worker.home.backToProfile')}
      </Button>
      <div role="tablist" aria-label={t('worker.home.learning')} className="border-border grid grid-cols-2 border-b">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`learning-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="learning-panel"
            onClick={() => setTab(id)}
            className={cn(
              'min-h-14 border-b-4 px-2 py-2 text-lg font-semibold',
              tab === id ? 'border-primary text-foreground' : 'text-muted-foreground border-transparent',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="learning-panel" aria-labelledby={`learning-tab-${tab}`} className="grid gap-3">
        {tab === 'competencies' ? <WorkerCompetencies /> : <WorkerLearningReport />}
      </div>
    </>
  );
}
