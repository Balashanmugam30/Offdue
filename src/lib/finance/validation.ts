import { z } from "zod";
import {
  MAX_BASIS_POINTS,
  MAX_PAISE,
  MIN_SIGNED_PAISE,
  isValidDateString,
} from "./primitives";
import type { LoanPaymentAllocation, PostingEntry, BaseFinancialEventType } from "./types";

export const safeNonNegIntSchema = z
  .number()
  .int()
  .min(0)
  .max(MAX_PAISE);

export const safePosIntSchema = z
  .number()
  .int()
  .min(1)
  .max(MAX_PAISE);

export const safeSignedIntSchema = z
  .number()
  .int()
  .min(MIN_SIGNED_PAISE)
  .max(MAX_PAISE);

export const dateStrSchema = z
  .string()
  .refine((v) => isValidDateString(v), "Date must be a valid YYYY-MM-DD date.");

export const optionalDateStrSchema = z
  .string()
  .refine(
    (v) => v === "" || isValidDateString(v),
    "Date must be empty or a valid YYYY-MM-DD date."
  );

export const accountInputSchema = z.object({
  name: z.string().trim().min(1, "Account name is required.").max(80),
  type: z.enum(["cash", "bank", "upi", "savings", "other"]),
  responsibleMemberId: z.string().trim().max(80).default(""),
  openingBalancePaise: safeNonNegIntSchema.default(0),
  notes: z.string().trim().max(300).default(""),
});

export const householdMemberInputSchema = z.object({
  displayName: z.string().trim().min(1, "Name is required.").max(80),
  relation: z.string().trim().min(1, "Relation is required.").max(40),
  expectedMonthlyContributionPaise: safeNonNegIntSchema.default(0),
  contributionKnown: z.boolean().default(false),
  notes: z.string().trim().max(300).default(""),
});

export const goldDetailsSchema = z.object({
  itemName: z.string().trim().min(1, "Pledged item name is required.").max(100),
  jewelleryType: z.enum(["chain", "ring", "earrings", "bracelet", "other"]),
  weightMilligrams: z.number().int().min(1).max(10_000_000),
  weightUnit: z.enum(["g", "sovereign"]),
  purity: z.string().trim().max(20).default(""),
  pledgeDate: optionalDateStrSchema.default(""),
  interestSchedule: z.string().trim().max(120).default(""),
  estimatedInterestReservePaise: safeNonNegIntSchema.nullable().default(null),
  verifiedRedemptionQuotePaise: safeNonNegIntSchema.nullable().default(null),
  redemptionQuoteDate: optionalDateStrSchema.default(""),
  redemptionStatus: z.enum(["pledged", "quote-received", "redeemed", "unknown"]).default("pledged"),
});

export const loanInputSchema = z
  .object({
    name: z.string().trim().min(1, "Loan name is required.").max(100),
    lender: z.string().trim().min(1, "Lender is required.").max(100),
    loanType: z.enum(["personal", "home", "gold", "vehicle", "consumer", "informal", "other"]),
    responsibleMemberId: z.string().trim().max(80).default(""),
    originalPrincipalPaise: safeNonNegIntSchema.nullable().default(null),
    verifiedOpeningPrincipalPaise: safeNonNegIntSchema.nullable().default(null),
    interestRateBps: z.number().int().min(0).max(MAX_BASIS_POINTS).nullable().default(null),
    interestMethod: z.enum(["reducing", "flat", "bullet", "simple", "unknown"]).default("unknown"),
    emiAmountPaise: safeNonNegIntSchema.nullable().default(null),
    paymentFrequency: z.enum(["monthly", "quarterly", "bullet", "irregular", "unknown"]).default("unknown"),
    startDate: optionalDateStrSchema.default(""),
    dueDay: z.number().int().min(1).max(31).nullable().default(null),
    nextDueDate: optionalDateStrSchema.default(""),
    maturityDate: optionalDateStrSchema.default(""),
    remainingInstallments: z.number().int().min(0).max(600).nullable().default(null),
    status: z.enum(["active", "closed", "overdue", "reconciliation-required"]).default("active"),
    verificationStatus: z.enum(["verified", "provisional", "unknown"]).default("unknown"),
    closureDate: optionalDateStrSchema.default(""),
    closureNote: z.string().trim().max(300).default(""),
    notes: z.string().trim().max(500).default(""),
    goldDetails: goldDetailsSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.goldDetails && data.loanType !== "gold") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["goldDetails"],
        message: "Gold details can only be attached to gold loans.",
      });
    }
    if (data.status === "closed" && !data.closureDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["closureDate"],
        message: "A closure date is required to mark a loan closed.",
      });
    }
  });

