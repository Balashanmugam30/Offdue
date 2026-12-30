# Encrypted Backup & Verified Recovery Procedure

Offdue provides genuine client-side **encrypted full backups** in **Settings → Encrypted full backup & restore** (separate from formula-safe CSV reports).

## Cryptographic Envelope (`formatVersion: 2`)
- **Format:** `offdue-encrypted-backup` (`.offdue-backup.json`)
- **Key Derivation:** Web Crypto `PBKDF2` with `SHA-256`, **`310,000` iterations**, unique cryptographically random **salt** per backup.
- **Authenticated Encryption:** `AES-256-GCM` with unique random **96-bit IV**, 128-bit auth tag, and **AAD (Additional Authenticated Data)** binding `format`, `formatVersion`, `schemaVersion`, `createdAt`, `workspaceId`, `containsPendingWrites`, and `pendingWriteCount`.
- **Zero Secrets Saved:** Backup passwords are **never** stored in `localStorage`, Firestore, logs, or transmitted to any server.
- **Excluded Data:** OAuth tokens, Firebase Auth persistence, service-account keys, and unnecessary identity metadata are never exported.

## Creating a Backup (Android & Desktop)
1. Prefer reconnecting first so `pendingWriteCount === 0`. If offline entries exist, the UI warns you and requires explicit confirmation before embedding pending writes.
2. Enter a strong passphrase (**minimum 10 characters**) and confirm it.
3. Download the `.offdue-backup.json` file and store copies in your trusted offline/personal backup location. **Never commit backups to GitHub.**
4. **Warning:** Forgetting the backup passphrase makes decryption impossible — there is no backdoor or password reset.

## Dry-Run Verification & Append-Only Restore
1. Upload the `.offdue-backup.json` file in Settings and enter the passphrase.
2. Offdue validates the envelope schema, verifies the GCM auth tag (rejecting wrong passwords, tampered ciphertext, or modified AAD metadata), verifies record counts against the envelope, and displays a **Dry-run summary**:
   - New records to append
   - Identical duplicate IDs (skipped safely)
   - **Conflicting ledger event IDs** (blocked from overwriting append-only history!)
3. Confirm only if the workspace matches and zero conflicting event IDs exist. Ordinary client restore **never** overwrites or deletes historical ledger events and never forges historical `acceptedAt` timestamps or `actorUid`.

## Privileged Disaster Recovery (Owner-Only)
If full historical timestamp/actor restoration is ever required into a clean recovery workspace or isolated emulator, inspect `scripts/restore-backup-admin.mjs` for the documented owner-controlled procedure using narrowly scoped credentials kept strictly outside the browser and repository.
