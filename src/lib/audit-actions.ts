import { formatBytes } from './attachments';
import { roleLabel } from './access';
import { COMPLIANCE_STATE_LABELS, type ComplianceState } from './compliance';
import { categoryLabel, durationText } from './credential-types';
import { intlLocale } from '@/i18n';

/** Labels for the backend's audit actions (`src/audit/audit-actions.ts` there). */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  'tenant.created': 'Tenant dibuat',
  'role.granted': 'Akses diberikan',
  'role.revoked': 'Akses dicabut',
  'invitation.sent': 'Undangan dikirim',
  'invitation.accepted': 'Undangan diterima',
  'invitation.cancelled': 'Undangan dibatalkan',
  'invitation.resent': 'Undangan dikirim ulang',
  'user.password_reset': 'Kata sandi diatur ulang',
  'organisation.created': 'Organisasi ditambahkan',
  'organisation.updated': 'Organisasi diubah',
  'person.created': 'Pekerja didaftarkan',
  'person.updated': 'Data pekerja diubah',
  'engagement.created': 'Penempatan ditambahkan',
  'engagement.updated': 'Penempatan diubah',
  'engagement.ended': 'Penempatan diakhiri',
  'import.persons': 'Impor pekerja',
  'import.credentials': 'Impor kredensial',
  'import.matrix': 'Impor matriks kompetensi',
  'export.workbook': 'Ekspor bukti audit (Excel)',
  'export.person_pdf': 'Ekspor riwayat kompetensi (PDF)',
  'credential.created': 'Kredensial ditambahkan',
  'credential.verified': 'Kredensial diverifikasi',
  'credential.rejected': 'Kredensial ditolak',
  'credential.endorsed': 'Kredensial disahkan',
  'credential.suspended': 'Kredensial ditangguhkan',
  'credential.reinstated': 'Kredensial diaktifkan kembali',
  'credential.revoked': 'Kredensial dicabut',
  'credential.superseded': 'Kredensial digantikan perpanjangan',
  'worker.pin_issued': 'PIN pekerja diterbitkan',
  'worker.pin_reset': 'PIN pekerja diatur ulang',
  'worker.pin_changed': 'Pekerja mengganti PIN',
  'worker.signed_in': 'Pekerja masuk',
  'worker.locked': 'Login pekerja dikunci',
  'kiosk.registered': 'Kiosk didaftarkan',
  'kiosk.updated': 'Kiosk diubah',
  'kiosk.key_reset': 'Kunci kiosk diganti',
  'kiosk.session_started': 'Pekerja masuk lewat kiosk',
  'worker.unlocked': 'Kunci login pekerja dibuka',
  'course.created': 'Kursus dibuat',
  'course.updated': 'Kursus diubah',
  'course.version_started': 'Versi kursus berikutnya dimulai',
  'course.published': 'Kursus diterbitkan',
  'enrolment.created': 'Pekerja ditugaskan ke kursus',
  'enrolment.completed': 'Pekerja menyelesaikan kursus',
  'quiz.attempt_submitted': 'Pekerja mengirim jawaban kuis',
  'quiz.passed': 'Pekerja lulus kuis',
  'quiz.failed': 'Pekerja tidak lulus kuis',
  'class.created': 'Kelas dijadwalkan',
