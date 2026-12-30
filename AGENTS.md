# Offdue project instructions

## Approved scope
- **Completed**: Phase 1A foundation + Master Prompt 01 (functional product, `bd60e48c96863b4626c52dae09e72b9fe5f4a221`) + Master Prompt 02 local release candidate `1.0.0-rc1` (`a1f1fc1407eea351f1968fd7d42e268310b84967` on `feat/offdue-final-release`): Botanical Luminescence lighting, final brand/logo SVGs + 2× supersampled icons, 22 domain icons, 5 jewellery illustrations, 10 empty-state illustrations, `M01`–`M18` motion choreography, hardened Firestore rules (**40/40** including normalized `goals/{goalId}/milestones/{milestoneId}` subcollection, balanced double-entry postings, correction refs, verified loan closure, strict calendar dates), client-side encrypted backup v2 (`PBKDF2-SHA256` 310k + `AES-256-GCM` AAD) & dry-run restore, 5-step guided onboarding, 3-session sync E2E, and Firefox/WebKit smoke tests.
- **Pending external owner gates**: Dedicated Firebase Spark (`asia-south1`) project creation & OAuth setup, real family member UID enrollment, Vercel env vars, cloud E2E/revocation verification, 3-physical-Android-phone install/offline verification, and production-host Lighthouse/CWV re-verification (local `/signin` Lighthouse mobile median `61` / desktop `79` — see `report.md`). No third master implementation phase planned.
- Fernly Project Dashboard by Code and Chill is the structural visual reference; original implementation only — never copy third-party source/assets without verified permission. Tokens are in `docs/design/DESIGN_SYSTEM.md`.
- Repository `https://github.com/Balashanmugam30/Offdue` is currently **public** (source pushing authorized). NEVER add real family finance data, emails, account identifiers, balances, private screenshots, or credentials to source, fixtures, logs, screenshots, or reports. Synthetic values only.
- No paid services, Blaze billing, public household creation, client self-enrollment, broad rules, Cloud Functions, cloud receipt storage, Docker, or second sync database without explicit owner approval.

## Correctness and security
- Money is integer paise (`BigInt`-checked); interest rates are basis points; gold weights are integer milligrams. Reject unsafe/ambiguous inputs.
- Immutable append-only `ledgerEvents` only; corrections and reversals append new events. `occurredDate` (`Asia/Kolkata`) differs from server `acceptedAt`.
- Membership is server-authorized by an active UID document in `workspaces/{workspaceId}/members/{uid}`. Never trust client email, workspace ID, or role for authorization. Fail closed. Client writes to `workspaces` and `members` are denied; `ledgerEvents` update/delete are denied.
- Always delegate `firestore.rules` authoring/modification to the `firestore-rules-author` subagent.
- Firestore rules cannot enforce arbitrary aggregate balance constraints or prevent concurrent offline overspend. Reconciliation, unallocated splits, and pending states must remain explicit.
- Never expose private data before authorization. Service worker (`public/sw.js`) caches ONLY explicit static shell assets — never auth, API, or Firestore traffic. Persistent Firestore cache requires trusted-device policy and clears on sign-out.
- Never leak `demo-*` or `NEXT_PUBLIC_*_EMULATOR_HOST` variables into cloud builds or Vercel deployments.

## Quality and workflow
- Preserve accessible focus, keyboard, reduced-motion, responsive (`320px–1440px`), empty/loading/error/pending/rejected states.
- Run relevant `typecheck`, `lint`, `test:unit`, emulator-backed `test:rules`, Playwright `run-e2e.mjs` (+ axe-core), DevTools diagnostics, Lighthouse, and clean `build` checks. Report exact commands, evidence, failures, and skipped checks; never fabricate results.
- Never force-push or overwrite remote work. Verify tested/deployed revision match.
- Current reports: root `report.md`, `docs/reports/MASTER_02_FINAL_RELEASE_REPORT.md` (with 48-gate table), `docs/design/MOTION_INVENTORY.md`, plus preserved `docs/reports/MASTER_01_FUNCTIONAL_PRODUCT_REPORT.md`, `docs/MASTER_02_HANDOFF.md`, and `docs/reports/PHASE_01_FOUNDATION_REPORT.md`.
