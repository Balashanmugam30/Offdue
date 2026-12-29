"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  deriveAccountSummaries,
  deriveCashPosition,
  deriveDebtOverview,
  deriveGoalSummaries,
  deriveGoldVaultSummary,
  deriveLoanSummaries,
  deriveMemberContributionSummaries,
  deriveMonthlySummary,
  resolveEffectiveLedgerEvents,
} from "@/lib/finance/engine";
import { todayKolkataDateString, toMonthKey } from "@/lib/finance/primitives";
import type {
  AccountDoc,
  CanonicalLedgerEvent,
  GoalDoc,
  HouseholdMemberDoc,
  LoanDoc,
  MemberDoc,
  ObligationDoc,
  PendingOrRejectedEvent,
  ScenarioDoc,
  WorkspaceDoc,
} from "@/lib/finance/types";
import { readFirebaseConfig } from "@/lib/firebase/config";
import { tryGetFirebaseClient, type FirebaseClientBundle } from "@/lib/firebase/client";
import { consumePendingRedirectResult, safeSignOutAndClearCache } from "@/lib/firebase/auth";
import {
  checkWorkspaceMembership,
  subscribeToWorkspace,
  type CollectionMeta,
} from "@/lib/firebase/repository";
import { applyInitialTheme } from "@/lib/preferences";

export type AuthStatus =
  | "initializing"
  | "signed-out"
  | "checking-membership"
  | "authorized"
  | "unauthorized"
  | "revoked"
  | "config-unavailable"
  | "auth-error";

export type ToastItem = {
  id: string;
  tone: "positive" | "pending" | "danger" | "neutral";
  message: string;
};

type QuickAddPreset = {
  action?:
    | "income"
    | "expense"
    | "transfer"
    | "loan-payment"
    | "add-loan"
    | "goal-allocation"
    | "goal-withdrawal";
  accountId?: string;
  loanId?: string;
  goalId?: string;
  obligationId?: string;
  amountDecimal?: string;
  category?: string;
  notes?: string;
} | null;

type SyncSummary = {
  state: "offline-cache" | "pending" | "synced" | "error" | "idle" | "unconfigured";
  fromCache: boolean;
  hasPendingWrites: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  error: string | null;
  persistenceMode: "persistent-multi-tab" | "memory-fallback" | "none";
};

type OffdueContextValue = {
  status: AuthStatus;
  statusMessage: string;
  user: User | null;
  member: MemberDoc | null;
  isAdmin: boolean;
  configMode: "cloud" | "emulator" | "unconfigured";
  workspaceId: string;
  client: FirebaseClientBundle | null;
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
  sync: SyncSummary;
  todayDate: string;
  currentMonthKey: string;
  // Memoized authoritative derived views
  effectiveEvents: ReturnType<typeof resolveEffectiveLedgerEvents>;
  accountSummaries: ReturnType<typeof deriveAccountSummaries>;
  loanSummaries: ReturnType<typeof deriveLoanSummaries>;
  debtOverview: ReturnType<typeof deriveDebtOverview>;
  goldVaultSummary: ReturnType<typeof deriveGoldVaultSummary>;
  goalSummaries: ReturnType<typeof deriveGoalSummaries>;
  cashPosition: ReturnType<typeof deriveCashPosition>;
  monthlySummary: ReturnType<typeof deriveMonthlySummary>;
  memberContributions: ReturnType<typeof deriveMemberContributionSummaries>;
  // Lookup maps
  accountNameMap: Map<string, string>;
  loanNameMap: Map<string, string>;
  goalNameMap: Map<string, string>;
  memberNameMap: Map<string, string>;
  // Actions
  refreshMembership: () => Promise<void>;
  requestSignOut: (forceDiscardPending?: boolean) => Promise<{
    ok: boolean;
    needsPendingConfirm?: boolean;
    pendingCount?: number;
    error?: string;
  }>;
  recordRejectedEvent: (item: PendingOrRejectedEvent) => void;
  dismissRejectedEvent: (eventId: string) => void;
  pushToast: (tone: ToastItem["tone"], message: string) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  quickAddOpen: boolean;
  quickAddPreset: QuickAddPreset;
  openQuickAdd: (preset?: QuickAddPreset) => void;
  closeQuickAdd: () => void;
};

