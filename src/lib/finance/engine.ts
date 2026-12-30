import {
  addPaise,
  daysInMonth,
  safePercent,
  subtractPaise,
  toMonthKey,
} from "./primitives";
import type {
  AccountDoc,
  AccountSummary,
  BaseFinancialEventType,
  CalendarItem,
  CanonicalLedgerEvent,
  EffectiveLedgerEvent,
  GoalDoc,
  GoalSummary,
  HouseholdMemberDoc,
  LoanDoc,
  LoanSummary,
  MemberContributionSummary,
  ObligationDoc,
} from "./types";

function compareEvents(a: CanonicalLedgerEvent, b: CanonicalLedgerEvent): number {
  if (a.occurredDate !== b.occurredDate) return a.occurredDate.localeCompare(b.occurredDate);
  if (a.occurredAt !== b.occurredAt) return a.occurredAt.localeCompare(b.occurredAt);
  const aAcc = a.acceptedAt ?? "9999-99-99T99:99:99.999Z";
  const bAcc = b.acceptedAt ?? "9999-99-99T99:99:99.999Z";
  if (aAcc !== bAcc) return aAcc.localeCompare(bAcc);
  return a.eventId.localeCompare(b.eventId);
}

/**
 * Deterministic replay resolver:
 * - Orders immutable ledger events canonically.
 * - Links reversals and corrections to target events without erasing history.
 * - Prevents duplicate reversals from reversing twice.
 * - Flags branching concurrent corrections for manual review.
 */
export function resolveEffectiveLedgerEvents(
  rawEvents: CanonicalLedgerEvent[]
): EffectiveLedgerEvent[] {
  const sorted = [...rawEvents].sort(compareEvents);
  const byId = new Map<string, EffectiveLedgerEvent>();
  const resolved: EffectiveLedgerEvent[] = [];
  const validTypes = new Set([
    "opening-balance",
    "income",
    "expense",
    "transfer",
    "loan-disbursement",
    "loan-payment",
    "goal-allocation",
    "goal-withdrawal",
    "correction",
    "reversal",
  ]);

  for (const ev of sorted) {
    const anomalyFlags: string[] = [];
    if (!Number.isSafeInteger(ev.amountPaise) || ev.amountPaise < 0) {
      anomalyFlags.push("schema-anomaly-review");
    }
    if (!validTypes.has(ev.type)) {
      anomalyFlags.push("schema-anomaly-review");
    }
    const safeAmount =
      Number.isSafeInteger(ev.amountPaise) && ev.amountPaise >= 0 ? ev.amountPaise : 0;

    const isCorrection = ev.type === "correction";
    const effectiveType: BaseFinancialEventType =
      isCorrection && ev.replacementType
        ? ev.replacementType
        : ev.type === "reversal" || ev.type === "correction"
          ? "expense"
          : validTypes.has(ev.type)
            ? (ev.type as BaseFinancialEventType)
            : "expense";

    const eff: EffectiveLedgerEvent = {
      ...ev,
      amountPaise: safeAmount,
      syncState: anomalyFlags.length > 0 ? "reconciliation-required" : ev.syncState,
      effectiveType,
      isSuperseded: false,
      isReversed: false,
      isCorrection,
      correctionChain: ev.referenceEventId ? [ev.referenceEventId] : [],
      flags: [...anomalyFlags],
    };
    if (ev.syncState === "reconciliation-required") {
      eff.flags.push("reconciliation-required");
    }
    if (ev.allocation?.status === "unallocated") {
      eff.flags.push("unallocated-payment");
    } else if (ev.allocation?.status === "reconciliation-required") {
      eff.flags.push("allocation-reconciliation-required");
    }
    byId.set(ev.eventId, eff);
    resolved.push(eff);
  }

  // First pass: apply reversals (only first reversal per target event is honored).
  const reversedTargets = new Map<string, string>();
  for (const ev of resolved) {
    if (ev.type !== "reversal") continue;
    if (!ev.referenceEventId) {
      ev.flags.push("orphan-reversal");
      continue;
    }
    if (reversedTargets.has(ev.referenceEventId)) {
      ev.flags.push("duplicate-reversal-ignored");
      continue;
    }
    const target = byId.get(ev.referenceEventId);
    if (!target) {
      ev.flags.push("missing-reference");
      continue;
    }
    reversedTargets.set(ev.referenceEventId, ev.eventId);
    target.isReversed = true;
    target.reversedByEventId = ev.eventId;
    if (target.isCorrection) {
      ev.flags.push("reversal-of-correction");
      target.flags.push("reversal-of-correction");
    }
  }

  // Second pass: apply corrections (if multiple corrections target same event, latest wins and flags review).
  const correctionTargets = new Map<string, EffectiveLedgerEvent>();
  for (const ev of resolved) {
    if (ev.type !== "correction") continue;
    if (ev.isReversed) continue; // A reversed correction no longer supersedes its target.
    if (!ev.referenceEventId) {
      ev.flags.push("orphan-correction");
      continue;
    }
    const target = byId.get(ev.referenceEventId);
    if (!target) {
      ev.flags.push("missing-reference");
      continue;
    }
    const priorCorrection = correctionTargets.get(ev.referenceEventId);
    if (priorCorrection) {
      priorCorrection.isSuperseded = true;
      priorCorrection.supersededByEventId = ev.eventId;
      priorCorrection.flags.push("concurrent-correction-review");
      ev.flags.push("concurrent-correction-review");
    }
    correctionTargets.set(ev.referenceEventId, ev);
    target.isSuperseded = true;
    target.supersededByEventId = ev.eventId;
    ev.correctionChain = [...target.correctionChain, target.eventId];
  }

  return resolved;
}

