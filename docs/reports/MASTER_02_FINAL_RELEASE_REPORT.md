# Offdue — Master Prompt 02 Final Release Report

**Version:** `1.0.0-rc1` (Botanical Luminescence Release Candidate)  
**Branch:** `feat/offdue-final-release` (forked from verified Master Prompt 01 baseline `7ba0cfd12fd793dd8ebbd8995daea9f4cca3e54d`)  
**Tested application SHA:** `a1f1fc1407eea351f1968fd7d42e268310b84967`  
**Vercel preview deployment:** `dpl_6qvMA1919oJtEd4dQWdNh5q2fFc7` (**READY**, preview only — production `dpl_3tGkLAqiYpwS5bomaRzRdgFR9Thp` preserved)  
**Preview URL:** https://offdue-gfqlalw3e-balashanmugam-ss-projects-171c4097.vercel.app  
**Inspector URL:** https://vercel.com/balashanmugam-ss-projects-171c4097/offdue/6qvMA1919oJtEd4dQWdNh5q2fFc7  
**Overall release verdict:** **CONDITIONAL** (all local design, motion, icon/illustration, rules-hardening, encrypted backup/restore, 3-session sync, cross-browser E2E, dependency audit, clean cloud-safe build, GitHub push, and fail-closed Vercel preview checks **PASS**; final cloud production use remains **BLOCKED** pending owner-approved Firebase Spark `asia-south1` provisioning, real member UID enrollment, Vercel env vars, and physical verification across the 3 Android phones; local mobile `/signin` Lighthouse score also remains below the `90` target — documented candidly below).

> Zero real family financial data, emails, UIDs, account numbers, passwords, tokens, or private backups exist in this public repository, fixtures, screenshots, logs, or reports.

---

## 1. Executive Summary of Delivered Work

- **Checkpoint A — Botanical Luminescence Design System & Original Identity:**
  - Refined 3-layer CSS tokens (`primitive → semantic → component`), deep-forest hero material (`--forest-material`) with botanical contour SVG, champagne-gold Gold Vault surfaces (`--gold-gradient`), obsidian-forest dark mode, WCAG AA warning contrast boost (`#7d4a00`, >6.5:1 on `#fbf2e1`), balanced 3-col desktop `.detail-grid`, top-right card badge alignment (`minmax(296px, 1fr)`), browser surface theming (`::selection`, `caret-color`, thin scrollbars).
  - Final original brand identity (`public/icons/icon.svg`, `public/brand/offdue-mark*.svg`, `offdue-wordmark-*.svg`, `docs/design/BRAND_GUIDELINES.md`), 2× supersampled anti-aliased PNGs (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) via `scripts/generate-pwa-icons.mjs`.
  - 22 original 24×24 domain SVG icons (`src/components/icons/category-icons.tsx`), 5 champagne-gold dimensional jewellery illustrations (`jewellery-illustrations.tsx`: chain, ring, earrings, bracelet, other), and 10 geometric botanical empty/milestone illustrations (`empty-illustrations.tsx`).
  - All 18 protected destinations preserved and visually upgraded; `/signin` and `/unauthorized` converted to lightweight standalone `.auth-stage` shells (zero dashboard sidebar, `QuickAddSheet`, or chart engine on auth routes).
