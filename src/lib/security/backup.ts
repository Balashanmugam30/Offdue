import { z } from "zod";
import { isValidDateString, MAX_PAISE } from "../finance/primitives";
import type {
  AccountDoc,
  CanonicalLedgerEvent,
  GoalDoc,
  HouseholdMemberDoc,
  LoanDoc,
  ObligationDoc,
  ScenarioDoc,
} from "../finance/types";

export const BACKUP_FORMAT = "offdue-encrypted-backup" as const;
export const BACKUP_FORMAT_VERSION = 2 as const;
export const BACKUP_PBKDF2_ITERATIONS = 310_000;
export const BACKUP_MIN_PASSWORD_LEN = 10;

export type NormalizedGoalMilestone = {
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
};

export type BackupPayload = {
  householdMembers: HouseholdMemberDoc[];
  accounts: AccountDoc[];
  loans: LoanDoc[];
  goals: GoalDoc[];
  goalMilestones: NormalizedGoalMilestone[];
  obligations: ObligationDoc[];
  scenarios: ScenarioDoc[];
  ledgerEvents: CanonicalLedgerEvent[];
};

export type EncryptedBackupEnvelope = {
  format: typeof BACKUP_FORMAT;
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  schemaVersion: 1;
  createdAt: string;
  workspaceId: string;
  containsPendingWrites: boolean;
  pendingWriteCount: number;
  counts: {
    householdMembers: number;
    accounts: number;
    loans: number;
    goals: number;
    goalMilestones: number;
    obligations: number;
    scenarios: number;
    ledgerEvents: number;
  };
  kdf: {
    algorithm: "PBKDF2";
    hash: "SHA-256";
    iterations: number;
    saltBase64: string;
  };
  cipher: {
    algorithm: "AES-GCM";
    ivBase64: string;
    tagLength: 128;
  };
  ciphertextBase64: string;
};

const envelopeSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.literal(BACKUP_FORMAT_VERSION),
  schemaVersion: z.literal(1),
  createdAt: z.string().min(10).max(40),
  workspaceId: z.string().min(1).max(100),
  containsPendingWrites: z.boolean(),
  pendingWriteCount: z.number().int().min(0).max(1_000_000),
  counts: z.object({
    householdMembers: z.number().int().min(0),
    accounts: z.number().int().min(0),
    loans: z.number().int().min(0),
    goals: z.number().int().min(0),
    goalMilestones: z.number().int().min(0),
    obligations: z.number().int().min(0),
    scenarios: z.number().int().min(0),
    ledgerEvents: z.number().int().min(0),
  }),
  kdf: z.object({
    algorithm: z.literal("PBKDF2"),
    hash: z.literal("SHA-256"),
    iterations: z.number().int().min(100_000).max(2_000_000),
    saltBase64: z.string().min(16).max(128),
  }),
  cipher: z.object({
    algorithm: z.literal("AES-GCM"),
    ivBase64: z.string().min(12).max(64),
    tagLength: z.literal(128),
  }),
  ciphertextBase64: z.string().min(20),
});

const safeInt = z.number().int().min(0).max(MAX_PAISE);
const validDate = z.string().refine((v) => v === "" || isValidDateString(v), "Invalid date");