const OffdueContext = createContext<OffdueContextValue | null>(null);

const EMPTY_META: CollectionMeta = {
  fromCache: false,
  hasPendingWrites: false,
  lastSyncedAt: null,
  error: null,
};

function subscribeDate(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
}
function getClientTodayDate() {
  return todayKolkataDateString();
}
function getServerTodayDate() {
  return "2026-01-01";
}

export function OffdueProvider({ children }: { children: ReactNode }) {
  const initialCfg = useMemo(() => readFirebaseConfig(), []);
  const [status, setStatus] = useState<AuthStatus>(() =>
    initialCfg.ok ? "initializing" : "config-unavailable"
  );
  const [statusMessage, setStatusMessage] = useState<string>(() =>
    initialCfg.ok ? "Checking session..." : initialCfg.reason
  );
  const [user, setUser] = useState<User | null>(null);
  const [member, setMember] = useState<MemberDoc | null>(null);
  const [client, setClient] = useState<FirebaseClientBundle | null>(null);
  const [configMode, setConfigMode] = useState<"cloud" | "emulator" | "unconfigured">(() =>
    initialCfg.ok ? (initialCfg.config.useEmulator ? "emulator" : "cloud") : "unconfigured"
  );
  const [workspaceId] = useState<string>(() =>
    initialCfg.ok ? initialCfg.config.workspaceId : "home"
  );

  const [workspace, setWorkspace] = useState<WorkspaceDoc | null>(null);
  const [members, setMembers] = useState<MemberDoc[]>([]);
  const [householdMembers, setHouseholdMembers] = useState<HouseholdMemberDoc[]>([]);
  const [accounts, setAccounts] = useState<AccountDoc[]>([]);
  const [loans, setLoans] = useState<LoanDoc[]>([]);
  const [goals, setGoals] = useState<GoalDoc[]>([]);
  const [obligations, setObligations] = useState<ObligationDoc[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioDoc[]>([]);
  const [ledgerEvents, setLedgerEvents] = useState<CanonicalLedgerEvent[]>([]);
  const [rejectedEvents, setRejectedEvents] = useState<PendingOrRejectedEvent[]>([]);

  const [metaMap, setMetaMap] = useState<Record<string, CollectionMeta>>({});
  const [membershipFromCache, setMembershipFromCache] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddPreset, setQuickAddPreset] = useState<QuickAddPreset>(null);

  const unsubWorkspaceRef = useRef<(() => void) | null>(null);
  const currentUidRef = useRef<string | null>(null);

  const clearProtectedState = useCallback(() => {
    if (unsubWorkspaceRef.current) {
      unsubWorkspaceRef.current();
      unsubWorkspaceRef.current = null;
    }
    setMember(null);
    setWorkspace(null);
    setMembers([]);
    setHouseholdMembers([]);
    setAccounts([]);
    setLoans([]);
    setGoals([]);
    setObligations([]);
    setScenarios([]);
    setLedgerEvents([]);
    setRejectedEvents([]);
    setMetaMap({});
    setMembershipFromCache(false);
    setQuickAddOpen(false);
    setQuickAddPreset(null);
  }, []);

  const pushToast = useCallback((tone: ToastItem["tone"], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const startWorkspaceSubscription = useCallback(
    (bundle: FirebaseClientBundle, uid: string, role: MemberDoc["role"]) => {
      if (unsubWorkspaceRef.current) {
        unsubWorkspaceRef.current();
        unsubWorkspaceRef.current = null;
      }
      const updateMeta = (key: string, meta: CollectionMeta) => {
        setMetaMap((prev) => ({ ...prev, [key]: meta }));
      };
      unsubWorkspaceRef.current = subscribeToWorkspace(
        bundle.db,
        bundle.config.workspaceId,
        uid,
        role === "admin",
        {
          onWorkspace: (doc, meta) => {
            setWorkspace(doc);
            updateMeta("workspace", meta);
          },
          onMembers: (docs, meta) => {
            setMembers(docs);
            updateMeta("members", meta);
          },
          onHouseholdMembers: (docs, meta) => {
            setHouseholdMembers(docs);
            updateMeta("householdMembers", meta);
          },
          onAccounts: (docs, meta) => {
            setAccounts(docs);
            updateMeta("accounts", meta);
          },
          onLoans: (docs, meta) => {
            setLoans(docs);
            updateMeta("loans", meta);
          },
          onGoals: (docs, meta) => {
            setGoals(docs);
            updateMeta("goals", meta);
          },
          onObligations: (docs, meta) => {
            setObligations(docs);
            updateMeta("obligations", meta);
          },
          onScenarios: (docs, meta) => {
            setScenarios(docs);
            updateMeta("scenarios", meta);
          },
          onLedgerEvents: (docs, meta) => {
            setLedgerEvents(docs);
            updateMeta("ledgerEvents", meta);
          },
          onPermissionRevoked: (msg) => {
            clearProtectedState();
            setStatus("revoked");
            setStatusMessage(msg);
          },
        }
      );
    },
    [clearProtectedState]
  );

  const verifyUserMembership = useCallback(
    async (bundle: FirebaseClientBundle, authUser: User) => {
      setStatus("checking-membership");
      setStatusMessage("Checking family workspace membership...");
      const check = await checkWorkspaceMembership(
        bundle.db,
        bundle.config.workspaceId,
        authUser.uid
      );
      if (currentUidRef.current !== authUser.uid) return; // Stale check after account switch

      if (check.status === "authorized") {
        setMember(check.member);
        setMembershipFromCache(check.fromCache);
        setStatus("authorized");
        setStatusMessage(
          check.fromCache
            ? "Offline session using cached membership — server will verify on reconnect."
            : "Connected to your private family workspace."
        );
        startWorkspaceSubscription(bundle, authUser.uid, check.member.role);
      } else if (check.status === "revoked") {
        clearProtectedState();
        setStatus("revoked");
        setStatusMessage(check.reason);
      } else if (check.status === "unauthorized") {
        clearProtectedState();
        setStatus("unauthorized");
        setStatusMessage(check.reason);
      } else {
        clearProtectedState();
        setStatus("auth-error");
        setStatusMessage(check.reason);
      }
    },
    [clearProtectedState, startWorkspaceSubscription]
  );

  // Initialize theme + Firebase + Auth listener once.
  useEffect(() => {
    applyInitialTheme();
    if (!initialCfg.ok) {
      return;
    }

    const res = tryGetFirebaseClient();
    if (!res.ok) {
      queueMicrotask(() => {
        setConfigMode("unconfigured");
        setStatus("config-unavailable");
        setStatusMessage(res.reason);
      });
      return;
    }

    const bundle = res.client;
    queueMicrotask(() => {
      setClient(bundle);
    });

    // Handle redirect sign-in result if returning from Google redirect flow.
    consumePendingRedirectResult().then((redirectRes) => {
      if (redirectRes && !redirectRes.ok && !redirectRes.cancelled) {
        setStatus("auth-error");
        setStatusMessage(redirectRes.message);
      }
    });

    const unsubAuth = onAuthStateChanged(
      bundle.auth,
      (authUser) => {
        const previousUid = currentUidRef.current;
        const nextUid = authUser?.uid ?? null;
        if (previousUid !== nextUid) {
          clearProtectedState();
        }
        currentUidRef.current = nextUid;
        setUser(authUser);

        if (!authUser) {
          setStatus("signed-out");
          setStatusMessage("Sign in with an approved Google account to open Offdue.");
          return;
        }

        void verifyUserMembership(bundle, authUser);
      },
      (err) => {
        clearProtectedState();
        setStatus("auth-error");
        setStatusMessage(`Authentication listener error: ${err.message}`);
      }
    );

    return () => {
      unsubAuth();
      if (unsubWorkspaceRef.current) {
        unsubWorkspaceRef.current();
        unsubWorkspaceRef.current = null;
      }
    };
  }, [clearProtectedState, initialCfg, verifyUserMembership]);

  const refreshMembership = useCallback(async () => {
    if (!client || !user) return;
    await verifyUserMembership(client, user);
  }, [client, user, verifyUserMembership]);

  const pendingCount = useMemo(
    () => ledgerEvents.filter((e) => e.hasPendingWrites || e.syncState === "pending").length,
    [ledgerEvents]
  );

  const requestSignOut = useCallback(
    async (forceDiscardPending = false) => {
      if (pendingCount > 0 && !forceDiscardPending) {
        return {
          ok: false,
          needsPendingConfirm: true,
          pendingCount,
        };
      }
      clearProtectedState();
      currentUidRef.current = null;
      const result = await safeSignOutAndClearCache();
      setUser(null);
      setClient(null);

      // Re-acquire a fresh Firebase client bundle after termination so subsequent sign-in works cleanly.
      const fresh = tryGetFirebaseClient();
      if (fresh.ok) {
        setClient(fresh.client);
      }

      if (!result.ok) {
        const msg = [result.authError, result.cacheError].filter(Boolean).join(" ");
        pushToast("danger", msg || "Sign-out completed with warnings.");
        setStatus("signed-out");
        setStatusMessage(msg);
        return { ok: false, error: msg };
      }

      setStatus("signed-out");
      setStatusMessage("Signed out and cleared local workspace cache.");
      pushToast("neutral", "Signed out and cleared local cache.");
      return { ok: true };
    },
    [clearProtectedState, pendingCount, pushToast]
  );

  const recordRejectedEvent = useCallback(
    (item: PendingOrRejectedEvent) => {
      setRejectedEvents((prev) => {
        const filtered = prev.filter((p) => p.eventId !== item.eventId);
        return [item, ...filtered];
      });
      pushToast("danger", `Write rejected: ${item.reason}`);
    },
    [pushToast]
  );

  const dismissRejectedEvent = useCallback((eventId: string) => {
    setRejectedEvents((prev) => prev.filter((p) => p.eventId !== eventId));
  }, []);

  const todayDate = useSyncExternalStore(
    subscribeDate,
    getClientTodayDate,
    getServerTodayDate
  );
  const currentMonthKey = useMemo(() => toMonthKey(todayDate), [todayDate]);

  // Single authoritative derived views computed via engine.ts
  const effectiveEvents = useMemo(
    () => resolveEffectiveLedgerEvents(ledgerEvents),
    [ledgerEvents]
  );
  const accountSummaries = useMemo(
    () => deriveAccountSummaries(accounts, effectiveEvents),
    [accounts, effectiveEvents]
  );
  const loanSummaries = useMemo(
    () => deriveLoanSummaries(loans, effectiveEvents),
    [loans, effectiveEvents]
  );
  const debtOverview = useMemo(
    () => deriveDebtOverview(loanSummaries),
    [loanSummaries]
  );
  const goldVaultSummary = useMemo(
    () => deriveGoldVaultSummary(loanSummaries),
    [loanSummaries]
  );
  const goalSummaries = useMemo(
    () => deriveGoalSummaries(goals, effectiveEvents, todayDate),
    [goals, effectiveEvents, todayDate]
  );
  const cashPosition = useMemo(
    () => deriveCashPosition(accountSummaries, goalSummaries),
    [accountSummaries, goalSummaries]
  );
  const monthlySummary = useMemo(
    () => deriveMonthlySummary(effectiveEvents, obligations, currentMonthKey),
    [effectiveEvents, obligations, currentMonthKey]
  );
  const memberContributions = useMemo(
    () =>
      deriveMemberContributionSummaries(
        householdMembers,
        effectiveEvents,
        obligations,
        currentMonthKey
      ),
    [householdMembers, effectiveEvents, obligations, currentMonthKey]
  );

  const accountNameMap = useMemo(
    () => new Map(accounts.map((a) => [a.accountId, a.name])),
    [accounts]
  );
  const loanNameMap = useMemo(
    () => new Map(loans.map((l) => [l.loanId, l.name])),
    [loans]
  );
  const goalNameMap = useMemo(
    () => new Map(goals.map((g) => [g.goalId, g.name])),
    [goals]
  );
  const memberNameMap = useMemo(
    () => new Map(householdMembers.map((m) => [m.memberId, m.displayName])),
    [householdMembers]
  );

  const sync = useMemo<SyncSummary>(() => {
    if (configMode === "unconfigured") {
      return {
        state: "unconfigured",
        fromCache: false,
        hasPendingWrites: false,
        pendingCount: 0,
        lastSyncedAt: null,
        error: statusMessage,
        persistenceMode: "none",
      };
    }
    if (status !== "authorized") {
      return {
        state: "idle",
        fromCache: false,
        hasPendingWrites: false,
        pendingCount: 0,
        lastSyncedAt: null,
        error: null,
        persistenceMode: client?.persistenceMode ?? "none",
      };
    }
    const metas = Object.values(metaMap);
    const firstError = metas.find((m) => m.error)?.error ?? null;
    const anyFromCache =
      membershipFromCache || metas.some((m) => m.fromCache) || (metas.length === 0);
    const anyPending = pendingCount > 0 || metas.some((m) => m.hasPendingWrites);
    const latestSync = metas
      .map((m) => m.lastSyncedAt)
      .filter((x): x is string => Boolean(x))
      .sort()
      .at(-1) ?? null;

    const state: SyncSummary["state"] = firstError
      ? "error"
      : anyPending
        ? "pending"
        : anyFromCache
          ? "offline-cache"
          : "synced";

    return {
      state,
      fromCache: anyFromCache,
      hasPendingWrites: anyPending,
      pendingCount,
      lastSyncedAt: latestSync,
      error: firstError,
      persistenceMode: client?.persistenceMode ?? "none",
    };
  }, [client?.persistenceMode, configMode, membershipFromCache, metaMap, pendingCount, status, statusMessage]);

  const openQuickAdd = useCallback((preset?: QuickAddPreset) => {
    setQuickAddPreset(preset ?? null);
    setQuickAddOpen(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setQuickAddOpen(false);
    setQuickAddPreset(null);
  }, []);

  const value = useMemo<OffdueContextValue>(
    () => ({
      status,
      statusMessage,
      user,
      member,
      isAdmin: member?.role === "admin",
      configMode,
      workspaceId,
      client,
      workspace,
      members,
      householdMembers,
      accounts,
      loans,
      goals,
      obligations,
      scenarios,
      ledgerEvents,
      rejectedEvents,
      sync,
      todayDate,
      currentMonthKey,
      effectiveEvents,
      accountSummaries,
      loanSummaries,
      debtOverview,
      goldVaultSummary,
      goalSummaries,
      cashPosition,
      monthlySummary,
      memberContributions,
      accountNameMap,
      loanNameMap,
      goalNameMap,
      memberNameMap,
      refreshMembership,
      requestSignOut,
      recordRejectedEvent,
      dismissRejectedEvent,
      pushToast,
      toasts,
      dismissToast,
      quickAddOpen,
      quickAddPreset,
      openQuickAdd,
      closeQuickAdd,
    }),
    [
      status,
      statusMessage,
      user,
      member,
      configMode,
      workspaceId,
      client,
      workspace,
      members,
      householdMembers,
      accounts,
      loans,
      goals,
      obligations,
      scenarios,
      ledgerEvents,
      rejectedEvents,
      sync,
      todayDate,
      currentMonthKey,
      effectiveEvents,
      accountSummaries,
      loanSummaries,
      debtOverview,
      goldVaultSummary,
      goalSummaries,
      cashPosition,
      monthlySummary,
      memberContributions,
      accountNameMap,
      loanNameMap,
      goalNameMap,
      memberNameMap,
      refreshMembership,
      requestSignOut,
      recordRejectedEvent,
      dismissRejectedEvent,
      pushToast,
      toasts,
      dismissToast,
      quickAddOpen,
      quickAddPreset,
      openQuickAdd,
      closeQuickAdd,
    ]
  );

  // Prevent unused import lint warning on EMPTY_META while documenting default.
  void EMPTY_META;

  return <OffdueContext.Provider value={value}>{children}</OffdueContext.Provider>;
}

export function useOffdue(): OffdueContextValue {
  const ctx = useContext(OffdueContext);
  if (!ctx) throw new Error("useOffdue must be used inside OffdueProvider.");
  return ctx;
}
