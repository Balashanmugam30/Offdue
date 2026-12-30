"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { LogIn, Moon, ShieldCheck, Sun, Wrench } from "lucide-react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setThemeMode,
  subscribePreferences,
} from "@/lib/preferences";
import { useOffdue } from "@/components/auth-provider";
import { BrandMark } from "@/components/brand-mark";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * Lightweight standalone Botanical Luminescence sign-in surface.
 * Does NOT mount the authenticated dashboard sidebar, QuickAddSheet, or chart engine,
 * keeping mobile cold-load fast while enforcing strict fail-closed access.
 */
export function SignInView() {
  const router = useRouter();
  const { status, statusMessage, configMode, user, member, ensureAuthBooted, refreshMembership } = useOffdue();
  const theme = useSyncExternalStore(
    subscribePreferences,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Emulator-only synthetic sign-in inputs (strictly hidden outside local demo-* emulator).
  const [emuEmail, setEmuEmail] = useState("member-a@demo.offdue.local");
  const [emuPassword, setEmuPassword] = useState("demo-pass-123");

  const handleGoogleSignIn = async (preferRedirect = false) => {
    setError(null);
    setInfo(null);
    setBusy(true);
    const { signInWithGoogle } = await import("@/lib/firebase/auth");
    const res = await signInWithGoogle({ preferRedirect });
    setBusy(false);
    if (!res.ok) {
      if (res.cancelled) setInfo(res.message);
      else setError(res.message);
      return;
    }
    if (res.redirected) {
      setInfo("Redirecting to Google sign-in...");
      return;
    }
    await ensureAuthBooted();
    router.push("/today");
  };

  const handleEmulatorSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const { signInWithEmulatorAccount } = await import("@/lib/firebase/auth");
    const res = await signInWithEmulatorAccount(emuEmail.trim(), emuPassword, true);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    await ensureAuthBooted();
    router.push("/today");
  };

  return (
    <div className="auth-stage">
      <div className="auth-backdrop-light" aria-hidden="true" />
      <header className="auth-topbar">
        <div className="brand-inline">
          <BrandMark size={36} animateOnMount />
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
          <div className="card-head-row">
            <div>
              <h1 className="auth-title">Calm clarity for your family&apos;s money</h1>
              <p className="auth-subtitle">
                Private household ledger, loan repayment tracking, Gold Vault, education goals, and encrypted backups — synchronized securely for authorized family members.
              </p>
            </div>
            <StatusBadge
              label={
                configMode === "emulator"
                  ? "Local emulator"
                  : configMode === "cloud"
                    ? "Cloud ready"
                    : "Config pending"
              }
              tone={configMode === "cloud" ? "positive" : configMode === "emulator" ? "info" : "pending"}
              icon={configMode === "cloud" ? "confirmed" : "pending"}
            />
          </div>

          {status === "authorized" && user && member ? (
            <div className="alert alert-positive mt-16">
              <div>
                <strong>Signed in as {member.displayName}</strong> ({member.role}).
                Your workspace membership is active.
              </div>
              <button type="button" className="btn-primary" onClick={() => router.push("/today")}>
                Open Today
              </button>
            </div>
          ) : null}

          {status === "config-unavailable" ? (
            <div className="alert alert-warn mt-16" role="status">
              <div>
                <strong>Workspace connection is being finished.</strong> Private family records stay protected until setup is complete.
              </div>
            </div>
          ) : null}

          {status === "unauthorized" || status === "revoked" ? (
            <div className="alert alert-danger mt-16" role="alert">
              <div>
                <strong>{status === "revoked" ? "Access revoked." : "Account not enrolled."}</strong>{" "}
                {statusMessage}
              </div>
              <button type="button" className="pill" onClick={() => void refreshMembership()}>
                Recheck membership
              </button>
            </div>
          ) : null}

          {error ? (
            <div className="alert alert-danger mt-16" role="alert">
              {error}
            </div>
          ) : null}
          {info ? (
            <div className="alert alert-info mt-16" role="status">
              {info}
            </div>
          ) : null}

          <div className="signin-actions mt-16">
            <button
              type="button"
              className="btn-primary btn-lg"
              disabled={busy || configMode === "unconfigured"}
              onClick={() => void handleGoogleSignIn(false)}
            >
              <LogIn size={18} aria-hidden="true" />
              <span>{busy ? "Signing in..." : "Continue with Google"}</span>
            </button>

            <button
              type="button"
              className="pill"
              disabled={busy || configMode !== "cloud"}
              onClick={() => void handleGoogleSignIn(true)}
            >
              Redirect sign-in (mobile PWA)
            </button>
          </div>

          <div className="empty mt-16">
            <strong>
              <ShieldCheck size={15} className="inline-icon" aria-hidden="true" /> Closed family access
            </strong>
            Google sign-in alone does not grant access. Firestore Security Rules verify an active membership document matching your account UID before any household record can be read or written.
          </div>
        </section>

        {configMode === "emulator" ? (
          <section className="card">
            <div className="card-head-row">
              <div>
                <h2 className="section-title">
                  <Wrench size={16} className="inline-icon" aria-hidden="true" /> Local emulator test sign-in
                </h2>
                <p className="section-sub">
                  Shown only on the local demo Firebase Emulator Suite. Absent in cloud deployments.
                </p>
              </div>
              <StatusBadge label="Emulator only" tone="info" />
            </div>

            <form onSubmit={handleEmulatorSignIn} className="form-stack mt-16">
              <div className="form-grid">
                <label className="field">
                  <span>Synthetic email</span>
                  <input
                    type="email"
                    required
                    value={emuEmail}
                    onChange={(e) => setEmuEmail(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Synthetic password</span>
                  <input
                    type="password"
                    required
                    value={emuPassword}
                    onChange={(e) => setEmuPassword(e.target.value)}
                  />
                </label>
              </div>
              <div className="form-actions-left">
                <button type="submit" className="btn-primary" disabled={busy}>
                  Sign in to emulator
                </button>
              </div>
            </form>
          </section>
        ) : null}
      </main>
    </div>
  );
}
