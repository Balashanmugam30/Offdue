import type { GoalSummary, LoanSummary, ObligationDoc } from "./types";

export type ScenarioInput = {
  horizonMonths: number;
  expectedMonthlyIncomePaise: number;
  variableIncomeDeltaPaise: number;
  monthlyExpenseOverridePaise: number | null;
  extraLoanRepaymentPaise: number;
  goldInterestReserveMonthlyPaise: number;
  monthlyGoalContributionPaise: number;
};

export type ForecastInput = {
  startMonthKey: string;
  startingAvailableCashPaise: number;
  startingEarmarkedPaise: number;
  scenario: ScenarioInput;
  obligations: ObligationDoc[];
  loanSummaries: LoanSummary[];
  goalSummaries: GoalSummary[];
};

export type ForecastMonthPoint = {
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
};

export type LoanProjection = {
  loanId: string;
  name: string;
  canProject: boolean;
  endingBalancePaise: number | null;
  payoffMonthKey: string | null;
};

export type ForecastResult = {
  points: ForecastMonthPoint[];
  totalCumulativeGapPaise: number;
  lowestProjectedCashPaise: number;
  canProjectDebtFreeDate: boolean;
  debtFreeMonthKey: string | null;
  missingDataReasons: string[];
  loanProjections: LoanProjection[];
  assumptionsLabel: string;
};
