/** Shared controls: header, menus, pager, uploads, 404. */
export const ui = {
  search: { placeholder: 'Cari', title: 'Cari', description: 'Cari halaman atau perintah.', input: 'Ketik halaman atau perintah…', empty: 'Tidak ada hasil.' },
  theme: { heading: 'Tema', light: 'Tema terang', dark: 'Tema gelap', system: 'Tema ikuti sistem' },
  signOut: 'Keluar',
  pager: { page: 'Halaman {{page}} dari {{total}}', previous: 'Sebelumnya', next: 'Berikutnya' },
  password: { hide: 'Sembunyikan kata sandi', show: 'Tampilkan kata sandi' },
  attachment: {
    label: 'Lampiran',
    open: 'Buka',
    remove: 'Hapus lampiran',
    uploading: 'Mengunggah…',
    choose: 'Pilih berkas',
    hint: 'PDF, JPEG, PNG, atau WebP, maksimal 10 MB.',
    empty: 'Berkas kosong.',
    type: 'Hanya berkas PDF, JPEG, PNG, atau WebP.',
    tooLarge: 'Berkas lebih dari {{mb}} MB.',
  },
  privacy: { intro: 'Baca dulu sebelum memakai aplikasi ini.', accept: 'Saya mengerti dan setuju' },
  notFound: { title: 'Halaman tidak ditemukan.', hint: 'Alamatnya mungkin salah atau halamannya sudah dipindah.', home: 'Ke beranda' },
};
