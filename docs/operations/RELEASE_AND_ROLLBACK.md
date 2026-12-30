# Release, Preview Verification & Rollback Procedure

## Pre-Release Quality Gates
1. Clean install & dependency integrity: `npm ci`, `npm ls --depth=0`, `npm audit`, `npm audit --omit=dev`.
2. Static analysis: `npm run typecheck` and `npm run lint` (0 errors, 0 warnings).
3. Unit & crypto tests: `npm run test:unit` (financial primitives, engine invariants, encrypted backup/restore).
4. Emulator-backed Firestore rules tests: `firebase emulators:exec --only auth,firestore --project demo-offdue "npm run test:rules"`.
5. Emulator-backed E2E & cross-browser matrix: `OFFDUE_TEST_PORT=3100 firebase emulators:exec --only auth,firestore --project demo-offdue "node scripts/run-e2e.mjs"` (Chromium 3-session sync + Firefox & WebKit smoke).
6. Performance & visual QA: DevTools authenticated `/today` + Lighthouse 3× cold runs mobile & desktop (`/signin` and `/today`), 7 viewports (`320px–1440px`), axe-core WCAG 2.0/2.1 A/AA.
7. Clean cloud-safe production build with **no emulator variables**: `npm run build`, followed by `.next/static/` scan confirming zero `127.0.0.1:9099`, `127.0.0.1:8080`, `NEXT_PUBLIC_USE_FIREBASE_EMULATOR`, or secret literals.

## Safe Deployment Rules
- Push tested branch to GitHub (`origin`) **without force-pushing**.
- Deploy **preview** first to existing Vercel project `balashanmugam-ss-projects-171c4097/offdue`. Never disable Vercel Deployment Protection.
- Never promote to production cloud use until:
  - Dedicated Spark Firebase project (`asia-south1`) is provisioned and verified.
  - Cloud-configured Vercel env vars are verified (zero emulator vars).
  - Real authorized Google sign-in + revocation test passes.
  - Physical Android PWA install/offline verification passes across target devices.

## Rollback Strategy
- **Web app rollback:** In Vercel → Deployments, promote the previous verified ready deployment (`dpl_...`). Keep `.git` history linear; revert offending commits with `git revert` rather than force-pushing.
- **Firestore rules rollback:** Keep previous tested `firestore.rules` revision in Git; redeploy `firebase deploy --only firestore:rules --project <APPROVED_PROJECT_ID>`.
- **Data rollback:** Offdue's ledger is append-only. Use explicit reversal/correction events for entry errors; restore full encrypted snapshots (`.offdue-backup.json`) via dry-run preview into a clean workspace for disaster recovery.
