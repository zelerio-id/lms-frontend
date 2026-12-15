/** Workers past the Tenant's retention period, and the years setting. */
export const retention = {
  description: 'Pekerja di bawah ini sudah melewati masa retensi. Sistem hanya menandai; tidak ada data yang dihapus otomatis. Tinjau dan putuskan tindak lanjutnya di luar aplikasi.',
  setting: 'Masa retensi',
  years: 'Tahun setelah penempatan berakhir (1–50)',
  saved: 'Masa retensi disimpan.',
  columns: { since: 'Sejak', past: 'Lewat retensi' },
  none: 'Tidak ada pekerja yang melewati masa retensi.',
  ended: 'penempatan terakhir berakhir',
  unplaced: 'terdaftar, belum ditempatkan',
  flagged: '{{total}} pekerja ditandai (per halaman {{size}}).',
};
