"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, ShieldCheck, Wrench } from "lucide-react";
import {
  signInWithEmulatorAccount,
  signInWithGoogle,
} from "@/lib/firebase/auth";
import { useOffdue } from "@/components/auth-provider";
import { StatusBadge } from "@/components/ui/status-badge";

export function SignInView() {
  const router = useRouter();
  const { status, statusMessage, configMode, user, member, refreshMembership } = useOffdue();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Emulator-only synthetic sign-in inputs (hidden outside local demo-* emulator).
  const [emuEmail, setEmuEmail] = useState("member-a@demo.offdue.local");
  const [emuPassword, setEmuPassword] = useState("demo-pass-123");

  const handleGoogleSignIn = async (preferRedirect = false) => {
    setError(null);
    setInfo(null);
    setBusy(true);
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
    router.push("/today");
  };

  const handleEmulatorSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const res = await signInWithEmulatorAccount(emuEmail.trim(), emuPassword, true);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    router.push("/today");
  };

  return (
    <div className="stack-lg">
      <section className="card page-card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Sign in securely</h2>
            <p className="section-sub">
              Access requires an approved Google account enrolled in the private family workspace.
            </p>
          </div>
          <StatusBadge
            label={
              configMode === "emulator"
                ? "Local emulator"
                : configMode === "cloud"
                  ? "Cloud configured"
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
            <button
              type="button"
              className="btn-primary"
              onClick={() => router.push("/today")}
            >
              Open Today
            </button>
          </div>
        ) : null}

        {status === "config-unavailable" ? (
          <div className="alert alert-warn mt-16" role="status">
            <div>
              <strong>Firebase web configuration unavailable.</strong> {statusMessage}
            </div>
          </div>
        ) : null}

        {status === "unauthorized" || status === "revoked" ? (
          <div className="alert alert-danger mt-16" role="alert">
            <div>
              <strong>{status === "revoked" ? "Access revoked." : "Account not enrolled."}</strong>{" "}
              {statusMessage}
            </div>
            <button
              type="button"
              className="pill"
              onClick={() => void refreshMembership()}
            >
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
            className="btn-primary"
            disabled={busy || configMode === "unconfigured"}
            onClick={() => void handleGoogleSignIn(false)}
          >
            <LogIn size={17} aria-hidden="true" />
            <span>{busy ? "Signing in..." : "Continue with Google"}</span>
          </button>

          <button
            type="button"
            className="pill"
            disabled={busy || configMode !== "cloud"}
            onClick={() => void handleGoogleSignIn(true)}
          >
            Use redirect sign-in (mobile PWA)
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
        <section className="card page-card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">
                <Wrench size={16} className="inline-icon" aria-hidden="true" /> Local emulator test sign-in
              </h2>
              <p className="section-sub">
                Shown only when connected to the local demo Firebase Emulator Suite. Disabled in cloud deployments.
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
    </div>
  );
}
