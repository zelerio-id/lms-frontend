import { formatBytes } from './attachments';
import { roleLabel } from './access';
import { COMPLIANCE_STATE_LABELS, type ComplianceState } from './compliance';
import { categoryLabel, durationText } from './credential-types';
import { intlLocale, t } from '@/i18n';

/**
 * Label of one of the backend's audit actions (`src/audit/audit-actions.ts` there), from the `audit`
 * messages. An unknown action (from a newer backend) shows as its raw code.
 */
export function auditActionLabel(action: string): string {
  return t(`audit.actions.${action}`, { defaultValue: action });
}

interface RoleSnapshot {
  role?: string;
  email?: string;
  user?: { email?: string };
  organisation?: { name?: string } | null;
  accessFrom?: string | null;
  accessUntil?: string | null;
}

const periodFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' });

/** "12 Des 2026 – 12 Jan 2027" for an auditor's access period, else nothing. */
export function accessPeriodText(period: { accessFrom?: string | null; accessUntil?: string | null }): string {
  if (!period.accessFrom || !period.accessUntil) return '';
  return `${periodFormat.format(new Date(period.accessFrom))} – ${periodFormat.format(new Date(period.accessUntil))}`;
}

interface NamedSnapshot {
  name?: string;
  active?: boolean;
  timeZone?: string;
}

interface EngagementSnapshot {
  person?: string;
  organisation?: string;
  site?: string;
  position?: string;
  startDate?: string;
  endDate?: string | null;
}

/** "2026-01-01 – 2026-03-31", or "from 2026-01-01" when open-ended. */
function periodText(period: EngagementSnapshot): string {
  if (!period.startDate) return '';
  return period.endDate ? `${period.startDate} – ${period.endDate}` : t('audit.detail.period.since', { date: period.startDate });
}

const TIME_ZONE_LABELS: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

/**
 * One line on what changed, from the event's recorded values, e.g.
 * "Admin tenant · siti@example.com". Empty when there is nothing to add.
 */
