"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Edit3, RotateCcw } from "lucide-react";
import {
  decimalRupeesToPaise,
  formatKolkataDate,
  formatShortDate,
  newEventId,
  paiseToDecimalString,
} from "@/lib/finance/primitives";
import { createLedgerEventIdempotent } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function TransactionDetailView({ eventId }: { eventId: string }) {
  const {
    client,
    user,
    workspaceId,
    effectiveEvents,
    accountNameMap,
    loanNameMap,
    goalNameMap,
    memberNameMap,
    pushToast,
  } = useOffdue();

  const ev = useMemo(
    () => effectiveEvents.find((e) => e.eventId === eventId),
    [effectiveEvents, eventId]
  );

  const relatedEvents = useMemo(
    () =>
      ev
        ? effectiveEvents.filter(
            (x) =>
              x.referenceEventId === ev.eventId ||
              ev.referenceEventId === x.eventId
          )
        : [],
    [effectiveEvents, ev]
  );

  const [correctOpen, setCorrectOpen] = useState(false);
  const [reverseOpen, setReverseOpen] = useState(false);
  const [newAmount, setNewAmount] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newNote, setNewNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const retryIdRef = useRef<string | null>(null);

  if (!ev) {
    return (
      <section className="card page-card">
        <Link href="/money" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Money
        </Link>
        <div className="empty mt-16">
          <strong>Transaction not found</strong>
          This ledger event ID does not exist in your authorized workspace.
        </div>
      </section>
    );
  }

  const canModifyViaAudit =
    ev.type !== "reversal" && !ev.isReversed && !ev.isSuperseded && ev.syncState !== "rejected";

  const openCorrection = () => {
    retryIdRef.current = newEventId();
    setNewAmount(paiseToDecimalString(ev.amountPaise));
    setNewDate(ev.occurredDate);
    setNewNote(ev.notes ?? "");
    setError(null);
    setCorrectOpen(true);
  };

  const openReversal = () => {
    retryIdRef.current = newEventId();
    setNewNote("");
    setError(null);
    setReverseOpen(true);
  };

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || busy) return;
    setError(null);
    setBusy(true);
    try {
      const amountPaise = decimalRupeesToPaise(newAmount.trim());
      if (amountPaise <= 0 && ev.effectiveType !== "opening-balance") {
        setError("Corrected amount must be greater than zero.");
        setBusy(false);
        return;
      }

      // If correcting a loan payment, preserve principal/interest/fee ratio or flag unallocated if changed.
      const allocation =
        ev.effectiveType === "loan-payment"
          ? amountPaise === ev.amountPaise && ev.allocation
            ? ev.allocation
            : {
                principalPaise: 0,
                interestPaise: 0,
                feePaise: 0,
                otherPaise: 0,
                unallocatedPaise: amountPaise,
                status: "reconciliation-required" as const,
              }
          : undefined;

      const corrId = retryIdRef.current ?? newEventId();
      const res = await createLedgerEventIdempotent(
        client.db,
        workspaceId,
        user.uid,
        corrId,
        {
          type: "correction",
          replacementType: ev.effectiveType,
          referenceEventId: ev.eventId,
          amountPaise,
          occurredDate: newDate,
          accountId: ev.accountId,
          toAccountId: ev.toAccountId,
          loanId: ev.loanId,
          goalId: ev.goalId,
          obligationId: ev.obligationId,
          householdMemberId: ev.householdMemberId,
          category: ev.category,
          notes: newNote.trim() || "Correction entry",
          paymentMode: ev.paymentMode,
          allocation,
        }
      );
      setBusy(false);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setCorrectOpen(false);
      pushToast("positive", "Correction appended. Original event remains preserved in audit history.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid correction input.");
      setBusy(false);
    }
  };

  const submitReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || busy) return;
    setError(null);
    setBusy(true);
    const revId = retryIdRef.current ?? newEventId();
    const res = await createLedgerEventIdempotent(
      client.db,
      workspaceId,
      user.uid,
      revId,
      {
        type: "reversal",
        referenceEventId: ev.eventId,
        amountPaise: ev.amountPaise,
        occurredDate: ev.occurredDate,
        accountId: ev.accountId,
        toAccountId: ev.toAccountId,
        loanId: ev.loanId,
        goalId: ev.goalId,
        category: "Reversal",
        notes: newNote.trim() || `Reversal of ${ev.eventId}`,
      }
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setReverseOpen(false);
    pushToast("positive", "Reversal appended. Effect removed from totals without deleting history.");
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <Link href="/money" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Money
        </Link>
        {canModifyViaAudit ? (
          <div className="action-row">
            <button type="button" className="pill" onClick={openCorrection}>
              <Edit3 size={15} aria-hidden="true" />
              <span>Append correction</span>
            </button>
            <button type="button" className="pill" onClick={openReversal}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reverse entry</span>
            </button>
          </div>
        ) : null}
      </div>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">{ev.category || ev.effectiveType}</h2>
            <p className="section-sub">
              Event ID: <code>{ev.eventId}</code>
            </p>
          </div>
          <div className="row-end">
            {ev.isReversed ? <StatusBadge label="Reversed" tone="neutral" /> : null}
            {ev.isSuperseded ? <StatusBadge label="Superseded" tone="neutral" /> : null}
            <StatusBadge
              label={
                ev.syncState === "reconciliation-required"
                  ? "Reconciliation required"
                  : ev.syncState === "pending"
                    ? "Pending sync"
                    : "Confirmed"
              }
              tone={
                ev.syncState === "reconciliation-required"
                  ? "pending"
                  : ev.syncState === "pending"
                    ? "info"
                    : "positive"
              }
            />
          </div>
        </div>

        <div className="metric mt-16">
          <MoneyValue paise={ev.amountPaise} />
        </div>

        <dl className="detail-grid mt-16">
          <div>
            <dt>Event type</dt>
            <dd>
              {ev.type}
              {ev.replacementType ? ` → ${ev.replacementType}` : ""}
            </dd>
          </div>
          <div>
            <dt>Occurrence date (IST)</dt>
            <dd>{formatShortDate(ev.occurredDate)}</dd>
          </div>
          <div>
            <dt>Server accepted time</dt>
            <dd>{ev.acceptedAt ? formatKolkataDate(new Date(ev.acceptedAt)) : "Pending server timestamp"}</dd>
          </div>
          <div>
            <dt>Actor UID</dt>
            <dd><code>{ev.actorUid}</code></dd>
          </div>
          <div>
            <dt>Account</dt>
            <dd>
              {ev.accountId ? accountNameMap.get(ev.accountId) ?? ev.accountId : "None (earmark / marker)"}
              {ev.toAccountId ? ` → ${accountNameMap.get(ev.toAccountId) ?? ev.toAccountId}` : ""}
            </dd>
          </div>
          <div>
            <dt>Linked loan / goal</dt>
            <dd>
              {ev.loanId
                ? loanNameMap.get(ev.loanId) ?? ev.loanId
                : ev.goalId
                  ? goalNameMap.get(ev.goalId) ?? ev.goalId
                  : "None"}
            </dd>
          </div>
          <div>
            <dt>Household member</dt>
            <dd>{ev.householdMemberId ? memberNameMap.get(ev.householdMemberId) ?? ev.householdMemberId : "Unassigned"}</dd>
          </div>
          <div>
            <dt>Notes</dt>
            <dd>{ev.notes || "—"}</dd>
          </div>
        </dl>

        {ev.allocation ? (
          <div className="subcard mt-16">
            <h3 className="section-title">Loan payment allocation</h3>
            <dl className="detail-grid mt-12">
              <div><dt>Principal</dt><dd><MoneyValue paise={ev.allocation.principalPaise} /></dd></div>
              <div><dt>Interest</dt><dd><MoneyValue paise={ev.allocation.interestPaise} /></dd></div>
              <div><dt>Fees</dt><dd><MoneyValue paise={ev.allocation.feePaise} /></dd></div>
              <div><dt>Other</dt><dd><MoneyValue paise={ev.allocation.otherPaise} /></dd></div>
              <div><dt>Unallocated</dt><dd><MoneyValue paise={ev.allocation.unallocatedPaise} /></dd></div>
              <div><dt>Allocation status</dt><dd>{ev.allocation.status}</dd></div>
            </dl>
          </div>
        ) : null}

        {ev.postings && ev.postings.length > 0 ? (
          <div className="subcard mt-16">
            <h3 className="section-title">Balanced ledger postings</h3>
            <div className="table-scroll mt-12">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Side</th>
                    <th>Ledger account</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {ev.postings.map((p, idx) => (
                    <tr key={`${p.ledgerAccount}-${idx}`}>
                      <td>{p.side}</td>
                      <td><code>{p.ledgerAccount}</code></td>
                      <td className="num"><MoneyValue paise={p.amountPaise} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      {relatedEvents.length > 0 ? (
        <section className="card">
          <h2 className="section-title">Audit &amp; correction trail</h2>
          <div className="dues">
            {relatedEvents.map((rel) => (
              <Link
                key={rel.eventId}
                href={`/money/transactions/${encodeURIComponent(rel.eventId)}`}
                className="due due-link"
              >
                <div>
                  <b>{rel.type} · {rel.category || rel.effectiveType}</b>
                  <small>{formatShortDate(rel.occurredDate)} · {rel.eventId}</small>
                </div>
                <MoneyValue paise={rel.amountPaise} />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={correctOpen}
        onClose={() => setCorrectOpen(false)}
        title="Append correction event"
        description="Immutable ledger entries cannot be overwritten. This appends a replacement event linked to the original."
        variant="dialog"
      >
        <form onSubmit={submitCorrection} className="form-stack">
          {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}
          <div className="alert alert-info">
            Original event ({ev.eventId.slice(0, 8)}…) will be marked superseded so it is never counted twice.
          </div>
          <div className="form-grid">
            <label className="field">
              <span>Corrected amount (₹)</span>
              <input
                type="text"
                inputMode="decimal"
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Occurrence date (IST)</span>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span>Reason / note</span>
            <textarea
              rows={2}
              maxLength={500}
              required
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setCorrectOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Appending..." : "Confirm correction"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={reverseOpen}
        onClose={() => setReverseOpen(false)}
        title="Reverse this entry"
        description="Appends a reversal marker that cancels this event's effect while preserving full history."
        variant="dialog"
      >
        <form onSubmit={submitReversal} className="form-stack">
          {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}
          <div className="alert alert-warn">
            Reversing removes <MoneyValue paise={ev.amountPaise} /> from derived account balances and totals. Duplicate reversals are blocked.
          </div>
          <label className="field">
            <span>Reason for reversal</span>
            <textarea
              rows={2}
              maxLength={500}
              required
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setReverseOpen(false)}>Cancel</button>
            <button type="submit" className="btn-danger" disabled={busy}>
              {busy ? "Reversing..." : "Confirm reversal"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