/**
 * Returns only financially active (non-reversed, non-superseded, non-reversal-marker) events.
 */
export function getActiveFinancialEvents(
  effectiveEvents: EffectiveLedgerEvent[]
): EffectiveLedgerEvent[] {
  return effectiveEvents.filter(
    (ev) =>
      ev.type !== "reversal" &&
      !ev.isReversed &&
      !ev.isSuperseded &&
      !ev.flags.includes("duplicate-reversal-ignored") &&
      ev.syncState !== "rejected"
  );
}

/**
 * Derives account balances strictly from immutable ledger events.
 * Goal allocations/withdrawals are earmarks and DO NOT alter account cash balances.
 */
export function deriveAccountSummaries(
  accounts: AccountDoc[],
  effectiveEvents: EffectiveLedgerEvent[]
): AccountSummary[] {
  const active = getActiveFinancialEvents(effectiveEvents);
  const map = new Map<string, AccountSummary>();

  for (const account of accounts) {
    map.set(account.accountId, {
      account,
      balancePaise: 0,
      confirmedBalancePaise: 0,
      pendingDeltaPaise: 0,
      inflowPaise: 0,
      outflowPaise: 0,
      eventCount: 0,
      negativeBalanceWarning: false,
    });
  }

  const applyDelta = (accountId: string | undefined, delta: number, isConfirmed: boolean, flow: "in" | "out" | "none") => {
    if (!accountId) return;
    const summary = map.get(accountId);
    if (!summary) return;
    summary.balancePaise = addPaise(summary.balancePaise, delta);
    if (isConfirmed) {
      summary.confirmedBalancePaise = addPaise(summary.confirmedBalancePaise, delta);
    } else {
      summary.pendingDeltaPaise = addPaise(summary.pendingDeltaPaise, delta);
    }
    if (flow === "in" && delta > 0) summary.inflowPaise = addPaise(summary.inflowPaise, delta);
    if (flow === "out" && delta < 0) summary.outflowPaise = addPaise(summary.outflowPaise, Math.abs(delta));
    summary.eventCount += 1;
  };

  for (const ev of active) {
    const confirmed = ev.syncState === "confirmed" || ev.syncState === "reconciliation-required";
    switch (ev.effectiveType) {
      case "opening-balance":
        applyDelta(ev.accountId, ev.amountPaise, confirmed, "none");
        break;
      case "income":
        applyDelta(ev.accountId, ev.amountPaise, confirmed, "in");
        break;
      case "expense":
        applyDelta(ev.accountId, -ev.amountPaise, confirmed, "out");
        break;
      case "loan-disbursement":
        applyDelta(ev.accountId, ev.amountPaise, confirmed, "in");
        break;
      case "loan-payment":
        applyDelta(ev.accountId, -ev.amountPaise, confirmed, "out");
        break;
      case "transfer":
        applyDelta(ev.accountId, -ev.amountPaise, confirmed, "none");
        applyDelta(ev.toAccountId, ev.amountPaise, confirmed, "none");
        break;
      case "goal-allocation":
      case "goal-withdrawal":
        // Earmarks do not alter recorded cash balance (prevents double-counting).
        break;
    }
  }

  for (const summary of map.values()) {
    summary.negativeBalanceWarning = summary.balancePaise < 0;
  }

  return Array.from(map.values()).sort((a, b) =>
    a.account.active === b.account.active
      ? a.account.name.localeCompare(b.account.name)
      : a.account.active
        ? -1
        : 1
  );
}

