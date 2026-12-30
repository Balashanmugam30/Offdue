"use client";

import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
  type FirestoreError,
  type Unsubscribe,
} from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { newEventId, toKolkataDateString } from "@/lib/finance/primitives";
import {
  SCHEMA_VERSION,
  type AccountDoc,
  type AccountType,
  type CanonicalLedgerEvent,
  type GoalDoc,
  type GoalMilestone,
  type HouseholdMemberDoc,
  type LoanDoc,
  type MemberDoc,
  type ObligationDoc,
  type ScenarioDoc,
  type WorkspaceDoc,
} from "@/lib/finance/types";
import {
  buildBalancedPostings,
  ledgerEventInputSchema,
  validateLoanAllocation,
} from "@/lib/finance/validation";

export type MembershipCheckResult =
  | { status: "authorized"; member: MemberDoc; fromCache: boolean }
  | { status: "unauthorized"; reason: string }
  | { status: "revoked"; reason: string }
  | { status: "error"; reason: string };

export type CollectionMeta = {
  fromCache: boolean;
  hasPendingWrites: boolean;
  lastSyncedAt: string | null;
  error: string | null;
};

function tsToIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  if (typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

function dateStrToTimestamp(dateStr: string): Timestamp {
  // Store midday IST so timezone shifts never move the calendar date.
  return Timestamp.fromDate(new Date(`${dateStr}T12:00:00+05:30`));
}

function mapWorkspaceDoc(data: DocumentData): WorkspaceDoc {
  return {
    schemaVersion: 1,
    name: String(data.name ?? "Shared household"),
    currency: "INR",
    timezone: "Asia/Kolkata",
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
  };
}

function mapMemberDoc(id: string, data: DocumentData): MemberDoc {
  return {
    uid: String(data.uid ?? id),
    displayName: String(data.displayName ?? "Family member"),
    role: data.role === "admin" ? "admin" : "member",
    active: Boolean(data.active),
    householdMemberId: data.householdMemberId ? String(data.householdMemberId) : undefined,
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapHouseholdMemberDoc(id: string, data: DocumentData): HouseholdMemberDoc {
  return {
    schemaVersion: 1,
    memberId: String(data.memberId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    displayName: String(data.displayName ?? ""),
    relation: String(data.relation ?? "Other"),
    expectedMonthlyContributionPaise: Number(data.expectedMonthlyContributionPaise ?? 0),
    contributionKnown: Boolean(data.contributionKnown),
    active: Boolean(data.active),
    notes: String(data.notes ?? ""),
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapAccountDoc(id: string, data: DocumentData): AccountDoc {
  return {
    schemaVersion: 1,
    accountId: String(data.accountId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    name: String(data.name ?? ""),
    type: (data.type as AccountType) ?? "other",
    currency: "INR",
    responsibleMemberId: String(data.responsibleMemberId ?? ""),
    active: Boolean(data.active),
    notes: String(data.notes ?? ""),
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapLoanDoc(id: string, data: DocumentData): LoanDoc {
  return {
    schemaVersion: 1,
    loanId: String(data.loanId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    name: String(data.name ?? ""),
    lender: String(data.lender ?? ""),
    loanType: data.loanType,
    responsibleMemberId: String(data.responsibleMemberId ?? ""),
    originalPrincipalPaise:
      data.originalPrincipalPaise === null || data.originalPrincipalPaise === undefined
        ? null
        : Number(data.originalPrincipalPaise),
    verifiedOpeningPrincipalPaise:
      data.verifiedOpeningPrincipalPaise === null || data.verifiedOpeningPrincipalPaise === undefined
        ? null
        : Number(data.verifiedOpeningPrincipalPaise),
    interestRateBps:
      data.interestRateBps === null || data.interestRateBps === undefined
        ? null
        : Number(data.interestRateBps),
    interestMethod: data.interestMethod ?? "unknown",
    emiAmountPaise:
      data.emiAmountPaise === null || data.emiAmountPaise === undefined
        ? null
        : Number(data.emiAmountPaise),
    paymentFrequency: data.paymentFrequency ?? "unknown",
    startDate: String(data.startDate ?? ""),
    dueDay: data.dueDay === null || data.dueDay === undefined ? null : Number(data.dueDay),
    nextDueDate: String(data.nextDueDate ?? ""),
    maturityDate: String(data.maturityDate ?? ""),
    remainingInstallments:
      data.remainingInstallments === null || data.remainingInstallments === undefined
        ? null
        : Number(data.remainingInstallments),
    status: data.status ?? "active",
    verificationStatus: data.verificationStatus ?? "unknown",
    closureDate: String(data.closureDate ?? ""),
    closureNote: String(data.closureNote ?? ""),
    notes: String(data.notes ?? ""),
    goldDetails: data.goldDetails ? data.goldDetails : undefined,
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapGoalDoc(id: string, data: DocumentData): GoalDoc {
  return {
    schemaVersion: 1,
    goalId: String(data.goalId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    name: String(data.name ?? ""),
    goalType: data.goalType ?? "savings",
    targetAmountPaise:
      data.targetAmountPaise === null || data.targetAmountPaise === undefined
        ? null
        : Number(data.targetAmountPaise),
    targetDate: String(data.targetDate ?? ""),
    responsibleMemberId: String(data.responsibleMemberId ?? ""),
    linkedAccountId: String(data.linkedAccountId ?? ""),
    status: data.status ?? "active",
    milestones: Array.isArray(data.milestones) ? (data.milestones as GoalMilestone[]) : [],
    notes: String(data.notes ?? ""),
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapObligationDoc(id: string, data: DocumentData): ObligationDoc {
  return {
    schemaVersion: 1,
    obligationId: String(data.obligationId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    name: String(data.name ?? ""),
    category: String(data.category ?? "Other expense"),
    direction: data.direction === "expected-income" ? "expected-income" : "expense",
    plannedAmountPaise: Number(data.plannedAmountPaise ?? 0),
    frequency: data.frequency ?? "monthly",
    dueDay: data.dueDay === null || data.dueDay === undefined ? null : Number(data.dueDay),
    nextDueDate: String(data.nextDueDate ?? ""),
    responsibleMemberId: String(data.responsibleMemberId ?? ""),
    linkedLoanId: String(data.linkedLoanId ?? ""),
    linkedGoalId: String(data.linkedGoalId ?? ""),
    active: Boolean(data.active),
    notes: String(data.notes ?? ""),
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapScenarioDoc(id: string, data: DocumentData): ScenarioDoc {
  return {
    schemaVersion: 1,
    scenarioId: String(data.scenarioId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    name: String(data.name ?? ""),
    kind: data.kind ?? "custom",
    horizonMonths: Number(data.horizonMonths ?? 12),
    expectedMonthlyIncomePaise: Number(data.expectedMonthlyIncomePaise ?? 0),
    variableIncomeDeltaPaise: Number(data.variableIncomeDeltaPaise ?? 0),
    monthlyExpenseOverridePaise:
      data.monthlyExpenseOverridePaise === null || data.monthlyExpenseOverridePaise === undefined
        ? null
        : Number(data.monthlyExpenseOverridePaise),
    extraLoanRepaymentPaise: Number(data.extraLoanRepaymentPaise ?? 0),
    goldInterestReserveMonthlyPaise: Number(data.goldInterestReserveMonthlyPaise ?? 0),
    monthlyGoalContributionPaise: Number(data.monthlyGoalContributionPaise ?? 0),
    notes: String(data.notes ?? ""),
    createdBy: String(data.createdBy ?? ""),
    createdAt: tsToIso(data.createdAt) ?? "",
    updatedAt: tsToIso(data.updatedAt) ?? "",
  };
}

function mapLedgerEventDoc(
  id: string,
  data: DocumentData,
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
): CanonicalLedgerEvent {
  const acceptedAt = tsToIso(data.acceptedAt);
  const occurredAt = tsToIso(data.occurredAt) ?? new Date().toISOString();
  const isConfirmed = !metadata.hasPendingWrites && acceptedAt !== null;
  const syncState =
    data.allocation && data.allocation.status === "reconciliation-required"
      ? "reconciliation-required"
      : isConfirmed
        ? "confirmed"
        : "pending";

  return {
    schemaVersion: 1,
    eventId: String(data.eventId ?? id),
    workspaceId: String(data.workspaceId ?? ""),
    type: data.type,
    amountPaise: Number(data.amountPaise ?? 0),
    actorUid: String(data.actorUid ?? ""),
    occurredAt,
    occurredDate: String(data.occurredDate ?? toKolkataDateString(new Date(occurredAt))),
    acceptedAt,
    syncState,
    fromCache: metadata.fromCache,
    hasPendingWrites: metadata.hasPendingWrites,
    accountId: data.accountId ? String(data.accountId) : undefined,
    toAccountId: data.toAccountId ? String(data.toAccountId) : undefined,
    loanId: data.loanId ? String(data.loanId) : undefined,
    goalId: data.goalId ? String(data.goalId) : undefined,
    obligationId: data.obligationId ? String(data.obligationId) : undefined,
    householdMemberId: data.householdMemberId ? String(data.householdMemberId) : undefined,
    category: data.category ? String(data.category) : undefined,
    notes: data.notes !== undefined ? String(data.notes) : undefined,
    referenceEventId: data.referenceEventId ? String(data.referenceEventId) : undefined,
    replacementType: data.replacementType ?? undefined,
    paymentMode: data.paymentMode ?? undefined,
    allocation: data.allocation ?? undefined,
    postings: Array.isArray(data.postings) ? data.postings : undefined,
    clientCreatedAtMs:
      data.clientCreatedAtMs !== undefined ? Number(data.clientCreatedAtMs) : undefined,
  };
}

/**
 * Verifies workspace membership server-first (falls back to cache ONLY when network unavailable,
 * never treating cached membership as proof of continued online authorization).
 */
export async function checkWorkspaceMembership(
  db: Firestore,
  workspaceId: string,
  uid: string
): Promise<MembershipCheckResult> {
  const ref = doc(db, "workspaces", workspaceId, "members", uid);
  try {
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) {
      return {
        status: "unauthorized",
        reason: "This Google account is not enrolled in the private family workspace.",
      };
    }
    const member = mapMemberDoc(snap.id, snap.data());
    if (!member.active) {
      return {
        status: "revoked",
        reason: "Access for this account is inactive or has been revoked.",
      };
    }
    return { status: "authorized", member, fromCache: false };
  } catch (err) {
    if (err instanceof FirebaseError && err.code === "permission-denied") {
      return {
        status: "unauthorized",
        reason: "Access denied by Firestore Security Rules. Active membership is required.",
      };
    }
    if (err instanceof FirebaseError && err.code === "unavailable") {
      // Offline check: inspect trusted-device cache but label clearly.
      try {
        const cached = await getDoc(ref);
        if (cached.exists()) {
          const member = mapMemberDoc(cached.id, cached.data());
          if (member.active) {
            return { status: "authorized", member, fromCache: true };
          }
          return {
            status: "revoked",
            reason: "Cached membership record is inactive.",
          };
        }
      } catch {
        // Fall through to error.
      }
      return {
        status: "error",
        reason: "Cannot reach Firestore to verify membership while offline.",
      };
    }
    return {
      status: "error",
      reason:
        err instanceof Error
          ? `Membership verification failed: ${err.message}`
          : "Membership verification failed.",
    };
  }
}

export type WorkspaceSubscriptionHandlers = {
  onWorkspace: (doc: WorkspaceDoc | null, meta: CollectionMeta) => void;
  onMembers: (docs: MemberDoc[], meta: CollectionMeta) => void;
  onHouseholdMembers: (docs: HouseholdMemberDoc[], meta: CollectionMeta) => void;
  onAccounts: (docs: AccountDoc[], meta: CollectionMeta) => void;
  onLoans: (docs: LoanDoc[], meta: CollectionMeta) => void;
  onGoals: (docs: GoalDoc[], meta: CollectionMeta) => void;
  onObligations: (docs: ObligationDoc[], meta: CollectionMeta) => void;
  onScenarios: (docs: ScenarioDoc[], meta: CollectionMeta) => void;
  onLedgerEvents: (docs: CanonicalLedgerEvent[], meta: CollectionMeta) => void;
  onPermissionRevoked: (message: string) => void;
};

const activeSubscriptions = new Map<string, number>();

export function getActiveListenerCount(workspaceId?: string): number {
  if (workspaceId) return activeSubscriptions.get(workspaceId) ?? 0;
  let total = 0;
  for (const v of activeSubscriptions.values()) total += v;
  return total;
}

/**
 * Subscribes to all permitted workspace collections with includeMetadataChanges: true.
 * Returns a single cleanup function that unsubscribes every listener cleanly.
 * Prevents duplicate subscriptions when React mounts/re-renders under StrictMode.
 */
export function subscribeToWorkspace(
  db: Firestore,
  workspaceId: string,
  uid: string,
  isAdmin: boolean,
  handlers: WorkspaceSubscriptionHandlers
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];
  let stopped = false;

  const trackError = (cb: (err: string) => void) => (err: FirestoreError) => {
    if (stopped) return;
    if (err.code === "permission-denied") {
      handlers.onPermissionRevoked(
        "Workspace access was revoked or denied by Firestore Security Rules."
      );
      return;
    }
    cb(`${err.code}: ${err.message}`);
  };

  const makeMeta = (
    fromCache: boolean,
    hasPendingWrites: boolean,
    error: string | null = null
  ): CollectionMeta => ({
    fromCache,
    hasPendingWrites,
    lastSyncedAt: !fromCache && !hasPendingWrites ? new Date().toISOString() : null,
    error,
  });

  unsubs.push(
    onSnapshot(
      doc(db, "workspaces", workspaceId),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onWorkspace(
          snap.exists() ? mapWorkspaceDoc(snap.data()) : null,
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onWorkspace(null, makeMeta(true, false, error)))
    )
  );

  // Admin can list all members; regular member subscribes only to their own doc (per rules!).
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, "workspaces", workspaceId, "members"),
        { includeMetadataChanges: true },
        (snap) => {
          if (stopped) return;
          handlers.onMembers(
            snap.docs.map((d) => mapMemberDoc(d.id, d.data())),
            makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
          );
        },
        trackError((error) => handlers.onMembers([], makeMeta(true, false, error)))
      )
    );
  } else {
    unsubs.push(
      onSnapshot(
        doc(db, "workspaces", workspaceId, "members", uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (stopped) return;
          if (!snap.exists() || !snap.data().active) {
            handlers.onPermissionRevoked("Your membership is no longer active.");
            return;
          }
          handlers.onMembers(
            [mapMemberDoc(snap.id, snap.data())],
            makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
          );
        },
        trackError((error) => handlers.onMembers([], makeMeta(true, false, error)))
      )
    );
  }

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "householdMembers"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onHouseholdMembers(
          snap.docs.map((d) => mapHouseholdMemberDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onHouseholdMembers([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "accounts"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onAccounts(
          snap.docs.map((d) => mapAccountDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onAccounts([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "loans"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onLoans(
          snap.docs.map((d) => mapLoanDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onLoans([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "goals"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onGoals(
          snap.docs.map((d) => mapGoalDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onGoals([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "obligations"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onObligations(
          snap.docs.map((d) => mapObligationDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onObligations([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "scenarios"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onScenarios(
          snap.docs.map((d) => mapScenarioDoc(d.id, d.data())),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onScenarios([], makeMeta(true, false, error)))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, "workspaces", workspaceId, "ledgerEvents"),
      { includeMetadataChanges: true },
      (snap) => {
        if (stopped) return;
        handlers.onLedgerEvents(
          snap.docs.map((d) =>
            mapLedgerEventDoc(d.id, d.data(), {
              fromCache: d.metadata.fromCache,
              hasPendingWrites: d.metadata.hasPendingWrites,
            })
          ),
          makeMeta(snap.metadata.fromCache, snap.metadata.hasPendingWrites)
        );
      },
      trackError((error) => handlers.onLedgerEvents([], makeMeta(true, false, error)))
    )
  );

  activeSubscriptions.set(workspaceId, (activeSubscriptions.get(workspaceId) ?? 0) + unsubs.length);

  return () => {
    if (stopped) return;
    stopped = true;
    for (const unsub of unsubs) unsub();
    const next = Math.max(0, (activeSubscriptions.get(workspaceId) ?? unsubs.length) - unsubs.length);
    if (next === 0) activeSubscriptions.delete(workspaceId);
    else activeSubscriptions.set(workspaceId, next);
  };
}

export type WriteResult<T = string> =
  | { ok: true; id: T; pending?: boolean; alreadyExisted?: boolean }
  | { ok: false; code: string; message: string; uncertain?: boolean };

function formatWriteError(err: unknown): { code: string; message: string; uncertain?: boolean } {
  if (err instanceof FirebaseError) {
    if (err.code === "permission-denied") {
      return {
        code: err.code,
        message: "Write rejected by Firestore Security Rules. Check permissions and field values.",
      };
    }
    if (err.code === "unavailable" || err.code === "deadline-exceeded") {
      return {
        code: err.code,
        message: "Network unavailable. Keep the same event ID before retrying to avoid duplicates.",
        uncertain: true,
      };
    }
    return { code: err.code, message: err.message };
  }
  return {
    code: "unknown",
    message: err instanceof Error ? err.message : "Could not save record.",
  };
}

/**
 * Removes keys whose value is undefined so Firestore rules never receive unexpected fields.
 */
function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/**
 * Creates an immutable ledger event using a caller-supplied stable eventId.
 * - On retry, checks if the existing document represents the SAME intended event.
 * - Never treats permission-denied as proof of an existing event.
 * - Never generates a replacement eventId after an uncertain failure.
 */
export async function createLedgerEventIdempotent(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  eventId: string,
  rawInput: {
    type: CanonicalLedgerEvent["type"];
    amountPaise: number;
    occurredDate: string;
    accountId?: string;
    toAccountId?: string;
    loanId?: string;
    goalId?: string;
    obligationId?: string;
    householdMemberId?: string;
    category?: string;
    notes?: string;
    referenceEventId?: string;
    replacementType?: CanonicalLedgerEvent["replacementType"];
    paymentMode?: CanonicalLedgerEvent["paymentMode"];
    allocation?: CanonicalLedgerEvent["allocation"];
  },
  options?: {
    currentOutstandingPrincipalPaise?: number | null;
    offlineQueueTimeoutMs?: number;
    onLateRejection?: (reason: string) => void;
  }
): Promise<WriteResult> {
  const parsed = ledgerEventInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      code: "validation-error",
      message: parsed.error.issues[0]?.message ?? "Invalid financial event.",
    };
  }
  const input = parsed.data;
  const effType = input.type === "correction" ? input.replacementType! : input.type;

  if (
    effType === "loan-payment" &&
    input.allocation &&
    options?.currentOutstandingPrincipalPaise !== undefined
  ) {
    const allocCheck = validateLoanAllocation(
      input.amountPaise,
      input.allocation,
      options.currentOutstandingPrincipalPaise
    );
    if (!allocCheck.ok) {
      return { ok: false, code: "invalid-allocation", message: allocCheck.error };
    }
  }

  const postings =
    effType === "reversal"
      ? []
      : buildBalancedPostings({
          type: effType,
          amountPaise: input.amountPaise,
          accountId: input.accountId,
          toAccountId: input.toAccountId,
          loanId: input.loanId,
          goalId: input.goalId,
          category: input.category,
          allocation: input.allocation,
        });

  const payload = stripUndefined({
    schemaVersion: SCHEMA_VERSION,
    eventId,
    workspaceId,
    type: input.type,
    amountPaise: input.amountPaise,
    actorUid,
    occurredAt: dateStrToTimestamp(input.occurredDate),
    occurredDate: input.occurredDate,
    acceptedAt: serverTimestamp(),
    accountId: input.accountId || undefined,
    toAccountId: input.toAccountId || undefined,
    loanId: input.loanId || undefined,
    goalId: input.goalId || undefined,
    obligationId: input.obligationId || undefined,
    householdMemberId: input.householdMemberId || undefined,
    category: input.category || undefined,
    notes: input.notes !== undefined ? input.notes : undefined,
    referenceEventId: input.referenceEventId || undefined,
    replacementType: input.replacementType || undefined,
    paymentMode: input.paymentMode || undefined,
    allocation: input.allocation || undefined,
    postings: postings.length > 0 ? postings : undefined,
    clientCreatedAtMs: Date.now(),
  });

  const ref = doc(db, "workspaces", workspaceId, "ledgerEvents", eventId);
  const queueTimeoutMs = options?.offlineQueueTimeoutMs ?? 2500;

  const writePromise = setDoc(ref, payload);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const handleWriteError = async (err: unknown): Promise<WriteResult> => {
    if (err instanceof FirebaseError && err.code === "permission-denied") {
      try {
        const existing = await getDocFromServer(ref);
        if (existing.exists()) {
          const ex = existing.data();
          const matches =
            ex.actorUid === actorUid &&
            ex.workspaceId === workspaceId &&
            ex.type === input.type &&
            ex.amountPaise === input.amountPaise &&
            ex.occurredDate === input.occurredDate &&
            (ex.accountId ?? undefined) === (input.accountId || undefined) &&
            (ex.toAccountId ?? undefined) === (input.toAccountId || undefined) &&
            (ex.loanId ?? undefined) === (input.loanId || undefined) &&
            (ex.goalId ?? undefined) === (input.goalId || undefined) &&
            (ex.referenceEventId ?? undefined) === (input.referenceEventId || undefined);
          if (matches) {
            return { ok: true, id: eventId, alreadyExisted: true };
          }
          return {
            ok: false,
            code: "event-id-conflict",
            message:
              "An event with this ID already exists with different financial data. Nothing was overwritten.",
          };
        }
      } catch {
        // Could not confirm existing doc — NEVER assume permission-denied means success!
      }
    }
    const norm = formatWriteError(err);
    return { ok: false, ...norm };
  };

  try {
    const outcome = await Promise.race<
      | { kind: "settled"; result: WriteResult }
      | { kind: "queued-timeout" }
    >([
      writePromise.then(
        () => ({ kind: "settled" as const, result: { ok: true as const, id: eventId, pending: false } }),
        async (err) => ({ kind: "settled" as const, result: await handleWriteError(err) })
      ),
      new Promise<{ kind: "queued-timeout" }>((resolve) => {
        timer = setTimeout(() => resolve({ kind: "queued-timeout" }), queueTimeoutMs);
      }),
    ]);
    if (timer) clearTimeout(timer);

    if (outcome.kind === "queued-timeout") {
      // Write is queued in Firestore local cache; capture any late server rejection on reconnect.
      writePromise.catch(async (err) => {
        const res = await handleWriteError(err);
        if (!res.ok) options?.onLateRejection?.(res.message);
      });
      return { ok: true, id: eventId, pending: true };
    }
    return outcome.result;
  } catch (err) {
    if (timer) clearTimeout(timer);
    return handleWriteError(err);
  }
}

export async function createAccountWithOpeningBalance(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: {
    name: string;
    type: AccountType;
    responsibleMemberId: string;
    openingBalancePaise: number;
    openingDate: string;
    notes: string;
  },
  accountId = newEventId(),
  openingEventId = newEventId()
): Promise<WriteResult> {
  try {
    const batch = writeBatch(db);
    const accRef = doc(db, "workspaces", workspaceId, "accounts", accountId);
    batch.set(accRef, {
      schemaVersion: SCHEMA_VERSION,
      accountId,
      workspaceId,
      name: input.name.trim(),
      type: input.type,
      currency: "INR",
      responsibleMemberId: input.responsibleMemberId.trim(),
      active: true,
      notes: input.notes.trim(),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.openingBalancePaise > 0) {
      const evRef = doc(db, "workspaces", workspaceId, "ledgerEvents", openingEventId);
      batch.set(evRef, {
        schemaVersion: SCHEMA_VERSION,
        eventId: openingEventId,
        workspaceId,
        type: "opening-balance",
        amountPaise: input.openingBalancePaise,
        actorUid,
        occurredAt: dateStrToTimestamp(input.openingDate),
        occurredDate: input.openingDate,
        acceptedAt: serverTimestamp(),
        accountId,
        category: "Opening balance",
        notes: "Initial opening balance",
        postings: buildBalancedPostings({
          type: "opening-balance",
          amountPaise: input.openingBalancePaise,
          accountId,
        }),
        clientCreatedAtMs: Date.now(),
      });
    }

    await batch.commit();
    return { ok: true, id: accountId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function updateAccountMetadata(
  db: Firestore,
  workspaceId: string,
  accountId: string,
  patch: Partial<Pick<AccountDoc, "name" | "type" | "responsibleMemberId" | "active" | "notes">>
): Promise<WriteResult> {
  try {
    await updateDoc(doc(db, "workspaces", workspaceId, "accounts", accountId), {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: accountId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function upsertHouseholdMember(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: Omit<HouseholdMemberDoc, "schemaVersion" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">,
  isNew: boolean
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "householdMembers", input.memberId);
  try {
    if (isNew) {
      await setDoc(ref, {
        schemaVersion: SCHEMA_VERSION,
        memberId: input.memberId,
        workspaceId,
        displayName: input.displayName.trim(),
        relation: input.relation.trim(),
        expectedMonthlyContributionPaise: input.expectedMonthlyContributionPaise,
        contributionKnown: input.contributionKnown,
        active: input.active,
        notes: input.notes.trim(),
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: input.displayName.trim(),
        relation: input.relation.trim(),
        expectedMonthlyContributionPaise: input.expectedMonthlyContributionPaise,
        contributionKnown: input.contributionKnown,
        active: input.active,
        notes: input.notes.trim(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true, id: input.memberId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function createLoan(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: Omit<LoanDoc, "schemaVersion" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "loans", input.loanId);
  try {
    await setDoc(
      ref,
      stripUndefined({
        schemaVersion: SCHEMA_VERSION,
        ...input,
        workspaceId,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return { ok: true, id: input.loanId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function updateLoanMetadata(
  db: Firestore,
  workspaceId: string,
  loanId: string,
  patch: Partial<
    Omit<
      LoanDoc,
      "schemaVersion" | "loanId" | "workspaceId" | "loanType" | "createdBy" | "createdAt" | "updatedAt"
    >
  >
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "loans", loanId);
  try {
    await updateDoc(ref, {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: loanId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function createGoal(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: Omit<GoalDoc, "schemaVersion" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "goals", input.goalId);
  try {
    await setDoc(ref, {
      schemaVersion: SCHEMA_VERSION,
      ...input,
      workspaceId,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: input.goalId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function updateGoalMetadata(
  db: Firestore,
  workspaceId: string,
  goalId: string,
  patch: Partial<
    Omit<GoalDoc, "schemaVersion" | "goalId" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">
  >
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "goals", goalId);
  try {
    await updateDoc(ref, {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: goalId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function createObligation(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: Omit<ObligationDoc, "schemaVersion" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "obligations", input.obligationId);
  try {
    await setDoc(ref, {
      schemaVersion: SCHEMA_VERSION,
      ...input,
      workspaceId,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: input.obligationId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function updateObligation(
  db: Firestore,
  workspaceId: string,
  obligationId: string,
  patch: Partial<
    Omit<
      ObligationDoc,
      "schemaVersion" | "obligationId" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt"
    >
  >
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "obligations", obligationId);
  try {
    await updateDoc(ref, {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: obligationId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function saveScenario(
  db: Firestore,
  workspaceId: string,
  actorUid: string,
  input: Omit<ScenarioDoc, "schemaVersion" | "workspaceId" | "createdBy" | "createdAt" | "updatedAt">,
  isNew: boolean
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "scenarios", input.scenarioId);
  try {
    if (isNew) {
      await setDoc(ref, {
        schemaVersion: SCHEMA_VERSION,
        ...input,
        workspaceId,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: input.name,
        kind: input.kind,
        horizonMonths: input.horizonMonths,
        expectedMonthlyIncomePaise: input.expectedMonthlyIncomePaise,
        variableIncomeDeltaPaise: input.variableIncomeDeltaPaise,
        monthlyExpenseOverridePaise: input.monthlyExpenseOverridePaise,
        extraLoanRepaymentPaise: input.extraLoanRepaymentPaise,
        goldInterestReserveMonthlyPaise: input.goldInterestReserveMonthlyPaise,
        monthlyGoalContributionPaise: input.monthlyGoalContributionPaise,
        notes: input.notes,
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true, id: input.scenarioId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function removeScenario(
  db: Firestore,
  workspaceId: string,
  scenarioId: string
): Promise<WriteResult> {
  try {
    await deleteDoc(doc(db, "workspaces", workspaceId, "scenarios", scenarioId));
    return { ok: true, id: scenarioId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function createGoalMilestone(
  db: Firestore,
  workspaceId: string,
  goalId: string,
  actorUid: string,
  input: {
    milestoneId: string;
    label: string;
    amountPaise: number;
    dueDate: string;
    paidEventId?: string;
  }
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "goals", goalId, "milestones", input.milestoneId);
  try {
    await setDoc(ref, {
      schemaVersion: SCHEMA_VERSION,
      milestoneId: input.milestoneId,
      goalId,
      workspaceId,
      label: input.label.trim(),
      amountPaise: input.amountPaise,
      dueDate: input.dueDate,
      paidEventId: input.paidEventId ?? "",
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: input.milestoneId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function updateGoalMilestone(
  db: Firestore,
  workspaceId: string,
  goalId: string,
  milestoneId: string,
  patch: Partial<{ label: string; amountPaise: number; dueDate: string; paidEventId: string }>
): Promise<WriteResult> {
  const ref = doc(db, "workspaces", workspaceId, "goals", goalId, "milestones", milestoneId);
  try {
    await updateDoc(ref, {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, id: milestoneId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export async function removeGoalMilestone(
  db: Firestore,
  workspaceId: string,
  goalId: string,
  milestoneId: string
): Promise<WriteResult> {
  try {
    await deleteDoc(doc(db, "workspaces", workspaceId, "goals", goalId, "milestones", milestoneId));
    return { ok: true, id: milestoneId };
  } catch (err) {
    return { ok: false, ...formatWriteError(err) };
  }
}

export function subscribeToGoalMilestones(
  db: Firestore,
  workspaceId: string,
  goalId: string,
  onData: (
    rows: Array<{
      schemaVersion: 1;
      milestoneId: string;
      goalId: string;
      workspaceId: string;
      label: string;
      amountPaise: number;
      dueDate: string;
      paidEventId: string;
      createdBy: string;
      createdAt: string;
      updatedAt: string;
    }>
  ) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, "workspaces", workspaceId, "goals", goalId, "milestones"),
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            schemaVersion: 1 as const,
            milestoneId: String(data.milestoneId ?? d.id),
            goalId: String(data.goalId ?? goalId),
            workspaceId: String(data.workspaceId ?? workspaceId),
            label: String(data.label ?? ""),
            amountPaise: Number(data.amountPaise ?? 0),
            dueDate: String(data.dueDate ?? ""),
            paidEventId: String(data.paidEventId ?? ""),
            createdBy: String(data.createdBy ?? ""),
            createdAt: tsToIso(data.createdAt) ?? "",
            updatedAt: tsToIso(data.updatedAt) ?? "",
          };
        })
      );
    },
    () => onData([])
  );
}
