import { Link } from '@tanstack/react-router';
import { ArrowLeft, BadgeCheck, Briefcase, ClipboardCheck, Grid3x3, ShieldAlert, ShieldCheck, Stamp, TriangleAlert, MapPin, Network, Truck, Users } from 'lucide-react';
import { useState } from 'react';
import { useTenant, useTenantAuditEvents } from '@/api/tenants';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { TabBar } from '@/components/tab-bar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { canEndorse, invitableRoles, isPlatformAdmin } from '@/lib/access';
import { auditActionLabel, auditEventDetail } from '@/lib/audit-actions';
import { useSession } from '@/lib/use-session';
import { AccessSection } from './components/access-section';
import { InvitationsSection } from './components/invitations-section';
import { FeatureStageSection } from './components/feature-stage-section';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

/** The tenant's other pages, linked from its overview (the platform admin has no sidebar entry for them). */
const TENANT_PAGES = [
  { to: '/tenants/$tenantId/organisations', label: 'organisations', icon: Network },
  { to: '/tenants/$tenantId/persons', label: 'persons', icon: Users },
  { to: '/tenants/$tenantId/competency-matrix', label: 'matrix', icon: Grid3x3 },
  { to: '/tenants/$tenantId/gap-report', label: 'gaps', icon: TriangleAlert },
  { to: '/tenants/$tenantId/compliance', label: 'compliance', icon: ShieldCheck },
  { to: '/tenants/$tenantId/dispensations', label: 'dispensations', icon: ShieldAlert },
  { to: '/tenants/$tenantId/credential-verification', label: 'verification', icon: ClipboardCheck },
  { to: '/tenants/$tenantId/credential-endorsement', label: 'endorsement', icon: Stamp },
  { to: '/tenants/$tenantId/credential-types', label: 'credentialTypes', icon: BadgeCheck },
  { to: '/tenants/$tenantId/sites', label: 'sites', icon: MapPin },
  { to: '/tenants/$tenantId/positions', label: 'positions', icon: Briefcase },
  { to: '/tenants/$tenantId/unit-classes', label: 'unitClasses', icon: Truck },
] as const;

const dateTimeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** One Tenant: its access list and audit log. For the platform admin and the tenant's admins. */
export function TenantDetail({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const platformAdmin = isPlatformAdmin(user);
  const tenant = useTenant(tenantId);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'access' | 'invitations' | 'stage' | 'history'>('access');
  const events = useTenantAuditEvents(tenantId, page);
  const meta = events.data?.meta;
  const rows = events.data?.data ?? [];

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t(platformAdmin ? 'nav.pages.tenants' : 'nav.pages.overview')}</h1>
      </Header>
      <Main>
        {platformAdmin && (
          <Link
            to="/tenants"
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('tenants.detail.all')}
          </Link>
        )}
        <ErrorBox error={tenant.error} />
        <div className="mb-6">
          {tenant.data ? (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">{tenant.data.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground font-mono text-sm">{tenant.data.slug}</span>
                <Badge variant={tenant.data.active ? 'secondary' : 'outline'}>
                  {tenant.data.active ? t('common.status.active') : t('common.status.inactive')}
                </Badge>
              </div>
              {platformAdmin && (
              <nav className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4" aria-label={t('tenants.detail.pages')}>
                {TENANT_PAGES.filter(({ to }) => to !== '/tenants/$tenantId/credential-endorsement' || canEndorse(user, tenantId)).map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    params={{ tenantId }}
                    className="bg-card hover:bg-muted flex min-h-14 min-w-0 items-center gap-3 border-2 p-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 break-words">{t(`nav.pages.${label}`)}</span>
                  </Link>
                ))}
              </nav>
              )}
            </>
          ) : (
            tenant.isPending && <Skeleton className="h-8 w-64" />
          )}
        </div>

        <TabBar
          label={t('tenants.detail.sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'access', label: t('tenants.access.title') },
            { id: 'invitations', label: t('tenants.invitations.title') },
            { id: 'stage', label: t('tenants.stage.title') },
            { id: 'history', label: t('tenants.detail.history') },
          ]}
        />
        {tenant.data && tab === 'access' && <AccessSection tenantId={tenantId} tenantName={tenant.data.name} canManage={platformAdmin} />}
        {tenant.data && tab === 'invitations' && (
          <InvitationsSection tenantId={tenantId} tenantName={tenant.data.name} canManage={invitableRoles(user, tenantId).length > 0} />
        )}
        {tenant.data && tab === 'stage' && <FeatureStageSection tenant={tenant.data} />}
        {tab === 'history' && (
          <>
        <h3 className="mb-1 text-lg font-semibold">{t('tenants.detail.history')}</h3>
        <p className="text-muted-foreground mb-3 text-sm">
          {t('tenants.detail.historyHint')}
        </p>
        <ErrorBox error={events.error} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('tenants.detail.columns.time')}</TableHead>
                <TableHead>{t('tenants.detail.columns.activity')}</TableHead>
                <TableHead>{t('tenants.detail.columns.by')}</TableHead>
                <TableHead>{t('tenants.detail.columns.ip')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.isPending &&
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!events.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground h-24 text-center">
                    {t('tenants.detail.none')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="whitespace-nowrap">
                    {dateTimeFormat.format(new Date(event.occurredAt))}
                  </TableCell>
                  <TableCell>
                    <div>{auditActionLabel(event.action)}</div>
                    {auditEventDetail(event) && (
                      <div className="text-muted-foreground text-sm">{auditEventDetail(event)}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {event.actor ? (
                      <>
                        <div>{event.actor.name ?? event.actor.email}</div>
                        {event.actor.name && (
                          <div className="text-muted-foreground text-sm">{event.actor.email}</div>
                        )}
                      </>
                    ) : event.actorPerson ? (
                      <>
                        <div>{event.actorPerson.name}</div>
                        <div className="text-muted-foreground text-sm">{t('tenants.detail.worker', { id: event.actorPerson.workerId })}</div>
                      </>
                    ) : (
                      <span className="text-muted-foreground">{t('tenants.detail.system')}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">{event.ip ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
          </>
        )}
      </Main>
    </>
  );
}