export function deriveLoanSummaries(
  loans: LoanDoc[],
  effectiveEvents: EffectiveLedgerEvent[]
): LoanSummary[] {
  const active = getActiveFinancialEvents(effectiveEvents);
  const byLoan = new Map<string, LoanSummary>();

  for (const loan of loans) {
    byLoan.set(loan.loanId, {
      loan,
      outstandingPrincipalPaise: loan.verifiedOpeningPrincipalPaise,
      principalPaidPaise: 0,
      interestPaidPaise: 0,
      feesPaidPaise: 0,
      otherPaidPaise: 0,
      unallocatedPaidPaise: 0,
      totalCashPaidPaise: 0,
      disbursedPaise: 0,
      repaymentPercent: null,
      hasUnallocatedPayments: false,
      hasReconciliationFlag: loan.status === "reconciliation-required",
      paymentEvents: [],
    });
  }

  for (const ev of active) {
    if (!ev.loanId) continue;
    const summary = byLoan.get(ev.loanId);
    if (!summary) continue;

    if (ev.effectiveType === "loan-disbursement") {
      summary.disbursedPaise = addPaise(summary.disbursedPaise, ev.amountPaise);
      if (summary.outstandingPrincipalPaise !== null) {
        summary.outstandingPrincipalPaise = addPaise(summary.outstandingPrincipalPaise, ev.amountPaise);
      }
      summary.paymentEvents.push(ev);
    } else if (ev.effectiveType === "loan-payment") {
      summary.totalCashPaidPaise = addPaise(summary.totalCashPaidPaise, ev.amountPaise);
      const a = ev.allocation;
      if (a) {
        summary.principalPaidPaise = addPaise(summary.principalPaidPaise, a.principalPaise);
        summary.interestPaidPaise = addPaise(summary.interestPaidPaise, a.interestPaise);
        summary.feesPaidPaise = addPaise(summary.feesPaidPaise, a.feePaise);
        summary.otherPaidPaise = addPaise(summary.otherPaidPaise, a.otherPaise);
        summary.unallocatedPaidPaise = addPaise(summary.unallocatedPaidPaise, a.unallocatedPaise);
        if (a.unallocatedPaise > 0 || a.status !== "allocated") {
          summary.hasUnallocatedPayments = true;
          summary.hasReconciliationFlag = true;
        }
        if (summary.outstandingPrincipalPaise !== null) {
          summary.outstandingPrincipalPaise = subtractPaise(
            summary.outstandingPrincipalPaise,
            a.principalPaise
          );
        }
      } else {
        // Split unknown: record cash payment, DO NOT invent principal reduction!
        summary.unallocatedPaidPaise = addPaise(summary.unallocatedPaidPaise, ev.amountPaise);
        summary.hasUnallocatedPayments = true;
        summary.hasReconciliationFlag = true;
      }
      summary.paymentEvents.push(ev);
    }
  }

  for (const summary of byLoan.values()) {
    if (summary.outstandingPrincipalPaise !== null && summary.outstandingPrincipalPaise < 0) {
      summary.hasReconciliationFlag = true;
      for (const pe of summary.paymentEvents) {
        if (!pe.flags.includes("principal-overpayment-review")) {
          pe.flags.push("principal-overpayment-review");
        }
      }
    }
    if (
      summary.loan.originalPrincipalPaise !== null &&
      summary.loan.originalPrincipalPaise > 0 &&
      summary.outstandingPrincipalPaise !== null &&
      summary.outstandingPrincipalPaise >= 0
    ) {
      const repaid = subtractPaise(
        summary.loan.originalPrincipalPaise,
        summary.outstandingPrincipalPaise
      );
      summary.repaymentPercent = safePercent(Math.max(0, repaid), summary.loan.originalPrincipalPaise);
    } else {
      summary.repaymentPercent = null;
    }
    summary.paymentEvents.sort((a, b) => compareEvents(b, a));
  }

  return Array.from(byLoan.values()).sort((a, b) => a.loan.name.localeCompare(b.loan.name));
}

export function deriveDebtOverview(loanSummaries: LoanSummary[]) {
  let verifiedOutstandingPaise = 0;
  let unknownBalanceLoansCount = 0;
  let activeCount = 0;
  let closedCount = 0;
  let overdueCount = 0;
  let reconciliationCount = 0;
  let totalOriginalPrincipalKnownPaise = 0;
  let allOriginalKnown = loanSummaries.length > 0;

  for (const ls of loanSummaries) {
    if (ls.loan.status === "closed") closedCount += 1;
    else activeCount += 1;
    if (ls.loan.status === "overdue") overdueCount += 1;
    if (ls.hasReconciliationFlag) reconciliationCount += 1;

    if (ls.loan.status !== "closed") {
      if (ls.outstandingPrincipalPaise !== null) {
        verifiedOutstandingPaise = addPaise(
          verifiedOutstandingPaise,
          Math.max(0, ls.outstandingPrincipalPaise)
        );
      } else {
        unknownBalanceLoansCount += 1;
      }
    }
    if (ls.loan.originalPrincipalPaise !== null) {
      totalOriginalPrincipalKnownPaise = addPaise(
        totalOriginalPrincipalKnownPaise,
        ls.loan.originalPrincipalPaise
      );
    } else {
      allOriginalKnown = false;
    }
  }

  const loansClosedPercent = safePercent(closedCount, loanSummaries.length);

  return {
    verifiedOutstandingPaise,
    hasVerifiedOutstanding: loanSummaries.length === 0 || unknownBalanceLoansCount < activeCount || verifiedOutstandingPaise > 0,
    unknownBalanceLoansCount,
    activeCount,
    closedCount,
    totalCount: loanSummaries.length,
    overdueCount,
    reconciliationCount,
    loansClosedPercent,
    totalOriginalPrincipalKnownPaise: allOriginalKnown ? totalOriginalPrincipalKnownPaise : null,
  };
}

