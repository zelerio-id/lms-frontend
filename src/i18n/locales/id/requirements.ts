/** Competency matrix words and the gap report. */
export const requirements = {
  states: { UPCOMING: 'Akan wajib', IN_FORCE: 'Berlaku', INACTIVE: 'Nonaktif' },
  gapReasons: { MISSING: 'Belum punya', PENDING: 'Menunggu persetujuan', SUSPENDED: 'Ditangguhkan', EXPIRED: 'Kedaluwarsa' },
  gapGroups: { person: 'Pekerja', position: 'Posisi', organisation: 'Kontraktor', site: 'Site' },
  narrowing: { area: 'Area {{name}}', allAreas: 'Semua area', unitClass: 'kelas unit {{name}}', allUnitClasses: 'semua kelas unit' },
  gap: {
    description: 'Kredensial wajib yang belum dipegang pekerja yang sedang ditempatkan. Aturan yang belum berlaku ("akan wajib") tidak dihitung sebagai gap.',
    groupBy: 'Kelompokkan menurut',
    none: 'Tidak ada gap kredensial.',
    headline_other: '<red>{{gaps}}</red> kredensial wajib belum terpenuhi, pada {{count}} pekerja.',
    notEvaluated_other: '{{count}} aturan dipersempit ke area atau kelas unit dan belum bisa dievaluasi.',
    columns: { gap: 'Gap', personsWithGaps: 'Pekerja ber-gap', placements: 'Penempatan', upcoming: 'Akan wajib', contractor: 'Kontraktor', positionSite: 'Posisi dan site', notes: 'Keterangan' },
    noPlacements: 'Belum ada penempatan aktif.',
    details: 'Rincian',
    noGaps: 'Tidak ada gap.',
    upcomingOn: 'Akan wajib {{date}}',
  },
};
