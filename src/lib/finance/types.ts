import type { SyncState } from "./primitives";

export const SCHEMA_VERSION = 1 as const;

export type MemberRole = "admin" | "member";

export type WorkspaceDoc = {
  schemaVersion: 1;
  name: string;
  currency: "INR";
  timezone: "Asia/Kolkata";
  createdBy: string;
  createdAt: string;
};

export type MemberDoc = {
  uid: string;
  displayName: string;
  role: MemberRole;
  active: boolean;
  householdMemberId?: string;
  updatedAt: string;
};

export type HouseholdMemberDoc = {
  schemaVersion: 1;
  memberId: string;
  workspaceId: string;
  displayName: string;
  relation: string;
  expectedMonthlyContributionPaise: number;
  contributionKnown: boolean;
  active: boolean;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type AccountType = "cash" | "bank" | "upi" | "savings" | "other";

export type AccountDoc = {
  schemaVersion: 1;
  accountId: string;
  workspaceId: string;
  name: string;
  type: AccountType;
  currency: "INR";
  responsibleMemberId: string;
  active: boolean;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type LoanType =
  | "personal"
  | "home"
  | "gold"
  | "vehicle"
  | "consumer"
  | "informal"
  | "other";

export type InterestMethod = "reducing" | "flat" | "bullet" | "simple" | "unknown";
export type PaymentFrequency = "monthly" | "quarterly" | "bullet" | "irregular" | "unknown";
export type LoanStatus = "active" | "closed" | "overdue" | "reconciliation-required";
export type VerificationStatus = "verified" | "provisional" | "unknown";

export type JewelleryType = "chain" | "ring" | "earrings" | "bracelet" | "other";
export type WeightUnit = "g" | "sovereign";
export type RedemptionStatus = "pledged" | "quote-received" | "redeemed" | "unknown";

export type GoldDetails = {
  itemName: string;
  jewelleryType: JewelleryType;
  weightMilligrams: number;
  weightUnit: WeightUnit;
  purity: string;
  pledgeDate: string;
  interestSchedule: string;
  estimatedInterestReservePaise: number | null;
  verifiedRedemptionQuotePaise: number | null;
  redemptionQuoteDate: string;
  redemptionStatus: RedemptionStatus;
};

export type LoanDoc = {
  schemaVersion: 1;
  loanId: string;
  workspaceId: string;
  name: string;
  lender: string;
  loanType: LoanType;
  responsibleMemberId: string;
  originalPrincipalPaise: number | null;
  verifiedOpeningPrincipalPaise: number | null;
  interestRateBps: number | null;
  interestMethod: InterestMethod;
  emiAmountPaise: number | null;
  paymentFrequency: PaymentFrequency;
  startDate: string;
  dueDay: number | null;
  nextDueDate: string;
  maturityDate: string;
  remainingInstallments: number | null;
  status: LoanStatus;
  verificationStatus: VerificationStatus;
  closureDate: string;
  closureNote: string;
  notes: string;
  goldDetails?: GoldDetails;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type GoalType =
  | "savings"
  | "education"
  | "emergency-optional"
  | "gold-redemption"
  | "other";

export type GoalStatus = "active" | "completed" | "paused" | "archived";

export type GoalMilestone = {
  id: string;
  label: string;
  amountPaise: number;
  dueDate: string;
  paidEventId: string;
};

export type GoalDoc = {
  schemaVersion: 1;
  goalId: string;
  workspaceId: string;
  name: string;
  goalType: GoalType;
  targetAmountPaise: number | null;
  targetDate: string;
  responsibleMemberId: string;
  linkedAccountId: string;
  status: GoalStatus;
  milestones: GoalMilestone[];
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type ObligationDirection = "expense" | "expected-income";
export type ObligationFrequency = "monthly" | "quarterly" | "yearly" | "one-time";

export type ObligationDoc = {
  schemaVersion: 1;
  obligationId: string;
  workspaceId: string;
  name: string;
  category: string;
  direction: ObligationDirection;
  plannedAmountPaise: number;
  frequency: ObligationFrequency;
  dueDay: number | null;
  nextDueDate: string;
  responsibleMemberId: string;
  linkedLoanId: string;
  linkedGoalId: string;
  active: boolean;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type ScenarioKind =
  | "base"
  | "alt-income"
  | "extra-repayment"
  | "savings"
  | "custom";

export type ScenarioDoc = {
  schemaVersion: 1;
  scenarioId: string;
  workspaceId: string;
  name: string;
  kind: ScenarioKind;
  horizonMonths: number;
  expectedMonthlyIncomePaise: number;
  variableIncomeDeltaPaise: number;
  monthlyExpenseOverridePaise: number | null;
  extraLoanRepaymentPaise: number;
  goldInterestReserveMonthlyPaise: number;
  monthlyGoalContributionPaise: number;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type CanonicalEventType =
  | "opening-balance"
  | "income"
  | "expense"
  | "transfer"
  | "loan-disbursement"
  | "loan-payment"
  | "goal-allocation"
  | "goal-withdrawal"
  | "correction"
  | "reversal";

export type BaseFinancialEventType = Exclude<CanonicalEventType, "correction" | "reversal">;

export type LoanPaymentMode =
  | "regular-emi"
  | "extra-principal"
  | "interest-only"
  | "partial"
  | "late-fee"
  | "settlement"
  | "closure"
  | "other";

export type AllocationStatus = "allocated" | "unallocated" | "reconciliation-required";

export type LoanPaymentAllocation = {
  principalPaise: number;
  interestPaise: number;
  feePaise: number;
  otherPaise: number;
  unallocatedPaise: number;
  status: AllocationStatus;
};

export type PostingEntry = {
  side: "debit" | "credit";
  ledgerAccount: string;
  amountPaise: number;
};

export type CanonicalLedgerEvent = {
  schemaVersion: 1;
  eventId: string;
  workspaceId: string;
  type: CanonicalEventType;
  amountPaise: number;
  actorUid: string;
  occurredAt: string; // ISO instant
  occurredDate: string; // YYYY-MM-DD in Asia/Kolkata
  acceptedAt: string | null; // ISO server timestamp, null while pending
  syncState: SyncState;
  fromCache?: boolean;
  hasPendingWrites?: boolean;
  rejectionReason?: string;
  accountId?: string;
  toAccountId?: string;
  loanId?: string;
  goalId?: string;
  obligationId?: string;
  householdMemberId?: string;
  category?: string;
  notes?: string;
  referenceEventId?: string;
  replacementType?: BaseFinancialEventType;
  paymentMode?: LoanPaymentMode;
  allocation?: LoanPaymentAllocation;
  postings?: PostingEntry[];
  clientCreatedAtMs?: number;
};

export type PendingOrRejectedEvent = {
  eventId: string;
  event: CanonicalLedgerEvent;
  reason: string;
  occurredAtMs: number;
  attempts: number;
};

export type WorkspaceSnapshot = {
  workspace: WorkspaceDoc | null;
  members: MemberDoc[];
  householdMembers: HouseholdMemberDoc[];
  accounts: AccountDoc[];
  loans: LoanDoc[];
  goals: GoalDoc[];
  obligations: ObligationDoc[];
  scenarios: ScenarioDoc[];
  ledgerEvents: CanonicalLedgerEvent[];
  rejectedEvents: PendingOrRejectedEvent[];
};

export type EffectiveLedgerEvent = CanonicalLedgerEvent & {
  effectiveType: BaseFinancialEventType;
  isSuperseded: boolean;
  supersededByEventId?: string;
  isReversed: boolean;
  reversedByEventId?: string;
  isCorrection: boolean;
  correctionChain: string[];
  flags: string[];
};

export type AccountSummary = {
  account: AccountDoc;
  balancePaise: number;
  confirmedBalancePaise: number;
  pendingDeltaPaise: number;
  inflowPaise: number;
  outflowPaise: number;
  eventCount: number;
  negativeBalanceWarning: boolean;
};

export type LoanSummary = {
  loan: LoanDoc;
  outstandingPrincipalPaise: number | null;
  principalPaidPaise: number;
  interestPaidPaise: number;
  feesPaidPaise: number;
  otherPaidPaise: number;
  unallocatedPaidPaise: number;
  totalCashPaidPaise: number;
  disbursedPaise: number;
  repaymentPercent: number | null;
  hasUnallocatedPayments: boolean;
  hasReconciliationFlag: boolean;
  paymentEvents: EffectiveLedgerEvent[];
};

export type GoalSummary = {
  goal: GoalDoc;
  allocatedPaise: number;
  withdrawnPaise: number;
  netEarmarkedPaise: number;
  remainingPaise: number | null;
  progressPercent: number | null;
  requiredMonthlyPaise: number | null;
  relatedEvents: EffectiveLedgerEvent[];
};

export type MemberContributionSummary = {
  member: HouseholdMemberDoc;
  actualContributionPaise: number;
  actualIncomePaise: number;
  actualExpensePaidPaise: number;
  remainingPlannedContributionPaise: number | null;
  assignedObligations: ObligationDoc[];
  recordedEventsCount: number;
};

export type CalendarItem = {
  id: string;
  date: string; // YYYY-MM-DD or "" for unknown
  title: string;
  amountPaise: number | null;
  kind: "obligation" | "loan-due" | "goal-milestone" | "goal-target";
  status: "paid" | "pending" | "overdue" | "unknown-date";
  category: string;
  linkedId: string;
  linkedAccountId?: string;
  linkedLoanId?: string;
  linkedGoalId?: string;
  linkedObligationId?: string;
  paidEventId?: string;
};

export const INCOME_CATEGORIES = [
  "Salary",
  "Pension",
  "Business income",
  "Family contribution",
  "Interest income",
  "Refund",
  "Other income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Groceries",
  "Food",
  "Electricity",
  "Gas",
  "Transport",
  "Mobile and internet",
  "Household expenses",
  "Education",
  "Medical expenses",
  "Gold interest",
  "Loan fee",
  "Other expense",
] as const;

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Cash",
  bank: "Bank account",
  upi: "UPI-linked",
  savings: "Savings account",
  other: "Other",
};

export const LOAN_TYPE_LABELS: Record<LoanType, string> = {
  personal: "Personal loan",
  home: "Home loan",
  gold: "Gold loan",
  vehicle: "Vehicle loan",
  consumer: "Consumer finance",
  informal: "Informal loan",
  other: "Other loan",
};

export const JEWELLERY_TYPE_LABELS: Record<JewelleryType, string> = {
  chain: "Chain",
  ring: "Ring",
  earrings: "Earrings",
  bracelet: "Bracelet",
  other: "Other jewellery",
};

export const PAYMENT_MODE_LABELS: Record<LoanPaymentMode, string> = {
  "regular-emi": "Regular EMI",
  "extra-principal": "Extra principal",
  "interest-only": "Interest only",
  partial: "Partial payment",
  "late-fee": "Late fee",
  settlement: "Settlement",
  closure: "Closure",
  other: "Other",
};