export function deriveGoldVaultSummary(loanSummaries: LoanSummary[]) {
  const goldLoans = loanSummaries.filter((ls) => ls.loan.loanType === "gold");
  let totalOutstandingPaise = 0;
  let hasUnknownOutstanding = false;
  let totalEstimatedReservePaise = 0;
  let hasAnyReserve = false;
  let totalActualInterestPaidPaise = 0;
  let totalVerifiedRedemptionQuotesPaise = 0;
  let quotedCount = 0;
  let totalWeightMg = 0;

  for (const gl of goldLoans) {
    if (gl.loan.status !== "closed") {
      if (gl.outstandingPrincipalPaise !== null) {
        totalOutstandingPaise = addPaise(
          totalOutstandingPaise,
          Math.max(0, gl.outstandingPrincipalPaise)
        );
      } else {
        hasUnknownOutstanding = true;
      }
    }
    totalActualInterestPaidPaise = addPaise(totalActualInterestPaidPaise, gl.interestPaidPaise);
    const gd = gl.loan.goldDetails;
    if (gd) {
      totalWeightMg += gd.weightMilligrams;
      if (gd.estimatedInterestReservePaise !== null) {
        totalEstimatedReservePaise = addPaise(
          totalEstimatedReservePaise,
          gd.estimatedInterestReservePaise
        );
        hasAnyReserve = true;
      }
      if (gd.verifiedRedemptionQuotePaise !== null) {
        totalVerifiedRedemptionQuotesPaise = addPaise(
          totalVerifiedRedemptionQuotesPaise,
          gd.verifiedRedemptionQuotePaise
        );
        quotedCount += 1;
      }
    }
  }

  return {
    goldLoans,
    totalOutstandingPaise,
    hasUnknownOutstanding,
    totalEstimatedReservePaise: hasAnyReserve ? totalEstimatedReservePaise : null,
    totalActualInterestPaidPaise,
    totalVerifiedRedemptionQuotesPaise: quotedCount > 0 ? totalVerifiedRedemptionQuotesPaise : null,
    quotedCount,
    totalWeightMg,
  };
}

export function monthsBetween(fromDate: string, toDate: string): number {
  const [fy, fm] = fromDate.split("-").map(Number);
  const [ty, tm] = toDate.split("-").map(Number);
  return Math.max(0, (ty - fy) * 12 + (tm - fm));
}

export function deriveGoalSummaries(
  goals: GoalDoc[],
  effectiveEvents: EffectiveLedgerEvent[],
  todayDate: string
): GoalSummary[] {
  const active = getActiveFinancialEvents(effectiveEvents);
  const byGoal = new Map<string, GoalSummary>();

  for (const goal of goals) {
    byGoal.set(goal.goalId, {
      goal,
      allocatedPaise: 0,
      withdrawnPaise: 0,
      netEarmarkedPaise: 0,
      remainingPaise: goal.targetAmountPaise,
      progressPercent: null,
      requiredMonthlyPaise: null,
      relatedEvents: [],
    });
  }

  for (const ev of active) {
    if (!ev.goalId) continue;
    const summary = byGoal.get(ev.goalId);
    if (!summary) continue;
    if (ev.effectiveType === "goal-allocation") {
      summary.allocatedPaise = addPaise(summary.allocatedPaise, ev.amountPaise);
      summary.relatedEvents.push(ev);
    } else if (ev.effectiveType === "goal-withdrawal") {
      summary.withdrawnPaise = addPaise(summary.withdrawnPaise, ev.amountPaise);
      summary.relatedEvents.push(ev);
    }
  }

  for (const summary of byGoal.values()) {
    summary.netEarmarkedPaise = subtractPaise(summary.allocatedPaise, summary.withdrawnPaise);
    if (summary.goal.targetAmountPaise !== null && summary.goal.targetAmountPaise > 0) {
      summary.remainingPaise = Math.max(
        0,
        subtractPaise(summary.goal.targetAmountPaise, summary.netEarmarkedPaise)
      );
      summary.progressPercent = safePercent(
        Math.max(0, summary.netEarmarkedPaise),
        summary.goal.targetAmountPaise
      );
      if (summary.goal.targetDate && summary.remainingPaise > 0 && summary.goal.targetDate > todayDate) {
        const months = Math.max(1, monthsBetween(todayDate, summary.goal.targetDate));
        // Ceiling integer division using BigInt so we never under-estimate required savings.
        summary.requiredMonthlyPaise = Number(
          (BigInt(summary.remainingPaise) + BigInt(months) - 1n) / BigInt(months)
        );
      }
    }
    summary.relatedEvents.sort((a, b) => compareEvents(b, a));
  }

  return Array.from(byGoal.values()).sort((a, b) => a.goal.name.localeCompare(b.goal.name));
}

