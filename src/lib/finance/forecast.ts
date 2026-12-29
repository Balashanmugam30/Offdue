import { addPaise, shiftMonthKey, subtractPaise } from "./primitives";
import { obligationAppliesToMonth } from "./engine";
import type { GoalSummary, LoanSummary, ObligationDoc } from "./types";
import type { ScenarioInput } from "./forecast-types";

export type { ForecastInput, ForecastMonthPoint, ForecastResult, LoanProjection } from "./forecast-types";

/**
 * Pure deterministic scenario forecasting engine.
 * - Never mutates actual ledger records or Firestore documents.
 * - Uses integer paise arithmetic with explicit assumptions.
 * - Refuses to fabricate a debt-free date when verified principal, rate, or payment data is missing.
 */
export function runForecastScenario(input: {
  startMonthKey: string;
  startingAvailableCashPaise: number;
  startingEarmarkedPaise: number;
  scenario: {
    horizonMonths: number;
    expectedMonthlyIncomePaise: number;
    variableIncomeDeltaPaise: number;
    monthlyExpenseOverridePaise: number | null;
    extraLoanRepaymentPaise: number;
    goldInterestReserveMonthlyPaise: number;
    monthlyGoalContributionPaise: number;
  };
  obligations: ObligationDoc[];
  loanSummaries: LoanSummary[];
  goalSummaries: GoalSummary[];
}) {
  const {
    startMonthKey,
    startingAvailableCashPaise,
    startingEarmarkedPaise,
    scenario,
    obligations,
    loanSummaries,
    goalSummaries,
  } = input;

  const horizon = Math.max(1, Math.min(60, Math.floor(scenario.horizonMonths)));
  const activeLoans = loanSummaries.filter((l) => l.loan.status !== "closed");

  // Track which loans have enough verified data for a principal projection.
  const missingDataReasons: string[] = [];
  const simLoans = activeLoans.map((ls) => {
    const canProject =
      ls.outstandingPrincipalPaise !== null &&
      ls.loan.interestRateBps !== null &&
      ls.loan.emiAmountPaise !== null &&
      ls.loan.emiAmountPaise > 0 &&
      ls.loan.paymentFrequency === "monthly";
    if (!canProject) {
      missingDataReasons.push(
        `${ls.loan.name}: missing verified principal, interest rate, or monthly payment amount.`
      );
    }
    return {
      loanId: ls.loan.loanId,
      name: ls.loan.name,
      canProject,
      balancePaise: ls.outstandingPrincipalPaise,
      rateBps: ls.loan.interestRateBps,
      emiPaise: ls.loan.emiAmountPaise,
      payoffMonthKey: null as string | null,
    };
  });

  const points: Array<{
    monthKey: string;
    projectedIncomePaise: number;
    projectedExpensePaise: number;
    projectedLoanObligationsPaise: number;
    projectedGoldReservePaise: number;
    projectedTuitionMilestonesPaise: number;
    projectedGoalContributionPaise: number;
    projectedSurplusOrShortfallPaise: number;
    cumulativeGapPaise: number;
    projectedEndingCashPaise: number;
    projectedEarmarkedPaise: number;
    projectedVerifiedDebtPaise: number | null;
  }> = [];

  let runningCash = startingAvailableCashPaise;
  let runningEarmarked = startingEarmarkedPaise;
  let cumulativeGap = 0;

  const canProjectAllDebt = activeLoans.length > 0 && simLoans.every((l) => l.canProject);

  // Tuition/goal milestones by month.
  const milestoneByMonth = new Map<string, number>();
  for (const g of goalSummaries) {
    if (g.goal.status === "archived" || g.goal.status === "completed") continue;
    for (const ms of g.goal.milestones) {
      if (ms.paidEventId || !ms.dueDate) continue;
      const mk = ms.dueDate.slice(0, 7);
      milestoneByMonth.set(mk, addPaise(milestoneByMonth.get(mk) ?? 0, ms.amountPaise));
    }
  }

  for (let i = 0; i < horizon; i += 1) {
    const mk = shiftMonthKey(startMonthKey, i);
    const projectedIncomePaise = Math.max(
      0,
      addPaise(scenario.expectedMonthlyIncomePaise, scenario.variableIncomeDeltaPaise)
    );

    const plannedMonthlyExpenses =
      scenario.monthlyExpenseOverridePaise !== null
        ? scenario.monthlyExpenseOverridePaise
        : obligations
            .filter((ob) => ob.direction === "expense" && obligationAppliesToMonth(ob, mk))
            .reduce((acc, ob) => addPaise(acc, ob.plannedAmountPaise), 0);

    // Base monthly loan payments from active loans with known EMI.
    let scheduledLoanPaise = 0;
    for (const ls of activeLoans) {
      if (ls.loan.paymentFrequency === "monthly" && ls.loan.emiAmountPaise !== null) {
        const sim = simLoans.find((s) => s.loanId === ls.loan.loanId);
        if (!sim || !sim.canProject || (sim.balancePaise ?? 0) > 0) {
          scheduledLoanPaise = addPaise(scheduledLoanPaise, ls.loan.emiAmountPaise);
        }
      }
    }

    const projectedLoanObligationsPaise = addPaise(
      scheduledLoanPaise,
      scenario.extraLoanRepaymentPaise
    );
    const projectedGoldReservePaise = scenario.goldInterestReserveMonthlyPaise;
    const projectedTuitionMilestonesPaise = milestoneByMonth.get(mk) ?? 0;
    const projectedGoalContributionPaise = scenario.monthlyGoalContributionPaise;

    const totalOutflow = addPaise(
      addPaise(plannedMonthlyExpenses, projectedLoanObligationsPaise),
      addPaise(projectedGoldReservePaise, projectedTuitionMilestonesPaise)
    );
    const projectedSurplusOrShortfallPaise = subtractPaise(projectedIncomePaise, totalOutflow);

    if (projectedSurplusOrShortfallPaise < 0) {
      cumulativeGap = addPaise(cumulativeGap, Math.abs(projectedSurplusOrShortfallPaise));
    }

    runningCash = addPaise(runningCash, projectedSurplusOrShortfallPaise);
    runningEarmarked = addPaise(runningEarmarked, projectedGoalContributionPaise);

    // Apply integer-rounded monthly interest & principal amortization ONLY to projectable loans.
    let extraPool = scenario.extraLoanRepaymentPaise;
    for (const sim of simLoans) {
      if (!sim.canProject || sim.balancePaise === null || sim.balancePaise <= 0 || sim.rateBps === null || sim.emiPaise === null) {
        continue;
      }
      // Monthly interest using integer BigInt arithmetic: balance * rateBps / (10000 * 12), rounded half-up.
      const num = BigInt(sim.balancePaise) * BigInt(sim.rateBps);
      const den = 120_000n;
      const monthlyInterest = Number((num + den / 2n) / den);
      const availableExtra = extraPool;
      const principalReduction = Math.max(0, sim.emiPaise + availableExtra - monthlyInterest);
      const appliedPrincipal = Math.min(sim.balancePaise, principalReduction);
      extraPool = Math.max(0, availableExtra - Math.max(0, appliedPrincipal - Math.max(0, sim.emiPaise - monthlyInterest)));
      sim.balancePaise = subtractPaise(sim.balancePaise, appliedPrincipal);
      if (sim.balancePaise === 0 && !sim.payoffMonthKey) {
        sim.payoffMonthKey = mk;
      }
    }

    const projectedVerifiedDebtPaise = canProjectAllDebt
      ? simLoans.reduce((acc, s) => addPaise(acc, s.balancePaise ?? 0), 0)
      : null;

    points.push({
      monthKey: mk,
      projectedIncomePaise,
      projectedExpensePaise: plannedMonthlyExpenses,
      projectedLoanObligationsPaise,
      projectedGoldReservePaise,
      projectedTuitionMilestonesPaise,
      projectedGoalContributionPaise,
      projectedSurplusOrShortfallPaise,
      cumulativeGapPaise: cumulativeGap,
      projectedEndingCashPaise: runningCash,
      projectedEarmarkedPaise: runningEarmarked,
      projectedVerifiedDebtPaise,
    });
  }

  const allPaidOff = canProjectAllDebt && simLoans.every((s) => s.payoffMonthKey !== null);
  const debtFreeMonthKey = allPaidOff
    ? simLoans
        .map((s) => s.payoffMonthKey!)
        .sort()
        .at(-1) ?? null
    : null;

  return {
    points,
    totalCumulativeGapPaise: cumulativeGap,
    lowestProjectedCashPaise: Math.min(...points.map((p) => p.projectedEndingCashPaise)),
    canProjectDebtFreeDate: canProjectAllDebt,
    debtFreeMonthKey,
    missingDataReasons,
    loanProjections: simLoans.map((s) => ({
      loanId: s.loanId,
      name: s.name,
      canProject: s.canProject,
      endingBalancePaise: s.balancePaise,
      payoffMonthKey: s.payoffMonthKey,
    })),
    assumptionsLabel:
      "Projections are planning estimates only. Gold interest reserves are modeled as optional reserves, not confirmed bills. Actual ledger records are unchanged.",
  };
}

