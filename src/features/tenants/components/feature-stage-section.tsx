import { Check } from 'lucide-react';
import { useSetFeatureStage, type Tenant } from '@/api/tenants';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { STAGES } from '@/lib/feature-stage';
import { useTranslation } from 'react-i18next';

/** Picks how much of the product this Tenant's menus show. */
export function FeatureStageSection({ tenant }: { tenant: Tenant }) {
  const { t } = useTranslation();
  const change = useSetFeatureStage(tenant.id);
  return (
    <section className="max-w-2xl">
      <h3 className="mb-1 text-lg font-semibold">{t('tenants.stage.title')}</h3>
      <p className="text-muted-foreground mb-4 text-sm">{t('tenants.stage.hint')}</p>
      <ErrorBox error={change.error} />
      <ol className="grid gap-3">
        {STAGES.map((stage) => (
          <li key={stage} className={`bg-card flex flex-wrap items-center gap-3 border-2 p-4 ${stage === tenant.featureStage ? 'border-primary' : ''}`}>
            <span className={`flex size-10 shrink-0 items-center justify-center font-semibold ${stage <= tenant.featureStage ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
              {stage <= tenant.featureStage ? <Check className="size-5" aria-hidden /> : stage}
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-medium">{t(`tenants.stage.levels.${stage}.name`)}</p>
              <p className="text-muted-foreground text-sm">{t(`tenants.stage.levels.${stage}.includes`)}</p>
            </div>
            {stage === tenant.featureStage ? (
              <Badge variant="secondary">{t('tenants.stage.current')}</Badge>
            ) : (
              <Button variant="outline" disabled={change.isPending} onClick={() => change.mutate(stage)}>
                {t(stage > tenant.featureStage ? 'tenants.stage.open' : 'tenants.stage.reduce')}
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
