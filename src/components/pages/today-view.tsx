"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Gem,
  Landmark,
  PiggyBank,
  WalletCards,
} from "lucide-react";
import { deriveCalendarItems } from "@/lib/finance/engine";
import { formatMonthLabel, formatShortDate, formatWeight } from "@/lib/finance/primitives";
import { useOffdue } from "@/components/auth-provider";
import { categoryIconName, DomainIcon } from "@/components/icons/category-icons";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { OnboardingChecklist } from "@/components/ui/onboarding-sheet";
import { MoneyValue } from "@/components/ui/money-value";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { MoneyFlowSankey } from "@/components/ui/charts";

export function TodayView() {
  const {
    member,
    accounts,
    loans,
    goals,
    obligations,
    effectiveEvents,
    cashPosition,
    monthlySummary,
    debtOverview,
    goldVaultSummary,
    rejectedEvents,
    dismissRejectedEvent,
    sync,
    todayDate,
    currentMonthKey,
    accountNameMap,
    openQuickAdd,
  } = useOffdue();

  const calendarItems = useMemo(
    () =>
      deriveCalendarItems(
        obligations,
        loans,
        goals,
        effectiveEvents,
        currentMonthKey,
        todayDate
      ),
    [obligations, loans, goals, effectiveEvents, currentMonthKey, todayDate]
  );

  const upcomingItems = useMemo(
    () =>
      calendarItems
        .filter((item) => item.status === "pending" || item.status === "overdue")
        .slice(0, 4),
    [calendarItems]
  );

  const recentEvents = useMemo(
    () =>
      effectiveEvents
        .filter((ev) => !ev.isSuperseded && !ev.isReversed && ev.type !== "reversal")
        .slice(-6)
        .reverse(),
    [effectiveEvents]
  );

  const hasAnyData = accounts.length > 0 || loans.length > 0 || effectiveEvents.length > 0;

  return (
    <div className="stack-lg">
      <section className="welcome">
        <div>
          <h2>{member ? `Overview for ${member.displayName}` : "Household overview"}</h2>
          <p>
            {formatMonthLabel(currentMonthKey)} · All totals are derived from immutable integer-paise ledger entries.
          </p>
        </div>
        <span className="date tabular-nums">Today (IST): {formatShortDate(todayDate)}</span>
      </section>

      {rejectedEvents.length > 0 ? (
        <section className="card card-danger-tint" role="alert">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">
                <AlertTriangle size={16} className="inline-icon" aria-hidden="true" />{" "}
                {rejectedEvents.length} rejected {rejectedEvents.length === 1 ? "write needs" : "writes need"} review
              </h2>
              <p className="section-sub">
                These entries were rejected by validation or Firestore Security Rules and were not saved to the server.
              </p>
            </div>
          </div>
          <div className="dues">
            {rejectedEvents.map((rej) => (
              <div key={rej.eventId} className="due">
                <div>
                  <b>{rej.event.category || rej.event.type}</b>
                  <small>{rej.reason}</small>
                </div>
                <div className="row-end">
                  <MoneyValue paise={rej.event.amountPaise} />
                  <button
                    type="button"
                    className="pill"
                    onClick={() => dismissRejectedEvent(rej.eventId)}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {cashPosition.hasNegativeAccount ? (
        <div className="alert alert-warn" role="status">
          One or more accounts have a negative recorded balance. This indicates a cash shortfall or missing inflow entry — not verified bank overdraft availability.
        </div>
      ) : null}

      {!hasAnyData ? <OnboardingChecklist /> : null}

      <section className="grid" aria-label="Primary financial metrics">
        <SpotlightCard variant="forest">
          <svg
            viewBox="0 0 220 150"
            fill="none"
            className="spotlight-contour"
            aria-hidden="true"
          >
            <path d="M20 140C65 92 108 118 158 58C184 26 204 20 220 18" stroke="#CDEEDB" strokeWidth="1.5" />
            <path d="M48 150C90 112 132 132 178 76C198 52 212 46 226 42" stroke="#A8D99A" strokeWidth="1.2" />
            <circle cx="158" cy="58" r="5" fill="#A8D99A" />
          </svg>
          <div className="metric-label">
            <span>Recorded cash</span>
            <span className="domain-tile domain-tile-forest">
              <WalletCards size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="metric">
            <MoneyValue paise={accounts.length > 0 ? cashPosition.totalRecordedCashPaise : null} unknownLabel="No accounts" />
          </div>
          <div className="metric-note tabular-nums">
            <span style={{ whiteSpace: "nowrap" }}>
              Unallocated: <MoneyValue paise={accounts.length > 0 ? cashPosition.unallocatedAvailableCashPaise : null} unknownLabel="—" />
            </span>
            {" · "}
            <span style={{ whiteSpace: "nowrap" }}>
              Earmarked: <MoneyValue paise={cashPosition.totalEarmarkedSavingsPaise} />
            </span>
          </div>
        </SpotlightCard>

        <article className="card">
          <div className="metric-label">
            <span>Income this month</span>
            <ArrowDownLeft size={17} aria-hidden="true" />
          </div>
          <div className="metric">
            <MoneyValue paise={monthlySummary.actualIncomePaise} />
          </div>
          <div className="metric-note tabular-nums">
            Planned: <MoneyValue paise={monthlySummary.expectedIncomePaise > 0 ? monthlySummary.expectedIncomePaise : null} unknownLabel="Not set" />
          </div>
        </article>

        <article className="card">
          <div className="metric-label">
            <span>Expenses this month</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </div>
          <div className="metric">
            <MoneyValue paise={monthlySummary.totalActualOperatingAndFinancingExpensePaise} />
          </div>
          <div className="metric-note tabular-nums">
            Principal paid separately: <MoneyValue paise={monthlySummary.actualPrincipalRepaidPaise} />
          </div>
        </article>

        <article className="card">
          <div className="metric-label">
            <span>Verified debt</span>
            <Landmark size={17} aria-hidden="true" />
          </div>
          <div className="metric">
            {loans.length === 0 ? (
              <span className="unknown">No loans tracked</span>
            ) : debtOverview.unknownBalanceLoansCount > 0 && debtOverview.verifiedOutstandingPaise === 0 ? (
              <span className="unknown">Unknown</span>
            ) : (
              <MoneyValue paise={debtOverview.verifiedOutstandingPaise} />
            )}
          </div>
          <div className="metric-note">
            {debtOverview.closedCount}/{debtOverview.totalCount} loans closed
            {debtOverview.unknownBalanceLoansCount > 0
              ? ` · ${debtOverview.unknownBalanceLoansCount} unknown balance`
              : ""}
          </div>
        </article>
      </section>

      <section className="grid-3">
        <article className="card">
          <div className="metric-label">
            <span>Planned monthly obligations</span>
            <CalendarDays size={16} aria-hidden="true" />
          </div>
          <div className="metric metric-sm">
            <MoneyValue paise={monthlySummary.plannedExpensesPaise} />
          </div>
          <div className="metric-note tabular-nums">
            Remaining unpaid: <MoneyValue paise={monthlySummary.remainingObligationsPaise} />
          </div>
        </article>

        <article className="card">
          <div className="metric-label">
            <span>Monthly planned surplus / shortfall</span>
            <PiggyBank size={16} aria-hidden="true" />
          </div>
          <div className="metric metric-sm">
            <MoneyValue
              paise={
                monthlySummary.expectedIncomePaise > 0 || monthlySummary.plannedExpensesPaise > 0
                  ? monthlySummary.plannedSurplusOrShortfallPaise
                  : null
              }
              signed
              unknownLabel="Add budget items"
            />
          </div>
          <div className="metric-note tabular-nums">
            Actual net cash: <MoneyValue paise={monthlySummary.actualNetCashFlowPaise} signed />
          </div>
        </article>

        <article className="card">
          <div className="metric-label">
            <span>Loan closure progress</span>
            <Landmark size={16} aria-hidden="true" />
          </div>
          <div className="metric metric-sm tabular-nums">
            {debtOverview.loansClosedPercent !== null
              ? `${debtOverview.loansClosedPercent}%`
              : "Unknown"}
          </div>
          <div className="metric-note">
            % of loans closed (distinct from principal repaid %)
          </div>
        </article>
      </section>

      <section className="section-grid">
        <article className="card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">Monthly money flow</h2>
              <p className="section-sub">
                How this month&apos;s recorded income maps to expenses, debt, and earmarks.
              </p>
            </div>
            <Link href="/reports" className="text-link">
              Reports <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-16">
            <MoneyFlowSankey
              incomePaise={monthlySummary.actualIncomePaise}
              expensesPaise={monthlySummary.actualExpensesPaise}
              principalPaise={monthlySummary.actualPrincipalRepaidPaise}
              interestAndFeesPaise={
                monthlySummary.actualLoanInterestPaise + monthlySummary.actualLoanFeesPaise
              }
              unallocatedLoanPaise={monthlySummary.actualUnallocatedLoanCashPaise}
              earmarksPaise={monthlySummary.actualGoalAllocationsPaise}
            />
          </div>
        </article>

        <article className="card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">Upcoming payments</h2>
              <p className="section-sub">Scheduled obligations and dues (not auto-paid).</p>
            </div>
            <Link href="/calendar" className="text-link">
              Calendar <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {upcomingItems.length === 0 ? (
            <div className="empty empty-illustrated">
              <EmptyIllustration kind="no-obligations" size={64} />
              <div>
                <strong>No upcoming dues</strong>
                Add recurring obligations in Family or set loan due dates to track them here.
              </div>
            </div>
          ) : (
            <div className="dues">
              {upcomingItems.map((item) => (
                <div key={item.id} className="due">
                  <div>
                    <b>{item.title}</b>
                    <small>
                      {item.date ? formatShortDate(item.date) : "Date unknown"} · {item.category}
                    </small>
                  </div>
                  <div className="row-end">
                    <MoneyValue paise={item.amountPaise} unknownLabel="Unknown" />
                    <StatusBadge
                      label={item.status === "overdue" ? "Overdue" : "Pending"}
                      tone={item.status === "overdue" ? "danger" : "pending"}
                      icon={item.status === "overdue" ? "overdue" : "pending"}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="section-grid">
        <article className="card">
          <div className="card-head-row">
            <div>
              <h2 className="section-title">Recent activity</h2>
              <p className="section-sub">Pending entries are labeled until server timestamp confirmation.</p>
            </div>
            <Link href="/money" className="text-link">
              All activity <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {recentEvents.length === 0 ? (
            <div className="empty empty-illustrated">
              <EmptyIllustration kind="no-transactions" size={64} />
              <div>
                <strong>No ledger entries yet</strong>
                Use Add to record income, expenses, transfers, loan payments, or savings earmarks.
              </div>
            </div>
          ) : (
            <div className="dues">
              {recentEvents.map((ev) => (
                <Link
                  key={ev.eventId}
                  href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                  className="due due-link row-enter"
                >
                  <div className="row-start">
                    <span className="domain-tile">
                      <DomainIcon name={categoryIconName(ev.category || ev.effectiveType)} size={18} />
                    </span>
                    <div>
                      <b>{ev.category || ev.effectiveType}</b>
                      <small>
                        {formatShortDate(ev.occurredDate)}
                        {ev.accountId ? ` · ${accountNameMap.get(ev.accountId) ?? ev.accountId}` : ""}
                        {ev.toAccountId ? ` → ${accountNameMap.get(ev.toAccountId) ?? ev.toAccountId}` : ""}
                      </small>
                    </div>
                  </div>
                  <div className="row-end">
                    <MoneyValue paise={ev.amountPaise} />
                    <StatusBadge
                      label={
                        ev.syncState === "reconciliation-required"
                          ? "Review"
                          : ev.syncState === "pending"
                            ? "Pending"
                            : "Confirmed"
                      }
                      tone={
                        ev.syncState === "reconciliation-required"
                          ? "pending"
                          : ev.syncState === "pending"
                            ? "info"
                            : "positive"
                      }
                      icon={
                        ev.syncState === "reconciliation-required"
                          ? "reconciliation"
                          : ev.syncState === "pending"
                            ? "pending"
                            : "confirmed"
                      }
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </article>

        <article className="card">
          <h2 className="section-title">Synchronization status</h2>
          <p className="section-sub">
            {sync.persistenceMode === "persistent-multi-tab"
              ? "Trusted-device multi-tab local cache is active."
              : "Using in-memory session cache (persistent cache unavailable)."}
          </p>
          <div className="empty">
            <strong>
              {sync.state === "synced"
                ? "Server confirmed"
                : sync.state === "pending"
                  ? `${sync.pendingCount} pending local ${sync.pendingCount === 1 ? "write" : "writes"}`
                  : sync.state === "offline-cache"
                    ? "Offline / cached snapshot"
                    : "Attention needed"}
            </strong>
            {sync.error
              ? sync.error
              : sync.fromCache
                ? "Showing locally cached records. Confirm online before assuming remote changes or revocation status."
                : "Snapshots match the authorized Firestore workspace."}
          </div>
          <div className="form-actions-left mt-12">
            <button type="button" className="pill" onClick={() => openQuickAdd({ action: "expense" })}>
              Record expense
            </button>
            <button type="button" className="pill" onClick={() => openQuickAdd({ action: "income" })}>
              Record income
            </button>
          </div>
        </article>
      </section>

      {goldVaultSummary.goldLoans.length > 0 ? (
        <SpotlightCard variant="gold">
          <div className="gold-hero-card">
            <div className="row-start">
              <span className="domain-tile domain-tile-gold">
                <Gem size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="section-title">Gold Vault preview</h2>
                <p className="section-sub tabular-nums">
                  {goldVaultSummary.goldLoans.length} pledged{" "}
                  {goldVaultSummary.goldLoans.length === 1 ? "item" : "items"} ·{" "}
                  {formatWeight(goldVaultSummary.totalWeightMg, "sovereign")} · Interest paid:{" "}
                  <MoneyValue paise={goldVaultSummary.totalActualInterestPaidPaise} />
                </p>
              </div>
            </div>
            <Link href="/gold-vault" className="pill">
              Open Gold Vault <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </SpotlightCard>
      ) : null}
    </div>
  );
}
