"use client";

import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getRedirectResult,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { clearFirestoreClientPersistence, getFirebaseClient } from "./client";

export type AuthActionResult =
  | { ok: true; user: User; redirected?: false }
  | { ok: true; redirected: true }
  | { ok: false; code: string; message: string; cancelled?: boolean };

export function normalizeAuthError(err: unknown): {
  code: string;
  message: string;
  cancelled?: boolean;
} {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
        return {
          code: err.code,
          message: "Sign-in was cancelled before finishing. Try again when ready.",
          cancelled: true,
        };
      case "auth/popup-blocked":
        return {
          code: err.code,
          message:
            "The browser blocked the sign-in popup. Use the redirect sign-in option or allow popups for this site.",
        };
      case "auth/unauthorized-domain":
        return {
          code: err.code,
          message:
            "This hostname is not authorized in Firebase Authentication. Add this exact domain under Authorized domains in the Firebase Console.",
        };
      case "auth/network-request-failed":
        return {
          code: err.code,
          message: "Network request failed. Check your connection and try again.",
        };
      case "auth/user-disabled":
        return {
          code: err.code,
          message: "This account has been disabled by the administrator.",
        };
      case "auth/operation-not-allowed":
        return {
          code: err.code,
          message: "This sign-in provider is not enabled in the Firebase project.",
        };
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return {
          code: err.code,
          message: "Synthetic emulator credentials were rejected.",
        };
      default:
        return {
          code: err.code,
          message: `Authentication error (${err.code}).`,
        };
    }
  }
  return {
    code: "auth/unknown",
    message: err instanceof Error ? err.message : "Authentication failed.",
  };
}

export async function signInWithGoogle(options?: {
  preferRedirect?: boolean;
}): Promise<AuthActionResult> {
  try {
    const { auth, config } = getFirebaseClient();
    await setPersistence(auth, browserLocalPersistence);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    if (options?.preferRedirect && !config.useEmulator) {
      try {
        sessionStorage.setItem("offdue-redirect-pending", "1");
      } catch {
        // Ignore private storage errors.
      }
      await signInWithRedirect(auth, provider);
      return { ok: true, redirected: true };
    }

    const cred = await signInWithPopup(auth, provider);
    try {
      localStorage.setItem("offdue-has-session", "1");
    } catch {}
    return { ok: true, user: cred.user, redirected: false };
  } catch (err) {
    const norm = normalizeAuthError(err);
    return { ok: false, ...norm };
  }
}

export async function consumePendingRedirectResult(): Promise<AuthActionResult | null> {
  try {
    try {
      sessionStorage.removeItem("offdue-redirect-pending");
    } catch {}
    const { auth, config } = getFirebaseClient();
    if (config.useEmulator) return null;
    const res = await getRedirectResult(auth);
    if (!res) return null;
    try {
      localStorage.setItem("offdue-has-session", "1");
    } catch {}
    return { ok: true, user: res.user, redirected: false };
  } catch (err) {
    const norm = normalizeAuthError(err);
    return { ok: false, ...norm };
  }
}

/**
 * Emulator-only helper for automated Playwright and local multi-session testing.
 * Strictly refuses to run unless BOTH emulator mode AND demo-* projectId are active.
 * Never provides a production authentication bypass.
 */
export async function signInWithEmulatorAccount(
  email: string,
  password: string,
  createIfMissing = false
): Promise<AuthActionResult> {
  try {
    const { auth, config } = getFirebaseClient();
    if (!config.useEmulator || !config.projectId.startsWith("demo-")) {
      return {
        ok: false,
        code: "auth/emulator-only",
        message: "Synthetic test sign-in is disabled outside the local demo emulator.",
      };
    }
    await setPersistence(auth, browserLocalPersistence);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return { ok: true, user: cred.user };
    } catch (err) {
      if (
        createIfMissing &&
        err instanceof FirebaseError &&
        (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential")
      ) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        return { ok: true, user: cred.user };
      }
      throw err;
    }
  } catch (err) {
    const norm = normalizeAuthError(err);
    return { ok: false, ...norm };
  }
}

/**
 * Signs out cleanly, stops persistence, and clears IndexedDB local cache.
 * Callers must check pending writes and stop listeners before invoking.
 */
export async function safeSignOutAndClearCache(): Promise<{
  ok: boolean;
  cacheError?: string;
  authError?: string;
}> {
  let authError: string | undefined;
  try {
    const { auth } = getFirebaseClient();
    await signOut(auth);
  } catch (err) {
    authError = err instanceof Error ? err.message : "Sign-out failed.";
  }

  const cacheResult = await clearFirestoreClientPersistence();
  return {
    ok: !authError && cacheResult.ok,
    authError,
    cacheError: cacheResult.error,
  };
}
