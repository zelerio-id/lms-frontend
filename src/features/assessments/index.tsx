import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useRoleAssignments } from '@/api/access';
import {
  useAssessments,
  useAuthorisations,
  useAuthorise,
  useDeauthorise,
  useSetTemplate,
  useSignAssessment,
  useTemplate,
  type Assessment,
  type ChecklistItem,
} from '@/api/assessments';
import { useUploadAttachment } from '@/api/attachments';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { ChoiceSelect } from '@/components/choice-select';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { FormSteps, StepButtons } from '@/components/form-steps';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Skeleton } from '@/components/ui/skeleton';
import { failingByType } from './failing';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { hasRoleIn } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { SignaturePad } from './signature-pad';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const when = (iso: string) => new Date(iso).toLocaleString(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** Practical assessment (VOC): admins keep checklists and authorisations; assessors sign. */
export function Assessments({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const isAssessor = hasRoleIn(user, tenantId, ['ASSESSOR']);
  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('assessments.title')}</h1>
      </Header>
      <Main>
        {isAssessor ? (
          <div className="grid gap-8">
            <SignForm tenantId={tenantId} />
            <AssessorHistory tenantId={tenantId} />
          </div>
        ) : (
          <AdminBrowser tenantId={tenantId} />
        )}
      </Main>
    </>
  );
}

