"use client";

import Link from "next/link";
import { Gem, Plus } from "lucide-react";
import { formatShortDate, formatWeight } from "@/lib/finance/primitives";
import { JEWELLERY_TYPE_LABELS } from "@/lib/finance/types";
import { useOffdue } from "@/components/auth-provider";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { JewelleryIllustration } from "@/components/icons/jewellery-illustrations";
import { MoneyValue } from "@/components/ui/money-value";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { StatusBadge } from "@/components/ui/status-badge";

export function GoldVaultView() {
  const { goldVaultSummary, openQuickAdd } = useOffdue();

  return (
    <div className="stack-lg">
      <div className="alert alert-info">
        Gold loans are tracked distinctly from monthly EMI loans. Estimated interest reserves are planning buffers only — not actual monthly bills. Redemption amounts reflect verified lender quotes only, never market gold-price estimates.
      </div>

      <section className="grid">
        <SpotlightCard variant="gold">
          <div className="metric-label">
            <span>Pledged principal outstanding</span>
            <Gem size={16} aria-hidden="true" />
          </div>
          <div className="metric metric-sm">
            {goldVaultSummary.goldLoans.length === 0 ? (
              <span className="unknown">No gold pledges</span>
            ) : goldVaultSummary.hasUnknownOutstanding && goldVaultSummary.totalOutstandingPaise === 0 ? (
              <span className="unknown">Unknown</span>
            ) : (
              <MoneyValue paise={goldVaultSummary.totalOutstandingPaise} />
            )}
          </div>
          <div className="metric-note">
            Total weight: {goldVaultSummary.totalWeightMg > 0 ? formatWeight(goldVaultSummary.totalWeightMg, "sovereign") : "0 g"}
          </div>
        </SpotlightCard>

        <article className="card">
          <div className="metric-label"><span>Estimated interest reserve</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={goldVaultSummary.totalEstimatedReservePaise} unknownLabel="Not set" />
          </div>
          <div className="metric-note">Optional planning reserve (not a bill)</div>
        </article>

        <article className="card">
          <div className="metric-label"><span>Actual interest paid</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={goldVaultSummary.totalActualInterestPaidPaise} />
          </div>
          <div className="metric-note">Confirmed from ledger payments</div>
        </article>

        <article className="card">
          <div className="metric-label"><span>Verified redemption quotes</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={goldVaultSummary.totalVerifiedRedemptionQuotesPaise} unknownLabel="No quote yet" />
          </div>
          <div className="metric-note">
            {goldVaultSummary.quotedCount} of {goldVaultSummary.goldLoans.length} pledges quoted
          </div>
        </article>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Pledged jewellery items</h2>
            <p className="section-sub">Track weight, purity, verified lender quotes, and redemption status.</p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => openQuickAdd({ action: "add-loan" })}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add gold loan</span>
          </button>
        </div>

        {goldVaultSummary.goldLoans.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="no-gold-pledges" size={72} />
            <div>
              <strong>Gold Vault is empty</strong>
              Use Add loan and choose loan type &ldquo;Gold loan&rdquo; to track pledged chains, rings, earrings, bracelets, or other jewellery.
            </div>
          </div>
        ) : (
          <div className="grid-cards mt-16">
            {goldVaultSummary.goldLoans.map((gl) => {
              const gd = gl.loan.goldDetails;
              return (
                <Link
                  key={gl.loan.loanId}
                  href={`/gold-vault/${encodeURIComponent(gl.loan.loanId)}`}
                  className="subcard subcard-gold subcard-link row-enter"
                >
                  <div className="card-head-row">
                    <div className="row-start">
                      <span className="jewellery-slot">
                        <JewelleryIllustration type={gd?.jewelleryType ?? "other"} size={48} />
                      </span>
                      <div>
                        <strong>{gd?.itemName ?? gl.loan.name}</strong>
                        <div className="muted small-text">
                          {gd ? JEWELLERY_TYPE_LABELS[gd.jewelleryType] : "Gold loan"} · {gl.loan.lender}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={gd?.redemptionStatus ?? gl.loan.status}
                      tone={gd?.redemptionStatus === "redeemed" ? "positive" : gd?.redemptionStatus === "quote-received" ? "gold" : "neutral"}
                    />
                  </div>

                  <div className="metric metric-sm mt-12">
                    <MoneyValue paise={gl.outstandingPrincipalPaise} unknownLabel="Principal unknown" />
                  </div>

                  <div className="metric-note tabular-nums">
                    Weight: {gd ? formatWeight(gd.weightMilligrams, gd.weightUnit) : "Unknown"}
                    {gd?.purity ? ` · ${gd.purity}` : ""}
                  </div>
                  <div className="metric-note">
                    Maturity: {gl.loan.maturityDate ? formatShortDate(gl.loan.maturityDate) : "Unknown"}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
