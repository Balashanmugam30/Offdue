# Offdue — Master Implementation Prompt 01 Engineering Report

## 1. Executive Summary
Master Prompt 01 delivered the complete functional Offdue family finance application across all four continuous checkpoints (A–D), built on the recovered Phase 1A Next.js 16.5.3 / React 19.3.1 / TypeScript 5.9.3 / Tailwind 4.3.3 / Firebase 13.5.1 baseline. Every local financial invariant, Firestore security rule (`35/35` Vitest suite + `72/72` rules-author verification), multi-session realtime synchronization, offline queueing/reconnect, responsive layout (`320px–1440px`), axe-core WCAG A/AA check, DevTools diagnostics, clean production build, GitHub push, and Vercel deployment succeeded. Cloud Firebase provisioning (`asia-south1` Mumbai, Spark plan, Google Auth OAuth consent details, admin UID bootstrap) has not been performed yet because no Offdue Firebase project exists and creating permanent cloud resources/OAuth branding requires owner input.

## 2. Overall Verdict
**CONDITIONAL** — All mandatory local financial, authentication, security, synchronization, functional, dependency, build, GitHub checkpoint, and Vercel deployment checks pass; cloud Firebase provisioning (`D16`) and live cloud authentication/synchronization await owner confirmation, and mobile Lighthouse cold-load performance (`73` median on `/signin`, vs desktop `100`) is documented for Prompt 02 optimization. Zero real family data was used anywhere.

## 3. Existing Baseline Recovered
- Recovered existing Windows workspace at `C:\Users\balashanmugam\OneDrive\Desktop\Projects\Offdue` (`.git` initialized on `main`, no commits, no remotes).
- Verified portable runtimes still present and untouched: Node.js `v24.24.0`, npm `11.21.3`, Eclipse Temurin JDK `25.0.5.1+2`.
- Verified GitHub repository `https://github.com/Balashanmugam30/Offdue` is **PUBLIC** and empty before initial push (synthetic-only data strictly enforced).
- Baseline checks passed: `typecheck` (exit 0), `lint` (exit 0), `test:unit` (16/16).
- Existing CLIs verified logged in: `gh` (`Balashanmugam30`), `firebase` `15.14.0` (`harshabala47@gmail.com`, 7 unrelated projects, 0 Offdue projects), `vercel` `59.23.2` (`balashanmugam30`, 27 unrelated projects, 0 Offdue projects).
- Preserved `docs/reports/PHASE_01_FOUNDATION_REPORT.md`.

