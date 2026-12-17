import { ASSESSMENTS_ENABLED, CREDENTIALS_ENABLED, CLASSES_ENABLED, COMPETENCIES_ENABLED, KIOSKS_ENABLED, RETENTION_ENABLED, VISITORS_ENABLED } from '@/lib/features';
import type { LinkProps } from '@tanstack/react-router';
import {
  Archive,
  MonitorSmartphone,
  Award,
  BadgeCheck,
  BellRing,
  Briefcase,
  Building2,
  FileSpreadsheet,
  Gauge,
  GraduationCap,
  Wrench,
  MapPin,
  Network,
  ShieldAlert,
  ShieldCheck,
  Stamp,
  ClipboardCheck,
  School,
  ScrollText,
  Table2,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ElementType } from 'react';
import { canExportEvidence, canViewOrganisations, canViewPersons, canViewTenant, hasRole, hasRoleIn, isPlatformAdmin, tenantsWhere } from '@/lib/access';
import { t } from '@/i18n';
import type { User } from '@/lib/session';
import { sidebarData } from './data/sidebar-data';
import type { NavGroup, NavItem } from './types';

type NavLinkUrl = LinkProps['to'];

export interface NavTarget {
  /** Shown in the search list: "Kelas › Semua" for a link inside a collapsible. */
  label: string;
  url: LinkProps['to'];
}

/** Every page the sidebar links to, grouped as in the sidebar. */
export function navTargets(groups: NavGroup[]): { title: string; targets: NavTarget[] }[] {
  return groups.map((group) => ({
    title: group.title,
    targets: group.items.flatMap((item) =>
      item.items
        ? item.items.map((sub) => ({ label: `${item.title} › ${sub.title}`, url: sub.url }))
        : [{ label: item.title, url: item.url }],
    ),
  }));
}

const allowed = (item: { roles?: NavItem['roles'] }, user: User | undefined) =>
  !item.roles || hasRole(user, item.roles);