export const goalMilestoneSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1, "Milestone label is required.").max(80),
  amountPaise: safePosIntSchema,
  dueDate: optionalDateStrSchema.default(""),
  paidEventId: z.string().trim().max(100).default(""),
});

export const goalInputSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required.").max(100),
  goalType: z.enum(["savings", "education", "emergency-optional", "gold-redemption", "other"]),
  targetAmountPaise: safePosIntSchema.nullable().default(null),
  targetDate: optionalDateStrSchema.default(""),
  responsibleMemberId: z.string().trim().max(80).default(""),
  linkedAccountId: z.string().trim().max(80).default(""),
  status: z.enum(["active", "completed", "paused", "archived"]).default("active"),
  milestones: z.array(goalMilestoneSchema).max(12).default([]),
  notes: z.string().trim().max(500).default(""),
});

export const obligationInputSchema = z.object({
  name: z.string().trim().min(1, "Obligation name is required.").max(100),
  category: z.string().trim().min(1, "Category is required.").max(60),
  direction: z.enum(["expense", "expected-income"]).default("expense"),
  plannedAmountPaise: safeNonNegIntSchema,
  frequency: z.enum(["monthly", "quarterly", "yearly", "one-time"]).default("monthly"),
  dueDay: z.number().int().min(1).max(31).nullable().default(null),
  nextDueDate: optionalDateStrSchema.default(""),
  responsibleMemberId: z.string().trim().max(80).default(""),
  linkedLoanId: z.string().trim().max(80).default(""),
  linkedGoalId: z.string().trim().max(80).default(""),
  active: z.boolean().default(true),
  notes: z.string().trim().max(300).default(""),
});

export const scenarioInputSchema = z.object({
  name: z.string().trim().min(1, "Scenario name is required.").max(80),
  kind: z.enum(["base", "alt-income", "extra-repayment", "savings", "custom"]).default("custom"),
  horizonMonths: z.number().int().min(1).max(60),
  expectedMonthlyIncomePaise: safeNonNegIntSchema,
  variableIncomeDeltaPaise: safeSignedIntSchema.default(0),
  monthlyExpenseOverridePaise: safeNonNegIntSchema.nullable().default(null),
  extraLoanRepaymentPaise: safeNonNegIntSchema.default(0),
  goldInterestReserveMonthlyPaise: safeNonNegIntSchema.default(0),
  monthlyGoalContributionPaise: safeNonNegIntSchema.default(0),
  notes: z.string().trim().max(300).default(""),
});

export const allocationSchema = z.object({
  principalPaise: safeNonNegIntSchema,
  interestPaise: safeNonNegIntSchema,
  feePaise: safeNonNegIntSchema,
  otherPaise: safeNonNegIntSchema,
  unallocatedPaise: safeNonNegIntSchema,
  status: z.enum(["allocated", "unallocated", "reconciliation-required"]),
});

export const postingSchema = z.object({
  side: z.enum(["debit", "credit"]),
  ledgerAccount: z.string().trim().min(1).max(100),
  amountPaise: safeNonNegIntSchema,
});