## 4. Checkpoint A Implementation (Recovery, Auth & Secure Sync)
- Fail-closed config validator (`src/lib/firebase/config.ts`) separating cloud vs emulator endpoints, rejecting missing config, and blocking `demo-*` project IDs from silently hitting cloud.
- Singleton Firebase client (`src/lib/firebase/client.ts`) with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`, `memoryLocalCache()` fallback, and `clearFirestoreClientPersistence()` lifecycle.
- Google Sign-In (`src/lib/firebase/auth.ts`) with popup & mobile redirect options, cancellation/popup-blocked/unauthorized-domain error normalization, and strictly emulator-gated synthetic test helper (`useEmulator && projectId.startsWith("demo-")`).
- Full auth state machine (`src/components/auth-provider.tsx`): `initializing`, `signed-out`, `checking-membership`, `authorized`, `unauthorized`, `revoked`, `config-unavailable`, `auth-error`. Fail-closed route guard prevents private data flash.
- Specialist-authored `firestore.rules` (delegated to `firestore-rules-author`, rules v2, default-deny, `existsAfter()` same-workspace refs, immutable `ledgerEvents`, strict schemas, RBAC, 0 expression-limit errors).
- Realtime `onSnapshot(..., { includeMetadataChanges: true })` repository (`src/lib/firebase/repository.ts`) distinguishing `fromCache`, `hasPendingWrites`, `confirmed`, `reconciliation-required`, and `rejected` states, listener-count tracking, server-first membership verification, idempotent event creation with payload equality verification, and a 2.5s offline queue race that keeps `onLateRejection` attached.
- Safe sign-out stops listeners, warns if pending writes exist, terminates Firestore, and clears IndexedDB persistence.
- Owner-controlled bootstrap helper (`scripts/bootstrap-workspace.mjs`).

## 5. Checkpoint B Implementation (Core Financial Engine)
- Extended `src/lib/finance/primitives.ts` (`BigInt`-checked `addPaise`/`subtractPaise`, `percentToBasisPoints`, `gramsToMilligrams`, `formatWeight`, `formatSignedPaiseINR`, `Asia/Kolkata` date/month helpers, `safePercent`).
- Canonical Schema v1 types (`src/lib/finance/types.ts`) and Zod v4 validation + balanced double-entry posting builder (`src/lib/finance/validation.ts`).
- Deterministic replay engine (`src/lib/finance/engine.ts`) covering opening balances, income, expenses, neutral transfers, loan disbursements/repayments, goal earmarks/withdrawals, corrections (`replacementType`), reversals (duplicate-reversal ignored), negative-balance warnings, archived account history preservation, monthly budgets, and neutral family contributions.
- Global `QuickAddSheet` (`src/components/quick-add-sheet.tsx`) kept **statically imported** after Playwright caught an offline lazy-chunk failure! Dynamically derives default accounts/loans/goals so snapshot arrival timing never leaves fields blank.

## 6. Checkpoint C Implementation (Loans, Gold Vault, Goals, Calendar, Forecast, Reports)
- Loans with unknown-value support (`null` principal/rate/EMI/maturity never faked as zero), separate `% of loans closed` vs `% of original principal repaid`, verified lender closure workflow (admin-only), principal/interest/fees/other/unallocated repayment engine.
- Dedicated Gold Vault workspace with integer-milligram weights (`g` and `sovereign`), jewellery categories (`chain`, `ring`, `earrings`, `bracelet`, `other`), explicit separation of estimated interest reserve vs actual interest paid vs verified lender redemption quote (no live gold price API).
- Goals & education planning with up to 12 milestones, earmark model preventing double-counting of cash, optional emergency buffers (never auto-created).
- Payment Calendar with directional month switching, agenda panel, paid/pending/overdue/unknown-date linkage (never auto-marked paid), record-payment launcher, and RFC-5545 `.ics` export.
- Deterministic multi-scenario forecasting (`src/lib/finance/forecast.ts`) supporting Base, Alt income, Extra repayment, Savings, and Custom saved planning scenarios isolated from the ledger; refuses fabricated debt-free dates when terms are missing.
- Reports with month selection, grouped planned-vs-actual bars, expandable category-to-transaction drill-down accordion, stacked loan split bar, family contribution summary, and formula-safe RFC-4180 CSV exports (`=`, `+`, `-`, `@`, `\t`, `\r` neutralized).

## 7. Checkpoint D Implementation (Complete Workspaces & Verification)
- All 18 routes implemented and prerendered cleanly (`23` Next.js build outputs including `/`, `/_not-found`, `/manifest.webmanifest`).
- Responsive desktop sidebar (10 links) + mobile bottom bar (`Today`, `Money`, `Add`, `Loans`, `Family`) + More sheet for secondary workspaces.
- Light default & optional dark theme with anti-flash inline bootstrap script, simple/detailed display hook, visual privacy mask toggle (honestly labeled display-only, not security).
- Valid PWA manifest with generated 192px, 512px, and maskable 512px PNG icons (`scripts/generate-pwa-icons.mjs`) + safe shell-only `public/sw.js` (`offdue-shell-v2`).

## 8. Architecture and Schema
See [docs/architecture/ARCHITECTURE.md](../architecture/ARCHITECTURE.md) and [docs/architecture/DECISIONS.md](../architecture/DECISIONS.md). Nine subcollections live under `workspaces/{workspaceId}`: `members`, `householdMembers`, `accounts`, `loans`, `goals`, `obligations`, `scenarios`, and append-only `ledgerEvents` (plus workspace root doc).

## 9. Financial Calculation Semantics
- Integer paise (`0..9007199254740991`), basis points (`0..10000`), milligrams (`1..10000000`).
- Transfers subtract from `accountId` and add to `toAccountId`; excluded from household income and expenses.
- Goal allocations/withdrawals alter earmarked funds only; unallocated available cash = `totalRecordedCash - totalEarmarkedSavings`.
- Loan payments separate cash out from principal reduction; unknown splits stay unallocated and flagged for reconciliation; reversals restore principal deterministically.
- `occurredDate` (`YYYY-MM-DD` IST) is strictly separate from server `acceptedAt` (`request.time`).

## 10. Authentication and Security Model
- Fail-closed UID membership document (`workspaces/{workspaceId}/members/{uid}` with `active == true`).
- Client writes to `/workspaces` and `/members` denied; self-enrollment and role escalation blocked even for admins on the client.
- `ledgerEvents` create-only; updates and deletes denied.
- Admin-only metadata writes on `accounts`, `householdMembers`, and `loans` updates.
- Default-deny root catch-all (`/{document=**}`).
- Explicitly documented non-rules-enforced limits: aggregate household balances, concurrent offline overspend, offline revocation before reconnect, no remote wipe.

## 11. Synchronization and Offline Behavior
- Multi-tab IndexedDB persistent local cache with memory fallback.
- Verified in Playwright: session B went offline (`context.setOffline(true)`), submitted a ₹100 expense, closed cleanly (no stuck `"Saving..."` spinner), showed `"1 pending local write"`, reconnected (`setOffline(false)`), and independent session A confirmed `₹20,400.00` (down from `₹20,500.00`).
- Static `QuickAddSheet` import guarantees offline Quick Add works even if the user never tapped `+` before losing connectivity.

## 12. Implemented Routes and Workflows
All 18 destinations live: `/signin`, `/unauthorized`, `/today` (`/`), `/money`, `/money/accounts/[accountId]`, `/money/transactions/[eventId]`, `/loans`, `/loans/[loanId]`, `/gold-vault`, `/gold-vault/[loanId]`, `/family`, `/family/[memberId]`, `/goals`, `/goals/[goalId]`, `/calendar`, `/forecast`, `/reports`, `/settings`.

## 13. Design Foundation
Three-layer **Botanical Luminescence** token architecture in `src/app/globals.css` and `docs/design/DESIGN_SYSTEM.md`. Self-hosted `Plus Jakarta Sans`, Lucide icons, provisional original incomplete-circle + checkmark `BrandMark`, controlled ambient hero/gold radial gradients, tabular Indian numerals, `>=44px` touch targets, `3px` visible focus rings, `@media (prefers-reduced-motion: reduce)`. Full visual/motion elevation belongs to Prompt 02.

## 14. Skills and Tools Actually Used
- Skills read & applied: `firebase-firestore`, `firebase-auth-basics`, `balaxxh-security-review`, `vercel-react-best-practices`, `design-system`, `balaxxh-dashboard-design`, `balaxxh-web-quality-audit`, `balaxxh-release-gate`, `unslop`, `impeccable`, `anti-slop-ui`.
- Subagent invoked: `firestore-rules-author` (`firestore.rules` authoring & 72-check expression-budget verification).
- CLIs/tooling used: `node 24.24.0`, `npm 11.21.3`, Temurin `JDK 25.0.5.1+2`, `firebase 15.14.0`, `vercel 59.23.2`, `gh`, `@playwright/test 1.58.2` (Chromium `1208` / Chrome `145.0.7632.6`), `@axe-core/playwright 4.11.1`, `lighthouse 12.8.2` (via `npx`), `vitest 4.1.12`.
- Not used/unavailable: Firefox/WebKit smoke runs skipped because installed browser revisions (`1538/1589`, `2215/2336/2413`) did not match Playwright `1.58.2`'s expected revisions (`1509`, `2248`). No physical Android phone connected.

## 15. Dependency Versions and Audit Results
- Direct dependencies (`npm ls --depth=0`, exit `0`): `@fontsource/plus-jakarta-sans@5.2.8`, `firebase@13.5.1`, `lucide-react@0.577.0`, `next@16.5.3`, `react@19.3.1`, `react-dom@19.3.1`, `zod@4.6.7`.
- Direct devDependencies: `@axe-core/playwright@4.11.1`, `@firebase/rules-unit-testing@6.0.0`, `@playwright/test@1.58.2`, `@tailwindcss/turbopack@4.3.3`, `@types/node@20.19.43`, `@types/react@19.3.4`, `@types/react-dom@19.3.0`, `eslint@9.39.5`, `eslint-config-next@16.5.3`, `tailwindcss@4.3.3`, `typescript@5.9.3`, `vitest@4.1.12`.
- **Zero new dependencies added** in Master Prompt 01.
- `npm audit --json`: **0 vulnerabilities** (info/low/moderate/high/critical all 0).
- `npm audit --omit=dev --json`: **0 vulnerabilities**.

## 16. Financial Test Results
- `npm run test:unit` (exit `0`, Vitest `4.1.12`): **31 / 31 passed** (`tests/unit/finance.test.ts` 16/16 + `tests/unit/engine.test.ts` 15/15).
- Covers decimal parsing, invalid/overflow rejection, INR Indian grouping, Kolkata month boundaries, transfer conservation, exclusion from income/expense, goal earmarks without double-counting, correction/reversal/duplicate-reversal suppression, negative recorded balance warning, archived history, loan allocation validation, unknown/interest-only payments, loan closure/reversal, member contributions, calendar paid-event linkage, forecast isolation & missing-data debt-free guard, balanced double-entry postings, CSV formula-injection mitigation, `.ics` export, basis points, gold milligrams, and 100-step randomized conservation check.

## 17. Security Rules Test Matrix
- Command: `firebase emulators:exec --only auth,firestore --project demo-offdue "npm.cmd run test:rules"` (exit `0`).
- Result: **35 / 35 passed** (`tests/rules/security.test.ts`) + **72 / 72** checks by `firestore-rules-author` (0 `maximum of 1000 expressions` errors).
- Covers unauthenticated, unapproved, inactive, revoked, cross-workspace, actor/workspace spoofing, invalid event type/amount/overflow/schema version/unknown fields, update/delete/duplicate-ID denials, self-enrollment & role escalation denials, admin-only metadata & no-balance-field checks, malformed postings (>4 / bad side), forged `acceptedAt`, simultaneous distinct writes, loan allocation sum validation, atomic batch `existsAfter()`, bad ref denials, transfer distinct accounts, correction/reversal ref checks, member listing RBAC, catch-all default deny, `eventId` mismatch, `goldDetails` restriction, goal `allocatedPaise` denial, and scenario delete RBAC.

## 18. Multi-Session Synchronization Results
- Tested in Playwright with two independent browser contexts (`1440×900` `admin@demo.offdue.local` + `390×844` `member@demo.offdue.local`) against `demo-offdue` Auth + Firestore emulators.
- Session A income (+₹25,000) & expense (-₹3,500) synced to Session B (`₹21,500.00`).
- Session A transfer (₹2,000) preserved cash (`₹21,500.00`) and unknown-split loan payment (-₹1,000) updated cash (`₹20,500.00`).
- Session B offline expense (-₹100) showed `"1 pending local write"` without hanging, and upon reconnect synced to Session A (`₹20,400.00`).
- Note: Browser simulation with 2 concurrent sessions; 3 physical Android devices remain unverified until cloud provisioning/Prompt 02.

## 19. Playwright Results
- Command: `firebase emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"` (exit `0`, **2 / 2 passed** in `20.8s`).
- Defects caught and fixed during E2E: (1) `await setDoc(...)` hanging offline → fixed with 2.5s queue race + `onLateRejection`; (2) `QuickAddSheet` snapshot race defaulting `accountId` to `""` → fixed via derived defaults; (3) grammar `"write need"` → `"write needs"`; (4) `MoneyFlowSankey` label overlap → cleanly spaced coordinates; (5) Forecast 6+2 grid → balanced 4×2 grid; (6) lazy `next/dynamic` `QuickAddSheet` failing offline → reverted to static import and re-verified!

