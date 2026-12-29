"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useOffdue } from "@/components/auth-provider";

export function UnauthorizedView() {
  const router = useRouter();
  const { status, statusMessage, user, refreshMembership, requestSignOut } = useOffdue();

  const handleSignOut = async () => {
    await requestSignOut(true);
    router.push("/signin");
  };

  return (
    <section className="card page-card">
      <div className="card-head-row">
        <div>
          <h2 className="section-title">
            <ShieldAlert size={18} className="inline-icon" aria-hidden="true" />{" "}
            {status === "revoked"
              ? "Workspace access has been revoked"
              : "This account is not a family member"}
          </h2>
          <p className="section-sub">{statusMessage}</p>
        </div>
      </div>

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
  );
}