const backupPayloadSchema = z.object({
  householdMembers: z.array(
    z.object({
      memberId: z.string().min(1).max(100),
      displayName: z.string().min(1).max(80),
      relation: z.string().min(1).max(40),
      expectedMonthlyContributionPaise: safeInt,
      contributionKnown: z.boolean(),
      active: z.boolean(),
    }).passthrough()
  ),
  accounts: z.array(
    z.object({
      accountId: z.string().min(1).max(100),
      name: z.string().min(1).max(80),
      type: z.enum(["cash", "bank", "upi", "savings", "other"]),
      currency: z.literal("INR"),
      active: z.boolean(),
    }).passthrough()
  ),
  loans: z.array(
    z.object({
      loanId: z.string().min(1).max(100),
      name: z.string().min(1).max(100),
      lender: z.string().min(1).max(100),
      loanType: z.enum(["personal", "home", "gold", "vehicle", "consumer", "informal", "other"]),
      status: z.enum(["active", "closed", "overdue", "reconciliation-required"]),
    }).passthrough()
  ),
  goals: z.array(
    z.object({
      goalId: z.string().min(1).max(100),
      name: z.string().min(1).max(100),
      goalType: z.enum(["savings", "education", "emergency-optional", "gold-redemption", "other"]),
      status: z.enum(["active", "completed", "paused", "archived"]),
    }).passthrough()
  ),
  goalMilestones: z.array(
    z.object({
      milestoneId: z.string().min(1).max(100),
      goalId: z.string().min(1).max(100),
      label: z.string().min(1).max(80),
      amountPaise: z.number().int().min(1).max(MAX_PAISE),
      dueDate: validDate,
      paidEventId: z.string().max(100),
    }).passthrough()
  ).default([]),
  obligations: z.array(
    z.object({
      obligationId: z.string().min(1).max(100),
      name: z.string().min(1).max(100),
      plannedAmountPaise: safeInt,
    }).passthrough()
  ),
  scenarios: z.array(
    z.object({
      scenarioId: z.string().min(1).max(100),
      name: z.string().min(1).max(80),
    }).passthrough()
  ),
  ledgerEvents: z.array(
    z.object({
      schemaVersion: z.literal(1),
      eventId: z.string().min(1).max(100),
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
      amountPaise: safeInt,
      occurredDate: z.string().refine((v) => isValidDateString(v), "Invalid occurredDate"),
    }).passthrough()
  ),
});

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buf = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function canonicalAad(env: {
  format: string;
  formatVersion: number;
  schemaVersion: number;
  createdAt: string;
  workspaceId: string;
  containsPendingWrites: boolean;
  pendingWriteCount: number;
}): Uint8Array<ArrayBuffer> {
  const str = JSON.stringify({
    format: env.format,
    formatVersion: env.formatVersion,
    schemaVersion: env.schemaVersion,
    createdAt: env.createdAt,
    workspaceId: env.workspaceId,
    containsPendingWrites: env.containsPendingWrites,
    pendingWriteCount: env.pendingWriteCount,
  });
  const encoded = new TextEncoder().encode(str);
  const buf = new ArrayBuffer(encoded.byteLength);
  const out = new Uint8Array(buf);
  out.set(encoded);
  return out;
}

async function deriveAesKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const rawPwd = new TextEncoder().encode(password);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    rawPwd,
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    usage
  );
}

/**
 * Encrypts a complete Offdue financial payload client-side using Web Crypto
 * PBKDF2-SHA256 (310k iterations) + AES-256-GCM with authenticated metadata (AAD).
 * Password is never stored, logged, or sent anywhere.
 */
