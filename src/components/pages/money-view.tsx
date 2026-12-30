"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeftRight, Download, Plus, Search } from "lucide-react";
import { filterEffectiveEvents } from "@/lib/finance/engine";
import { exportLedgerEventsCsv, triggerFileDownload } from "@/lib/finance/csv";
import { decimalRupeesToPaise, formatShortDate } from "@/lib/finance/primitives";
import {
  ACCOUNT_TYPE_LABELS,
  type AccountType,
} from "@/lib/finance/types";
import { createAccountWithOpeningBalance } from "@/lib/firebase/repository";
import { useOffdue } from "@/components/auth-provider";
import {
  accountTypeIconName,
  categoryIconName,
  DomainIcon,
} from "@/components/icons/category-icons";
import { EmptyIllustration } from "@/components/icons/empty-illustrations";
import { Modal } from "@/components/ui/modal";
import { MoneyValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";

export function MoneyView() {
  const {
    client,
    user,
    isAdmin,
    workspaceId,
    accounts,
    accountSummaries,
    householdMembers,
    effectiveEvents,
    monthlySummary,
    accountNameMap,
    loanNameMap,
    goalNameMap,
    memberNameMap,
    todayDate,
    openQuickAdd,
    pushToast,
  } = useOffdue();

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [includeSuperseded, setIncludeSuperseded] = useState(false);

  // Add account modal
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState<AccountType>("bank");
  const [accMemberId, setAccMemberId] = useState("");
  const [accOpening, setAccOpening] = useState("0");
  const [accNotes, setAccNotes] = useState("");
  const [accError, setAccError] = useState<string | null>(null);
  const [accBusy, setAccBusy] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const ev of effectiveEvents) {
      if (ev.category) set.add(ev.category);
    }
    return Array.from(set).sort();
  }, [effectiveEvents]);

  const filteredEvents = useMemo(
    () =>
      filterEffectiveEvents(effectiveEvents, {
        search,
        type: typeFilter,
        accountId: accountFilter,
        category: categoryFilter,
        householdMemberId: memberFilter,
        fromDate,
        toDate,
        includeSuperseded,
      }),
    [
      effectiveEvents,
      search,
      typeFilter,
      accountFilter,
      categoryFilter,
      memberFilter,
      fromDate,
      toDate,
      includeSuperseded,
    ]
  );

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user || accBusy) return;
    setAccError(null);
    if (!accName.trim()) {
      setAccError("Account name is required.");
      return;
    }
    setAccBusy(true);
    try {
      const openingBalancePaise = accOpening.trim()
        ? decimalRupeesToPaise(accOpening.trim())
        : 0;
      const res = await createAccountWithOpeningBalance(client.db, workspaceId, user.uid, {
        name: accName.trim(),
        type: accType,
        responsibleMemberId: accMemberId,
        openingBalancePaise,
        openingDate: todayDate,
        notes: accNotes.trim(),
      });
      if (!res.ok) {
        setAccError(res.message);
        setAccBusy(false);
        return;
      }
      pushToast("positive", `Created account "${accName.trim()}".`);
      setAccModalOpen(false);
      setAccName("");
      setAccOpening("0");
      setAccNotes("");
      setAccBusy(false);
    } catch (err) {
      setAccError(err instanceof Error ? err.message : "Invalid opening balance.");
      setAccBusy(false);
    }
  };

  const handleExportCsv = () => {
    const csv = exportLedgerEventsCsv(
      filteredEvents,
      accountNameMap,
      loanNameMap,
      goalNameMap,
      memberNameMap
    );
    triggerFileDownload(csv, `offdue-transactions-${todayDate}.csv`, "text/csv;charset=utf-8");
    pushToast("neutral", "Exported filtered transactions CSV (formula-safe).");
  };

  return (
    <div className="stack-lg">
      <section className="grid-3">
        <article className="card">
          <div className="metric-label"><span>Income (this month)</span></div>
          <div className="metric metric-sm"><MoneyValue paise={monthlySummary.actualIncomePaise} /></div>
          <div className="metric-note">Transfers and opening balances excluded</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Expenses &amp; financing (this month)</span></div>
          <div className="metric metric-sm">
            <MoneyValue paise={monthlySummary.totalActualOperatingAndFinancingExpensePaise} />
          </div>
          <div className="metric-note">Loan principal repaid tracked separately</div>
        </article>
        <article className="card">
          <div className="metric-label"><span>Internal transfer volume</span></div>
          <div className="metric metric-sm"><MoneyValue paise={monthlySummary.actualTransferVolumePaise} /></div>
          <div className="metric-note">Zero net household income or expense</div>
        </article>
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Accounts</h2>
            <p className="section-sub">Balances are derived strictly from immutable ledger entries.</p>
          </div>
          <div className="action-row">
            <button
              type="button"
              className="pill"
              onClick={() => openQuickAdd({ action: "transfer" })}
              disabled={accounts.filter((a) => a.active).length < 2}
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
              <span>Transfer</span>
            </button>
            {isAdmin ? (
              <button type="button" className="btn-primary" onClick={() => setAccModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>Add account</span>
              </button>
            ) : null}
          </div>
        </div>

        {accountSummaries.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="new-household" size={64} />
            <div>
              <strong>No accounts yet</strong>
              {isAdmin
                ? "Create a cash, bank, UPI-linked, or savings account to start recording money."
                : "Ask the workspace administrator to add household accounts."}
            </div>
          </div>
        ) : (
          <div className="grid-cards mt-16">
            {accountSummaries.map((as) => (
              <Link
                key={as.account.accountId}
                href={`/money/accounts/${encodeURIComponent(as.account.accountId)}`}
                className="subcard subcard-link"
              >
                <div className="card-head-row">
                  <div className="row-start">
                    <span className="domain-tile">
                      <DomainIcon name={accountTypeIconName(as.account.type)} size={18} />
                    </span>
                    <div>
                      <strong>{as.account.name}</strong>
                      <div className="muted small-text">{ACCOUNT_TYPE_LABELS[as.account.type]}</div>
                    </div>
                  </div>
                  <StatusBadge
                    label={as.account.active ? "Active" : "Archived"}
                    tone={as.account.active ? "positive" : "neutral"}
                  />
                </div>
                <div className="metric metric-sm mt-12">
                  <MoneyValue paise={as.balancePaise} signed={as.negativeBalanceWarning} />
                </div>
                <div className="metric-note tabular-nums">
                  {as.pendingDeltaPaise !== 0 ? (
                    <>Pending delta: <MoneyValue paise={as.pendingDeltaPaise} signed /> · </>
                  ) : null}
                  {as.eventCount} entries
                  {as.negativeBalanceWarning ? " · Shortfall review" : ""}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head-row">
          <div>
            <h2 className="section-title">Transaction history</h2>
            <p className="section-sub">
              Showing {filteredEvents.length} {filteredEvents.length === 1 ? "entry" : "entries"} (IST calendar dates).
            </p>
          </div>
          <div className="action-row">
            <button type="button" className="pill" onClick={handleExportCsv}>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button type="button" className="btn-primary" onClick={() => openQuickAdd()}>
              <Plus size={16} aria-hidden="true" />
              <span>Add entry</span>
            </button>
          </div>
        </div>

        <div className="filter-grid mt-16">
          <label className="field">
            <span>Search</span>
            <div className="input-icon-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                placeholder="Category, note, ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </label>
          <label className="field">
            <span>Type</span>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All types</option>
              <option value="opening-balance">Opening balance</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
              <option value="loan-payment">Loan payment</option>
              <option value="loan-disbursement">Loan disbursement</option>
              <option value="goal-allocation">Goal allocation</option>
              <option value="goal-withdrawal">Goal withdrawal</option>
            </select>
          </label>
          <label className="field">
            <span>Account</span>
            <select value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
              <option value="all">All accounts</option>
              {accounts.map((a) => (
                <option key={a.accountId} value={a.accountId}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Category</span>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Member</span>
            <select value={memberFilter} onChange={(e) => setMemberFilter(e.target.value)}>
              <option value="all">All members</option>
              {householdMembers.map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>From date</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </label>
          <label className="field">
            <span>To date</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </label>
        </div>

        <label className="checkbox-row mt-12">
          <input
            type="checkbox"
            checked={includeSuperseded}
            onChange={(e) => setIncludeSuperseded(e.target.checked)}
          />
          <span>Show reversed, superseded, and reversal marker events (full audit trail)</span>
        </label>

        {filteredEvents.length === 0 ? (
          <div className="empty empty-illustrated">
            <EmptyIllustration kind="no-transactions" size={64} />
            <div>
              <strong>No matching transactions</strong>
              Adjust filters or record an entry using Add.
            </div>
          </div>
        ) : (
          <div className="dues">
            {filteredEvents.map((ev) => (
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
                    <b>
                      {ev.category || ev.effectiveType}
                      {ev.isCorrection ? " (Corrected)" : ""}
                      {ev.isReversed ? " [Reversed]" : ""}
                      {ev.isSuperseded ? " [Superseded]" : ""}
                    </b>
                    <small>
                      {formatShortDate(ev.occurredDate)} · {ev.effectiveType}
                      {ev.accountId ? ` · ${accountNameMap.get(ev.accountId) ?? ev.accountId}` : ""}
                      {ev.toAccountId ? ` → ${accountNameMap.get(ev.toAccountId) ?? ev.toAccountId}` : ""}
                      {ev.householdMemberId ? ` · ${memberNameMap.get(ev.householdMemberId) ?? ev.householdMemberId}` : ""}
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
      </section>

      <Modal
        open={accModalOpen}
        onClose={() => setAccModalOpen(false)}
        title="Add household account"
        description="Do not enter bank passwords or full bank account numbers."
        variant="dialog"
      >
        <form onSubmit={handleCreateAccount} className="form-stack">
          {accError ? (
            <div className="alert alert-danger" role="alert">
              {accError}
            </div>
          ) : null}
          <label className="field">
            <span>Account display name</span>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="e.g. Household Cash or Main Bank"
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Account type</span>
              <select value={accType} onChange={(e) => setAccType(e.target.value as AccountType)}>
                {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Opening balance (₹ INR)</span>
              <input
                type="text"
                inputMode="decimal"
                value={accOpening}
                onChange={(e) => setAccOpening(e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span>Responsible member (optional)</span>
            <select value={accMemberId} onChange={(e) => setAccMemberId(e.target.value)}>
              <option value="">Shared</option>
              {householdMembers.filter((m) => m.active).map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Notes (optional)</span>
            <textarea
              rows={2}
              maxLength={300}
              value={accNotes}
              onChange={(e) => setAccNotes(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="pill" onClick={() => setAccModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={accBusy}>
              {accBusy ? "Creating..." : "Create account"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
