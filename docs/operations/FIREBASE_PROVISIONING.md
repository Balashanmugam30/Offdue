# Firebase Provisioning Guide (Spark Free Plan — `asia-south1` Mumbai)

> **Status:** Local Emulator Suite verified (**40/40 rules tests**, 3-session E2E sync). Dedicated cloud Firebase project is **NOT yet provisioned** — awaiting explicit owner confirmation before creating permanent cloud resources.

## Owner Inputs Required (Once)
1. Confirm dedicated Firebase **project ID** (preferred: `offdue-family`, subject to global availability) and display name (`Offdue`).
2. Confirm **Google OAuth consent screen support email** (external testing or internal household setup — never commit real emails to this public repo).
3. Provide real **initial admin UID** (after Bala's first Google sign-in attempt on `/signin`) and any approved family member UIDs locally — **never commit UIDs or emails to Git**.
4. Confirm approval of **authorized domains** (exact hosts only, no wildcards): `offdue.vercel.app`, approved preview hostname if needed, and `localhost` for local testing.

## Provisioning Steps (Zero Paid Billing)
1. Verify authenticated CLI account: `firebase login:list` and `firebase projects:list` — do **not** modify unrelated projects.
2. Create dedicated project on **Spark (free) plan** only. Do **not** upgrade to Blaze, link a payment method, enable Cloud Functions, or enable paid Cloud Storage.
3. Enable **Cloud Firestore (Standard edition)** in region **`asia-south1` (Mumbai)**. Verify region before creating — Firestore region cannot be changed later.
4. Register one **Web App** in Project Settings and copy the public client config (`apiKey`, `authDomain`, `projectId`, `appId`) into **Vercel Environment Variables** (never commit secrets or emulator vars!).
5. Enable **Google Sign-In** under Firebase Authentication → Sign-in method.
6. Set exact **Authorized Domains** under Authentication → Settings (never add wildcard origins).
7. Deploy verified rules only:
   ```powershell
   firebase deploy --only firestore:rules --project <APPROVED_PROJECT_ID>
   ```
8. Verify **zero emulator variables** exist in Vercel (`NEXT_PUBLIC_USE_FIREBASE_EMULATOR`, `NEXT_PUBLIC_AUTH_EMULATOR_HOST`, `NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST` must be absent).
9. Redeploy Vercel project and confirm `/signin` transitions from `Config pending` to `Cloud ready` with live Google sign-in.

## Security Boundary Reminder
- Web Firebase `apiKey` is public configuration, **not** an authorization secret.
- Data protection is enforced strictly by **`firestore.rules`** and active UID membership docs under `workspaces/home/members/{uid}`.
