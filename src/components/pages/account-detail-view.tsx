"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Archive } from "lucide-react";
import { filterEffectiveEvents } from "@/lib/finance/engine";
import { formatShortDate } from "@/lib/finance/primitives";
import { ACCOUNT_TYPE_LABELS } from "@/lib/finance/types";
import { updateAccountMetadata } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function AccountDetailView({ accountId }: { accountId: string }) {
  const {
    client,
    isAdmin,
    workspaceId,
    accountSummaries,
    effectiveEvents,
    accountNameMap,
    memberNameMap,
    openQuickAdd,
    pushToast,
  } = useOffdue();

  const summary = useMemo(
    () => accountSummaries.find((a) => a.account.accountId === accountId),
    [accountSummaries, accountId]
  );

  const accountEvents = useMemo(
    () =>
      filterEffectiveEvents(effectiveEvents, {
        accountId,
        includeSuperseded: true,
      }),
    [effectiveEvents, accountId]
  );

  const [busy, setBusy] = useState(false);

  if (!summary) {
    return (
      <section className="card page-card">
        <Link href="/money" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Money
        </Link>
        <div className="empty mt-16">
          <strong>Account not found</strong>
          This account may not exist in your current workspace.
        </div>
      </section>
    );
  }

  const toggleArchive = async () => {
    if (!client || !isAdmin || busy) return;
    setBusy(true);
    const res = await updateAccountMetadata(client.db, workspaceId, accountId, {
      active: !summary.account.active,
    });
    setBusy(false);
    if (!res.ok) {
      pushToast("danger", res.message);
      return;
    }
    pushToast(
      "positive",
      summary.account.active
        ? "Account archived. Historical ledger entries remain intact."
        : "Account restored to active."
    );
  };

  return (
    <div className="stack-lg">
      <div className="card-head-row">
        <Link href="/money" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Money
        </Link>
        <div className="action-row">
          {summary.account.active ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => openQuickAdd({ action: "expense", accountId })}
            >
              Record entry
            </button>
          ) : null}
          {isAdmin ? (
            <button type="button" className="pill" disabled={busy} onClick={() => void toggleArchive()}>
              <Archive size={15} aria-hidden="true" />
              <span>{summary.account.active ? "Archive account" : "Unarchive"}</span>
            </button>
          ) : null}
        </div>
      </div>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">{summary.account.name}</h2>
            <p className="section-sub">
              {ACCOUNT_TYPE_LABELS[summary.account.type]} · INR
              {summary.account.responsibleMemberId
                ? ` · Responsible: ${memberNameMap.get(summary.account.responsibleMemberId) ?? summary.account.responsibleMemberId}`
                : ""}
            </p>
          </div>
          <StatusBadge
            label={summary.account.active ? "Active" : "Archived"}
            tone={summary.account.active ? "positive" : "neutral"}
          />
        </div>

        <div className="grid-3 mt-16">
          <div className="subcard">
            <div className="metric-label">Derived balance</div>
            <div className="metric metric-sm">
              <MoneyValue paise={summary.balancePaise} signed={summary.negativeBalanceWarning} />
            </div>
            <div className="metric-note tabular-nums">
              Confirmed: <MoneyValue paise={summary.confirmedBalancePaise} signed />
            </div>
          </div>
          <div className="subcard">
            <div className="metric-label">Total inflows</div>
            <div className="metric metric-sm"><MoneyValue paise={summary.inflowPaise} /></div>
          </div>
          <div className="subcard">
            <div className="metric-label">Total outflows</div>
            <div className="metric metric-sm"><MoneyValue paise={summary.outflowPaise} /></div>
          </div>
        </div>

        {summary.negativeBalanceWarning ? (
          <div className="alert alert-warn mt-16">
            Recorded balance is negative. This is not verified overdraft availability; check for missing opening balances or inflows.
          </div>
        ) : null}
      </section>

      <section className="card">
        <h2 className="section-title">Account ledger ({accountEvents.length})</h2>
        {accountEvents.length === 0 ? (
          <div className="empty">No transactions recorded for this account yet.</div>
        ) : (
          <div className="dues">
            {accountEvents.map((ev) => (
              <Link
                key={ev.eventId}
                href={`/money/transactions/${encodeURIComponent(ev.eventId)}`}
                className="due due-link"
              >
                <div>
                  <b>{ev.category || ev.effectiveType}</b>
                  <small>
                    {formatShortDate(ev.occurredDate)} · {ev.effectiveType}
                    {ev.effectiveType === "transfer"
                      ? ev.accountId === accountId
                        ? ` → ${accountNameMap.get(ev.toAccountId ?? "") ?? ev.toAccountId}`
                        : ` ← ${accountNameMap.get(ev.accountId ?? "") ?? ev.accountId}`
                      : ""}
                  </small>
                </div>
                <div className="row-end">
                  <MoneyValue paise={ev.amountPaise} />
                  <StatusBadge
                    label={ev.isReversed ? "Reversed" : ev.isSuperseded ? "Superseded" : ev.syncState}
                    tone={ev.isReversed || ev.isSuperseded ? "neutral" : ev.syncState === "pending" ? "info" : "positive"}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