## 20. Responsive Screenshot Evidence
Stored in `docs/evidence/screenshots/` (100% synthetic data):
- `today-1440-light.png`, `today-1440-dark.png`, `today-390-light.png`
- `money-1440-light.png`, `loans-1440-light.png`, `gold-vault-1440-light.png`
- `family-1440-light.png`, `goals-1440-light.png`, `calendar-1440-light.png`
- `forecast-1440-light.png`, `reports-1440-light.png`, `settings-1440-light.png`, `signin-1440-light.png`
Zero horizontal overflow verified across **all 7 widths**: `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`.

## 21. DevTools Findings
Evidence: `docs/evidence/devtools/authenticated-today.json` (Chrome `145.0.7632.6`, authenticated admin on `demo-offdue` emulator, `http://127.0.0.1:3100/today`):
- LCP: **`240 ms`**
- CLS: **`0.001`**
- Long tasks (`>50 ms`): **`0`** (`[]`)
- DOMContentLoaded: `25 ms`, Load event: `65 ms`
- Active Service Worker: `1` (`http://127.0.0.1:3100/`)
- Console errors: **`0`**, Console warnings: **`0`**, Page errors: **`0`**, Hydration errors: `false`
- Failed requests: `1` benign `net::ERR_ABORTED` on the open Firestore `Listen/channel` stream during test page reload.

