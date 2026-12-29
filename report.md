# Offdue Phase 1A Final Blocker Recovery

**Checkpoint verdict: PASS for the three Phase 1A blocker tasks.** Original Phase 1 is not complete: sign-in/synchronization UI, broader security matrix, browser verification, cloud provisioning, GitHub push and Vercel deployment remain future Phase 1 work. This checkpoint did not push or deploy.

| Verification | Actual result | Evidence |
|---|---|---|
| Node version | PASS — v24.24.0 portable | node --version; resolved first from %LOCALAPPDATA%\\OffdueTools\\Node\\node-v24.24.0-win-x64 |
| npm version | PASS — 11.21.3 portable | npm --version; npm.cmd from same directory |
| Java version | PASS — Eclipse Temurin 25.0.5.1+2; Java 21 preserved | Process JAVA_HOME at %LOCALAPPDATA%\\OffdueTools\\Java\\temurin-20261220-140522\\jdk-25.0.5.1+2; java and javac report 25.0.5.1 |
| npm ls | PASS, exit 0 | `npm ls --depth=0`; Firebase 13.5.1, rules testing 6.0.0, Vitest 4.1.12 and other direct dependencies valid |
| npm ci | PASS, exit 0 | Added 532 packages, audited 533, 0 vulnerabilities |
| Full audit | PASS, exit 0 | `npm audit --json`, zero findings after clean install |
| Production audit | PASS, exit 0 | `npm audit --omit=dev --json`, zero findings |
| Vitest | PASS — 4.1.12 | Validated by npm ls and 16 passing unit tests |
| Rules testing | PASS — 6.0.0 | Validated by npm ls and emulator rule tests |
| Lint | PASS, exit 0 | `npm run lint`, zero errors and warnings |
| Typecheck | PASS, exit 0 | `npm run typecheck` |
| Finance unit tests | PASS — 16/16 | `npm run test:unit` |
| Production build | PASS, exit 0 | `npm run build`; application routes generated |
| Emulator download | PASS | Firebase CLI setup downloaded its selected Firestore v1.20.4 artifact from official Google Storage after a prior transient failure |
| Emulator startup | PASS | Auth and Firestore started on local ports using demo-offdue and firestore.rules |
| Existing rules tests | PASS — 2/2 | `firebase emulators:exec --only auth,firestore --project demo-offdue "npm run test:rules"`; exit 0; clean shutdown |

## What changed

The lint fix in `src/components/app-shell.tsx` moved `NavItems` to module scope and replaced effect-driven theme state with `useSyncExternalStore`; persisted appearance remains synchronized. Dependency versions were reconciled to Firebase 13.5.1, Zod 4.6.7, Vitest 4.1.12 and `@firebase/rules-unit-testing` 6.0.0. The `test:unit` script was added. Node 24 and JDK 25 are portable user-local installs, not global PATH changes. Package-lock was regenerated and verified by `npm ci`. No source application features outside this targeted correction were intentionally added.

## Security advisory resolution

Initial findings and final resolution:

- `@grpc/grpc-js` GHSA-m9gg-hp2v-232j and GHSA-f596-whhp-79r4 (versions below 1.13.6, transitive through Firebase/Firestore): cleared by Firebase 13.5.1 dependency update.
- Zod GHSA-mrhx-c7xc-m3w5 (versions below 4.6.6; constrained-collection memory exhaustion): Zod updated from 4.3.6 to 4.6.7.
- Vitest GHSA-5xrq-8626-4rwp (Vitest 4.0.x before 4.1.0, UI server arbitrary file read/execute), GHSA-82fw-gwwq-j7x9 (before 4.1.11, mock redirect path traversal), and GHSA-qxg6-89mg-rqv8 (before 4.1.12, unauthenticated manual mock code injection): Vitest updated from 4.0.18 to 4.1.12; companion packages reconciled by npm 11. Final full and production audits both report zero findings.

`npm audit fix --force` and `--legacy-peer-deps` were not used. npm 10's `edgesOut` failure no longer reproduces under npm 11.21.3.

## Portable runtimes and download evidence

Node archive: `node-v24.24.0-win-x64.zip` from `https://nodejs.org/dist/v24.24.0/`. Its SHA-256 matched the official `SHASUMS256.txt`: `97CDE0E6F2BFC44422CDB37EA507CA06F257B8BD70852EE532D44684E46561FC`. No GPG executable was available for detached signature verification; the checksum was fetched over official HTTPS. Node 22 and machine-wide PATH were left unchanged.

Temurin JDK 25.0.5.1+2 was selected from the official Adoptium metadata endpoint and its ZIP SHA-256 matched the API checksum `849D380AB0A64D9098E7D3A2DE28BEB73841C3B255C8284F019CCD8748C5EB5B`. Java 21 remains installed. The process-scoped JAVA_HOME and PATH were used to launch the emulator.

The first emulator attempt failed with `Failed to make request to https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.20.4.jar`. On diagnosis, DNS resolved, TCP 443 succeeded, and `curl.exe -I --connect-timeout 15 --max-time 30` returned HTTP 200 with content length 136551710. The official `firebase setup:emulators:firestore --debug` command then downloaded the expected CLI-selected artifact. Emulator Auth/Firestore test run subsequently passed and shut down cleanly.

## Backup and remaining scope

Pre-reconciliation manifest/lock backup: `C:\Users\balashanmugam\CodexSetupReports\backups\offdue-phase1a-20261221-192124`. The verified portable runtimes are outside the repository. No cloud project, billing, public deployment, GitHub push, or real family data was used.

Authentication and realtime/offline application flows, broader malformed/cross-workspace rules coverage, responsive browser and axe scans, Lighthouse, full Phase 1 report gates, GitHub push and Vercel preview remain incomplete. The two prior scaffold directories were preserved. Do not treat this three-task checkpoint as Phase 1 completion.
