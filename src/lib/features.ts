/** Classroom sessions: `false` hides the menu entry (the only one an Instruktur has) and redirects the page. */
export const CLASSES_ENABLED: boolean = true;

/** "Belum menyelesaikan kursus wajib" on the course list, and the never-assigned workers it adds to each course's count. Hidden for now; set to `true` to bring it back. */
export const REQUIRED_COURSES_ENABLED: boolean = false;

/** Visitor passes are built but not needed yet: the menu entry, the page and the briefing option on a course are hidden. A link already sent to a visitor keeps working. Set to `true` to bring them back. */
export const VISITORS_ENABLED: boolean = false;

/** Kiosk devices are not needed yet: the menu entry and the admin page are hidden. A device already registered keeps working at `/kiosk`. */
export const KIOSKS_ENABLED: boolean = false;

/** The retention page is not needed yet: the menu entry and the page are hidden. */
export const RETENTION_ENABLED: boolean = false;

/** Competencies (release 3): on in development, off in a production build until the client preview is wanted. */
export const COMPETENCIES_ENABLED: boolean = import.meta.env.DEV;

/**
 * Credentials and compliance (release 3, ticket 07): this client did not ask for them. `false` hides
 * their pages, menu entries, sections on the Person page, the worker's status, QR and Credentials,
 * and the public `/verify` page of a card. Data and API stay; `true` brings everything back.
 * The daily email has its own switch in the backend (`CREDENTIALS_ENABLED` env).
 */
export const CREDENTIALS_ENABLED: boolean = false;

/** Practical assessments: `false` hides the menu entry (the only one an Asesor has) and redirects the page. A checklist needs a Credential type, so they go with Credentials. */
export const ASSESSMENTS_ENABLED: boolean = CREDENTIALS_ENABLED;
