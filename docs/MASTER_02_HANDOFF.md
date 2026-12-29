# Offdue — Master Prompt 02 Continuation Handoff

## 1. Current Architecture & Verified Revision
- **Tested application revision**: `bd60e48c96863b4626c52dae09e72b9fe5f4a221`
- **Repository**: `https://github.com/Balashanmugam30/Offdue` (currently **public** — synthetic data only!)
- **Branch**: `feat/offdue-functional-product`
- **Vercel project**: `balashanmugam-ss-projects-171c4097/offdue` (free tier)
- **Initial Vercel deployment**: `dpl_2oF3eQidDT5V62cA5JvtvRR3RYPm`
  - URL: `https://offdue-53kwir4wb-balashanmugam-ss-projects-171c4097.vercel.app` (Vercel Deployment Protection active)
  - Alias: `https://offdue.vercel.app` (HTTP 200; safe fail-closed `config-unavailable` state; no emulator vars; no cloud Firebase configured yet)
  - Note: Vercel automatically assigns a project's very first deployment to `production`; future branch deploys become previews unless `--prod` is passed. Do NOT treat this as a live production release.
- **Stack**: Next.js `16.5.3` App Router (Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.3`, Firebase Web SDK `13.5.1`, Zod `4.6.7`, Vitest `4.1.12`, `@firebase/rules-unit-testing` `6.0.0`, `@playwright/test` `1.58.2`, `@axe-core/playwright` `4.11.1`, Lucide `0.577.0`, self-hosted `@fontsource/plus-jakarta-sans` `5.2.8`.
- **Firebase cloud status**: **NOT YET PROVISIONED.** Account `harshabala47@gmail.com` has 7 unrelated projects and zero Offdue projects. Approved target remains dedicated Spark project, Google Auth, Standard Firestore in `asia-south1` Mumbai, zero paid services.

## 2. Implemented Feature Inventory & Working Routes (All 18 Destinations)
1. `/signin` — Google sign-in (popup + mobile redirect option), strictly gated emulator-only test sign-in panel
2. `/unauthorized` — Unauthorized & revoked account views with UID copy hint & cache-clearing sign-out
3. `/today` (and `/`) — Overview dashboard, recorded cash, earmarked vs unallocated, monthly income/expense, verified debt, planned obligations, surplus/shortfall, loan closure % (separate from principal %), `MoneyFlowSankey`, upcoming dues, recent activity, sync status, rejected-write banner
4. `/money` — Account cards, create account (atomic opening balance, admin), transfer launcher, filterable/searchable transaction history (date range, type, account, category, member, audit toggle), CSV export
5. `/money/accounts/[accountId]` — Derived balance, confirmed vs pending delta, inflow/outflow, account ledger, archive/unarchive (admin)
6. `/money/transactions/[eventId]` — Immutable event detail, balanced postings table, loan allocation split, correction & reversal workflows
7. `/loans` — Active / Closed / Needs-review tabs, verified outstanding principal, closed count %, Gold Vault entry card, Add Loan
8. `/loans/[loanId]` — Principal/interest/fees/unallocated stacked bar, payment history, verified lender closure workflow (admin)
9. `/gold-vault` — Dedicated Gold Vault workspace (champagne-gold tokens), weight in mg (`g` / `sovereign`), estimated reserve vs actual interest vs verified redemption quote
10. `/gold-vault/[loanId]` — Gold pledge detail, update verified redemption quote / reserve / status (admin), record interest-only or settlement payments
11. `/family` — Household profiles (separate from auth logins), expected vs actual contributions, neutral funding gap, recurring budget obligations manager
12. `/family/[memberId]` — Member expected/actual/remaining contribution, assigned obligations, linked events
13. `/goals` — Savings & college fee goals, earmark explanation (total recorded cash vs earmarked vs unallocated)
14. `/goals/[goalId]` — Up to 12 tuition/staged milestones, allocate, withdraw, mark complete
15. `/calendar` — Monthly grid, directional month switching, agenda panel, paid/pending/overdue/unknown-date badges, record payment launcher, `.ics` export
16. `/forecast` — Deterministic multi-scenario engine (Base, Alt income, Extra repay, Savings, Custom), save/delete planning scenarios, `ForecastLineChart`, refuses fabricated debt-free dates when terms missing
17. `/reports` — Month selector, planned vs actual grouped bars, expandable category-to-transaction drill-down accordion, loan stacked bar, family contribution summary, formula-safe CSV exports
18. `/settings` — Account/role, safe sign-out (pending-write warning), light/dark toggle, simple/detailed toggle, visual privacy mask toggle (with honest non-security disclaimer), sync & trusted-device policy, read-only membership list, CSV exports, Prompt 02 encrypted backup notice, app version

## 3. Key Modules & Selector Locations
- Financial primitives: `src/lib/finance/primitives.ts`
- Canonical Schema v1 types: `src/lib/finance/types.ts`
- Zod v4 schemas, allocation check, balanced postings: `src/lib/finance/validation.ts`
- Authoritative deterministic replay engine: `src/lib/finance/engine.ts`
- Isolated multi-scenario forecast engine: `src/lib/finance/forecast.ts`, `src/lib/finance/forecast-types.ts`
- Formula-safe CSV & `.ics` exporters: `src/lib/finance/csv.ts`
- Synthetic-only test fixture: `src/lib/finance/demo-seed.ts`
- Firebase config/client/auth/repository: `src/lib/firebase/{config,client,auth,repository}.ts`
- Auth & realtime state provider: `src/components/auth-provider.tsx`
- Reusable UI: `src/components/app-shell.tsx`, `src/components/quick-add-sheet.tsx`, `src/components/brand-mark.tsx`, `src/components/ui/{money-value,status-badge,modal,charts}.tsx`
- Design tokens: `src/app/globals.css`, `docs/design/DESIGN_SYSTEM.md`
- Brand assets: `public/icons/{icon.svg,icon-192.png,icon-512.png,icon-maskable-512.png}` (generated by `scripts/generate-pwa-icons.mjs`)
- Security rules: `firestore.rules` (authored by `firestore-rules-author`; always delegate future edits to that subagent!)
- Owner-controlled bootstrap helper: `scripts/bootstrap-workspace.mjs`

## 4. Motion Reference Mapping (Ready for Prompt 02)
- `M01` shared nav indicator → `SidebarNav` in `src/components/app-shell.tsx`
- `M02` layout transitions → `.grid`, `.grid-3`, `.section-grid` in `src/app/globals.css`
- `M03` brand opening animation → `src/components/brand-mark.tsx`
- `M04` animated numerals → `src/components/ui/money-value.tsx`
- `M05` / `M13` / `M14` interactive charts / Money Flow / Forecast → `src/components/ui/charts.tsx` (currently lightweight accessible SVG; may upgrade selectively to modular ECharts)
- `M06` transaction bottom sheet → `src/components/quick-add-sheet.tsx` + `src/components/ui/modal.tsx` (keep static import so offline Add always works!)
- `M07` transaction insertion → `.dues` lists in `today-view.tsx` and `money-view.tsx`
- `M08` contextual feedback → toast stack in `auth-provider.tsx` / `app-shell.tsx` (may upgrade to Sonner)
- `M09` / `M10` loan & Gold Vault expansion → cards in `loans-view.tsx` and `gold-vault-view.tsx`
- `M11` repayment/savings progress → `.progress-track`/`.progress-fill` in `loans-view.tsx`, `goals-view.tsx`, `goal-detail-view.tsx`
- `M12` calendar transitions → `src/components/pages/calendar-view.tsx`
- `M15` expandable breakdown → `.accordion-item` in `src/components/pages/reports-view.tsx`
- `M16` subtle lighting interaction → `--hero-gradient` / `--gold-gradient` in `src/app/globals.css`
- `M17` theme transition → `themeInitScript` in `src/app/layout.tsx` + `src/lib/preferences.ts`
- `M18` completion feedback → verified closure & goal complete handlers

## 5. Known Limitations & Test Commands
- **No cloud Firebase provisioned yet**: Cloud Google sign-in, live `asia-south1` Firestore rules deployment, and multi-device Android sync across 3 physical phones are untested until owner provisions the Firebase project and approves OAuth consent details.
- **Mobile Lighthouse cold load (`/signin`)**: Median Performance `73` (LCP `4184 ms`, TBT `446 ms`, A11y `100`, BP `100`) under simulated Slow 4G + 4× CPU due to eager root Firebase SDK bundle + font CSS. Desktop median Performance is **`100`** (`LCP 756 ms`, `TBT 0 ms`). Authenticated `/today` DevTools LCP was `240 ms`, CLS `0.001`, 0 long tasks.
- **Browser matrix**: Chromium `1208` verified; installed Firefox/WebKit builds in `%LOCALAPPDATA%\ms-playwright` are newer revisions than `@playwright/test` `1.58.2` expects, so Firefox/WebKit smoke runs were skipped.
- **Runtime requirements**: Node `>=24.12.0 <25` (`24.24.0` tested), npm `11.21.3`, Temurin JDK `25.0.5.1+2` (via `scripts/run-with-tools.ps1` or process-scoped `PATH`/`JAVA_HOME`).
- **Offline limits**: Cached membership cannot prove remote revocation until reconnect; Firestore rules cannot enforce arbitrary household-wide aggregate balances or prevent concurrent offline overspend; remote wipe is not supported.
- **Commands**: `npm run typecheck`, `npm run lint`, `npm run test:unit`, `firebase emulators:exec --only auth,firestore --project demo-offdue "npm run test:rules"`, `firebase emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"`, `npm run build`.

## 6. Explicit Remaining Prompt 02 Scope
1. Final original Offdue logo, animated opening mark (`M03`), final PNG/SVG app icon set.
2. Original category icons, custom jewellery icons, and empty-state illustrations.
3. Full Botanical Luminescence lighting refinement & `M01`–`M18` signature motion choreography + subtle haptics.
4. Complete simple-mode and detailed-mode visual refinement.
5. Encrypted full JSON backup, verified restore workflow, and recovery drills.
6. Provision dedicated Firebase Spark project (`asia-south1`), deploy verified `firestore.rules`, configure Vercel public env vars, add authorized domains, bootstrap Bala's admin UID & family members.
7. Mobile cold-load performance optimization (aiming >=90 mobile Lighthouse Perf while preserving offline Quick Add!).
8. Final family onboarding, physical 3-Android-phone testing & PWA install verification, production promotion, and final release report.
