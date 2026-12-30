"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { formatBasisPoints, formatShortDate } from "@/lib/finance/primitives";
import { LOAN_TYPE_LABELS } from "@/lib/finance/types";
import { updateLoanMetadata } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { DomainIcon, loanTypeIconName } from "@/components/icons/category-icons";
import { StackedAllocationBar } from "@/components/ui/charts";
import { CompletionMoment } from "@/components/ui/completion-badge";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function LoanDetailView({ loanId }: { loanId: string }) {
  const {
    client,
    isAdmin,
    workspaceId,
    loanSummaries,
    memberNameMap,
    todayDate,
    openQuickAdd,
    pushToast,
  } = useOffdue();

  const summary = useMemo(
    () => loanSummaries.find((l) => l.loan.loanId === loanId),
    [loanSummaries, loanId]
  );

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closureDate, setClosureDate] = useState(todayDate);
  const [closureNote, setClosureNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (!summary) {
    return (
      <section className="card page-card">
        <Link href="/loans" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Loans
        </Link>
        <div className="empty mt-16">
          <strong>Loan not found</strong>
          This loan ID does not exist in your workspace.
        </div>
      </section>
    );
  }

  const { loan } = summary;

  const handleCloseLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !isAdmin || busy) return;
    setBusy(true);
    const res = await updateLoanMetadata(client.db, workspaceId, loanId, {
      status: "closed",
      verificationStatus: "verified",
      closureDate,
      closureNote: closureNote.trim() || "Verified closure recorded by administrator.",
    });
    setBusy(false);
    if (!res.ok) {
      pushToast("danger", res.message);
      return;
    }
    setCloseModalOpen(false);
    pushToast("positive", `Marked "${loan.name}" closed with closure evidence.`);
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <Link href="/loans" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Loans
        </Link>
        <div className="action-row">
          {loan.status !== "closed" ? (
            <>
              <button
                type="button"
                className="btn-primary"
                onClick={() => openQuickAdd({ action: "loan-payment", loanId })}
              >
                Record payment
              </button>
              {isAdmin ? (
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    setClosureDate(todayDate);
                    setClosureNote("");
                    setCloseModalOpen(true);
                  }}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Mark verified closed</span>
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {loan.status === "closed" && loan.verificationStatus === "verified" ? (
        <CompletionMoment
          label="Verified loan closure recorded"
          detail={loan.closureDate ? `Closed ${formatShortDate(loan.closureDate)} · ${loan.closureNote}` : loan.closureNote}
        />
      ) : null}

      {summary.hasReconciliationFlag ? (
        <div className="alert alert-warn">
          This loan has unallocated payments, unknown opening principal, or a reconciliation mismatch. Actual cash payments are preserved — principal reduction is never fabricated.
        </div>
      ) : null}

      <section className="card">
        <div className="card-head-row">
          <div className="row-start">
            <span className={`domain-tile ${loan.loanType === "gold" ? "domain-tile-gold" : ""}`}>
              <DomainIcon name={loanTypeIconName(loan.loanType)} size={20} />
            </span>
            <div>
              <h2 className="section-title">{loan.name}</h2>
              <p className="section-sub">
                {LOAN_TYPE_LABELS[loan.loanType]} · {loan.lender}
              </p>
            </div>
          </div>
          <div className="row-end">
            <StatusBadge label={loan.verificationStatus} tone={loan.verificationStatus === "verified" ? "positive" : "pending"} />
            <StatusBadge label={loan.status} tone={loan.status === "closed" ? "neutral" : loan.status === "overdue" ? "danger" : "info"} />
          </div>
        </div>

        <div className="grid-3 mt-16">
          <div className="subcard">
            <div className="metric-label">Outstanding principal</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.outstandingPrincipalPaise} unknownLabel="Unknown" />
            </div>
            <div className="metric-note">
              Original: <MoneyValue paise={loan.originalPrincipalPaise} unknownLabel="Unknown" />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Total cash paid</div>
            <div className="metric metric-sm"><MoneyValue paise={summary.totalCashPaidPaise} /></div>
            <div className="metric-note">Principal + interest + fees + unallocated</div>
          </div>
          <div className="subcard">
            <div className="metric-label">Principal repayment progress</div>
            <div className="metric metric-sm tabular-nums">
              {summary.repaymentPercent !== null ? `${summary.repaymentPercent}%` : "Unknown"}
            </div>
            <div className="metric-note">Shown only when original &amp; verified balances exist</div>
          </div>
        </div>

        <div className="mt-16">
          <StackedAllocationBar
            principalPaise={summary.principalPaidPaise}
            interestPaise={summary.interestPaidPaise}
            feesPaise={summary.feesPaidPaise + summary.otherPaidPaise}
            unallocatedPaise={summary.unallocatedPaidPaise}
          />
        </div>

        <dl className="detail-grid mt-16">
          <div><dt>Interest rate</dt><dd>{formatBasisPoints(loan.interestRateBps)}</dd></div>
          <div><dt>Calculation method</dt><dd>{loan.interestMethod}</dd></div>
          <div><dt>Scheduled EMI</dt><dd><MoneyValue paise={loan.emiAmountPaise} unknownLabel="Not monthly / unknown" /></dd></div>
          <div><dt>Payment frequency</dt><dd>{loan.paymentFrequency}</dd></div>
          <div><dt>Start date</dt><dd>{loan.startDate ? formatShortDate(loan.startDate) : "Unknown"}</dd></div>
          <div><dt>Next due date</dt><dd>{loan.nextDueDate ? formatShortDate(loan.nextDueDate) : "Unknown"}</dd></div>
          <div><dt>Maturity date</dt><dd>{loan.maturityDate ? formatShortDate(loan.maturityDate) : "Unknown"}</dd></div>
          <div><dt>Responsible member</dt><dd>{loan.responsibleMemberId ? memberNameMap.get(loan.responsibleMemberId) ?? loan.responsibleMemberId : "Shared"}</dd></div>
          {loan.status === "closed" ? (
            <>
              <div><dt>Closure date</dt><dd>{loan.closureDate ? formatShortDate(loan.closureDate) : "Recorded"}</dd></div>
              <div><dt>Closure note</dt><dd>{loan.closureNote || "—"}</dd></div>
            </>
          ) : null}
          <div><dt>Notes</dt><dd>{loan.notes || "—"}</dd></div>
        </dl>
      </section>

      <section className="card">
        <h2 className="section-title">Payment &amp; disbursement history ({summary.paymentEvents.length})</h2>
        {summary.paymentEvents.length === 0 ? (
          <div className="empty">No payments recorded for this loan yet.</div>
        ) : (
          <div className="dues">
            {summary.paymentEvents.map((ev) => (
              <Link
                key={ev.eventId}
                href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                className="due due-link"
              >
                <div>
                  <b>{ev.effectiveType === "loan-disbursement" ? "Disbursement" : ev.paymentMode || "Loan payment"}</b>
                  <small>
                    {formatShortDate(ev.occurredDate)}
                    {ev.allocation
                      ? ` · P: ₹${(ev.allocation.principalPaise / 100).toFixed(2)} · I: ₹${(ev.allocation.interestPaise / 100).toFixed(2)} · U: ₹${(ev.allocation.unallocatedPaise / 100).toFixed(2)}`
                      : ""}
                  </small>
                </div>
                <div className="row-end">
                  <MoneyValue paise={ev.amountPaise} />
                  <StatusBadge
                    label={ev.allocation?.status === "reconciliation-required" ? "Review" : ev.syncState}
                    tone={ev.allocation?.status === "reconciliation-required" ? "pending" : ev.syncState === "pending" ? "info" : "positive"}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        title="Mark loan closed"
        description="Loans are never closed automatically from an estimated balance alone. Record verified lender closure evidence."
        variant="dialog"
      >
        <form onSubmit={handleCloseLoan} className="form-stack">
          <label className="field">
            <span>Verified closure date</span>
            <input
              type="date"
              required
              value={closureDate}
              onChange={(e) => setClosureDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Closure confirmation note (no account passwords/numbers)</span>
            <textarea
              rows={2}
              maxLength={300}
              required
              placeholder="e.g. No-dues confirmation received from lender"
              value={closureNote}
              onChange={(e) => setClosureNote(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setCloseModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Confirm loan closed"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
