import { HardHat, CircleCheck, Clock, ClipboardCheck, Pickaxe, Gauge, ListTodo, OctagonX, QrCode, ShieldAlert, TriangleAlert, type LucideIcon, IdCard } from 'lucide-react';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useWorkerHome, useWorkerPass } from '@/api/worker-home';
import { reasonText, type ReasonKind } from '@/lib/compliance';
import { credentialBadge, credentialChains, formatDay } from '@/lib/credentials';
import { svgDataUrl } from '@/lib/verification';
import { nextStep } from '@/lib/worker-guidance';
import { workerLogout } from '@/lib/worker-api';
import { useState } from 'react';
import { PersonAvatar } from '@/components/person-avatar';
import { cn } from '@/lib/utils';
import { WorkerCourseList, WorkerCoursePlayer } from './courses';
import { WorkerSopList } from './sops';
import { StatusBanner } from './status-banner';
import { Chip, ItemCard, SectionHeading, type Tone } from './cards';
import { useTranslation } from 'react-i18next';
import { ALL_FEATURES, COMPLIANCE_STAGE } from '@/lib/feature-stage';

/** "Halaman saya" (release 2, ticket 02): may I work, why not, my Credentials, and my QR. For a phone. */
export function WorkerHome() {
  const { t } = useTranslation();
  const home = useWorkerHome();
  const data = home.data;
  const pass = useWorkerPass(Boolean(data?.card.active));
  const [course, setCourse] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('home');

  if (home.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={home.error} />;
  const firstCourse = firstOpenCourse(data.statuses);
  const stage = data.tenant.featureStage ?? ALL_FEATURES;
  const compliance = stage >= COMPLIANCE_STAGE;

  const openCourse = (id: string) => {
    setCourse(id);
    setTab('courses');
  };
  const choose = (next: TabId) => {
    setCourse(null);
    setTab(next);
  };

  return (
    <div className="grid gap-6 pb-32">
      {tab === 'home' && (
        <>
      <div className="flex items-center gap-3">
        <PersonAvatar name={data.person.name} className="size-14 shrink-0 rounded-none text-xl font-semibold" />
        <div className="min-w-0">
          <h2 className="text-xl font-semibold break-words">{data.person.name}</h2>
          <p className="text-muted-foreground text-lg">
            {t('worker.home.id', { workerId: data.person.workerId })}
          </p>
        </div>
      </div>

      {compliance ? (
        <StatusBanner state={data.state} course={firstCourse} onOpenCourse={openCourse} />
      ) : (
        <section className="grid gap-4">
          <SectionHeading icon={HardHat}>{t('worker.home.learnTitle')}</SectionHeading>
          <p className="text-muted-foreground text-lg">{t('worker.home.learnHint')}</p>
          <Button size="lg" className="h-16 text-xl" onClick={() => choose('courses')}>
            {t('worker.home.startLearning')}
          </Button>
        </section>
      )}

      {compliance && data.statuses.map((status) => (
        <section key={status.engagementId} className="grid gap-4">
          <ItemCard icon={Pickaxe} title={status.position.name} meta={`${status.site.name} · ${status.organisation.name}`} />
          {status.reasons.length === 0 ? (
            <ItemCard icon={CircleCheck} tone="ok" title={t('worker.home.nothingToDo')} />
          ) : (
            <>
              <SectionHeading icon={ListTodo} count={status.reasons.length}>
                {t('worker.home.toDo')}
              </SectionHeading>
              <ul className="grid gap-3">
                {status.reasons.map((reason) => (
                  <li key={`${reason.credentialType.id}-${reason.kind}`}>
                    <ItemCard icon={REASON_ICON[reason.kind]} tone={REASON_TONE[reason.kind]} title={reasonText(reason)} meta={nextStep(reason.kind, Boolean(reason.course?.enrolmentId))}>
                      {reason.course &&
                        (reason.course.enrolmentId ? (
                          <Button size="lg" variant="secondary" className="h-14 w-full text-lg" onClick={() => openCourse(reason.course?.enrolmentId ?? '')}>
                            {t('worker.home.openCourse', { title: reason.course.title })}
                          </Button>
                        ) : (
                          <Chip icon={Clock}>{t('worker.home.askAssign', { title: reason.course.title })}</Chip>
                        ))}
                    </ItemCard>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      ))}

      <Button variant="outline" size="lg" className="h-14 text-lg" onClick={() => void workerLogout()}>
        {t('worker.logout')}
      </Button>
        </>
      )}
      {tab === 'credentials' && (
        <>
      <section className="grid gap-3">
        <SectionHeading icon={IdCard}>{t('worker.home.myCredentials')}</SectionHeading>
        {data.credentials.length === 0 ? (
          <p className="text-muted-foreground text-lg">{t('worker.home.noCredentials')}</p>
        ) : (
          <ul className="grid gap-3">
            {credentialChains(data.credentials).map((chain) => {
              const [latest] = chain;
              if (!latest) return null;
              const badge = credentialBadge(latest.status, latest.expiryDate, latest.awaiting);
              const tone: Tone = badge.variant === 'destructive' ? 'bad' : badge.variant === 'default' ? 'ok' : 'info';
              return (
                <li key={latest.id}>
                  <ItemCard
                    icon={IdCard}
                    tone={tone}
                    title={latest.credentialType.name}
                    meta={`${latest.number ? `${t('worker.home.number', { number: latest.number })} · ` : ''}${latest.expiryDate ? t('worker.home.validUntil', { date: formatDay(latest.expiryDate) }) : t('worker.home.noLimit')}`}
                  >
                    <Chip icon={tone === 'bad' ? OctagonX : tone === 'ok' ? CircleCheck : Clock} tone={tone}>
                      {badge.label}
                    </Chip>
                  </ItemCard>
                </li>
              );
            })}
          </ul>
        )}
      </section>

        </>
      )}
      {tab === 'sops' && <WorkerSopList />}
      {tab === 'courses' &&
        (course ? <WorkerCoursePlayer enrolmentId={course} onBack={() => setCourse(null)} /> : <WorkerCourseList onOpen={setCourse} />)}
      {tab === 'qr' && (
      <section className="bg-card grid gap-4 border px-3 py-3">
        <SectionHeading icon={QrCode}>{t('worker.home.qrTitle')}</SectionHeading>
        {!data.card.active ? (
          <p className="text-muted-foreground text-lg">{t('worker.home.noCard')}</p>
        ) : pass.data ? (
          <div className="grid justify-items-center gap-2">
            <img src={svgDataUrl(pass.data.qrSvg)} alt={t('worker.home.qrAlt')} width={224} height={224} className="border bg-white" />
            <p className="text-muted-foreground text-center text-lg">{t('worker.home.qrHint')}</p>
          </div>
        ) : (
          <ErrorBox error={pass.error} />
        )}
      </section>

      )}
      <BottomNav tab={tab} stage={stage} onChoose={choose} />
    </div>
  );
}

function firstOpenCourse(statuses: { reasons: { course?: { title: string; enrolmentId?: string | null } | null }[] }[]) {
  for (const status of statuses)
    for (const reason of status.reasons)
      if (reason.course?.enrolmentId) return { title: reason.course.title, enrolmentId: reason.course.enrolmentId };
  return null;
}

const REASON_TONE: Record<ReasonKind, Tone> = { MISSING: 'bad', EXPIRED: 'bad', SUSPENDED: 'bad', EXPIRING: 'warn', PENDING: 'info', DISPENSED: 'info' };
const REASON_ICON: Record<ReasonKind, LucideIcon> = { MISSING: OctagonX, EXPIRED: OctagonX, SUSPENDED: ShieldAlert, EXPIRING: TriangleAlert, PENDING: Clock, DISPENSED: Clock };

type TabId = 'home' | 'courses' | 'sops' | 'credentials' | 'qr';

/** `from`: the first feature stage that shows the tab. */
const TABS: { id: TabId; icon: LucideIcon; from?: number }[] = [
  { id: 'home', icon: Gauge },
  { id: 'courses', icon: HardHat },
  { id: 'sops', icon: ClipboardCheck, from: 2 },
  { id: 'credentials', icon: IdCard },
  { id: 'qr', icon: QrCode, from: 4 },
];

/** Fixed to the bottom of the phone, where a thumb reaches. */
function BottomNav({ tab, stage, onChoose }: { tab: TabId; stage: number; onChoose: (id: TabId) => void }) {
  const { t } = useTranslation();
  const tabs = TABS.filter((item) => (item.from ?? 1) <= stage);
  return (
    <nav aria-label={t('worker.menu')} className="bg-background border-border fixed inset-x-0 bottom-0 z-40 border-t pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(({ id, icon: Icon }) => (
          <li key={id}>
            <button
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => onChoose(id)}
              className={cn(
                'flex min-h-18 w-full flex-col items-center justify-center gap-1 border-t-4 px-1 py-2 text-sm font-semibold',
                tab === id ? 'border-primary text-foreground' : 'text-muted-foreground border-transparent',
              )}
            >
              <Icon className="size-6" aria-hidden />
              {t(`worker.tabs.${id}`)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
