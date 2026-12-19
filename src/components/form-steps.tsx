import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

/** Where the reader is in a form split into steps. */
export function FormSteps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="grid auto-cols-fr grid-flow-col gap-2">
      {labels.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? 'step' : undefined}
          className={`border-t-4 pt-1 text-sm ${index <= current ? 'border-primary' : 'border-muted'} ${index === current ? 'font-semibold' : 'text-muted-foreground'}`}
        >
          {index + 1}. {label}
        </li>
      ))}
    </ol>
  );
}

/**
 * Back and forward for a stepped form. Every step submits the form, so the browser checks its required
 * fields; the form's handler moves on until the last step.
 */
export function StepButtons({
  step,
  count,
  onBack,
  submitLabel,
  disabled,
}: {
  step: number;
  count: number;
  onBack: () => void;
  /** The last step's button. */
  submitLabel: string;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex justify-between gap-2">
      {step > 0 ? (
        <Button type="button" variant="outline" onClick={onBack}>
          {t('common.actions.back')}
        </Button>
      ) : (
        <span />
      )}
      {/* The second click of a double click must not land on the next step's button. */}
      <Button type="submit" onClick={(e) => e.detail > 1 && e.preventDefault()} disabled={disabled}>
        {step === count - 1 ? submitLabel : t('common.actions.next')}
      </Button>
    </div>
  );
}
