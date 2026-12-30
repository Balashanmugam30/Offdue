"use client";

import { useState } from "react";
import { Download, Lock, ShieldCheck, Upload } from "lucide-react";
import { triggerFileDownload } from "@/lib/finance/csv";
import {
  BACKUP_MIN_PASSWORD_LEN,
  buildRestoreDryRun,
  decryptAndVerifyBackup,
  encryptBackup,
  type BackupPayload,
  type EncryptedBackupEnvelope,
  type RestoreDryRunSummary,
} from "@/lib/security/backup";
import {
  createGoal,
  createLedgerEventIdempotent,
  createLoan,
  createObligation,
  saveScenario,
  upsertHouseholdMember,
  createAccountWithOpeningBalance,
} from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { DomainIcon } from "@/components/icons/category-icons";
import { CompletionMoment } from "@/components/ui/completion-badge";
import { StatusBadge } from "@/components/ui/status-badge";

export function BackupRestorePanel() {
  const {
    client,
    user,
    isAdmin,
    workspaceId,
    householdMembers,
    accounts,
    loans,
    goals,
    goalMilestones,
    obligations,
    scenarios,
    ledgerEvents,
    sync,
    todayDate,
    pushToast,
  } = useOffdue();

  // Export state
  const [exportPwd, setExportPwd] = useState("");
  const [exportPwdConfirm, setExportPwdConfirm] = useState("");
  const [allowPendingExport, setAllowPendingExport] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [backupDoneMsg, setBackupDoneMsg] = useState<string | null>(null);

  // Restore state
  const [restoreFileText, setRestoreFileText] = useState<string | null>(null);
  const [restoreFileName, setRestoreFileName] = useState("");
  const [restorePwd, setRestorePwd] = useState("");
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [verifiedEnvelope, setVerifiedEnvelope] = useState<EncryptedBackupEnvelope | null>(null);
  const [verifiedPayload, setVerifiedPayload] = useState<BackupPayload | null>(null);
  const [dryRun, setDryRun] = useState<RestoreDryRunSummary | null>(null);
  const [restoreDoneMsg, setRestoreDoneMsg] = useState<string | null>(null);

  const handleExportEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError(null);
    setBackupDoneMsg(null);
    if (exportPwd.length < BACKUP_MIN_PASSWORD_LEN) {
      setExportError(`Password must be at least ${BACKUP_MIN_PASSWORD_LEN} characters.`);
      return;
    }
    if (exportPwd !== exportPwdConfirm) {
      setExportError("Passwords do not match.");
      return;
    }
    if (sync.pendingCount > 0 && !allowPendingExport) {
      setExportError(
        `There are ${sync.pendingCount} pending local writes. Reconnect first or confirm including pending records below.`
      );
      return;
    }
    setExportBusy(true);
    try {
      const envelope = await encryptBackup(
        {
          householdMembers,
          accounts,
          loans,
          goals,
          goalMilestones,
          obligations,
          scenarios,
          ledgerEvents,
        },
        workspaceId,
        exportPwd
      );
      triggerFileDownload(
        JSON.stringify(envelope, null, 2),
        `offdue-backup-${todayDate}.offdue-backup.json`,
        "application/json"
      );
      setExportPwd("");
      setExportPwdConfirm("");
      setBackupDoneMsg(
        `Encrypted ${envelope.counts.ledgerEvents} ledger events, ${envelope.counts.accounts} accounts, ${envelope.counts.loans} loans, and ${envelope.counts.goals} goals.`
      );
      pushToast("positive", "Encrypted backup downloaded (AES-256-GCM).");
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Could not encrypt backup.");
    } finally {
      setExportBusy(false);
    }
  };

  const handleFileChange = async (file: File | null) => {
    setRestoreError(null);
    setVerifiedEnvelope(null);
    setVerifiedPayload(null);
    setDryRun(null);
    setRestoreDoneMsg(null);
    if (!file) {
      setRestoreFileText(null);
      setRestoreFileName("");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setRestoreError("Backup file exceeds the 25 MB safety limit.");
      return;
    }
    const text = await file.text();
    setRestoreFileText(text);
    setRestoreFileName(file.name);
  };

  const handleDryRunVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setRestoreError(null);
    setVerifiedEnvelope(null);
    setVerifiedPayload(null);
    setDryRun(null);
    setRestoreDoneMsg(null);
    if (!restoreFileText) {
      setRestoreError("Choose an encrypted .offdue-backup.json file first.");
      return;
    }
    if (!restorePwd) {
      setRestoreError("Enter the backup password to decrypt and inspect.");
      return;
    }
    setRestoreBusy(true);
    try {
      const res = await decryptAndVerifyBackup(restoreFileText, restorePwd);
      if (!res.ok) {
        setRestoreError(res.message);
        return;
      }
      const summary = buildRestoreDryRun(res.payload, {
        householdMembers,
        accounts,
        loans,
        goals,
        goalMilestones,
        obligations,
        scenarios,
        ledgerEvents,
      });
      setVerifiedEnvelope(res.envelope);
      setVerifiedPayload(res.payload);
      setDryRun(summary);
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleApplyAppendRestore = async () => {
    if (!client || !user || !verifiedPayload || !dryRun || restoreBusy) return;
    if (!dryRun.safeToAppend) {
      setRestoreError(
        "Restore stopped: conflicting ledger event IDs detected. Use the owner-controlled Admin disaster-recovery tool to inspect conflicts safely."
      );
      return;
    }
    setRestoreBusy(true);
    setRestoreError(null);
    let added = 0;
    let failed = 0;
    try {
      const memSet = new Set(householdMembers.map((x) => x.memberId));
      const accSet = new Set(accounts.map((x) => x.accountId));
      const loanSet = new Set(loans.map((x) => x.loanId));
      const goalSet = new Set(goals.map((x) => x.goalId));
      const obSet = new Set(obligations.map((x) => x.obligationId));
      const scSet = new Set(scenarios.map((x) => x.scenarioId));
      const evSet = new Set(ledgerEvents.map((x) => x.eventId));

      if (isAdmin) {
        for (const m of verifiedPayload.householdMembers) {
          if (memSet.has(m.memberId)) continue;
          const r = await upsertHouseholdMember(client.db, workspaceId, user.uid, m, true);
          if (r.ok) added += 1;
          else failed += 1;
        }
        for (const a of verifiedPayload.accounts) {
          if (accSet.has(a.accountId)) continue;
          const r = await createAccountWithOpeningBalance(
            client.db,
            workspaceId,
            user.uid,
            {
              name: a.name,
              type: a.type,
              responsibleMemberId: a.responsibleMemberId,
              openingBalancePaise: 0,
              openingDate: todayDate,
              notes: a.notes,
            },
            a.accountId
          );
          if (r.ok) added += 1;
          else failed += 1;
        }
      }

      for (const l of verifiedPayload.loans) {
        if (loanSet.has(l.loanId)) continue;
        const r = await createLoan(client.db, workspaceId, user.uid, l);
        if (r.ok) added += 1;
        else failed += 1;
      }

      for (const g of verifiedPayload.goals) {
        if (goalSet.has(g.goalId)) continue;
        const r = await createGoal(client.db, workspaceId, user.uid, g);
        if (r.ok) added += 1;
        else failed += 1;
      }

      for (const o of verifiedPayload.obligations) {
        if (obSet.has(o.obligationId)) continue;
        const r = await createObligation(client.db, workspaceId, user.uid, o);
        if (r.ok) added += 1;
        else failed += 1;
      }

      for (const s of verifiedPayload.scenarios) {
        if (scSet.has(s.scenarioId)) continue;
        const r = await saveScenario(client.db, workspaceId, user.uid, s, true);
        if (r.ok) added += 1;
        else failed += 1;
      }

      for (const ev of verifiedPayload.ledgerEvents) {
        if (evSet.has(ev.eventId)) continue;
        const r = await createLedgerEventIdempotent(client.db, workspaceId, user.uid, ev.eventId, {
          type: ev.type,
          amountPaise: ev.amountPaise,
          occurredDate: ev.occurredDate,
          accountId: ev.accountId,
          toAccountId: ev.toAccountId,
          loanId: ev.loanId,
          goalId: ev.goalId,
          obligationId: ev.obligationId,
          householdMemberId: ev.householdMemberId,
          category: ev.category,
          notes: ev.notes,
          referenceEventId: ev.referenceEventId,
          replacementType: ev.replacementType,
          paymentMode: ev.paymentMode,
          allocation: ev.allocation,
        });
        if (r.ok) added += 1;
        else failed += 1;
      }

      setRestorePwd("");
      setVerifiedPayload(null);
      setVerifiedEnvelope(null);
      setDryRun(null);
      setRestoreDoneMsg(
        `Append-only restore finished: ${added} records added${failed > 0 ? `, ${failed} skipped/rejected` : ""}. Existing ledger entries were never overwritten.`
      );
      pushToast(failed > 0 ? "pending" : "positive", `Restore finished (${added} added, ${failed} skipped).`);
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setRestoreBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      <section className="card">
        <div className="card-head-row">
          <div className="row-start">
            <DomainIcon name="secure-backup" size={24} />
            <div>
              <h2 className="section-title">Encrypted full backup (AES-256-GCM)</h2>
              <p className="section-sub">
                Encrypted entirely in your browser using PBKDF2-SHA256 (310,000 iterations) with authenticated metadata (AAD).
              </p>
            </div>
          </div>
          <StatusBadge label="Client-side Web Crypto" tone="positive" icon="confirmed" />
        </div>

        <div className="alert alert-warn mt-12">
          Backups never store auth tokens, login emails, or your password. If you forget the backup password, recovery is impossible. Store the downloaded file offline or in your own secure drive.
        </div>

        {sync.pendingCount > 0 ? (
          <label className="checkbox-row mt-12">
            <input
              type="checkbox"
              checked={allowPendingExport}
              onChange={(e) => setAllowPendingExport(e.target.checked)}
            />
            <span>
              Include {sync.pendingCount} pending local {sync.pendingCount === 1 ? "write" : "writes"} (marked unconfirmed in the backup manifest)
            </span>
          </label>
        ) : null}

        {backupDoneMsg ? (
          <div className="mt-12">
            <CompletionMoment label="Encrypted backup downloaded" detail={backupDoneMsg} />
          </div>
        ) : null}

        <form onSubmit={handleExportEncrypted} className="form-stack mt-16">
          {exportError ? (
            <div className="alert alert-danger" role="alert">
              {exportError}
            </div>
          ) : null}
          <div className="form-grid">
            <label className="field">
              <span>Backup password (min {BACKUP_MIN_PASSWORD_LEN} characters)</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={BACKUP_MIN_PASSWORD_LEN}
                value={exportPwd}
                onChange={(e) => setExportPwd(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Confirm backup password</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={BACKUP_MIN_PASSWORD_LEN}
                value={exportPwdConfirm}
                onChange={(e) => setExportPwdConfirm(e.target.value)}
              />
            </label>
          </div>
          <div className="form-actions-left">
            <button type="submit" className="btn-primary" disabled={exportBusy}>
              <Download size={16} aria-hidden="true" />
              <span>{exportBusy ? "Encrypting..." : "Download encrypted backup"}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">
              <ShieldCheck size={16} className="inline-icon" aria-hidden="true" /> Verified backup restore (dry-run first)
            </h2>
            <p className="section-sub">
              Verifies password, AAD tamper tag, schema, and duplicate/conflict counts before appending any missing records. Never overwrites existing ledger history.
            </p>
          </div>
        </div>

        {restoreDoneMsg ? (
          <div className="mt-12">
            <CompletionMoment label="Restore complete" detail={restoreDoneMsg} />
          </div>
        ) : null}

        <form onSubmit={handleDryRunVerify} className="form-stack mt-16">
          {restoreError ? (
            <div className="alert alert-danger" role="alert">
              {restoreError}
            </div>
          ) : null}
          <div className="form-grid">
            <label className="field">
              <span>Encrypted backup file (.json)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="field">
              <span>Backup password</span>
              <input
                type="password"
                autoComplete="off"
                value={restorePwd}
                onChange={(e) => setRestorePwd(e.target.value)}
              />
            </label>
          </div>
          {restoreFileName ? (
            <div className="small-text muted">Selected: <code>{restoreFileName}</code></div>
          ) : null}
          <div className="form-actions-left">
            <button type="submit" className="pill" disabled={restoreBusy}>
              <Lock size={15} aria-hidden="true" />
              <span>{restoreBusy ? "Verifying..." : "Verify & preview dry run"}</span>
            </button>
          </div>
        </form>

        {verifiedEnvelope && dryRun ? (
          <div className="subcard mt-16">
            <div className="card-head-row">
              <strong>Dry-run preview (created {verifiedEnvelope.createdAt.slice(0, 10)})</strong>
              <StatusBadge
                label={dryRun.safeToAppend ? "Safe to append" : "Conflicts detected"}
                tone={dryRun.safeToAppend ? "positive" : "danger"}
              />
            </div>
            <dl className="detail-grid mt-12">
              <div><dt>New ledger events</dt><dd>{dryRun.newCounts.ledgerEvents} (dup: {dryRun.duplicateCounts.ledgerEvents})</dd></div>
              <div><dt>New accounts</dt><dd>{dryRun.newCounts.accounts} (dup: {dryRun.duplicateCounts.accounts})</dd></div>
              <div><dt>New loans</dt><dd>{dryRun.newCounts.loans} (dup: {dryRun.duplicateCounts.loans})</dd></div>
              <div><dt>New goals</dt><dd>{dryRun.newCounts.goals} (dup: {dryRun.duplicateCounts.goals})</dd></div>
              <div><dt>Pending writes in file</dt><dd>{verifiedEnvelope.pendingWriteCount}</dd></div>
              <div><dt>Conflicting event IDs</dt><dd>{dryRun.conflictingLedgerEventIds.length}</dd></div>
            </dl>
            {!isAdmin && (dryRun.newCounts.accounts > 0 || dryRun.newCounts.householdMembers > 0) ? (
              <div className="alert alert-warn mt-12">
                Only an administrator can restore missing accounts or household member profiles.
              </div>
            ) : null}
            <div className="form-actions mt-16">
              <button
                type="button"
                className="pill"
                onClick={() => {
                  setVerifiedEnvelope(null);
                  setVerifiedPayload(null);
                  setDryRun(null);
                  setRestorePwd("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={restoreBusy || !dryRun.safeToAppend || dryRun.totalNewRecords === 0}
                onClick={() => void handleApplyAppendRestore()}
              >
                <Upload size={15} aria-hidden="true" />
                <span>Append {dryRun.totalNewRecords} new records</span>
              </button>
            </div>
            <p className="metric-note mt-12">
              For full disaster recovery preserving historical actor UIDs and server timestamps, use the owner-controlled procedure documented in <code>scripts/restore-backup-admin.mjs</code>.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
