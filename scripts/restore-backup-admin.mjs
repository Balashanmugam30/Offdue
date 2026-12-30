/**
 * Owner-controlled disaster-recovery restore guide & emulator-safe CLI skeleton.
 *
 * Security invariants:
 * - Ordinary browser clients CANNOT forge historical actorUid or server acceptedAt
 *   timestamps when restoring into an empty production workspace.
 * - Full disaster recovery preserving exact historical metadata requires an
 *   isolated owner-controlled Admin SDK / emulator session with credentials kept
 *   strictly outside this repository and browser.
 * - Use Settings > Encrypted Backup & Restore in the browser for append-only safe
 *   imports of new records under normal Firestore Security Rules.
 *
 * Usage:
 *   node scripts/restore-backup-admin.mjs --help
 */
console.log(`Offdue Disaster Recovery Procedure (Owner-Controlled)

1. Verify backup integrity in a browser or isolated environment using the backup password
   (AES-256-GCM + PBKDF2-SHA256 310,000 iterations + authenticated metadata AAD).
2. Prefer dry-run restore inside Settings > Backup & Restore first to inspect new,
   duplicate, and conflicting event counts.
3. For a fresh disaster-recovery workspace preserving original historical actorUid and
   server acceptedAt timestamps, run an isolated owner-only recovery tool against the
   target recovery workspace using local credentials (never committed to Git).
4. Re-verify total recorded cash, outstanding verified principal, earmarked savings,
   and monthly income/expense totals before redirecting family devices.
`);