'class.cancelled': 'Kelas dibatalkan',
'class.enrolled': 'Peserta didaftarkan ke kelas',
'class.attended': 'Kehadiran kelas dicatat',
'class.decided': 'Hasil kelas dicatat',
'assessment.template_set': 'Daftar periksa asesmen disimpan',
'assessment.assessor_authorised': 'Wewenang asesor diberikan',
'assessment.assessor_deauthorised': 'Wewenang asesor dicabut',
'assessment.signed': 'Asesmen praktik ditandatangani',
'sop.created': 'SOP dibuat',
  'sop.version_published': 'Versi SOP baru diterbitkan',
  'sop.updated': 'SOP diubah',
  'sop.acknowledged': 'Pekerja mengakui SOP',
  'visitor.created': 'Kunjungan tamu didaftarkan',
  'visitor.briefed': 'Tamu selesai membaca briefing',
  'visitor.cancelled': 'Kunjungan tamu dibatalkan',
  'visitor.purged': 'Data tamu lama dihapus',
  'card.issued': 'Kartu QR diterbitkan',
  'card.replaced': 'Kartu QR diganti',
  'card.revoked': 'Kartu QR dicabut',
  'dispensation.requested': 'Dispensasi diajukan',
  'dispensation.approved': 'Dispensasi disetujui',
  'dispensation.rejected': 'Dispensasi ditolak',
  'dispensation.withdrawn': 'Dispensasi dicabut',
  'dispensation.expired': 'Dispensasi berakhir',
  'dispensation.settings_updated': 'Batas dispensasi diubah',
  'privacy.notice_accepted': 'Pemberitahuan privasi disetujui',
  'retention.settings_updated': 'Masa retensi diubah',
  'compliance.status_changed': 'Status kepatuhan berubah',
  'compliance.recompute_requested': 'Hitung ulang status kepatuhan diminta',
  'requirement.created': 'Aturan matriks ditambah',
  'requirement.updated': 'Aturan matriks diubah',
  'credential_type.created': 'Jenis kredensial ditambahkan',
  'credential_type.updated': 'Jenis kredensial diubah',
  'validity_policy.created': 'Aturan masa berlaku ditambahkan',
  'attachment.uploaded': 'Lampiran diunggah',
  'attachment.downloaded': 'Lampiran dibuka',
  'attachment.photos_viewed': 'Foto pekerja dibuka di daftar',
  'site.created': 'Site ditambahkan',
  'site.updated': 'Site diubah',
  'area.created': 'Area ditambahkan',
  'area.updated': 'Area diubah',
  'position.created': 'Posisi ditambahkan',
  'position.updated': 'Posisi diubah',
  'unit_class.created': 'Kelas unit ditambahkan',
  'unit_class.updated': 'Kelas unit diubah',
};

/** An unknown action (from a newer backend) shows as its raw code. */
export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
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

