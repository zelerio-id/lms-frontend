/** Compliance states, their reasons and the finding sentence, shared by the dashboard, status page and gap report. */
export const compliance = {
  states: {
    COMPLIANT: 'Patuh',
    EXPIRING: 'Akan kedaluwarsa',
    DISPENSED: 'Dispensasi',
    NON_COMPLIANT: 'Tidak patuh',
  },
  reasons: {
    MISSING: '{{name}}: belum punya',
    PENDING: '{{name}}: menunggu verifikasi atau pengesahan',
    SUSPENDED: '{{name}}: ditangguhkan',
    EXPIRED: '{{name}}: kedaluwarsa',
    EXPIRED_ON: '{{name}}: kedaluwarsa {{date}}',
    DISPENSED: '{{name}}: dispensasi',
    DISPENSED_UNTIL: '{{name}}: dispensasi sampai {{date}}',
    EXPIRING: '{{name}}: segera berakhir',
    EXPIRING_ON: '{{name}}: berakhir {{date}}',
  },
  headline: {
    none: 'Belum ada pekerja yang ditempatkan.',
    allClear_other: 'Tidak ada pekerja yang tidak patuh, dari {{count}} pekerja.',
    bad_other: '<red>{{bad}}</red> dari {{count}} pekerja belum boleh bekerja.',
    attention: 'Perhatian: {{notes}}.',
    dispensed_other: '{{count}} bekerja dengan dispensasi',
    expiring_other: '{{count}} segera kedaluwarsa',
  },
  donut: { allowed: 'boleh bekerja' },
  groupBar: '{{state}} {{count}}',
};
