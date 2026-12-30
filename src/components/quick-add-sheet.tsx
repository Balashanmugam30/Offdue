"use client";

import { useRef, useState } from "react";
import {
  decimalRupeesToPaise,
  gramsToMilligrams,
  newEventId,
  percentToBasisPoints,
} from "@/lib/finance/primitives";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  JEWELLERY_TYPE_LABELS,
  LOAN_TYPE_LABELS,
  PAYMENT_MODE_LABELS,
  type JewelleryType,
  type LoanPaymentAllocation,
  type LoanPaymentMode,
  type LoanType,
  type WeightUnit,
} from "@/lib/finance/types";
import { createLedgerEventIdempotent, createLoan } from "@/lib/firebase/repository";
import { useOffdue } from "./auth-provider";
import { DomainIcon, type CategoryIconId } from "./icons/category-icons";
import { Modal } from "./ui/modal";

type QuickAction =
  | "income"
  | "expense"
  | "transfer"
  | "loan-payment"
  | "add-loan"
  | "goal-allocation"
  | "goal-withdrawal";

const ACTION_OPTIONS: Array<{
  id: QuickAction;
  label: string;
  desc: string;
  icon: CategoryIconId;
}> = [
  { id: "expense", label: "Record expense", desc: "Household spending", icon: "groceries" },
  { id: "income", label: "Record income", desc: "Salary, pension, contribution", icon: "income" },
  { id: "transfer", label: "Transfer money", desc: "Move between accounts", icon: "transfer" },
  { id: "loan-payment", label: "Loan payment", desc: "Principal, interest & fees", icon: "repayment" },
  { id: "add-loan", label: "Add loan", desc: "Track personal, home or gold", icon: "personal-loan" },
  { id: "goal-allocation", label: "Allocate savings", desc: "Earmark cash for a goal", icon: "savings-allocation" },
  { id: "goal-withdrawal", label: "Goal withdrawal", desc: "Release earmarked funds", icon: "cash" },
];

export function QuickAddSheet() {
  const { quickAddOpen, quickAddPreset, closeQuickAdd } = useOffdue();
  const formKey = `${quickAddPreset?.action ?? "none"}-${quickAddPreset?.accountId ?? ""}-${quickAddPreset?.loanId ?? ""}-${quickAddPreset?.goalId ?? ""}-${quickAddPreset?.obligationId ?? ""}`;
  return (
    <QuickAddSheetInner
      key={quickAddOpen ? `open-${formKey}` : "closed"}
      open={quickAddOpen}
      preset={quickAddPreset}
      onClose={closeQuickAdd}
    />
  );
}