export function validateLoanAllocation(
  amountPaise: number,
  allocation: LoanPaymentAllocation,
  currentOutstandingPrincipalPaise: number | null = null
): { ok: true } | { ok: false; error: string } {
  const parsed = allocationSchema.safeParse(allocation);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid allocation." };
  }
  const total =
    BigInt(allocation.principalPaise) +
    BigInt(allocation.interestPaise) +
    BigInt(allocation.feePaise) +
    BigInt(allocation.otherPaise) +
    BigInt(allocation.unallocatedPaise);
  if (total !== BigInt(amountPaise)) {
    return {
      ok: false,
      error: "Allocation components (principal, interest, fees, other, unallocated) must equal the total payment amount.",
    };
  }
  if (
    currentOutstandingPrincipalPaise !== null &&
    allocation.principalPaise > currentOutstandingPrincipalPaise
  ) {
    return {
      ok: false,
      error: "Allocated principal exceeds verified outstanding principal. Adjust principal or record the difference as unallocated/reconciliation required.",
    };
  }
  return { ok: true };
}

/**
 * Generates balanced double-entry postings for deterministic replay and audit trails.
 * Firestore rules bound postings to max 4 items; keep each entry compact and balanced.
 */
export function buildBalancedPostings(input: {
  type: BaseFinancialEventType;
  amountPaise: number;
  accountId?: string;
  toAccountId?: string;
  loanId?: string;
  goalId?: string;
  category?: string;
  allocation?: LoanPaymentAllocation;
}): PostingEntry[] {
  const amt = input.amountPaise;
  if (amt === 0) return [];
  const acc = input.accountId ? `account:${input.accountId}` : "account:unassigned";
  switch (input.type) {
    case "opening-balance":
      return [
        { side: "debit", ledgerAccount: acc, amountPaise: amt },
        { side: "credit", ledgerAccount: "equity:opening-balance", amountPaise: amt },
      ];
    case "income":
      return [
        { side: "debit", ledgerAccount: acc, amountPaise: amt },
        { side: "credit", ledgerAccount: `income:${input.category ?? "other"}`, amountPaise: amt },
      ];
    case "expense":
      return [
        { side: "debit", ledgerAccount: `expense:${input.category ?? "other"}`, amountPaise: amt },
        { side: "credit", ledgerAccount: acc, amountPaise: amt },
      ];
    case "transfer":
      return [
        {
          side: "debit",
          ledgerAccount: `account:${input.toAccountId ?? "unassigned"}`,
          amountPaise: amt,
        },
        { side: "credit", ledgerAccount: acc, amountPaise: amt },
      ];
    case "loan-disbursement":
      return [
        { side: "debit", ledgerAccount: acc, amountPaise: amt },
        { side: "credit", ledgerAccount: `liability:${input.loanId ?? "unknown"}`, amountPaise: amt },
      ];
    case "loan-payment": {
      const a = input.allocation;
      if (!a) {
        return [
          { side: "debit", ledgerAccount: `unallocated:loan:${input.loanId ?? "unknown"}`, amountPaise: amt },
          { side: "credit", ledgerAccount: acc, amountPaise: amt },
        ];
      }
      const debits: PostingEntry[] = [];
      if (a.principalPaise > 0) {
        debits.push({
          side: "debit",
          ledgerAccount: `liability:${input.loanId ?? "unknown"}`,
          amountPaise: a.principalPaise,
        });
      }
      const expenseParts = a.interestPaise + a.feePaise + a.otherPaise;
      if (expenseParts > 0) {
        debits.push({
          side: "debit",
          ledgerAccount: `expense:loan-charges`,
          amountPaise: expenseParts,
        });
      }
      if (a.unallocatedPaise > 0) {
        debits.push({
          side: "debit",
          ledgerAccount: `unallocated:loan:${input.loanId ?? "unknown"}`,
          amountPaise: a.unallocatedPaise,
        });
      }
      // Keep postings within 4 entries (Firestore rules cap at 4).
      if (debits.length <= 3) {
        return [...debits, { side: "credit", ledgerAccount: acc, amountPaise: amt }];
      }
      return [
        { side: "debit", ledgerAccount: `loan-payment:${input.loanId ?? "unknown"}`, amountPaise: amt },
        { side: "credit", ledgerAccount: acc, amountPaise: amt },
      ];
    }
    case "goal-allocation":
      return [
        { side: "debit", ledgerAccount: `earmark:${input.goalId ?? "unknown"}`, amountPaise: amt },
        { side: "credit", ledgerAccount: `earmark-pool:available`, amountPaise: amt },
      ];
    case "goal-withdrawal":
      return [
        { side: "debit", ledgerAccount: `earmark-pool:available`, amountPaise: amt },
        { side: "credit", ledgerAccount: `earmark:${input.goalId ?? "unknown"}`, amountPaise: amt },
      ];
  }
}

