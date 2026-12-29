"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { filterEffectiveEvents } from "@/lib/finance/engine";
import { formatMonthLabel, formatShortDate } from "@/lib/finance/primitives";
import { useOffdue } from "@/components/auth-provider";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function FamilyMemberDetailView({ memberId }: { memberId: string }) {
  const { memberContributions, effectiveEvents, currentMonthKey } = useOffdue();

  const summary = useMemo(
    () => memberContributions.members.find((m) => m.member.memberId === memberId),
    [memberContributions, memberId]
  );

  const memberEvents = useMemo(
    () =>
      filterEffectiveEvents(effectiveEvents, {
        householdMemberId: memberId,
      }),
    [effectiveEvents, memberId]
  );

  if (!summary) {
    return (
      <section className="card page-card">
        <Link href="/family" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Family
        </Link>
        <div className="empty mt-16">
          <strong>Member profile not found</strong>
        </div>
      </section>
    );
  }

  return (
    <div className="stack-lg">
      <Link href="/family" className="text-link">
        <ArrowLeft size={14} aria-hidden="true" /> Back to Family
      </Link>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">{summary.member.displayName}</h2>
            <p className="section-sub">
              {summary.member.relation} · {formatMonthLabel(currentMonthKey)}
            </p>
          </div>
          <StatusBadge
            label={summary.member.active ? "Active" : "Inactive"}
            tone={summary.member.active ? "positive" : "neutral"}
          />
        </div>

        <div className="grid-3 mt-16">
          <div className="subcard">
            <div className="metric-label">Expected monthly contribution</div>
            <div className="metric metric-sm">
              <MoneyValue
                paise={summary.member.contributionKnown ? summary.member.expectedMonthlyContributionPaise : null}
                unknownLabel="Variable / unknown"
              />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Actual contribution this month</div>
            <div className="metric metric-sm"><MoneyValue paise={summary.actualContributionPaise} /></div>
          </div>
          <div className="subcard">
            <div className="metric-label">Remaining planned contribution</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.remainingPlannedContributionPaise} unknownLabel="Variable" />
            </div>
          </div>
        </div>
      </section>

      <section className="section-grid">
        <article className="card">
          <h2 className="section-title">Assigned obligations ({summary.assignedObligations.length})</h2>
          {summary.assignedObligations.length === 0 ? (
            <div className="empty">No recurring obligations assigned to this profile.</div>
          ) : (
            <div className="dues">
              {summary.assignedObligations.map((ob) => (
                <div key={ob.obligationId} className="due">
                  <div>
                    <b>{ob.name}</b>
                    <small>{ob.category} · {ob.frequency}</small>
                  </div>
                  <MoneyValue paise={ob.plannedAmountPaise} />
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="card">
          <h2 className="section-title">Contribution &amp; payment history ({memberEvents.length})</h2>
          {memberEvents.length === 0 ? (
            <div className="empty">No recorded ledger entries linked to this member yet.</div>
          ) : (
            <div className="dues">
              {memberEvents.slice(0, 20).map((ev) => (
                <Link
                  key={ev.eventId}
                  href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                  className="due due-link"
                >
                  <div>
                    <b>{ev.category || ev.effectiveType}</b>
                    <small>{formatShortDate(ev.occurredDate)}</small>
                  </div>
                  <MoneyValue paise={ev.amountPaise} />
                </Link>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