export function deriveCashPosition(
  accountSummaries: AccountSummary[],
  goalSummaries: GoalSummary[]
) {
  let totalRecordedCashPaise = 0;
  let activeAccountsCashPaise = 0;
  let archivedAccountsCashPaise = 0;
  let confirmedCashPaise = 0;
  let pendingCashDeltaPaise = 0;
  let hasNegativeAccount = false;

  for (const a of accountSummaries) {
    totalRecordedCashPaise = addPaise(totalRecordedCashPaise, a.balancePaise);
    confirmedCashPaise = addPaise(confirmedCashPaise, a.confirmedBalancePaise);
    pendingCashDeltaPaise = addPaise(pendingCashDeltaPaise, a.pendingDeltaPaise);
    if (a.account.active) {
      activeAccountsCashPaise = addPaise(activeAccountsCashPaise, a.balancePaise);
    } else {
      archivedAccountsCashPaise = addPaise(archivedAccountsCashPaise, a.balancePaise);
    }
    if (a.negativeBalanceWarning) hasNegativeAccount = true;
  }

  let totalEarmarkedSavingsPaise = 0;
  for (const g of goalSummaries) {
    if (g.goal.status === "archived") continue;
    totalEarmarkedSavingsPaise = addPaise(
      totalEarmarkedSavingsPaise,
      Math.max(0, g.netEarmarkedPaise)
    );
  }

  const unallocatedAvailableCashPaise = subtractPaise(
    totalRecordedCashPaise,
    totalEarmarkedSavingsPaise
  );

  return {
    totalRecordedCashPaise,
    activeAccountsCashPaise,
    archivedAccountsCashPaise,
    confirmedCashPaise,
    pendingCashDeltaPaise,
    totalEarmarkedSavingsPaise,
    unallocatedAvailableCashPaise,
    hasNegativeAccount,
    overEarmarked: unallocatedAvailableCashPaise < 0,
  };
}

export function obligationAppliesToMonth(ob: ObligationDoc, monthKey: string): boolean {
  if (!ob.active) return false;
  if (ob.frequency === "monthly") return true;
  if (!ob.nextDueDate) return false;
  const [, obMonth] = ob.nextDueDate.split("-").map(Number);
  const [targetYear, targetMonth] = monthKey.split("-").map(Number);
  if (ob.frequency === "one-time") {
    return ob.nextDueDate.slice(0, 7) === monthKey;
  }
  if (ob.frequency === "yearly") {
    return obMonth === targetMonth && `${targetYear}-${String(targetMonth).padStart(2, "0")}` >= ob.nextDueDate.slice(0, 7);
  }
  if (ob.frequency === "quarterly") {
    const startIdx = Number(ob.nextDueDate.slice(0, 4)) * 12 + (obMonth - 1);
    const targetIdx = targetYear * 12 + (targetMonth - 1);
    return targetIdx >= startIdx && (targetIdx - startIdx) % 3 === 0;
  }
  return false;
}

