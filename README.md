# Offdue

Private family finance workspace built with Next.js App Router, React, TypeScript, Tailwind CSS, and Firebase (Spark free-tier target).

> **Current stage:** Master Prompt 01 (Functional Product, Secure Synchronization & Financial Engine). Visual polish, final custom brand assets, signature motion choreography, encrypted full backup/restore, and production release belong to Master Prompt 02.

## Local setup
1. Use Node.js 24.x (`>=24.12.0 <25`), npm 11+, and JDK 25+ (for Auth/Firestore emulators).
   - Helper wrapper: `./scripts/run-with-tools.ps1 -NodeDir <node> -JavaDir <java> <cmd>`
2. Copy `.env.example` to `.env.local` only after configuring a dedicated Firebase web app (never commit `.env.local` or credentials).
3. Install with `npm ci` and start with `npm run dev`.

## Verification commands
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint
- `npm run test:unit` — Integer-paise primitives, deterministic ledger engine, forecasting, CSV/`.ics` tests
- `firebase emulators:exec --only auth,firestore --project demo-offdue "npm run test:rules"` — 35-scenario Firestore Security Rules matrix
- `firebase emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"` — Playwright E2E, multi-session sync, offline/reconnect, 7-viewport responsive, and axe-core WCAG A/AA checks
- `npm run build` — Clean production build (without emulator env vars)
- `npm run icons:generate` — Regenerate provisional PWA PNG icons

## Security & privacy
- Closed single-family workspace; client self-enrollment and role escalation are denied.
- Append-only immutable ledger (`ledgerEvents`); updates and deletes are denied by Firestore rules.
- Real family financial records, emails, account numbers, and credentials must NEVER be placed in source, fixtures, logs, screenshots, or reports. Synthetic values only.
- Service worker caches only explicit static shell assets; never caches auth, API, or Firestore traffic.
- See [report.md](report.md), [docs/MASTER_02_HANDOFF.md](docs/MASTER_02_HANDOFF.md), [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [docs/architecture/DECISIONS.md](docs/architecture/DECISIONS.md), and [docs/design/DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md).
