export type FirebaseRuntimeConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  useEmulator: boolean;
  authEmulatorHost: string;
  firestoreEmulatorHost: string;
  workspaceId: string;
};

/**
 * Resolves Firebase configuration strictly from public NEXT_PUBLIC_* environment variables.
 * Fails closed (returns null) when required fields are missing or when emulator mode is
 * requested without explicit emulator hosts. Never falls back to production during tests.
 */
export function readFirebaseConfig(): {
  ok: true;
  config: FirebaseRuntimeConfig;
} | {
  ok: false;
  reason: string;
} {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? "";
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? "";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? "";
  const useEmulatorFlag = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR?.trim() === "true";
  const authEmulatorHost = process.env.NEXT_PUBLIC_AUTH_EMULATOR_HOST?.trim() ?? "";
  const firestoreEmulatorHost = process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST?.trim() ?? "";
  const workspaceId = process.env.NEXT_PUBLIC_OFFDUE_WORKSPACE_ID?.trim() || "home";

  // If either emulator host is set, treat as emulator mode and require BOTH endpoints + demo- prefix.
  const hasEmulatorHost = Boolean(authEmulatorHost || firestoreEmulatorHost);
  const useEmulator = useEmulatorFlag || hasEmulatorHost;

  if (useEmulator) {
    if (!authEmulatorHost || !firestoreEmulatorHost) {
      return {
        ok: false,
        reason:
          "Emulator mode requires both NEXT_PUBLIC_AUTH_EMULATOR_HOST and NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST. Refusing fallback to cloud.",
      };
    }
    if (!projectId) {
      return {
        ok: false,
        reason: "Emulator mode requires NEXT_PUBLIC_FIREBASE_PROJECT_ID (for example demo-offdue).",
      };
    }
    if (!/^[a-zA-Z0-9.-]+:\d+$/.test(firestoreEmulatorHost)) {
      return {
        ok: false,
        reason: "NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST must be formatted as host:port.",
      };
    }
    if (!/^[a-zA-Z0-9.-]+:\d+$/.test(authEmulatorHost)) {
      return {
        ok: false,
        reason: "NEXT_PUBLIC_AUTH_EMULATOR_HOST must be formatted as host:port.",
      };
    }
    return {
      ok: true,
      config: {
        apiKey: apiKey || "demo-offdue-api-key",
        authDomain: authDomain || "localhost",
        projectId,
        appId: appId || "1:000000000000:web:demo-offdue",
        useEmulator: true,
        authEmulatorHost,
        firestoreEmulatorHost,
        workspaceId,
      },
    };
  }

  if (!apiKey || !authDomain || !projectId || !appId) {
    return {
      ok: false,
      reason:
        "Firebase web configuration is incomplete. Copy .env.example to .env.local and configure the dedicated Offdue Firebase project before signing in.",
    };
  }

  // Never allow demo-* project IDs to hit cloud endpoints silently.
  if (projectId.startsWith("demo-")) {
    return {
      ok: false,
      reason:
        "Project ID starts with demo- but emulator hosts are not configured. Refusing to connect to cloud.",
    };
  }

  return {
    ok: true,
    config: {
      apiKey,
      authDomain,
      projectId,
      appId,
      useEmulator: false,
      authEmulatorHost: "",
      firestoreEmulatorHost: "",
      workspaceId,
    },
  };
}
