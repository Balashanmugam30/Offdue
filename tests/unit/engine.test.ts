import { describe, it, expect } from "vitest";
import {
  addPaise,
  decimalRupeesToPaise,
  formatBasisPoints,
  formatPaiseINR,
  formatSignedPaiseINR,
  formatWeight,
  gramsToMilligrams,
  percentToBasisPoints,
  subtractPaise,
  toKolkataDateString,
} from "../../src/lib/finance/primitives";
import {
  deriveAccountSummaries,
  deriveCalendarItems,
  deriveCashPosition,
  deriveDebtOverview,
  deriveGoalSummaries,
  deriveGoldVaultSummary,
  deriveLoanSummaries,
  deriveMemberContributionSummaries,
  deriveMonthlySummary,
  resolveEffectiveLedgerEvents,
} from "../../src/lib/finance/engine";
import { runForecastScenario } from "../../src/lib/finance/forecast";
import {
  buildCalendarIcs,
  exportLedgerEventsCsv,
  sanitizeCsvCell,
} from "../../src/lib/finance/csv";
import {
  buildBalancedPostings,
  postingsAreBalanced,
  validateLoanAllocation,
} from "../../src/lib/finance/validation";
import { buildSyntheticHouseholdFixture } from "../../src/lib/finance/demo-seed";
import type { CanonicalLedgerEvent } from "../../src/lib/finance/types";