## 22. Lighthouse Results
Evidence: `docs/evidence/lighthouse/summary.json` (Lighthouse `12.8.2`, Chrome `145.0.7632.6`, 3 cold runs each on `http://127.0.0.1:3100/signin`, emulator-backed build — **NOT** labeled as authenticated `/today`!):
- **Desktop median** (preset=desktop): Performance **`100`** (runs: 99, 100, 100), Accessibility **`100`**, Best Practices **`100`**, LCP **`756 ms`**, CLS **`0`**, TBT **`0 ms`**.
- **Mobile median** (default Slow 4G + 4× CPU throttling): Performance **`73`** (runs: 72, 73, 78), Accessibility **`100`**, Best Practices **`100`**, LCP **`4184 ms`**, CLS **`0`**, TBT **`446 ms`**.
- Root cause for mobile <90: total size `549 KiB` with `firebase/firestore` + root shell eagerly loaded on `/signin` (`unused-javascript ~236 KiB`, `render-blocking-resources ~450 ms`). Scheduled for targeted optimization in Prompt 02 while keeping offline Quick Add intact.

## 23. Accessibility Results
- `@axe-core/playwright` (`wcag2a`, `wcag2aa`) on `/today`, `/money`, `/gold-vault`: **0 critical / 0 serious violations**.
- Lighthouse Accessibility on `/signin` (mobile & desktop): **`100`**.
- Manual/E2E checks: Escape closes Quick Add dialog, focus trap & restoration implemented in `Modal`, semantic headings/regions/ARIA labels verified in Playwright snapshot, `>=44px` touch targets, `3px` focus-visible rings, reduced-motion media query, screen-reader tables inside SVG charts. Complete manual screen-reader (TalkBack/NVDA) audit remains for Prompt 02.