export function deriveMonthlySummary(
  effectiveEvents: EffectiveLedgerEvent[],
  obligations: ObligationDoc[],
  monthKey: string
) {
  const active = getActiveFinancialEvents(effectiveEvents);
  let actualIncomePaise = 0;
  let actualExpensesPaise = 0;
  let actualLoanInterestPaise = 0;
  let actualLoanFeesPaise = 0;
  let actualPrincipalRepaidPaise = 0;
  let actualUnallocatedLoanCashPaise = 0;
  let actualTransferVolumePaise = 0;
  let actualGoalAllocationsPaise = 0;
  const incomeByCategory = new Map<string, number>();
  const expenseByCategory = new Map<string, number>();
  const paidObligationIds = new Set<string>();

  for (const ev of active) {
    if (toMonthKey(ev.occurredDate) !== monthKey) continue;
    if (ev.obligationId) paidObligationIds.add(ev.obligationId);

    switch (ev.effectiveType) {
      case "income": {
        actualIncomePaise = addPaise(actualIncomePaise, ev.amountPaise);
        const cat = ev.category || "Other income";
        incomeByCategory.set(cat, addPaise(incomeByCategory.get(cat) ?? 0, ev.amountPaise));
        break;
      }
      case "expense": {
        actualExpensesPaise = addPaise(actualExpensesPaise, ev.amountPaise);
        const cat = ev.category || "Other expense";
        expenseByCategory.set(cat, addPaise(expenseByCategory.get(cat) ?? 0, ev.amountPaise));
        break;
      }
      case "loan-payment": {
        if (ev.allocation) {
          actualPrincipalRepaidPaise = addPaise(actualPrincipalRepaidPaise, ev.allocation.principalPaise);
          actualLoanInterestPaise = addPaise(actualLoanInterestPaise, ev.allocation.interestPaise);
          actualLoanFeesPaise = addPaise(
            actualLoanFeesPaise,
            addPaise(ev.allocation.feePaise, ev.allocation.otherPaise)
          );
          actualUnallocatedLoanCashPaise = addPaise(
            actualUnallocatedLoanCashPaise,
            ev.allocation.unallocatedPaise
          );
          const interestAndFees = addPaise(
            ev.allocation.interestPaise,
            addPaise(ev.allocation.feePaise, ev.allocation.otherPaise)
          );
          if (interestAndFees > 0) {
            expenseByCategory.set(
              "Loan interest & fees",
              addPaise(expenseByCategory.get("Loan interest & fees") ?? 0, interestAndFees)
            );
          }
        } else {
          actualUnallocatedLoanCashPaise = addPaise(actualUnallocatedLoanCashPaise, ev.amountPaise);
        }
        break;
      }
      case "transfer":
        actualTransferVolumePaise = addPaise(actualTransferVolumePaise, ev.amountPaise);
        break;
      case "goal-allocation":
        actualGoalAllocationsPaise = addPaise(actualGoalAllocationsPaise, ev.amountPaise);
        break;
      default:
        break;
    }
  }

  let expectedIncomePaise = 0;
  let plannedExpensesPaise = 0;
  let remainingObligationsPaise = 0;
  const applicableObligations: Array<ObligationDoc & { paid: boolean }> = [];

  for (const ob of obligations) {
    if (!obligationAppliesToMonth(ob, monthKey)) continue;
    const paid = paidObligationIds.has(ob.obligationId);
    applicableObligations.push({ ...ob, paid });
    if (ob.direction === "expected-income") {
      expectedIncomePaise = addPaise(expectedIncomePaise, ob.plannedAmountPaise);
    } else {
      plannedExpensesPaise = addPaise(plannedExpensesPaise, ob.plannedAmountPaise);
      if (!paid) {
        remainingObligationsPaise = addPaise(remainingObligationsPaise, ob.plannedAmountPaise);
      }
    }
  }

  const totalActualOperatingAndFinancingExpensePaise = addPaise(
    actualExpensesPaise,
    addPaise(actualLoanInterestPaise, actualLoanFeesPaise)
  );
  const totalActualCashOutPaise = addPaise(
    totalActualOperatingAndFinancingExpensePaise,
    addPaise(actualPrincipalRepaidPaise, actualUnallocatedLoanCashPaise)
  );
  const plannedSurplusOrShortfallPaise = subtractPaise(expectedIncomePaise, plannedExpensesPaise);
  const actualNetCashFlowPaise = subtractPaise(actualIncomePaise, totalActualCashOutPaise);

  return {
    monthKey,
    actualIncomePaise,
    actualExpensesPaise,
    actualLoanInterestPaise,
    actualLoanFeesPaise,
    actualPrincipalRepaidPaise,
    actualUnallocatedLoanCashPaise,
    totalActualOperatingAndFinancingExpensePaise,
    totalActualCashOutPaise,
    actualTransferVolumePaise,
    actualGoalAllocationsPaise,
    expectedIncomePaise,
    plannedExpensesPaise,
    remainingObligationsPaise,
    plannedSurplusOrShortfallPaise,
    actualNetCashFlowPaise,
    incomeByCategory: Array.from(incomeByCategory.entries())
      .map(([category, amountPaise]) => ({ category, amountPaise }))
      .sort((a, b) => b.amountPaise - a.amountPaise),
    expenseByCategory: Array.from(expenseByCategory.entries())
      .map(([category, amountPaise]) => ({ category, amountPaise }))
      .sort((a, b) => b.amountPaise - a.amountPaise),
    applicableObligations,
  };
}

