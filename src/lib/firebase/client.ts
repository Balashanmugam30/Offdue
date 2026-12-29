"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import {
  clearIndexedDbPersistence,
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from "firebase/firestore";
import { readFirebaseConfig, type FirebaseRuntimeConfig } from "./config";

export type FirebaseClientBundle = {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  config: FirebaseRuntimeConfig;
  persistenceMode: "persistent-multi-tab" | "memory-fallback";
};

let cachedBundle: FirebaseClientBundle | null = null;
let emulatorsConnected = false;

export function getFirebaseClient(): FirebaseClientBundle {
  if (cachedBundle) return cachedBundle;

  const parsed = readFirebaseConfig();
  if (!parsed.ok) {
    throw new Error(parsed.reason);
  }
  const { config } = parsed;

  const existing = getApps()[0];
  const app =
    existing ??
    initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      appId: config.appId,
    });

  const auth = getAuth(app);
  let db: Firestore;
  let persistenceMode: "persistent-multi-tab" | "memory-fallback" = "memory-fallback";

  if (existing) {
    db = getFirestore(app);
    persistenceMode = typeof window !== "undefined" ? "persistent-multi-tab" : "memory-fallback";
  } else if (typeof window !== "undefined") {
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
      persistenceMode = "persistent-multi-tab";
    } catch {
      db = initializeFirestore(app, {
        localCache: memoryLocalCache(),
      });
      persistenceMode = "memory-fallback";
    }
  } else {
    db = initializeFirestore(app, {
      localCache: memoryLocalCache(),
    });
    persistenceMode = "memory-fallback";
  }

  if (config.useEmulator && !emulatorsConnected && typeof window !== "undefined") {
    connectAuthEmulator(auth, `http://${config.authEmulatorHost}`, {
      disableWarnings: true,
    });
    const [host, portStr] = config.firestoreEmulatorHost.split(":");
    connectFirestoreEmulator(db, host, Number(portStr));
    emulatorsConnected = true;
  }

  cachedBundle = { app, auth, db, config, persistenceMode };
  return cachedBundle;
}

export function tryGetFirebaseClient():
  | { ok: true; client: FirebaseClientBundle }
  | { ok: false; reason: string } {
  const parsed = readFirebaseConfig();
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  try {
    return { ok: true, client: getFirebaseClient() };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "Firebase failed to initialize.",
    };
  }
}

/**
 * Terminates Firestore and clears IndexedDB persistence on sign-out / account switch
 * so a subsequent user on the same device never sees previous-account cached documents.
 * Reports failures accurately rather than silently ignoring them.
 */
export async function clearFirestoreClientPersistence(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!cachedBundle) return { ok: true };
  const targetDb = cachedBundle.db;
  const wasPersistent = cachedBundle.persistenceMode === "persistent-multi-tab";
  cachedBundle = null;
  emulatorsConnected = false;

  try {
    await terminate(targetDb);
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Could not stop local database session: ${err.message}`
          : "Could not stop local database session.",
    };
  }

  if (!wasPersistent) return { ok: true };
  try {
    await clearIndexedDbPersistence(targetDb);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Local cache could not be cleared (close other open Offdue tabs and retry): ${err.message}`
          : "Local cache could not be cleared. Close other open Offdue tabs and retry.",
    };
  }
}
