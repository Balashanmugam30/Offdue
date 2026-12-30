# Android PWA Install & Trusted-Device Policy

> **Status:** Installability metadata, 2× supersampled icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), `manifest.webmanifest`, and shell-only `public/sw.js` are verified locally and via HTTPS checks. **Physical testing on the three family Android phones has not yet been performed** and remains an owner gate before production sign-off.

## Installing on Android Chrome
1. Open the deployed HTTPS URL (`https://offdue.vercel.app` once cloud Firebase is configured) in **Chrome on Android**.
2. Sign in using an approved Google account. (If a browser popup is blocked, use **Redirect sign-in (mobile PWA)**.)
3. Tap Chrome's three-dot menu → **Install app** (or **Add to Home screen**).
4. Verify the Offdue launcher icon silhouette (incomplete botanical progress arc + ascending check) displays cleanly with maskable safe-zone margins.

## Offline & Service Worker Guarantees
- `public/sw.js` caches **ONLY** explicit static shell assets — **never** Firebase Auth, Firestore traffic, or API responses.
- `QuickAddSheet` is **statically imported** so recording expenses/income works reliably even if the phone loses signal before ever tapping `+`.
- Offline entries close cleanly as **Pending** and show explicit pending badges until Firestore confirms a server `acceptedAt` timestamp on reconnect.

## Sign-Out & Shared-Phone Caveats
- Persistent multi-tab Firestore cache is enabled only for trusted family phones.
- Signing out checks for unsynced pending writes first (offering **Stay signed in** vs **Sign out & clear cache** so pending entries are never silently lost), stops all realtime listeners, clears in-memory state, and clears IndexedDB persistence.
- **Limitation:** Offdue cannot remotely wipe cached records from a lost offline device. Use Android device lock/Find My Device and revoke workspace membership in Firebase Console immediately if a device is lost.