function QuickAddSheetInner({
  open: quickAddOpen,
  preset: quickAddPreset,
  onClose: closeQuickAdd,
}: {
  open: boolean;
  preset: ReturnType<typeof useOffdue>["quickAddPreset"];
  onClose: () => void;
}) {
  const {
    client,
    user,
    workspaceId,
    accounts,
    loans,
    loanSummaries,
    goals,
    householdMembers,
    obligations,
    todayDate,
    pushToast,
    recordRejectedEvent,
  } = useOffdue();

  const activeAccounts = accounts.filter((a) => a.active);
  const activeLoans = loans.filter((l) => l.status !== "closed");
  const activeGoals = goals.filter((g) => g.status !== "archived");

  const [action, setAction] = useState<QuickAction | null>(() => quickAddPreset?.action ?? null);
  const [amount, setAmount] = useState(() => quickAddPreset?.amountDecimal ?? "");
  const [occurredDate, setOccurredDate] = useState(todayDate);
  const [accountId, setAccountId] = useState(
    () => quickAddPreset?.accountId ?? activeAccounts[0]?.accountId ?? ""
  );
  const [toAccountId, setToAccountId] = useState(() => activeAccounts[1]?.accountId ?? "");
  const [loanId, setLoanId] = useState(() => quickAddPreset?.loanId ?? activeLoans[0]?.loanId ?? "");
  const [goalId, setGoalId] = useState(() => quickAddPreset?.goalId ?? activeGoals[0]?.goalId ?? "");
  const [obligationId, setObligationId] = useState(() => quickAddPreset?.obligationId ?? "");
  const [memberId, setMemberId] = useState("");
  const [category, setCategory] = useState(
    () =>
      quickAddPreset?.category ??
      (quickAddPreset?.action === "income"
        ? INCOME_CATEGORIES[0]
        : quickAddPreset?.action === "transfer"
          ? "Transfer"
          : quickAddPreset?.action === "loan-payment"
            ? "Loan repayment"
            : quickAddPreset?.action === "goal-allocation"
              ? "Savings allocation"
              : quickAddPreset?.action === "goal-withdrawal"
                ? "Goal withdrawal"
                : EXPENSE_CATEGORIES[0])
  );
  const [customCategory, setCustomCategory] = useState("");
  const [notes, setNotes] = useState(() => quickAddPreset?.notes ?? "");

  // Loan payment allocation state
  const [paymentMode, setPaymentMode] = useState<LoanPaymentMode>("regular-emi");
  const [splitKnown, setSplitKnown] = useState(true);
  const [principalStr, setPrincipalStr] = useState("");
  const [interestStr, setInterestStr] = useState("0");
  const [feeStr, setFeeStr] = useState("0");
  const [otherStr, setOtherStr] = useState("0");

  // Add loan state
  const [loanName, setLoanName] = useState("");
  const [lender, setLender] = useState("");
  const [loanType, setLoanType] = useState<LoanType>("personal");
  const [origPrincipalStr, setOrigPrincipalStr] = useState("");
  const [verifiedPrincipalStr, setVerifiedPrincipalStr] = useState("");
  const [rateStr, setRateStr] = useState("");
  const [emiStr, setEmiStr] = useState("");
  const [dueDayStr, setDueDayStr] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [maturityDate, setMaturityDate] = useState("");
  // Gold loan fields
  const [goldItemName, setGoldItemName] = useState("");
  const [jewelleryType, setJewelleryType] = useState<JewelleryType>("chain");
  const [weightStr, setWeightStr] = useState("");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("g");
  const [purity, setPurity] = useState("");
  const [goldReserveStr, setGoldReserveStr] = useState("");
  const [goldSchedule, setGoldSchedule] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = Boolean(
    amount.trim() ||
      notes.trim() ||
      loanName.trim() ||
      lender.trim() ||
      goldItemName.trim()
  );

  const handleRequestClose = () => {
    if (action && isDirty && !submitting && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    closeQuickAdd();
  };

  // Stable event ID kept across uncertain network retries (prevents duplicates!)
  const stableEventIdRef = useRef<string | null>(null);

  const effectiveAccountId = accountId || activeAccounts[0]?.accountId || "";
  const effectiveToAccountId =
    toAccountId ||
    activeAccounts.find((a) => a.accountId !== effectiveAccountId)?.accountId ||
    "";
  const effectiveLoanId = loanId || activeLoans[0]?.loanId || "";
  const effectiveGoalId = goalId || activeGoals[0]?.goalId || "";

  const handleSelectAction = (next: QuickAction) => {
    stableEventIdRef.current = newEventId();
    setAction(next);
    setError(null);
    setCustomCategory("");
    if (next === "income") setCategory(INCOME_CATEGORIES[0]);
    else if (next === "expense") setCategory(EXPENSE_CATEGORIES[0]);
    else if (next === "transfer") setCategory("Transfer");
    else if (next === "loan-payment") setCategory("Loan repayment");
    else if (next === "goal-allocation") setCategory("Savings allocation");
    else if (next === "goal-withdrawal") setCategory("Goal withdrawal");
    else setCategory("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!client || !user) {
      setError("You must be signed in to an authorized workspace to save entries.");
      return;
    }

    if (!action) {
      setError("Select an action first.");
      return;
    }

    setSubmitting(true);
    try {
      if (action === "add-loan") {
        if (!loanName.trim() || !lender.trim()) {
          setError("Enter both a loan name and lender name.");
          setSubmitting(false);
          return;
        }
        const orig = origPrincipalStr.trim() ? decimalRupeesToPaise(origPrincipalStr.trim()) : null;
        const verified = verifiedPrincipalStr.trim()
          ? decimalRupeesToPaise(verifiedPrincipalStr.trim())
          : null;
        const rateBps = rateStr.trim() ? percentToBasisPoints(rateStr.trim()) : null;
        const emiPaise = emiStr.trim() ? decimalRupeesToPaise(emiStr.trim()) : null;
        const dueDay = dueDayStr.trim() ? Number(dueDayStr.trim()) : null;
        if (dueDay !== null && (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31)) {
          setError("Due day must be between 1 and 31.");
          setSubmitting(false);
          return;
        }

        let goldDetails;
        if (loanType === "gold") {
          if (!goldItemName.trim() || !weightStr.trim()) {
            setError("Enter the pledged item name and weight for a gold loan.");
            setSubmitting(false);
            return;
          }
          goldDetails = {
            itemName: goldItemName.trim(),
            jewelleryType,
            weightMilligrams: gramsToMilligrams(weightStr.trim()),
            weightUnit,
            purity: purity.trim(),
            pledgeDate: occurredDate,
            interestSchedule: goldSchedule.trim(),
            estimatedInterestReservePaise: goldReserveStr.trim()
              ? decimalRupeesToPaise(goldReserveStr.trim())
              : null,
            verifiedRedemptionQuotePaise: null,
            redemptionQuoteDate: "",
            redemptionStatus: "pledged" as const,
          };
        }

        const newId = stableEventIdRef.current ?? newEventId();
        const res = await createLoan(client.db, workspaceId, user.uid, {
          loanId: newId,
          name: loanName.trim(),
          lender: lender.trim(),
          loanType,
          responsibleMemberId: memberId,
          originalPrincipalPaise: orig,
          verifiedOpeningPrincipalPaise: verified,
          interestRateBps: rateBps,
          interestMethod: loanType === "gold" ? "bullet" : rateBps !== null ? "reducing" : "unknown",
          emiAmountPaise: emiPaise,
          paymentFrequency: loanType === "gold" ? "bullet" : emiPaise !== null ? "monthly" : "unknown",
          startDate: occurredDate,
          dueDay,
          nextDueDate,
          maturityDate,
          remainingInstallments: null,
          status: verified === null ? "reconciliation-required" : "active",
          verificationStatus: verified !== null ? "verified" : "unknown",
          closureDate: "",
          closureNote: "",
          notes: notes.trim(),
          ...(goldDetails ? { goldDetails } : {}),
        });
        if (!res.ok) {
          setError(res.message);
          setSubmitting(false);
          return;
        }
        pushToast("positive", `Added loan "${loanName.trim()}".`);
        closeQuickAdd();
        return;
      }

      const amountPaise = decimalRupeesToPaise(amount.trim());
      if (amountPaise <= 0) {
        setError("Amount must be greater than zero.");
        setSubmitting(false);
        return;
      }

      let allocation: LoanPaymentAllocation | undefined;
      let currentOutstandingPrincipalPaise: number | null | undefined;
      if (action === "loan-payment") {
        const selectedLoan = loanSummaries.find((l) => l.loan.loanId === effectiveLoanId);
        currentOutstandingPrincipalPaise = selectedLoan?.outstandingPrincipalPaise ?? null;

        if (!splitKnown) {
          allocation = {
            principalPaise: 0,
            interestPaise: 0,
            feePaise: 0,
            otherPaise: 0,
            unallocatedPaise: amountPaise,
            status: "reconciliation-required",
          };
        } else if (paymentMode === "interest-only") {
          allocation = {
            principalPaise: 0,
            interestPaise: amountPaise,
            feePaise: 0,
            otherPaise: 0,
            unallocatedPaise: 0,
            status: "allocated",
          };
        } else {
          const p = principalStr.trim() ? decimalRupeesToPaise(principalStr.trim()) : 0;
          const i = interestStr.trim() ? decimalRupeesToPaise(interestStr.trim()) : 0;
          const f = feeStr.trim() ? decimalRupeesToPaise(feeStr.trim()) : 0;
          const o = otherStr.trim() ? decimalRupeesToPaise(otherStr.trim()) : 0;
          const allocatedSum = BigInt(p) + BigInt(i) + BigInt(f) + BigInt(o);
          if (allocatedSum > BigInt(amountPaise)) {
            setError("Principal + interest + fees + other cannot exceed the total payment amount.");
            setSubmitting(false);
            return;
          }
          const unalloc = Number(BigInt(amountPaise) - allocatedSum);
          allocation = {
            principalPaise: p,
            interestPaise: i,
            feePaise: f,
            otherPaise: o,
            unallocatedPaise: unalloc,
            status: unalloc > 0 ? "reconciliation-required" : "allocated",
          };
        }
      }

      const finalCategory =
        customCategory.trim() ||
        category ||
        (action === "transfer"
          ? "Transfer"
          : action === "loan-payment"
            ? "Loan repayment"
            : action === "goal-allocation"
              ? "Savings allocation"
              : action === "goal-withdrawal"
                ? "Goal withdrawal"
                : "Other");

      const eventId = stableEventIdRef.current ?? newEventId();
      stableEventIdRef.current = eventId;

      const payload = {
        type: action,
        amountPaise,
        occurredDate,
        accountId:
          action === "goal-allocation" || action === "goal-withdrawal"
            ? undefined
            : effectiveAccountId || undefined,
        toAccountId: action === "transfer" ? effectiveToAccountId || undefined : undefined,
        loanId: action === "loan-payment" ? effectiveLoanId || undefined : undefined,
        goalId:
          action === "goal-allocation" || action === "goal-withdrawal"
            ? effectiveGoalId || undefined
            : undefined,
        obligationId: obligationId || undefined,
        householdMemberId: memberId || undefined,
        category: finalCategory,
        notes: notes.trim() || undefined,
        paymentMode: action === "loan-payment" ? paymentMode : undefined,
        allocation,
      };

      const res = await createLedgerEventIdempotent(
        client.db,
        workspaceId,
        user.uid,
        eventId,
        payload,
        {
          currentOutstandingPrincipalPaise,
          onLateRejection: (reason) => {
            recordRejectedEvent({
              eventId,
              reason,
              occurredAtMs: Date.now(),
              attempts: 1,
              event: {
                schemaVersion: 1,
                eventId,
                workspaceId,
                type: action,
                amountPaise,
                actorUid: user.uid,
                occurredAt: new Date(`${occurredDate}T12:00:00+05:30`).toISOString(),
                occurredDate,
                acceptedAt: null,
                syncState: "rejected",
                rejectionReason: reason,
                accountId: payload.accountId,
                toAccountId: payload.toAccountId,
                loanId: payload.loanId,
                goalId: payload.goalId,
                category: finalCategory,
                notes: payload.notes,
                allocation,
              },
            });
          },
        }
      );

      if (!res.ok) {
        setError(res.message);
        recordRejectedEvent({
          eventId,
          reason: res.message,
          occurredAtMs: Date.now(),
          attempts: 1,
          event: {
            schemaVersion: 1,
            eventId,
            workspaceId,
            type: action,
            amountPaise,
            actorUid: user.uid,
            occurredAt: new Date(`${occurredDate}T12:00:00+05:30`).toISOString(),
            occurredDate,
            acceptedAt: null,
            syncState: "rejected",
            rejectionReason: res.message,
            accountId: payload.accountId,
            toAccountId: payload.toAccountId,
            loanId: payload.loanId,
            goalId: payload.goalId,
            category: finalCategory,
            notes: payload.notes,
            allocation,
          },
        });
        setSubmitting(false);
        return;
      }

      const labelMap: Record<QuickAction, string> = {
        income: "Income recorded",
        expense: "Expense recorded",
        transfer: "Transfer recorded",
        "loan-payment": splitKnown ? "Loan payment recorded" : "Unallocated payment recorded for review",
        "add-loan": "Loan added",
        "goal-allocation": "Savings earmarked",
        "goal-withdrawal": "Goal withdrawal recorded",
      };
      pushToast(
        res.alreadyExisted ? "neutral" : res.pending ? "pending" : "positive",
        res.alreadyExisted
          ? "This entry was already confirmed on the server (duplicate prevented)."
          : res.pending
            ? `${labelMap[action]} offline — queued as Pending until server confirms.`
            : `${labelMap[action]} and confirmed by server.`
      );
      closeQuickAdd();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not validate entry.");
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={quickAddOpen}
      onClose={handleRequestClose}
      title={action ? ACTION_OPTIONS.find((a) => a.id === action)?.label ?? "Add entry" : "Add to your workspace"}
      description={
        action
          ? "Entries are saved as immutable ledger records in integer paise."
          : "Choose what you want to record."
      }
      variant="sheet"
    >
      {confirmDiscard ? (
        <div className="alert alert-warn" role="alert" style={{ marginBottom: 12 }}>
          <span>Discard unsaved entry details?</span>
          <div className="action-row">
            <button type="button" className="pill" onClick={() => setConfirmDiscard(false)}>
              Keep editing
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                setConfirmDiscard(false);
                closeQuickAdd();
              }}
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}
      {!action ? (
        <div className="quick-action-grid">
          {ACTION_OPTIONS.map(({ id, label, desc, icon }) => (
            <button
              key={id}
              type="button"
              className="quick-action-tile"
              onClick={() => handleSelectAction(id)}
            >
              <span className="quick-action-icon">
                <DomainIcon name={icon} size={18} />
              </span>
              <span>
                <strong>{label}</strong>
                <small>{desc}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => {
              setAction(null);
              setError(null);
            }}
          >
            ← Choose a different action
          </button>

          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}

          {action !== "add-loan" ? (
            <div className="form-grid">
              <label className="field">
                <span>Amount (₹ INR)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>Date (IST)</span>
                <input
                  type="date"
                  value={occurredDate}
                  onChange={(e) => setOccurredDate(e.target.value)}
                  required
                />
              </label>
            </div>
          ) : null}

          {(action === "income" ||
            action === "expense" ||
            action === "transfer" ||
            action === "loan-payment") && (
            <div className="form-grid">
              <label className="field">
                <span>
                  {action === "income"
                    ? "Receiving account"
                    : action === "transfer"
                      ? "From account"
                      : "Paying account"}
                </span>
                <select
                  value={effectiveAccountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  required
                >
                  <option value="">Select account</option>
                  {activeAccounts.map((a) => (
                    <option key={a.accountId} value={a.accountId}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              {action === "transfer" ? (
                <label className="field">
                  <span>To account</span>
                  <select
                    value={effectiveToAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    required
                  >
                    <option value="">Select destination</option>
                    {activeAccounts.map((a) => (
                      <option key={a.accountId} value={a.accountId}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          )}

          {action !== "add-loan" && activeAccounts.length === 0 && action !== "goal-allocation" && action !== "goal-withdrawal" ? (
            <div className="alert alert-warn" role="status">
              No active accounts yet. An administrator can create an account in Money first.
            </div>
          ) : null}

          {(action === "income" || action === "expense") && (
            <div className="form-grid">
              <label className="field">
                <span>Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {(action === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Custom category (optional)</span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Overrides dropdown"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                />
              </label>
            </div>
          )}

          {action === "loan-payment" ? (
            <>
              <div className="form-grid">
                <label className="field">
                  <span>Loan</span>
                  <select value={effectiveLoanId} onChange={(e) => setLoanId(e.target.value)} required>
                    <option value="">Select loan</option>
                    {activeLoans.map((l) => (
                      <option key={l.loanId} value={l.loanId}>
                        {l.name} ({l.lender})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Payment type</span>
                  <select
                    value={paymentMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as LoanPaymentMode;
                      setPaymentMode(nextMode);
                      if (nextMode === "interest-only") setSplitKnown(true);
                    }}
                  >
                    {Object.entries(PAYMENT_MODE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={splitKnown}
                  onChange={(e) => setSplitKnown(e.target.checked)}
                />
                <span>
                  I know the principal / interest / fee split (uncheck to record as unallocated for reconciliation)
                </span>
              </label>

              {splitKnown && paymentMode !== "interest-only" ? (
                <div className="form-grid">
                  <label className="field">
                    <span>Principal (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={principalStr}
                      onChange={(e) => setPrincipalStr(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Interest (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={interestStr}
                      onChange={(e) => setInterestStr(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Fees (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={feeStr}
                      onChange={(e) => setFeeStr(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Other (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={otherStr}
                      onChange={(e) => setOtherStr(e.target.value)}
                    />
                  </label>
                </div>
              ) : !splitKnown ? (
                <div className="alert alert-warn">
                  Actual cash payment will be deducted from your account, but no principal reduction will be invented. The payment will be flagged for reconciliation.
                </div>
              ) : (
                <div className="alert alert-info">
                  Full amount will be recorded as interest paid. Principal will remain unchanged.
                </div>
              )}
            </>
          ) : null}

          {(action === "goal-allocation" || action === "goal-withdrawal") && (
            <>
              <label className="field">
                <span>Goal</span>
                <select value={effectiveGoalId} onChange={(e) => setGoalId(e.target.value)} required>
                  <option value="">Select goal</option>
                  {activeGoals.map((g) => (
                    <option key={g.goalId} value={g.goalId}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="alert alert-info">
                Allocating or withdrawing savings changes earmarked funds only — it does not subtract from total recorded cash twice.
              </div>
            </>
          )}

          {action === "add-loan" ? (
            <>
              <div className="form-grid">
                <label className="field">
                  <span>Loan name</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g. Sample Home Loan"
                    value={loanName}
                    onChange={(e) => setLoanName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Lender</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Bank or lender name"
                    value={lender}
                    onChange={(e) => setLender(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Loan type</span>
                  <select
                    value={loanType}
                    onChange={(e) => setLoanType(e.target.value as LoanType)}
                  >
                    {Object.entries(LOAN_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Start / pledge date</span>
                  <input
                    type="date"
                    value={occurredDate}
                    onChange={(e) => setOccurredDate(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Original principal (₹, leave blank if unknown)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Unknown"
                    value={origPrincipalStr}
                    onChange={(e) => setOrigPrincipalStr(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Verified opening principal (₹, blank if unknown)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Unknown"
                    value={verifiedPrincipalStr}
                    onChange={(e) => setVerifiedPrincipalStr(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Interest rate (% p.a., optional)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 10.5"
                    value={rateStr}
                    onChange={(e) => setRateStr(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Monthly EMI (₹, blank for bullet/unknown)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Optional"
                    value={emiStr}
                    onChange={(e) => setEmiStr(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Due day (1–31, optional)</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={dueDayStr}
                    onChange={(e) => setDueDayStr(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Next due date (optional)</span>
                  <input
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Maturity date (optional)</span>
                  <input
                    type="date"
                    value={maturityDate}
                    onChange={(e) => setMaturityDate(e.target.value)}
                  />
                </label>
              </div>

              {loanType === "gold" ? (
                <div className="fieldset-gold">
                  <div className="section-title">Gold pledge details</div>
                  <div className="form-grid">
                    <label className="field">
                      <span>Pledged item name</span>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="e.g. Gold Chain"
                        value={goldItemName}
                        onChange={(e) => setGoldItemName(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Jewellery category</span>
                      <select
                        value={jewelleryType}
                        onChange={(e) => setJewelleryType(e.target.value as JewelleryType)}
                      >
                        {Object.entries(JEWELLERY_TYPE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Weight in grams</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        required
                        placeholder="e.g. 16.0"
                        value={weightStr}
                        onChange={(e) => setWeightStr(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Display unit</span>
                      <select
                        value={weightUnit}
                        onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                      >
                        <option value="g">Grams (g)</option>
                        <option value="sovereign">Sovereign (8 g)</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Purity (optional)</span>
                      <input
                        type="text"
                        maxLength={20}
                        placeholder="e.g. 22K / 916"
                        value={purity}
                        onChange={(e) => setPurity(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Estimated interest reserve (₹, optional)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Not treated as monthly bill"
                        value={goldReserveStr}
                        onChange={(e) => setGoldReserveStr(e.target.value)}
                      />
                    </label>
                    <label className="field field-wide">
                      <span>Interest payment schedule (optional)</span>
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="e.g. Annual bullet renewal"
                        value={goldSchedule}
                        onChange={(e) => setGoldSchedule(e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          <div className="form-grid">
            <label className="field">
              <span>Household member (optional)</span>
              <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                <option value="">Not assigned</option>
                {householdMembers
                  .filter((m) => m.active)
                  .map((m) => (
                    <option key={m.memberId} value={m.memberId}>
                      {m.displayName} ({m.relation})
                    </option>
                  ))}
              </select>
            </label>

            {action === "expense" && obligations.filter((o) => o.active && o.direction === "expense").length > 0 ? (
              <label className="field">
                <span>Link planned obligation (optional)</span>
                <select value={obligationId} onChange={(e) => setObligationId(e.target.value)}>
                  <option value="">None</option>
                  {obligations
                    .filter((o) => o.active && o.direction === "expense")
                    .map((o) => (
                      <option key={o.obligationId} value={o.obligationId}>
                        {o.name}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
          </div>

          <label className="field">
            <span>Notes (optional)</span>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="Avoid adding real account numbers or sensitive passwords"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="form-actions">
            <button type="button" className="pill" onClick={closeQuickAdd} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : action === "add-loan" ? "Save loan" : "Save entry"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
