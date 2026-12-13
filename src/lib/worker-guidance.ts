import type { ComplianceState, ReasonKind } from './compliance';

/** What a worker should do about one reason on their page. Kept plain: no jargon, one next step. */
export function nextStep(kind: ReasonKind): string {
  switch (kind) {
    case 'MISSING':
      return 'Belum tercatat. Bawa dokumennya ke admin kontraktormu untuk didaftarkan.';
    case 'PENDING':
      return 'Sedang diperiksa. Kamu tidak perlu berbuat apa-apa.';
    case 'SUSPENDED':
      return 'Ditangguhkan sementara. Tanyakan alasannya ke admin kontraktormu.';
    case 'EXPIRED':
      return 'Sudah kedaluwarsa. Minta admin kontraktormu mendaftarkan perpanjangannya.';
    case 'EXPIRING':
      return 'Segera berakhir. Siapkan perpanjangannya dan serahkan ke admin kontraktormu.';
    case 'DISPENSED':
      return 'Kamu mendapat dispensasi sementara. Pastikan perpanjangannya selesai sebelum berakhir.';
  }
}

/** The one-line answer to "may I work today?" for the banner on a worker's page. */
export function bannerText(state: ComplianceState | null): { title: string; detail: string } {
  switch (state) {
    case 'COMPLIANT':
      return { title: 'Kamu boleh bekerja', detail: 'Semua kredensial yang diwajibkan berlaku.' };
    case 'EXPIRING':
      return { title: 'Kamu boleh bekerja', detail: 'Ada kredensial yang segera berakhir. Urus perpanjangannya.' };
    case 'DISPENSED':
      return { title: 'Boleh bekerja dengan dispensasi', detail: 'Ada kredensial yang belum lengkap, tetapi kamu mendapat dispensasi.' };
    case 'NON_COMPLIANT':
      return { title: 'Belum boleh bekerja', detail: 'Ada kredensial yang belum lengkap. Lihat daftar di bawah.' };
    case null:
      return { title: 'Belum ada penempatan', detail: 'Kamu belum ditempatkan di site mana pun. Hubungi admin kontraktormu.' };
  }
}
