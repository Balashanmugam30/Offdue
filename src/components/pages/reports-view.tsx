"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { deriveMonthlySummary, filterEffectiveEvents } from "@/lib/finance/engine";
import {
  exportAccountsCsv,
  exportGoalsCsv,
  exportLedgerEventsCsv,
  exportLoansCsv,
  triggerFileDownload,
} from "@/lib/finance/csv";
import { formatMonthLabel, formatShortDate } from "@/lib/finance/primitives";
import { useOffdue } from "@/components/auth-provider";
import { categoryIconName, DomainIcon } from "@/components/icons/category-icons";
import { ComparisonBarChart, StackedAllocationBar } from "@/components/ui/charts";
import { MoneyValue } from "@/components/ui/money-value";

export function ReportsView() {
  const {
    effectiveEvents,
    obligations,
    accountSummaries,
    loanSummaries,
    goldVaultSummary,
    goalSummaries,
    memberContributions,
    currentMonthKey,
    todayDate,
    accountNameMap,
    loanNameMap,
    goalNameMap,
    memberNameMap,
    pushToast,
  } = useOffdue();

  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const summary = useMemo(
    () => deriveMonthlySummary(effectiveEvents, obligations, monthKey),
    [effectiveEvents, obligations, monthKey]
  );

  const monthEvents = useMemo(
    () =>
      filterEffectiveEvents(effectiveEvents, {
        fromDate: `${monthKey}-01`,
        toDate: `${monthKey}-31`,
      }),
    [effectiveEvents, monthKey]
  );

  const totalLoanPrincipal = loanSummaries.reduce((a, b) => a + b.principalPaidPaise, 0);
  const totalLoanInterest = loanSummaries.reduce((a, b) => a + b.interestPaidPaise, 0);
  const totalLoanFees = loanSummaries.reduce((a, b) => a + b.feesPaidPaise + b.otherPaidPaise, 0);
  const totalLoanUnalloc = loanSummaries.reduce((a, b) => a + b.unallocatedPaidPaise, 0);

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <label className="field field-inline">
          <span>Report month</span>
          <input
            type="month"
            value={monthKey}
            onChange={(e) => {
              if (e.target.value) setMonthKey(e.target.value);
            }}
          />
        </label>
        <div className="action-row wrap-row">
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(
                exportLedgerEventsCsv(monthEvents, accountNameMap, loanNameMap, goalNameMap, memberNameMap),
                `offdue-ledger-${monthKey}.csv`,
                "text/csv;charset=utf-8"
              );
              pushToast("neutral", "Downloaded ledger CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Ledger CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportAccountsCsv(accountSummaries), `offdue-accounts-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Downloaded accounts CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Accounts CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportLoansCsv(loanSummaries), `offdue-loans-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Downloaded loans CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Loans CSV
          </button>
          <button
            type="button"
            className="pill"
            onClick={() => {
              triggerFileDownload(exportGoalsCsv(goalSummaries), `offdue-goals-${todayDate}.csv`, "text/csv;charset=utf-8");
              pushToast("neutral", "Downloaded goals CSV.");
            }}
          >
            <Download size={14} aria-hidden="true" /> Goals CSV
          </button>
        </div>
      </div>

      <div className="alert alert-info">
        CSV reports neutralize spreadsheet formulas and identify pending vs confirmed status. For full recoverable encrypted backups (AES-256-GCM), open Settings.
      </div>

      <section className="grid">
        <article className="card">
          <div className="metric-label"><span>Actual income</span></div>
          <div className="metric metric-sm"><MoneyValue paise={summary.actualIncomePaise} /></div>
          <div className="metric-note">Expected: <MoneyValue paise={summary.expectedIncomePaise} /></div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Actual operating &amp; financing expense</span></div>
          <div className="metric metric-sm"><MoneyValue paise={summary.totalActualOperatingAndFinancingExpensePaise} /></div>
          <div className="metric-note">Planned: <MoneyValue paise={summary.plannedExpensesPaise} /></div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Net cash flow</span></div>
          <div className="metric metric-sm"><MoneyValue paise={summary.actualNetCashFlowPaise} signed /></div>
          <div className="metric-note">{formatMonthLabel(monthKey)}</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Gold actual interest paid (all time)</span></div>
          <div className="metric metric-sm"><MoneyValue paise={goldVaultSummary.totalActualInterestPaidPaise} /></div>
          <div className="metric-note">Reserve: <MoneyValue paise={goldVaultSummary.totalEstimatedReservePaise} unknownLabel="None" /></div>
        </article>
      </section>

      <section className="card">
        <h2 className="section-title">Planned vs actual ({formatMonthLabel(monthKey)})</h2>
        <div className="mt-16">
          <ComparisonBarChart
            title={`Planned versus actual for ${formatMonthLabel(monthKey)}`}
            primaryLabel="Actual"
            secondaryLabel="Planned"
            data={[
              {
                label: "Income",
                primaryPaise: summary.actualIncomePaise,
                secondaryPaise: summary.expectedIncomePaise,
              },
              {
                label: "Expenses",
                primaryPaise: summary.totalActualOperatingAndFinancingExpensePaise,
                secondaryPaise: summary.plannedExpensesPaise,
              },
            ]}
          />
        </div>
      </section>

      <section className="section-grid">
        <article className="card">
          <h2 className="section-title">Expense category drill-down</h2>
          <p className="section-sub">Select a category to inspect underlying ledger transactions.</p>
          {summary.expenseByCategory.length === 0 ? (
            <div className="empty">No expenses recorded in {formatMonthLabel(monthKey)}.</div>
          ) : (
            <div className="dues">
              {summary.expenseByCategory.map((cat) => {
                const isOpen = expandedCategory === cat.category;
                const matches = monthEvents.filter(
                  (ev) =>
                    (ev.effectiveType === "expense" && (ev.category || "Other expense") === cat.category) ||
                    (cat.category === "Loan interest & fees" && ev.effectiveType === "loan-payment")
                );
                return (
                  <div key={cat.category} className="accordion-item">
                    <button
                      type="button"
                      className="accordion-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedCategory(isOpen ? null : cat.category)}
                    >
                      <span className="row-start">
                        {isOpen ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
                        <span className="domain-tile" style={{ width: 28, height: 28, borderRadius: 8 }}>
                          <DomainIcon name={categoryIconName(cat.category)} size={15} />
                        </span>
                        <strong>{cat.category}</strong>
                        <span className="muted small-text">({matches.length})</span>
                      </span>
                      <MoneyValue paise={cat.amountPaise} />
                    </button>
                    {isOpen ? (
                      <div className="accordion-body">
                        {matches.map((ev) => (
                          <Link
                            key={ev.eventId}
                            href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                            className="due due-link"
                          >
                            <span>{formatShortDate(ev.occurredDate)} · {ev.notes || ev.category}</span>
                            <MoneyValue paise={ev.amountPaise} />
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="card">
          <h2 className="section-title">Principal vs interest (all recorded loan payments)</h2>
          <div className="mt-16">
            <StackedAllocationBar
              principalPaise={totalLoanPrincipal}
              interestPaise={totalLoanInterest}
              feesPaise={totalLoanFees}
              unallocatedPaise={totalLoanUnalloc}
            />
          </div>
          <div className="mt-16">
            <h3 className="section-title">Family contributions summary</h3>
            <div className="dues">
              {memberContributions.members.map((mc) => (
                <div key={mc.member.memberId} className="due">
                  <span>{mc.member.displayName}</span>
                  <MoneyValue paise={mc.actualContributionPaise} />
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
