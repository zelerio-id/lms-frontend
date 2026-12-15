/** Admin page for kiosks: register a shared device, hand over its key once, reset or switch it off. */
export const kiosks = {
  description: 'Kiosk adalah perangkat bersama di gerbang atau ruang pelatihan. Pekerja memindai kartu QR dan mengetik PIN, melakukan satu hal (status, kuis, SOP), lalu layar kembali ke awal. Kunci perangkat hanya tampil sekali: ketik di perangkat saat pertama dipasang.',
  deviceName: 'Nama perangkat',
  placeholder: 'Kiosk gerbang utama',
  register: 'Daftarkan perangkat',
  keyIntro: 'Kunci untuk {{name}} ({{site}}). Salin sekarang, tidak akan ditampilkan lagi.',
  openHint: 'Buka <code>{{url}}</code> di perangkat, lalu tempel kunci ini sekali.',
  keyCopied: 'Kunci disalin.',
  copyKey: 'Salin kunci',
  columns: { device: 'Perangkat', lastUsed: 'Terakhir dipakai' },
  none: 'Belum ada perangkat kiosk.',
  never: 'Belum pernah',
  newKey: 'Kunci baru',
};
