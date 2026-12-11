# lms-frontend

Web app of the LMS. React 19, Vite 7, TanStack Router + Query, shadcn/ui,
Tailwind v4. Same stack as `whitelabel-admin`; see `CLAUDE.md`.

## Local setup

Start `lms-backend` first (http://localhost:3200), then:

```bash
cp .env.example .env
pnpm install
pnpm dev         # http://localhost:5174
```

Sign in with the admin made by the backend's `pnpm db:seed`.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm build
```
