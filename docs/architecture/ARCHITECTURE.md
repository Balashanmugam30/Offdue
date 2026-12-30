# Offdue Architecture

## Overview
Offdue is a private single-family finance operating system targeting Spark free-tier infrastructure:
- **Frontend**: Next.js 16.5.3 App Router (Turbopack, Cache Components, Partial Prefetching), React 19.3.1, TypeScript 5.9, Tailwind CSS 4.3.3, self-hosted Plus Jakarta Sans (`latin` 400–700), **`motion` `15.0.3`** (`motion/react` wrapped in `<MotionConfig reducedMotion="user">` + `<LayoutGroup>`), **44 original custom animated SVG icons** (`OFFDUE_ICON_REGISTRY`), sculpted `od` botanical monogram, Lucide utility icons.
- **Navigation Shell**: Floating forest desktop navigation rail (`floating-nav-rail.tsx`, collapsible `236px ↔ 76px`, `layoutId="rail-active-pill"`), floating botanical mobile bottom dock (`mobile-floating-dock.tsx`, `layoutId="dock-active-pill"`, elevated central `+` Quick Add), and explicit `Install Offdue` PWA action (`install-pwa-button.tsx`).
- **Auth**: Firebase Authentication (Google sign-in with popup and redirect option for mobile PWAs; synthetic email/password helper strictly gated behind `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` and `demo-*` project IDs).
- **Database**: Cloud Firestore (Standard edition, approved region `asia-south1` Mumbai; dedicated Spark project `offdue-family` created — API/database activation awaits owner Console click). No composite indexes required (`firestore.indexes.json` intentionally absent; queries target single collections).
- **Sync & Offline**: `onSnapshot(..., { includeMetadataChanges: true })` with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })` and automatic `memoryLocalCache()` fallback. Explicit `fromCache` / `hasPendingWrites` / `confirmed` / `rejected` state surfacing. Safe sign-out stops listeners, warns when pending writes exist, terminates Firestore, and clears IndexedDB persistence.

## Canonical Firestore Collections (`workspaces/{workspaceId}`)
1. `workspaces/{workspaceId}` — Workspace metadata (read: active member; write: console/Admin only).
2. `members/{uid}` — Authorized login identities (read: active self or admin; write: console/Admin only).
3. `householdMembers/{memberId}` — Household financial profiles (separate from logins; write: admin; delete denied).
4. `accounts/{accountId}` — Cash/bank/UPI/savings/other accounts without mutable balance fields (write: admin; delete denied).
5. `loans/{loanId}` — Personal/home/gold/vehicle/consumer/informal loans with optional strict `goldDetails` (create: active member; update: admin; delete denied).
6. `goals/{goalId}` — Savings/education/optional-buffer/gold-redemption goals without mutable `allocatedPaise` (legacy embedded `milestones` retained for Prompt 01 compatibility; create/update: active member; delete denied).
   - `goals/{goalId}/milestones/{milestoneId}` (**Prompt 02 C1**) — Normalized subcollection where EVERY milestone is individually validated by Firestore rules (`schemaVersion`, `amountPaise > 0`, stricter date regex, `existsAfter()` `paidEventId` when non-empty; delete: admin only).
7. `obligations/{obligationId}` — Recurring planned expenses & expected income (never auto-posted as paid; create/update: active member; delete denied).
8. `scenarios/{scenarioId}` — Planning-only forecast scenarios isolated from the ledger (delete: admin or creator).
9. `ledgerEvents/{eventId}` — **Append-only immutable source of truth** (create: active member; update/delete denied). Integer paise, `actorUid == auth.uid`, stricter `occurredDate` (`YYYY-MM-DD` rejecting Feb 30/31 & 30-day-month 31), `acceptedAt == request.time`, `replacementType` + required target refs on `correction` events, strict `allocation` sum check, balanced double-entry `postings` (`debit == credit > 0`, `<= 4`), `existsAfter()` same-workspace reference checks.

## Financial Engine (`src/lib/finance/`)
- `primitives.ts`: BigInt-verified integer paise parsing/arithmetic, basis points, milligrams (`g`/`sovereign`), INR Indian digit grouping, `Asia/Kolkata` calendar helpers.
- `types.ts`: Canonical Schema v1 types.
- `validation.ts`: Zod v4 schemas, loan allocation reconciliation, balanced posting generator.
- `engine.ts`: Single authoritative deterministic replay engine resolving corrections/reversals, derived account balances, earmarks vs unallocated cash, monthly summaries, loans, Gold Vault, goals, household contributions, and calendar items.
- `forecast.ts`: Multi-scenario deterministic projection engine isolated from ledger state; refuses fabricated debt-free dates when terms are missing.
- `csv.ts`: Formula-injection-neutralized (`=`, `+`, `-`, `@`, `\t`, `\r`) RFC-4180 CSV and RFC-5545 `.ics` exporters.

## Invariant Boundaries
- **Firestore rules enforced**: Authentication, active UID membership, RBAC, closed enrollment, immutable ledger, strict keys/types/bounds, `actorUid`, `acceptedAt == request.time`, `allocation` sum, same-workspace `existsAfter()` refs, max 4 posting entries.
- **App deterministically enforced**: Full double-entry posting balance, exact calendar dates (Feb 30/leap years), `milestones[3..11]`, duplicate-reversal suppression, principal cap vs outstanding principal, closure evidence, aggregate household balances.
- **Known distributed-systems limits**: Firestore rules cannot enforce arbitrary aggregate balance constraints or prevent concurrent offline overspend; offline cached membership cannot prove remote revocation until reconnect; remote wipe is not supported.

## PWA Shell (`public/sw.js`, `src/app/manifest.ts`)
- Valid manifest with 192px, 512px, and maskable 512px raster PNG icons plus SVG.
- Service worker caches ONLY explicit static shell manifest/icons and network-first navigation fallback; strictly excludes `/api/`, `/__/`, `auth`, `firestore`, and cross-origin traffic.
