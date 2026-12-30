# Firebase Provisioning Guide (Spark Free Plan — `asia-south1` Mumbai)

> **Status:** Dedicated Firebase Spark project **`offdue-family`** (`Offdue`) is **created** and Web App **`Offdue Web`** is **registered**. All 5 public `NEXT_PUBLIC_*` environment variables are configured on Vercel project `offdue` (with zero emulator variables). Cloud Firestore API / Standard `asia-south1` database creation, Google Sign-In enablement, rules deployment, and real UID enrollment require the owner's Console clicks below (because the non-interactive CLI session lacked `serviceusage` permission on the project owner account).

## Completed Automatically (Zero Paid Billing)
- Dedicated Spark free-plan project created: **`offdue-family`** (display name `Offdue`). Zero billing account linked; zero Blaze upgrade; zero Cloud Functions; zero unrelated projects touched.
- Web App registered: **`Offdue Web`** (`appId: 1:1069176541214:web:ad47ecc9b5a5f62f285e0f`, `authDomain: offdue-family.firebaseapp.com`, `messagingSenderId: 1069176541214`).
- All 5 public env vars set in Vercel (`production`, `preview`, `development`): `NEXT_PUBLIC_FIREBASE_API_KEY` (value intentionally omitted from this public repo), `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_OFFDUE_WORKSPACE_ID=home`.
- Verified **zero emulator variables** exist in Vercel (`NEXT_PUBLIC_USE_FIREBASE_EMULATOR`, `NEXT_PUBLIC_AUTH_EMULATOR_HOST`, `NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST`).

## Exact Remaining Owner Actions (~3 Minutes)
1. **Enable Cloud Firestore (Standard, `asia-south1` Mumbai, production mode, Spark free plan):**
   - Open `https://console.firebase.google.com/project/offdue-family/firestore`
   - Click **Create database** → choose **Standard edition** → select region **`asia-south1` (Mumbai)** (permanent choice — verify before confirming!) → start in **Production mode**.
2. **Enable Google Sign-In & Authorized Domain:**
   - Open `https://console.firebase.google.com/project/offdue-family/authentication/providers`
   - Enable **Google**, set support email (never commit real email to Git), and save.
   - Open `https://console.firebase.google.com/project/offdue-family/authentication/settings` → **Authorized domains** → add **`offdue.vercel.app`** (exact host only — no wildcards).
3. **Deploy verified Firestore rules:**
   ```powershell
   firebase deploy --only firestore:rules --project offdue-family
   ```
   (No `firestore.indexes.json` is required; all current queries target single collections.)
4. **Enroll Bala (admin) and approved family members:**
   - Sign in once at `https://offdue.vercel.app/signin`. You will land on `/unauthorized` showing your Firebase UID (copy it locally — never commit UIDs or emails to Git).
   - In Firestore Console, create document `workspaces/home`:
     - `schemaVersion`: `1` (number)
     - `name`: `"Family Household"` (string, customizable)
     - `currency`: `"INR"`
     - `timezone`: `"Asia/Kolkata"`
     - `createdBy`: `<admin-uid>`
     - `createdAt`: `<server timestamp>`
   - Create `workspaces/home/members/<admin-uid>`:
     - `uid`: `<admin-uid>`, `displayName`: `"Admin"`, `role`: `"admin"`, `active`: `true`, `updatedAt`: `<timestamp>`
   - Repeat `workspaces/home/members/<member-uid>` with `role: "member"` for each approved family Google account.
   - Or run `scripts/bootstrap-workspace.mjs` locally with trusted admin credentials.

## Security Boundary Reminder
- Web Firebase `apiKey` is public configuration, **not** an authorization secret — still omitted from public docs to keep hygiene clean.
- Data protection is enforced strictly by **`firestore.rules`** and active UID membership docs under `workspaces/home/members/{uid}`.