export async function encryptBackup(
  payload: BackupPayload,
  workspaceId: string,
  password: string,
  options?: { iterations?: number }
): Promise<EncryptedBackupEnvelope> {
  if (!password || password.length < BACKUP_MIN_PASSWORD_LEN) {
    throw new Error(`Backup password must be at least ${BACKUP_MIN_PASSWORD_LEN} characters.`);
  }
  const iterations = options?.iterations ?? BACKUP_PBKDF2_ITERATIONS;
  const createdAt = new Date().toISOString();
  const pendingWriteCount = payload.ledgerEvents.filter(
    (e) => e.hasPendingWrites || e.syncState === "pending"
  ).length;
  const containsPendingWrites = pendingWriteCount > 0;

  // Strip transient cache/auth flags so backups remain clean and identity-minimal.
  const sanitizedPayload: BackupPayload = {
    householdMembers: payload.householdMembers,
    accounts: payload.accounts,
    loans: payload.loans,
    goals: payload.goals,
    goalMilestones: payload.goalMilestones,
    obligations: payload.obligations,
    scenarios: payload.scenarios,
    ledgerEvents: payload.ledgerEvents.map((ev) => ({
      ...ev,
      fromCache: undefined,
      hasPendingWrites: undefined,
    })),
  };

  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(password, salt, iterations, ["encrypt"]);
  const aad = canonicalAad({
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: 1,
    createdAt,
    workspaceId,
    containsPendingWrites,
    pendingWriteCount,
  });

  const plaintext = new TextEncoder().encode(JSON.stringify(sanitizedPayload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    plaintext
  );

  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: 1,
    createdAt,
    workspaceId,
    containsPendingWrites,
    pendingWriteCount,
    counts: {
      householdMembers: sanitizedPayload.householdMembers.length,
      accounts: sanitizedPayload.accounts.length,
      loans: sanitizedPayload.loans.length,
      goals: sanitizedPayload.goals.length,
      goalMilestones: sanitizedPayload.goalMilestones.length,
      obligations: sanitizedPayload.obligations.length,
      scenarios: sanitizedPayload.scenarios.length,
      ledgerEvents: sanitizedPayload.ledgerEvents.length,
    },
    kdf: {
      algorithm: "PBKDF2",
      hash: "SHA-256",
      iterations,
      saltBase64: bytesToBase64(salt),
    },
    cipher: {
      algorithm: "AES-GCM",
      ivBase64: bytesToBase64(iv),
      tagLength: 128,
    },
    ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

export type DecryptResult =
  | { ok: true; envelope: EncryptedBackupEnvelope; payload: BackupPayload }
  | { ok: false; code: "invalid-json" | "unsupported-version" | "decrypt-failed" | "invalid-schema"; message: string };

/**
 * Validates envelope format/version, verifies AAD + AES-GCM authentication tag,
 * and validates decrypted financial records against Zod schemas.
 */
export async function decryptAndVerifyBackup(
  rawJson: string,
  password: string
): Promise<DecryptResult> {
  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      code: "invalid-json",
      message: "Backup file is not valid JSON or appears corrupted.",
    };
  }

  if (
    typeof parsedRaw === "object" &&
    parsedRaw !== null &&
    "format" in parsedRaw &&
    (parsedRaw as { format?: unknown }).format === BACKUP_FORMAT &&
    "formatVersion" in parsedRaw &&
    (parsedRaw as { formatVersion?: unknown }).formatVersion !== BACKUP_FORMAT_VERSION
  ) {
    return {
      ok: false,
      code: "unsupported-version",
      message: `Unsupported backup format version (${String((parsedRaw as { formatVersion?: unknown }).formatVersion)}). Expected version ${BACKUP_FORMAT_VERSION}.`,
    };
  }

  const envCheck = envelopeSchema.safeParse(parsedRaw);
  if (!envCheck.success) {
    return {
      ok: false,
      code: "invalid-schema",
      message: `Invalid backup envelope: ${envCheck.error.issues[0]?.message ?? "schema mismatch"}.`,
    };
  }
  const envelope = envCheck.data;

  try {
    const salt = base64ToBytes(envelope.kdf.saltBase64);
    const iv = base64ToBytes(envelope.cipher.ivBase64);
    const ciphertext = base64ToBytes(envelope.ciphertextBase64);
    const aad = canonicalAad(envelope);
    const key = await deriveAesKey(password, salt, envelope.kdf.iterations, ["decrypt"]);
    const plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
      key,
      ciphertext
    );
    const plainJson = JSON.parse(new TextDecoder().decode(plainBuf));
    const payloadCheck = backupPayloadSchema.safeParse(plainJson);
    if (!payloadCheck.success) {
      return {
        ok: false,
        code: "invalid-schema",
        message: `Decrypted backup failed schema validation: ${payloadCheck.error.issues[0]?.message ?? "invalid record"}.`,
      };
    }

    // Verify envelope counts match decrypted payload (tamper-defense double check).
    const p = payloadCheck.data;
    if (
      p.accounts.length !== envelope.counts.accounts ||
      p.loans.length !== envelope.counts.loans ||
      p.ledgerEvents.length !== envelope.counts.ledgerEvents
    ) {
      return {
        ok: false,
        code: "invalid-schema",
        message: "Decrypted record counts do not match the backup manifest.",
      };
    }

    return {
      ok: true,
      envelope,
      payload: p as unknown as BackupPayload,
    };
  } catch {
    return {
      ok: false,
      code: "decrypt-failed",
      message:
        "Decryption failed. Either the password is incorrect or the backup file/metadata has been tampered with.",
    };
  }
}

