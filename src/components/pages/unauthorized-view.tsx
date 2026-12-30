"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Moon, ShieldAlert, Sun } from "lucide-react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setThemeMode,
  subscribePreferences,
} from "@/lib/preferences";
import { useOffdue } from "@/components/auth-provider";
import { BrandMark } from "@/components/brand-mark";

export function UnauthorizedView() {
  const router = useRouter();
  const { status, statusMessage, user, refreshMembership, requestSignOut } = useOffdue();
  const theme = useSyncExternalStore(
    subscribePreferences,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const handleSignOut = async () => {
    await requestSignOut(true);
    router.push("/signin");
  };

  return (
    <div className="auth-stage">
      <div className="auth-backdrop-light" aria-hidden="true" />
      <header className="auth-topbar">
        <div className="brand-inline">
          <BrandMark size={36} />
          <span className="brand-wordmark">offdue</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setThemeMode(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
      </header>

      <main className="auth-shell">
        <section className="card auth-hero-card">
          <h1 className="auth-title">
            <ShieldAlert size={22} className="inline-icon" aria-hidden="true" />{" "}
            {status === "revoked"
              ? "Workspace access has been revoked"
              : "This account is not a family member"}
          </h1>
          <p className="auth-subtitle">{statusMessage}</p>

          <div className="empty mt-16">
            <strong>What this means</strong>
            No private household records are loaded or shown. Active membership must be enabled by the workspace administrator through the owner-controlled Firebase configuration before access is granted.
            {user ? (
              <div className="mt-8 muted">
                Signed-in UID (share only with workspace admin if enrolling):{" "}
                <code>{user.uid}</code>
              </div>
            ) : null}
          </div>

          <div className="form-actions-left mt-16">
            {user ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void refreshMembership()}
                >
                  Recheck membership
                </button>
                <button type="button" className="pill" onClick={() => void handleSignOut()}>
                  Sign out &amp; clear cache
                </button>
              </>
            ) : (
              <Link href="/signin" className="btn-primary">
                Return to sign in
              </Link>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
