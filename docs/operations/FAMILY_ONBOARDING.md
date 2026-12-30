# Family Onboarding & Membership Workflow

Offdue strictly separates **three identities**:
1. **Google / Firebase Auth identity** (`uid`) — authentication only; grants **zero** access by itself.
2. **Authorized workspace member** (`workspaces/home/members/{uid}`) — server-managed allowlist (`role: "admin" | "member"`, `active: true | false`). Client writes to `/workspaces` and `/members` are always denied.
3. **Household profile** (`workspaces/home/householdMembers/{memberId}`) — financial profile for tracking contributions and assigned bills (not every family member needs an app login).

## Enrolling an Approved Family User
1. User opens `https://offdue.vercel.app/signin` and signs in with Google.
2. Because they are not yet enrolled, they see the fail-closed **`Account not authorized`** screen showing their UID (no financial data is loaded).
3. User shares that UID privately with the workspace owner (Bala). **Never paste real UIDs into public Git issues or commits.**
4. Owner verifies identity and creates `workspaces/home/members/{uid}` using Firebase Console or the local helper `scripts/bootstrap-workspace.mjs` (using local Application Default Credentials outside the repo).
   - Required fields: `uid` (matches doc ID), `displayName`, `role` (`"admin"` or `"member"`), `active: true`, `updatedAt` (server timestamp).
5. User clicks **Recheck membership** on `/unauthorized` and opens `/today`.

## Revoking Access
1. In Firebase Console, set `active: false` on `workspaces/home/members/{uid}` (or delete the doc).
2. Online requests fail closed immediately at Firestore Security Rules evaluation.
3. **Offline limitation:** A previously cached trusted device may continue displaying locally cached records until it reconnects and re-evaluates rules. Remote device wipe is **not** supported on Spark/PWA.

## Guided Financial Data Entry (Separate from Demo Fixtures)
After Bala signs in to an empty workspace, `/today` displays the **5-step guided onboarding checklist** (zero sample balances preloaded):
1. Add household member profiles (`/family`).
2. Add accounts & opening balances (`/money`) — never enter bank passwords or full account numbers.
3. Add active, closed, or gold loans (`/loans`) — leave unknown interest rates or balances blank.
4. Set recurring monthly obligations (`/family`) — planned only, never auto-paid.
5. Add savings or education goals (`/goals`) — with individually rules-validated milestones.
