"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import {
  decimalRupeesToPaise,
  formatBasisPoints,
  formatShortDate,
  formatWeight,
  paiseToDecimalString,
} from "@/lib/finance/primitives";
import { JEWELLERY_TYPE_LABELS, type RedemptionStatus } from "@/lib/finance/types";
import { updateLoanMetadata } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { JewelleryIllustration } from "@/components/icons/jewellery-illustrations";
import { CompletionMoment } from "@/components/ui/completion-badge";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { StatusBadge } from "@/components/ui/status-badge";

export function GoldLoanDetailView({ loanId }: { loanId: string }) {
  const { client, isAdmin, workspaceId, loanSummaries, todayDate, openQuickAdd, pushToast } = useOffdue();

  const summary = useMemo(
    () => loanSummaries.find((l) => l.loan.loanId === loanId && l.loan.loanType === "gold"),
    [loanSummaries, loanId]
  );

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteStr, setQuoteStr] = useState("");
  const [quoteDate, setQuoteDate] = useState(todayDate);
  const [reserveStr, setReserveStr] = useState("");
  const [redemptionStatus, setRedemptionStatus] = useState<RedemptionStatus>("quote-received");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!summary) {
    return (
      <section className="card page-card">
        <Link href="/gold-vault" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Gold Vault
        </Link>
        <div className="empty mt-16">
          <strong>Gold pledge not found</strong>
          This gold loan record does not exist in your workspace.
        </div>
      </section>
    );
  }

  const { loan } = summary;
  const gd = loan.goldDetails;

  const openQuoteModal = () => {
    setError(null);
    setQuoteStr(
      gd?.verifiedRedemptionQuotePaise !== null && gd?.verifiedRedemptionQuotePaise !== undefined
        ? paiseToDecimalString(gd.verifiedRedemptionQuotePaise)
        : ""
    );
    setQuoteDate(gd?.redemptionQuoteDate || todayDate);
    setReserveStr(
      gd?.estimatedInterestReservePaise !== null && gd?.estimatedInterestReservePaise !== undefined
        ? paiseToDecimalString(gd.estimatedInterestReservePaise)
        : ""
    );
    setRedemptionStatus(gd?.redemptionStatus ?? "pledged");
    setQuoteOpen(true);
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !isAdmin || !gd || busy) return;
    setError(null);
    setBusy(true);
    try {
      const nextQuote = quoteStr.trim() ? decimalRupeesToPaise(quoteStr.trim()) : null;
      const nextReserve = reserveStr.trim() ? decimalRupeesToPaise(reserveStr.trim()) : null;
      const res = await updateLoanMetadata(client.db, workspaceId, loanId, {
        goldDetails: {
          ...gd,
          verifiedRedemptionQuotePaise: nextQuote,
          redemptionQuoteDate: nextQuote !== null ? quoteDate : "",
          estimatedInterestReservePaise: nextReserve,
          redemptionStatus,
        },
        ...(redemptionStatus === "redeemed" && loan.status !== "closed"
          ? { status: "closed", closureDate: todayDate, closureNote: "Jewellery redeemed." }
          : {}),
      });
      setBusy(false);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setQuoteOpen(false);
      pushToast("positive", "Updated verified gold pledge details.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid amount.");
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <Link href="/gold-vault" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Gold Vault
        </Link>
        <div className="action-row">
          <button
            type="button"
            className="btn-primary"
            onClick={() => openQuickAdd({ action: "loan-payment", loanId })}
          >
            Record interest / payment
          </button>
          {isAdmin && gd ? (
            <button type="button" className="pill" onClick={openQuoteModal}>
              Update quote / reserve
            </button>
          ) : null}
        </div>
      </div>

      {gd?.redemptionStatus === "redeemed" ? (
        <CompletionMoment
          label="Jewellery redeemed"
          detail={loan.closureDate ? `Recorded ${formatShortDate(loan.closureDate)}` : "Verified closure recorded."}
        />
      ) : null}

      <SpotlightCard variant="gold">
        <div className="card-head-row">
          <div className="row-start">
            <span className="jewellery-slot">
              <JewelleryIllustration type={gd?.jewelleryType ?? "other"} size={50} />
            </span>
            <div>
              <h2 className="section-title">{gd?.itemName ?? loan.name}</h2>
              <p className="section-sub">
                {gd ? JEWELLERY_TYPE_LABELS[gd.jewelleryType] : "Gold loan"} · {loan.lender}
              </p>
            </div>
          </div>
          <StatusBadge
            label={gd?.redemptionStatus ?? loan.status}
            tone={gd?.redemptionStatus === "redeemed" ? "positive" : "gold"}
          />
        </div>

        <div className="grid mt-16">
          <div className="subcard">
            <div className="metric-label">Outstanding principal</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.outstandingPrincipalPaise} unknownLabel="Unknown" />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Estimated interest reserve</div>
            <div className="metric metric-sm">
              <MoneyValue paise={gd?.estimatedInterestReservePaise} unknownLabel="Not set" />
            </div>
            <div className="metric-note">Optional buffer, not a monthly bill</div>
          </div>
          <div className="subcard">
            <div className="metric-label">Actual interest paid</div>
            <div className="metric metric-sm"><MoneyValue paise={summary.interestPaidPaise} /></div>
          </div>
          <div className="subcard">
            <div className="metric-label">Verified redemption quote</div>
            <div className="metric metric-sm">
              <MoneyValue paise={gd?.verifiedRedemptionQuotePaise} unknownLabel="Not received" />
            </div>
            <div className="metric-note">
              {gd?.redemptionQuoteDate ? `Quoted ${formatShortDate(gd.redemptionQuoteDate)}` : "Quote only from lender"}
            </div>
          </div>
        </div>

        <dl className="detail-grid mt-16">
          <div><dt>Weight</dt><dd>{gd ? formatWeight(gd.weightMilligrams, gd.weightUnit) : "Unknown"}</dd></div>
          <div><dt>Purity</dt><dd>{gd?.purity || "Unknown"}</dd></div>
          <div><dt>Pledge date</dt><dd>{gd?.pledgeDate ? formatShortDate(gd.pledgeDate) : "Unknown"}</dd></div>
          <div><dt>Interest rate</dt><dd>{formatBasisPoints(loan.interestRateBps)}</dd></div>
          <div><dt>Interest schedule</dt><dd>{gd?.interestSchedule || "Unknown"}</dd></div>
          <div><dt>Maturity date</dt><dd>{loan.maturityDate ? formatShortDate(loan.maturityDate) : "Unknown"}</dd></div>
        </dl>
      </SpotlightCard>

      <section className="card">
        <h2 className="section-title">Payment history ({summary.paymentEvents.length})</h2>
        {summary.paymentEvents.length === 0 ? (
          <div className="empty">No interest or principal payments recorded yet.</div>
        ) : (
          <div className="dues">
            {summary.paymentEvents.map((ev) => (
              <Link
                key={ev.eventId}
                href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                className="due due-link"
              >
                <div>
                  <b>{ev.paymentMode || ev.effectiveType}</b>
                  <small>{formatShortDate(ev.occurredDate)}</small>
                </div>
                <MoneyValue paise={ev.amountPaise} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title="Update gold pledge terms"
        description="Enter only a verified redemption quote received from the lender — never an estimated market gold price."
        variant="dialog"
      >
        <form onSubmit={handleSaveQuote} className="form-stack">
          {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}
          <div className="form-grid">
            <label className="field">
              <span>Verified redemption quote (₹, optional)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="Blank if unknown"
                value={quoteStr}
                onChange={(e) => setQuoteStr(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Quote date</span>
              <input
                type="date"
                value={quoteDate}
                onChange={(e) => setQuoteDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Estimated interest reserve (₹)</span>
              <input
                type="text"
                inputMode="decimal"
                value={reserveStr}
                onChange={(e) => setReserveStr(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Redemption status</span>
              <select
                value={redemptionStatus}
                onChange={(e) => setRedemptionStatus(e.target.value as RedemptionStatus)}
              >
                <option value="pledged">Pledged</option>
                <option value="quote-received">Quote received</option>
                <option value="redeemed">Redeemed</option>
                <option value="unknown">Unknown</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setQuoteOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Save details"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