/** The sidebar as one user sees it: hidden entries removed, empty groups dropped. */
export function visibleGroups(groups: NavGroup[], user: User | undefined): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (!allowed(item, user)) return [];
        if (!item.items) return [item];
        const items = item.items.filter((sub) => allowed(sub, user));
        return items.length ? [{ ...item, items }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * One entry per Tenant the user works in: its overview, Organisation tree,
 * workers and master data for a tenant admin; the Organisation tree (their
 * subtree) and workers for a contractor admin; the workers for a verifier. The platform admin reaches every Tenant through the list
 * instead, so gets none.
 */
export function tenantGroup(user: User | undefined): NavGroup[] {
  if (isPlatformAdmin(user)) return [];
  const tenants = tenantsWhere(user, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER', 'AUDITOR', 'INSTRUCTOR', 'ASSESSOR']);
  if (tenants.length === 0) return [];
  // Concrete paths: the menu has no params to fill in.
  const overview = (id: string) => ({ title: t('nav.pages.overview'), url: `/tenants/${id}` as LinkProps['to'], icon: Gauge });
  const page = (title: string, path: string, icon: ElementType) => (id: string) => ({
    title,
    url: `/tenants/${id}/${path}` as LinkProps['to'],
    icon,
  });
  const actions = page(t('nav.pages.actions'), 'actions', BellRing);
  const organisations = page(t('nav.pages.organisations'), 'organisations', Network);
  const persons = page(t('nav.pages.persons'), 'persons', Users);
  const matrix = page(t('nav.pages.matrix'), 'competency-matrix', Table2);
  const compliance = page(t('nav.pages.compliance'), 'compliance', ShieldCheck);
  const dispensations = page(t('nav.pages.dispensations'), 'dispensations', ShieldAlert);
  const evidence = page(t('nav.pages.evidence'), 'evidence-export', FileSpreadsheet);
  const courses = page(t('nav.pages.courses'), 'courses', GraduationCap);
  const competencies = page(t('nav.pages.competencies'), 'competencies', Wrench);
  const visitors = page(t('nav.pages.visitors'), 'visitors', UserCheck);
  const kiosks = page(t('nav.pages.kiosks'), 'kiosks', MonitorSmartphone);
  const sops = page(t('nav.pages.sops'), 'sops', ScrollText);
  const classes = page(t('nav.pages.classes'), 'classes', School);
  const assessments = page(t('nav.pages.assessments'), 'assessments', ClipboardCheck);
  const retention = page(t('nav.pages.retention'), 'retention', Archive);
  const endorsement = page(t('nav.pages.endorsement'), 'credential-endorsement', Stamp);
  // Master data is the tenant admin's; a contractor admin only has their subtree.
  const masterData = [
    page(t('nav.pages.verification'), 'credential-verification', BadgeCheck),
    page(t('nav.pages.credentialTypes'), 'credential-types', Award),
    page(t('nav.pages.sites'), 'sites', MapPin),
    page(t('nav.pages.positions'), 'positions', Briefcase),
    page(t('nav.pages.unitClasses'), 'unit-classes', Truck),
  ];
  const credentialPaths = /\/(competency-matrix|compliance|dispensations|credential-verification|credential-endorsement|credential-types)$/;
  const shown = (link: { url: LinkProps['to'] }) => CREDENTIALS_ENABLED || !credentialPaths.test(String(link.url));
  return [
    {
      title: t('nav.groups.tenant'),
      items: tenants.map((tenant) => ({
        title: tenant.name,
        icon: Building2,
        items: [
          ...(canViewTenant(user, tenant.id)
            ? [overview(tenant.id), actions(tenant.id), organisations(tenant.id), persons(tenant.id), matrix(tenant.id), compliance(tenant.id), dispensations(tenant.id), courses(tenant.id), ...(COMPETENCIES_ENABLED ? [competencies(tenant.id)] : []), ...(VISITORS_ENABLED ? [visitors(tenant.id)] : []), ...(KIOSKS_ENABLED ? [kiosks(tenant.id)] : []), sops(tenant.id), ...(CLASSES_ENABLED ? [classes(tenant.id)] : []), ...(ASSESSMENTS_ENABLED ? [assessments(tenant.id)] : []), ...masterData.map((link) => link(tenant.id)), evidence(tenant.id), ...(RETENTION_ENABLED ? [retention(tenant.id)] : [])]
            : canViewOrganisations(user, tenant.id)
              ? [actions(tenant.id), organisations(tenant.id), persons(tenant.id), matrix(tenant.id), compliance(tenant.id), dispensations(tenant.id), courses(tenant.id)]
              : hasRoleIn(user, tenant.id, ['INSTRUCTOR']) && !canViewPersons(user, tenant.id)
                ? (CLASSES_ENABLED ? [classes(tenant.id)] : [])
                : hasRoleIn(user, tenant.id, ['ASSESSOR']) && !canViewPersons(user, tenant.id)
                ? (ASSESSMENTS_ENABLED ? [assessments(tenant.id)] : [])
                : canExportEvidence(user, tenant.id) && !canViewPersons(user, tenant.id)
                ? [evidence(tenant.id)]
                : [actions(tenant.id), persons(tenant.id), ...(canViewPersons(user, tenant.id) ? [matrix(tenant.id), compliance(tenant.id), dispensations(tenant.id)] : [])]),
          // An approver endorses; the entry sits beside the workers.
          ...(hasRoleIn(user, tenant.id, ['APPROVER']) ? [endorsement(tenant.id)] : []),
        ].filter(shown),
      })),
    },
  ];
}

/** Everything the sidebar and the command menu show this user. */
export function navGroupsFor(user: User | undefined): NavGroup[] {
  return [...visibleGroups(sidebarData.navGroups, user), ...tenantGroup(user)];
}

/** The Tenant's name when the user works in exactly one, for the sidebar title. */
export function soleTenantName(user: User | undefined): string | null {
  const items = tenantGroup(user)[0]?.items;
  return items?.length === 1 ? items[0]!.title : null;
}

/**
 * The sidebar's groups. With one Tenant its pages sit directly in the menu (the
 * name is in the title instead), so nobody opens a list to reach the only one
 * they have. Several Tenants stay as lists; the command menu always uses
 * `navGroupsFor`, which keeps the Tenant in each label.
 */
export function sidebarGroupsFor(user: User | undefined): NavGroup[] {
  const groups = navGroupsFor(user);
  if (soleTenantName(user) === null) return groups;
  const grouped = groups.flatMap((group) => {
    const only = group.items.length === 1 ? group.items[0] : undefined;
    return only?.items ? byFunction(only.items) : [group];
  });
  // The dashboard heads the first section instead of sitting alone in "Umum".
  const general = grouped.find((group) => group.title === t('nav.groups.general'));
  const main = grouped.find((group) => group.title === t('nav.groups.main'));
  if (!general || !main) return grouped;
  return grouped.filter((group) => group !== general).map((group) => (group === main ? { ...main, items: [...general.items, ...main.items] } : group));
}

/** The Tenant's pages grouped by what they are for; a group a user has no page in is dropped. */
const SECTIONS: { title: string; pages: string[] }[] = [
  { title: t('nav.groups.main'), pages: [t('nav.pages.actions')] },
  { title: t('nav.groups.workforce'), pages: [t('nav.pages.persons'), t('nav.pages.organisations')] },
  { title: t('nav.groups.compliance'), pages: [t('nav.pages.compliance'), t('nav.pages.dispensations'), t('nav.pages.matrix')] },
  { title: t('nav.groups.learning'), pages: [t('nav.pages.courses'), t('nav.pages.competencies'), t('nav.pages.classes'), t('nav.pages.assessments'), t('nav.pages.visitors'), t('nav.pages.sops')] },
  { title: t('nav.groups.credentials'), pages: [t('nav.pages.verification'), t('nav.pages.endorsement'), t('nav.pages.credentialTypes')] },
  { title: t('nav.groups.masterData'), pages: [t('nav.pages.sites'), t('nav.pages.positions'), t('nav.pages.unitClasses')] },
  { title: t('nav.groups.auditData'), pages: [t('nav.pages.overview'), t('nav.pages.evidence'), t('nav.pages.retention')] },
];

function byFunction(pages: { title: string; url: NavLinkUrl; icon?: ElementType }[]): NavGroup[] {
  const sections = SECTIONS.map((section) => ({
    title: section.title,
    items: section.pages.flatMap((title) => pages.filter((page) => page.title === title).map((page) => ({ title: page.title, url: page.url, icon: page.icon }))),
  }));
  // A page no section knows still shows, under the last one, rather than vanishing.
  const known = new Set(SECTIONS.flatMap((section) => section.pages));
  sections[sections.length - 1]!.items.push(...pages.filter((page) => !known.has(page.title)).map((page) => ({ title: page.title, url: page.url, icon: page.icon })));
  return sections.filter((section) => section.items.length > 0);
}
