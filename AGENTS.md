# Offdue project instructions

## Approved scope
- **Completed**: Phase 1A foundation + Master Prompt 01 (Checkpoints A–D): Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9, Tailwind 4.3.3, Firebase Auth & Cloud Firestore (Spark plan target, `asia-south1` Mumbai once provisioned), one allowlisted private family workspace, Android-first PWA, English, light default and optional dark, integer-paise immutable ledger engine, loans/Gold Vault/goals/calendar/forecast/reports, and verified emulator-backed testing.
- **Next scope**: Master Prompt 02 only (final original brand/logo assets, custom category/jewellery icons, empty-state illustrations, full Botanical Luminescence lighting & `M01`–`M18` motion choreography, encrypted full backup & restore + recovery drills, final onboarding, physical Android verification, production performance polish, and production release). Do not begin Prompt 02 without explicit owner instruction.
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
- Current reports: root `report.md`, `docs/reports/MASTER_01_FUNCTIONAL_PRODUCT_REPORT.md`, and continuation handoff `docs/MASTER_02_HANDOFF.md`. Preserve `docs/reports/PHASE_01_FOUNDATION_REPORT.md`.