export function auditEventDetail(event: { action: string; before: unknown; after: unknown }): string {
  if (event.action === 'role.granted' || event.action === 'role.revoked') {
    const snapshot = (event.action === 'role.granted' ? event.after : event.before) as RoleSnapshot | null;
    return [
      snapshot?.role && roleLabel(snapshot.role),
      snapshot?.organisation?.name,
      snapshot?.user?.email,
      snapshot && accessPeriodText(snapshot),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action.startsWith('invitation.')) {
    const snapshot = (event.action === 'invitation.cancelled' ? event.before : event.after) as RoleSnapshot | null;
    return [
      snapshot?.role && roleLabel(snapshot.role),
      snapshot?.organisation?.name,
      snapshot?.email,
      snapshot && accessPeriodText(snapshot),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'attachment.uploaded' || event.action === 'attachment.downloaded') {
    const after = (event.after ?? {}) as { name?: string; sizeBytes?: number };
    return [after.name, after.sizeBytes !== undefined && formatBytes(after.sizeBytes)].filter(Boolean).join(' · ');
  }
  if (event.action === 'attachment.photos_viewed') {
    const after = (event.after ?? {}) as { count?: number };
    return after.count !== undefined ? t('audit.detail.photos', { count: after.count }) : '';
  }
  if (event.action.startsWith('card.')) {
    const after = (event.after ?? {}) as { person?: string; reason?: string };
    return [after.person, after.reason].filter(Boolean).join(' · ');
  }
  if (event.action === 'privacy.notice_accepted') {
    const after = (event.after ?? {}) as { version?: number };
    return after.version ? t('audit.detail.version', { version: after.version }) : '';
  }
  if (event.action === 'retention.settings_updated') {
    const after = (event.after ?? {}) as { years?: number };
    return after.years ? t('audit.detail.years', { count: after.years }) : '';
  }
  if (event.action === 'dispensation.settings_updated') {
    const after = (event.after ?? {}) as { maxDays?: number };
    return after.maxDays ? t('audit.detail.maxDays', { count: after.maxDays }) : '';
  }
  if (event.action.startsWith('dispensation.')) {
    const after = (event.after ?? {}) as { person?: string; credentialType?: string; startDate?: string; endDate?: string; reason?: string };
    return [after.person, after.credentialType, after.startDate && after.endDate ? `${after.startDate} – ${after.endDate}` : null, after.reason]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'compliance.status_changed') {
    const before = (event.before ?? {}) as { state?: ComplianceState | null };
    const after = (event.after ?? {}) as { person?: string | null; state?: ComplianceState | null };
    const label = (state?: ComplianceState | null) => (state ? COMPLIANCE_STATE_LABELS[state] : t('audit.detail.noStatus'));
    return [after.person, `${label(before.state)} → ${label(after.state)}`].filter(Boolean).join(' · ');
  }
  if (event.action.startsWith('requirement.')) {
    const after = (event.after ?? {}) as { position?: string; site?: string; credentialType?: string; effectiveDate?: string; active?: boolean };
    return [after.position, after.site, after.credentialType, after.effectiveDate, after.active === false && t('audit.detail.inactive')].filter(Boolean).join(' · ');
  }
  if (event.action === 'person.created') {
    const after = (event.after ?? {}) as { workerId?: string; name?: string; organisation?: string };
    return [after.workerId, after.name, after.organisation].filter(Boolean).join(' · ');
  }
  if (event.action === 'person.updated') {
    const before = (event.before ?? {}) as Record<string, unknown>;
    const after = (event.after ?? {}) as Record<string, unknown>;
    const fields: Record<string, string> = { name: t('audit.detail.personFields.name'), badgeNumber: t('audit.detail.personFields.badgeNumber'), grade: t('audit.detail.personFields.grade'), nik: t('audit.detail.personFields.nik'), photoId: t('audit.detail.personFields.photoId') };
    return Object.keys(after)
      .map((key) => {
        const label = fields[key] ?? key;
        // The NIK and the photo's id are not worth printing.
        if (key === 'name' || key === 'badgeNumber' || key === 'grade') return `${label}: ${before[key] ?? '–'} → ${after[key] ?? '–'}`;
        return t(after[key] === null ? 'audit.detail.fieldRemoved' : before[key] === null ? 'audit.detail.fieldAdded' : 'audit.detail.fieldReplaced', { field: label });
      })
      .join(' · ');
  }
  if (event.action === 'engagement.created') {
    const after = (event.after ?? {}) as EngagementSnapshot;
    return [after.person, after.organisation, after.site, after.position, periodText(after)].filter(Boolean).join(' · ');
  }
  if (event.action === 'export.workbook') {
    const after = (event.after ?? {}) as { counts?: Record<string, number>; workers?: number };
    return `${t('audit.detail.workers', { count: after.workers ?? 0 })} · ${Object.entries(after.counts ?? {}).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ')}`;
  }
  if (event.action === 'export.person_pdf') {
    const after = (event.after ?? {}) as { workerId?: string };
    return after.workerId ?? '';
  }
  if (event.action === 'import.matrix') {
    const after = (event.after ?? {}) as { file?: string; add?: number; change?: number; remove?: number; error?: number };
    return t('audit.detail.importMatrix', { file: after.file ?? t('audit.detail.file'), add: after.add ?? 0, change: after.change ?? 0, remove: after.remove ?? 0, error: after.error ?? 0 });
  }
  if (event.action === 'import.persons' || event.action === 'import.credentials' || event.action === 'import.competencies' || event.action === 'import.course_competencies' || event.action === 'import.training_history') {
    const after = (event.after ?? {}) as { file?: string; rows?: number; create?: number; update?: number; unchanged?: number; error?: number };
    return t('audit.detail.importRows', { file: after.file ?? t('audit.detail.file'), rows: after.rows ?? 0, create: after.create ?? 0, update: after.update ?? 0, unchanged: after.unchanged ?? 0, error: after.error ?? 0 });
  }
  if (event.action === 'engagement.ended') {
    const after = (event.after ?? {}) as EngagementSnapshot & { revokedCredentials?: number; cardRevoked?: boolean };
    return [
      after.person,
      t('audit.detail.revokedCredentials', { count: after.revokedCredentials ?? 0 }),
      after.cardRevoked ? t('audit.detail.cardRevoked') : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'engagement.updated') {
    const before = (event.before ?? {}) as EngagementSnapshot;
    const after = (event.after ?? {}) as EngagementSnapshot;
    const parts: string[] = [];
    if (after.position !== undefined) parts.push(t('audit.detail.position', { from: before.position ?? '?', to: after.position }));
    if (after.startDate !== undefined) parts.push(t('audit.detail.start', { from: before.startDate ?? '?', to: after.startDate }));
    if ('endDate' in after) parts.push(t('audit.detail.end', { from: before.endDate ?? t('audit.detail.open'), to: after.endDate ?? t('audit.detail.open') }));
    return [after.person, ...parts].filter(Boolean).join(' · ');
  }
  if (
    event.action === 'credential.created' ||
    event.action === 'credential.verified' ||
    event.action === 'credential.rejected' ||
    event.action === 'credential.endorsed' ||
    event.action === 'credential.suspended' ||
    event.action === 'credential.reinstated' ||
    event.action === 'credential.revoked' ||
    event.action === 'credential.superseded'
  ) {
    const after = (event.after ?? {}) as {
      person?: string;
      credentialType?: string;
      reason?: string;
      expiryDate?: string | null;
      status?: string;
    };
    return [
      after.person,
      after.credentialType,
      event.action === 'credential.created' && after.expiryDate !== undefined
        ? after.expiryDate
          ? t('audit.detail.expires', { date: after.expiryDate })
          : t('audit.detail.noExpiry')
        : false,
      after.reason && t('audit.detail.reason', { reason: after.reason }),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'credential_type.created') {
    const after = (event.after ?? {}) as { name?: string; category?: string };
    return [after.name, after.category && categoryLabel(after.category)].filter(Boolean).join(' · ');
  }
  if (event.action === 'credential_type.updated') {
    const before = (event.before ?? {}) as Record<string, unknown>;
    const after = (event.after ?? {}) as Record<string, unknown>;
    const yesNo = (value: unknown) => (value ? t('audit.detail.yes') : t('audit.detail.no'));
    const flags: Record<string, string> = {
      needsVerification: t('audit.detail.flags.needsVerification'),
      needsEndorsement: t('audit.detail.flags.needsEndorsement'),
      employerBound: t('audit.detail.flags.employerBound'),
    };
    const parts: string[] = [];
    if (after['name'] !== undefined) parts.push(`${before['name'] ?? '?'} → ${after['name']}`);
    if (after['category'] !== undefined) {
      parts.push(t('audit.detail.category', { from: categoryLabel(String(before['category'])), to: categoryLabel(String(after['category'])) }));
    }
    if (after['issuer'] !== undefined) parts.push(t('audit.detail.issuer', { from: before['issuer'] ?? '–', to: after['issuer'] ?? '–' }));
    for (const [key, label] of Object.entries(flags)) {
      if (after[key] !== undefined) parts.push(t('audit.detail.flagChange', { flag: label, from: yesNo(before[key]), to: yesNo(after[key]) }));
    }
    if (after['active'] !== undefined) parts.push(after['active'] ? t('audit.detail.reactivated') : t('audit.detail.deactivated'));
    return parts.join(' · ');
  }
  if (event.action === 'validity_policy.created') {
    const after = (event.after ?? {}) as {
      credentialType?: string;
      version?: number;
      durationMonths?: number | null;
      effectiveDate?: string;
    };
    return [
      after.credentialType,
      after.version !== undefined && t('audit.detail.policyVersion', { version: after.version }),
      after.durationMonths !== undefined && durationText(after.durationMonths),
      after.effectiveDate && t('audit.detail.effective', { date: after.effectiveDate }),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'competency.created') {
    const after = (event.after ?? {}) as { code?: string; name?: string };
    return [after.code, after.name].filter(Boolean).join(' · ');
  }
  if (event.action === 'competency.updated') {
    const before = (event.before ?? {}) as Record<string, unknown>;
    const after = (event.after ?? {}) as Record<string, unknown>;
    return Object.entries(after)
      .map(([field, value]) => {
        if (field === 'active') return t(value ? 'audit.detail.reactivated' : 'audit.detail.deactivated');
        return `${before[field] ?? '–'} → ${value ?? '–'}`;
      })
      .join(' · ');
  }
  // Organisations, Sites, Areas, Positions and Unit classes: a name, and what changed.
  if (/^(organisation|site|area|position|unit_class)\.created$/.test(event.action)) {
    const after = (event.after ?? {}) as NamedSnapshot;
    const zone = after.timeZone && (TIME_ZONE_LABELS[after.timeZone] ?? after.timeZone);
    return [after.name, zone].filter(Boolean).join(' · ');
  }
  if (/^(organisation|site|area|position|unit_class)\.updated$/.test(event.action)) {
    const before = (event.before ?? {}) as NamedSnapshot;
    const after = (event.after ?? {}) as NamedSnapshot;
    const parts: string[] = [];
    if (after.name !== undefined) parts.push(`${before.name ?? '?'} → ${after.name}`);
    if (after.timeZone !== undefined) {
      const label = (zone?: string) => (zone && (TIME_ZONE_LABELS[zone] ?? zone)) || '?';
      parts.push(t('audit.detail.timeZone', { from: label(before.timeZone), to: label(after.timeZone) }));
    }
    if (after.active !== undefined) parts.push(after.active ? t('audit.detail.reactivated') : t('audit.detail.deactivated'));
    return parts.join(' · ');
  }
  return '';
}
