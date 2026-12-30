import { describe, expect, it } from "vitest";
import { buildSyntheticHouseholdFixture } from "../../src/lib/finance/demo-seed";
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  buildRestoreDryRun,
  decryptAndVerifyBackup,
  encryptBackup,
  type BackupPayload,
  type EncryptedBackupEnvelope,
} from "../../src/lib/security/backup";

function makeSamplePayload(): BackupPayload {
  const fx = buildSyntheticHouseholdFixture();
  return {
    householdMembers: fx.householdMembers,
    accounts: fx.accounts,
    loans: fx.loans,
    goals: fx.goals,
    goalMilestones: [
      {
        schemaVersion: 1,
        milestoneId: "ms-term-1",
        goalId: fx.goals[0]?.goalId ?? "goal-1",
        workspaceId: "home",
        label: "Semester 1 Fees",
        amountPaise: 1_500_000,
        dueDate: "2027-06-15",
        paidEventId: "",
        createdBy: "synthetic-admin",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    obligations: fx.obligations,
    scenarios: [],
    ledgerEvents: fx.ledgerEvents,
  };
}

describe("Checkpoint C5 & C6 encrypted backup and dry-run restore", () => {
  const PASSWORD = "Strong-Synthetic-Password-42!";

  it("encrypts with AES-256-GCM + PBKDF2-SHA256 and round-trips cleanly", async () => {
    const payload = makeSamplePayload();
    const env = await encryptBackup(payload, "home", PASSWORD);

    expect(env.format).toBe(BACKUP_FORMAT);
    expect(env.formatVersion).toBe(BACKUP_FORMAT_VERSION);
    expect(env.cipher.algorithm).toBe("AES-GCM");
    expect(env.kdf.algorithm).toBe("PBKDF2");
    expect(env.counts.ledgerEvents).toBe(payload.ledgerEvents.length);
    expect(env.counts.goalMilestones).toBe(1);

    // Ensure ciphertext does not leak plaintext fixture names or passwords.
    const serialized = JSON.stringify(env);
    expect(serialized).not.toContain(PASSWORD);
    expect(serialized).not.toContain("Semester 1 Fees");

    const decrypted = await decryptAndVerifyBackup(serialized, PASSWORD);
    expect(decrypted.ok).toBe(true);
    if (!decrypted.ok) throw new Error(decrypted.message);
    expect(decrypted.payload.ledgerEvents.length).toBe(payload.ledgerEvents.length);
    expect(decrypted.payload.goalMilestones[0]?.label).toBe("Semester 1 Fees");
    expect(decrypted.payload.accounts[0]?.accountId).toBe(payload.accounts[0]?.accountId);
  });

  it("uses unique random salt and IV on every encryption", async () => {
    const payload = makeSamplePayload();
    const a = await encryptBackup(payload, "home", PASSWORD);
    const b = await encryptBackup(payload, "home", PASSWORD);
    expect(a.kdf.saltBase64).not.toBe(b.kdf.saltBase64);
    expect(a.cipher.ivBase64).not.toBe(b.cipher.ivBase64);
    expect(a.ciphertextBase64).not.toBe(b.ciphertextBase64);
  });

  it("rejects short passwords", async () => {
    const payload = makeSamplePayload();
    await expect(encryptBackup(payload, "home", "short")).rejects.toThrow(/at least/i);
  });

  it("rejects wrong password without exposing plaintext", async () => {
    const env = await encryptBackup(makeSamplePayload(), "home", PASSWORD);
    const res = await decryptAndVerifyBackup(JSON.stringify(env), "Wrong-Synthetic-Password-99!");
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error("expected decrypt failure");
    expect(res.code).toBe("decrypt-failed");
  });

  it("detects tampered ciphertext", async () => {
    const env = await encryptBackup(makeSamplePayload(), "home", PASSWORD);
    const bytes = Buffer.from(env.ciphertextBase64, "base64");
    bytes[0] = bytes[0] ^ 0xff;
    const tampered: EncryptedBackupEnvelope = {
      ...env,
      ciphertextBase64: bytes.toString("base64"),
    };
    const res = await decryptAndVerifyBackup(JSON.stringify(tampered), PASSWORD);
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error("expected tamper failure");
    expect(res.code).toBe("decrypt-failed");
  });

  it("detects tampered authenticated metadata (AAD)", async () => {
    const env = await encryptBackup(makeSamplePayload(), "home", PASSWORD);
    const tampered: EncryptedBackupEnvelope = {
      ...env,
      workspaceId: "attacker-ws",
    };
    const res = await decryptAndVerifyBackup(JSON.stringify(tampered), PASSWORD);
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error("expected AAD tamper failure");
    expect(res.code).toBe("decrypt-failed");
  });

  it("rejects corrupted JSON and unsupported format versions", async () => {
    const badJson = await decryptAndVerifyBackup("{not valid json", PASSWORD);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.code).toBe("invalid-json");

    const env = await encryptBackup(makeSamplePayload(), "home", PASSWORD);
    const badVersion = { ...env, formatVersion: 99 };
    const res = await decryptAndVerifyBackup(JSON.stringify(badVersion), PASSWORD);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("unsupported-version");
  });

  it("detects duplicate records and conflicting ledger event payloads in dry-run restore", () => {
    const payload = makeSamplePayload();
    const existingEvents = [...payload.ledgerEvents];
    const modifiedEvent = {
      ...existingEvents[0]!,
      amountPaise: existingEvents[0]!.amountPaise + 100,
    };
    const conflictSummary = buildRestoreDryRun(payload, {
      householdMembers: payload.householdMembers,
      accounts: payload.accounts,
      loans: [],
      goals: [],
      goalMilestones: [],
      obligations: [],
      scenarios: [],
      ledgerEvents: [modifiedEvent, ...existingEvents.slice(1)],
    });

    expect(conflictSummary.conflictingLedgerEventIds).toEqual([existingEvents[0]!.eventId]);
    expect(conflictSummary.safeToAppend).toBe(false);
    expect(conflictSummary.duplicateCounts.ledgerEvents).toBe(payload.ledgerEvents.length - 1);
    expect(conflictSummary.newCounts.loans).toBe(payload.loans.length);
    expect(conflictSummary.newCounts.goalMilestones).toBe(1);
  });

  it("flags pending local writes inside the authenticated envelope", async () => {
    const payload = makeSamplePayload();
    payload.ledgerEvents = [
      { ...payload.ledgerEvents[0]!, syncState: "pending", hasPendingWrites: true },
      ...payload.ledgerEvents.slice(1),
    ];
    const env = await encryptBackup(payload, "home", PASSWORD);
    expect(env.containsPendingWrites).toBe(true);
    expect(env.pendingWriteCount).toBe(1);
  });
});