function AssessorHistory({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const list = useAssessments(tenantId);
  return (
    <section className="grid gap-2">
      <h2 className="text-base font-semibold">{t('assessments.history')}</h2>
      <ErrorBox error={list.error} />
      {(list.data ?? []).length === 0 && <p className="text-muted-foreground text-sm">{t('assessments.none')}</p>}
      <ul className="grid gap-2">
        {(list.data ?? []).map((a) => (
          <Row key={a.id} a={a} />
        ))}
      </ul>
    </section>
  );
}

function Row({ a }: { a: Assessment }) {
  const { t } = useTranslation();
  return (
    <li className="border-2 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          {a.person.name} <span className="text-muted-foreground text-sm">{a.person.workerId}</span> · {a.credentialType.name} · {a.site.name}
        </span>
        <Badge variant={a.outcome === 'PASSED' ? 'outline' : 'destructive'}>{a.outcome === 'PASSED' ? t('assessments.passed') : t('assessments.notPassed')}</Badge>
      </div>
      <p className="text-muted-foreground text-sm">
        {t('assessments.byAssessor', { when: when(a.assessedAt), name: a.assessor.name })}
      </p>
      {a.toRedo.length > 0 && (
        <div className="mt-2">
          <p className="font-medium">{t('assessments.toRedo')}</p>
          <ul className="list-disc pl-5">
            {a.toRedo.map((r) => (
              <li key={r.text}>
                {r.text}
                {r.critical && t('assessments.criticalSuffix')}
                {r.comment && <span className="text-muted-foreground"> — {r.comment}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

const SIGN_STEPS = ['worker', 'checklist', 'signatures'] as const;

function SignForm({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const auths = useAuthorisations(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const upload = useUploadAttachment(tenantId);
  const sign = useSignAssessment(tenantId);
  const [typeId, setTypeId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [marks, setMarks] = useState<Record<number, { passed: boolean; comment: string }>>({});
  const [workerSig, setWorkerSig] = useState<File | null>(null);
  const [assessorSig, setAssessorSig] = useState<File | null>(null);
  const [evidence, setEvidence] = useState<File[]>([]);
  const [padKey, setPadKey] = useState(0);
  const [step, setStep] = useState(0);

  const authorised = auths.data ?? [];
  const types = [...new Map(authorised.map((a) => [a.credentialType.id, a.credentialType])).values()];
  const activeType = typeId || types[0]?.id || '';
  const allowedSites = authorised.some((a) => a.credentialType.id === activeType && a.site === null)
    ? (sites.data ?? []).filter((s) => s.active)
    : authorised.filter((a) => a.credentialType.id === activeType && a.site).map((a) => ({ id: a.site!.id, name: a.site!.name }));
  const activeSite = siteId && allowedSites.some((s) => s.id === siteId) ? siteId : allowedSites[0]?.id || '';
  const template = useTemplate(tenantId, activeType);
  const items: ChecklistItem[] = template.data?.items ?? [];
  const markOf = (i: number) => marks[i] ?? { passed: true, comment: '' };

  const failed = items.filter((_, i) => !markOf(i).passed).length;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (step < SIGN_STEPS.length - 1) return setStep(step + 1);
    if (!workerSig || !assessorSig) return;
    try {
      const [w, a] = await Promise.all([upload.mutateAsync(workerSig), upload.mutateAsync(assessorSig)]);
      const files = await Promise.all(evidence.map((f) => upload.mutateAsync(f)));
      const result = await sign.mutateAsync({
        workerId: workerId.trim(),
        credentialTypeId: activeType,
        siteId: activeSite,
        results: items.map((_, i) => ({ passed: markOf(i).passed, ...(markOf(i).comment ? { comment: markOf(i).comment } : {}) })),
        workerSignatureId: w.id,
        assessorSignatureId: a.id,
        evidenceIds: files.map((f) => f.id),
      });
      toast.success(result.outcome === 'PASSED' ? t('assessments.sign.passedToast') : t('assessments.sign.failedToast'));
      setWorkerId('');
      setMarks({});
      setEvidence([]);
      setWorkerSig(null);
      setAssessorSig(null);
      setPadKey((k) => k + 1);
      setStep(0);
    } catch {
      /* shown by ErrorBox */
    }
  };

  if (auths.isSuccess && authorised.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('assessments.sign.notAuthorised')}</p>;
  }
  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-4 border-2 p-4">
      <h2 className="text-xl font-semibold">{t('assessments.sign.heading')}</h2>
      <FormSteps labels={SIGN_STEPS.map((key) => t(`assessments.sign.steps.${key}`))} current={step} />
      {/* Steps are hidden rather than removed, so ticks, chosen files and drawn signatures stay. */}
      <div className={step === 0 ? 'grid gap-3 sm:grid-cols-2' : 'hidden'}>
        <div className="grid gap-1">
          <Label htmlFor="as-worker">{t('common.fields.workerId')}</Label>
          <Input id="as-worker" required value={workerId} onChange={(e) => setWorkerId(e.target.value)} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="as-type">{t('common.fields.credential')}</Label>
          <ChoiceSelect id="as-type" value={activeType} onChange={setTypeId} options={types.map((type) => ({ value: type.id, label: type.name }))} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="as-site">{t('common.fields.site')}</Label>
          <ChoiceSelect id="as-site" value={activeSite} onChange={setSiteId} options={allowedSites.map((s) => ({ value: s.id, label: s.name }))} />
        </div>
      </div>
      <div className={step === 1 ? 'grid gap-4' : 'hidden'}>
      {template.isSuccess && template.data === null && <p className="text-muted-foreground text-sm">{t('assessments.sign.noChecklist')}</p>}
      <ul className="grid gap-3">
        {items.map((item, i) => (
          <li key={item.text} className="grid gap-1 border-2 p-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-5" checked={markOf(i).passed} onChange={(e) => setMarks({ ...marks, [i]: { ...markOf(i), passed: e.target.checked } })} />
              <span>
                {item.text}
                {item.critical && <Badge variant="outline" className="ml-2">{t('assessments.criticalBadge')}</Badge>}
              </span>
            </label>
            {!markOf(i).passed && (
              <Input aria-label={t('assessments.sign.note')} placeholder={t('assessments.sign.notePlaceholder')} value={markOf(i).comment} onChange={(e) => setMarks({ ...marks, [i]: { ...markOf(i), comment: e.target.value } })} />
            )}
          </li>
        ))}
      </ul>
      <div className="grid gap-1">
        <Label htmlFor="as-evidence">{t('assessments.sign.evidence')}</Label>
        <Input id="as-evidence" type="file" accept="image/*,application/pdf" multiple onChange={(e) => setEvidence([...(e.target.files ?? [])].slice(0, 10))} />
      </div>
      </div>
      <div className={step === 2 ? 'grid gap-4' : 'hidden'}>
      <p className="bg-muted p-3">
        <span className="font-mono font-medium">{workerId}</span> · {types.find((type) => type.id === activeType)?.name}
        <span className={`block font-semibold ${failed > 0 ? 'text-destructive' : ''}`}>
          {failed > 0 ? t('assessments.sign.failedCount', { count: failed }) : t('assessments.sign.allPassed')}
        </span>
      </p>
      <SignaturePad key={`w${padKey}`} label={t('assessments.sign.workerSignature')} onChange={setWorkerSig} />
      <SignaturePad key={`a${padKey}`} label={t('assessments.sign.assessorSignature')} onChange={setAssessorSig} />
      <ErrorBox error={upload.error ?? sign.error} />
      </div>
      <StepButtons
        step={step}
        count={SIGN_STEPS.length}
        onBack={() => setStep(step - 1)}
        submitLabel={t('assessments.sign.save')}
        disabled={(step === 1 && items.length === 0) || (step === 2 && (sign.isPending || upload.isPending || !workerSig || !assessorSig))}
      />
    </form>
  );
}

/** The admin's view: credential types, the ones with workers yet to pass first, beside that type's checklist, assessors and history. */
function AdminBrowser({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const types = useCredentialTypes(tenantId);
  const auths = useAuthorisations(tenantId);
  const list = useAssessments(tenantId);
  const [chosen, setChosen] = useState<string | null>(null);
  const failing = failingByType(list.data ?? []);
  const assessorsOf = (typeId: string) => new Set((auths.data ?? []).filter((a) => a.credentialType.id === typeId).map((a) => a.assessor.id)).size;
  const used = new Set([...(auths.data ?? []), ...(list.data ?? [])].map((x) => x.credentialType.id));
  const weight = (type: { id: string; category: string }) => (failing.get(type.id) ?? 0) * 10 + (used.has(type.id) ? 2 : 0) + (type.category === 'VOC' ? 1 : 0);
  const rows = [...(types.data ?? [])].sort((a, b) => weight(b) - weight(a));
  const loading = types.isLoading || auths.isLoading || list.isLoading;

  return (
    <>
      <ErrorBox error={types.error ?? auths.error ?? list.error} />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ListDetail
          label={t('assessments.admin.types')}
          chosen={chosen}
          onChoose={setChosen}
          items={rows.map((type) => ({
            id: type.id,
            title: type.name,
            badge: type.active ? undefined : t('credentialTypes.list.inactive'),
            status: failing.get(type.id) ? (
              <StatusLine tone="alert">{t('assessments.admin.failing', { count: failing.get(type.id) })}</StatusLine>
            ) : assessorsOf(type.id) > 0 ? (
              <StatusLine tone="quiet">{t('assessments.admin.assessorCount', { count: assessorsOf(type.id) })}</StatusLine>
            ) : (
              <StatusLine tone="quiet">{t('assessments.admin.noAssessorYet')}</StatusLine>
            ),
          }))}
        >
          {(id) => <TypePanel key={id} tenantId={tenantId} typeId={id} name={rows.find((type) => type.id === id)!.name} assessments={(list.data ?? []).filter((a) => a.credentialType.id === id)} />}
        </ListDetail>
      )}
    </>
  );
}

function TypePanel({ tenantId, typeId, name, assessments }: { tenantId: string; typeId: string; name: string; assessments: Assessment[] }) {
  const { t } = useTranslation();
  const access = useRoleAssignments(tenantId, 1);
  const sites = useMasterData(tenantId, 'sites');
  const auths = useAuthorisations(tenantId);
  const authorise = useAuthorise(tenantId);
  const deauthorise = useDeauthorise(tenantId);
  const setTemplate = useSetTemplate(tenantId);
  const template = useTemplate(tenantId, typeId);
  const [draft, setDraft] = useState<{ key: string; text: string; passMark: string } | null>(null);
  const key = `${typeId}:${template.data ? template.dataUpdatedAt : 'none'}`;
  const text = draft?.key === key ? draft.text : (template.data?.items ?? []).map((i) => `${i.critical ? '!' : ''}${i.text}`).join('\n');
  const passMark = draft?.key === key ? draft.passMark : String(template.data?.passMark ?? 100);
  const assessors = (access.data?.data ?? []).filter((r) => r.role === 'ASSESSOR');
  const granted = (auths.data ?? []).filter((a) => a.credentialType.id === typeId);
  const [who, setWho] = useState('');
  const [site, setSite] = useState('');

  const save = (event: FormEvent) => {
    event.preventDefault();
    const items = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => (l.startsWith('!') ? { text: l.slice(1).trim(), critical: true } : { text: l, critical: false }));
    setTemplate.mutate({ typeId, items, passMark: Number(passMark) }, { onSuccess: () => toast.success(t('assessments.admin.checklistSaved')) });
  };

  return (
    <section aria-label={name} className={PANEL_CLASS}>
      <h2 className="text-xl font-semibold">{name}</h2>

      <div className="mt-6">
        <SectionTitle title={t('assessments.history')} count={assessments.length} />
        {assessments.length === 0 ? (
          <p className="text-muted-foreground py-3">{t('assessments.none')}</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {assessments.map((a) => (
              <Row key={a.id} a={a} />
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6">
        <SectionTitle title={t('assessments.admin.authorities')} count={auths.data ? granted.length : undefined} />
        <ul className="divide-y">
          {granted.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                {a.assessor.name}
                <span className="text-muted-foreground block text-sm">{a.site?.name ?? t('courses.admin.rules.allSites')}</span>
              </div>
              <Button variant="outline" disabled={deauthorise.isPending} onClick={() => deauthorise.mutate(a.id)}>{t('assessments.admin.revoke')}</Button>
            </li>
          ))}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="au-who">{t('assessments.admin.assessor')}</Label>
            <ChoiceSelect
              id="au-who"
              className="w-full"
              value={who || assessors[0]?.user.id || ''}
              onChange={setWho}
              disabled={assessors.length === 0}
              placeholder={t('assessments.admin.noAssessor')}
              options={assessors.map((r) => ({ value: r.user.id, label: r.user.name ?? r.user.email }))}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="au-site">{t('common.fields.site')}</Label>
            <ChoiceSelect id="au-site" className="w-full" value={site} onChange={setSite} emptyLabel={t('courses.admin.rules.allSites')} options={(sites.data ?? []).filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))} />
          </div>
        </div>
        <Button
          className="mt-3"
          disabled={authorise.isPending || !(who || assessors[0]?.user.id)}
          onClick={() => authorise.mutate({ userId: who || assessors[0]!.user.id, credentialTypeId: typeId, ...(site ? { siteId: site } : {}) })}
        >
          {t('assessments.admin.authoriseHere')}
        </Button>
        <ErrorBox error={authorise.error ?? deauthorise.error} />
      </div>

      <div className="mt-6">
        <SectionTitle title={t('assessments.admin.checklist')} />
        <form onSubmit={save} className="mt-3 grid gap-3">
          <div className="grid gap-1">
            <Label htmlFor="tpl-items">{t('assessments.admin.items')}</Label>
            <textarea id="tpl-items" rows={6} className="border-input bg-background border-2 p-2" value={text} onChange={(e) => setDraft({ key, text: e.target.value, passMark })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="tpl-mark">{t('assessments.admin.passMark')}</Label>
            <Input id="tpl-mark" type="number" min={1} max={100} className="w-28" value={passMark} onChange={(e) => setDraft({ key, text, passMark: e.target.value })} />
          </div>
          <ErrorBox error={setTemplate.error} />
          <div>
            <Button type="submit" variant="outline" disabled={setTemplate.isPending}>
              {t('assessments.admin.saveChecklist')}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