export function deriveMemberContributionSummaries(
  members: HouseholdMemberDoc[],
  effectiveEvents: EffectiveLedgerEvent[],
  obligations: ObligationDoc[],
  monthKey: string
): {
  members: MemberContributionSummary[];
  totalExpectedContributionPaise: number;
  hasUnknownExpectedContribution: boolean;
  totalActualContributionPaise: number;
  householdFundingGapPaise: number;
} {
  const active = getActiveFinancialEvents(effectiveEvents).filter(
    (ev) => toMonthKey(ev.occurredDate) === monthKey
  );
  let totalExpectedContributionPaise = 0;
  let hasUnknownExpectedContribution = false;
  let totalActualContributionPaise = 0;

  const summaries: MemberContributionSummary[] = members.map((member) => {
    let actualContributionPaise = 0;
    let actualIncomePaise = 0;
    let actualExpensePaidPaise = 0;
    let recordedEventsCount = 0;

    for (const ev of active) {
      if (ev.householdMemberId !== member.memberId) continue;
      recordedEventsCount += 1;
      if (ev.effectiveType === "income") {
        actualIncomePaise = addPaise(actualIncomePaise, ev.amountPaise);
        if (ev.category === "Family contribution") {
          actualContributionPaise = addPaise(actualContributionPaise, ev.amountPaise);
        }
      } else if (ev.effectiveType === "expense") {
        actualExpensePaidPaise = addPaise(actualExpensePaidPaise, ev.amountPaise);
      }
    }

    if (member.active) {
      if (member.contributionKnown) {
        totalExpectedContributionPaise = addPaise(
          totalExpectedContributionPaise,
          member.expectedMonthlyContributionPaise
        );
      } else {
        hasUnknownExpectedContribution = true;
      }
      totalActualContributionPaise = addPaise(
        totalActualContributionPaise,
        actualContributionPaise
      );
    }

    const remainingPlannedContributionPaise = member.contributionKnown
      ? Math.max(0, subtractPaise(member.expectedMonthlyContributionPaise, actualContributionPaise))
      : null;

    const assignedObligations = obligations.filter(
      (ob) => ob.active && ob.responsibleMemberId === member.memberId
    );

    return {
      member,
      actualContributionPaise,
      actualIncomePaise,
      actualExpensePaidPaise,
      remainingPlannedContributionPaise,
      assignedObligations,
      recordedEventsCount,
    };
  });

  const plannedExpenseTotal = obligations
    .filter((ob) => ob.direction === "expense" && obligationAppliesToMonth(ob, monthKey))
    .reduce((acc, ob) => addPaise(acc, ob.plannedAmountPaise), 0);

  const totalActualIncomeThisMonth = active
    .filter((ev) => ev.effectiveType === "income")
    .reduce((acc, ev) => addPaise(acc, ev.amountPaise), 0);

  const householdFundingGapPaise = Math.max(
    0,
    subtractPaise(plannedExpenseTotal, totalActualIncomeThisMonth)
  );

  return {
    members: summaries,
    totalExpectedContributionPaise,
    hasUnknownExpectedContribution,
    totalActualContributionPaise,
    householdFundingGapPaise,
  };
}

