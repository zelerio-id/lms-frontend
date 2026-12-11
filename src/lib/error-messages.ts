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
  INVITATION_NOT_PENDING: 'Undangan ini sudah tidak aktif.',
  MAIL_SEND_FAILED: 'Email gagal dikirim. Undangan tidak dibuat; coba lagi sebentar.',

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