- **Checkpoint B — Signature Motion System (`M01`–`M18`):**
  - All 18 approved interactions implemented via pure CSS, Web Animations, crisp SVG, and small React hooks (zero heavy `motion` / `echarts` bundles added). Full matrix documented in [docs/design/MOTION_INVENTORY.md](../design/MOTION_INVENTORY.md).
  - Optional Android haptics toggle (`src/lib/preferences.ts` + Settings UI) firing restrained single pulses on verified completions only; `M17` `document.startViewTransition` crossfade preserving anti-flash bootstrap and privacy masks.
  - `QuickAddSheet` kept **statically imported** (avoiding Master 01's lazy-load offline regression), upgraded with grab handle, custom `DomainIcon` tiles, unsaved-change discard prompt, and fixed stale-category reset bug on action switching/presets.
- **Checkpoint C — Financial Hardening, Security Rules, Encrypted Backup & Onboarding:**
  - Delegated `firestore.rules` hardening to `firestore-rules-author` (104/104 scratch checks + **40/40** Vitest emulator tests, zero `maximum of 1000 expressions` errors):
    - Normalized `workspaces/{workspaceId}/goals/{goalId}/milestones/{milestoneId}` subcollection so **every** milestone is individually rules-validated (`paidEventId` `existsAfter()`, stricter date, delete admin-only); wired into `auth-provider.tsx` and `goal-detail-view.tsx`.
    - `correction` `replacementType` + required target refs (`accountId`, `toAccountId`, `loanId`, `goalId`) on both normal and correction events.
    - Balanced double-entry `postings` (`debit == credit > 0`, `<= 4` entries) enforced inside rules.
    - Loan closure requires `status == 'closed' && verificationStatus == 'verified' && closureDate != '' && closureNote.trim().size() > 0`.
    - Stricter RE2 calendar date regex rejecting `02-30`, `02-31`, `04-31`, `06-31`, `09-31`, `11-31`, `00`/`13+` months, and `00`/`32+` days (exact Feb 29 leap-year check retained in app Zod).
  - Defensive engine anomaly flags (`schema-anomaly-review` sets `syncState: "reconciliation-required"`, `reversal-of-correction`, and principal overpayment review when concurrent payments push principal `< 0`).
  - Genuine client-side **encrypted full backup (`formatVersion: 2`)** (`src/lib/security/backup.ts` + `src/components/ui/backup-restore-panel.tsx`): Web Crypto `PBKDF2-SHA256` (`310,000` iterations), unique random salt & 96-bit IV, `AES-256-GCM` with AAD metadata binding, strict Zod validation, pending-write warnings, dry-run conflict preview (never overwriting append-only history), and owner recovery CLI guide `scripts/restore-backup-admin.mjs`.
  - Guided 5-step family onboarding checklist (`src/components/ui/onboarding-sheet.tsx`) on empty `/today` — strictly separate from synthetic demo fixtures.
  - **Cloud Firebase provisioning (`asia-south1`, Spark):** Still **BLOCKED** pending explicit owner confirmation of project ID, OAuth consent support email, and real member UIDs. Zero unrelated projects modified.
- **Checkpoint D — Performance, Cross-Browser QA, Audits, Push & Preview:**
  - Recovered Playwright Firefox (`146.0.1`) and WebKit (`26.0`) browsers alongside Chromium (`1208`).
  - Split `auth-provider.tsx` and `signin-view.tsx` to lazy-load Firebase Auth/Firestore via explicit `ensureAuthBooted()` (client perf hint `offdue-has-session` / `offdue-redirect-pending` only — **never** used for authorization!), switched `@fontsource/plus-jakarta-sans` to `latin-400..700.css`, simplified `.auth-backdrop-light` to a single radial gradient, and added `min-height: 480px` on `.page-card[aria-busy="true"]` (restoring authenticated `/today` **CLS `0.001`**).
  - Replaced async `taskkill` with `spawnSync` in `run-e2e.mjs` and `run-perf-suite.mjs` (eliminating `EADDRINUSE` between chained runs).
  - Automated **3-session live sync** (`admin`, `member`, `member-b`), offline pending queue + reconnect sync to A & C, normalized milestone creation, encrypted backup download + wrong-password failure + dry-run preview, 7 responsive widths (`320–1440px`), and axe-core WCAG 2.0/2.1 A/AA across 5 routes.

---

## 2. Verification Summary & Exact Results

| Command / Check | Result | Notes |
| --- | --- | --- |
| `npm.cmd run typecheck` | **PASS** (exit `0`) | Zero TypeScript errors |
| `npm.cmd run lint` | **PASS** (exit `0`) | Zero ESLint errors, zero warnings |
| `npm.cmd ls --depth=0` | **PASS** (exit `0`) | Clean dependency tree (no extraneous/missing deps) |
| `npm.cmd audit --audit-level=low` | **PASS** (**0 vulnerabilities**) | Full dependency audit |
| `npm.cmd audit --omit=dev --audit-level=low` | **PASS** (**0 vulnerabilities**) | Production dependency audit |
| `npm.cmd run test:unit` | **PASS 41/41** (exit `0`) | `finance.test.ts` (16), `engine.test.ts` (16), `backup.test.ts` (9) |
| `firebase.cmd emulators:exec --only auth,firestore --project demo-offdue "npm.cmd run test:rules"` | **PASS 40/40** (exit `0`) | Plus 104/104 `firestore-rules-author` C1 checks, 0 `LIMIT1000` errors |
| `firebase.cmd emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"` | **PASS 4/4** (exit `0`, 1.2m) | Chromium (2/2 full matrix: 3-session sync, backup round-trip, milestone, offline, 7 widths, 5-route axe-core) + Firefox `146.0.1` smoke (1/1) + WebKit `26.0` smoke (1/1) |
| DevTools authenticated `/today` (Chrome `145.0.7632.6`) | **PASS** | Final post-fix run: **CLS `0.001`**, LCP `1808 ms` (cold post-restart), long tasks `[52, 87]` ms, **0 console errors, 0 warnings, 0 page errors, 1 active SW**, `hydrationErrors: false` |
| Lighthouse `12.8.2` (`/signin`, 3 cold runs each) | **PARTIAL / OPEN PERF GAP** | Mobile median **Perf `61`**, **A11y `100`**, **BP `100`**, LCP `3860 ms`, CLS `0`, TBT `1768 ms` (`57, 73, 61`); Desktop median **Perf `79`**, **A11y `100`**, **BP `100`**, LCP `862 ms`, CLS `0`, TBT `443 ms` (`79, 91, 76`). See §3 for exact root cause and honest deviation note. |
| Clean cloud-safe `npm.cmd run build` | **PASS** (exit `0`) | `23/23` routes compiled (Next.js `16.5.3` Turbopack); **0** emulator-host or secret leaks in `.next/static/` |
| Secret / personal-email scan | **PASS** | 0 secrets/tokens/keys/new emails in `src`, `tests`, `scripts`, `docs`, `public` |
| GitHub push (`origin/feat/offdue-final-release`) | **PASS** (exit `0`) | App SHA `a1f1fc1407eea351f1968fd7d42e268310b84967` (no force-push) |
| Vercel preview (`dpl_6qvMA1919oJtEd4dQWdNh5q2fFc7`) | **PASS (fail-closed)** | `READY` (Git-connected auto-preview matching exact SHA `a1f1fc1`), Vercel envs `[]` (`hiddenProductionEnvCount: 0`); `web_fetch_vercel_url` confirmed HTTP `200` on `/signin` (`Calm clarity`, `Config pending`, zero emulator UI/hosts), `/manifest.webmanifest`, and `/sw.js` (`offdue-shell-v2`). Note: local `vercel.cmd` CLI returned `"Not authorized"` (expired CLI token); Vercel MCP verified live state cleanly. |

---

## 3. Lighthouse Comparison (Master 01 vs Master 02) & Honest Performance Analysis

| Metric (`/signin`, 3 cold runs) | Master 01 Baseline | Master 02 Final Measured (`task-717`) | Target | Status |
| --- | --- | --- | --- | --- |
| Mobile Perf (median) | `73` | **`61`** (`57, 73, 61`) | `>= 90` | **UNMET** |
| Mobile LCP (median) | `4184 ms` | **`3860 ms`** *(improved -324 ms)* | `<= 2500 ms` | **UNMET** |
| Mobile TBT (median) | `446 ms` | **`1768 ms`** | `<= 200 ms` | **UNMET** |
| Mobile CLS (median) | `0` | **`0`** | `<= 0.1` | **PASS** |
| Desktop Perf (median) | `100` | **`79`** (`79, 91, 76`) | `>= 90` | **UNMET** |
| Accessibility (Mobile & Desktop) | `100` | **`100`** | `>= 95` | **PASS** |
| Best Practices (Mobile & Desktop) | `100` | **`100`** | `>= 95` | **PASS** |

**Exact diagnosed root causes (from `mobile-run-1.json` & `desktop-run-1.json`):**
1. **`gapi_iframes` (34.9 KB) and `firebase/auth` (37.9 KB) were successfully removed** from `/signin`'s initial load via `ensureAuthBooted()`.
2. **`18yada3hhah6v.js` (`161.9 KB`, `@firebase/firestore`) is still statically preloaded in `.next/server/app/signin.html`** by Turbopack because sibling routes share the client layout graph (`scripting: 1 ms`, `total: 78 ms` — minor CPU impact, main byte weight contributor).
3. **Primary TBT spike (`Unattributable` `other`: `3,302 ms` mobile vs `428 ms` in Master 01; `633 ms` desktop long task with `scripting=2 ms`):** caused by software CPU rasterization (`--disable-gpu` headless Chrome 145) over `.auth-backdrop-light`'s 3 overlapping full-viewport radial gradients + SVG animations. I simplified `.auth-backdrop-light` to a single lightweight radial gradient afterward; the post-restart Lighthouse rerun stalled inside `npx lighthouse@12.8.2` (cancelled cleanly after ~3 minutes) and **was not re-scored**, so the `task-717` numbers above are reported honestly as measured without fabricating post-CSS scores. Re-running Lighthouse directly against the deployed cloud Vercel HTTPS origin (or a physical Android phone) is recommended once Firebase is provisioned.

---

## 4. Complete 48-Gate Acceptance Matrix (`A01`–`D12`)

### Checkpoint A — Botanical Luminescence, Identity & Workspaces
| Gate | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| A01 | Baseline docs & 18 destinations inspected/preserved | **PASS** | All 18 routes verified in Next.js build (`23/23` prerendered/partial) |
| A02 | 3-layer token system & dark obsidian-forest palette | **PASS** | `src/app/globals.css`, `docs/design/DESIGN_SYSTEM.md` |
| A03 | Ambient lighting, deep-forest hero & champagne gold | **PASS** | `today-1440-light.png`, `today-1440-dark.png`, `gold-vault-1440-dark.png` |
| A04 | Typography (`Plus Jakarta Sans` latin, tabular INR, >=44px targets) | **PASS** | `src/app/layout.tsx`, `latin-400..700.css`, 0 overflow |
| A05 | Final original brand identity, lockups & 2× PNG icons | **PASS** | `public/brand/*`, `public/icons/*`, `BRAND_GUIDELINES.md` |
| A06 | 22 original custom domain/category SVG icons | **PASS** | `src/components/icons/category-icons.tsx` |
| A07 | 5 dimensional champagne-gold jewellery illustrations | **PASS** | `src/components/icons/jewellery-illustrations.tsx` |
| A08 | 10 original geometric botanical empty-state illustrations | **PASS** | `src/components/icons/empty-illustrations.tsx` |
| A09 | `Today`, `Money`, `Loans`, `Loan detail` transformed | **PASS** | Verified via E2E screenshots (`today-*`, `money-*`, `loans-*`) |
| A10 | `Gold Vault` & `Gold detail` visually distinctive | **PASS** | `gold-vault-1440-{light,dark}.png`, `gold-detail-1440-light.png` |
| A11 | `Family`, `Goals`, `Calendar`, `Forecast`, `Reports`, `Settings` | **PASS** | Verified via E2E screenshots (`family-*`, `goals-*`, `calendar-*`, `forecast-*`, `reports-*`, `settings-*`) |
| A12 | Standalone lightweight `/signin` & `/unauthorized` | **PASS** | `signin-1440-light.png`, live preview HTML verified fail-closed |

### Checkpoint B — Signature Motion System (`M01`–`M18`)
| Gate | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| B01 | Shared motion tokens & reduced-motion collapse | **PASS** | `--dur-fast/std/layout/brand`, `@media (prefers-reduced-motion: reduce)` |
| B02 | M01 shared nav indicator (sidebar + mobile bottom nav) | **PASS** | `src/components/app-shell.tsx`, `.nav-indicator` |
| B03 | M02 layout transitions & M03 non-blocking brand intro | **PASS** | `src/components/brand-mark.tsx` (once per launch) |
| B04 | M04 authoritative animated numerals (SR-safe, mask-safe) | **PASS** | `src/components/ui/money-value.tsx` |
| B05 | M05 interactive accessible charts + SR tables | **PASS** | `src/components/ui/charts.tsx` |
| B06 | M06 Quick Add bottom sheet (static offline import, unsaved prompt) | **PASS** | `src/components/quick-add-sheet.tsx`, offline E2E PASS |
| B07 | M07 stable row insertion & M08 inline/persistent feedback | **PASS** | `.row-enter`, `aria-live` toasts, rejected-write card |
| B08 | M09 loan expansion/detail & M10 Gold Vault spotlight | **PASS** | `SpotlightCard`, direct `<Link>` history preserved |
| B09 | M11 honest progress bars & M12 directional calendar slide | **PASS** | `calendar-view.tsx` (`cal-slide-next/prev`), no fake % |
| B10 | M13 Money Flow Sankey highlight & M14 Forecast chart | **PASS** | `charts.tsx`, `forecast-view.tsx` (no fake debt-free dates) |
| B11 | M15 report accordion & M16 desktop-only pointer spotlight | **PASS** | `reports-view.tsx`, `spotlight-card.tsx` |
| B12 | M17 theme view-transition, M18 completion ring & optional haptics | **PASS** | `preferences.ts`, `completion-badge.tsx`, `MOTION_INVENTORY.md` |

### Checkpoint C — Hardening, Security, Cloud, Backup & Onboarding
| Gate | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| C01 | Normalized `goals/{goalId}/milestones/{milestoneId}` rules + UI | **PASS** | `firestore.rules`, `goal-detail-view.tsx`, rule test #36, E2E milestone PASS |
| C02 | Correction `replacementType` + required target refs in rules | **PASS** | `firestore.rules`, rule test #38 |
| C03 | Balanced double-entry `postings` enforced in rules | **PASS** | `firestore.rules`, rule test #37 |
| C04 | Verified loan closure evidence enforced in rules | **PASS** | `firestore.rules`, rule test #39 |
| C05 | Stricter calendar date RE2 regex + engine anomaly guards | **PASS** | Rule test #40, `engine.test.ts` (16/16) |
| C06 | Zero Firestore 1,000-expression runtime limit errors | **PASS** | **40/40** Vitest + **104/104** rules-author checks |
| C07 | 3-session live sync (admin + member A + member B) + offline | **PASS** | `tests/e2e/offdue.spec.ts` (₹21,500 → offline ₹100 → ₹20,400 synced to A & C) |
| C08 | Client-side encrypted full backup v2 (`PBKDF2` + `AES-GCM` AAD) | **PASS** | `tests/unit/backup.test.ts` (9/9) + E2E download verified |
| C09 | Dry-run restore verification, tamper & conflict detection | **PASS** | `backup.test.ts` + E2E wrong-password fail & dry-run preview |
| C10 | Dedicated Firebase Spark project (`asia-south1`) provisioned | **BLOCKED** | Awaits owner confirmation of project ID & OAuth email |
| C11 | Real family UID membership bootstrap & live revocation test | **BLOCKED** | Awaits real UIDs after Bala's first cloud Google sign-in |
| C12 | Guided 5-step onboarding checklist (zero demo balances) | **PASS** | `src/components/ui/onboarding-sheet.tsx`, `FAMILY_ONBOARDING.md` |

### Checkpoint D — Performance, Cross-Browser QA, Audits & Release
| Gate | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| D01 | Standalone `/signin` & Firebase lazy boot (no `gapi` on cold load) | **PASS** | `ensureAuthBooted()` verified; `gapi` removed from cold `/signin` |
| D02 | Mobile Lighthouse `/signin` `>= 90` & LCP `<= 2500 ms` | **UNMET** | Measured median `61` / `3860 ms` / TBT `1768 ms` (§3) |
| D03 | Desktop Lighthouse `/signin` `>= 90` & A11y/BP `>= 95` | **PARTIAL** | A11y `100`, BP `100`; Perf median `79` (software-rasterizer variance; post-CSS rerun stalled) |
| D04 | Authenticated `/today` DevTools CLS `<= 0.1` & 0 errors | **PASS** | **CLS `0.001`**, 0 console/page/hydration errors, 1 active SW |
| D05 | Playwright Firefox & WebKit recovered and passing | **PASS** | Firefox `146.0.1` + WebKit `26.0` smoke checks PASS |
| D06 | Full regression (`typecheck`, `lint`, `test:unit`, `test:rules`, E2E) | **PASS** | 0 TS/lint errors, 41/41 unit, 40/40 rules, 4/4 E2E |
| D07 | Responsive `320–1440px` (7 widths) + light/dark inspection | **PASS** | 0 horizontal overflow across all 7 widths; 16 PNGs inspected |
| D08 | axe-core WCAG 2.0/2.1 A/AA (0 critical/serious violations) | **PASS** | 5 routes scanned (`/today`, `/money`, `/gold-vault`, `/loans`, `/settings`) |
| D09 | Dependency integrity & security audits (`npm audit` full & prod) | **PASS** | `npm ls --depth=0` exit `0`, **0 vulnerabilities** (full & prod) |
| D10 | Clean cloud-safe build + `.next/static/` leak scan + secret scan | **PASS** | `23/23` routes, **0** emulator host or secret leaks |
| D11 | GitHub push + matching Vercel preview deploy (fail-closed) | **PASS** | SHA `a1f1fc1`, `dpl_6qvMA1919oJtEd4dQWdNh5q2fFc7` `READY`, envs `[]` |
| D12 | Physical verification on 3 Android phones & final prod promotion | **BLOCKED** | Not performed (requires owner devices + live cloud Firebase) |

---

## 5. Exact Owner Actions Required Before Live Family Production Use

1. **Firebase Spark project (`asia-south1` Mumbai):** Confirm exact project ID (preferred `offdue-family`), display name (`Offdue`), and Google OAuth consent support email. Keep on **Spark free plan** (no Blaze, no Cloud Functions, no paid storage).
2. **Provisioning & Rules Deploy:** Enable Google Sign-In, register Web App, add exact Authorized Domains (`offdue.vercel.app` + approved preview host, no wildcards), and deploy `firestore.rules` via [docs/operations/FIREBASE_PROVISIONING.md](../operations/FIREBASE_PROVISIONING.md).
3. **Vercel Public Env Vars:** Add public Firebase web config + `NEXT_PUBLIC_OFFDUE_WORKSPACE_ID=home` in Vercel project `offdue` (never add `NEXT_PUBLIC_USE_FIREBASE_EMULATOR` or emulator hosts), then redeploy & promote preview to production only after sign-in + revocation pass.
4. **Member Enrollment:** Share real authenticated UIDs privately (never in GitHub!) and create `workspaces/home/members/{uid}` via `scripts/bootstrap-workspace.mjs` or Firebase Console per [docs/operations/FAMILY_ONBOARDING.md](../operations/FAMILY_ONBOARDING.md).
5. **Physical Android Verification & Live CWV:** Install on the 3 family Android phones, verify offline Quick Add, redirect sign-in, encrypted backup download/restore, and re-run Lighthouse/Web Vitals against the real deployed HTTPS domain.
6. **Optional CLI Refresh:** Local `vercel.cmd` returned `"Not authorized"` (Vercel MCP worked cleanly); run `vercel login` locally only if you want direct CLI deploys.