export function deriveCalendarItems(
  obligations: ObligationDoc[],
  loans: LoanDoc[],
  goals: GoalDoc[],
  effectiveEvents: EffectiveLedgerEvent[],
  monthKey: string,
  todayDate: string
): CalendarItem[] {
  const [y, m] = monthKey.split("-").map(Number);
  const maxDay = daysInMonth(y, m);
  const active = getActiveFinancialEvents(effectiveEvents);
  const items: CalendarItem[] = [];

  const clampDate = (day: number) =>
    `${monthKey}-${String(Math.min(Math.max(1, day), maxDay)).padStart(2, "0")}`;

  // 1. Recurring obligations
  for (const ob of obligations) {
    if (!ob.active || ob.direction !== "expense") continue;
    const applies = obligationAppliesToMonth(ob, monthKey);
    if (!applies) continue;

    let date = "";
    if (ob.frequency === "one-time" && ob.nextDueDate) {
      date = ob.nextDueDate;
    } else if (ob.dueDay !== null) {
      date = clampDate(ob.dueDay);
    } else if (ob.nextDueDate && ob.nextDueDate.slice(0, 7) === monthKey) {
      date = ob.nextDueDate;
    }

    const matchingEvent = active.find(
      (ev) =>
        ev.obligationId === ob.obligationId &&
        toMonthKey(ev.occurredDate) === monthKey
    );

    const status: CalendarItem["status"] = matchingEvent
      ? "paid"
      : !date
        ? "unknown-date"
        : date < todayDate
          ? "overdue"
          : "pending";

    items.push({
      id: `ob-${ob.obligationId}-${monthKey}`,
      date,
      title: ob.name,
      amountPaise: ob.plannedAmountPaise,
      kind: "obligation",
      status,
      category: ob.category,
      linkedId: ob.obligationId,
      linkedLoanId: ob.linkedLoanId || undefined,
      linkedGoalId: ob.linkedGoalId || undefined,
      linkedObligationId: ob.obligationId,
      paidEventId: matchingEvent?.eventId,
    });
  }

  // 2. Active loans due in this month
  for (const loan of loans) {
    if (loan.status === "closed") continue;
    let date = "";
    if (loan.nextDueDate && loan.nextDueDate.slice(0, 7) === monthKey) {
      date = loan.nextDueDate;
    } else if (loan.dueDay !== null && loan.paymentFrequency === "monthly") {
      date = clampDate(loan.dueDay);
    }
    if (!date && loan.paymentFrequency !== "monthly" && loan.nextDueDate) {
      continue;
    }

    const matchingEvent = active.find(
      (ev) =>
        ev.effectiveType === "loan-payment" &&
        ev.loanId === loan.loanId &&
        toMonthKey(ev.occurredDate) === monthKey
    );

    const status: CalendarItem["status"] = matchingEvent
      ? "paid"
      : !date
        ? "unknown-date"
        : date < todayDate
          ? "overdue"
          : "pending";

    items.push({
      id: `loan-${loan.loanId}-${monthKey}`,
      date,
      title: `${loan.name} payment`,
      amountPaise: loan.emiAmountPaise,
      kind: "loan-due",
      status,
      category: loan.loanType === "gold" ? "Gold loan" : "Loan repayment",
      linkedId: loan.loanId,
      linkedLoanId: loan.loanId,
      paidEventId: matchingEvent?.eventId,
    });
  }

  // 3. Goal milestones & target dates
  for (const goal of goals) {
    if (goal.status === "archived") continue;
    for (const ms of goal.milestones) {
      const inMonth = ms.dueDate && ms.dueDate.slice(0, 7) === monthKey;
      if (!inMonth && ms.dueDate) continue;
      const paidEv = ms.paidEventId
        ? active.find((ev) => ev.eventId === ms.paidEventId)
        : undefined;
      const status: CalendarItem["status"] = paidEv
        ? "paid"
        : !ms.dueDate
          ? "unknown-date"
          : ms.dueDate < todayDate
            ? "overdue"
            : "pending";
      items.push({
        id: `ms-${goal.goalId}-${ms.id}`,
        date: ms.dueDate,
        title: `${goal.name}: ${ms.label}`,
        amountPaise: ms.amountPaise,
        kind: "goal-milestone",
        status,
        category: goal.goalType === "education" ? "Education milestone" : "Goal milestone",
        linkedId: goal.goalId,
        linkedGoalId: goal.goalId,
        paidEventId: paidEv?.eventId,
      });
    }
    if (goal.targetDate && goal.targetDate.slice(0, 7) === monthKey) {
      items.push({
        id: `goal-${goal.goalId}-${monthKey}`,
        date: goal.targetDate,
        title: `${goal.name} target date`,
        amountPaise: goal.targetAmountPaise,
        kind: "goal-target",
        status: goal.status === "completed" ? "paid" : goal.targetDate < todayDate ? "overdue" : "pending",
        category: "Goal deadline",
        linkedId: goal.goalId,
        linkedGoalId: goal.goalId,
      });
    }
  }

  return items.sort((a, b) => {
    if (!a.date && !b.date) return a.title.localeCompare(b.title);
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
  });
}

/**
 * Sums range income/expense strictly from effective events within [fromDate, toDate].
 */
export function filterEffectiveEvents(
  effectiveEvents: EffectiveLedgerEvent[],
  filters: {
    fromDate?: string;
    toDate?: string;
    type?: string;
    accountId?: string;
    category?: string;
    householdMemberId?: string;
    loanId?: string;
    goalId?: string;
    search?: string;
    includeSuperseded?: boolean;
  }
): EffectiveLedgerEvent[] {
  const q = (filters.search ?? "").trim().toLowerCase();
  return effectiveEvents
    .filter((ev) => {
      if (!filters.includeSuperseded && (ev.isSuperseded || ev.isReversed || ev.type === "reversal")) {
        return false;
      }
      if (filters.fromDate && ev.occurredDate < filters.fromDate) return false;
      if (filters.toDate && ev.occurredDate > filters.toDate) return false;
      if (filters.type && filters.type !== "all" && ev.effectiveType !== filters.type && ev.type !== filters.type) {
        return false;
      }
      if (
        filters.accountId &&
        filters.accountId !== "all" &&
        ev.accountId !== filters.accountId &&
        ev.toAccountId !== filters.accountId
      ) {
        return false;
      }
      if (filters.category && filters.category !== "all" && (ev.category ?? "") !== filters.category) {
        return false;
      }
      if (
        filters.householdMemberId &&
        filters.householdMemberId !== "all" &&
        (ev.householdMemberId ?? "") !== filters.householdMemberId
      ) {
        return false;
      }
      if (filters.loanId && filters.loanId !== "all" && ev.loanId !== filters.loanId) return false;
      if (filters.goalId && filters.goalId !== "all" && ev.goalId !== filters.goalId) return false;
      if (q) {
        const hay = [
          ev.category ?? "",
          ev.notes ?? "",
          ev.eventId,
          ev.effectiveType,
          ev.occurredDate,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => compareEvents(b, a));
}
