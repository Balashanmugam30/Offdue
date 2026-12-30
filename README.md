# Offdue

Private family finance workspace built with Next.js App Router, React, TypeScript, Tailwind CSS, and Firebase (Spark free-tier target).

> **Current stage:** Offdue `1.0.0` — **Signature Edition (Botanical Luminescence)**. Sculpted `od` botanical monogram (`S01`), `motion` `15.0.3` spring physics (`S01`–`S24`), **44 original custom animated SVG icons** (+ 5 jewellery + 10 empty-state illustrations = **59 vector assets**), floating forest desktop navigation rail, floating botanical mobile bottom dock, `Install Offdue` PWA control, hardened Firestore rules (**40/40**), encrypted backup v2 & isolated recovery drill (**42/42** unit tests), 3-session sync & 5-route `axe-core` E2E (**4/4** across Chromium/Firefox/WebKit). Dedicated Firebase Spark project **`offdue-family`** is created with all 5 public Vercel env vars configured; Firestore Standard (`asia-south1`) database creation, Google Sign-In enablement, rules deployment, UID enrollment, and 3-phone Android verification await owner clicks.

## Local setup
1. Use Node.js 24.x (`>=24.12.0 <25`), npm 11+, and JDK 25+ (for Auth/Firestore emulators).
   - Helper wrapper: `./scripts/run-with-tools.ps1 -NodeDir <node> -JavaDir <java> <cmd>`
2. Copy `.env.example` to `.env.local` only after configuring a dedicated Firebase web app (never commit `.env.local` or credentials).
3. Install with `npm ci` and start with `npm run dev`.

## Verification commands
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint
- `npm run test:unit` — Integer-paise primitives, deterministic ledger engine, anomaly invariants, forecasting, CSV/`.ics`, Web Crypto AES-256-GCM backup/restore, and isolated recovery drill (**42 tests**)
- `firebase emulators:exec --only auth,firestore --project demo-offdue "npm run test:rules"` — **40-scenario** Firestore Security Rules matrix (including normalized goal milestones, balanced postings, correction refs, verified loan closure, and strict calendar dates)
- `firebase emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"` — Playwright Chromium 3-session sync, normalized milestone, encrypted backup round-trip, offline pending/reconnect, 7-viewport responsive, axe-core WCAG A/AA, plus Firefox & WebKit smoke checks
- `npm run build` — Clean cloud-safe production build (without emulator env vars)
- `npm run icons:generate` — Regenerate 2× supersampled anti-aliased PWA PNG icons from `public/icons/icon.svg`

## Operations & Design Guides
- Design & Brand: [docs/design/DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md), [docs/design/BRAND_GUIDELINES.md](docs/design/BRAND_GUIDELINES.md), [docs/design/MOTION_INVENTORY.md](docs/design/MOTION_INVENTORY.md)
- Operations: [docs/operations/FIREBASE_PROVISIONING.md](docs/operations/FIREBASE_PROVISIONING.md), [docs/operations/FAMILY_ONBOARDING.md](docs/operations/FAMILY_ONBOARDING.md), [docs/operations/BACKUP_AND_RECOVERY.md](docs/operations/BACKUP_AND_RECOVERY.md), [docs/operations/ANDROID_INSTALL.md](docs/operations/ANDROID_INSTALL.md), [docs/operations/RELEASE_AND_ROLLBACK.md](docs/operations/RELEASE_AND_ROLLBACK.md)
- Reports: [report.md](report.md), [docs/reports/MASTER_02_FINAL_RELEASE_REPORT.md](docs/reports/MASTER_02_FINAL_RELEASE_REPORT.md), [docs/reports/MASTER_01_FUNCTIONAL_PRODUCT_REPORT.md](docs/reports/MASTER_01_FUNCTIONAL_PRODUCT_REPORT.md), [docs/reports/PHASE_01_FOUNDATION_REPORT.md](docs/reports/PHASE_01_FOUNDATION_REPORT.md)

## Security & privacy
- Closed single-family workspace; client self-enrollment and role escalation are denied.
- Append-only immutable ledger (`ledgerEvents`); updates and deletes are denied by Firestore rules.
- Real family financial records, emails, account numbers, and credentials must NEVER be placed in source, fixtures, logs, screenshots, or reports. Synthetic values only.
- Service worker caches only explicit static shell assets; never caches auth, API, or Firestore traffic.
- See [report.md](report.md), [docs/MASTER_02_HANDOFF.md](docs/MASTER_02_HANDOFF.md), [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [docs/architecture/DECISIONS.md](docs/architecture/DECISIONS.md), and [docs/design/DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md).