describe("Checkpoint B & C financial engine invariants", () => {
  it("keeps transfers neutral to income, expenses, and household cash", () => {
    const fx = buildSyntheticHouseholdFixture();
    const eff = resolveEffectiveLedgerEvents(fx.ledgerEvents);
    const accounts = deriveAccountSummaries(fx.accounts, eff);
    const goals = deriveGoalSummaries(fx.goals, eff, "2026-12-15");
    const cash = deriveCashPosition(accounts, goals);
    const monthly = deriveMonthlySummary(eff, fx.obligations, "2026-12");

    // Opening balances: 25,000 + 5,000 = 30,000
    // Income: +30,000
    // Transfer 4,000 bank -> cash: net 0!
    // Groceries expense: -6,500
    // Loan payment cash out: -5,000 (3,000 principal + 1,800 interest + 200 fee)
    // Goal earmark 8,000: does NOT reduce recorded cash!
    // Expected total recorded cash = 30,000 + 30,000 - 6,500 - 5,000 = 48,500 (4,850,000 paise)
    expect(cash.totalRecordedCashPaise).toBe(4_850_000);
    expect(cash.totalEarmarkedSavingsPaise).toBe(800_000);
    expect(cash.unallocatedAvailableCashPaise).toBe(4_050_000);

    // Transfer excluded from income and expenses!
    expect(monthly.actualIncomePaise).toBe(3_000_000);
    expect(monthly.actualExpensesPaise).toBe(650_000);
    expect(monthly.actualTransferVolumePaise).toBe(400_000);
    expect(monthly.actualPrincipalRepaidPaise).toBe(300_000);
    expect(monthly.actualLoanInterestPaise).toBe(180_000);
    expect(monthly.actualLoanFeesPaise).toBe(20_000);
    // Operating + financing expense = 6,500 + 1,800 + 200 = 8,500
    expect(monthly.totalActualOperatingAndFinancingExpensePaise).toBe(850_000);

    // Bank: 25,000 + 30,000 - 4,000 - 5,000 = 46,000
    const bank = accounts.find((a) => a.account.accountId === "acc-bank-1")!;
    expect(bank.balancePaise).toBe(4_600_000);
    // Cash: 5,000 + 4,000 - 6,500 = 2,500
    const cashAcc = accounts.find((a) => a.account.accountId === "acc-cash-1")!;
    expect(cashAcc.balancePaise).toBe(250_000);
  });

  it("handles Kolkata month boundaries cleanly", () => {
    // 2026-11-30T19:00:00Z is 2026-12-01T00:30:00+05:30 in IST!
    expect(toKolkataDateString(new Date("2026-11-30T19:00:00Z"))).toBe("2026-12-01");
    expect(toKolkataDateString(new Date("2026-11-30T18:29:59Z"))).toBe("2026-11-30");
  });

  it("handles corrections and reversals without double-counting and blocks duplicate reversals", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      // Reverse groceries (6,500)
      {
        schemaVersion: 1,
        eventId: "rev-1",
        workspaceId: "home",
        type: "reversal",
        amountPaise: 650_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-06T08:00:00.000Z",
        occurredDate: "2026-12-06",
        acceptedAt: "2026-12-06T08:00:05.000Z",
        syncState: "confirmed",
        referenceEventId: "ev-groceries-dec",
      },
      // Duplicate reversal attempt on same target
      {
        schemaVersion: 1,
        eventId: "rev-2",
        workspaceId: "home",
        type: "reversal",
        amountPaise: 650_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-06T09:00:00.000Z",
        occurredDate: "2026-12-06",
        acceptedAt: "2026-12-06T09:00:05.000Z",
        syncState: "confirmed",
        referenceEventId: "ev-groceries-dec",
      },
      // Correct loan payment to ₹6,000 (₹4,000 principal, ₹1,800 interest, ₹200 fee)
      {
        schemaVersion: 1,
        eventId: "corr-loan-1",
        workspaceId: "home",
        type: "correction",
        replacementType: "loan-payment",
        referenceEventId: "ev-loan-pay-dec",
        amountPaise: 600_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-11T08:00:00.000Z",
        occurredDate: "2026-12-10",
        acceptedAt: "2026-12-11T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-bank-1",
        loanId: "loan-personal-1",
        allocation: {
          principalPaise: 400_000,
          interestPaise: 180_000,
          feePaise: 20_000,
          otherPaise: 0,
          unallocatedPaise: 0,
          status: "allocated",
        },
      },
    ];

    const eff = resolveEffectiveLedgerEvents(events);
    const dupRev = eff.find((e) => e.eventId === "rev-2")!;
    expect(dupRev.flags).toContain("duplicate-reversal-ignored");

    const origLoan = eff.find((e) => e.eventId === "ev-loan-pay-dec")!;
    expect(origLoan.isSuperseded).toBe(true);

    const loans = deriveLoanSummaries(fx.loans, eff);
    const pLoan = loans.find((l) => l.loan.loanId === "loan-personal-1")!;
    // Opening verified 80,000 - corrected principal 4,000 = 76,000 (NOT 80k - 3k - 4k!)
    expect(pLoan.outstandingPrincipalPaise).toBe(7_600_000);
    expect(pLoan.totalCashPaidPaise).toBe(600_000);

    const monthly = deriveMonthlySummary(eff, fx.obligations, "2026-12");
    expect(monthly.actualExpensesPaise).toBe(0); // groceries reversed once
  });

  it("exposes negative recorded balance warnings without hiding real expenses", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      {
        schemaVersion: 1,
        eventId: "ev-big-expense",
        workspaceId: "home",
        type: "expense",
        amountPaise: 900_000, // cash only has 2,500 -> goes to -6,500
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-15T08:00:00.000Z",
        occurredDate: "2026-12-15",
        acceptedAt: "2026-12-15T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-cash-1",
        category: "Medical expenses",
      },
    ];
    const eff = resolveEffectiveLedgerEvents(events);
    const accounts = deriveAccountSummaries(fx.accounts, eff);
    const cashAcc = accounts.find((a) => a.account.accountId === "acc-cash-1")!;
    expect(cashAcc.balancePaise).toBe(-650_000);
    expect(cashAcc.negativeBalanceWarning).toBe(true);
    expect(formatSignedPaiseINR(cashAcc.balancePaise)).toContain("-₹6,500.00");
  });

  it("preserves archived account history", () => {
    const fx = buildSyntheticHouseholdFixture();
    const archivedAccounts = fx.accounts.map((a) =>
      a.accountId === "acc-cash-1" ? { ...a, active: false } : a
    );
    const eff = resolveEffectiveLedgerEvents(fx.ledgerEvents);
    const summaries = deriveAccountSummaries(archivedAccounts, eff);
    const archived = summaries.find((a) => a.account.accountId === "acc-cash-1")!;
    expect(archived.account.active).toBe(false);
    expect(archived.balancePaise).toBe(250_000);
    const cash = deriveCashPosition(summaries, []);
    expect(cash.archivedAccountsCashPaise).toBe(250_000);
  });

  it("validates loan allocations strictly and separates principal from cash paid", () => {
    // ₹5,000 paid, ₹3,000 principal, ₹1,800 interest, ₹200 fee
    const ok = validateLoanAllocation(
      500_000,
      {
        principalPaise: 300_000,
        interestPaise: 180_000,
        feePaise: 20_000,
        otherPaise: 0,
        unallocatedPaise: 0,
        status: "allocated",
      },
      8_000_000
    );
    expect(ok.ok).toBe(true);

    // Mismatched total rejected
    const badSum = validateLoanAllocation(500_000, {
      principalPaise: 300_000,
      interestPaise: 100_000,
      feePaise: 0,
      otherPaise: 0,
      unallocatedPaise: 0,
      status: "allocated",
    });
    expect(badSum.ok).toBe(false);

    // Principal exceeding outstanding principal rejected
    const badPrincipal = validateLoanAllocation(
      500_000,
      {
        principalPaise: 500_000,
        interestPaise: 0,
        feePaise: 0,
        otherPaise: 0,
        unallocatedPaise: 0,
        status: "allocated",
      },
      200_000
    );
    expect(badPrincipal.ok).toBe(false);
  });

  it("never invents principal reduction for unknown/interest-only loan payments or unknown loan balances", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      {
        schemaVersion: 1,
        eventId: "ev-unknown-alloc",
        workspaceId: "home",
        type: "loan-payment",
        amountPaise: 250_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-18T08:00:00.000Z",
        occurredDate: "2026-12-18",
        acceptedAt: "2026-12-18T08:00:05.000Z",
        syncState: "reconciliation-required",
        accountId: "acc-bank-1",
        loanId: "loan-personal-1",
        allocation: {
          principalPaise: 0,
          interestPaise: 0,
          feePaise: 0,
          otherPaise: 0,
          unallocatedPaise: 250_000,
          status: "reconciliation-required",
        },
      },
      {
        schemaVersion: 1,
        eventId: "ev-gold-interest",
        workspaceId: "home",
        type: "loan-payment",
        amountPaise: 120_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-19T08:00:00.000Z",
        occurredDate: "2026-12-19",
        acceptedAt: "2026-12-19T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-bank-1",
        loanId: "loan-gold-1",
        paymentMode: "interest-only",
        allocation: {
          principalPaise: 0,
          interestPaise: 120_000,
          feePaise: 0,
          otherPaise: 0,
          unallocatedPaise: 0,
          status: "allocated",
        },
      },
    ];
    const eff = resolveEffectiveLedgerEvents(events);
    const loans = deriveLoanSummaries(fx.loans, eff);
    const pLoan = loans.find((l) => l.loan.loanId === "loan-personal-1")!;
    // Only the allocated ₹3,000 reduced principal (80,000 -> 77,000), NOT the ₹2,500 unallocated payment!
    expect(pLoan.outstandingPrincipalPaise).toBe(7_700_000);
    expect(pLoan.unallocatedPaidPaise).toBe(250_000);
    expect(pLoan.hasReconciliationFlag).toBe(true);

    const unknownLoan = loans.find((l) => l.loan.loanId === "loan-unknown-1")!;
    expect(unknownLoan.outstandingPrincipalPaise).toBeNull();
    expect(unknownLoan.repaymentPercent).toBeNull();

    const goldVault = deriveGoldVaultSummary(loans);
    expect(goldVault.totalEstimatedReservePaise).toBe(690_000);
    expect(goldVault.totalActualInterestPaidPaise).toBe(120_000);
    expect(goldVault.totalVerifiedRedemptionQuotesPaise).toBeNull();

    const debt = deriveDebtOverview(loans);
    expect(debt.unknownBalanceLoansCount).toBe(1);
    expect(debt.loansClosedPercent).toBe(0);
  });

  it("reverses a loan payment cleanly restoring principal", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      {
        schemaVersion: 1,
        eventId: "rev-loan-pay",
        workspaceId: "home",
        type: "reversal",
        amountPaise: 500_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-11T08:00:00.000Z",
        occurredDate: "2026-12-11",
        acceptedAt: "2026-12-11T08:00:05.000Z",
        syncState: "confirmed",
        referenceEventId: "ev-loan-pay-dec",
      },
    ];
    const eff = resolveEffectiveLedgerEvents(events);
    const loans = deriveLoanSummaries(fx.loans, eff);
    const pLoan = loans.find((l) => l.loan.loanId === "loan-personal-1")!;
    expect(pLoan.outstandingPrincipalPaise).toBe(8_000_000);
    expect(pLoan.totalCashPaidPaise).toBe(0);
  });

  it("tracks goal milestones, withdrawals, and earmarks without double-counting", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      {
        schemaVersion: 1,
        eventId: "ev-goal-wd",
        workspaceId: "home",
        type: "goal-withdrawal",
        amountPaise: 200_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-14T08:00:00.000Z",
        occurredDate: "2026-12-14",
        acceptedAt: "2026-12-14T08:00:05.000Z",
        syncState: "confirmed",
        goalId: "goal-edu-1",
      },
    ];
    const eff = resolveEffectiveLedgerEvents(events);
    const goals = deriveGoalSummaries(fx.goals, eff, "2026-12-15");
    const edu = goals.find((g) => g.goal.goalId === "goal-edu-1")!;
    expect(edu.netEarmarkedPaise).toBe(600_000);
    expect(edu.remainingPaise).toBe(3_400_000);
    expect(edu.progressPercent).toBe(15);
    expect(edu.requiredMonthlyPaise).not.toBeNull();
  });

  it("derives family contributions and neutral funding gap", () => {
    const fx = buildSyntheticHouseholdFixture();
    const eff = resolveEffectiveLedgerEvents(fx.ledgerEvents);
    const mc = deriveMemberContributionSummaries(
      fx.householdMembers,
      eff,
      fx.obligations,
      "2026-12"
    );
    expect(mc.totalExpectedContributionPaise).toBe(4_500_000);
    expect(mc.hasUnknownExpectedContribution).toBe(true);
    expect(mc.totalActualContributionPaise).toBe(3_000_000);
    // Planned expense = 12,000 + 3,000 = 15,000; actual income = 30,000 -> gap = 0
    expect(mc.householdFundingGapPaise).toBe(0);
  });

  it("links calendar paid obligations only when matching event exists", () => {
    const fx = buildSyntheticHouseholdFixture();
    const eff = resolveEffectiveLedgerEvents(fx.ledgerEvents);
    const items = deriveCalendarItems(
      fx.obligations,
      fx.loans,
      fx.goals,
      eff,
      "2026-12",
      "2026-12-15"
    );
    const groceries = items.find((i) => i.linkedObligationId === "ob-groceries")!;
    const eb = items.find((i) => i.linkedObligationId === "ob-eb")!;
    expect(groceries.status).toBe("paid");
    expect(eb.status).toBe("pending");
    const loanDue = items.find((i) => i.linkedLoanId === "loan-personal-1")!;
    expect(loanDue.status).toBe("paid");
  });

  it("isolates forecast scenarios from ledger and refuses fake debt-free dates", () => {
    const fx = buildSyntheticHouseholdFixture();
    const eff = resolveEffectiveLedgerEvents(fx.ledgerEvents);
    const loans = deriveLoanSummaries(fx.loans, eff);
    const goals = deriveGoalSummaries(fx.goals, eff, "2026-12-15");
    const beforeCash = deriveCashPosition(deriveAccountSummaries(fx.accounts, eff), goals);

    const res = runForecastScenario({
      startMonthKey: "2026-12",
      startingAvailableCashPaise: beforeCash.totalRecordedCashPaise,
      startingEarmarkedPaise: beforeCash.totalEarmarkedSavingsPaise,
      scenario: {
        horizonMonths: 12,
        expectedMonthlyIncomePaise: 2_000_000, // deliberately below obligations to test shortfall
        variableIncomeDeltaPaise: -200_000,
        monthlyExpenseOverridePaise: null,
        extraLoanRepaymentPaise: 0,
        goldInterestReserveMonthlyPaise: 100_000,
        monthlyGoalContributionPaise: 0,
      },
      obligations: fx.obligations,
      loanSummaries: loans,
      goalSummaries: goals,
    });

    expect(res.points).toHaveLength(12);
    expect(res.totalCumulativeGapPaise).toBeGreaterThan(0);
    // Gold loan + unknown loan lack monthly amortization terms -> MUST NOT fabricate debt-free date!
    expect(res.canProjectDebtFreeDate).toBe(false);
    expect(res.debtFreeMonthKey).toBeNull();
    expect(res.missingDataReasons.length).toBeGreaterThan(0);

    // Ledger remains completely unmodified.
    const afterCash = deriveCashPosition(deriveAccountSummaries(fx.accounts, eff), goals);
    expect(afterCash.totalRecordedCashPaise).toBe(beforeCash.totalRecordedCashPaise);
  });

  it("builds balanced double-entry postings for all event types", () => {
    const types = [
      "opening-balance",
      "income",
      "expense",
      "transfer",
      "loan-disbursement",
      "loan-payment",
      "goal-allocation",
      "goal-withdrawal",
    ] as const;
    for (const type of types) {
      const postings = buildBalancedPostings({
        type,
        amountPaise: 500_000,
        accountId: "a1",
        toAccountId: "a2",
        loanId: "l1",
        goalId: "g1",
        category: "Test",
        allocation:
          type === "loan-payment"
            ? {
                principalPaise: 300_000,
                interestPaise: 150_000,
                feePaise: 50_000,
                otherPaise: 0,
                unallocatedPaise: 0,
                status: "allocated",
              }
            : undefined,
      });
      expect(postings.length).toBeLessThanOrEqual(4);
      expect(postingsAreBalanced(postings)).toBe(true);
    }
  });

  it("mitigates CSV formula injection and generates valid .ics calendars", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvCell("+1+2")).toBe("'+1+2");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(sanitizeCsvCell("hello, \"world\"")).toBe('"hello, ""world"""');

    const fx = buildSyntheticHouseholdFixture();
    const eff = resolveEffectiveLedgerEvents([
      ...fx.ledgerEvents,
      {
        schemaVersion: 1,
        eventId: "ev-inj",
        workspaceId: "home",
        type: "expense",
        amountPaise: 100,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-20T00:00:00.000Z",
        occurredDate: "2026-12-20",
        acceptedAt: null,
        syncState: "pending",
        accountId: "acc-bank-1",
        notes: "=1+1",
      },
    ]);
    const csv = exportLedgerEventsCsv(eff, new Map(), new Map(), new Map(), new Map());
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("pending");

    const ics = buildCalendarIcs([
      {
        id: "ob-1",
        date: "2026-12-20",
        title: "Sample Bill",
        amountPaise: 300_000,
        kind: "obligation",
        status: "pending",
        category: "Electricity",
        linkedId: "ob-eb",
      },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261220");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("handles basis points, weight conversions, and randomized paise conservation invariants", () => {
    expect(percentToBasisPoints("10.5")).toBe(1050);
    expect(formatBasisPoints(1050)).toBe("10.5%");
    expect(formatBasisPoints(null)).toBe("Unknown");
    expect(gramsToMilligrams("16")).toBe(16000);
    expect(formatWeight(16000, "sovereign")).toContain("2 sov");
    expect(decimalRupeesToPaise("100.01")).toBe(10001);
    expect(formatPaiseINR(10001)).toContain("100.01");

    // Deterministic pseudo-random conservation check across 100 transfers between two accounts.
    let seed = 42;
    const nextInt = (max: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed % max) + 1;
    };
    let bank = 10_000_000;
    let cash = 2_000_000;
    const initialSum = addPaise(bank, cash);
    for (let i = 0; i < 100; i += 1) {
      const amt = nextInt(50_000);
      if (i % 2 === 0) {
        bank = subtractPaise(bank, amt);
        cash = addPaise(cash, amt);
      } else {
        cash = subtractPaise(cash, amt);
        bank = addPaise(bank, amt);
      }
      expect(addPaise(bank, cash)).toBe(initialSum);
    }
  });

  it("flags concurrent principal overpayment, reversal-of-correction, and malformed event anomalies", () => {
    const fx = buildSyntheticHouseholdFixture();
    const events: CanonicalLedgerEvent[] = [
      ...fx.ledgerEvents,
      // Reversal targeting a correction (ev-loan-corr)
      {
        schemaVersion: 1,
        eventId: "corr-1",
        workspaceId: "home",
        type: "correction",
        replacementType: "expense",
        amountPaise: 50_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-08T08:00:00.000Z",
        occurredDate: "2026-12-08",
        acceptedAt: "2026-12-08T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-bank-1",
        category: "Groceries",
        referenceEventId: "ev-groceries-dec",
      },
      {
        schemaVersion: 1,
        eventId: "rev-of-corr",
        workspaceId: "home",
        type: "reversal",
        amountPaise: 50_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-09T08:00:00.000Z",
        occurredDate: "2026-12-09",
        acceptedAt: "2026-12-09T08:00:05.000Z",
        syncState: "confirmed",
        referenceEventId: "corr-1",
      },
      // Malformed cross-client event with non-integer amount
      {
        schemaVersion: 1,
        eventId: "bad-ev",
        workspaceId: "home",
        type: "expense",
        amountPaise: Number.NaN,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-10T08:00:00.000Z",
        occurredDate: "2026-12-10",
        acceptedAt: "2026-12-10T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-bank-1",
      },
      // Massive principal payment exceeding verified loan balance
      {
        schemaVersion: 1,
        eventId: "overpay-loan",
        workspaceId: "home",
        type: "loan-payment",
        amountPaise: 99_900_000,
        actorUid: "synthetic-admin",
        occurredAt: "2026-12-11T08:00:00.000Z",
        occurredDate: "2026-12-11",
        acceptedAt: "2026-12-11T08:00:05.000Z",
        syncState: "confirmed",
        accountId: "acc-bank-1",
        loanId: fx.loans[0]!.loanId,
        allocation: {
          principalPaise: 99_900_000,
          interestPaise: 0,
          feePaise: 0,
          otherPaise: 0,
          unallocatedPaise: 0,
          status: "allocated",
        },
      },
    ];

    const eff = resolveEffectiveLedgerEvents(events);
    const bad = eff.find((e) => e.eventId === "bad-ev");
    expect(bad?.syncState).toBe("reconciliation-required");
    expect(bad?.amountPaise).toBe(0);
    expect(bad?.flags).toContain("schema-anomaly-review");

    const revCorr = eff.find((e) => e.eventId === "rev-of-corr");
    expect(revCorr?.flags).toContain("reversal-of-correction");

    const loanSummaries = deriveLoanSummaries(fx.loans, eff);
    const overpaid = loanSummaries.find((l) => l.loan.loanId === fx.loans[0]!.loanId);
    expect(overpaid?.hasReconciliationFlag).toBe(true);
    expect(overpaid?.outstandingPrincipalPaise ?? 0).toBeLessThan(0);
  });
});
