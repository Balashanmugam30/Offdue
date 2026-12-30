# Offdue project instructions

## Approved scope
- **Completed**: Phase 1A + Master Prompt 01 (`bd60e48c96863b4626c52dae09e72b9fe5f4a221`) + Master Prompt 02 (`a1f1fc1407eea351f1968fd7d42e268310b84967`) + **Signature Edition `1.0.0`** (`27c8900502ec1f67394789d5d8516e7c30171276` on `feat/offdue-final-release`, **live production** `dpl_977ExGcaTrdfYwCKnm6LvfVrh3Lr` at `https://offdue.vercel.app`):
  - Sculpted `od` botanical monogram (`S01`) + 2× supersampled icons, **44** custom animated SVG icons (`OFFDUE_ICON_REGISTRY`, `S05`), 5 jewellery illustrations, 10 empty-state illustrations (**59** original vector assets).
  - `motion` `15.0.3` spring physics (`S01`–`S24`), floating forest desktop rail (`236↔76px`, `layoutId`, tooltips, 10 routes in `<nav>`), opaque floating botanical mobile bottom dock (`Today · Money · [+] · Loans · Family`), family-friendly unconfigured copy, and `Install Offdue` PWA control.
  - Hardened Firestore rules (**40/40**, unchanged), encrypted backup v2 (`PBKDF2-SHA256` 310k + `AES-256-GCM` AAD) + isolated recovery drill (**42/42** unit tests), **4/4** cross-browser E2E + 3-session sync + 5-route `axe-core` (0 violations), DevTools `/today` LCP `352 ms` / CLS `0.0232` / 0 long tasks, clean cloud-safe build (`23/23`).
  - Dedicated Firebase Spark project **`offdue-family`** created & Web App **`Offdue Web`** registered; all **5/5** public `NEXT_PUBLIC_*` env vars configured on Vercel (0 emulator vars); `/signin` verified HTTP `200` **`Cloud ready`**.
- **Pending external owner actions (~3 min)**: Enable Firestore Standard (`asia-south1`, Spark free) & Google Sign-In + Authorized Domain `offdue.vercel.app` in Firebase Console, run `firebase deploy --only firestore:rules --project offdue-family`, enroll `workspaces/home` + approved member UIDs, and verify install/offline across 3 physical Android phones.
- Fernly Project Dashboard by Code and Chill is the structural visual reference; original implementation only — never copy third-party source/assets without verified permission. Tokens are in `docs/design/DESIGN_SYSTEM.md`.
- Repository `https://github.com/Balashanmugam30/Offdue` is currently **public** (source pushing authorized). NEVER add real family finance data, emails, UIDs, Firebase API key literals, account identifiers, balances, private screenshots, or credentials to source, fixtures, logs, screenshots, or reports. Synthetic values only.
- No paid services, Blaze billing, public household creation, client self-enrollment, broad rules, Cloud Functions, cloud receipt storage, Docker, or second sync database without explicit owner approval.

## Correctness and security
- Money is integer paise (`BigInt`-checked); interest rates are basis points; gold weights are integer milligrams. Reject unsafe/ambiguous inputs.
- Immutable append-only `ledgerEvents` only; corrections and reversals append new events. `occurredDate` (`Asia/Kolkata`) differs from server `acceptedAt`.
- Membership is server-authorized by an active UID document in `workspaces/{workspaceId}/members/{uid}`. Never trust client email, workspace ID, or role for authorization. Fail closed. Client writes to `workspaces` and `members` are denied; `ledgerEvents` update/delete are denied.
- Always delegate `firestore.rules` authoring/modification to the `firestore-rules-author` subagent.
- Keep `QuickAddSheet` **statically imported** in `app-shell.tsx` (lazy-loading regressed offline recording).
- Never expose private data before authorization. Service worker (`public/sw.js`) caches ONLY explicit static shell assets (`offdue-shell-v2`) — never auth, API, or Firestore traffic. Persistent Firestore cache clears on sign-out.
- Never leak `demo-*` or `NEXT_PUBLIC_*_EMULATOR_HOST` variables into cloud builds or Vercel deployments.

## Quality and workflow
- Preserve accessible focus, keyboard, reduced-motion, responsive (`320px–1440px`), empty/loading/error/pending/rejected states.
- Never force-push or overwrite remote work. Verify tested/deployed revision match.
- Current reports: root `report.md`, `docs/reports/OFFDUE_FINAL_FAMILY_RELEASE_REPORT.md` (30-item table), `docs/design/MOTION_INVENTORY.md` (`S01`–`S24`), plus preserved `MASTER_02_FINAL_RELEASE_REPORT.md`, `MASTER_01_FUNCTIONAL_PRODUCT_REPORT.md`, `docs/MASTER_02_HANDOFF.md`, and `PHASE_01_FOUNDATION_REPORT.md`.