export function postingsAreBalanced(postings: PostingEntry[]): boolean {
  let debit = 0n;
  let credit = 0n;
  for (const p of postings) {
    if (!Number.isSafeInteger(p.amountPaise) || p.amountPaise < 0) return false;
    if (p.side === "debit") debit += BigInt(p.amountPaise);
    else if (p.side === "credit") credit += BigInt(p.amountPaise);
    else return false;
  }
  return debit === credit;
}

export const ledgerEventInputSchema = z
  .object({
    type: z.enum([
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
    ]),
    amountPaise: safeNonNegIntSchema,
    occurredDate: dateStrSchema,
    accountId: z.string().trim().max(80).optional(),
    toAccountId: z.string().trim().max(80).optional(),
    loanId: z.string().trim().max(80).optional(),
    goalId: z.string().trim().max(80).optional(),
    obligationId: z.string().trim().max(80).optional(),
    householdMemberId: z.string().trim().max(80).optional(),
    category: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    referenceEventId: z.string().trim().max(100).optional(),
    replacementType: z
      .enum([
        "opening-balance",
        "income",
        "expense",
        "transfer",
        "loan-disbursement",
        "loan-payment",
        "goal-allocation",
        "goal-withdrawal",
      ])
      .optional(),
    paymentMode: z
      .enum([
        "regular-emi",
        "extra-principal",
        "interest-only",
        "partial",
        "late-fee",
        "settlement",
        "closure",
        "other",
      ])
      .optional(),
    allocation: allocationSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const effType = data.type === "correction" ? data.replacementType : data.type;
    if (data.type !== "opening-balance" && data.type !== "reversal" && data.amountPaise <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountPaise"],
        message: "Amount must be greater than zero.",
      });
    }
    if (data.type === "correction" && !data.replacementType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["replacementType"],
        message: "Correction requires a replacement event type.",
      });
    }
    if ((data.type === "correction" || data.type === "reversal") && !data.referenceEventId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["referenceEventId"],
        message: "Correction or reversal must reference an original event.",
      });
    }
    if (effType === "transfer") {
      if (!data.accountId || !data.toAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toAccountId"],
          message: "Select both source and destination accounts.",
        });
      } else if (data.accountId === data.toAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toAccountId"],
          message: "Source and destination accounts must be different.",
        });
      }
    }
    if (
      (effType === "income" ||
        effType === "expense" ||
        effType === "opening-balance" ||
        effType === "loan-disbursement" ||
        effType === "loan-payment") &&
      !data.accountId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["accountId"],
        message: "Select an account for this entry.",
      });
    }
    if ((effType === "loan-payment" || effType === "loan-disbursement") && !data.loanId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["loanId"],
        message: "Select a loan for this entry.",
      });
    }
    if ((effType === "goal-allocation" || effType === "goal-withdrawal") && !data.goalId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["goalId"],
        message: "Select a goal for this entry.",
      });
    }
    if (effType === "loan-payment" && data.allocation) {
      const check = validateLoanAllocation(data.amountPaise, data.allocation, null);
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["allocation"],
          message: check.error,
        });
      }
    }
  });