/** "2026-01-01 – 2026-03-31", or "mulai 2026-01-01" when open-ended. */
function periodText(period: EngagementSnapshot): string {
  if (!period.startDate) return '';
  return period.endDate ? `${period.startDate} – ${period.endDate}` : `mulai ${period.startDate}`;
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
    return after.count !== undefined ? `${after.count} foto` : '';
  }
  if (event.action.startsWith('card.')) {
    const after = (event.after ?? {}) as { person?: string; reason?: string };
    return [after.person, after.reason].filter(Boolean).join(' · ');
  }
  if (event.action === 'privacy.notice_accepted') {
    const after = (event.after ?? {}) as { version?: number };
    return after.version ? `Versi ${after.version}` : '';
  }
  if (event.action === 'retention.settings_updated') {
    const after = (event.after ?? {}) as { years?: number };
    return after.years ? `${after.years} tahun` : '';
  }
  if (event.action === 'dispensation.settings_updated') {
    const after = (event.after ?? {}) as { maxDays?: number };
    return after.maxDays ? `Paling lama ${after.maxDays} hari` : '';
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
    const label = (state?: ComplianceState | null) => (state ? COMPLIANCE_STATE_LABELS[state] : 'tanpa status');
    return [after.person, `${label(before.state)} → ${label(after.state)}`].filter(Boolean).join(' · ');
  }
  if (event.action.startsWith('requirement.')) {
    const after = (event.after ?? {}) as { position?: string; site?: string; credentialType?: string; effectiveDate?: string; active?: boolean };
    return [after.position, after.site, after.credentialType, after.effectiveDate, after.active === false && 'nonaktif'].filter(Boolean).join(' · ');
  }
  if (event.action === 'person.created') {
    const after = (event.after ?? {}) as { workerId?: string; name?: string; organisation?: string };
    return [after.workerId, after.name, after.organisation].filter(Boolean).join(' · ');
  }
  if (event.action === 'person.updated') {
    const before = (event.before ?? {}) as Record<string, unknown>;
    const after = (event.after ?? {}) as Record<string, unknown>;
    const fields: Record<string, string> = { name: 'Nama', badgeNumber: 'Nomor badge', nik: 'NIK', photoId: 'Foto' };
    return Object.keys(after)
      .map((key) => {
        const label = fields[key] ?? key;
        // The NIK and the photo's id are not worth printing.
        if (key === 'name' || key === 'badgeNumber') return `${label}: ${before[key] ?? '–'} → ${after[key] ?? '–'}`;
        return `${label} ${after[key] === null ? 'dihapus' : before[key] === null ? 'ditambahkan' : 'diganti'}`;
      })
      .join(' · ');
  }
  if (event.action === 'engagement.created') {
    const after = (event.after ?? {}) as EngagementSnapshot;
    return [after.person, after.organisation, after.site, after.position, periodText(after)].filter(Boolean).join(' · ');
  }
  if (event.action === 'export.workbook') {
    const after = (event.after ?? {}) as { counts?: Record<string, number>; workers?: number };
    return `${after.workers ?? 0} pekerja · ${Object.entries(after.counts ?? {}).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ')}`;
  }
  if (event.action === 'export.person_pdf') {
    const after = (event.after ?? {}) as { workerId?: string };
    return after.workerId ?? '';
  }
  if (event.action === 'import.matrix') {
    const after = (event.after ?? {}) as { file?: string; add?: number; change?: number; remove?: number; error?: number };
    return `${after.file ?? 'berkas'} · ${after.add ?? 0} baru, ${after.change ?? 0} diubah, ${after.remove ?? 0} dinonaktifkan, ${after.error ?? 0} gagal`;
  }
  if (event.action === 'import.persons' || event.action === 'import.credentials') {
    const after = (event.after ?? {}) as { file?: string; rows?: number; create?: number; update?: number; unchanged?: number; error?: number };
    return `${after.file ?? 'berkas'} · ${after.rows ?? 0} baris: ${after.create ?? 0} baru, ${after.update ?? 0} diperbarui, ${after.unchanged ?? 0} tetap, ${after.error ?? 0} gagal`;
  }
  if (event.action === 'engagement.ended') {
    const after = (event.after ?? {}) as EngagementSnapshot & { revokedCredentials?: number; cardRevoked?: boolean };
    return [
      after.person,
      `${after.revokedCredentials ?? 0} kredensial dicabut`,
      after.cardRevoked ? 'kartu QR dinonaktifkan' : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'engagement.updated') {
    const before = (event.before ?? {}) as EngagementSnapshot;
    const after = (event.after ?? {}) as EngagementSnapshot;
    const parts: string[] = [];
    if (after.position !== undefined) parts.push(`Posisi ${before.position ?? '?'} → ${after.position}`);
    if (after.startDate !== undefined) parts.push(`Mulai ${before.startDate ?? '?'} → ${after.startDate}`);
    if ('endDate' in after) parts.push(`Selesai ${before.endDate ?? 'terbuka'} → ${after.endDate ?? 'terbuka'}`);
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
          ? `kedaluwarsa ${after.expiryDate}`
          : 'tanpa kedaluwarsa'
        : false,
      after.reason && `alasan: ${after.reason}`,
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
    const yesNo = (value: unknown) => (value ? 'ya' : 'tidak');
    const flags: Record<string, string> = {
      needsVerification: 'Butuh verifikasi',
      needsEndorsement: 'Butuh pengesahan',
      employerBound: 'Terikat pemberi kerja',
    };
    const parts: string[] = [];
    if (after['name'] !== undefined) parts.push(`${before['name'] ?? '?'} → ${after['name']}`);
    if (after['category'] !== undefined) {
      parts.push(`Kategori ${categoryLabel(String(before['category']))} → ${categoryLabel(String(after['category']))}`);
    }
    if (after['issuer'] !== undefined) parts.push(`Penerbit ${before['issuer'] ?? '–'} → ${after['issuer'] ?? '–'}`);
    for (const [key, label] of Object.entries(flags)) {
      if (after[key] !== undefined) parts.push(`${label}: ${yesNo(before[key])} → ${yesNo(after[key])}`);
    }
    if (after['active'] !== undefined) parts.push(after['active'] ? 'Diaktifkan lagi' : 'Dinonaktifkan');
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
      after.version !== undefined && `versi ${after.version}`,
      after.durationMonths !== undefined && durationText(after.durationMonths),
      after.effectiveDate && `berlaku ${after.effectiveDate}`,
    ]
      .filter(Boolean)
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
      parts.push(`Zona waktu ${label(before.timeZone)} → ${label(after.timeZone)}`);
    }
    if (after.active !== undefined) parts.push(after.active ? 'Diaktifkan lagi' : 'Dinonaktifkan');
    return parts.join(' · ');
  }
  return '';
}
