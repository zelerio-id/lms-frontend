/** The compliance status page and the status section on a worker's page. */
export const status = {
  showAll: 'Lihat semua pekerja',
  closeList: 'Tutup daftar',
  tile: { open: 'Lihat pekerja', close: 'Tutup', empty: 'Tidak ada pekerja' },
  scoped: 'Daftar ini memakai saringan dari dashboard. Angka di kotak status tetap untuk semua pekerja.',
  clearScope: 'Hapus saringan',
  views: { label: 'Tampilan', workers: 'Per pekerja', certificates: 'Per sertifikat' },
  recomputeAll: 'Hitung ulang semua',
  recomputeStarted: 'Perhitungan ulang dimulai.',
  filterLabel: 'Saring status',
  all: 'Semua',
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
