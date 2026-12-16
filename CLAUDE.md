# CLAUDE.md

Web app of the LMS. React 19, Vite 7, TanStack Router + Query, shadcn/ui,
Tailwind v4, react-hook-form + Zod. It talks to `../lms-backend`. It was
started from `../whitelabel-admin` and follows the same structure: read
`../whitelabel-admin/docs/architecture.md` for the patterns (layers, HTTP
client, session refresh, errors). Brand theming, outlets, and permissions from
that app are not here.

The folder layout follows shadcn-admin (satnaing/shadcn-admin): signed-out
pages under `src/routes/(auth)/`, signed-in pages under
`src/routes/_authenticated/` with the sidebar shell in
`src/components/layout/`, and each page's code in `src/features/<name>/`.

What exists so far: `/sign-in` (returns to the page in `?redirect=`, checked
by `src/lib/return-to.ts`), `/accept-invitation?token=…` (the
invitee sets name and password, then is signed in; there is no public sign-up), `/forgot-password` and
`/reset-password?token=…` (password reset by emailed link), the sidebar layout with a user menu and logout, a
dashboard at `/` that reads `GET /users/me`, a tenant list with a create
dialog at `/tenants` (platform admin), a tenant page with its access list, invitations (invite, resend, cancel) and
audit log at `/tenants/$tenantId` (platform admin, or that tenant's admin), the
Organisation tree at `/tenants/$tenantId/organisations` (platform admin, the
tenant's admin, or a contractor admin there, who sees only their subtree; the
route folder is `$tenantId_` so it is not nested in the tenant page; a contractor admin also invites and manages invitations for their Subcontractors there), master data pages at `/tenants/$tenantId/sites` (Sites with their Areas), `/positions` and `/unit-classes` (platform admin or the tenant's admin; shared list page `features/master-data/named-list.tsx`), worker pages at `/tenants/$tenantId/persons` (list with search by Worker ID or name, paged) and `/persons/$personId` (detail with Engagements; register, change and placement dialogs in `features/persons/`; platform admin, tenant admin, contractor admin, and verifier read-only, gated by `canViewPersons`/`canManagePersons`), Credential type pages at `/tenants/$tenantId/credential-types` (list, templates and create dialogs) and `/credential-types/$typeId` (Validity policy version history, new-version dialog; platform admin or the tenant's admin, `canViewTenant`), Credential verification queue at `/tenants/$tenantId/credential-verification` (tenant admin; approve or reject with a reason) and an endorsement queue at `/tenants/$tenantId/credential-endorsement` (approver or platform admin, `canEndorse`) and a Kredensial section on the Person page (`features/credentials/`; contractor admins add, everyone who sees the Person reads, tenant admins and approvers suspend, reinstate and revoke with a reason, `canHoldCredentials`; credentials are grouped by type with renewals above what they replace, "Perpanjang" opens the add dialog with the type fixed, and a date picker answers "valid on"), a 404 page, light / dark /
system theme (switch in the page header), and a command menu (Cmd/Ctrl+K or
the header's search box) that jumps to any sidebar page or changes the theme.

Files: `AttachmentUpload` (`src/components/attachment-upload.tsx`) is the one
upload control; forms keep the returned Attachment's id and never a URL. Opening
a file goes through `useOpenAttachment`, which asks the API for an audited,
short-lived link.

## Adding a signed-in page

1. Page in `src/features/<name>/index.tsx`, starting with `<Header>` and
   `<Main>` from `src/components/layout/`.
2. Thin route in `src/routes/_authenticated/<name>/index.tsx`.
3. Menu entry in `src/components/layout/data/sidebar-data.ts`; the command
   menu picks it up from there too. Give it `roles` to show it only to users
   holding one of them, and redirect others in the route's `beforeLoad` with
   the checks in `src/lib/access.ts` (see `routes/_authenticated/tenants/`).
   Per-tenant entries come from `tenantGroup()` in `nav-links.ts`.

## Rules

- Invitations and grants share one form (`features/tenants/components/role-offer-fields.tsx`,
  mirroring the backend's `roleOfferSchema`). Which roles a user may invite is
  `invitableRoles()` in `src/lib/access.ts`; an Auditor always gets an access
  period (`accessPeriodText()` formats it).
- Route files in `src/routes/` stay thin; pages go in `src/features/<name>/`,
  endpoint hooks in `src/api/<name>.ts`. All requests go through `api()` in
  `src/lib/api.ts`, never `fetch` directly.
- Two languages, Indonesian (the default) and English (ticket: i18n phase 1). Text lives in `src/i18n/locales/{id,en}/<namespace>.ts`; `id` is the source and `en` is typed against it (`Messages<typeof id…>`), and `locales/locales.test.ts` fails when a key, a plural form's base or a `{{placeholder}}` differs. Components use `useTranslation()`; plain modules (label maps, zod schemas, `lib/`) import `t` from `@/i18n`. The language is read once at load (`LANGUAGE_KEY` in localStorage, set by the header's `LanguageSwitch`, which reloads), so text built at module load is safe. Plurals use `_one`/`_other` (Indonesian only `_other`); rich text uses `<Trans>` with named tags. Dates and numbers use `intlLocale` from `@/i18n`, never a literal `'id-ID'`. Every backend error code goes in `errors` (`src/i18n/locales/id/errors.ts` and `en/errors.ts`; `errorText(code)` and `ErrorCode` are in `src/lib/error-messages.ts`); show errors with `<ErrorBox>`. Converted so far: sign-in and the other auth pages, sidebar and command menu, header, the dashboard, compliance status, the Pekerja list, detail, dialogs and its credentials, QR card and worker-login sections, the verification and endorsement queues, Perlu tindakan, the gap report, Dispensasi, the worker's own pages (`/w/...` home, courses, quiz, SOPs, kiosk), the public `/verify` and `/visit` pages, Jenis kredensial, the admin Kursus pages (lessons, quiz, rules, overdue), SOP, Kelas tatap muka, Asesmen, Tamu, Kiosk admin, Tenant (list, detail, access, invitations, grant and invite fields), Organisasi, Data master (Site dan area, Posisi, Kelas unit), impor pekerja, kredensial and matriks, Matriks kompetensi, Retensi data, Ekspor bukti audit, the audit-action labels and detail lines (`lib/audit-actions.ts`, namespace `audit`, nested by action code) and the shared pieces (state headline, deadline, pager, attachment upload, errors, 404). Pages not converted yet still show Indonesian in English mode; convert one feature at a time and add its namespace to both languages. The backend's own text (emails, PDFs, exports, the privacy notice) is phase 2.
- Colors come from the tokens in `src/styles.css` (`bg-background`,
  `text-muted-foreground`, ...), never fixed values like `bg-white`, so dark
  mode keeps working. The theme lives in `src/lib/theme.ts`; the inline script
  in `index.html` repeats its storage key and dark background so the first
  paint is right, so change them together.
- Admin look: the whole app uses the admin palette (charcoal on warm stone, a deep navy `--primary` and sidebar; amber stays on the worker's pages) and `--radius: 0`, so write no `rounded-*` except where a shape is the meaning. Text is read by people past 40: the admin's `<html>` is 17px (the worker's pages size their own), the typeface is Barlow, body weight regular and headings `font-semibold` at most (never bold or extrabold; emphasis is size, not weight), buttons, inputs and selects are 44px (`h-11`), table rows 12 and cells `py-3`, outlines are 2px on cards and fields. Type scale (one job per step): 14px captions and table sub-lines, 17px body and cells, 20px the page title in the header and the section titles (`text-xl font-semibold`), 28px only the finding sentence (one per page, `text-[1.75rem]`). The header's `<h1>` is the only page title: never repeat it as an `<h2>`; the line under it is the description. Amber is never text on a light ground: links use `text-foreground underline`. State is never colour alone: the legend carries a swatch, an icon and the word. The dashboard follows "Storytelling with Data" (`dashboard/compliance-dashboard.tsx`): a headline sentence states the finding, red is the only loud colour (ambers warn, compliant is a calm pale green), the dashboard stays a summary (a status donut, per-group bars of the share that may work sorted worst share first, and a to-do list linking to the pages with the names), deadlines read "13 hari lagi" before the date, and one rule per table, not borders plus zebra. The pieces are shared: `components/state-headline.tsx` (`StateHeadline`), `components/data-parts.tsx` (`SectionTitle`, `Figure`, `Deadline`) and the one status palette `COMPLIANCE_STATE_CLASSES` in `lib/compliance.ts` (the compliance page and "Perlu tindakan" use them too). A normal state (Aktif, Berlaku, Lulus) is an outline badge; solid fill is for what needs a decision.
- Roles are scoped: `session.user.roles` lists each role with its Tenant.
  Check them with `src/lib/access.ts` (mirroring the backend's `@Roles`), and
  label them with `roleLabel()`. A role change reaches the user at their next
  sign-in or token refresh.
- Audit actions from the backend are shown through `auditActionLabel()` in
  `src/lib/audit-actions.ts`; add a label there with each new backend action
  (and a line in `auditEventDetail()` if its values are worth showing).
- Competency matrix (`/tenants/$tenantId/competency-matrix`) lives in `src/features/requirements/`. A Requirement
  narrowed to an Area or Unit class is shown "belum bisa dievaluasi": the
  backend does not count it in gaps yet.
- Compliance (`/tenants/$tenantId/compliance`, tabs "Per pekerja" and
  "Per sertifikat", `?view=certificates`; the old `/gap-report` redirects there; and a section on the
  Person page) lives in `src/features/compliance/`; colours and labels are in
  `src/lib/compliance.ts` (PRD R8: green, green with a warning, yellow, red).
- The compliance page opens as a summary: workers are listed only after a status tile or "Lihat semua pekerja" is tapped. No job or daily-check history is shown; There is no "recalculate all" button: statuses are recomputed by the backend; `useComplianceJobs` polls only to refresh the figures when a background job ends.
- Dispensations (`src/features/dispensations/`): the list page doubles as the approvers' queue; a request starts from an unmet reason on the Person page (`PersonCompliance`) and is shown only to admins who may ask (`canRequestDispensations`).
- QR cards (`src/features/cards/`, `src/features/verification/`): the card section on the Person page issues, replaces and revokes; the QR and the PDF exist only right after issuing (the token is never stored). `/verify/$token` is public and outside the signed-in layout, kept light for a phone at the gate; signed in it adds the detail.
- Ending a placement (`end-engagement-dialog.tsx`): a Person page action that revokes the placement's employer-bound Credentials and the QR card on the server; it cannot be undone, so the dialog says what goes with it.
- "Perlu tindakan" (`src/features/actions/`, `/tenants/$tenantId/actions`): the same lists the daily digest email carries, from `GET .../actions`; nothing to configure here, the email is the backend's.
- Compliance dashboard (`src/features/dashboard/compliance-dashboard.tsx`, shown at `/` for each Tenant the user reads): counts per status by Site, Contractor and Position, gaps, expiring, Dispensations, verification queue, from `GET .../dashboard`; filters are Site/Kontraktor/Posisi.
- Import of workers (`src/features/imports/`, `/tenants/$tenantId/persons-import`, linked from the Pekerja list): download the template, pick a file, "Periksa" (preview, nothing saved), then "Impor"; failed rows download as a CSV with the reasons. Same file is sent for both steps. The credentials import (`/credentials-import`) uses the same `ImportPage` with `kind="credentials"`.
- Matrix import/export (`src/features/imports/matrix-import-page.tsx`, `/tenants/$tenantId/matrix-import`, linked from the matrix page): download the live matrix or the empty template, edit, "Periksa", then "Impor"; "Nonaktifkan aturan yang tidak ada di berkas" is off by default.
- Evidence export (`src/features/exports/evidence-export.tsx`, `/tenants/$tenantId/evidence-export`, `canExportEvidence`): filters and "Unduh Excel", plus a per-worker PDF; tenant admins and Auditors (an Auditor's sidebar holds only this page; the API enforces scope and period).
- Privacy notice (`src/components/privacy-notice-gate.tsx`, mounted in `AuthenticatedLayout`): a dialog that cannot be dismissed until the user accepts the version in force (`GET /privacy-notice`). Retention page (hidden for now behind `RETENTION_ENABLED` in `lib/features.ts`; `src/features/retention/`, `/tenants/$tenantId/retention`, `canViewTenant`): workers past the Tenant's retention period and the years setting; flagged only, nothing is deleted.
- Worker sign-in (`src/features/worker/`, `/w/$tenantSlug`, public, built for a phone): Worker ID and PIN, then a PIN of their own, then the worker's page. It has its own session (`lib/worker-session.ts`) and client (`lib/worker-api.ts`); a worker token never goes through `api()`. Admins issue, reset and unlock the PIN in the "Login pekerja" section of the Person page (`features/persons/components/worker-login-section.tsx`).
- Worker avatars (`components/person-avatar.tsx`): the face photo, else initials (`lib/initials.ts`). The list asks for the page's photos in one request (`usePersonPhotoUrls`, one audit event); the Person page uses `useAttachmentUrl`. The worker's own page shows initials only.
- Worker page layout (`features/worker/home.tsx`): a fixed bottom navigation (`BottomNav`: Beranda, Kursus, SOP, Profil; Profil holds the name, the one-line compliance status, the gate QR shown at once, placements, a summary of the Credentials (the full list is its own view) and logout) switches the panels, because the page is for a phone; opening a course from a reason jumps to the Kursus tab. Beranda is for learning first: the course to continue (`WorkerHomeCourses`: unlocked, nearest deadline, already begun) and the other unfinished ones, then the reasons to deal with. Check pages at 375px wide.
- Worker look (`features/worker/cards.tsx`, `status-banner.tsx`): a calm work-order style, not an e-learning one. Square corners everywhere (the worker root sets `--radius: 0px`; write no `rounded-*` there), flat (no shadows), 1px outlines, a 4px bar of the tone down the side of a card (8px on the status panel), tinted icon blocks, hairline-ruled section headings, and a bottom nav of plain cells with a 4px bar over the active one. Font is Barlow (`font-worker` in `styles.css`; bundled by `features/worker/font.ts` from `@fontsource/barlow`, so nothing loads from the network), medium for body, semibold for headings and buttons. Horizontal padding stays tight: page `px-2`, cards and panels `px-3 py-3`. Spacing: `gap-6` between sections and in a player; `gap-4` between a section's blocks; `gap-3` between a heading and its cards and between cards; `gap-2` between chips. Icons are industrial, never school: Gauge (home), HardHat (courses), ClipboardCheck (SOP), IdCard (credentials), Pickaxe (position), Wrench (available course); no GraduationCap, BookOpen or Home. The mark (`public/icon.svg`, with the favicon and touch PNGs) is a hard hat over a mountain. Colours: a mine palette set on `<html class="worker-theme">` by `useWorkerTheme` (`features/worker/theme.ts`, tokens at the end of `styles.css`): charcoal and warm stone, hi-vis amber as `--primary`, no blue (the "info" tone is dark stone). The header names the worker's employer (the contractor from the home data), or the Tenant on the kiosk; the signed-out page shows only the mark. Amber is never text on a light ground; the active tab is dark text over an amber bar. Use `ItemCard`, `Chip`, `Callout` and `SectionHeading`, not ad hoc borders. Text is 18px (`text-lg`) in the body, chips 16px, nav labels 14px; buttons and inputs 56px (`h-14`, set for the whole worker page in `index.tsx`). The kiosk screen uses the same root.
- Kiosk mode (ticket 10, ADR 0009; the admin page is hidden for now behind `KIOSKS_ENABLED` in `lib/features.ts`): admin page `features/kiosks/` (`/tenants/$tenantId/kiosks`, `canViewTenant`; register a device, the key shows once, "Kunci baru", "Nonaktifkan"). The device screen is `features/kiosk/` at `/kiosk` (public, for a tablet or PC with a USB scanner that types the QR token or link): the device key is typed once and kept in `localStorage` (`lib/kiosk-device.ts`); a scan plus the PIN signs in to a 10-minute worker session with no refresh token (`refreshToken: ''`, which `workerLogout` and `refresh` treat as "end it, do not call the server"), shown with the ordinary `WorkerHome`. Two idle minutes or "Selesai" ends it; any session left on the screen is cleared on load.
- Worker self sign-up: the Kursus tab lists "Kursus tersedia" (`useWorkerCatalog`, `WorkerCatalog` in `features/worker/courses.tsx`); "Ikuti kursus" enrols the worker and opens the player. A course already in "Kursusku" is left out of "Kursus tersedia", finished ones included; there is no self-service retake, an admin assigns retraining. An admin closes a course to sign-up with the checkbox in the rules panel (`selfEnrolment`).
- Courses (`src/features/courses/`, `/tenants/$tenantId/courses` and `/courses/$courseId`, `canAssignCourses`; authoring is `canManageCourses`): the admin never sees versions: a new course is published with "Terbitkan", and a published one is changed with "Edit kursus", then "Simpan" or "Batal". Underneath, "Edit" starts the next version's draft, "Simpan" publishes it (the backend moves unfinished workers over) and "Batal" deletes the draft; keep the words version and draft out of the copy. "Duplikat" on the course page makes a new unpublished course from the published lessons and quiz (`POST .../duplicate`); participants, deadline, rules and the earned Credential type stay behind. A course never published has "Hapus kursus"; a published one is only switched off. A course has one picture (`coverUrl`, uploaded on the course page, applies at once) shown on the worker's course cards: with a picture the card is the picture (2:1, rounded 14px, the one exception to square corners) with title and progress over a dark fade and any button or chip under it; without one (or if it does not load) the plain card (`PictureFace` and `CardBand` in `features/worker/courses.tsx`). Lesson files upload with `?purpose=lesson` (`useUploadLessonFile`). The worker's side is in `features/worker/courses.tsx` ("Kursusku" and the player, no route of its own: the worker page holds the chosen course in state).
- A course has one deadline for all its workers (`dueOn`, set on the course page): the worker sees it as a chip, and unfinished workers past it are listed in "Perlu tindakan". "Belum menyelesaikan kursus wajib" on the course list is hidden behind `REQUIRED_COURSES_ENABLED` in `lib/features.ts`.
- Course Credentials (ticket 04): the Credential type dialog picks the course that earns it; a Credential with `origin` shows "diselesaikan lewat kursus" with a link and has no `enteredBy`; "Perlu tindakan" rows link the type's course.
- Quizzes (ticket 05): the admin's quiz panel is `features/courses/quiz-panel.tsx` (settings and questions on a draft, a report on a published version); the worker's is `features/worker/quiz.tsx`, shown in the course player once the lessons are done. The key never reaches the worker; the countdown is for show, the server decides.
- Layers and visitors (ticket 06): `features/courses/rules-panel.tsx` (prerequisites, auto-enrolment targets, visitor-briefing flag); the course list is `course-browser.tsx` (courses worst first beside a panel with the chosen course's participants, the workers still lacking its Credential and a per-worker assign button); the worker home links an unmet requirement to its course and the player shows `waitingFor`. Visitors (hidden for now behind `VISITORS_ENABLED` in `lib/features.ts`): admin page `features/visitors/` (`/tenants/$tenantId/visitors`, `canViewTenant`) and the public `/visit/$token` page (briefing, then the day's QR); the visitor's QR opens the normal `/verify/$token`.
- SOPs (ticket 07): admin page `features/sops/` (`/tenants/$tenantId/sops`, `canViewTenant`: create with a PDF, new version, per-Contractor report); the worker's list and reader are `features/worker/sops.tsx` (a checkbox then "Saya mengakui"); overdue ones also show in "Perlu tindakan".
- Classes (ticket 08, hidden for now behind `CLASSES_ENABLED` in `lib/features.ts`): `features/classes/` at `/tenants/$tenantId/classes` for tenant admins and the new Instruktur role (an instructor's sidebar holds only this page, and the API shows them only their own sessions). Attendance is one box: a long value is read as a QR token (a pasted verify link works), a short one as a Worker ID; there is no camera scanner yet. The attendance sheet downloads as a PDF.
- Practical assessment (ticket 09, hidden for now behind `ASSESSMENTS_ENABLED` in `lib/features.ts`): `features/assessments/` at `/tenants/$tenantId/assessments`. Admins keep the checklist (one item per line, `!` marks a critical one) and the authorisations; an Asesor's sidebar holds only this page and sees a phone-friendly form: Worker ID, tick items, two drawn signatures (`signature-pad.tsx`, uploaded as PNG Attachments) and optional evidence photos. A failed result lists what to redo.
- List pages under Pembelajaran (Kursus, Kelas, Asesmen for admins, Tamu, SOP) share `components/list-detail.tsx`: a search box over rows with a `StatusLine` on the left, what needs action first, and the chosen row's panel on the right (stacked on a phone). A create form opens in a dialog from the button beside the description.
- Jenis kredensial (`features/credential-types/index.tsx`) is deliberately not a list-detail page: types are grouped by category (`groups.ts`) under search and category chips, with the validity period as a number block and one muted hue per group (`[data-category]` in `styles.css`; red stays for problems), and a row opens the detail page.
- Site dan area (`features/master-data/sites.tsx`) is one card per Site with its Areas as tiles; the muted hue follows the Site's age (`[data-tone]` in `styles.css`), and only an inactive row says its status. Posisi is grouped by job family and Kelas unit is equipment cards, both read from the name (`features/master-data/kinds.ts`).
- Kepatuhan pages each take the shape of their data: Kepatuhan has the four states as filter tiles over worker rows and, in its second tab, ranked bars per Credential type that open to the workers lacking it, Dispensasi is cards with the period, Matriks kompetensi is a Position by Credential type grid per Site (`features/requirements/grid.ts`) with the rule list as its second view.
- Organisasi (`features/organisations`) is an org chart: the IUP holder on top, a card per Contractor with its Subcontractors nested inside.
- Pages with several long sections show one at a time behind `components/tab-bar.tsx` (Dashboard groupings, Perlu tindakan lists, Akses & aktivitas sections). The Tenant page (`/tenants/$tenantId`) is "Akses & aktivitas" for a tenant admin; its grid of page links and the back links to it are for the platform admin only, who has no sidebar entries for a Tenant.
- `src/routeTree.gen.ts` is generated by the router plugin on `pnpm dev` or
  `vite build`; never edit it.
- `VITE_API_URL` (no trailing slash) points at the backend, port 3200 locally.
  This app runs on port 5174; the backend's `CORS_ORIGINS` must list it.

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/` (no git remote). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
