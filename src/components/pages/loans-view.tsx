"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Gem, Plus } from "lucide-react";
import { formatBasisPoints, formatShortDate } from "@/lib/finance/primitives";
import { LOAN_TYPE_LABELS } from "@/lib/finance/types";
import { useOffdue } from "@/components/auth-provider";
import { DomainIcon, loanTypeIconName } from "@/components/icons/category-icons";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { MoneyValue } from "@/components/ui/money-value";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { StatusBadge } from "@/components/ui/status-badge";

type LoanTab = "active" | "closed" | "reconciliation";

export function LoansView() {
  const { loanSummaries, debtOverview, openQuickAdd } = useOffdue();
  const [tab, setTab] = useState<LoanTab>("active");

  const filtered = useMemo(() => {
    if (tab === "closed") return loanSummaries.filter((ls) => ls.loan.status === "closed");
    if (tab === "reconciliation") return loanSummaries.filter((ls) => ls.hasReconciliationFlag);
    return loanSummaries.filter((ls) => ls.loan.status !== "closed");
  }, [loanSummaries, tab]);

  return (
    <div className="stack-lg">
      <section className="grid">
        <article className="card">
          <div className="metric-label"><span>Verified outstanding principal</span></div>
          <div className="metric">
            {loanSummaries.length === 0 ? (
              <span className="unknown">No loans</span>
            ) : debtOverview.unknownBalanceLoansCount > 0 && debtOverview.verifiedOutstandingPaise === 0 ? (
              <span className="unknown">Unknown</span>
            ) : (
              <MoneyValue paise={debtOverview.verifiedOutstandingPaise} />
            )}
          </div>
          <div className="metric-note">
            {debtOverview.unknownBalanceLoansCount > 0
              ? `${debtOverview.unknownBalanceLoansCount} active loans have unknown principal`
              : "Based on verified opening balances minus allocated principal"}
          </div>
        </article>

        <article className="card">
          <div className="metric-label"><span>Loans closed</span></div>
          <div className="metric tabular-nums">
            {debtOverview.closedCount} / {debtOverview.totalCount}
          </div>
          <div className="metric-note">
            {debtOverview.loansClosedPercent !== null
              ? `${debtOverview.loansClosedPercent}% of loan count closed`
              : "No loans added"}
          </div>
        </article>

        <article className="card">
          <div className="metric-label"><span>Needs reconciliation</span></div>
          <div className="metric tabular-nums">{debtOverview.reconciliationCount}</div>
          <div className="metric-note">Unallocated payments or unknown terms</div>
        </article>

        <SpotlightCard variant="gold">
          <div className="metric-label">
            <span>Gold Vault</span>
            <Gem size={16} aria-hidden="true" />
          </div>
          <div className="metric metric-sm tabular-nums">
            {loanSummaries.filter((l) => l.loan.loanType === "gold").length} pledged
          </div>
          <div className="metric-note">
            <Link href="/gold-vault" className="text-link">Open Gold Vault →</Link>
          </div>
        </SpotlightCard>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div className="tab-row" role="tablist" aria-label="Loan status filter">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "active"}
              className={`tab-btn ${tab === "active" ? "tab-active" : ""}`}
              onClick={() => setTab("active")}
            >
              Active ({debtOverview.activeCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "closed"}
              className={`tab-btn ${tab === "closed" ? "tab-active" : ""}`}
              onClick={() => setTab("closed")}
            >
              Closed ({debtOverview.closedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "reconciliation"}
              className={`tab-btn ${tab === "reconciliation" ? "tab-active" : ""}`}
              onClick={() => setTab("reconciliation")}
            >
              Needs review ({debtOverview.reconciliationCount})
            </button>
          </div>

          <div className="action-row">
            <button type="button" className="pill" onClick={() => openQuickAdd({ action: "loan-payment" })}>
              Record payment
            </button>
            <button type="button" className="btn-primary" onClick={() => openQuickAdd({ action: "add-loan" })}>
              <Plus size={16} aria-hidden="true" />
              <span>Add loan</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind={tab === "closed" ? "loan-closed" : "no-loans"} size={64} />
            <div>
              <strong>No loans in this view</strong>
              Use Add loan to track personal, home, gold, vehicle, consumer, or informal loans. Unknown terms can be left blank.
            </div>
          </div>
        ) : (
          <div className="grid-cards mt-16">
            {filtered.map((ls) => {
              const targetHref =
                ls.loan.loanType === "gold"
                  ? `/gold-vault/${encodeURIComponent(ls.loan.loanId)}`
                  : `/loans/${encodeURIComponent(ls.loan.loanId)}`;
              return (
                <Link key={ls.loan.loanId} href={targetHref} className="subcard subcard-link row-enter">
                  <div className="card-head-row">
                    <div className="row-start">
                      <span className={`domain-tile ${ls.loan.loanType === "gold" ? "domain-tile-gold" : ""}`}>
                        <DomainIcon name={loanTypeIconName(ls.loan.loanType)} size={18} />
                      </span>
                      <div>
                        <strong>{ls.loan.name}</strong>
                        <div className="muted small-text">
                          {LOAN_TYPE_LABELS[ls.loan.loanType]} · {ls.loan.lender}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={
                        ls.loan.status === "closed"
                          ? "Closed"
                          : ls.hasReconciliationFlag
                            ? "Review"
                            : ls.loan.status === "overdue"
                              ? "Overdue"
                              : "Active"
                      }
                      tone={
                        ls.loan.status === "closed"
                          ? "neutral"
                          : ls.loan.status === "overdue"
                            ? "danger"
                            : ls.hasReconciliationFlag
                              ? "pending"
                              : "positive"
                      }
                      icon={
                        ls.loan.status === "closed"
                          ? "closed"
                          : ls.hasReconciliationFlag
                            ? "reconciliation"
                            : ls.loan.status === "overdue"
                              ? "overdue"
                              : "confirmed"
                      }
                    />
                  </div>

                  <div className="metric metric-sm mt-12">
                    <MoneyValue paise={ls.outstandingPrincipalPaise} unknownLabel="Principal unknown" />
                  </div>

                  <div className="metric-note tabular-nums">
                    Rate: {formatBasisPoints(ls.loan.interestRateBps)} · Next due:{" "}
                    {ls.loan.nextDueDate ? formatShortDate(ls.loan.nextDueDate) : "Unknown"}
                  </div>

                  {ls.repaymentPercent !== null ? (
                    <div className="progress-wrap mt-12">
                      <div className="progress-track" aria-label={`Principal repaid ${ls.repaymentPercent}%`}>
                        <div className="progress-fill" style={{ width: `${ls.repaymentPercent}%` }} />
                      </div>
                      <span className="small-text muted tabular-nums">
                        {ls.repaymentPercent}% of original principal repaid
                      </span>
                    </div>
                  ) : (
                    <div className="small-text muted mt-12">
                      Repayment % unavailable (original or verified principal unknown)
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