## 24. Security and Privacy Review
- Secret/credential scan across `src/`, `scripts/`, `tests/`, `public/`, `docs/`: **0 matches**.
- Clean cloud-safe `.next/static/` host leak scan (`127.0.0.1:9099`, `127.0.0.1:8080`): **0 matches**. One non-secret dead fallback literal (`"demo-offdue-api-key"`) exists inside the gated `if (useEmulator)` branch of `src/lib/firebase/config.ts`.
- Live HTTPS check on `https://offdue.vercel.app` (Playwright): `failClosed: true`, `leakedSample: false`, `btnDisabled: true`, `signinHasConfigPending: true`, `consoleErrors: []`.
- `.gitignore` excludes `.env*` (except `.env.example`), `*.pem`, `service-account*.json`, `firebase-adminsdk*.json`, `audit-*.json`, `lint-current.txt`, raw Lighthouse dumps, `test-results/`.
- Public GitHub repo contains synthetic values only.

## 25. GitHub Branch and Commit SHA
- Repository: `https://github.com/Balashanmugam30/Offdue` (public)
- Branch: `feat/offdue-functional-product`
- **Tested application commit SHA**: `bd60e48c96863b4626c52dae09e72b9fe5f4a221` (pushed exit `0`)
- Report/handoff commit follows as a separate docs-only commit on the same branch so the tested application SHA remains distinct.