export function buildPresetScenario(
  kind: "base" | "alt-income" | "extra-repayment" | "savings",
  baselineIncomePaise: number,
  goldReserveMonthlyPaise: number
): ScenarioInput {
  switch (kind) {
    case "base":
      return {
        horizonMonths: 12,
        expectedMonthlyIncomePaise: baselineIncomePaise,
        variableIncomeDeltaPaise: 0,
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 0,
        goldInterestReserveMonthlyPaise: goldReserveMonthlyPaise,
        monthlyGoalContributionPaise: 0,
      };
    case "alt-income":
      return {
        horizonMonths: 12,
        expectedMonthlyIncomePaise: baselineIncomePaise,
        variableIncomeDeltaPaise: -Math.floor(baselineIncomePaise / 10),
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 0,
        goldInterestReserveMonthlyPaise: goldReserveMonthlyPaise,
        monthlyGoalContributionPaise: 0,
      };
    case "extra-repayment":
      return {
        horizonMonths: 12,
        expectedMonthlyIncomePaise: baselineIncomePaise,
        variableIncomeDeltaPaise: 0,
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 500_000, // ₹5,000 synthetic default
        goldInterestReserveMonthlyPaise: goldReserveMonthlyPaise,
        monthlyGoalContributionPaise: 0,
      };
    case "savings":
      return {
        horizonMonths: 12,
        expectedMonthlyIncomePaise: baselineIncomePaise,
        variableIncomeDeltaPaise: 0,
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 0,
        goldInterestReserveMonthlyPaise: goldReserveMonthlyPaise,
        monthlyGoalContributionPaise: 300_000, // ₹3,000 synthetic default
      };
  }
}
