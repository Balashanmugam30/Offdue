"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, Shield } from "lucide-react";
import { BRAND } from "@/lib/brand";
import {
  exportAccountsCsv,
  exportGoalsCsv,
  exportLedgerEventsCsv,
  exportLoansCsv,
  triggerFileDownload,
} from "@/lib/finance/csv";
import {
  getDisplayModeSnapshot,
  getHapticsSnapshot,
  getPrivacyMaskSnapshot,
  getServerDisplayModeSnapshot,
  getServerHapticsSnapshot,
  getServerPrivacyMaskSnapshot,
  getServerThemeSnapshot,
  getThemeSnapshot,
  setDisplayMode,
  setHapticsEnabled,
  setPrivacyMask,
  setThemeMode,
  subscribePreferences,
} from "@/lib/preferences";
import { useOffdue } from "@/components/auth-provider";
import { BrandMark } from "@/components/brand-mark";
import { BackupRestorePanel } from "@/components/ui/backup-restore-panel";
import { InstallPwaButton } from "@/components/ui/install-pwa-button";
import { StatusBadge } from "@/components/ui/status-badge";

export function SettingsView() {
  const router = useRouter();
  const {
    user,
    member,
    isAdmin,
    workspace,
    workspaceId,
    configMode,
    members,
    sync,
    effectiveEvents,
    accountSummaries,
    loanSummaries,
    goalSummaries,
    accountNameMap,
    loanNameMap,
    goalNameMap,
    memberNameMap,
    todayDate,
    requestSignOut,
    pushToast,
  } = useOffdue();

  const theme = useSyncExternalStore(
    subscribePreferences,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const displayMode = useSyncExternalStore(
    subscribePreferences,
    getDisplayModeSnapshot,
    getServerDisplayModeSnapshot
  );
  const privacyMasked = useSyncExternalStore(
    subscribePreferences,
    getPrivacyMaskSnapshot,
    getServerPrivacyMaskSnapshot
  );
  const hapticsEnabled = useSyncExternalStore(
    subscribePreferences,
    getHapticsSnapshot,
    getServerHapticsSnapshot
  );

  const handleSignOut = async () => {
    const res = await requestSignOut(false);
    if (res.needsPendingConfirm) {
      pushToast(
        "pending",
        `${res.pendingCount} pending entry awaits sync. Use the profile menu to confirm discarding if needed.`
      );
      return;
    }
    router.push("/signin");
  };

  return (
    <div className="stack-lg">
      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Account &amp; workspace</h2>
            <p className="section-sub">Signed in to {workspace?.name ?? workspaceId}.</p>
          </div>
          <button type="button" className="pill" onClick={() => void handleSignOut()}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out &amp; clear cache</span>
          </button>
        </div>
        <dl className="detail-grid mt-16">
          <div><dt>Display name</dt><dd>{member?.displayName ?? user?.displayName ?? "—"}</dd></div>
          <div><dt>Role</dt><dd>{member?.role ?? "—"}</dd></div>
          <div><dt>Account UID</dt><dd><code>{user?.uid ?? "—"}</code></dd></div>
          <div><dt>Environment</dt><dd>{configMode}</dd></div>
        </dl>
      </section>

      <section className="card">
        <h2 className="section-title">Appearance &amp; display preferences</h2>
        <div className="pref-list mt-16">
          <div className="pref-row">
            <div>
              <strong>Theme</strong>
              <p className="muted small-text">Light is default; dark reduces glare at night.</p>
            </div>
            <div className="action-row">
              <button
                type="button"
                className={theme === "light" ? "btn-primary" : "pill"}
                onClick={() => setThemeMode("light")}
              >
                Light
              </button>
              <button
                type="button"
                className={theme === "dark" ? "btn-primary" : "pill"}
                onClick={() => setThemeMode("dark")}
              >
                Dark
              </button>
            </div>
          </div>

          <div className="pref-row">
            <div>
              <strong>Display density</strong>
              <p className="muted small-text">Simple mode is suited for parents; detailed mode shows all breakdowns.</p>
            </div>
            <div className="action-row">
              <button
                type="button"
                className={displayMode === "simple" ? "btn-primary" : "pill"}
                onClick={() => setDisplayMode("simple")}
              >
                Simple
              </button>
              <button
                type="button"
                className={displayMode === "detailed" ? "btn-primary" : "pill"}
                onClick={() => setDisplayMode("detailed")}
              >
                Detailed
              </button>
            </div>
          </div>

          <div className="pref-row">
            <div>
              <strong>Hide financial amounts on screen</strong>
              <p className="muted small-text">
                Visual privacy mask only. This does NOT encrypt data or replace authentication.
              </p>
            </div>
            <button
              type="button"
              className={privacyMasked ? "btn-primary" : "pill"}
              aria-pressed={privacyMasked}
              onClick={() => setPrivacyMask(!privacyMasked)}
            >
              {privacyMasked ? "Hidden (click to show)" : "Visible (click to hide)"}
            </button>
          </div>

          <div className="pref-row">
            <div>
              <strong>Subtle haptic feedback (Android)</strong>
              <p className="muted small-text">
                Plays a brief vibration on verified completions when supported by the browser.
              </p>
            </div>
            <button
              type="button"
              className={hapticsEnabled ? "btn-primary" : "pill"}
              aria-pressed={hapticsEnabled}
              onClick={() => setHapticsEnabled(!hapticsEnabled)}
            >
              {hapticsEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Synchronization &amp; trusted device policy</h2>
            <p className="section-sub">Offline persistence and safe sign-out behavior.</p>
          </div>
          <StatusBadge
            label={sync.state}
            tone={sync.state === "synced" ? "positive" : sync.state === "error" ? "danger" : "pending"}
          />
        </div>
        <div className="empty mt-12">
          <strong>Cache behavior</strong>
          Persistence mode: <code>{sync.persistenceMode}</code>. Pending writes: {sync.pendingCount}. Cached offline membership cannot prove a remotely revoked user remains authorized online; Firestore Security Rules re-verify on every server request. Remote wipe is not supported. Sign-out stops listeners and clears IndexedDB persistence.
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">
          <Shield size={16} className="inline-icon" aria-hidden="true" /> Authorized app members
        </h2>
        <p className="section-sub">
          Client self-enrollment and role escalation are blocked by Firestore Security Rules. Add or revoke logins using the owner-controlled Firebase Console or local Admin bootstrap procedure.
        </p>
        <div className="dues mt-12">
          {members.map((m) => (
            <div key={m.uid} className="due">
              <div>
                <b>{m.displayName}</b>
                <small><code>{m.uid}</code></small>
              </div>
              <div className="row-end">
                <StatusBadge label={m.role} tone={m.role === "admin" ? "gold" : "neutral"} />
                <StatusBadge label={m.active ? "Active" : "Inactive"} tone={m.active ? "positive" : "danger"} />
              </div>
            </div>
          ))}
        </div>
        {isAdmin ? (
          <p className="metric-note mt-12">
            Admin view: see <code>scripts/bootstrap-workspace.mjs</code> for documented membership provisioning steps.
          </p>
        ) : null}
      </section>

      <BackupRestorePanel />

      <section className="card">
        <h2 className="section-title">CSV reports</h2>
        <p className="section-sub">CSV exports are formula-safe spreadsheet reports, separate from the encrypted full backup above.</p>
        <div className="action-row wrap-row mt-12">
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(
                exportLedgerEventsCsv(effectiveEvents, accountNameMap, loanNameMap, goalNameMap, memberNameMap),
                `offdue-full-ledger-${todayDate}.csv`,
                "text/csv;charset=utf-8"
              );
              pushToast("neutral", "Exported full ledger CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Export ledger CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportAccountsCsv(accountSummaries), `offdue-accounts-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Exported accounts CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Export accounts CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportLoansCsv(loanSummaries), `offdue-loans-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Exported loans CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Export loans CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportGoalsCsv(goalSummaries), `offdue-goals-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Exported goals CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Export goals CSV
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Install on Android</h2>
            <p className="section-sub">Install Offdue as a standalone app with shell-only offline caching.</p>
          </div>
          <InstallPwaButton />
        </div>
        <ol className="plain-list mt-12 small-text muted">
          <li>Open Offdue in Chrome on Android and sign in with an authorized Google account.</li>
          <li>Tap Install Offdue above (or Chrome&apos;s three-dot menu → &ldquo;Install app&rdquo;).</li>
          <li>Only static shell assets are cached by the service worker; private data is never stored in Cache Storage.</li>
        </ol>
      </section>

      <section className="card">
        <div className="row-start">
          <BrandMark size={38} />
          <div>
            <h2 className="section-title">About offdue</h2>
            <p className="section-sub">{BRAND.tagline}</p>
          </div>
        </div>
        <dl className="detail-grid mt-12">
          <div><dt>Version</dt><dd>{BRAND.version}</dd></div>
          <div><dt>Release stage</dt><dd>{BRAND.phaseLabel}</dd></div>
          <div><dt>Data privacy</dt><dd>Private single-family workspace · Spark free-tier target · No ads or tracking</dd></div>
        </dl>
      </section>
    </div>
  );
}