## 26. Vercel Deployment Details
- Project: `balashanmugam-ss-projects-171c4097/offdue` (free tier, connected to GitHub repo)
- Deployment ID: `dpl_2oF3eQidDT5V62cA5JvtvRR3RYPm` (`READY`)
- Deployment URL: `https://offdue-53kwir4wb-balashanmugam-ss-projects-171c4097.vercel.app` (Vercel Deployment Protection active; `302` unauthenticated, `200` via `vercel curl`)
- Initial alias: `https://offdue.vercel.app` (HTTP `200` verified on `/`, `/signin`, `/today`, `/manifest.webmanifest`, `/sw.js`, and all 3 PNG icons)
- **Important**: Vercel automatically assigned the project's very first deployment to `production`. Future deploys become previews unless `--prod` is specified. It currently runs strictly in safe fail-closed `config-unavailable` mode with zero Firebase credentials or emulator vars. Do NOT treat this as production release.

## 27. Firebase Cloud Configuration Status
- Account authenticated: `harshabala47@gmail.com` (`firebase 15.14.0`).
- Existing projects: 7 unrelated projects; **no dedicated Offdue project exists**.
- Cloud provisioning (`asia-south1` Mumbai, Spark plan, Google Auth provider, Firestore rules deploy, initial admin/member UID documents) is **BLOCKED** pending owner confirmation of desired project ID, OAuth consent brand/support email, and actual Google UID(s).

## 28. Complete Acceptance Gate Table (`A01`–`D17`)