export type RestoreDryRunSummary = {
  newCounts: Record<keyof BackupPayload, number>;
  duplicateCounts: Record<keyof BackupPayload, number>;
  conflictingLedgerEventIds: string[];
  conflictingAccounts: string[];
  safeToAppend: boolean;
  totalNewRecords: number;
};

/**
 * Computes a dry-run diff between a verified backup payload and the current workspace.
 * Never overwrites existing ledger events. Flags conflicting reused event IDs clearly.
 */
export function buildRestoreDryRun(
  incoming: BackupPayload,
  current: {
    householdMembers: HouseholdMemberDoc[];
    accounts: AccountDoc[];
    loans: LoanDoc[];
    goals: GoalDoc[];
    goalMilestones: NormalizedGoalMilestone[];
    obligations: ObligationDoc[];
    scenarios: ScenarioDoc[];
    ledgerEvents: CanonicalLedgerEvent[];
  }
): RestoreDryRunSummary {
  const accMap = new Map(current.accounts.map((x) => [x.accountId, x]));
  const memSet = new Set(current.householdMembers.map((x) => x.memberId));
  const loanSet = new Set(current.loans.map((x) => x.loanId));
  const goalSet = new Set(current.goals.map((x) => x.goalId));
  const msSet = new Set(current.goalMilestones.map((x) => x.milestoneId));
  const obSet = new Set(current.obligations.map((x) => x.obligationId));
  const scSet = new Set(current.scenarios.map((x) => x.scenarioId));
  const evMap = new Map(current.ledgerEvents.map((x) => [x.eventId, x]));

  const conflictingLedgerEventIds: string[] = [];
  const conflictingAccounts: string[] = [];

  for (const acc of incoming.accounts) {
    const existing = accMap.get(acc.accountId);
    if (existing && (existing.name !== acc.name || existing.type !== acc.type)) {
      conflictingAccounts.push(acc.accountId);
    }
  }

  let newEv = 0;
  let dupEv = 0;
  for (const ev of incoming.ledgerEvents) {
    const existing = evMap.get(ev.eventId);
    if (!existing) {
      newEv += 1;
    } else if (
      existing.type === ev.type &&
      existing.amountPaise === ev.amountPaise &&
      existing.occurredDate === ev.occurredDate &&
      (existing.accountId ?? "") === (ev.accountId ?? "")
    ) {
      dupEv += 1;
    } else {
      conflictingLedgerEventIds.push(ev.eventId);
    }
  }

  const countDiff = <T,>(items: T[], has: (item: T) => boolean) => {
    let n = 0;
    let d = 0;
    for (const item of items) {
      if (has(item)) d += 1;
      else n += 1;
    }
    return { n, d };
  };

  const hm = countDiff(incoming.householdMembers, (x) => memSet.has(x.memberId));
  const acc = countDiff(incoming.accounts, (x) => accMap.has(x.accountId));
  const ln = countDiff(incoming.loans, (x) => loanSet.has(x.loanId));
  const gl = countDiff(incoming.goals, (x) => goalSet.has(x.goalId));
  const ms = countDiff(incoming.goalMilestones, (x) => msSet.has(x.milestoneId));
  const ob = countDiff(incoming.obligations, (x) => obSet.has(x.obligationId));
  const sc = countDiff(incoming.scenarios, (x) => scSet.has(x.scenarioId));

  const newCounts = {
    householdMembers: hm.n,
    accounts: acc.n,
    loans: ln.n,
    goals: gl.n,
    goalMilestones: ms.n,
    obligations: ob.n,
    scenarios: sc.n,
    ledgerEvents: newEv,
  };
  const duplicateCounts = {
    householdMembers: hm.d,
    accounts: acc.d,
    loans: ln.d,
    goals: gl.d,
    goalMilestones: ms.d,
    obligations: ob.d,
    scenarios: sc.d,
    ledgerEvents: dupEv,
  };
  const totalNewRecords = Object.values(newCounts).reduce((a, b) => a + b, 0);

  return {
    newCounts,
    duplicateCounts,
    conflictingLedgerEventIds,
    conflictingAccounts,
    safeToAppend: conflictingLedgerEventIds.length === 0,
    totalNewRecords,
  };
}
