/** Admin page for visitors: register a visit, send the link, see who read the briefing. */
export const visitors = {
  description: 'Tamu membaca briefing keselamatan dari tautan, lalu mendapat QR harian untuk gerbang. Tidak ada data pekerja atau kredensial yang dibuat; data tamu dihapus otomatis setelah masa simpan.',
  linkCopied: 'Tautan disalin.',
  fields: { name: 'Nama tamu', company: 'Perusahaan', host: 'Penerima tamu', date: 'Tanggal (kosong = hari ini)' },
  register: 'Daftarkan kunjungan',
  sendLink: 'Kirim tautan ini ke tamu:',
  columns: { guest: 'Tamu', host: 'Penerima', date: 'Tanggal' },
  none: 'Belum ada kunjungan.',
  status: { cancelled: 'Dibatalkan', briefed: 'Sudah briefing', notBriefed: 'Belum briefing' },
  newLink: 'Tautan baru',
  cancel: 'Batalkan',
};