| Gate | Expected | Implementation / Verification | Result | Evidence | Remaining Action |
|---|---|---|---|---|---|
| A01 | Existing project recovery | Recovered existing directory, preserved Phase 1A report & `.git` | PASS | Git history, `README.md`, `report.md` | None |
| A02 | Valid runtime & deps | Node `24.24.0`, npm `11.21.3`, JDK `25.0.5.1+2`, `npm ls --depth=0` exit 0 | PASS | Section 15 | None |
| A03 | Firebase initialization | Fail-closed `config.ts`, singleton `client.ts`, emulator/cloud separation | PASS | `src/lib/firebase/` | Add cloud env vars post-provisioning |
| A04 | Google authentication | Popup + redirect option, error handling, emulator-gated helper | PASS | `src/lib/firebase/auth.ts`, Playwright | Cloud OAuth verification (Prompt 02 / D16) |
| A05 | Private membership & guard | 8-state auth machine, no flash before auth, UID membership | PASS | `auth-provider.tsx`, E2E test 1 | None |
| A06 | Restrictive Firestore rules | Default-deny v2 rules, immutable ledger, strict schemas, RBAC | PASS | `firestore.rules`, 35/35 + 72/72 | Deploy to cloud post-provisioning |
| A07 | Realtime synchronization | `onSnapshot` metadata (`fromCache`, `hasPendingWrites`), cleanup | PASS | `repository.ts`, E2E test 2 | None |
| A08 | Offline pending & reconnect | Persistent multi-tab cache, 2.5s queue race, `onLateRejection`, static QuickAdd | PASS | E2E test 2 (`1 pending local write` -> `20,400.00`) | Physical Android test (Prompt 02) |
| A09 | Stable event ID & retry | Caller-generated UUID, read-back equality check, no overwrite | PASS | `repository.ts`, rules test 17 | None |
| A10 | Cache privacy & sign-out | Pending-write warning, listener stop, `terminate` + `clearIndexedDbPersistence` | PASS | `client.ts`, `auth-provider.tsx`, E2E | None |
| B01 | Integer-paise engine | `BigInt`-checked paise, bps, mg, deterministic replay | PASS | `src/lib/finance/`, 31/31 unit | None |
| B02 | Accounts & opening balance | Atomic `writeBatch`, archive preserves history, no mutable balance | PASS | `money-view.tsx`, `account-detail-view.tsx`, rules test 25 | None |
| B03 | Income & expenses | Standard + custom categories, expected vs actual, negative flag | PASS | `quick-add-sheet.tsx`, `engine.test.ts` | None |
| B04 | Transfers & conservation | Neutral to income/expense/cash, distinct accounts enforced | PASS | Rules test 27, E2E transfer check | None |
| B05 | Transaction history | 7 filters + search + audit toggle + detail page | PASS | `money-view.tsx`, `transaction-detail-view.tsx` | None |
| B06 | Corrections & reversals | Append-only replacement `correction` & `reversal`, dup-reversal guard | PASS | `transaction-detail-view.tsx`, `engine.test.ts` | None |
| B07 | Household budget | Recurring obligations separate from actual paid | PASS | `family-view.tsx`, `engine.ts` | None |
| B08 | Family contributions | Household profiles separate from logins, neutral funding gap | PASS | `family-view.tsx`, `family-member-detail-view.tsx` | None |
| B09 | Quick Add | All 7 actions, accessible bottom sheet, static offline-safe | PASS | `quick-add-sheet.tsx`, E2E | None |
| B10 | Financial invariant tests | 31/31 unit + boundary + 100-step randomized conservation | PASS | `tests/unit/` | None |
| C01 | Loan management | 7 types, unknown fields preserved, status distinctions | PASS | `loans-view.tsx`, `loan-detail-view.tsx` | None |
| C02 | Principal/interest/fee split | Validated sum, unallocated preserved, no negative principal | PASS | `validation.ts`, rules test 24, E2E | None |
| C03 | Loan history & closure | Separate % closed vs % principal, admin verified closure | PASS | `loan-detail-view.tsx`, `engine.test.ts` | None |
| C04 | Gold Vault | Dedicated workspace, champagne-gold accents, mg weights | PASS | `gold-vault-view.tsx`, screenshot | Custom icons in Prompt 02 |
| C05 | Gold interest & redemption | Reserve vs actual interest vs verified lender quote | PASS | `gold-loan-detail-view.tsx`, `engine.test.ts` | None |
| C06 | Savings & education goals | Earmark model, up to 12 milestones, optional buffers | PASS | `goals-view.tsx`, `goal-detail-view.tsx` | None |
| C07 | Payment calendar | Monthly grid, agenda, paid-event linkage, `.ics` export | PASS | `calendar-view.tsx`, screenshot | None |
| C08 | Forecasting | Multi-scenario, saved planning objects, no fake debt-free date | PASS | `forecast-view.tsx`, screenshot | None |
| C09 | Reports & CSV export | Drill-down accordion, charts, formula-safe CSV | PASS | `reports-view.tsx`, E2E download | None |
| C10 | Advanced financial tests | Loans, gold, milestones, forecast, CSV injection, `.ics` | PASS | `tests/unit/engine.test.ts` | None |
| D01 | All 18 functional routes | All 18 destinations implemented, direct nav & refresh work | PASS | Build output (23 routes), E2E | None |
| D02 | Responsive navigation | Desktop 10-link sidebar, mobile 5-slot nav + More sheet | PASS | `app-shell.tsx`, screenshots | None |
| D03 | Light & dark appearance | Anti-flash theme script, persistent switch | PASS | `today-1440-light.png`, `today-1440-dark.png` | Motion polish (Prompt 02) |
| D04 | PWA foundation | Valid manifest, 192/512/maskable PNGs, shell-only SW | PASS | `manifest.ts`, `public/sw.js`, live HTTPS 200 | Physical Android install (Prompt 02) |
| D05 | Comprehensive rules tests | 35/35 Vitest + 72/72 rules-author checks | PASS | `tests/rules/security.test.ts` | None |
| D06 | Multi-session sync | 2 independent Playwright contexts + offline/reconnect sync | PASS | E2E test 2 | 3 physical phones (Prompt 02) |
| D07 | Playwright functional | 2/2 passed (exit 0) covering full flows & edge cases | PASS | `tests/e2e/offdue.spec.ts` | None |
| D08 | Responsive verification | 7 widths (`320`–`1440px`), 0 horizontal overflow | PASS | E2E + 13 screenshots | None |
| D09 | DevTools diagnostics | LCP `240 ms`, CLS `0.001`, 0 long tasks, 0 errors | PASS | `docs/evidence/devtools/authenticated-today.json` | None |
| D10 | Lighthouse | Desktop Perf `100`; Mobile Perf `73` (A11y `100`, BP `100`) | CONDITIONAL | `docs/evidence/lighthouse/summary.json` | Optimize mobile cold-load JS/CSS (Prompt 02) |
| D11 | axe & manual a11y | 0 critical/serious on `/today`, `/money`, `/gold-vault` | PASS | E2E + Lighthouse A11y `100` | TalkBack/NVDA check (Prompt 02) |
| D12 | Dependency & security review | `0` vulns full & prod, `0` secrets, `0` host leaks | PASS | Section 15 & 24 | None |
| D13 | Production build | Clean build exit `0`, 23 routes compiled | PASS | Clean build log | None |
| D14 | GitHub checkpoint | Pushed `feat/offdue-functional-product` at `bd60e48c...` | PASS | `origin` push exit `0` | Owner PR/merge decision |
| D15 | Vercel deployment | `dpl_2oF3eQidDT5V62cA5JvtvRR3RYPm`, `https://offdue.vercel.app` HTTP `200`, fail-closed | PASS | Section 26 + Playwright live check | Add cloud env vars post-provisioning |
| D16 | Firebase cloud config/auth | No Offdue project exists yet; awaits owner confirmation | BLOCKED | Section 27 | Owner creates/approves project ID, OAuth, UIDs |
| D17 | Docs & evidence | Updated README, AGENTS, ARCHITECTURE, DECISIONS, DESIGN_SYSTEM, ROADMAP, report.md, MASTER_02_HANDOFF | PASS | Repository files | None |

