import { ArrowLeft, HardHat, CircleCheck, Clock, ClipboardCheck, Pickaxe, Gauge, ListTodo, OctagonX, QrCode, ShieldAlert, TriangleAlert, type LucideIcon, IdCard, UserRound, ClipboardList } from 'lucide-react';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useWorkerHome, useWorkerPass } from '@/api/worker-home';
import { reasonText, type ReasonKind } from '@/lib/compliance';
import { credentialBadge, credentialChains, formatDay } from '@/lib/credentials';
import { svgDataUrl } from '@/lib/verification';
import { workerLogout } from '@/lib/worker-api';
import { useState } from 'react';
import { PersonAvatar } from '@/components/person-avatar';
import { cn } from '@/lib/utils';
import { WorkerCourseList, WorkerCoursePlayer, WorkerHomeCourses } from './courses';
import { WorkerSopList } from './sops';
import { COMPETENCIES_ENABLED, CREDENTIALS_ENABLED } from '@/lib/features';
import { WorkerLearning } from './learning';
import { StatusBanner } from './status-banner';
import { Chip, ItemCard, SectionHeading, type Tone } from './cards';
import { useTranslation } from 'react-i18next';

/** "Halaman saya" (release 2, ticket 02): may I work, why not, my Credentials, and my QR. For a phone. */
export function WorkerHome() {
  const { t } = useTranslation();
  const home = useWorkerHome();
  const data = home.data;
  const pass = useWorkerPass(CREDENTIALS_ENABLED && Boolean(data?.card.active));
  const [course, setCourse] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('home');
  const [allCredentials, setAllCredentials] = useState(false);
  const [allCourses, setAllCourses] = useState(false);
  const [learning, setLearning] = useState(false);

  if (home.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={home.error} />;

  const openCourse = (id: string) => {
    setCourse(id);
    setTab('courses');
  };
  const choose = (next: TabId) => {
    setCourse(null);
    setAllCredentials(false);
    setAllCourses(false);
    setLearning(false);
    setTab(next);
  };

  return (
    <div className="grid gap-6 pb-32">
      {tab === 'home' && (
        <>
          <WorkerHomeCourses onOpen={openCourse} onShowAll={() => { choose('courses'); setAllCourses(true); }} />
          {data.statuses
            .filter((status) => CREDENTIALS_ENABLED && status.reasons.length > 0)
            .map((status) => (
              <section key={status.engagementId} className="grid gap-3">
                <SectionHeading icon={ListTodo} count={status.reasons.length}>
                  {t('worker.home.toDo')}
                </SectionHeading>
                {data.statuses.length > 1 && (
                  <p className="text-muted-foreground text-lg">{`${status.position.name} · ${status.site.name}`}</p>
                )}
                <ul className="grid gap-3">
                  {status.reasons.map((reason) => (
                    <li key={`${reason.credentialType.id}-${reason.kind}`}>
                      <ItemCard icon={REASON_ICON[reason.kind]} tone={REASON_TONE[reason.kind]} title={reasonText(reason)}>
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
              </section>
            ))}
        </>
      )}
      {tab === 'profile' && allCredentials && (
        <>
          <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={() => setAllCredentials(false)}>
            <ArrowLeft className="size-4" aria-hidden /> {t('worker.home.backToProfile')}
          </Button>
          <CredentialList credentials={data.credentials} />
        </>
      )}
      {tab === 'profile' && learning && <WorkerLearning onBack={() => setLearning(false)} />}
      {tab === 'profile' && !allCredentials && !learning && (
        <>
          <div className="flex items-center gap-3">
            <PersonAvatar name={data.person.name} className="size-14 shrink-0 rounded-none text-xl font-semibold" />
            <div className="min-w-0">
              <h2 className="text-xl font-semibold break-words">{data.person.name}</h2>
              <p className="text-muted-foreground text-lg">{t('worker.home.id', { workerId: data.person.workerId })}</p>
            </div>
          </div>
          {CREDENTIALS_ENABLED && <StatusBanner state={data.state} />}
          {CREDENTIALS_ENABLED && (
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
          {data.statuses.length > 0 && (
            <ul className="grid gap-3">
              {data.statuses.map((status) => (
                <li key={status.engagementId}>
                  <ItemCard icon={Pickaxe} title={status.position.name} meta={`${status.site.name} · ${status.organisation.name}`} />
                </li>
              ))}
            </ul>
          )}
          {CREDENTIALS_ENABLED && <CredentialSummary credentials={data.credentials} onShowAll={() => setAllCredentials(true)} />}
          {COMPETENCIES_ENABLED && <ItemCard icon={ClipboardList} title={t('worker.home.learning')} meta={t('worker.home.learningHint')} onClick={() => setLearning(true)} />}
          <Button variant="outline" size="lg" className="h-14 text-lg" onClick={() => void workerLogout()}>
            {t('worker.logout')}
          </Button>
        </>
      )}
      {tab === 'sops' && <WorkerSopList />}
      {tab === 'courses' &&
        (course ? <WorkerCoursePlayer enrolmentId={course} onBack={() => setCourse(null)} /> : <WorkerCourseList onOpen={setCourse} all={allCourses} onAllChange={setAllCourses} />)}
      <BottomNav tab={tab} onChoose={choose} />
    </div>
  );
}

type HomeCredentials = NonNullable<ReturnType<typeof useWorkerHome>['data']>['credentials'];

/** The newest Credential of each renewal chain, with how it is shown. */
function currentCredentials(credentials: HomeCredentials) {
  return credentialChains(credentials).flatMap(([latest]) => {
    if (!latest) return [];
    const badge = credentialBadge(latest.status, latest.expiryDate, latest.awaiting);
    const tone: Tone = badge.variant === 'destructive' ? 'bad' : badge.variant === 'default' ? 'ok' : 'info';
    return [{ latest, badge, tone }];
  });
}

/** On the profile: how many Credentials in which state, and the way to the full list. */
function CredentialSummary({ credentials, onShowAll }: { credentials: HomeCredentials; onShowAll: () => void }) {
  const { t } = useTranslation();
  const items = currentCredentials(credentials);
  const states = new Map<string, { tone: Tone; count: number }>();
  for (const { badge, tone } of items) states.set(badge.label, { tone, count: (states.get(badge.label)?.count ?? 0) + 1 });
  const sorted = [...states].sort(([, a], [, b]) => Number(b.tone === 'bad') - Number(a.tone === 'bad'));
  return (
    <section className="grid gap-3">
      <SectionHeading icon={IdCard}>{t('worker.home.myCredentials')}</SectionHeading>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-lg">{t('worker.home.noCredentials')}</p>
      ) : (
        <div className="bg-card grid gap-4 border px-3 py-3">
          <p className="text-2xl font-semibold">{t('worker.home.credentialCount', { count: items.length })}</p>
          <ul className="flex flex-wrap gap-2">
            {sorted.map(([label, { tone, count }]) => (
              <li key={label}>
                <Chip icon={tone === 'bad' ? OctagonX : tone === 'ok' ? CircleCheck : Clock} tone={tone}>
                  {count} {label}
                </Chip>
              </li>
            ))}
          </ul>
          <Button size="lg" variant="outline" className="h-14 text-lg" onClick={onShowAll}>
            {t('worker.home.allCredentials')}
          </Button>
        </div>
      )}
    </section>
  );
}

function CredentialList({ credentials }: { credentials: HomeCredentials }) {
  const { t } = useTranslation();
  const items = currentCredentials(credentials);
  return (
    <section className="grid gap-3">
      <SectionHeading icon={IdCard} count={items.length}>
        {t('worker.home.myCredentials')}
      </SectionHeading>
      <ul className="grid gap-3">
        {items.map(({ latest, badge, tone }) => (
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
        ))}
      </ul>
    </section>
  );
}

const REASON_TONE: Record<ReasonKind, Tone> = { MISSING: 'bad', EXPIRED: 'bad', SUSPENDED: 'bad', EXPIRING: 'warn', PENDING: 'info', DISPENSED: 'info' };
const REASON_ICON: Record<ReasonKind, LucideIcon> = { MISSING: OctagonX, EXPIRED: OctagonX, SUSPENDED: ShieldAlert, EXPIRING: TriangleAlert, PENDING: Clock, DISPENSED: Clock };

type TabId = 'home' | 'courses' | 'sops' | 'profile';

const TABS: { id: TabId; icon: LucideIcon }[] = [
  { id: 'home', icon: Gauge },
  { id: 'courses', icon: HardHat },
  { id: 'sops', icon: ClipboardCheck },
  { id: 'profile', icon: UserRound },
];

/** Fixed to the bottom of the phone, where a thumb reaches. */
function BottomNav({ tab, onChoose }: { tab: TabId; onChoose: (id: TabId) => void }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('worker.menu')} className="bg-background border-border fixed inset-x-0 bottom-0 z-40 border-t pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ id, icon: Icon }) => (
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
