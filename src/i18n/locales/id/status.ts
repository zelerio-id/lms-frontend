/** The compliance status page and the status section on a worker's page. */
export const status = {
  showAll: 'Tampilkan semua',
  system: 'Aktivitas sistem',
  description: 'Apakah tiap pekerja memenuhi matriks kompetensi di site tempatnya ditempatkan.',
  recomputeAll: 'Hitung ulang semua',
  recomputeStarted: 'Perhitungan ulang dimulai.',
  filterLabel: 'Saring status',
  all: 'Semua',
  jobs: {
    heading: 'Perhitungan ulang terbaru',
    source: { REQUIREMENT: 'Perubahan aturan matriks', FULL: 'Hitung ulang semua' },
    status: { QUEUED: 'Antre', RUNNING: 'Berjalan', DONE: 'Selesai', FAILED: 'Gagal' },
    progress: 'Kemajuan',
    of: '{{processed}} dari {{total}}',
  },
  daily: {
    heading: 'Pemeriksaan harian',
    description: 'Dijalankan saat hari lokal tiap zona waktu site dimulai, supaya kredensial yang kedaluwarsa langsung memengaruhi status.',
    summary: '{{engagements}} penempatan, {{changed}} berubah',
    running: 'Berjalan',
  },
  columns: { worker: 'Pekerja', positionSite: 'Posisi dan site', status: 'Status', reasons: 'Alasan' },
  empty: 'Belum ada status.',
  emptyAdminHint: 'Gunakan "Hitung ulang semua" jika penempatan sudah ada.',
  person: {
    heading: 'Status kepatuhan',
    empty: 'Belum ada status: pekerja ini tidak sedang ditempatkan, atau belum dihitung.',
    allMet: 'Semua kredensial wajib terpenuhi.',
    requestDispensation: 'Ajukan dispensasi',
    dispensationPending: 'Dispensasi menunggu persetujuan',
    dispensationApproved: 'Dispensasi disetujui, mulai {{date}}',
  },
};