## 29. Known Limitations
1. Firebase cloud project, live Google sign-in, deployed `firestore.rules`, and live 3-phone Android sync are not provisioned/tested yet.
2. Mobile Lighthouse cold-load median Performance on `/signin` is `73` (Slow 4G + 4× CPU) due to eager Firebase SDK download/parse and font CSS.
3. Firefox/WebKit smoke checks were skipped due to Playwright browser version mismatch on host.
4. Firestore rules cannot enforce arbitrary aggregate balance constraints or prevent concurrent offline overspend; offline cached membership cannot prove remote revocation until reconnect; remote wipe is not supported.
5. Encrypted full backup/restore, custom brand logo/icons/illustrations, and full `M01`–`M18` choreography belong to Master Prompt 02.

## 30. Owner Actions Required
1. **Confirm Firebase Spark project provisioning**: approve creating a dedicated Offdue Firebase project (e.g., `offdue-family`) on the Spark free plan with Firestore Standard edition in `asia-south1` Mumbai (zero Blaze/paid services).
2. **Enable Google Sign-In OAuth consent**: provide the support email / OAuth brand display name in Firebase Console (never paste passwords/tokens in chat) and add exact authorized domains (`localhost`, `offdue.vercel.app`).
3. **Bootstrap workspace & family UIDs**: sign in once to capture each approved Google UID, then create `workspaces/home` and `workspaces/home/members/{uid}` (`role: "admin"` for Bala, `role: "member"` for approved family logins) in Firebase Console or via `scripts/bootstrap-workspace.mjs`.
4. **Configure Vercel public environment variables** (`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_OFFDUE_WORKSPACE_ID`) with NO emulator variables, then redeploy.
5. **Review & authorize Master Prompt 02** (after Vesper reviews this report and commit `bd60e48c96863b4626c52dae09e72b9fe5f4a221`).

## 31. Remaining Prompt 02 Scope
Final original Offdue logo & animated mark (`M03`), custom app/category/jewellery icons, empty-state illustrations, full Botanical Luminescence lighting & `M01`–`M18` motion choreography, simple/detailed visual refinement, mobile Lighthouse >=90 optimization (keeping offline Quick Add!), encrypted recoverable full backup & restore + recovery drills, final family onboarding, physical 3-Android-phone verification, production promotion, and final release documentation.
