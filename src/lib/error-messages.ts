/**
 * What the server's error codes say in Indonesian. The server answers in
 * English and the code is the stable part, so the app looks the code up here
 * and falls back to the server's own sentence for a code it does not know.
 */
export const ERROR_MESSAGES: Record<string, string> = {
  // Sign in and sessions
  UNAUTHORIZED: 'Silakan masuk dulu.',
  INVALID_CREDENTIALS: 'Email atau kata sandi salah.',
  INVALID_REFRESH_TOKEN: 'Sesi tidak valid. Silakan masuk lagi.',
  REFRESH_TOKEN_EXPIRED: 'Sesi sudah berakhir. Silakan masuk lagi.',
  REFRESH_TOKEN_REUSED: 'Sesi dicabut demi keamanan. Silakan masuk lagi.',
  TOKEN_EXPIRED: 'Sesi sudah berakhir. Silakan masuk lagi.',
  FORBIDDEN: 'Kamu tidak punya izin untuk ini.',
  EMAIL_TAKEN: 'Email ini sudah terdaftar. Silakan masuk.',
  TOO_MANY_REQUESTS: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',

  // Tenants
  TENANT_SLUG_TAKEN: 'Slug ini sudah dipakai tenant lain.',
  TENANT_NOT_FOUND: 'Tenant tidak ditemukan.',

  // Access
  USER_NOT_FOUND: 'Belum ada akun dengan email ini.',
  ROLE_ALREADY_ASSIGNED: 'Pengguna ini sudah memegang peran tersebut di tenant ini.',
  ROLE_ASSIGNMENT_NOT_FOUND: 'Akses ini sudah tidak ada.',

  // Invitations
  INVITEE_HAS_ACCOUNT: 'Email ini sudah punya akun. Pakai "Beri akses" untuk memberinya peran.',
  INVITATION_ALREADY_PENDING: 'Email ini sudah punya undangan aktif untuk peran tersebut.',
  INVITATION_NOT_FOUND: 'Undangan tidak ditemukan. Periksa lagi tautan di email.',
  INVITATION_EXPIRED: 'Undangan ini sudah kedaluwarsa. Minta admin mengirim undangan baru.',
  INVITATION_ACCEPTED: 'Undangan ini sudah dipakai. Silakan masuk dengan akunmu.',
  INVITATION_CANCELLED: 'Undangan ini sudah dibatalkan. Hubungi admin yang mengundangmu.',
  ATTACHMENT_NOT_FOUND: 'Lampiran tidak ditemukan.',
  ATTACHMENT_MISSING: 'Pilih berkas dulu.',
  ATTACHMENT_EMPTY: 'Berkas kosong.',
  ATTACHMENT_TOO_LARGE: 'Berkas terlalu besar. Maksimal 10 MB.',
  PAYLOAD_TOO_LARGE: 'Berkas terlalu besar. Maksimal 10 MB.',
  ATTACHMENT_TYPE_NOT_ALLOWED: 'Hanya berkas PDF, JPEG, PNG, atau WebP.',
  SITE_NOT_FOUND: 'Site tidak ditemukan.',
  SITE_NAME_TAKEN: 'Sudah ada site dengan nama ini di tenant ini.',
  SITE_INACTIVE: 'Site ini nonaktif. Aktifkan dulu sitenya.',
  SITE_HAS_ACTIVE_AREAS: 'Masih ada area aktif di site ini. Nonaktifkan areanya dulu.',
  AREA_NOT_FOUND: 'Area tidak ditemukan.',
  AREA_NAME_TAKEN: 'Sudah ada area dengan nama ini di site ini.',
  POSITION_NOT_FOUND: 'Posisi tidak ditemukan.',
  POSITION_NAME_TAKEN: 'Sudah ada posisi dengan nama ini di tenant ini.',
  UNIT_CLASS_NOT_FOUND: 'Kelas unit tidak ditemukan.',
  UNIT_CLASS_NAME_TAKEN: 'Sudah ada kelas unit dengan nama ini di tenant ini.',
  INVITATION_ROLE_NOT_ALLOWED: 'Kamu tidak boleh mengundang peran ini.',
  INVITATION_NOT_RESENDABLE: 'Hanya undangan yang masih menunggu atau kedaluwarsa yang bisa dikirim ulang.',
  ACCESS_PERIOD_ENDED: 'Masa akses sudah berakhir. Pilih tanggal akhir yang akan datang.',
  INVITATION_NOT_PENDING: 'Undangan ini sudah tidak aktif.',
  MAIL_SEND_FAILED: 'Email gagal dikirim. Undangan tidak dibuat; coba lagi sebentar.',

  // Organisations
  ORGANISATION_NOT_FOUND: 'Organisasi tidak ditemukan atau di luar cakupanmu.',
  ORGANISATION_NAME_TAKEN: 'Sudah ada organisasi dengan nama ini di tenant ini.',
  ORGANISATION_PARENT_INVALID: 'Jenis organisasi ini tidak bisa ditempatkan di bawah induk tersebut.',
  ORGANISATION_PARENT_INACTIVE: 'Organisasi induknya nonaktif. Aktifkan induknya dulu.',
  ORGANISATION_HAS_ACTIVE_CHILDREN: 'Masih ada subkontraktor aktif di bawahnya. Nonaktifkan mereka dulu.',
  ORGANISATION_IS_IUP_HOLDER: 'Pemegang IUP tidak bisa dinonaktifkan.',
  ORGANISATION_INACTIVE: 'Organisasi ini nonaktif.',

  // Persons and Engagements
  PERSON_NOT_FOUND: 'Pekerja tidak ditemukan atau di luar cakupanmu.',
  WORKER_ID_TAKEN: 'ID pekerja ini sudah dipakai pekerja lain di tenant ini.',
  WORKER_ID_EXHAUSTED: 'ID pekerja otomatis tidak bisa dibuat. Isi ID pekerja sendiri.',
  PHOTO_NOT_IMAGE: 'Foto harus berupa gambar (JPEG, PNG atau WebP).',
  ENGAGEMENT_NOT_FOUND: 'Penempatan tidak ditemukan.',
  ENGAGEMENT_ENDED: 'Penempatan ini sudah berakhir dan dampaknya tidak bisa dibatalkan. Tambahkan penempatan baru.',
  END_DATE_IN_FUTURE: 'Mengakhiri berlaku sekarang, jadi hari terakhir harus sebelum hari ini. Untuk tanggal lain, ubah penempatan.',
  ENGAGEMENT_OVERLAP: 'Pekerja ini sudah punya penempatan di organisasi dan site yang sama pada periode tersebut.',
  POSITION_INACTIVE: 'Posisi ini nonaktif. Pilih posisi lain.',

  // Credential types and Validity policies
  CREDENTIAL_TYPE_NOT_FOUND: 'Jenis kredensial tidak ditemukan.',
  CREDENTIAL_TYPE_NAME_TAKEN: 'Sudah ada jenis kredensial dengan nama ini di tenant ini.',
  CREDENTIAL_TYPE_INACTIVE: 'Jenis kredensial ini nonaktif. Aktifkan dulu.',
  POLICY_EFFECTIVE_DATE_NOT_LATER: 'Versi baru harus berlaku setelah tanggal berlaku versi terakhir.',
  POLICY_UNCHANGED: 'Isinya sama dengan versi terakhir. Ubah sesuatu dulu.',

  // Credentials
  CREDENTIAL_NOT_FOUND: 'Kredensial tidak ditemukan atau di luar cakupanmu.',
  CREDENTIAL_NOT_PENDING: 'Kredensial ini sudah diputuskan, tidak lagi menunggu verifikasi.',
  CREDENTIAL_NOT_AWAITING_ENDORSEMENT: 'Kredensial ini tidak sedang menunggu pengesahan.',
  CREDENTIAL_NOT_ACTIVE: 'Hanya kredensial yang aktif yang bisa ditangguhkan.',
  CREDENTIAL_NOT_SUSPENDED: 'Kredensial ini tidak sedang ditangguhkan.',
  CREDENTIAL_NOT_RENEWABLE: 'Hanya kredensial yang aktif yang bisa diperpanjang.',
  CREDENTIAL_ALREADY_RENEWED: 'Kredensial ini sudah punya perpanjangan yang menunggu atau berlaku.',
  COMPLIANCE_JOB_RUNNING: 'Perhitungan ulang sedang berjalan. Tunggu sampai selesai.',
  CARD_NOT_FOUND: 'Kartu tidak dikenal atau sudah dicabut.',
  CARD_EXISTS: 'Pekerja ini sudah punya kartu aktif. Ganti kartunya bila hilang.',
  CARD_NOT_ACTIVE: 'Pekerja ini tidak punya kartu aktif.',
  PERSON_NO_PHOTO: 'Foto wajah wajib ada sebelum kartu diterbitkan.',
  PERSON_NOT_ENGAGED: 'Pekerja tidak punya penempatan yang sedang berjalan.',
  DISPENSATION_NOT_FOUND: 'Dispensasi tidak ditemukan.',
  DISPENSATION_EXISTS: 'Pekerja ini sudah punya dispensasi yang menunggu atau berlaku untuk aturan ini.',
  DISPENSATION_NOT_PENDING: 'Dispensasi ini sudah tidak menunggu keputusan.',
  DISPENSATION_NOT_LIVE: 'Dispensasi sudah tidak menunggu atau berlaku, atau kamu hanya boleh menarik pengajuan yang masih menunggu.',
  DISPENSATION_ENDED: 'Tanggal berakhirnya sudah lewat.',
  DISPENSATION_TOO_LONG: 'Dispensasi melebihi batas lama yang ditetapkan tenant.',
  DISPENSATION_STARTS_IN_PAST: 'Dispensasi tidak boleh mulai di masa lalu.',
  PERSON_NOT_AT_SITE: 'Pekerja tidak sedang ditempatkan di site dan posisi yang dimaksud aturan ini.',
  REQUIREMENT_MET: 'Aturan ini sudah terpenuhi, jadi tidak perlu dispensasi.',
  REQUIREMENT_INACTIVE: 'Aturan ini sudah dimatikan.',
  REQUIREMENT_NOT_IN_FORCE: 'Aturan ini belum berlaku.',
  REQUIREMENT_NOT_EVALUATED: 'Aturan yang dipersempit ke area atau kelas unit belum dihitung, jadi belum perlu dispensasi.',
  REQUIREMENT_EXISTS: 'Aturan ini sudah ada di matriks.',
  REQUIREMENT_NOT_FOUND: 'Aturan tidak ditemukan.',
  REQUIREMENT_ALREADY_EFFECTIVE: 'Aturan yang sudah berlaku tidak bisa diubah tanggalnya. Nonaktifkan lalu buat yang baru.',
  AREA_NOT_IN_SITE: 'Area ini milik site lain.',
  AREA_INACTIVE: 'Area ini nonaktif.',
  UNIT_CLASS_INACTIVE: 'Kelas unit ini nonaktif.',
  RENEWAL_BEFORE_PREDECESSOR: 'Tanggal terbit perpanjangan tidak boleh lebih awal dari kredensial yang digantikan.',
  RENEWAL_TYPE_MISMATCH: 'Perpanjangan harus berjenis sama dengan kredensial lama.',
  CREDENTIAL_NOT_REVOCABLE: 'Hanya kredensial yang aktif atau ditangguhkan yang bisa dicabut.',
  CREDENTIAL_TYPE_NO_RULE: 'Jenis kredensial ini belum punya aturan masa berlaku yang berlaku.',
  ATTACHMENT_REQUIRED: 'Jenis ini wajib dilampiri scan dokumen.',
  EXPIRY_BEFORE_ISSUE: 'Tanggal kedaluwarsa tidak boleh sebelum tanggal terbit.',
  ISSUE_DATE_IN_FUTURE: 'Tanggal terbit tidak boleh di masa depan.',

  // Password reset
  PASSWORD_RESET_NOT_FOUND: 'Tautan tidak berlaku. Pakai tautan terbaru dari email, atau minta tautan baru.',
  PASSWORD_RESET_EXPIRED: 'Tautan ini sudah kedaluwarsa. Minta tautan baru.',
  PASSWORD_RESET_USED: 'Tautan ini sudah dipakai. Masuk dengan kata sandi barumu, atau minta tautan baru.',

  // Generic
  NOT_FOUND: 'Data tidak ditemukan.',
  BAD_REQUEST: 'Permintaan tidak valid.',
  VALIDATION_FAILED: 'Isian belum benar. Periksa lagi.',
  DATABASE_UNAVAILABLE: 'Server sedang bermasalah. Coba lagi sebentar.',
  INTERNAL_SERVER_ERROR: 'Server sedang bermasalah. Coba lagi sebentar.',
};
